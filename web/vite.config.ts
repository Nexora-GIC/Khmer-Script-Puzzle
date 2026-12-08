import { defineConfig, searchForWorkspaceRoot } from 'vite';
import react from '@vitejs/plugin-react';
import { msw } from 'msw/vite';

// In dev, /api/* is forwarded to the api so the browser sees one origin (no CORS, cookies just work).
// In production the reverse proxy does the same.
export default defineConfig(({ command }) => ({
  // msw serves its worker script in dev only (src/mocks/, VITE_MOCK=1).
  plugins: [react(), ...(command === 'serve' ? [msw({ mode: 'worker-only' })] : [])],
  server: {
    port: 5180,
    proxy: {
      '/api': {
        target: process.env.API_PROXY ?? 'http://localhost:3100',
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
    // The mock reads the real words from api/content/words.json.
    fs: { allow: [searchForWorkspaceRoot(process.cwd()), '../api/content'] },
  },
}));
