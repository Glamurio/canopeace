// Biomes: names, route, weather and pools. The backgrounds are drawn in backdrop.js.
// box = where the drawing sits inside the 512 px icon
export const BIOMES = {
  forest:   { label: 'Temperate',     icon: 'temperate', box: [0, 132, 512, 512], shape: 'rolling', seed: 50 },
  orchard:  { label: 'Mediterranean', icon: 'mediterranean', box: [0, 11, 512, 501], shape: 'rows', seed: 80 },
  swamp:    { label: 'Swamp',      icon: 'swamp', box: [0, 0, 512, 512], shape: 'swamp', seed: 100 },
  desert:   { label: 'Desert',     icon: 'desert', box: [0, 0, 512, 512], shape: 'dunes', seed: 110 },
  savannah: { label: 'Savannah',   icon: 'savannah', box: [0, 18, 512, 512], shape: 'savanna', seed: 130 },
  zen:      { label: 'Zen Garden', icon: 'zen-garden', box: [0, 0, 512, 512], shape: 'zen', seed: 160 },
  alpine:   { label: 'Taiga',      icon: 'taiga', box: [0, 160, 512, 512], shape: 'peaks', seed: 200 },
  tropical: { label: 'Tropical',   icon: 'tropical', box: [9, 0, 503, 512], shape: 'rolling', seed: 250 },
}
/** The journey: finish one place to open the next. goal = sap to collect in one run. */
export const ROUTE = [
  { id: 'forest', goal: 3000, place: 'Eastern Europe' },
  { id: 'orchard', goal: 4000, place: 'Spain' },
  { id: 'savannah', goal: 5000, place: 'East Africa' },
  { id: 'tropical', goal: 6000, place: 'Malaysia' },
  { id: 'zen', goal: 7000, place: 'Japan' },
  { id: 'alpine', goal: 8000, place: 'Siberia' },
  { id: 'desert', goal: 6000, place: 'Sonoran Desert' },
  { id: 'swamp', goal: 10000, place: 'Everglades' },
]
/** Weather odds per biome. */
export const WEATHER = {
  forest:   { clear: 45, sun: 15, rain: 28, storm: 8 },
  orchard:  { clear: 45, sun: 22, rain: 25, storm: 8 },
  swamp:    { clear: 30, sun: 12, rain: 40, storm: 18 },
  desert:   { clear: 50, sun: 26, sandstorm: 18, rain: 6 },
  savannah: { clear: 50, sun: 25, storm: 15, rain: 10 },
  zen:      { clear: 45, sun: 15, rain: 30, storm: 10 },
  alpine:   { clear: 38, sun: 10, rain: 12, snow: 34, storm: 6 },
  tropical: { clear: 30, sun: 5, rain: 45, storm: 20 },
}
export const BIOME_IDS = Object.keys(BIOMES)

/** y-range (fractions of screen height) where tree bases may be planted */
export const PLOT = { grass: 0.565, top: 0.63, bottom: 0.93 }

/** the length everything in the garden is measured in: the height of the screen, less on tall and narrow ones */
export const unit = (W, H) => Math.min(H, W * 0.72)

const rnd = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646

/** Swamp pools in screen pixels, the same every time for a given screen size. sidePad keeps them clear of the UI columns. */
export function swampPools(W, H, sidePad = 175) {
  const r = rnd(4242), s = unit(W, H) / 900, n = Math.max(2, Math.round((W - 2 * sidePad) / (520 * s)))
  const top = H * PLOT.top + 40 * s, bottom = H * PLOT.bottom - 40 * s
  return Array.from({ length: n }, (_, i) => {
    const rx = (95 + r() * 45) * s
    return { x: sidePad + (i + 0.5 + (r() - 0.5) * 0.3) * (W - 2 * sidePad) / n, y: top + r() * (bottom - top), rx, ry: rx * 0.32 }
  })
}
/** the Zen Garden has one pond, for the lotus */
export const poolsFor = (id, W, H, sidePad) => BIOMES[id].shape === 'swamp' ? swampPools(W, H, sidePad)
  : BIOMES[id].shape === 'zen' ? [{ x: W * 0.64, y: H * 0.79, rx: unit(W, H) * 0.19, ry: unit(W, H) * 0.062 }] : []
/** grow > 1 also counts the wet ground around a pool */
export const inPool = (pools, x, y, grow = 1) => pools.some((p) => ((x - p.x) / p.rx) ** 2 + ((y - p.y) / p.ry) ** 2 < grow * grow)

/** Sky colours for a 0..1 day phase (0 = dawn) */
export function skyAt(phase) {
  const K = [[0, '#ffd6b0', '#f7b6a0'], [0.08, '#d6f0fa', '#bfe6f6'], [0.5, '#d6f0fa', '#bfe6f6'], [0.58, '#ffcf9e', '#f09a8a'], [0.66, '#3b4a7a', '#26305a'], [0.92, '#3b4a7a', '#26305a'], [1, '#ffd6b0', '#f7b6a0']]
  let i = 0; while (i < K.length - 2 && phase > K[i + 1][0]) i++
  const [a, b] = [K[i], K[i + 1]], t = (phase - a[0]) / (b[0] - a[0] || 1)
  const mix = (c1, c2) => { const p = (c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16)); const x = p(c1), y = p(c2); return `rgb(${x.map((v, j) => Math.round(v + (y[j] - v) * t)).join(',')})` }
  return { top: mix(a[1], b[1]), bottom: mix(a[2], b[2]), night: phase > 0.62 && phase < 0.94 ? Math.min(1, Math.min((phase - 0.62) / 0.04, (0.94 - phase) / 0.04)) : 0 }
}
