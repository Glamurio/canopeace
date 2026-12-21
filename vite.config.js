import { defineConfig } from 'vite'
import { resolve } from 'node:path'
import sfxEditor from './tools/sfx-plugin.js'

export default defineConfig({
  plugins: [sfxEditor()],
  server: {
    open: '/play.html',
  },
  build: {
    rollupOptions: {
      input: {
        lab: resolve(import.meta.dirname, 'index.html'),
        play: resolve(import.meta.dirname, 'play.html'),
        sfx: resolve(import.meta.dirname, 'sfx.html'),
      },
    },
  },
})
