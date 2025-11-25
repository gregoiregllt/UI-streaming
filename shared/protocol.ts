// Client → Server messages
export type ClientMessage =
  | { type: 'user_request'; prompt: string; conversationId?: string }
  | { type: 'compilation_error'; error: string; code: string; conversationId: string };

// Server → Client messages
export type ServerMessage =
  | { type: 'code_update'; code: string; conversationId: string }
  | { type: 'code_error'; error: string; attempt: number; maxAttempts: number }
  | { type: 'agent_status'; status: 'thinking' | 'generating' | 'retrying' | 'complete' | 'failed' | 'timeout' };
