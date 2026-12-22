// Music side of the sound editor. Songs live in /music (not in git), the ones in use are copied to public/music.
// Missing copies are made whenever Vite starts, for the dev server and for a build.
import fs from 'node:fs'
import path from 'node:path'

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
export default function musicEditor() {
  let root, dir, file
  const read = () => JSON.parse(fs.readFileSync(file, 'utf8'))
  const sync = (m) => {
    fs.mkdirSync(path.join(root, 'public', 'music'), { recursive: true })
    for (const n of new Set(Object.values(m.slots).map((s) => s.track))) {
      const t = m.tracks[n]; if (!t) continue
      const to = path.join(root, 'public', t.file), from = path.join(dir, n)
      if (!fs.existsSync(to)) { if (fs.existsSync(from)) fs.copyFileSync(from, to); else console.warn(`[music] ${n} is not in the music folder`) }
    }
  }
  return {
    name: 'insanigrove-music',
    configResolved(c) { root = c.root; dir = path.join(root, 'music'); file = path.join(root, 'src', 'data', 'music.json'); sync(read()) },
    configureServer(server) {
      server.middlewares.use('/__music', async (req, res) => {
        const send = (code, body) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)) }
        try {
          const url = decodeURIComponent(req.url.split('?')[0]), songs = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /\.(mp3|ogg|wav|m4a)$/i.test(f)) : []
          if (url === '/map' && req.method === 'GET') return send(200, { ...read(), songs })
          if (url.startsWith('/file/')) {
            const n = url.slice(6); if (!songs.includes(n)) return send(404, { error: 'no such song' })
            const p = path.join(dir, n), size = fs.statSync(p).size, r = /bytes=(\d+)-(\d*)/.exec(req.headers.range ?? '')
            res.setHeader('Content-Type', 'audio/mpeg'); res.setHeader('Accept-Ranges', 'bytes')
            if (!r) { res.setHeader('Content-Length', size); return fs.createReadStream(p).pipe(res) }
            const a = +r[1], b = r[2] ? +r[2] : size - 1; res.statusCode = 206
            res.setHeader('Content-Range', `bytes ${a}-${b}/${size}`); res.setHeader('Content-Length', b - a + 1); return fs.createReadStream(p, { start: a, end: b }).pipe(res)
          }
          if (url === '/map' && req.method === 'POST') {
            let body = ''; for await (const c of req) body += c
            const m = JSON.parse(body), out = { slots: {}, tracks: {} }
            for (const [k, s] of Object.entries(m.slots)) out.slots[k] = { track: s.track, vol: Math.round((s.vol ?? 1) * 100) / 100, note: s.note ?? '' }
            for (const [n, t] of Object.entries(m.tracks)) { const base = n.replace(/\.[^.]+$/, ''); out.tracks[n] = { title: t.title || base.trim(), artist: t.artist || 'Unknown', file: `music/${slug(base)}${path.extname(n).toLowerCase()}`, bpm: +t.bpm || 100, offset: +t.offset || 0, start: +t.start || 0 } }
            fs.writeFileSync(file, JSON.stringify(out, null, 1) + '\n'); sync(out); return send(200, { ok: true })
          }
          send(404, { error: 'unknown endpoint' })
        } catch (e) { send(500, { error: String(e) }) }
      })
    },
  }
}
