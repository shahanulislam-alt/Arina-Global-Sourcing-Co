import { cloudflare } from '@cloudflare/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig(() => {
  const enableCloudflare = process.env.DISABLE_CLOUDFLARE_VITE !== '1';
  return {
    plugins: [
      react(),
      tailwindcss(),
      ...(enableCloudflare ? [cloudflare()] : []),
    ],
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
