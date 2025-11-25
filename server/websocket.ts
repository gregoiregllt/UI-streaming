import { WebSocketServer, WebSocket } from 'ws';
import { StreamingUIAgent, generateWithTimeout, retryWithTimeout } from './agent';
import type { ClientMessage, ServerMessage } from '../shared/protocol';
import { randomUUID } from 'crypto';

// Track retry attempts per conversation
const retryAttempts = new Map<string, number>();
const MAX_RETRIES = 3;

export function createWebSocketServer(port: number, apiKey: string) {
  const wss = new WebSocketServer({ port });
  const agent = new StreamingUIAgent(apiKey);

  wss.on('connection', (ws: WebSocket) => {
    console.log('Client connected');

    ws.on('message', async (data: Buffer) => {
      try {
        const message: ClientMessage = JSON.parse(data.toString());

        switch (message.type) {
          case 'user_request':
            const conversationId = message.conversationId || randomUUID();
            // Reset retry count for new user requests
            retryAttempts.set(conversationId, 0);
            await handleUserRequest(ws, agent, message.prompt, conversationId);
            break;

          case 'compilation_error':
            await handleCompilationError(
              ws,
              agent,
              message.error,
              message.code,
              message.conversationId
            );
            break;
        }
      } catch (error) {
        console.error('Error parsing message:', error);
        sendError(ws, 'Invalid message format', 0, MAX_RETRIES);
      }
    });

    ws.on('close', () => {
      console.log('Client disconnected');
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
    });
  });

  console.log(`WebSocket server listening on port ${port}`);
  return wss;
}

async function handleUserRequest(
  ws: WebSocket,
  agent: StreamingUIAgent,
  prompt: string,
  conversationId: string
) {
  try {
    // Send status update
    send(ws, { type: 'agent_status', status: 'generating' });

    // Generate component with timeout
    const result = await generateWithTimeout(agent, prompt, conversationId);

    // Send success
    send(ws, {
      type: 'code_update',
      code: result.code,
      conversationId: result.conversationId,
    });
    send(ws, { type: 'agent_status', status: 'complete' });
  } catch (error: any) {
    console.error('Error generating component:', error);

    // Check if it's a timeout
    if (error.message?.includes('Timeout')) {
      send(ws, { type: 'agent_status', status: 'timeout' });
      sendError(ws, error.message, 0, MAX_RETRIES);
    } else {
      send(ws, { type: 'agent_status', status: 'failed' });
      sendError(ws, error.message || 'Failed to generate component', 0, MAX_RETRIES);
    }
  }
}

async function handleCompilationError(
  ws: WebSocket,
  agent: StreamingUIAgent,
  error: string,
  failedCode: string,
  conversationId: string
) {
  // Get current retry count
  const currentAttempt = (retryAttempts.get(conversationId) || 0) + 1;
  retryAttempts.set(conversationId, currentAttempt);

  console.log(`Compilation error (attempt ${currentAttempt}/${MAX_RETRIES}):`, error);

  if (currentAttempt >= MAX_RETRIES) {
    // Max retries reached
    send(ws, { type: 'agent_status', status: 'failed' });
    sendError(ws, `Max retries (${MAX_RETRIES}) reached. Last error: ${error}`, currentAttempt, MAX_RETRIES);
    return;
  }

  try {
    // Send status update
    send(ws, { type: 'agent_status', status: 'retrying' });

    // Retry with error context
    const result = await retryWithTimeout(
      agent,
      error,
      failedCode,
      conversationId,
      currentAttempt
    );

    // Send success
    send(ws, {
      type: 'code_update',
      code: result.code,
      conversationId: result.conversationId,
    });
    send(ws, { type: 'agent_status', status: 'complete' });

    // Reset retry count on success
    retryAttempts.set(conversationId, 0);
  } catch (retryError: any) {
    console.error('Error during retry:', retryError);

    // Check if it's a timeout
    if (retryError.message?.includes('Timeout')) {
      send(ws, { type: 'agent_status', status: 'timeout' });
      sendError(ws, retryError.message, currentAttempt, MAX_RETRIES);
    } else {
      // Send error but don't mark as completely failed yet
      // Client will receive the error and can trigger another retry
      sendError(ws, retryError.message || 'Retry failed', currentAttempt, MAX_RETRIES);
    }
  }
}

function send(ws: WebSocket, message: ServerMessage) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(message));
  }
}

function sendError(ws: WebSocket, error: string, attempt: number, maxAttempts: number) {
  send(ws, { type: 'code_error', error, attempt, maxAttempts });
}
