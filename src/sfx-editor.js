import './sfx-editor.css'

const $ = (s) => document.querySelector(s)
let map = {}, lib = [], used = [], sel = null, dirty = false, cur = -1, shown = []
const audio = new Audio()
// the library is mastered loud: every preview goes through this volume (remembered between visits)
let previewVol = 0.35
try { previewVol = JSON.parse(localStorage.getItem('insanigrove.previewVol') ?? '0.35') } catch { /* storage unavailable */ }
function preview(url, vol = 1) { audio.pause(); audio.src = url; audio.currentTime = 0; audio.volume = Math.min(1, vol * previewVol); audio.play().catch(() => {}) }
const pv = document.getElementById('pvol'); pv.value = previewVol
pv.oninput = () => { previewVol = +pv.value; try { localStorage.setItem('insanigrove.previewVol', JSON.stringify(previewVol)) } catch { /* ignore */ } }
const libUrl = (p) => '/__sfx/lib/' + p.split('/').map(encodeURIComponent).join('/')
const label = (src) => src ? src.split('/').pop().replace(/\.[^.]+$/, '') : 'No sound yet'
function setDirty(v) { dirty = v; $('#save').disabled = !v; $('#status').textContent = v ? 'Unsaved changes' : '' }
addEventListener('beforeunload', (e) => { if (dirty) e.preventDefault() })

// ---- live list of what the game is playing (sent by play() in audio.js) ----
const recent = []
if ('BroadcastChannel' in window) new BroadcastChannel('insanigrove.sfx').onmessage = ({ data }) => {
  recent.unshift(data); recent.length = Math.min(recent.length, 12)
  $('#reclist').innerHTML = recent.map((r) => `<button data-ev="${r.event}"><b>${r.event}</b> ${label(r.source)}</button>`).join('')
  document.querySelectorAll('#reclist button').forEach((b) => b.onclick = () => { sel = b.dataset.ev; $('#evq').value = ''; renderEvents(); renderLib(); document.querySelector('.ev.sel')?.scrollIntoView({ block: 'center' }) })
}

async function load() {
  const [m, l, ev] = await Promise.all([fetch('/__sfx/map').then((r) => r.json()), fetch('/__sfx/library').then((r) => r.json()), fetch('/__sfx/events').then((r) => r.json())])
  map = m; lib = l.items; used = ev
  for (const e of used) map[e] ??= { note: '', vol: 1 }        // events the code plays but nobody mapped yet
  if (!l.ok) $('#libinfo').innerHTML = `<div class="warn">Sound library not found at <code>${l.lib}</code>. Start the dev server with <code>INSANIGROVE_SFX=&lt;path to the OGG folder&gt;</code>, or keep the collection next to this project.</div>`
  else $('#libinfo').textContent = `${lib.length} sounds in ${new Set(lib.map((x) => x.cat)).size} categories`
  const cats = [...new Set(lib.map((x) => x.cat))].sort()
  cats.forEach((c) => $('#cat').append(new Option(c, c)))
  renderEvents(); renderLib()
}

function renderEvents() {
  const q = $('#evq').value.toLowerCase(), box = $('#evlist'); box.innerHTML = ''
  const names = Object.keys(map).filter((k) => !q || k.toLowerCase().includes(q) || (map[k].note ?? '').toLowerCase().includes(q)).sort()
  let group = null
  for (const ev of names) {
    const g = ev.split('.')[0]
    if (g !== group) { group = g; box.insertAdjacentHTML('beforeend', `<div class="group">${g}</div>`) }
    const v = map[ev], row = document.createElement('div')
    row.className = 'ev' + (ev === sel ? ' sel' : '') + (v.source || v.file ? '' : ' unmapped')
    row.innerHTML = `<button class="pl" title="play">Play</button><div><div class="name">${ev}${used.includes(ev) ? '' : ' <small title="not played anywhere in the code yet">(unused)</small>'}</div><div class="snd">${v.file && !v.source ? 'Made for the game' : label(v.source)}</div><div class="note">${v.note ?? ''}</div></div>
      <input type="range" min="0" max="1.5" step="0.05" value="${v.vol ?? 1}" title="volume"><button class="x" title="clear">Clear</button>`
    row.onclick = (e) => { if (e.target.closest('button, input')) return; sel = ev; renderEvents(); renderLib() }
    const url = () => (v.source ? libUrl(v.source) : v.file ? '/' + v.file : null)
    row.querySelector('.pl').onclick = () => url() && preview(url(), v.vol ?? 1)
    const vol = row.querySelector('input')
    vol.oninput = () => { v.vol = +vol.value; setDirty(true) }
    vol.onchange = () => url() && preview(url(), v.vol)
    row.querySelector('.x').onclick = () => { delete v.source; delete v.file; setDirty(true); renderEvents() }
    row.ondblclick = () => { const n = prompt('Note for ' + ev, v.note ?? ''); if (n !== null) { v.note = n; setDirty(true); renderEvents() } }
    box.append(row)
  }
}

function renderLib() {
  const words = $('#q').value.toLowerCase().split(/\s+/).filter(Boolean), cat = $('#cat').value
  shown = lib.filter((x) => (!cat || x.cat === cat) && words.every((w) => (x.name + ' ' + x.cat).toLowerCase().includes(w))).slice(0, 400)
  const box = $('#liblist'); box.innerHTML = ''
  const assigned = new Set(Object.values(map).map((v) => v.source))
  shown.forEach((x, i) => {
    const row = document.createElement('div'); row.className = 'lib' + (i === cur ? ' cur' : '') + (assigned.has(x.path) ? ' assigned' : '')
    row.innerHTML = `<button title="preview">Play</button><div class="nm">${x.name}</div><div class="cat">${x.cat}</div><button class="use" ${sel ? '' : 'disabled'} title="assign to the selected event">${sel ? 'Use for ' + sel : 'Use'}</button>`
    row.querySelector('button').onclick = () => { cur = i; preview(libUrl(x.path)); markCur() }
    row.onclick = (e) => { if (e.target.closest('button')) return; cur = i; preview(libUrl(x.path)); markCur() }
    row.ondblclick = () => assign(x)
    row.querySelector('.use').onclick = () => assign(x)
    box.append(row)
  })
  if (shown.length === 400) box.insertAdjacentHTML('beforeend', '<p class="hint">Showing the first 400 matches. Refine the search.</p>')
}
function markCur() { [...$('#liblist').querySelectorAll('.lib')].forEach((r, i) => r.classList.toggle('cur', i === cur)); $('#liblist').querySelectorAll('.lib')[cur]?.scrollIntoView({ block: 'nearest' }) }
function assign(x) {
  if (!sel) return alert('Select an event on the left first.')
  map[sel].source = x.path; setDirty(true); renderEvents(); renderLib()
}

$('#q').oninput = () => { cur = -1; renderLib() }
$('#cat').onchange = () => { cur = -1; renderLib() }
$('#evq').oninput = renderEvents
addEventListener('keydown', (e) => {
  if (e.target.matches('input:not([type=search]), textarea')) return
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); cur = Math.max(0, Math.min(shown.length - 1, cur + (e.key === 'ArrowDown' ? 1 : -1))); markCur(); shown[cur] && preview(libUrl(shown[cur].path)) }
  if (e.key === 'Enter' && shown[cur]) assign(shown[cur])
  if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); save() }
})
$('#addev').onsubmit = (e) => { e.preventDefault(); const n = $('#newev').value.trim(); if (!/^[a-zA-Z]+\.[a-zA-Z]+$/.test(n)) return alert('Use group.name, e.g. pest.spray'); map[n] ??= { note: '', vol: 1 }; sel = n; $('#newev').value = ''; setDirty(true); renderEvents(); renderLib() }
async function save() {
  if (!dirty) return
  $('#status').textContent = 'Saving'
  const r = await fetch('/__sfx/map', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(map) }).then((r) => r.json())
  if (musicDirty) { const m = await fetch('/__music/map', { method: 'POST', body: JSON.stringify(mus) }).then((x) => x.json()); if (!m.ok) { $('#status').textContent = 'Music was not saved. ' + m.error; return } musicDirty = false }
  if (r.ok) { setDirty(false); $('#status').textContent = `Saved ${r.count} events` } else $('#status').textContent = 'Save failed: ' + r.error
}
// ---- music: one song per place, with tempo and start point ----
let mus = null, musicDirty = false, nowSlot = null, taps = []
const song = new Audio(); song.loop = true
const SLOT_NAME = (k) => (k === 'menu' ? 'Main menu' : mus.slots[k].note || k)
async function loadMusic() {
  mus = await fetch('/__music/map').then((r) => r.json())
  for (const n of mus.songs) mus.tracks[n] ??= { title: n.replace(/\.[^.]+$/, '').trim(), artist: '', bpm: 100, offset: 0, start: 0 }
  renderMusic()
}
function touchMusic() { musicDirty = true; setDirty(true) }
function stopSong() { song.pause(); nowSlot = null; taps = [] }
function renderMusic() {
  const box = $('#slots'); box.innerHTML = ''
  for (const [k, s] of Object.entries(mus.slots)) {
    const t = mus.tracks[s.track] ?? {}, row = document.createElement('div'); row.className = 'slot'
    row.innerHTML = `<button class="pl">${nowSlot === k ? 'Stop' : 'Play'}</button><b>${SLOT_NAME(k)}</b>
      <select>${Object.keys(mus.tracks).sort().map((n) => `<option ${n === s.track ? 'selected' : ''} value="${n.replace(/"/g, '&quot;')}">${n.replace(/\.[^.]+$/, '').trim()}</option>`).join('')}</select>
      <label>Volume <input type="range" class="v" min="0" max="1" step="0.05" value="${s.vol ?? 1}"></label>
      <label>Start at <input class="n st" type="number" step="0.5" min="0" value="${t.start ?? 0}"></label>
      <label>Beats per minute <input class="n bpm" type="number" step="0.01" min="30" value="${t.bpm ?? 100}"></label>
      <label>First beat <input class="n off" type="number" step="0.01" min="0" value="${t.offset ?? 0}"></label>
      <button class="tap" ${nowSlot === k ? '' : 'disabled'}>Tap</button>${t.artist ? '' : '<label>Artist <input class="art" placeholder="for the credits"></label>'}`
    const q = (c) => row.querySelector(c)
    q('.pl').onclick = () => { if (nowSlot === k) stopSong(); else { stopSong(); nowSlot = k; song.src = '/__music/file/' + encodeURIComponent(s.track); song.volume = Math.min(1, (s.vol ?? 1) * previewVol); song.currentTime = t.start || 0; song.play().catch(() => {}) } renderMusic() }
    q('select').onchange = (e) => { s.track = e.target.value; touchMusic(); if (nowSlot === k) stopSong(); renderMusic() }
    q('.v').oninput = (e) => { s.vol = +e.target.value; if (nowSlot === k) song.volume = Math.min(1, s.vol * previewVol); touchMusic() }
    q('.st').onchange = (e) => { t.start = +e.target.value; touchMusic() }
    q('.bpm').onchange = (e) => { t.bpm = +e.target.value; touchMusic() }
    q('.off').onchange = (e) => { t.offset = +e.target.value; touchMusic() }
    if (q('.art')) q('.art').onchange = (e) => { t.artist = e.target.value; touchMusic() }
    q('.tap').onclick = () => {
      const now = song.currentTime; if (taps.length && (now - taps.at(-1) > 2 || now < taps.at(-1))) taps = []
      taps.push(now); if (taps.length < 5) return
      const n = taps.length - 1, beat = (taps[n] - taps[0]) / n                       // average gap, then the average position inside the beat
      const ph = taps.reduce((a, x, i) => a + (x - i * beat), 0) / taps.length
      t.bpm = Math.round(6000 / beat) / 100; t.offset = Math.round((((ph % beat) + beat) % beat) * 1000) / 1000
      q('.bpm').value = t.bpm; q('.off').value = t.offset; touchMusic()
    }
    box.append(row)
  }
}
$('#save').onclick = save
load(); loadMusic()
