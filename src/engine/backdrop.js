// Draws the background of every biome as one SVG at the real screen size, so lines never stretch.
// Same look as the sprites (flat colours, a darker side, round outlines), but the outlines are tinted and get paler
// with distance. Only the plants have black outlines, so they always stand out.
// Drawn after photos of real places (Bieszczady, Alhama de Granada, Everglades, Picacho Peak, Ryoan-ji, Ergaki, Taman Negara, Tidore); Kilimanjaro and Fuji from memory.
import catalog from '../data/catalog.json'
import decor from '../data/decor.json'
import { PLOT, poolsFor } from './biomes.js'
import { sheetUrl, altUrl } from './tree.js'

const plants = Object.fromEntries(catalog.filter((e) => e.role === 'entity' || e.role === 'shrub').map((e) => [e.id, e]))

const rnd = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
const f = (v) => +v.toFixed(1)
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
const mix = (a, b, t) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, '0')).join('')

/** id is a biome, or 'beach' for the spare scene */
export function backdropSVG(id, W, H) {
  const s = H / 720, gy = H * PLOT.grass, r = rnd(id.length * 7919 + 13), n = (per) => Math.max(2, Math.round(W / (per * s)))
  let uid = 0
  const line = (c, w = 4) => `stroke="${c}" stroke-width="${f(w * s)}" stroke-linejoin="round" stroke-linecap="round"`
  const path = (d, fill, ol, w) => `<path d="${d}" fill="${fill}" ${ol ? line(ol, w) : ''}/>`
  const circ = (x, y, rx, ry = rx) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}"/>`
  /** several circles as one shape with one outline and a darker left side */
  const blob = (cs, fill, ol, w = 4, shade = mix(fill, ol, 0.16)) => {
    const k = `bd${uid++}`, all = cs.map((c) => circ(...c)).join(''), x0 = Math.min(...cs.map((c) => c[0] - c[2])), x1 = Math.max(...cs.map((c) => c[0] + c[2])), y = cs.reduce((a, c) => a + c[1], 0) / cs.length
    return `<g fill="${ol}" ${line(ol, w * 2)}>${all}</g><g fill="${fill}">${all}</g><clipPath id="${k}">${all}</clipPath><ellipse clip-path="url(#${k})" cx="${f(x0 + (x1 - x0) * 0.02)}" cy="${f(y)}" rx="${f((x1 - x0) * 0.4)}" ry="${f((x1 - x0) * 0.8)}" fill="${shade}"/>`
  }
  /** a small sleepy or smiling face, tinted like the thing it sits on */
  const face = (x, y, span, c, sleepy) => {
    const e = span * s / 2, k = s * span / 60, w = 3.4 * span / 60
    return (sleepy ? [-1, 1].map((d) => `<path d="M${f(x + d * e - 7 * k)} ${f(y)} q${f(7 * k)} ${f(7 * k)} ${f(14 * k)} 0" fill="none" ${line(c, w)}/>`).join('') : `<g fill="${c}">${circ(x - e, y, 4 * k, 5.5 * k)}${circ(x + e, y, 4 * k, 5.5 * k)}</g>`)
      + `<path d="M${f(x - 8 * k)} ${f(y + 5 * k)} q${f(8 * k)} ${f(9 * k)} ${f(16 * k)} 0" fill="none" ${line(c, w)}/><g fill="#ff8f9c" opacity=".55">${circ(x - e - 7 * k, y + 11 * k, 7 * k, 4.5 * k)}${circ(x + e + 7 * k, y + 11 * k, 7 * k, 4.5 * k)}</g>`
  }
  /** a rolling ridge. Returns the drawing and a function for its height at x */
  const ridge = (y, amp, waves, fill, ol, { w = 4, lite = mix(fill, '#ffffff', 0.22) } = {}) => {
    const p1 = r() * 6.3, p2 = r() * 6.3, at = (x) => y - amp * s * (0.55 + 0.32 * Math.sin(x / W * waves * 6.283 + p1) + 0.13 * Math.sin(x / W * waves * 14.1 + p2))
    const top = (dx, dy) => { let d = `M-30 ${f(at(-30 - dx) + dy)}`; for (let x = 0; x <= W + 30; x += 24 * s) d += ` L${f(x)} ${f(at(x - dx) + dy)}`; return d + ` L${W + 40} ${H + 20} L-40 ${H + 20}Z` }
    return { svg: path(top(0, 0), fill, ol, w) + path(top(46 * s, 24 * s), lite), at }
  }
  /** the highest point of a ridge between two places */
  const crest = (g, a, b) => { let m = W * a; for (let x = W * a; x < W * b; x += 10) if (g.at(x) < g.at(m)) m = x; return m }
  // ---- plants of the far background ----
  // These are the sprites of the game, without faces. Haze mixes them with the colour of the air, which also turns their black outlines soft.
  const used = new Set()
  const plant = (id, x, y, h) => {
    const e = plants[id], N = e.idle.frame, q = e.idle.pad, b = e.bbox, k = h / (b[3] - b[1]), rx = Math.min((b[2] - b[0]) * k * 0.34, h * 0.36); used.add(id)
    return `<ellipse cx="${f(x)}" cy="${f(y - rx * 0.05)}" rx="${f(rx)}" ry="${f(rx * 0.17)}" fill="#2f3d22" opacity=".3"/><use href="#bp-${id}" x="${f(x - (e.baseX + q) * k)}" y="${f(y - (b[3] + q) * k)}" width="${f(N * k)}" height="${f(N * k)}"/>`
  }
  // ---- rocks and grass (assets/decor), traced once to src/data/decor.json and painted in the colours of the biome ----
  const props = new Map()
  /** art = 'grass1', 'rocks1' or 'rocks2', g = colour of the grass, st = colour of the stone, h = height in units */
  const prop = (art, h, { g, st = g, ol }) => (x, y, k) => {
    const id = `bo-${art}-${(g + st + ol).replaceAll('#', '')}`, { box: [x0, y0, x1, y1], paths } = decor[art], w = h * (x1 - x0) / (y1 - y0) * k
    if (!props.has(id)) {
      const tone = (c) => { if (c === 'ol') return ol; if (c === 'blush') return mix('#ff9aa6', st, 0.35); const base = c[0] === 'g' ? g : st, n = +c.slice(1); return n > 0 ? mix(base, '#ffffff', n * 0.16) : mix(base, ol, -n * 0.17) }
      props.set(id, `<symbol id="${id}" viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}" overflow="visible"><g fill-rule="evenodd">${paths.map(([c, d]) => `<path fill="${tone(c)}" d="${d}"/>`).join('')}</g></symbol>`)
    }
    return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(w * 0.56)}" ry="${f(w * 0.09)}" fill="${ol}" opacity=".22"/><use href="#${id}" x="${f(x - w / 2)}" y="${f(y - h * k)}" width="${f(w)}" height="${f(h * k)}"/>`
  }
  const defs = () => [...props.values()].join('') + [...used].map((id) => { const e = plants[id], N = e.idle.frame; return `<symbol id="bp-${id}" viewBox="0 0 ${N} ${N}"><image href="${e.alt === 'spring' ? altUrl(id) : sheetUrl(id)}" width="${N * 2}" height="${N}" preserveAspectRatio="none"/></symbol>` }).join('')
  const haze = (air, k, art) => { const id = `bd${uid++}`, m = hex(air).reduce((q, v) => q + v, 0) / 3, a = hex(air).map((v) => Math.max(0, Math.min(1, (m + (v - m) * 2.7) / 255 * k))); return `<filter id="${id}" x="-5%" y="-20%" width="110%" height="140%" color-interpolation-filters="sRGB"><feColorMatrix values="${a.map((v, i) => [0, 1, 2].map((q) => (q === i ? f((1 - k) * 100) / 100 : 0)).join(' ') + ` 0 ${v.toFixed(3)}`).join(' ')} 0 0 0 1 0"/></filter><g filter="url(#${id})">${art}</g>` }
  /** a row of plants on a ridge: [id, height in units] picked at random, back to front */
  const stand = (per, ids, at, dy, skip) => { let last = ''; return row(per, (x) => { if (skip?.(x)) return ''; let q; do q = ids[Math.floor(r() * ids.length)]; while (ids.length > 1 && q[0] === last); last = q[0]; return plant(q[0], x, at(x) + dy * s, q[1] * (0.88 + r() * 0.24) * s) }) }
  const cloud = (x, y, w, c = '#ffffff', ol = '#a9cfe2') => {
    const h = w * 0.3, k = `bd${uid++}`, cs = [[x - w * 0.32, y - h * 0.32, w * 0.17], [x - w * 0.08, y - h * 0.7, w * 0.23], [x + w * 0.2, y - h * 0.45, w * 0.19], [x + w * 0.38, y - h * 0.22, w * 0.13]]
    return `<clipPath id="${k}"><rect x="${f(x - w)}" y="${f(y - w)}" width="${f(w * 2)}" height="${f(w)}"/></clipPath><g clip-path="url(#${k})">${blob(cs, c, ol, 3.5, mix(c, ol, 0.22))}</g><path d="M${f(x - w * 0.46)} ${f(y)} H${f(x + w * 0.5)}" ${line(ol, 3.5)}/>`
  }
  const clouds = (count, y0, y1, w0, w1, ...c) => Array.from({ length: count }, (_, i) => cloud((i + 0.25 + r() * 0.5) * W / count, H * (y0 + r() * (y1 - y0)), (w0 + r() * (w1 - w0)) * s, ...c)).join('')
  const row = (per, fn) => Array.from({ length: n(per) + 1 }, (_, i) => fn((i + (r() - 0.5) * 0.7) * W / n(per), i)).join('')
  /** a mountain from corner points, with a darker left face */
  const peak = (pts, fill, ol, w = 4) => {
    const top = pts.reduce((a, p) => (p[1] < a[1] ? p : a)), base = pts[pts.length - 1][1], d = 'M' + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join(' L') + 'Z'
    const left = pts.slice(0, pts.indexOf(top) + 1), k = `bd${uid++}`
    return path(d, fill, ol, w) + `<clipPath id="${k}"><path d="${d}"/></clipPath><path clip-path="url(#${k})" d="M${left.map((p) => `${f(p[0])} ${f(p[1])}`).join(' L')} L${f(top[0] - 14 * s)} ${f(top[1] + (base - top[1]) * 0.45)} L${f(top[0] + 16 * s)} ${f(top[1] + (base - top[1]) * 0.7)} L${f(top[0] - 10 * s)} ${f(base)}Z" fill="${mix(fill, ol, 0.17)}"/>` + path(d, 'none', ol, w)
  }
  // ---- the ground ----
  const gTop = gy + 8 * s
  const ground = (c, lip, ol, { step = 74, h = 13 } = {}) => {
    let d = `M-20 ${f(gTop)}`; const k = step * s
    for (let x = -20; x < W + k; x += k) d += ` Q${f(x + k / 2)} ${f(gTop - h * s)} ${f(x + k)} ${f(gTop)}`
    return path(d + ` V${H + 20} H-20Z`, c, ol, 4.5) + path(`${d} L${f(W + k)} ${f(gTop + 24 * s)} ${revScallop(k)} Z`, lip) + path(d, 'none', ol, 4.5)
  }
  const revScallop = (k) => { let e = ''; for (let x = W + k; x > -20 - k; x -= k) e += ` Q${f(x - k / 2)} ${f(gTop + 42 * s)} ${f(x - k)} ${f(gTop + 24 * s)}`; return e }
  /** soft, outline-free patches, larger towards the front */
  const patches = (c, per = 210) => row(per, (x) => { const t = r(), y = gTop + (60 + t * 0.85 * (H - gTop - 60 * s) / s) * s, w = (70 + r() * 90) * s * (0.6 + t * 0.7); return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(w)}" ry="${f(w * 0.2)}" fill="${c}"/>` })
  /** small things on the ground, never in or against a pool: fn(x, y, scale) */
  const wet = id === 'beach' ? [] : poolsFor(id, W, H)
  const scatter = (per, fn) => row(per, (x) => { const t = r(); const y = gTop + 52 * s + t * (H - gTop - 74 * s); return wet.some((p) => Math.abs(x - p.x) < p.rx * 1.3 && Math.abs(y - 8 * s - p.y) < p.ry * 1.3 + 18 * s) ? '' : fn(x, y, s * (0.75 + t * 0.55)) })
  const tuft = (c, ol) => (x, y, k) => path(`M${f(x - 14 * k)} ${f(y)} Q${f(x - 13 * k)} ${f(y - 12 * k)} ${f(x - 17 * k)} ${f(y - 18 * k)} Q${f(x - 7 * k)} ${f(y - 14 * k)} ${f(x - 5 * k)} ${f(y - 7 * k)} Q${f(x - 4 * k)} ${f(y - 20 * k)} ${f(x + 1 * k)} ${f(y - 27 * k)} Q${f(x + 6 * k)} ${f(y - 18 * k)} ${f(x + 5 * k)} ${f(y - 7 * k)} Q${f(x + 9 * k)} ${f(y - 15 * k)} ${f(x + 18 * k)} ${f(y - 17 * k)} Q${f(x + 13 * k)} ${f(y - 9 * k)} ${f(x + 14 * k)} ${f(y)}Z`, c, ol, 2.6)
  const stone = (c, ol) => (x, y, k) => path(`M${f(x - 15 * k)} ${f(y)} Q${f(x - 17 * k)} ${f(y - 12 * k)} ${f(x - 4 * k)} ${f(y - 14 * k)} Q${f(x + 13 * k)} ${f(y - 15 * k)} ${f(x + 16 * k)} ${f(y)}Z`, c, ol, 2.6) + path(`M${f(x - 12 * k)} ${f(y - 2 * k)} Q${f(x - 13 * k)} ${f(y - 10 * k)} ${f(x - 4 * k)} ${f(y - 11 * k)} Q${f(x - 7 * k)} ${f(y - 6 * k)} ${f(x - 5 * k)} ${f(y - 2 * k)}Z`, mix(c, ol, 0.2))
  const flower = (cols, ol) => (x, y, k) => { const c = cols[Math.floor(r() * cols.length)]; return `<path d="M${f(x)} ${f(y)} v${f(-12 * k)}" ${line(ol, 2.6)}/><g fill="${c}" ${line(ol, 2)}>${[0, 1, 2, 3, 4].map((i) => circ(x + Math.cos(i * 1.257 - 1.57) * 5 * k, y - 16 * k + Math.sin(i * 1.257 - 1.57) * 5 * k, 3.6 * k)).join('')}</g><g fill="#ffe27a">${circ(x, y - 16 * k, 3 * k)}</g>` }
  const pool = (p, c, ol, extra = '') => `<g fill="${c}" ${line(ol, 4)}>${circ(p.x, p.y, p.rx, p.ry)}</g><g fill="${mix(c, '#ffffff', 0.28)}">${circ(p.x - p.rx * 0.3, p.y - p.ry * 0.3, p.rx * 0.42, p.ry * 0.3)}${circ(p.x + p.rx * 0.42, p.y + p.ry * 0.34, p.rx * 0.2, p.ry * 0.13)}</g>${extra}`
  const pad = (x, y, k, c, ol) => path(`M${f(x)} ${f(y)} L${f(x + 15 * k)} ${f(y - 4 * k)} A${f(17 * k)} ${f(7 * k)} 0 1 1 ${f(x + 11 * k)} ${f(y - 6 * k)}Z`, c, ol, 2.4)

  const scenes = {
    forest() {
      const far = ridge(gy - 52 * s, 120, 1.3, '#a9d3cf', '#7fb3b4'), mid = ridge(gy - 26 * s, 74, 1.8, '#b5dd94', '#7fb26c'), near = ridge(gy - 2 * s, 40, 2.3, '#cdeb9f', '#8fbf6a')
      return clouds(n(430), 0.27, 0.37, 130, 210) + far.svg + ((x) => face(x, far.at(x) + 30 * s, 48, '#6fa3a6', true))(crest(far, 0.2, 0.75))
        + haze('#a9d8cc', 0.72, stand(44, [['siberian-fir', 74], ['norway-spruce', 66], ['douglas-fir', 78], ['european-beech', 58]], mid.at, 14)) + mid.svg
        + haze('#c4e6b0', 0.59, stand(120, [['english-oak', 78], ['silver-birch', 74], ['linden', 72], ['hornbeam', 66], ['common-ash', 74]], mid.at, 20)) + near.svg + haze('#cdeaa8', 0.49, stand(230, [['hazel', 58], ['cherry-laurel', 34], ['hawthorn', 36], ['rowan', 66]], near.at, 16))
        + ground('#e3f0b4', '#c4e48f', '#83b25c') + patches('#d5e9a0') + scatter(420, tuft('#b2da7c', '#83b25c')) + scatter(260, flower(['#ffffff', '#ffc7d6', '#ffe48a', '#cbbcf2'], '#83b25c')) + scatter(420, prop('grass1', 26, { g: '#a9d873', ol: '#7aa955' })) + scatter(900, prop('rocks1', 34, { g: '#a9d873', st: '#d0cdc6', ol: '#8d8a80' })) + scatter(1000, prop('rocks2', 40, { g: '#a9d873', st: '#d0cdc6', ol: '#8d8a80' }))
    },
    orchard() {
      const far = ridge(gy - 66 * s, 104, 1.1, '#c3bfe2', '#9b95c4'), mid = ridge(gy - 24 * s, 92, 1.4, '#ecd08a', '#c49a56'), near = ridge(gy - 2 * s, 40, 2, '#f3dd9b', '#cfa65c')
      const groves = [0, 1, 2].map((q) => haze('#d3dab6', 0.64 - q * 0.04, row(66, (x) => plant(r() < 0.7 ? 'olive' : ['almond', 'orange-tree', 'lemon-tree'][Math.floor(r() * 3)], x + q * 20 * s, mid.at(x) + (26 + q * 22) * s, (32 + q * 7) * s)))).join('')
      return clouds(n(620), 0.26, 0.34, 110, 170) + far.svg + ((x) => face(x, far.at(x) + 32 * s, 48, '#8d86b8'))(crest(far, 0.32, 0.61)) + mid.svg
        + groves + haze('#cfdab4', 0.53, [0.13, 0.152, 0.47, 0.9, 0.922].map((q, i) => plant('italian-cypress', W * q, near.at(W * q) + 9 * s, (118 + (i % 3) * 16) * s)).join('') + plant('stone-pine', W * 0.3, near.at(W * 0.3) + 9 * s, 108 * s) + plant('stone-pine', W * 0.6, near.at(W * 0.6) + 9 * s, 98 * s)) + near.svg
        + ground('#f8e6b2', '#eccf80', '#c79c50') + patches('#f2dba0') + scatter(360, tuft('#e6c26a', '#c0954a')) + scatter(620, stone('#e9dcc6', '#bfa888')) + scatter(480, prop('grass1', 26, { g: '#d8c670', ol: '#ab8a45' })) + scatter(900, prop('rocks1', 34, { g: '#d8c670', st: '#e6d3b6', ol: '#a98d68' })) + scatter(900, prop('rocks2', 40, { g: '#d8c670', st: '#e6d3b6', ol: '#a98d68' })) + scatter(420, flower(['#c9b3f0', '#ff9a86'], '#b08d4a'))
    },
    swamp() {
      const waves = (c) => row(120, (x) => { const y = gy - (10 + r() * 34) * s; return `<path d="M${f(x)} ${f(y)} q${f(9 * s)} ${f(-6 * s)} ${f(18 * s)} 0 t${f(18 * s)} 0" fill="none" ${line(c, 3)}/>` })
      return clouds(n(620), 0.3, 0.34, 120, 180, '#ffffff', '#b7d6d8')
        + haze('#d2e9ea', 0.78, stand(40, [['bald-cypress', 112], ['red-maple', 88], ['eastern-cottonwood', 92]], () => gy - 40 * s, 0))
        + haze('#c3dfd2', 0.69, stand(58, [['bald-cypress', 100], ['red-maple', 76], ['bald-cypress', 90], ['eastern-cottonwood', 74]], () => gy - 38 * s, 0))
        + `<rect x="-20" y="${f(gy - 46 * s)}" width="${W + 40}" height="${f(90 * s)}" fill="#a9d6cf"/><path d="M-20 ${f(gy - 46 * s)} H${W + 20}" ${line('#86b9b3', 4)}/>` + waves('#cdebe5')
        + haze('#c6dfc8', 0.49, [['spanish-moss', 0.1, 138], ['black-mangrove', 0.3, 106], ['bald-cypress', 0.44, 154], ['spanish-moss', 0.6, 128], ['weeping-willow', 0.77, 116], ['bald-cypress', 0.93, 162]].map(([q, x, h]) => plant(q, W * x, gy - 8 * s, h * s)).join('') + row(300, (x) => [0, 1, 2].slice(0, 2 + Math.round(r())).map((q) => plant('cattail', x + (q * 26 + r() * 8) * s, gy + (4 + r() * 6) * s, (34 + r() * 20) * s)).join('')))
        + ground('#cdd9a2', '#b2cc84', '#7f9a5e') + patches('#bfcf92') + scatter(380, tuft('#a2c27a', '#748f56')) + scatter(300, prop('grass1', 26, { g: '#9cc173', ol: '#6d8a50' })) + scatter(1000, prop('rocks1', 34, { g: '#9cc173', st: '#b9bba6', ol: '#7d7f6b' })) + scatter(800, prop('rocks2', 40, { g: '#9cc173', st: '#b9bba6', ol: '#7d7f6b' }))
        + poolsFor(id, W, H).map((p) => pool(p, '#93cbc6', '#5f9490', pad(p.x + p.rx * 0.5, p.y - p.ry * 0.3, s * 1.1, '#9ed088', '#5f9490') + pad(p.x - p.rx * 0.55, p.y + p.ry * 0.42, s * 1.2, '#9ed088', '#5f9490'))).join('')
    },
    desert() {
      const b = gy + 10 * s, X = W * 0.74, u = s * 0.92, P = (l) => l.map(([x, y]) => [X + x * u, b - y * u])
      const far = ridge(gy - 34 * s, 90, 1.6, '#e8b9b0', '#c98e8c'), near = ridge(gy, 42, 1.7, '#f7d795', '#d9a65c')
      const butte = peak(P([[-330, 0], [-190, 84], [-150, 128], [-132, 176], [-96, 190], [-62, 178], [-20, 170], [58, 168], [92, 184], [128, 178], [142, 124], [230, 78], [360, 0]]), '#eda583', '#b96f5e', 4.5)
      const strata = `<path d="M${f(X - 128 * u)} ${f(b - 122 * u)} q${f(60 * u)} ${f(12 * u)} ${f(120 * u)} 0 t${f(118 * u)} ${f(4 * u)}" fill="none" ${line('#cf8469', 3.5)}/><path d="M${f(X - 92 * u)} ${f(b - 46 * u)} q${f(40 * u)} ${f(-14 * u)} ${f(90 * u)} 0" fill="none" ${line('#cf8469', 3.5)}/>`
      const rip = scatter(150, (x, y, k) => `<path d="M${f(x)} ${f(y)} q${f(16 * k)} ${f(-9 * k)} ${f(32 * k)} 0 t${f(32 * k)} 0" fill="none" ${line('#e6bd76', 3.4)}/>`)
      return clouds(n(520), 0.26, 0.33, 140, 200, '#fffaf0', '#e5c9b4') + far.svg + butte + strata + face(X, b - 146 * u, 54, '#a85f50') + near.svg
        + haze('#dcdcc0', 0.63, stand(110, [['saguaro', 52], ['prickly-pear', 24], ['western-juniper', 46], ['joshua-tree', 48], ['barrel-cactus', 18]], near.at, 6)) + haze('#d8dcb8', 0.47, stand(390, [['saguaro', 104], ['joshua-tree', 96], ['organ-pipe-cactus', 74], ['soaptree-yucca', 84]], near.at, 18))
        + ground('#fbe3ae', '#f3cd86', '#d59f55', { step: 120, h: 9 }) + patches('#f6d899') + rip + scatter(480, stone('#e9bd94', '#c08a63')) + scatter(760, prop('grass1', 26, { g: '#cdc98a', ol: '#a59251' })) + scatter(560, prop('rocks1', 34, { g: '#cdc98a', st: '#e2a883', ol: '#ab6f54' })) + scatter(900, prop('rocks2', 40, { g: '#cdc98a', st: '#e2a883', ol: '#ab6f54' }))
    },
    savannah() {
      const b = gy + 6 * s, X = W * 0.34, P = (l) => l.map(([x, y]) => [X + x * s, b - y * s]), far = ridge(gy - 22 * s, 40, 1.4, '#d9cf9e', '#b3a56c'), near = ridge(gy, 34, 2.1, '#f1d687', '#cda24e')
      const kili = peak(P([[-470, 0], [-300, 66], [-170, 130], [-108, 172], [-60, 188], [20, 190], [66, 178], [120, 136], [280, 62], [470, 0]]), '#b9b7dd', '#8883b4', 4.5)
      const snow = path('M' + P([[-122, 162], [-108, 172], [-60, 188], [20, 190], [66, 178], [88, 162], [66, 148], [48, 160], [26, 138], [4, 158], [-22, 142], [-46, 160], [-70, 144], [-92, 158]]).map((p) => p.map(f).join(' ')).join(' L') + 'Z', '#ffffff', '#8883b4', 4)
      return clouds(n(700), 0.26, 0.32, 130, 180, '#fffdf4', '#e3d3b0') + kili + snow + face(X - 14 * s, b - 104 * s, 58, '#6f6a9e', true) + cloud(X - 210 * s, b - 62 * s, 200 * s, '#fffdf8', '#cfc6de') + cloud(X + 220 * s, b - 54 * s, 230 * s, '#fffdf8', '#cfc6de')
        + far.svg + haze('#dad9b8', 0.68, stand(120, [['umbrella-thorn-acacia', 50], ['baobab', 52], ['fever-tree', 46], ['umbrella-thorn-acacia', 42]], far.at, 12)) + near.svg
        + haze('#d8d8b0', 0.47, [['umbrella-thorn-acacia', 0.1, 128], ['baobab', 0.57, 122], ['candelabra-tree', 0.7, 84], ['umbrella-thorn-acacia', 0.87, 142]].map(([q, x, h]) => plant(q, W * x, near.at(W * x) + 16 * s, h * s)).join('') + row(120, (x) => plant('thatching-grass', x, near.at(x) + 24 * s, 24 * s)))
        + ground('#f6dc9a', '#e9c266', '#bf9040') + patches('#efcf86') + scatter(260, tuft('#e4bb58', '#b98a3a')) + scatter(230, prop('grass1', 26, { g: '#e0b850', ol: '#ad8033' })) + scatter(900, prop('rocks1', 34, { g: '#e0b850', st: '#d3ab88', ol: '#94694c' })) + scatter(820, prop('rocks2', 40, { g: '#e0b850', st: '#d3ab88', ol: '#94694c' }))
    },
    zen() {
      const b = gy + 4 * s, X = W * 0.3, P = (l) => l.map(([x, y]) => [X + x * s, b - y * s])
      const fuji = path(`M${f(X - 400 * s)} ${f(b)} C${f(X - 190 * s)} ${f(b - 50 * s)} ${f(X - 96 * s)} ${f(b - 140 * s)} ${f(X - 46 * s)} ${f(b - 192 * s)} Q${f(X)} ${f(b - 201 * s)} ${f(X + 46 * s)} ${f(b - 192 * s)} C${f(X + 96 * s)} ${f(b - 140 * s)} ${f(X + 190 * s)} ${f(b - 50 * s)} ${f(X + 400 * s)} ${f(b)}Z`, '#a9c3e6', '#7b97c4', 4.5)
      const cap = path('M' + P([[-46, 192], [0, 197], [46, 192], [84, 152], [64, 139], [46, 153], [24, 133], [0, 152], [-24, 134], [-44, 153], [-66, 139], [-84, 152]]).map((p) => p.map(f).join(' ')).join(' L') + 'Z', '#ffffff', '#7b97c4', 4)
      const back = ridge(gy - 40 * s, 60, 2, '#b9dcb0', '#86b388'), wy = gy - 50 * s, roof = wy - 4 * s, step = 150 * s
      const trees = haze('#e2d8e0', 0.46, stand(96, [['cherry-blossom', 144], ['japanese-maple', 128], ['moso-bamboo', 148], ['ginkgo', 152], ['japanese-mountain-cherry', 138], ['japanese-black-pine', 132], ['windmill-palm', 136]], () => wy, 16, (x) => Math.abs(x - X) < 140 * s))
      let wall = `<rect x="-20" y="${f(wy)}" width="${W + 40}" height="${f(62 * s)}" fill="#f3d3a4" ${line('#a07c5e', 4)}/><rect x="-20" y="${f(gy - 2 * s)}" width="${W + 40}" height="${f(14 * s)}" fill="#d9c8b4" ${line('#a07c5e', 3)}/>`
      for (let x = step * 0.4; x < W; x += step) wall += `<rect x="${f(x)}" y="${f(wy)}" width="${f(12 * s)}" height="${f(50 * s)}" fill="#c99a72" ${line('#a07c5e', 3)}/>`
      wall += path(`M-20 ${f(roof - 24 * s)} H${W + 20} V${f(roof + 10 * s)} H-20Z`, '#8fa0b8', '#5f6f8a', 4) + row(26, (x, i) => { const q = i * 26 * s; return `<path d="M${f(q)} ${f(roof - 22 * s)} V${f(roof + 9 * s)}" ${line('#75869f', 3)}/>` }) + `<rect x="-20" y="${f(roof - 32 * s)}" width="${W + 40}" height="${f(11 * s)}" rx="${f(5 * s)}" fill="#a9b7ca" ${line('#5f6f8a', 3.5)}/>`
      let rake = ''; for (let y = gTop + 46 * s; y < H; y += 21 * s) rake += `<path d="M-20 ${f(y)} Q${f(W * 0.25)} ${f(y - 9 * s)} ${f(W * 0.5)} ${f(y)} T${W + 20} ${f(y)}" fill="none" ${line('#dfd6c3', 3.2)}/>`
      const isle = (x, y, k) => `<g fill="#f7f2e6" ${line('#dfd6c3', 3.2)}>${circ(x, y, 104 * k, 32 * k)}${circ(x, y, 88 * k, 26 * k)}</g><g fill="#b9d694" ${line('#86a566', 3.4)}>${circ(x, y, 70 * k, 19 * k)}</g>` + prop('rocks1', 58, { g: '#a9cf86', st: '#bfc4cb', ol: '#7f8592' })(x - 6 * k, y + 5 * k, k)
      const p = poolsFor(id, W, H)[0]
      return clouds(n(560), 0.27, 0.34, 120, 180, '#ffffff', '#bcd0e4') + fuji + cap + face(X, b - 114 * s, 54, '#5f7cac') + back.svg + trees + wall + ground('#f7f2e6', '#eae1cd', '#b9ab90', { step: 300, h: 3 }) + rake + isle(W * 0.17, gTop + 62 * s, s * 0.8) + isle(W * 0.88, gTop + 54 * s, s * 0.7)
        + `<g fill="none" ${line('#dfd6c3', 3.2)}>${circ(p.x, p.y, p.rx * 1.3, p.ry * 1.42)}${circ(p.x, p.y, p.rx * 1.17, p.ry * 1.22)}</g>` + pool(p, '#9fd3e0', '#6b9fb2', pad(p.x + p.rx * 0.55, p.y - p.ry * 0.25, s * 1.1, '#a5d290', '#6b9f7a') + pad(p.x - p.rx * 0.5, p.y + p.ry * 0.45, s * 1.2, '#a5d290', '#6b9f7a'))
        + Array.from({ length: 9 }, (_, i) => { const a = i / 9 * 6.283 + 0.3; return stone('#cfd2d6', '#8f949e')(p.x + Math.cos(a) * p.rx * 1.03, p.y + Math.sin(a) * p.ry * 1.05 + 5 * s, s * (0.8 + r() * 0.5)) }).join('')
    },
    alpine() {
      const b = gy - 20 * s, k = Math.max(3, Math.round(W / (420 * s))), st = (W + 160 * s) / k
      const tops = Array.from({ length: k }, (_, i) => ({ x: -80 * s + st * (i + 0.5) + (r() - 0.5) * st * 0.25, h: (112 + (i % 2 ? 48 : 0) + r() * 16) * s })), hi = tops.reduce((a, q) => (q.h > a.h && q.x > W * 0.15 && q.x < W * 0.85 ? q : a), tops[Math.floor(k / 2)])
      const mts = [...tops].sort((a, q) => a.h - q.h).map((m) => { const w = st * 0.74, h = m.h, pt = (x, y) => [m.x + x * w, b - y * h]
        return peak([pt(-1, 0), pt(-0.52, 0.5), pt(-0.36, 0.58), pt(-0.1, 0.94), pt(0, 1), pt(0.12, 0.92), pt(0.34, 0.6), pt(0.5, 0.52), pt(1, 0)], '#b9c6ea', '#8391c2', 4.5) + path('M' + [pt(-0.27, 0.7), pt(-0.1, 0.94), pt(0, 1), pt(0.12, 0.92), pt(0.27, 0.7), pt(0.17, 0.62), pt(0.09, 0.74), pt(0, 0.6), pt(-0.09, 0.73), pt(-0.18, 0.62)].map((p) => p.map(f).join(' ')).join(' L') + 'Z', '#ffffff', '#8391c2', 4) + (m === hi ? face(m.x, b - h * 0.52, 46, '#7180b6') : '') }).join('')
      const near = ridge(gy, 34, 1.9, '#d3e8d6', '#8fb7a4')
      return clouds(n(520), 0.26, 0.33, 120, 190, '#ffffff', '#bccbe6') + mts + `<rect x="-20" y="${f(b - 14 * s)}" width="${W + 40}" height="${f(60 * s)}" fill="#a8d8ea" ${line('#7fb2cc', 4)}/>` + row(150, (x) => `<path d="M${f(x)} ${f(b + (2 + r() * 14) * s)} h${f(34 * s)}" ${line('#d8f1f8', 3.4)}/>`)
        + haze('#bfdce2', 0.71, stand(40, [['siberian-fir', 62], ['douglas-fir', 68], ['norway-spruce', 56], ['blue-spruce', 60], ['balsam-fir', 58]], () => gy - 14 * s, 0)) + near.svg + haze('#cfe6e2', 0.49, stand(104, [['siberian-fir', 86], ['subalpine-fir', 82], ['norway-spruce', 76], ['blue-spruce', 80], ['european-larch', 74], ['aspen', 76]], near.at, 20))
        + ground('#e4efe2', '#ffffff', '#93b4aa') + patches('#ffffff', 170) + patches('#d2e6d0', 260) + scatter(420, tuft('#b0d3ae', '#7da58e')) + scatter(560, prop('grass1', 26, { g: '#a9d0ae', ol: '#74a087' })) + scatter(640, prop('rocks1', 34, { g: '#a9d0ae', st: '#cdd5e2', ol: '#8490a6' })) + scatter(1000, prop('rocks2', 40, { g: '#a9d0ae', st: '#cdd5e2', ol: '#8490a6' })) + scatter(420, flower(['#ff8f8a', '#c7b8f0'], '#7da58e'))
    },
    tropical() {                                       // Malayan rainforest: misty hills, a wall of crowns, giants above it, a tea-coloured river
      const ol = '#4f9270', hx = W * 0.3
      const dome = (x, w, h, c, o) => path(`M${f(x - w)} ${f(gy)} C${f(x - w * 0.86)} ${f(gy - h * 0.7)} ${f(x - w * 0.62)} ${f(gy - h)} ${f(x - w * 0.08)} ${f(gy - h)} C${f(x + w * 0.5)} ${f(gy - h)} ${f(x + w * 0.8)} ${f(gy - h * 0.66)} ${f(x + w)} ${f(gy)}Z`, c, o, 4) + path(`M${f(x - w * 0.95)} ${f(gy)} C${f(x - w * 0.82)} ${f(gy - h * 0.68)} ${f(x - w * 0.6)} ${f(gy - h * 0.97)} ${f(x - w * 0.14)} ${f(gy - h * 0.97)} C${f(x - w * 0.5)} ${f(gy - h * 0.7)} ${f(x - w * 0.42)} ${f(gy - h * 0.4)} ${f(x - w * 0.55)} ${f(gy)}Z`, mix(c, o, 0.18))
      const mist = (y, w) => row(330, (x) => `<ellipse cx="${f(x)}" cy="${f(y + r() * 14 * s)}" rx="${f(w * s * (0.8 + r() * 0.5))}" ry="${f(13 * s)}" fill="#ffffff" opacity=".6"/>`)
      const fern = (x, y, k, c = '#8fce7c', o = ol) => [-1, -0.62, -0.2, 0.24, 0.64, 1].map((a) => path(`M${f(x)} ${f(y)} Q${f(x + a * 26 * k)} ${f(y - (64 - Math.abs(a) * 16) * k)} ${f(x + a * 62 * k)} ${f(y - (66 - Math.abs(a) * 40) * k)} Q${f(x + a * 40 * k)} ${f(y - (34 - Math.abs(a) * 10) * k)} ${f(x + 5 * k)} ${f(y)}Z`, c, o, 3)).join('')
      const river = gy - 30 * s, leaf = (x, y, k) => { const c = ['#e59a62', '#d9b45c', '#c9835f'][Math.floor(r() * 3)], a = Math.round(r() * 80 - 40); return `<g transform="rotate(${a} ${f(x)} ${f(y)})">${path(`M${f(x - 12 * k)} ${f(y)} Q${f(x)} ${f(y - 11 * k)} ${f(x + 12 * k)} ${f(y)} Q${f(x)} ${f(y + 9 * k)} ${f(x - 12 * k)} ${f(y)}Z`, c, '#a5694a', 2.6)}<path d="M${f(x - 7 * k)} ${f(y)} H${f(x + 7 * k)}" ${line('#a5694a', 2)}/></g>` }
      const shroom = (x, y, k) => path(`M${f(x - 4 * k)} ${f(y)} L${f(x - 3 * k)} ${f(y - 12 * k)} H${f(x + 3 * k)} L${f(x + 4 * k)} ${f(y)}Z`, '#fff3df', '#a5806c', 2.6) + path(`M${f(x - 12 * k)} ${f(y - 11 * k)} Q${f(x)} ${f(y - 30 * k)} ${f(x + 12 * k)} ${f(y - 11 * k)}Z`, '#ff9d8a', '#a5806c', 2.6)
      return clouds(n(520), 0.27, 0.32, 130, 200, '#ffffff', '#b9dcdc') + dome(W * 0.62, 330 * s, 120 * s, '#c5e6dc', '#94c4b8') + dome(W * 0.92, 260 * s, 150 * s, '#bbe2d4', '#8bbfae') + dome(hx, 270 * s, 204 * s, '#afdcc8', '#7bb59e') + face(hx - 8 * s, gy - 164 * s, 54, '#629a84', true) + mist(gy - 84 * s, 150)
        + `<rect x="-20" y="${f(gy - 82 * s)}" width="${W + 40}" height="${f(70 * s)}" fill="#a4d8b4"/>` + haze('#b6dfcb', 0.72, stand(58, [['mango', 84], ['chinese-banyan', 88], ['breadfruit', 92], ['strangler-fig', 90]], () => gy - 46 * s, 0))
        + haze('#b9e0bc', 0.55, [['kapok', 0.15, 176], ['banyan', 0.385, 112], ['kapok', 0.5, 154], ['shortleaf-fig', 0.62, 118], ['kapok', 0.72, 180], ['banyan', 0.92, 126]].map(([q, x, h]) => plant(q, W * x, gy - 34 * s, h * s)).join(''))
        + haze('#b4dfae', 0.49, stand(92, [['banana-plant', 62], ['papaya', 66], ['chinese-banyan', 72], ['cacao', 58], ['mango', 74], ['pineapple', 34], ['coconut-palm', 78]], () => gy - 27 * s, 0))
        + `<rect x="-20" y="${f(river)}" width="${W + 40}" height="${f(60 * s)}" fill="#d9a271"/><rect x="-20" y="${f(river)}" width="${W + 40}" height="${f(11 * s)}" fill="#c48a5e"/><path d="M-20 ${f(river)} H${W + 20}" ${line('#9a6a4c', 4)}/>` + row(110, (x) => `<path d="M${f(x)} ${f(river + (16 + r() * 12) * s)} h${f((20 + r() * 26) * s)}" ${line('#efc79a', 3.4)}/>`)
        + ground('#f3dfb8', '#a9d67f', '#6f9f5a') + patches('#d9dd9c') + patches('#ead0a2', 260) + scatter(150, leaf) + scatter(330, (x, y, k) => fern(x, y, k * 0.42, '#b5da88', '#7ba05c')) + scatter(520, shroom) + scatter(760, stone('#d8d0bf', '#a0937f')) + scatter(420, prop('grass1', 26, { g: '#a4d580', ol: '#6f9a56' })) + scatter(1100, prop('rocks1', 34, { g: '#a4d580', st: '#cdbfa9', ol: '#8a7a66' })) + scatter(760, prop('rocks2', 40, { g: '#a4d580', st: '#cdbfa9', ol: '#8a7a66' }))
        + haze('#c9e8b4', 0.39, plant('banana-plant', W * 0.975, gTop + 22 * s, 128 * s)) + fern(W * 0.02, gTop + 26 * s, s * 1.7) + fern(W * 0.55, gTop + 8 * s, s * 0.8, '#9bd584') + fern(W * 0.25, gTop + 8 * s, s * 0.7, '#9bd584')
    },
    beach() {                                          // not used yet, kept for a coast biome
      const sea = gy - 84 * s, b = sea + 12 * s, cone = (x, w, h, c, o, crater) => path(`M${f(x - w)} ${f(b)} C${f(x - w * 0.5)} ${f(b - h * 0.18)} ${f(x - w * 0.26)} ${f(b - h * 0.8)} ${f(x - w * 0.12)} ${f(b - h)} ${crater ? `Q${f(x)} ${f(b - h * 0.92)}` : `Q${f(x)} ${f(b - h * 1.06)}`} ${f(x + w * 0.12)} ${f(b - h)} C${f(x + w * 0.26)} ${f(b - h * 0.8)} ${f(x + w * 0.5)} ${f(b - h * 0.18)} ${f(x + w)} ${f(b)}Z`, c, o, 4.5) + path(`M${f(x - w * 0.9)} ${f(b - 3 * s)} C${f(x - w * 0.46)} ${f(b - h * 0.2)} ${f(x - w * 0.24)} ${f(b - h * 0.76)} ${f(x - w * 0.1)} ${f(b - h * 0.95)} C${f(x - w * 0.12)} ${f(b - h * 0.6)} ${f(x - w * 0.1)} ${f(b - h * 0.3)} ${f(x - w * 0.3)} ${f(b - 3 * s)}Z`, mix(c, o, 0.2))
      const X = W * 0.31, big = [[X - 190 * s, 150], [X + 200 * s, 130]]
      const jungle = (x, w) => { const m = Math.round(w / (26 * s)); return blob(Array.from({ length: m }, (_, i) => [x - w / 2 + (i + 0.5) * w / m, b - (4 + r() * 8) * s, 19 * s]), '#8fcf8c', '#559a76', 3) }
      const wave = (y, c, w) => { let d = `M-20 ${f(y)}`; const q = 64 * s; for (let x = -20; x < W + q; x += q) d += ` q${f(q / 4)} ${f(-8 * s)} ${f(q / 2)} 0 t${f(q / 2)} 0`; return `<path d="${d}" fill="none" ${line(c, w)}/>` }
      let foam = `M-20 ${f(gTop - 4 * s)}`; const q = 90 * s; for (let x = -20; x < W + q; x += q) foam += ` Q${f(x + q / 2)} ${f(gTop - 22 * s)} ${f(x + q)} ${f(gTop - 4 * s)}`
      const star = (x, y, k) => path('M' + Array.from({ length: 10 }, (_, i) => { const a = i * 0.628 - 1.57, m = (i % 2 ? 6 : 14) * k; return `${f(x + Math.cos(a) * m)} ${f(y + Math.sin(a) * m * 0.8)}` }).join(' L') + 'Z', '#ffa98f', '#d47a68', 3)
      const shell = (x, y, k) => path(`M${f(x)} ${f(y)} L${f(x - 13 * k)} ${f(y - 9 * k)} Q${f(x)} ${f(y - 24 * k)} ${f(x + 13 * k)} ${f(y - 9 * k)}Z`, '#ffe0dc', '#d59a96', 2.8) + `<path d="M${f(x)} ${f(y - 2 * k)} V${f(y - 14 * k)} M${f(x)} ${f(y - 2 * k)} L${f(x - 6 * k)} ${f(y - 12 * k)} M${f(x)} ${f(y - 2 * k)} L${f(x + 6 * k)} ${f(y - 12 * k)}" ${line('#e8b3ae', 2)}/>`
      return big.map(([x, w]) => cloud(x, b - 26 * s, w * 2 * s, '#ffffff', '#b2dcec')).join('') + clouds(n(560), 0.26, 0.31, 100, 160, '#ffffff', '#b2dcec')
        + `<g fill="#ffffff" ${line('#b9c4d4', 3.4)}>${circ(X + 14 * s, b - 146 * s, 14 * s)}${circ(X + 32 * s, b - 160 * s, 10 * s)}</g>` + cone(X, 300 * s, 134 * s, '#9ad3a5', '#5d9f86', true) + face(X, b - 66 * s, 52, '#4f8c76') + jungle(X, 400 * s) + cone(W * 0.79, 150 * s, 84 * s, '#a9dcae', '#69a98f') + jungle(W * 0.79, 190 * s)
        + `<rect x="-20" y="${f(sea)}" width="${W + 40}" height="${f(gTop - sea + 20 * s)}" fill="#7fd6df"/><rect x="-20" y="${f(sea)}" width="${W + 40}" height="${f(30 * s)}" fill="#66c6d6"/><path d="M-20 ${f(sea)} H${W + 20}" ${line('#45a5ba', 4)}/>` + wave(sea + 24 * s, '#a6e6ea', 3.4) + wave(sea + 48 * s, '#b9eef0', 4)
        + path(foam + ` V${f(gTop + 30 * s)} H-20Z`, '#f4fdff', '#8fd3dc', 4) + ground('#fdebc2', '#f5d99b', '#d8b06a', { step: 90 }) + patches('#f8dfae') + scatter(420, star) + scatter(400, shell) + scatter(480, stone('#e6d8c4', '#b7a48c'))
        + haze('#dcefd8', 0.43, plant('coconut-palm', W * 0.05, gTop + 20 * s, 170 * s) + plant('coconut-palm', W * 0.95, gTop + 18 * s, 190 * s))
    },
  }
  const art = scenes[id]()
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs()}</defs>${art}</svg>`
}
