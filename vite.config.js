import { defineConfig } from 'vite'
import { resolve, join } from 'node:path'
import fs from 'node:fs'
import sfxEditor from './tools/sfx-plugin.js'
import musicEditor from './tools/music-plugin.js'
import artSaver from './tools/art-plugin.js'

/** The build holds the game only: play.html becomes index.html, and art that only the asset lab uses stays out. */
function gameOnly() {
  let root
  return {
    name: 'canopeace-game-only', apply: 'build',
    configResolved(c) { root = c.root },
    closeBundle() {
      const dist = join(root, 'dist'), art = join(dist, 'art'); if (!fs.existsSync(join(dist, 'play.html'))) return
      fs.renameSync(join(dist, 'play.html'), join(dist, 'index.html'))
      for (const d of ['bodies', 'faces-original']) fs.rmSync(join(art, d), { recursive: true, force: true })
      // a plant needs one sheet: the cleaned one if there is one. Icons are drawn from /icons
      const norm = JSON.parse(fs.readFileSync(join(root, 'src/data/normalized.json'), 'utf8')), used = new Set(JSON.parse(fs.readFileSync(join(root, 'src/data/catalog.json'), 'utf8')).filter((e) => ['entity', 'shrub', 'weed'].includes(e.role) || ['mystery-sprout', 'sapling'].includes(e.id)).map((e) => e.id))
      for (const f of fs.readdirSync(join(art, 'idle'))) { const id = f.slice(0, -4); if (norm[id] || !used.has(id)) fs.rmSync(join(art, 'idle', f)) }
      for (const f of fs.readdirSync(join(art, 'norm'))) if (!norm[f.slice(0, -4)]) fs.rmSync(join(art, 'norm', f))
    },
  }
}

export default defineConfig({
  base: './',                                              // runs from any folder, like the frame on itch.io
  plugins: [sfxEditor(), musicEditor(), artSaver(), gameOnly()],
  server: {
    open: '/play.html',
    watch: { ignored: ['**/src/data/normalized.json', '**/assets/svg/**'] },
  },
  build: { rollupOptions: { input: { play: resolve(import.meta.dirname, 'play.html') } } },
})
