import { defineConfig } from 'vite';

export default defineConfig({
  root: 'client',
  server: {
    port: 3000,
    // Proxy WebSocket to avoid CORS and hardcoded ports
    proxy: {
      '/ws': {
        target: 'ws://localhost:8080',
        ws: true,
      },
    },
  },
  // NO @vitejs/plugin-react - we use React from CDN to avoid dual React instances
  // Configure esbuild for classic JSX transform
  esbuild: {
    jsxFactory: 'React.createElement',
    jsxFragment: 'React.Fragment',
  },
  // Alias React imports to use ESM versions (for Shell component)
  resolve: {
    alias: {
      'react': 'https://esm.sh/react@18',
      'react-dom': 'https://esm.sh/react-dom@18',
    },
  },
  build: {
    outDir: '../dist/client',
  },
});
