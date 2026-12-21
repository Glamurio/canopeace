import { defineConfig } from 'vite'
import { resolve } from 'node:path'

export default defineConfig({
  server: { open: '/play.html' },
  build: {
    rollupOptions: {
      input: { lab: resolve(import.meta.dirname, 'index.html'), play: resolve(import.meta.dirname, 'play.html') },
    },
  },
})
