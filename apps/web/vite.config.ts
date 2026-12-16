import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    exclude: ['@puppet-mon/sameboy-wasm'],
  },
  server: {
    fs: {
      allow: ['../..'],
    },
  },
});
