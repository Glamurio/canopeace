// A tree sprite: 2-frame idle body + swappable face(s) + a status slot (top right) + optional mistletoe.
// Geometry is in percentages of the idle frame, so the element can be any size.
import { seasonSheet } from './seasons.js'
import { grooveFrame } from './beat.js'
import { loadSheet, paintFrame, paintSnow, watchPixels, unwatchPixels } from './raster.js'
import normalized from '../data/normalized.json'

/** sprite sheet of an entry; the normalised one if it was saved from the Palette tab */
export const sheetUrl = (id, winter) => normalized[id] ? `/art/norm/${id}${winter ? '.winter' : ''}.png?v=${normalized[id].rev}` : `/art/${winter ? 'idle-winter' : 'idle'}/${id}.png`

/** the sheet a tree was drawn with, for the season it was drawn in (autumn leaves or blossoms) */
export const altUrl = (id) => `/art/alt/${id}.png?v=${normalized[id]?.rev ?? 0}`

export const EXPRESSIONS = ['neutral', 'happy', 'blush', 'sad', 'dizzy', 'sleepy', 'dead', 'scared']
const FACE = { w: 260, h: 140, ox: 130, oy: 70, span: 125 }
// unhappy faces sit a bit higher on these sprites (source pixels)
const EXPR_SHIFT = {}

const svgText = {}
export async function loadFaces() {
  await Promise.all(EXPRESSIONS.map(async (e) => { svgText[e] = await (await fetch(`/art/expressions/${e}.svg`)).text() }))
}
const ZZ = ['/art/zz/zz0.svg', '/art/zz/zz1.svg', '/art/zz/zz2.svg']
export const STATUS_ICON = { thirsty: '/art/icons/water.png', snow: '/art/icons/snow.png', sand: '/art/icons/sandstorm.png' }
;[...ZZ, ...Object.values(STATUS_ICON), '/art/weeds/mistletoe.png'].forEach((u) => { const i = new Image(); i.src = u })

// ---- alpha masks for pixel-accurate picking (frame A, 1/4 resolution) ----
const masks = new Map()
export function alphaMask(entry, winter = false) {
  const key = entry.id + (winter ? '|w' : '')
  if (masks.has(key)) return masks.get(key)
  const m = { ready: false }
  masks.set(key, m)
  const img = new Image()
  img.onload = () => {
    const N = entry.idle.frame, S = 4, w = Math.ceil(N / S)
    const c = document.createElement('canvas'); c.width = w; c.height = w
    const ctx = c.getContext('2d', { willReadFrequently: true })
    ctx.drawImage(img, 0, 0, N, N, 0, 0, w, w)
    const d = ctx.getImageData(0, 0, w, w).data
    m.w = w; m.a = new Uint8Array(w * w); for (let i = 0; i < w * w; i++) m.a[i] = d[i * 4 + 3]; m.ready = true
  }
  img.src = sheetUrl(entry.id, winter)
  return m
}
/** u,v in 0..1 of the sprite frame → is there paint? */
export function hitAlpha(entry, u, v, winter = false) {
  const m = alphaMask(entry, winter); if (!m.ready) return u > 0.25 && u < 0.75 && v > 0.2 && v < 0.98
  const x = Math.floor(u * m.w), y = Math.floor(v * m.w)
  return x >= 0 && y >= 0 && x < m.w && y < m.w && m.a[y * m.w + x] > 40
}

/**
 * The one layout rule for every sprite: an EVEN, whole width at a whole position, counted in real screen pixels
 * (so it also holds when Windows or the browser is zoomed to 125 percent).
 * Both idle frames then land on exactly the same pixel grid, so the bop is purely vertical.
 * (A CSS scale() leaves fractional widths, and the two frames resample differently: that is the sideways wobble.)
 */
export function placeSprite(t, { width, left, top }) {
  const r = devicePixelRatio || 1, w = Math.max(2, Math.round(width * r / 2) * 2) / r
  const s = t.el.style
  s.width = w + 'px'; s.left = Math.round(left * r) / r + 'px'; s.top = Math.round(top * r) / r + 'px'
  return w
}

/**
 * Centre a sprite in a box (shop card, lexicon card, discovery card): art centred horizontally,
 * standing on the box bottom. Re-fits whenever the box changes size, including when a hidden modal opens.
 */
const fitObserver = new ResizeObserver((list) => { for (const r of list) r.target._fit?.() })
export function fitToBox(t, box, { fill = 0.9, maxScale = 1.6 } = {}) {
  t.el.classList.add('fitted')
  const e = t.entry, N = e.idle.frame, pad = e.idle.pad, b = e.bbox
  const fit = () => {
    const BW = box.clientWidth, BH = box.clientHeight
    if (!BW || !BH) return
    const k = Math.min((BW * fill) / (b[2] - b[0]), (BH * fill) / (b[3] - b[1]), (BW * maxScale) / N)
    const w = placeSprite(t, { width: N * k, left: 0, top: 0 }), kk = w / N
    placeSprite(t, { width: w, left: BW / 2 - ((b[0] + b[2]) / 2 + pad) * kk, top: BH * 0.96 - (b[3] + pad) * kk })
  }
  box._fit = fit; fitObserver.observe(box); fit()
  const destroy = t.destroy
  t.destroy = () => { fitObserver.unobserve(box); box._fit = null; destroy() }
}

const live = new Set()

export function makeTree(entry, { expr = 'neutral', season = 'summer', phase = 0, silhouette = false, ui = false } = {}) {
  const N = entry.idle.frame, pad = entry.idle.pad, pc = (v) => (v / N) * 100 + '%'
  const sq = entry.idle.squash ?? 0.028, baseY = entry.bbox[3] + pad
  const yAt = (y, k) => (k ? baseY - (baseY - y) * (1 - sq) : y)          // where a point sits in frame k
  const el = document.createElement('div'); el.className = 'sprite' + (silhouette ? ' silhouette' : '')
  const body = document.createElement('div'); body.className = 'body'
  const frames = [0, 1].map(() => body.appendChild(document.createElement('canvas')))
  let sheet = null, px = 0
  let snow = 0                                              // snow lying on the crown, 0 to 3
  const paint = () => {
    if (!sheet || px <= 0) return
    frames.forEach((c, k) => paintFrame(c, sheet, k, px))
    if (snow) frames.forEach((c) => paintSnow(c, snow))
  }
  watchPixels(body, (v) => { if (v !== px) { px = v; paint() } })
  el.append(body)

  // faces (re-anchored for leafless winter art)
  let faces = []
  const setFaces = (list, offB) => {
    faces.forEach((d) => d.remove())
    faces = list.map((f, i) => {
      const d = document.createElement('div'); d.className = 'face'
      const s = f.eyeSpan / FACE.span, [bx, by] = offB[i] ?? [0, 0]
      d._pos = [[f.cx + pad - FACE.ox * s, f.cy + pad - FACE.oy * s], [f.cx + pad + bx - FACE.ox * s, f.cy + pad + by - FACE.oy * s]]
      d.style.width = pc(FACE.w * s); d.style.height = pc(FACE.h * s)
      el.append(d); return d
    })
  }

  // status slot: top right of the art, extra statuses line up to the left
  const [x0, y0, x1] = entry.bbox, bs = Math.max(70, (x1 - x0) * 0.3)
  const status = document.createElement('div'); status.className = 'status'
  Object.assign(status.style, { right: pc(N - (x1 + pad + bs * 0.45)), top: pc(y0 + pad - bs * 0.6), height: pc(bs) })
  el.append(status)

  // mistletoe
  const mist = document.createElement('img'); mist.className = 'mistletoe'; mist.alt = ''; mist.src = '/art/weeds/mistletoe.png'
  el.append(mist)

  const t = { entry, el, body, status, expr: null, frame: -1, zzFrame: -1, season: null, statuses: [], frozen: false, phase, ui, winter: false, mistOn: false }
  const placeMist = () => {
    const a = (t.winter && entry.winter?.mist) || entry.mist
    if (!a) { mist.style.display = 'none'; return }
    const bw = entry.bbox[2] - entry.bbox[0], S = Math.max(Math.min(2.4 * a[2], 0.32 * bw), 0.18 * bw)
    mist._pos = [a[0] + pad - S / 2, a[1] + pad - S * 0.3]
    mist.style.width = pc(S); mist.style.height = pc(S); mist.style.left = pc(mist._pos[0])
    mist.style.display = t.mistOn ? 'block' : 'none'; t.frame = -1
  }
  t.setExpr = (e) => {
    if (e === t.expr) return; t.expr = e
    for (const d of faces) d.innerHTML = svgText[e] ?? ''
    t.frozen = e === 'dead'
    el.classList.toggle('dead', e === 'dead')
    t.frame = -1
  }
  /** statuses: any of 'sleep', 'thirsty', 'snow', 'sand' (most urgent first) */
  t.setStatus = (list) => {
    const key = list.join(',')
    if (key === t.statuses.join(',')) return
    t.statuses = list; status.innerHTML = ''; t.zzFrame = -1
    for (const st of list) {
      const i = document.createElement('img'); i.alt = ''; i.className = 'st ' + st
      if (st !== 'sleep') i.src = STATUS_ICON[st]
      status.append(i)
    }
  }
  t.setSnow = (n) => { if (n !== snow) { snow = n; paint() } }
  t.setMistletoe = (on) => { t.mistOn = on; placeMist() }
  t.setSilhouette = (on) => el.classList.toggle('silhouette', on)
  t.setSeason = async (s) => {
    t.season = s
    const w = s === 'winter' && !!entry.winter
    if (w !== t.winter || !faces.length) {
      t.winter = w
      setFaces(w ? entry.winter.faces : entry.faces, w ? entry.winter.faceOffsetB : entry.idle.faceOffsetB)
      const e = t.expr; t.expr = null; t.setExpr(e ?? 'neutral'); placeMist()
    }
    const url = w ? sheetUrl(entry.id, true) : entry.alt === s ? altUrl(entry.id) : await seasonSheet(sheetUrl(entry.id), s, entry.leaf, entry.fall)
    if (t.season !== s || t.url === url) return
    t.url = url
    const got = await loadSheet(url)
    if (t.url === url) { sheet = got; paint() }
  }
  t.setFrame = (k) => {
    if (k === t.frame) return; t.frame = k
    body.classList.toggle('b', k === 1)
    const dy = EXPR_SHIFT[entry.id]?.[t.expr] ?? 0
    for (const d of faces) { const [x, y] = d._pos[k]; d.style.left = pc(x); d.style.top = pc(y + dy) }
    if (mist._pos) mist.style.top = pc(yAt(mist._pos[1], k))
  }
  t.tick = (beat) => {
    t.setFrame(t.frozen ? 0 : grooveFrame(beat, t.phase))
    if (t.statuses.includes('sleep')) {
      const z = Math.floor(beat) % 3
      if (z !== t.zzFrame) { t.zzFrame = z; const i = status.querySelector('.sleep'); if (i) i.src = ZZ[z] }
    }
  }
  t.destroy = () => { unwatchPixels(body); live.delete(t); status.remove(); el.remove() }
  t.setSeason(season); t.setExpr(expr); t.setFrame(0)
  live.add(t)
  return t
}

/** uiOnly: while the game is paused only cards (lexicon, discovery card) keep bopping */
export function tickAll(beat, uiOnly = false) { for (const t of live) if (!uiOnly || t.ui) t.tick(beat) }
