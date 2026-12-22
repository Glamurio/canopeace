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

// one observer reports every sprite's size in real device pixels, before the browser paints
const ro = new ResizeObserver((list) => {
  for (const r of list) {
    const d = r.devicePixelContentBoxSize?.[0]
    r.target._px?.(Math.round(d ? d.inlineSize : r.contentRect.width * devicePixelRatio))
  }
})
export function watchPixels(el, fn) { el._px = fn; try { ro.observe(el, { box: 'device-pixel-content-box' }) } catch { ro.observe(el) } }
export function unwatchPixels(el) { el._px = null; ro.unobserve(el) }
