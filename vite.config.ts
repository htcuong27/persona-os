import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { personaLocalApiPlugin } from './scripts/viteLocalApiPlugin';

export default defineConfig({
  plugins: [react(), tailwindcss(), personaLocalApiPlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-state-db': ['zustand', 'dexie'],
          'vendor-icons': ['lucide-react'],
        },
      },
    },
  },
});
