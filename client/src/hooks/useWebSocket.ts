import { useEffect, useRef, useState } from 'react';
import type { ClientMessage, ServerMessage } from '../../../shared/protocol';
import { compileComponent } from '../runtime/compiler';
import { moduleRegistry } from '../runtime/module-registry';

export interface WebSocketState {
  connected: boolean;
  status: 'idle' | 'thinking' | 'generating' | 'retrying' | 'complete' | 'failed' | 'timeout';
  error: string | null;
  currentAttempt: number;
  maxAttempts: number;
}

export function useWebSocket(url: string) {
  const wsRef = useRef<WebSocket | null>(null);
  const conversationIdRef = useRef<string | null>(null);
  const [state, setState] = useState<WebSocketState>({
    connected: false,
    status: 'idle',
    error: null,
    currentAttempt: 0,
    maxAttempts: 3,
  });

  useEffect(() => {
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('WebSocket connected');
      setState((prev) => ({
        ...prev,
        connected: true,
        error: null
      }));
    };

    ws.onmessage = (event) => {
      try {
        const message: ServerMessage = JSON.parse(event.data);

        switch (message.type) {
          case 'code_update':
            handleCodeUpdate(message.code, message.conversationId);
            break;

          case 'code_error':
            handleCodeError(message.error, message.attempt, message.maxAttempts);
            break;

          case 'agent_status':
            setState((prev) => ({ ...prev, status: message.status }));
            break;
        }
      } catch (error) {
        console.error('Error parsing server message:', error);
      }
    };

    ws.onclose = () => {
      console.log('WebSocket disconnected');
      setState((prev) => ({ ...prev, connected: false }));
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
      setState((prev) => ({
        ...prev,
        connected: false,
        error: 'WebSocket connection error',
      }));
    };

    return () => {
      ws.close();
    };
  }, [url]);

  const handleCodeUpdate = (code: string, conversationId: string) => {
    console.log('Received code update, compiling...');

    // Compile component
    const result = compileComponent(code);

    if (result.success && result.component) {
      // Compilation successful - register component
      moduleRegistry.registerComponent({
        component: result.component,
        code,
        timestamp: Date.now(),
        conversationId,
      });

      conversationIdRef.current = conversationId;
      setState((prev) => ({
        ...prev,
        error: null,
        currentAttempt: 0,
      }));

      console.log('Component compiled and registered successfully');
    } else {
      // Compilation failed - send error back to server for retry
      const errorMessage = result.error?.message || 'Unknown compilation error';
      console.error('Compilation failed:', errorMessage);

      handleCompilationError(errorMessage, code, conversationId);
    }
  };

  const handleCodeError = (error: string, attempt: number, maxAttempts: number) => {
    console.error(`Code error (attempt ${attempt}/${maxAttempts}):`, error);
    setState((prev) => ({
      ...prev,
      error,
      currentAttempt: attempt,
      maxAttempts,
    }));
  };

  const handleCompilationError = (error: string, code: string, conversationId: string) => {
    // CRITICAL: Use compilation_error message type, not user_request
    // This prevents polluting conversation history with technical errors
    const message: ClientMessage = {
      type: 'compilation_error',
      error,
      code,
      conversationId,
    };

    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
      setState((prev) => ({
        ...prev,
        error,
        currentAttempt: prev.currentAttempt + 1,
      }));
    }
  };

  const sendRequest = (prompt: string) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      console.error('WebSocket not connected');
      return;
    }

    const message: ClientMessage = {
      type: 'user_request',
      prompt,
      conversationId: conversationIdRef.current || undefined,
    };

    wsRef.current.send(JSON.stringify(message));
    setState((prev) => ({
      ...prev,
      error: null,
      status: 'thinking',
    }));
  };

  return {
    state,
    sendRequest,
  };
}
