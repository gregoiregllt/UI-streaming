import { defineConfig } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: 'client',
  server: {
    port: 3000,
    // Proxy WebSocket to avoid CORS and hardcoded ports
    proxy: {
      '/ws': {
        target: 'http://localhost:8080',
        ws: true,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/ws/, ''),
      },
    },
  },
  // NO @vitejs/plugin-react - we use React from CDN to avoid dual React instances
  // Configure esbuild for classic JSX transform
  esbuild: {
    jsxFactory: 'React.createElement',
    jsxFragment: 'React.Fragment',
    jsxInject: `import React from 'react'`,
  },
  // Make React external - use the CDN version
  optimizeDeps: {
    exclude: ['react', 'react-dom'],
  },
  resolve: {
    alias: {
      'react': path.resolve(__dirname, 'client/src/react-shim.js'),
      'react-dom/client': path.resolve(__dirname, 'client/src/react-dom-client-shim.js'),
      'react-dom': path.resolve(__dirname, 'client/src/react-dom-shim.js'),
    },
  },
  build: {
    outDir: '../dist/client',
    rollupOptions: {
      external: ['react', 'react-dom'],
    },
  },
});
