import { defineConfig } from 'vite'
import { resolve } from 'node:path'
import sfxEditor from './tools/sfx-plugin.js'
import musicEditor from './tools/music-plugin.js'
import artSaver from './tools/art-plugin.js'

export default defineConfig({
  plugins: [sfxEditor(), musicEditor(), artSaver()],
  server: {
    open: '/play.html',
    watch: { ignored: ['**/src/data/normalized.json', '**/assets/svg/**'] },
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
