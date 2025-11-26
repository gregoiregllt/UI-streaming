import { GoogleGenAI } from '@google/genai';

// Conversation history storage - Gemini format
interface GeminiMessage {
  role: 'user' | 'model';
  parts: Array<{ text: string }>;
}

const conversations = new Map<string, GeminiMessage[]>();

export class StreamingUIAgent {
  private client: GoogleGenAI;
  private maxRetries = 3;

  constructor(apiKey: string) {
    this.client = new GoogleGenAI({ apiKey });
  }

  async generateComponent(
    prompt: string,
    conversationId: string,
    attemptNumber: number = 1
  ): Promise<{ code: string; conversationId: string }> {
    // Get or create conversation history
    let history = conversations.get(conversationId) || [];

    // Build system prompt
    const systemPrompt = this.buildSystemPrompt();

    // Add user message to history
    history.push({
      role: 'user',
      parts: [{ text: prompt }],
    });

    // Call Gemini
    const response = await this.client.models.generateContent({
      model: 'gemini-2.5-flash-lite',
      contents: history,
      config: {
        systemInstruction: systemPrompt,
        maxOutputTokens: 8192,
      },
    });

    // Extract text content
    const fullResponse = response.text;

    if (!fullResponse) {
      throw new Error('Gemini did not return any text');
    }

    // Extract component code from markdown
    const code = this.extractCodeFromResponse(fullResponse);

    if (!code) {
      throw new Error('Gemini did not return valid code');
    }

    // Log generated code for debugging
    console.log('\n=== Generated Code ===');
    console.log(code);
    console.log('=== End Generated Code ===\n');

    // Save model response to history
    history.push({
      role: 'model',
      parts: [{ text: fullResponse }],
    });

    conversations.set(conversationId, history);

    return { code, conversationId };
  }

  async retryWithCompilationError(
    error: string,
    failedCode: string,
    conversationId: string,
    attemptNumber: number
  ): Promise<{ code: string; conversationId: string }> {
    // Get conversation history
    let history = conversations.get(conversationId) || [];

    // Add error context as a user message
    const errorPrompt = `The previous component failed to compile with this error:

\`\`\`
${error}
\`\`\`

Failed code:
\`\`\`javascript
${failedCode}
\`\`\`

Please fix the component and return valid code.`;

    history.push({
      role: 'user',
      parts: [{ text: errorPrompt }],
    });

    // Call Gemini
    const systemPrompt = this.buildSystemPrompt();
    const response = await this.client.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: history,
      config: {
        systemInstruction: systemPrompt,
        maxOutputTokens: 8192,
      },
    });

    // Extract text content
    const fullResponse = response.text;

    if (!fullResponse) {
      throw new Error('Gemini did not return any text after retry');
    }

    // Extract component code
    const code = this.extractCodeFromResponse(fullResponse);

    if (!code) {
      throw new Error('Gemini did not return valid code after retry');
    }

    // Log retried code for debugging
    console.log('\n=== Retried Code (Attempt ' + attemptNumber + ') ===');
    console.log(code);
    console.log('=== End Retried Code ===\n');

    // Save model response to history
    history.push({
      role: 'model',
      parts: [{ text: fullResponse }],
    });

    conversations.set(conversationId, history);

    return { code, conversationId };
  }

  private buildSystemPrompt(): string {
    return `You are a React component generator. Generate a single React functional component named "App".

Requirements:
- Export a default function component named App
- Use React hooks (useState, useEffect, etc.) as needed
- Use Tailwind CSS classes for styling (Tailwind CDN is available)
- Create self-contained, interactive components
- Do NOT import React (it's available globally)
- Do NOT use any external dependencies beyond React and Tailwind
- Return only the component code inside a JavaScript code block

Example format:
\`\`\`javascript
export default function App() {
  const [count, setCount] = React.useState(0);

  return (
    <div className="p-8">
      <button
        onClick={() => setCount(count + 1)}
        className="px-4 py-2 bg-blue-500 text-white rounded"
      >
        Count: {count}
      </button>
    </div>
  );
}
\`\`\``;
  }

  private extractCodeFromResponse(response: string): string | null {
    // Extract code from markdown code blocks
    // Support multiple formats: ```javascript, ```jsx, ```typescript, ```tsx, or just ```
    const codeBlockRegex = /```(?:javascript|jsx?|typescript|tsx|js|ts)?\s*\n([\s\S]*?)```/;
    const match = response.match(codeBlockRegex);

    if (!match) {
      // Log the response for debugging
      console.log('Failed to extract code. Response received:');
      console.log(response.substring(0, 500) + (response.length > 500 ? '...' : ''));
      console.log('Response length:', response.length);
      console.log('Last 200 chars:', response.substring(Math.max(0, response.length - 200)));
      return null;
    }

    const extractedCode = match[1].trim();
    console.log('Extracted code length:', extractedCode.length);
    console.log('Last 100 chars of extracted code:', extractedCode.substring(Math.max(0, extractedCode.length - 100)));
    return extractedCode;
  }
}

// Timeout wrapper for generation
const GENERATION_TIMEOUT = 60_000; // 60 seconds

export async function generateWithTimeout(
  agent: StreamingUIAgent,
  prompt: string,
  conversationId: string
): Promise<{ code: string; conversationId: string }> {
  const timeoutPromise = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error('Timeout: generation took too long')), GENERATION_TIMEOUT)
  );

  return Promise.race([
    agent.generateComponent(prompt, conversationId),
    timeoutPromise
  ]);
}

export async function retryWithTimeout(
  agent: StreamingUIAgent,
  error: string,
  failedCode: string,
  conversationId: string,
  attemptNumber: number
): Promise<{ code: string; conversationId: string }> {
  const timeoutPromise = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error('Timeout: retry took too long')), GENERATION_TIMEOUT)
  );

  return Promise.race([
    agent.retryWithCompilationError(error, failedCode, conversationId, attemptNumber),
    timeoutPromise
  ]);
}
