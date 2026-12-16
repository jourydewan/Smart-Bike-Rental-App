// PLACEHOLDER (owned by Division 5 — PWA layer).
// Minimal config so the app runs; Division 5 adds the PWA plugin / manifest / service worker here.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Forward /api/* to the Express backend so the browser sees one origin.
    proxy: { '/api': 'http://localhost:3000' },
  },
});
