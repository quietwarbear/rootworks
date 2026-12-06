import { fileURLToPath } from 'node:url';
import { publicContentPlugin } from './scripts/public-content.mjs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react(), publicContentPlugin(fileURLToPath(new URL("..", import.meta.url)))],
  // Content lives at the repo root (../content), outside the app folder.
  server: { fs: { allow: ['..'] } },
  test: { environment: 'jsdom' },
});
