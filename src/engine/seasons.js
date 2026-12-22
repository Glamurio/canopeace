// Season colour shift, done once per (sprite, season) on a canvas and cached as an object URL.
// Only foliage hues (yellow-green .. teal) are touched; outlines, trunks, fruit and flowers stay as drawn.
export const SEASONS = ['spring', 'summer', 'autumn', 'winter']

function rgb2hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2
  if (mx === mn) return [0, 0, l]
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn)
  let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h * 60, s, l]
}
function hsl2rgb(h, s, l) {
  h = ((h % 360) + 360) % 360 / 360
  if (s === 0) return [l * 255, l * 255, l * 255]
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q
  const f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p }
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255]
}

const FALL = { gold: [34, 14], rust: [16, 18] }             // hue of the shaded parts, and how far the light parts go
function shift(season, leaf, h, s, l, fall) {
  if (season === 'spring') return [h - 10, Math.min(1, s * 1.05), Math.min(0.92, l + 0.06)]
  if (season === 'autumn') {
    if (leaf !== 'deciduous') return [h - 12, s * 0.85, l * 0.97]
    const t = Math.min(1, Math.max(0, (l - 0.3) / 0.5)) // light parts orange-gold, shaded parts red
    const [from, span] = FALL[fall] ?? [8, 26]
    return [from + t * span, Math.max(s, 0.75), Math.min(0.78, l + 0.03)]
  }
  if (season === 'winter') {
    if (leaf !== 'deciduous') return [h + 8, s * 0.7, l * 0.93] // evergreens: cooler and darker
    return [225, 0.35, 0.82 + (l - 0.5) * 0.25]                 // deciduous: frosted
  }
  return [h, s, l]
}

const cache = new Map()
const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src })

/** Returns a URL for the season-shifted sheet (or the original URL for summer / leafless sprites). */
export async function seasonSheet(url, season, leaf, fall) {
  if (season === 'summer' || leaf === 'none') return url
  const key = url + '|' + season + '|' + leaf + '|' + (fall ?? '')
  if (cache.has(key)) return cache.get(key)
  const p = (async () => {
    const img = await loadImg(url)
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height
    const ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(img, 0, 0)
    const d = ctx.getImageData(0, 0, c.width, c.height), px = d.data
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] === 0) continue
      const [h, s, l] = rgb2hsl(px[i], px[i + 1], px[i + 2])
      if (h < 62 || h > 178 || s < 0.16 || l < 0.18 || l > 0.95) continue
      const [r, g, b] = hsl2rgb(...shift(season, leaf, h, s, l, fall))
      px[i] = r; px[i + 1] = g; px[i + 2] = b
    }
    ctx.putImageData(d, 0, 0)
    const blob = await new Promise((r) => c.toBlob(r))
    return URL.createObjectURL(blob)
  })()
  cache.set(key, p)
  return p
}
