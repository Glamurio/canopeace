// Dev-only Vite plugin behind the Palette tab: writes normalised sprites into the project.
// Your source art in assets/ is never touched. Nothing here ships in a build.
import fs from 'node:fs'
import path from 'node:path'

export default function artSaver() {
  let root
  const send = (res, code, body) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)) }
  return {
    name: 'insanigrove-art-saver', apply: 'serve',
    configResolved(c) { root = c.root },
    configureServer(server) {
      server.middlewares.use('/__art', async (req, res) => {
        try {
          const file = path.join(root, 'src', 'data', 'normalized.json'), map = JSON.parse(fs.readFileSync(file, 'utf8'))
          if (req.method !== 'POST') return send(res, 200, map)
          let body = ''; for await (const c of req) body += c
          const m = JSON.parse(body)
          if (!/^[\w-]+$/.test(m.id ?? '')) return send(res, 400, { error: 'bad id' })
          const png = path.join(root, 'public', 'art', 'norm'), svg = path.join(root, 'assets', 'svg')
          const files = { sheet: path.join(png, m.id + '.png'), svg: path.join(svg, m.id + '.svg') }
          if (req.url.startsWith('/remove')) {
            for (const f of Object.values(files)) if (fs.existsSync(f)) fs.unlinkSync(f)
            delete map[m.id]
          } else if (req.url.startsWith('/save')) {
            fs.mkdirSync(png, { recursive: true }); fs.mkdirSync(svg, { recursive: true })
            if (m.sheet) fs.writeFileSync(files.sheet, Buffer.from(m.sheet.split(',')[1], 'base64'))
            if (m.svg) fs.writeFileSync(files.svg, m.svg)
            map[m.id] = { ...m.recipe, rev: (map[m.id]?.rev ?? 0) + 1 }
          } else return send(res, 404, { error: 'unknown endpoint' })
          fs.writeFileSync(file, JSON.stringify(Object.fromEntries(Object.entries(map).sort(([a], [b]) => a.localeCompare(b))), null, 1) + '\n')
          server.moduleGraph.onFileChange(file.replaceAll('\\', '/'))   // the game picks it up on its next reload
          send(res, 200, { ok: true, count: Object.keys(map).length })
        } catch (e) { send(res, 500, { error: String(e) }) }
      })
    },
  }
}
