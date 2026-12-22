// Palette normaliser: test how a sprite looks with its colours merged down to a few main ones.
// Everything runs in the browser on the source PNG, nothing is written to disk unless you download.
import catalog from './data/catalog.json'

const originals = import.meta.glob(['/assets/trees/*.png', '/assets/icons/*.png', '/assets/weeds/*.png', '/assets/tools/*.png'], { eager: true, query: '?url', import: 'default' })
const GENERATED = new Set(['nettle', 'cacao', 'london', 'mangrove', 'candelabra', 'bamboo'])
const $ = (s, r = document) => r.querySelector(s)

// ---------- colour maths ----------
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
function lab(r, g, b) {
  const R = lin(r), G = lin(g), B = lin(b)
  let x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047, y = R * 0.2126 + G * 0.7152 + B * 0.0722, z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)
  x = f(x); y = f(y); z = f(z)
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
}
const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')

/** unique opaque colours with pixel counts */
function histogram(data, alphaMin) {
  const m = new Map()
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < alphaMin) continue
    const k = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]
    m.set(k, (m.get(k) ?? 0) + 1)
  }
  return [...m].map(([k, n]) => { const c = [k >> 16, (k >> 8) & 255, k & 255]; return { c, n, L: lab(...c) } })
}

// ---------- palette builders ----------
/** weighted k-means in Lab space on the unique colours (k-means++ start, so the big flat areas lead) */
function kmeans(cols, k) {
  if (cols.length <= k) return cols.map((c) => c.c)
  const total = cols.reduce((s, c) => s + c.n, 0)
  const cent = [cols.reduce((a, b) => (b.n > a.n ? b : a)).L.slice()]
  while (cent.length < k) {
    let best = null, bw = -1
    for (const c of cols) { const w = c.n * Math.min(...cent.map((x) => d2(x, c.L))); if (w > bw) { bw = w; best = c } }
    if (!best || bw <= 0) break
    cent.push(best.L.slice())
  }
  let assign = new Array(cols.length).fill(0)
  for (let it = 0; it < 16; it++) {
    for (let i = 0; i < cols.length; i++) { let bi = 0, bd = Infinity; for (let j = 0; j < cent.length; j++) { const d = d2(cols[i].L, cent[j]); if (d < bd) { bd = d; bi = j } } assign[i] = bi }
    const sum = cent.map(() => [0, 0, 0, 0])
    for (let i = 0; i < cols.length; i++) { const s = sum[assign[i]], c = cols[i]; s[0] += c.L[0] * c.n; s[1] += c.L[1] * c.n; s[2] += c.L[2] * c.n; s[3] += c.n }
    cent.forEach((c, j) => { if (sum[j][3]) { c[0] = sum[j][0] / sum[j][3]; c[1] = sum[j][1] / sum[j][3]; c[2] = sum[j][2] / sum[j][3] } })
  }
  // each cluster takes its most common real colour, so no new in-between shades are invented
  const pick = cent.map(() => null)
  cols.forEach((c, i) => { const j = assign[i]; if (!pick[j] || c.n > pick[j].n) pick[j] = c })
  void total
  return pick.filter(Boolean).map((p) => p.c)
}
/** classic median cut, weighted by pixel count */
function medianCut(cols, k) {
  let boxes = [cols]
  while (boxes.length < k) {
    boxes.sort((a, b) => b.reduce((s, c) => s + c.n, 0) - a.reduce((s, c) => s + c.n, 0))
    const i = boxes.findIndex((b) => b.length > 1); if (i < 0) break
    const box = boxes.splice(i, 1)[0]
    const rng = [0, 1, 2].map((ch) => Math.max(...box.map((c) => c.c[ch])) - Math.min(...box.map((c) => c.c[ch])))
    const ch = rng.indexOf(Math.max(...rng))
    box.sort((a, b) => a.c[ch] - b.c[ch])
    const half = box.reduce((s, c) => s + c.n, 0) / 2
    let acc = 0, cut = 1
    for (let j = 0; j < box.length; j++) { acc += box[j].n; if (acc >= half) { cut = Math.max(1, Math.min(box.length - 1, j)); break } }
    boxes.push(box.slice(0, cut), box.slice(cut))
  }
  return boxes.map((b) => b.reduce((a, c) => (c.n > a.n ? c : a)).c)
}
/** merge look-alikes only: walk colours from most to least used, fold anything within the distance into an existing one */
function lookAlikes(cols, dE) {
  const keep = []
  for (const c of [...cols].sort((a, b) => b.n - a.n)) if (!keep.some((k) => Math.sqrt(d2(k.L, c.L)) < dE)) keep.push(c)
  return keep.map((k) => k.c)
}

// ---------- apply ----------
function apply(img, opts) {
  const { data, width, height } = img
  let cols = histogram(data, opts.hard ? 128 : 1)
  const before = cols.length, significant = cols.filter((c) => c.n >= width * height * 0.001).length
  // outlines: every dark colour becomes the one most used dark
  let outline = null
  if (opts.snapDark) {
    const darks = cols.filter((c) => c.L[0] < opts.darkL)
    if (darks.length) outline = darks.reduce((a, b) => (b.n > a.n ? b : a)).c
  }
  const pool = outline ? cols.filter((c) => c.L[0] >= opts.darkL) : cols
  let pal = opts.mode === 'median' ? medianCut(pool, opts.k - (outline ? 1 : 0)) : opts.mode === 'alike' ? lookAlikes(pool, opts.dE) : kmeans(pool, opts.k - (outline ? 1 : 0))
  if (outline) pal = [outline, ...pal]
  const palL = pal.map((c) => lab(...c))
  const out = new ImageData(width, height), o = out.data
  const cache = new Map(), usage = new Array(pal.length).fill(0)
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3]
    if (a === 0 || (opts.hard && a < 128)) { o[i + 3] = 0; continue }
    const key = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]
    let res = cache.get(key)
    if (!res) {
      const L = lab(data[i], data[i + 1], data[i + 2])
      if (outline && L[0] < opts.darkL) res = { c: outline, j: 0 }
      else {
        let j1 = 0, j2 = 0, b1 = Infinity, b2 = Infinity
        for (let j = 0; j < palL.length; j++) { const d = d2(L, palL[j]); if (d < b1) { b2 = b1; j2 = j1; b1 = d; j1 = j } else if (d < b2) { b2 = d; j2 = j } }
        res = { c: pal[j1], j: j1 }
        if (opts.keepAA && j1 !== j2) {
          // a pixel that sits between two palette colours (edge smoothing) stays a 4-step blend of exactly those two
          const A = palL[j1], B = palL[j2], AB = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], len = AB[0] ** 2 + AB[1] ** 2 + AB[2] ** 2
          const t = len ? ((L[0] - A[0]) * AB[0] + (L[1] - A[1]) * AB[1] + (L[2] - A[2]) * AB[2]) / len : 0
          const P = [A[0] + AB[0] * t, A[1] + AB[1] * t, A[2] + AB[2] * t]
          if (t > 0.15 && t < 0.85 && d2(L, P) < 36) {
            const q = Math.round(t * 4) / 4, c1 = pal[j1], c2 = pal[j2]
            res = { c: [0, 1, 2].map((ch) => c1[ch] + (c2[ch] - c1[ch]) * q), j: j1 }
          }
        }
      }
      cache.set(key, res)
    }
    o[i] = res.c[0]; o[i + 1] = res.c[1]; o[i + 2] = res.c[2]; o[i + 3] = opts.hard ? 255 : a
    usage[res.j]++
  }
  const after = histogram(o, opts.hard ? 128 : 1).length
  return { out, pal, usage, before, significant, after }
}

// ---------- UI ----------
function sources() {
  return catalog.filter((e) => e.art && originals[`/assets/${e.dir ?? 'trees'}/${e.src}.png`])
    .map((e) => ({ id: e.id, name: e.name, url: originals[`/assets/${e.dir ?? 'trees'}/${e.src}.png`], gen: GENERATED.has(e.id) }))
    .sort((a, b) => (b.gen - a.gen) || a.name.localeCompare(b.name))
}
async function load(url) {
  const im = new Image(); im.src = url; await im.decode()
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0)
  return x.getImageData(0, 0, c.width, c.height)
}
export function mountPalette(root) {
  const list = sources()
  root.innerHTML = `
    <div class="bar"><div class="chips">
      <select id="pSrc">${list.map((s) => `<option value="${s.id}">${s.gen ? 'Generated · ' : ''}${s.name}</option>`).join('')}</select>
      <label>Max colours <input id="pK" type="range" min="2" max="24" value="8"><b id="pKv"></b></label>
      <select id="pMode"><option value="kmeans">Main colours (by area)</option><option value="median">Median cut</option><option value="alike">Merge look-alikes only</option></select>
      <label>Look-alike distance <input id="pDE" type="range" min="2" max="30" value="10"><b id="pDEv"></b></label>
    </div></div>
    <div class="bar"><div class="chips">
      <label><input type="checkbox" id="pDark" checked> One outline colour</label>
      <label>Dark below <input id="pDarkL" type="range" min="10" max="45" value="28"><b id="pDarkLv"></b></label>
      <label><input type="checkbox" id="pAA" checked> Keep soft edges between colours</label>
      <label><input type="checkbox" id="pHard"> Hard outer edge</label>
      <select id="pZoom"><option value="1">1x</option><option value="2" selected>2x</option><option value="3">3x</option></select>
      <button id="pDl">Download result</button>
      <button id="pAll">Count colours in every sprite</button>
    </div></div>
    <p class="hint">Merging picks real colours from the sprite (the most used one in each group), so no new shades are invented. Hold the mouse on the result to see the original.</p>
    <div class="pal-stats" id="pStats"></div>
    <div class="pal-views"><figure><canvas id="pA"></canvas><figcaption>Original</figcaption></figure><figure><canvas id="pB"></canvas><figcaption>Normalised</figcaption></figure></div>
    <div class="pal-swatches" id="pSw"></div>
    <div id="pTable"></div>`
  const st = { img: null, res: null }
  const opts = () => ({ k: +$('#pK').value, mode: $('#pMode').value, dE: +$('#pDE').value, snapDark: $('#pDark').checked, darkL: +$('#pDarkL').value, keepAA: $('#pAA').checked, hard: $('#pHard').checked })
  const draw = (cv, img) => {
    const z = +$('#pZoom').value; cv.width = img.width; cv.height = img.height
    cv.getContext('2d').putImageData(img, 0, 0); cv.style.width = img.width / 2 * z + 'px'
  }
  const run = () => {
    if (!st.img) return
    $('#pKv').textContent = $('#pK').value; $('#pDEv').textContent = $('#pDE').value; $('#pDarkLv').textContent = $('#pDarkL').value
    $('#pK').disabled = $('#pMode').value === 'alike'; $('#pDE').disabled = $('#pMode').value !== 'alike'
    const r = apply(st.img, opts()); st.res = r
    draw($('#pA'), st.img); draw($('#pB'), r.out)
    $('#pStats').innerHTML = `<span><b>${r.before}</b> colours in the original</span><span><b>${r.significant}</b> of them cover at least 0.1 percent</span><span><b>${r.pal.length}</b> main colours kept</span><span><b>${r.after}</b> colours in the result, soft edges included</span>`
    const tot = r.usage.reduce((a, b) => a + b, 0) || 1
    $('#pSw').innerHTML = r.pal.map((c, j) => ({ c, u: r.usage[j] })).sort((a, b) => b.u - a.u)
      .map(({ c, u }) => `<div class="sw"><i style="background:${hex(c)}"></i><span>${hex(c)}</span><small>${(u / tot * 100).toFixed(1)} percent</small></div>`).join('')
  }
  const pick = async () => { const s = list.find((x) => x.id === $('#pSrc').value); st.img = await load(s.url); run() }
  root.querySelectorAll('input, select').forEach((el) => { if (el.id !== 'pSrc') el.addEventListener('input', run) })
  $('#pSrc').addEventListener('change', pick)
  const B = $('#pB')
  B.addEventListener('pointerdown', () => st.img && draw(B, st.img)); addEventListener('pointerup', () => st.res && draw(B, st.res.out))
  $('#pDl').onclick = () => {
    if (!st.res) return
    const c = document.createElement('canvas'); c.width = st.res.out.width; c.height = st.res.out.height; c.getContext('2d').putImageData(st.res.out, 0, 0)
    const a = document.createElement('a'); a.download = `${$('#pSrc').value}-${st.res.pal.length}c.png`; a.href = c.toDataURL('image/png'); a.click()
  }
  $('#pAll').onclick = async () => {
    $('#pTable').innerHTML = '<p class="hint">Counting...</p>'
    const rows = []
    for (const s of list) { const img = await load(s.url); const h = histogram(img.data, 1); rows.push({ ...s, all: h.length, sig: h.filter((c) => c.n >= img.width * img.height * 0.001).length }) }
    rows.sort((a, b) => b.all - a.all)
    $('#pTable').innerHTML = `<table class="pal-table"><tr><th>Sprite</th><th>All colours</th><th>Covering 0.1 percent or more</th></tr>${rows.map((r) => `<tr data-id="${r.id}"><td>${r.gen ? '<em>Generated</em> ' : ''}${r.name}</td><td>${r.all}</td><td>${r.sig}</td></tr>`).join('')}</table>`
    $('#pTable').querySelectorAll('tr[data-id]').forEach((tr) => tr.onclick = () => { $('#pSrc').value = tr.dataset.id; pick(); scrollTo({ top: 0, behavior: 'smooth' }) })
  }
  pick()
}
