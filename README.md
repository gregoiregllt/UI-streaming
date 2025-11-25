# Streaming UI - AI-Powered React Component Generator

A real-time React component generator powered by Claude AI. Generate and modify React components through natural language prompts, with live compilation and rendering in the browser.

## Features

- **Real-time Component Generation**: Claude AI generates React components from natural language prompts
- **Live Compilation**: Sucrase compiles JSX/TypeScript in the browser on the fly
- **Stateful Conversations**: Iteratively refine components with follow-up prompts
- **Automatic Error Recovery**: Up to 3 automatic retries with error context when compilation fails
- **Component Persistence**: Previous working component stays visible when new generation fails
- **WebSocket Communication**: Bidirectional streaming between client and server

## Prerequisites

- Node.js 18+ or Bun
- Anthropic API key ([Get one here](https://console.anthropic.com/))

## Setup

1. **Clone and install dependencies:**

```bash
npm install
```

2. **Create environment file:**

```bash
cp .env.example .env
```

3. **Add your Anthropic API key to `.env`:**

```
ANTHROPIC_API_KEY=sk-ant-your-key-here
```

## Running the Application

### Start both server and client:

```bash
npm run dev
```

This starts:
- WebSocket server on `ws://localhost:8080`
- Vite dev server on `http://localhost:3000`

### Or start them separately:

```bash
# Terminal 1: Start server
npm run dev:server

# Terminal 2: Start client
npm run dev:client
```

Then open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

1. Enter a prompt describing the component you want to create:
   - "Create a counter with increment and decrement buttons"
   - "Build a todo list with add and remove functionality"
   - "Make a color picker with RGB sliders"

2. Claude will generate the component and it will render live in the browser

3. Iteratively refine by adding more prompts:
   - "Make the buttons blue"
   - "Add a reset button"
   - "Add animations when the count changes"

4. Toggle "Show Code" to view the generated component source

## Architecture

### Key Components

- **Server** (`server/`)
  - `agent.ts`: Claude AI integration with stateful conversations
  - `websocket.ts`: WebSocket server handling client connections
  - `index.ts`: Server entry point

- **Client Runtime** (`client/src/runtime/`)
  - `compiler.ts`: Sucrase-based JSX/TS compiler running in browser
  - `module-registry.ts`: Component state management with observer pattern

- **Client Components** (`client/src/components/`)
  - `Shell.tsx`: Main UI orchestration
  - `UserInput.tsx`: Prompt input interface
  - `CodePreview.tsx`: Source code display
  - `ErrorBoundary.tsx`: Runtime error handling

- **Shared** (`shared/`)
  - `protocol.ts`: Type-safe WebSocket message contracts

### Technical Highlights

1. **Dynamic Component Execution**: Uses Sucrase + Function wrapper pattern to compile and execute JSX at runtime
2. **Dual React Avoidance**: Loads React from CDN, configures Vite with classic JSX to prevent hook errors
3. **Intelligent Retry**: Separate `compilation_error` message type prevents polluting conversation history
4. **WebSocket Proxy**: Vite proxies `/ws` to avoid CORS issues

## Error Handling

- **Compilation Errors**: Automatically retried up to 3 times with error context
- **Runtime Errors**: Caught by ErrorBoundary without crashing the app
- **Timeouts**: 30-second timeout on Claude requests
- **Component Fallback**: Previous working component remains visible on errors

## Security Note

⚠️ **This is a prototype for development/demo purposes only.** It uses `new Function()` to execute dynamic code, which has inherent security risks:

- No Content Security Policy (CSP)
- No code sandboxing
- Generated code has full DOM access
- No authentication on WebSocket

For production use, implement:
- iframe sandbox with postMessage
- Strict CSP headers
- WebSocket authentication
- Rate limiting
- Code sanitization

## Common Issues

### "Invalid hook call" errors
- Caused by dual React instances
- Solution: Ensure `@vitejs/plugin-react` is NOT in package.json

### Compilation errors not retrying
- Check browser console for WebSocket messages
- Verify `compilation_error` message type is used (not `user_request`)

### Components not rendering
- Check that React CDN loaded: `window.React` should be defined
- Verify WebSocket connection in browser DevTools

## Project Structure

```
streaming-ui/
├── client/              # Vite frontend
│   ├── index.html       # React CDN + Tailwind CDN
│   ├── vite.config.ts   # No React plugin, classic JSX
│   └── src/
│       ├── main.tsx
│       ├── runtime/     # JSX compiler + registry
│       ├── components/  # UI components
│       └── hooks/       # WebSocket hook
├── server/              # Node.js + WebSocket server
│   ├── index.ts
│   ├── agent.ts         # Claude integration
│   └── websocket.ts     # WebSocket handling
└── shared/
    └── protocol.ts      # Type-safe messages
```

## Development

### Build for production:

```bash
npm run build
```

### Preview production build:

```bash
npm run preview
```

## Technologies

- **AI**: Claude Sonnet 4 (Anthropic)
- **Frontend**: React 18, Vite, Tailwind CSS
- **Runtime**: Sucrase (JSX/TS compilation)
- **Backend**: Node.js, WebSocket (ws library)
- **Language**: TypeScript

## License

MIT

## Contributing

This is a prototype/demo project. Feel free to fork and experiment!
