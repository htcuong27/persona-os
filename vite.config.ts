import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { personaLocalApiPlugin } from './scripts/viteLocalApiPlugin';

export default defineConfig({
  plugins: [react(), tailwindcss(), personaLocalApiPlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('/lucide-react/')) return 'vendor-icons';
            if (id.includes('/@xyflow/')) return 'vendor-xyflow';
            if (id.includes('/dexie/')) return 'vendor-dexie';
            return 'vendor-react';
          }
          if (id.includes('/src/i18n/')) return 'app-i18n';
          return undefined;
        },
      },
    },
  },
});
