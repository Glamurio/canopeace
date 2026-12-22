// Draws idle sheets at exactly the size they appear on screen.
// Browsers resize big background images with very few samples, which leaves small sprites jagged.
// Here every sheet is halved step by step (each step averages all pixels) and drawn from the nearest bigger step.
const sheets = new Map()
export function loadSheet(url) {
  if (sheets.has(url)) return sheets.get(url)
  const p = new Promise((res, rej) => {
    const img = new Image()
    img.onload = () => {
      const N = img.height, levels = [0, 1].map((k) => {
        const list = []
        let src = img, sx = k * N, size = N
        for (;;) {
          const c = document.createElement('canvas'); c.width = c.height = size
          const ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high'
          ctx.drawImage(src, sx, 0, src === img ? N : src.width, src === img ? N : src.height, 0, 0, size, size)
          list.push(c); src = c; sx = 0
          if (size < 48) break
          size = Math.round(size / 2)
        }
        return list
      })
      res(levels)
    }
    img.onerror = rej; img.src = url
  })
  sheets.set(url, p)
  return p
}
/** paint frame k of a loaded sheet into a canvas of px by px device pixels */
export function paintFrame(canvas, levels, k, px) {
  canvas.width = canvas.height = px
  const list = levels[k]; let src = list[0]
  for (const c of list) if (c.width >= px) src = c
  const ctx = canvas.getContext('2d'); ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(src, 0, 0, px, px)
}

/** pile snow onto everything that faces up, just inside the outline. level 1 to 3 */
export function paintSnow(canvas, level) {
  const n = canvas.width, ctx = canvas.getContext('2d', { willReadFrequently: true }), im = ctx.getImageData(0, 0, n, n), d = im.data
  const line = Math.max(1, Math.round(n * 0.02)), deep = n * 0.034 * level, solid = (x, y) => y >= 0 && d[(y * n + x) * 4 + 3] > 150
  // where each column's ledges start: snow only stays on parts that are not too steep
  const tops = Array.from({ length: n }, (_, x) => {
    const l = []
    for (let y = 0; y < n && l.length < 2; y++) {
      if (!solid(x, y) || solid(x, y - 1)) continue
      let end = y; while (end < n && solid(x, end)) end++
      if (end - y > line * 5) l.push([y, end])
      y = end
    }
    return l
  })
  const span = Math.max(3, Math.round(n * 0.022)), at = (x, y) => tops[x]?.reduce((b, t) => (b === null || Math.abs(t[0] - y) < Math.abs(b - y) ? t[0] : b), null)
  for (let x = 0; x < n; x++) for (const [y, end] of tops[x]) {
    const a = at(x - span, y), b = at(x + span, y), slope = Math.max(a == null ? 9 : Math.abs(a - y), b == null ? 9 : Math.abs(b - y)) / span
    const depth = deep * (0.72 + 0.28 * Math.sin(x / n * 34) + 0.12 * Math.sin(x / n * 81)) * Math.min(1, Math.max(0, 1.9 - slope * 0.85))
    if (depth < 1.5) continue
    const to = Math.min(end - line * 2, y + line + depth)
    for (let q = y + line; q < to; q++) { const i = (q * n + x) * 4, edge = q > to - Math.max(1, n * 0.012); d[i] = edge ? 200 : 250; d[i + 1] = edge ? 224 : 253; d[i + 2] = 255 }
  }
  ctx.putImageData(im, 0, 0)
}

// one observer reports every sprite's size in real device pixels, before the browser paints
const ro = new ResizeObserver((list) => {
  for (const r of list) {
    const d = r.devicePixelContentBoxSize?.[0]
    r.target._px?.(Math.round(d ? d.inlineSize : r.contentRect.width * devicePixelRatio))
  }
})
export function watchPixels(el, fn) { el._px = fn; try { ro.observe(el, { box: 'device-pixel-content-box' }) } catch { ro.observe(el) } }
export function unwatchPixels(el) { el._px = null; ro.unobserve(el) }
