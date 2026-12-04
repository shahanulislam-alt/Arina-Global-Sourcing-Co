import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(process.cwd(), '.'),
      },
    },
    server: {
      host: true, // Listens on all network interfaces (0.0.0.0)
      watch: {
        ignored: ['**/data/**', '**/cad-backend/**', '**/.git/**'],
      },
    },
  };
});
