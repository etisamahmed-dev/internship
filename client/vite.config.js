import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development the React app proxies API + Socket.io calls to the Express
// server, so there are no CORS issues and no URLs to configure.
const target = 'http://localhost:5000';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target, changeOrigin: true },
      '/socket.io': { target, ws: true, changeOrigin: true }
    }
  }
});
