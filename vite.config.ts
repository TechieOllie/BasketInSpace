import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  css: {
    preprocessorOptions: {
      // Bootstrap 5.3 utilise encore @import et les fonctions Sass globales :
      // on masque ces avertissements, qui viennent de la bibliothèque et non du projet.
      scss: { quietDeps: true, silenceDeprecations: ["import", "global-builtin", "color-functions", "if-function"] },
    },
  },
  server: {
    proxy: {
      "/api": "http://localhost:3001",
    },
  },
})
