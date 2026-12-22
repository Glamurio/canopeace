// Dev-only Vite plugin behind the sound editor (sfx.html).
// Serves the full SFX library, lists the events the game code uses, and saves src/data/sfx.json,
// copying each chosen sound into public/sfx/. Nothing here ships in a build.
import fs from 'node:fs'
import path from 'node:path'

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export default function sfxEditor() {
  let root, lib, mapFile, outDir
  const send = (res, code, body, type = 'application/json') => { res.statusCode = code; res.setHeader('Content-Type', type); res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body)) }
  return {
    name: 'insanigrove-sfx-editor',
    apply: 'serve',
    configResolved(c) {
      root = c.root
      lib = process.env.INSANIGROVE_SFX || path.resolve(root, '..', '2000_Game_SFX_Collection', '2000 Game Sound FX Collection (OGG)')
      mapFile = path.join(root, 'src', 'data', 'sfx.json'); outDir = path.join(root, 'public', 'sfx')
    },
    configureServer(server) {
      server.middlewares.use('/__sfx', async (req, res) => {
        try {
          const url = decodeURIComponent(req.url.split('?')[0])
          if (url === '/library') {
            if (!fs.existsSync(lib)) return send(res, 200, { ok: false, lib, items: [] })
            const items = []
            for (const cat of fs.readdirSync(lib)) {
              const dir = path.join(lib, cat); if (!fs.statSync(dir).isDirectory()) continue
              for (const f of fs.readdirSync(dir)) if (/\.(ogg|wav|mp3)$/i.test(f)) items.push({ cat: cat.replace(/ - \(\d+\)$/, ''), name: f.replace(/\.[^.]+$/, ''), path: `${cat}/${f}` })
            }
            return send(res, 200, { ok: true, lib, items })
          }
          if (url.startsWith('/lib/')) {
            const p = path.resolve(lib, url.slice(5))
            if (!p.startsWith(path.resolve(lib)) || !fs.existsSync(p)) return send(res, 404, 'not found', 'text/plain')
            return send(res, 200, fs.readFileSync(p), 'audio/ogg')
          }
          if (url === '/events') {                       // every play('event') call in the game code
            const found = new Set()
            const walk = (d) => fs.readdirSync(d).forEach((f) => { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (/\.js$/.test(f)) for (const m of fs.readFileSync(p, 'utf8').matchAll(/play\('([a-zA-Z]+\.[a-zA-Z]+)'/g)) found.add(m[1]) })
            walk(path.join(root, 'src'))
            for (const m of fs.readFileSync(path.join(root, 'src', 'main.js'), 'utf8').matchAll(/'([a-z]+\.[a-zA-Z]+)'/g)) if (/^(tree|ui|pest|drop)\./.test(m[1])) found.add(m[1])
            return send(res, 200, [...found].sort())
          }
          if (url === '/map' && req.method === 'GET') return send(res, 200, fs.readFileSync(mapFile, 'utf8'))
          if (url === '/map' && req.method === 'POST') {
            let body = ''; for await (const c of req) body += c
            const incoming = JSON.parse(body), out = {}
            fs.mkdirSync(outDir, { recursive: true })
            for (const [ev, v] of Object.entries(incoming)) {
              if (!v.source && v.file) { out[ev] = { file: v.file, note: v.note ?? '', vol: v.vol ?? 1 }; continue }   // made for the game, not from the library
              if (!v.source) { out[ev] = { note: v.note ?? '', vol: v.vol ?? 1 }; continue }
              const src = path.resolve(lib, v.source)
              const name = slug(path.basename(v.source).replace(/\.[^.]+$/, '')) + path.extname(v.source).toLowerCase()
              if (src.startsWith(path.resolve(lib)) && fs.existsSync(src)) fs.copyFileSync(src, path.join(outDir, name))
              out[ev] = { file: `sfx/${name}`, source: v.source, note: v.note ?? '', vol: Math.round((v.vol ?? 1) * 100) / 100 }
            }
            // drop copies nothing points at any more
            const used = new Set(Object.values(out).map((v) => v.file && path.basename(v.file)))
            for (const f of fs.readdirSync(outDir)) if (!used.has(f)) fs.unlinkSync(path.join(outDir, f))
            fs.writeFileSync(mapFile, JSON.stringify(out, null, 1) + '\n')
            return send(res, 200, { ok: true, count: Object.keys(out).length })
          }
          send(res, 404, { error: 'unknown endpoint' })
        } catch (e) { send(res, 500, { error: String(e) }) }
      })
    },
  }
}
