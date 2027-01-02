// Vite config: React plugin, and a dev-server proxy so /api calls reach the FastAPI backend on port 8000.
// Set VITE_BASE when the app is served from a sub-path, for example /PROJECT_DARGON_PB_5/ on GitHub Pages.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:8000',
    },
  },
});
