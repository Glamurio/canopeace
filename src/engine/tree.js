// A tree sprite: 2-frame idle body + swappable face(s) + optional Zz bubble.
// All geometry is in percentages of the idle frame, so the element can be any size.
import { seasonSheet } from './seasons.js'
import { grooveFrame } from './beat.js'

export const EXPRESSIONS = ['neutral', 'happy', 'blush', 'sad', 'sleepy', 'dead']
const FACE = { w: 260, h: 140, ox: 130, oy: 70, span: 125 }

const svgText = {}
export async function loadFaces() {
  await Promise.all(EXPRESSIONS.map(async (e) => { svgText[e] = await (await fetch(`/art/expressions/${e}.svg`)).text() }))
}
const ZZ = ['/art/zz/zz0.svg', '/art/zz/zz1.svg', '/art/zz/zz2.svg']
ZZ.forEach((u) => { const i = new Image(); i.src = u }) // warm cache

const live = new Set()

export function makeTree(entry, { expr = 'neutral', season = 'summer', groove } = {}) {
  const N = entry.idle.frame, pad = entry.idle.pad, pc = (v) => (v / N) * 100 + '%'
  const el = document.createElement('div'); el.className = 'sprite'
  const body = document.createElement('div'); body.className = 'body'
  el.append(body)
  const faces = entry.faces.map((f, i) => {
    const d = document.createElement('div'); d.className = 'face'
    const s = f.eyeSpan / FACE.span
    const [bx, by] = entry.idle.faceOffsetB[i] ?? [0, 0]
    d._pos = [[f.cx + pad - FACE.ox * s, f.cy + pad - FACE.oy * s], [f.cx + pad + bx - FACE.ox * s, f.cy + pad + by - FACE.oy * s]]
    d.style.width = pc(FACE.w * s); d.style.height = pc(FACE.h * s)
    el.append(d); return d
  })
  // Zz bubble anchored to the top-right of the art's bounding box
  const zz = document.createElement('img'); zz.className = 'zz'; zz.alt = ''
  const [, y0, x1] = entry.bbox, zs = Math.max(60, (entry.bbox[2] - entry.bbox[0]) * 0.28)
  Object.assign(zz.style, { left: pc(x1 + pad - zs * 0.55), top: pc(y0 + pad - zs * 0.55), width: pc(zs), height: pc(zs) })
  el.append(zz)

  const t = {
    entry, el, body, faces, zz, expr: null, frame: -1, zzFrame: -1, season: null, sleeping: false, frozen: false,
    groove: groove ?? (entry.size >= 1.05 ? 'two' : Math.random() < 0.5 ? 'beat' : 'off'),
  }
  t.setExpr = (e) => {
    if (e === t.expr) return; t.expr = e
    for (const d of faces) d.innerHTML = svgText[e] ?? ''
    t.frozen = e === 'dead'
    el.classList.toggle('dead', e === 'dead')
  }
  t.setSleeping = (on) => { t.sleeping = on; zz.style.display = on ? 'block' : 'none' }
  t.setSeason = async (s) => {
    t.season = s
    const url = await seasonSheet(`/art/idle/${entry.id}.png`, s, entry.leaf)
    if (t.season === s) body.style.backgroundImage = `url(${url})`
  }
  t.setFrame = (k) => {
    if (k === t.frame) return; t.frame = k
    body.classList.toggle('b', k === 1)
    for (const d of faces) { const [x, y] = d._pos[k]; d.style.left = pc(x); d.style.top = pc(y) }
  }
  t.tick = (beat) => {
    t.setFrame(t.frozen ? 0 : grooveFrame(beat, t.groove))
    if (t.sleeping) { const z = Math.floor(beat) % 3; if (z !== t.zzFrame) { t.zzFrame = z; zz.src = ZZ[z] } }
  }
  t.destroy = () => { live.delete(t); el.remove() }
  t.setExpr(expr); t.setSeason(season); t.setFrame(0); t.setSleeping(false)
  live.add(t)
  return t
}

export function tickAll(beat) { for (const t of live) t.tick(beat) }
