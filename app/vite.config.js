import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Content lives at the repo root (../content), outside the app folder.
  server: { fs: { allow: ['..'] } },
  test: { environment: 'jsdom' },
});
