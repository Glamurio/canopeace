// Biomes: palette + backdrop shape. The backdrop is generated at the real screen size (no stretching),
// so outline weight stays constant on any aspect ratio.
export const BIOMES = {
  forest:   { label: 'Temperate',     icon: 'forest_789442',    hills: ['#c4e9b0', '#a9df92'], grass: '#9cda82', soil: ['#b37764', '#a16b5a'], pebble: '#d7aa8b', shape: 'rolling', seed: 50 },
  orchard:  { label: 'Orchard',    icon: 'forest_11145567',  hills: ['#dcefb0', '#c3e39a'], grass: '#b5dd7a', soil: ['#c08a62', '#ad7a55'], pebble: '#e2bb93', shape: 'rows', seed: 80 },
  swamp:    { label: 'Swamp',      icon: 'swamp',            hills: ['#b9dcb4', '#9cca9a'], grass: '#7fbf86', soil: ['#7d6a52', '#6c5b46'], pebble: '#a8977b', shape: 'swamp', seed: 100 },
  desert:   { label: 'Desert',     icon: 'oasis_5808378',    hills: ['#f6dfa6', '#efcd86'], grass: '#e8c06e', soil: ['#e0a96a', '#d39a5c'], pebble: '#f3cf95', shape: 'dunes', seed: 110 },
  savannah: { label: 'Savannah',   icon: 'savannah',         hills: ['#f3e3a8', '#e6cf86'], grass: '#e2c25e', soil: ['#c9825a', '#b8724d'], pebble: '#e3b48f', shape: 'savanna', seed: 130 },
  zen:      { label: 'Zen Garden', icon: 'fuji_4128307',     hills: ['#d4e8c8', '#bcdcb0'], grass: '#a8d49a', soil: ['#e8e1d0', '#dcd3bf'], pebble: '#c9bfa8', shape: 'zen', seed: 160 },
  alpine:   { label: 'Alpine',     icon: 'forest_3105535',   hills: ['#e9eefc', '#c9d6f2'], grass: '#8fcf93', soil: ['#9a7b6b', '#8a6c5d'], pebble: '#c7b3a6', shape: 'peaks', seed: 200 },
  tropical: { label: 'Tropical',   icon: 'beach',            hills: ['#9fe3c4', '#6fd3a8'], grass: '#4fc98e', soil: ['#8f5f4b', '#7d5242'], pebble: '#b98a70', shape: 'rolling', seed: 250 },
}
/** The journey: finish one place to open the next. goal = sap to collect in one run. */
export const ROUTE = [
  { id: 'forest', goal: 3000, place: 'Central Europe' },
  { id: 'orchard', goal: 4000, place: 'Spain' },
  { id: 'savannah', goal: 5000, place: 'East Africa' },
  { id: 'tropical', goal: 6000, place: 'Indonesia' },
  { id: 'zen', goal: 7000, place: 'Japan' },
  { id: 'alpine', goal: 8000, place: 'Rocky Mountains' },
  { id: 'desert', goal: 6000, place: 'Sonoran Desert' },
  { id: 'swamp', goal: 10000, place: 'Everglades' },
]
export const NO_SEASONS = ['desert', 'savannah', 'tropical']
/** seasons cold enough for snow instead of rain */
export const SNOWY = { forest: ['winter'], orchard: ['winter'], zen: ['winter'], alpine: ['autumn', 'winter', 'spring'] }
/** Weather odds per biome. Snow only happens when it is cold enough; otherwise it counts as rain. */
export const WEATHER = {
  forest:   { clear: 45, sun: 15, rain: 28, storm: 8, snow: 0 },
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

const rnd = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646

/** Swamp pools in screen pixels, the same every time for a given screen size. sidePad keeps them clear of the UI columns. */
export function swampPools(W, H, sidePad = 175) {
  const r = rnd(4242), s = H / 900, n = Math.max(2, Math.round((W - 2 * sidePad) / (520 * s)))
  const top = H * PLOT.top + 40 * s, bottom = H * PLOT.bottom - 40 * s
  return Array.from({ length: n }, (_, i) => {
    const rx = (95 + r() * 45) * s
    return { x: sidePad + (i + 0.5 + (r() - 0.5) * 0.3) * (W - 2 * sidePad) / n, y: top + r() * (bottom - top), rx, ry: rx * 0.32 }
  })
}
export const inPool = (pools, x, y) => pools.some((p) => ((x - p.x) / p.rx) ** 2 + ((y - p.y) / p.ry) ** 2 < 1)

export function backdropSVG(id, W, H) {
  const P = BIOMES[id], r = rnd(id.length * 7919 + 13), s = H / 720
  const OL = `stroke="#3a2f2a" stroke-width="${(4.5 * s).toFixed(1)}" stroke-linejoin="round" stroke-linecap="round"`
  const gy = H * PLOT.grass
  const wave = (y0, amp, n, jag = 0) => {
    let d = `M-20 ${y0}`; const step = (W + 40) / n
    for (let i = 0; i < n; i++) {
      const x1 = -20 + step * (i + 0.5), x2 = -20 + step * (i + 1)
      const peak = y0 - amp * (0.55 + r() * 0.45)
      d += jag ? ` L${x1} ${peak} L${x2} ${y0 - amp * 0.15 * r()}` : ` Q${x1} ${peak} ${x2} ${y0 - amp * 0.1 * r()}`
    }
    return d + ` V${H + 20} H-20Z`
  }
  let far, mid, extra = ''
  if (P.shape === 'peaks') {
    // explicit peaks so each can get an outlined snow cap
    const n = Math.max(3, Math.round(W / (360 * s))), step = (W + 120) / n, base = gy - 50 * s
    const pk = Array.from({ length: n }, (_, i) => ({ x: -60 + step * (i + 0.5) + (r() - 0.5) * step * 0.3, y: base - (120 + r() * 70) * s }))
    far = `M-60 ${base}` + pk.map((p, i) => ` L${p.x} ${p.y} L${p.x + step / 2} ${base - (20 + r() * 25) * s}`).join('') + ` V${H + 20} H-60Z`
    extra = pk.map((p) => {
      const dy = (p.y - base) , sl = (step / 2) / Math.abs(dy), h = 48 * s, w = h * sl
      return `<path d="M${p.x} ${p.y} L${p.x + w} ${p.y + h} Q${p.x + w * 0.5} ${p.y + h * 0.7} ${p.x + w * 0.15} ${p.y + h * 1.05} Q${p.x - w * 0.3} ${p.y + h * 0.7} ${p.x - w} ${p.y + h}Z" fill="#ffffff" ${OL}/>`
    }).join('')
    mid = wave(gy - 10 * s, 70 * s, Math.max(4, Math.round(W / (260 * s))))
  } else if (P.shape === 'savanna') {
    far = wave(gy - 45 * s, 40 * s, Math.max(2, Math.round(W / (600 * s))))
    mid = wave(gy - 15 * s, 25 * s, Math.max(3, Math.round(W / (420 * s))))
  } else if (P.shape === 'dunes') {
    far = wave(gy - 70 * s, 70 * s, Math.max(2, Math.round(W / (700 * s))))
    mid = wave(gy - 20 * s, 50 * s, Math.max(3, Math.round(W / (480 * s))))
  } else if (P.shape === 'swamp') {
    far = wave(gy - 55 * s, 55 * s, Math.max(3, Math.round(W / (500 * s))))
    mid = wave(gy - 18 * s, 30 * s, Math.max(4, Math.round(W / (360 * s))))
  } else {
    far = wave(gy - 80 * s, 110 * s, Math.max(3, Math.round(W / (420 * s))))
    mid = wave(gy - 25 * s, 70 * s, Math.max(4, Math.round(W / (320 * s))))
  }
  // grass lip: scalloped line
  let lip = `M-20 ${gy + 10 * s}`; const sc = 80 * s
  for (let x = -20; x < W + sc; x += sc) lip += ` Q${x + sc / 2} ${gy - 12 * s} ${x + sc} ${gy + 6 * s}`
  const soilTop = gy + 22 * s
  let soilEdge = `M-20 ${soilTop}`
  for (let x = -20; x < W + sc; x += sc) soilEdge += ` Q${x + sc / 2} ${soilTop - 12 * s} ${x + sc} ${soilTop}`
  const pebbles = Array.from({ length: Math.round(W / (90 * s)) }, () => {
    const x = r() * W, y = soilTop + 30 * s + r() * (H - soilTop - 40 * s), rr = (5 + r() * 6) * s
    return `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${rr.toFixed(1)}" ry="${(rr * 0.66).toFixed(1)}" fill="${P.pebble}" ${OL}/>`
  }).join('')
  if (P.shape === 'swamp') {
    // pools of standing water: the only place mangroves can grow
    for (const p of swampPools(W, H)) {
      extra += `<ellipse cx="${p.x.toFixed(0)}" cy="${p.y.toFixed(0)}" rx="${p.rx.toFixed(0)}" ry="${p.ry.toFixed(0)}" fill="#6fa9a0" ${OL}/>`
      extra += `<ellipse cx="${(p.x - p.rx * 0.3).toFixed(0)}" cy="${(p.y - p.ry * 0.25).toFixed(0)}" rx="${(p.rx * 0.35).toFixed(0)}" ry="${(p.ry * 0.3).toFixed(0)}" fill="#8cc3b8"/>`
    }
  }
  if (P.shape === 'zen') {
    // raked gravel lines
    for (let y = soilTop + 34 * s; y < H; y += 26 * s) extra += `<path d="M-20 ${y} Q${W / 4} ${y - 6 * s} ${W / 2} ${y} T${W + 20} ${y}" stroke="#cfc5ad" stroke-width="${3 * s}" fill="none"/>`
  }
  const tufts = P.shape === 'dunes' ? '' : Array.from({ length: Math.round(W / (300 * s)) }, () => {
    const x = r() * W, y = gy + 4 * s
    return `<path d="M${x} ${y} l${6 * s} ${-20 * s} l${7 * s} ${16 * s} l${8 * s} ${-24 * s} l${8 * s} ${24 * s} l${7 * s} ${-15 * s} l${6 * s} ${19 * s}Z" fill="${P.grass}" ${OL}/>`
  }).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<path d="${far}" fill="${P.hills[0]}" ${OL}/>${P.shape === 'peaks' ? extra : ''}
<path d="${mid}" fill="${P.hills[1]}" ${OL}/>
<path d="${lip} V${H + 20} H-20Z" fill="${P.grass}" ${OL}/>
<path d="${soilEdge} V${H + 20} H-20Z" fill="${P.soil[0]}" ${OL}/>
<path d="M-20 ${H * 0.8} Q${W * 0.3} ${H * 0.76} ${W * 0.62} ${H + 20} H-20Z" fill="${P.soil[1]}"/>
<path d="${soilEdge}" fill="none" ${OL}/>
${P.shape === 'zen' ? extra : ''}${tufts}${pebbles}${P.shape === 'swamp' ? extra : ''}
</svg>`
}

/** Sky colours for a 0..1 day phase (0 = dawn) */
export function skyAt(phase) {
  const K = [[0, '#ffd6b0', '#f7b6a0'], [0.08, '#d6f0fa', '#bfe6f6'], [0.5, '#d6f0fa', '#bfe6f6'], [0.58, '#ffcf9e', '#f09a8a'], [0.66, '#3b4a7a', '#26305a'], [0.92, '#3b4a7a', '#26305a'], [1, '#ffd6b0', '#f7b6a0']]
  let i = 0; while (i < K.length - 2 && phase > K[i + 1][0]) i++
  const [a, b] = [K[i], K[i + 1]], t = (phase - a[0]) / (b[0] - a[0] || 1)
  const mix = (c1, c2) => { const p = (c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16)); const x = p(c1), y = p(c2); return `rgb(${x.map((v, j) => Math.round(v + (y[j] - v) * t)).join(',')})` }
  return { top: mix(a[1], b[1]), bottom: mix(a[2], b[2]), night: phase > 0.62 && phase < 0.94 ? Math.min(1, Math.min((phase - 0.62) / 0.04, (0.94 - phase) / 0.04)) : 0 }
}
