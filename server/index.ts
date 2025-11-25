import { config } from 'dotenv';
import { createWebSocketServer } from './websocket';

// Load environment variables from .env file
config();

const WS_PORT = 8080;
const API_KEY = process.env.ANTHROPIC_API_KEY;

if (!API_KEY) {
  console.error('Error: ANTHROPIC_API_KEY environment variable is required');
  console.error('Please create a .env file with your API key:');
  console.error('  ANTHROPIC_API_KEY=sk-ant-...');
  process.exit(1);
}

// Start WebSocket server
const wss = createWebSocketServer(WS_PORT, API_KEY);

console.log('='.repeat(50));
console.log('🚀 Streaming UI Server Started');
console.log('='.repeat(50));
console.log(`WebSocket: ws://localhost:${WS_PORT}`);
console.log('Waiting for client connections...');
console.log('='.repeat(50));

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down server...');
  wss.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});
