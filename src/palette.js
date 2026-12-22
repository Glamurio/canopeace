// Palette tab: merge a sprite down to a few flat colours, remap any of them, trace it to SVG, save it into the game.
import catalog from './data/catalog.json'
import saved0 from './data/normalized.json'
import gamePalette from './data/palette.json'
import { segment, toImageData, toSVG, histogram, hex, unhex } from './palette-core.js'

const GENERATED = new Set(['nettle', 'cacao', 'london', 'mangrove', 'candelabra', 'bamboo'])
const DEFAULTS = { k: 16, mode: 'kmeans', dE: 6, darkL: 38, snap: false, map: {} }
const MASTER = gamePalette.map(unhex)
const $ = (s) => document.querySelector(s)
const saved = { ...saved0 }
const esc = (t) => t.replace(/[<&"]/g, '')

const list = catalog.filter((e) => e.art && e.idle && ['entity', 'shrub', 'weed', 'seedling', 'sapling'].includes(e.role) && e.id !== 'mistletoe')
  .map((e) => ({ id: e.id, name: e.name, e, gen: GENERATED.has(e.id) })).sort((a, b) => (b.gen - a.gen) || a.name.localeCompare(b.name))

async function image(url) { const i = new Image(); i.src = url; await i.decode(); return i }
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
async function pixels(url, crop) {
  const i = await image(url), w = crop ? crop.w : i.width, h = crop ? crop.h : i.height, c = canvas(w, h), x = c.getContext('2d', { willReadFrequently: true })
  x.drawImage(i, crop ? -crop.x : 0, crop ? -crop.y : 0); return x.getImageData(0, 0, w, h)
}
const summerBody = (s) => pixels(`/art/bodies/${s.id}.png`)
const winterBody = (s) => (s.e.winter ? pixels(`/art/idle-winter/${s.id}.png`, { x: s.e.idle.pad, y: s.e.idle.pad, w: s.e.idle.frame - 2 * s.e.idle.pad, h: s.e.idle.frame - 2 * s.e.idle.pad }) : null)
const svgImage = (svg) => image('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg))

/** the two idle frames, drawn fresh from the vectors: frame B is squashed onto the same base line */
async function sheet(svg, s) {
  const { frame: N, pad, squash } = s.e.idle, i = await svgImage(svg), c = canvas(N * 2, N), x = c.getContext('2d'), base = lowest(i) + pad
  x.imageSmoothingQuality = 'high'
  x.drawImage(i, pad, pad, N - 2 * pad, N - 2 * pad)
  x.setTransform(1, 0, 0, 1 - squash, N, base * squash); x.drawImage(i, pad, pad, N - 2 * pad, N - 2 * pad)
  return c.toDataURL('image/png')
}
function lowest(i) {
  const c = canvas(i.width, i.height), x = c.getContext('2d'); x.drawImage(i, 0, 0)
  const d = x.getImageData(0, 0, c.width, c.height).data
  for (let p = d.length - 1; p > 0; p -= 4) if (d[p] > 20) return Math.floor(p / 4 / c.width)
  return i.height - 1
}
async function post(url, body) {
  const r = await fetch('/__art/' + url, { method: 'POST', body: JSON.stringify(body) }), j = await r.json()
  if (!j.ok) throw new Error(j.error); return j
}
export async function saveSprite(s, recipe) {
  const o = { ...recipe, master: MASTER }
  const svg = toSVG(segment(await summerBody(s), o), { title: s.name }), body = { id: s.id, recipe, svg, sheet: await sheet(svg, s) }
  const w = await winterBody(s)
  if (w) { body.svgWinter = toSVG(segment(w, o), { title: s.name + ', winter' }); body.winter = await sheet(body.svgWinter, s) }
  await post('save', body); saved[s.id] = { ...recipe }
}

export function mountPalette(root) {
  root.innerHTML = `
    <div class="bar"><div class="chips">
      <select id="pSrc"></select>
      <button id="pPrev">Previous</button><button id="pNext">Next</button>
      <button id="pSave" class="primary">Save to game</button><button id="pUndo">Use original again</button>
      <button id="pSaveAll">Save all with these settings</button><button id="pDl">Download SVG</button>
      <span id="pMsg"></span>
    </div></div>
    <div class="bar"><div class="chips">
      <label>Max colours <input id="pK" type="range" min="2" max="32"><b id="pKv"></b></label>
      <select id="pMode"><option value="kmeans">Main colours (by area)</option><option value="median">Median cut</option><option value="alike">Merge look-alikes only</option></select>
      <label>Look-alike distance <input id="pDE" type="range" min="1" max="30"><b id="pDEv"></b></label>
      <label>Dark below <input id="pDarkL" type="range" min="0" max="60"><b id="pDarkLv"></b></label>
      <label><input type="checkbox" id="pSnap"> Snap to the game palette</label>
      <label>Zoom <select id="pZoom"><option>1</option><option>2</option><option>4</option></select></label>
    </div></div>
    <p class="hint">Every colour below is a mapping. Click a swatch, then click a game colour or use the picker to replace it. Shapes are traced to SVG, so edges stay smooth however few colours you use. Saving never touches your files in assets, and Use original again undoes it.</p>
    <div class="pal-stats" id="pStats"></div>
    <div class="pal-swatches" id="pSw"></div>
    <div class="pal-map" id="pMap"></div>
    <div class="pal-views"><figure><div class="v" id="pA"></div><figcaption>Original</figcaption></figure><figure><div class="v" id="pB"></div><figcaption>Normalised, traced to SVG</figcaption></figure></div>`
  let cur = null, img = null, R = { ...DEFAULTS }, seg = null, svg = '', sel = null, job = 0
  const label = (s) => `${saved[s.id] ? 'Saved, ' : ''}${s.gen ? 'Generated, ' : ''}${s.name}`
  const options = () => { $('#pSrc').innerHTML = list.map((s) => `<option value="${s.id}">${esc(label(s))}</option>`).join(''); if (cur) $('#pSrc').value = cur.id }
  const show = () => { $('#pK').value = R.k; $('#pMode').value = R.mode; $('#pDE').value = R.dE; $('#pDarkL').value = R.darkL; $('#pSnap').checked = R.snap }
  const size = (el) => { const z = +$('#pZoom').value; el.style.width = 300 * z + 'px' }
  function run() {
    if (!img) return
    $('#pKv').textContent = R.k; $('#pDEv').textContent = R.dE; $('#pDarkLv').textContent = R.darkL
    $('#pK').disabled = R.mode === 'alike'; 
    const me = ++job
    setTimeout(() => {
      if (me !== job) return
      seg = segment(img, { ...R, master: MASTER }); svg = toSVG(seg, { title: cur.name })
      $('#pB').innerHTML = svg; size($('#pB').firstElementChild); $('#pB').firstElementChild.style.height = 'auto'
      $('#pStats').innerHTML = `<span><b>${histogram(img.data).length.toLocaleString()}</b> colours in the original</span><span><b>${seg.pal.length}</b> now</span><span><b>${(svg.length / 1024).toFixed(0)} KB</b> as SVG</span>${saved[cur.id] ? '<span><b>In the game</b></span>' : ''}`
      const tot = seg.usage.reduce((a, b) => a + b, 0) || 1
      $('#pSw').innerHTML = seg.base.map((c, j) => ({ from: hex(c), to: hex(seg.fin[j]), u: seg.usage[seg.pal.findIndex((q) => hex(q) === hex(seg.fin[j]))] })).sort((a, b) => b.u - a.u)
        .map((m) => `<button class="sw${m.from === sel ? ' on' : ''}" data-from="${m.from}"><i style="background:linear-gradient(90deg, ${m.from} 0 35%, ${m.to} 35%)"></i><span>${m.to}</span><small>${m.from === m.to ? (m.u / tot * 100).toFixed(1) + ' percent' : 'was ' + m.from}</small></button>`).join('')
      $('#pSw').querySelectorAll('.sw').forEach((b) => b.onclick = () => { sel = sel === b.dataset.from ? null : b.dataset.from; mapper(); run() })
      mapper()
    }, 10)
  }
  function mapper() {
    const el = $('#pMap'); if (!sel || !seg?.base.some((c) => hex(c) === sel)) { sel = null; el.innerHTML = ''; return }
    const now = hex(seg.fin[seg.base.findIndex((c) => hex(c) === sel)])
    el.innerHTML = `<b>Replace ${sel}</b> <input type="color" value="${now}"> <button class="rst">Reset this colour</button><div class="gp">${gamePalette.map((h) => `<i data-h="${h}" title="${h}" style="background:${h}"></i>`).join('')}</div>`
    const put = (h) => { R.map = { ...R.map }; if (h) R.map[sel] = h; else delete R.map[sel]; run() }
    el.querySelector('input').onchange = (e) => put(e.target.value); el.querySelector('.rst').onclick = () => put(null)
    el.querySelectorAll('.gp i').forEach((i) => i.onclick = () => put(i.dataset.h))
  }
  async function pick(id) {
    cur = list.find((s) => s.id === id); $('#pSrc').value = id; sel = null
    const rec = saved[id]; R = rec ? { ...DEFAULTS, ...rec, map: { ...rec.map } } : { ...R, map: {} }; delete R.rev
    show(); img = await summerBody(cur)
    $('#pA').innerHTML = `<img src="/art/bodies/${id}.png" alt="">`; size($('#pA').firstElementChild); run()
  }
  const step = (d) => pick(list[(list.indexOf(cur) + d + list.length) % list.length].id)
  const msg = (t) => { $('#pMsg').textContent = t }
  options(); $('#pSrc').onchange = (e) => pick(e.target.value)
  $('#pPrev').onclick = () => step(-1); $('#pNext').onclick = () => step(1)
  $('#pZoom').onchange = () => { size($('#pA').firstElementChild); size($('#pB').firstElementChild) }
  const bind = (id, key, get) => $(id).addEventListener('input', (e) => { R[key] = get(e.target); run() })
  bind('#pK', 'k', (e) => +e.value); bind('#pDE', 'dE', (e) => +e.value); bind('#pDarkL', 'darkL', (e) => +e.value); bind('#pMode', 'mode', (e) => e.value); bind('#pSnap', 'snap', (e) => e.checked)
  $('#pSave').onclick = async () => { msg('Saving'); try { await saveSprite(cur, { ...R }); msg(`Saved ${cur.name}. Reload the game to see it`) } catch (e) { msg('Could not save. ' + e.message) } options(); run() }
  $('#pUndo').onclick = async () => { try { await post('remove', { id: cur.id }); delete saved[cur.id]; msg(`${cur.name} uses the original again`) } catch (e) { msg('Could not undo. ' + e.message) } options(); run() }
  $('#pSaveAll').onclick = async () => {
    const todo = list.filter((s) => !saved[s.id])
    if (!confirm(`Save ${todo.length} sprites with these settings? Sprites you already saved keep their own.`)) return
    const recipe = { ...R, map: {} }; let n = 0
    for (const s of todo) { msg(`Saving ${++n} of ${todo.length}`); await new Promise((r) => setTimeout(r)); try { await saveSprite(s, recipe) } catch (e) { return msg(`Stopped at ${s.name}. ${e.message}`) } }
    msg(`Saved ${n} sprites. Reload the game to see them`); options(); run()
  }
  $('#pDl').onclick = () => { const a = document.createElement('a'); a.download = cur.id + '.svg'; a.href = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); a.click() }
  show(); pick(list[0].id)
  if (import.meta.env.DEV) window.__pal = { list, saveSprite, DEFAULTS, pick }
}
