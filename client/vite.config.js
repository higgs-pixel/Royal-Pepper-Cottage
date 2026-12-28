import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
// "single" mode packs the whole website into one HTML file for sharing a preview.
export default defineConfig(({ mode }) => ({
  define: { __VERCEL__: JSON.stringify(Boolean(process.env.VERCEL)) },
  plugins: [react(), ...(mode === 'single' ? [viteSingleFile()] : [])],
  build: { outDir: mode === 'single' ? 'dist-single' : 'dist', emptyOutDir: true, chunkSizeWarningLimit: 1200 },
  server: { port: 5173, fs: { allow: ['..'] }, proxy: { '/api': 'http://localhost:3001', '/photos': 'http://localhost:3001' } },
}));
