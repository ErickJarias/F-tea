import { resolve } from 'path';
import { defineConfig } from 'vite';

export default defineConfig({
  root: 'src',
  publicDir: '../public',
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'src/index.html'),
        contenido: resolve(__dirname, 'src/contenido/index.html'),
        store: resolve(__dirname, 'src/store/index.html'),
        tienda: resolve(__dirname, 'src/tienda/index.html'),
        contacto: resolve(__dirname, 'src/contacto/index.html'),
        admin: resolve(__dirname, 'src/admin/index.html'),
        notFound: resolve(__dirname, 'src/404.html')
      },
      output: {
        manualChunks(id) {
          if (id.includes('three')) {
            return 'three-vendor';
          }
        }
      }
    }
  },
  server: {
    port: 3000,
    open: true
  }
});
