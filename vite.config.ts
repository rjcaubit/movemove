import { defineConfig } from 'vite';
import mkcert from 'vite-plugin-mkcert';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  // HTTPS opt-in for camera testing from other devices on the LAN.
  plugins: process.env.MOVEMOVE_LOCAL_HTTPS === '1' ? [mkcert()] : [],
  server: {
    host: process.env.MOVEMOVE_LOCAL_HTTPS === '1' ? '0.0.0.0' : 'localhost',
    port: 5173,
  },
  preview: {
    host: process.env.MOVEMOVE_LOCAL_HTTPS === '1' ? '0.0.0.0' : 'localhost',
    port: 5173,
  },
  build: {
    target: 'es2022',
    rollupOptions: {
      // Entrada do site em `/` e Coach em `/app/`.
      input: {
        index: fileURLToPath(new URL('./index.html', import.meta.url)),
        coach: fileURLToPath(new URL('./app/index.html', import.meta.url)),
      },
    },
    sourcemap: false,
    assetsInlineLimit: 0,
  },
  optimizeDeps: {
    exclude: ['@mediapipe/tasks-vision'],
  },
});
