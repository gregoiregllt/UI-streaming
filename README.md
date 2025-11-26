# Streaming UI ⚡

Real-time React component generator powered by **Google Gemini 2.5 Flash Lite**. Type a prompt, get a working component in a few seconds.

## ✨ Features

- ⚡ **Ultra-fast generation**: 887 tokens/second with Gemini 2.5 Flash Lite
- 🔄 **Stateful conversations**: Iteratively refine components
- 🛡️ **Auto-retry**: Up to 3 attempts with error context
- 🎨 **Live preview**: Real-time compilation and rendering
- 💬 **WebSocket streaming**: Bidirectional client-server communication

## 🚀 Quick Start

```bash
# 1. Install
npm install

# 2. Get API key
# Visit https://ai.google.dev/ and create a Gemini API key

# 3. Configure
cp .env.example .env
# Add GEMINI_API_KEY=your_key_here

# 4. Run
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and start generating components!

## 💡 Usage Examples

```
"Create a counter with increment and decrement buttons"
"Build a todo list with add and remove functionality"
"Make a color picker with RGB sliders"
```

Then refine:
```
"Make the buttons blue"
"Add animations when the count changes"
```

## 🏗️ Architecture

```
┌─────────────┐    WebSocket    ┌──────────────┐
│   Browser   │ ◄─────────────► │    Server    │
│             │                 │              │
│ • Sucrase   │                 │ • Gemini API │
│ • React CDN │                 │ • WebSocket  │
│ • Tailwind  │                 │ • TypeScript │
└─────────────┘                 └──────────────┘
```

**Key tech:**
- **AI**: Gemini 2.5 Flash Lite ($0.10/$0.40 per 1M tokens)
- **Runtime**: In-browser JSX compilation with Sucrase
- **Frontend**: React 18 (CDN), Vite, Tailwind CSS
- **Backend**: Node.js, WebSocket

## 📁 Project Structure

```
streaming-ui/
├── client/              # Vite frontend
│   ├── src/
│   │   ├── runtime/     # JSX compiler + module registry
│   │   ├── components/  # UI components
│   │   └── hooks/       # WebSocket hook
├── server/              # Node.js backend
│   ├── agent.ts         # Gemini integration
│   └── websocket.ts     # WebSocket server
└── shared/
    └── protocol.ts      # Type-safe messages
```

## ⚙️ How It Works

1. **User prompt** → WebSocket → Server
2. **Gemini generates** React component code (~0.5s)
3. **Sucrase compiles** JSX in browser
4. **Component renders** instantly
5. **Compilation error?** → Auto-retry with error context (up to 3x)

## ⚠️ Security Note

**This is a prototype for demo purposes.** It uses `new Function()` to execute dynamic code. Do NOT use in production without:
- iframe sandboxing
- Content Security Policy
- WebSocket authentication
- Rate limiting

## 🛠️ Common Issues

**"Invalid hook call" errors**
- Ensure `@vitejs/plugin-react` is NOT in package.json

**Components not rendering**
- Check that `window.React` is defined (React CDN loaded)
- Verify WebSocket connection in DevTools

## 📊 Performance

- **Response time**: 0.3-0.8 seconds
- **Token generation**: 887 tokens/second
- **Fastest proprietary model** (as of 2025)