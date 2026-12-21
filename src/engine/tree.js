// A tree sprite: 2-frame idle body + swappable face(s) + Zz and thirst bubbles.
// Geometry is in percentages of the idle frame, so the element can be any size.
import { seasonSheet } from './seasons.js'
import { grooveFrame } from './beat.js'

export const EXPRESSIONS = ['neutral', 'happy', 'blush', 'sad', 'sleepy', 'dead']
const FACE = { w: 260, h: 140, ox: 130, oy: 70, span: 125 }

const svgText = {}
export async function loadFaces() {
  await Promise.all(EXPRESSIONS.map(async (e) => { svgText[e] = await (await fetch(`/art/expressions/${e}.svg`)).text() }))
}
const ZZ = ['/art/zz/zz0.svg', '/art/zz/zz1.svg', '/art/zz/zz2.svg']
ZZ.forEach((u) => { const i = new Image(); i.src = u })

// ---- alpha masks for pixel-accurate picking (frame A, 1/4 resolution) ----
const masks = new Map()
export function alphaMask(entry) {
  if (masks.has(entry.id)) return masks.get(entry.id)
  const m = { ready: false }
  masks.set(entry.id, m)
  const img = new Image()
  img.onload = () => {
    const N = entry.idle.frame, S = 4, w = Math.ceil(N / S)
    const c = document.createElement('canvas'); c.width = w; c.height = w
    const ctx = c.getContext('2d', { willReadFrequently: true })
    ctx.drawImage(img, 0, 0, N, N, 0, 0, w, w)
    const d = ctx.getImageData(0, 0, w, w).data
    m.w = w; m.a = new Uint8Array(w * w); for (let i = 0; i < w * w; i++) m.a[i] = d[i * 4 + 3]; m.ready = true
  }
  img.src = `/art/idle/${entry.id}.png`
  return m
}
/** u,v in 0..1 of the sprite frame → is there paint? */
export function hitAlpha(entry, u, v) {
  const m = alphaMask(entry); if (!m.ready) return u > 0.25 && u < 0.75 && v > 0.2 && v < 0.98
  const x = Math.floor(u * m.w), y = Math.floor(v * m.w)
  return x >= 0 && y >= 0 && x < m.w && y < m.w && m.a[y * m.w + x] > 40
}

/**
 * Centre the art inside a square box: trunk base horizontally centred, art bottom on the box bottom.
 * Used for cards (shop, lexicon, codex) so every tree bops in the middle of its card.
 */
export function fitToBox(t) {
  const e = t.entry, N = e.idle.frame, pad = e.idle.pad, b = e.bbox
  const cx = ((b[0] + b[2]) / 2 + pad) / N, bottom = (b[3] + pad) / N
  const h = (b[3] - b[1]) / N, w = (b[2] - b[0]) / N
  const s = Math.min(0.92 / Math.max(h, w), 1.6)                 // fill the card, but don't blow tiny art up endlessly
  t.el.style.transformOrigin = '0 0'
  t.el.style.transform = `translate(${(0.5 - cx * s) * 100}%, ${(0.96 - bottom * s) * 100}%) scale(${s})`
}

const live = new Set()

export function makeTree(entry, { expr = 'neutral', season = 'summer', phase = 0, silhouette = false, ui = false } = {}) {
  const N = entry.idle.frame, pad = entry.idle.pad, pc = (v) => (v / N) * 100 + '%'
  const el = document.createElement('div'); el.className = 'sprite' + (silhouette ? ' silhouette' : '')
  const body = document.createElement('div'); body.className = 'body'
  el.append(body)
  const faces = silhouette ? [] : entry.faces.map((f, i) => {
    const d = document.createElement('div'); d.className = 'face'
    const s = f.eyeSpan / FACE.span
    const [bx, by] = entry.idle.faceOffsetB[i] ?? [0, 0]
    d._pos = [[f.cx + pad - FACE.ox * s, f.cy + pad - FACE.oy * s], [f.cx + pad + bx - FACE.ox * s, f.cy + pad + by - FACE.oy * s]]
    d.style.width = pc(FACE.w * s); d.style.height = pc(FACE.h * s)
    el.append(d); return d
  })
  const [x0, y0, x1] = entry.bbox, bs = Math.max(70, (x1 - x0) * 0.3)
  const zz = document.createElement('img'); zz.className = 'zz bubble'; zz.alt = ''
  Object.assign(zz.style, { left: pc(x1 + pad - bs * 0.55), top: pc(y0 + pad - bs * 0.6), width: pc(bs), height: pc(bs) })
  const thirst = document.createElement('img'); thirst.className = 'thirst bubble'; thirst.alt = ''; thirst.src = '/art/icons/water.png'
  Object.assign(thirst.style, { left: pc(x0 + pad - bs * 0.35), top: pc(y0 + pad - bs * 0.6), width: pc(bs * 0.8), height: pc(bs * 0.8) })
  el.append(zz, thirst)

  const t = { entry, el, body, faces, zz, expr: null, frame: -1, zzFrame: -1, season: null, sleeping: false, frozen: false, phase, ui }
  t.setExpr = (e) => {
    if (e === t.expr) return; t.expr = e
    for (const d of faces) d.innerHTML = svgText[e] ?? ''
    t.frozen = e === 'dead'
    el.classList.toggle('dead', e === 'dead')
  }
  t.setSleeping = (on) => { t.sleeping = on; zz.style.display = on ? 'block' : 'none' }
  t.setThirsty = (on) => { thirst.style.display = on ? 'block' : 'none' }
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
    t.setFrame(t.frozen ? 0 : grooveFrame(beat, t.phase))
    if (t.sleeping) { const z = Math.floor(beat) % 3; if (z !== t.zzFrame) { t.zzFrame = z; zz.src = ZZ[z] } }
  }
  t.destroy = () => { live.delete(t); el.remove() }
  t.setExpr(expr); t.setSeason(season); t.setFrame(0); t.setSleeping(false); t.setThirsty(false)
  live.add(t)
  return t
}

/** uiOnly: while the game is paused only cards (lexicon, discovery card) keep bopping */
export function tickAll(beat, uiOnly = false) { for (const t of live) if (!uiOnly || t.ui) t.tick(beat) }
