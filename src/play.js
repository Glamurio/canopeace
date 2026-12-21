import './engine/sprite.css'
import './play.css'
import catalog from './data/catalog.json'
import { makeTree, tickAll, loadFaces } from './engine/tree.js'
import { beatNow } from './engine/beat.js'
import { BIOMES, BIOME_IDS, PLOT, backdropSVG, skyAt } from './engine/biomes.js'
import { SEASONS } from './engine/seasons.js'
import { play, startMusic, setMusicVolume, setSoundVolume, settings, store, MUSIC } from './engine/audio.js'

await loadFaces()
const $ = (s) => document.querySelector(s)
const byId = Object.fromEntries(catalog.map((e) => [e.id, e]))
const SAPLING = byId['reforestation_6968217']
const species = (b) => catalog.filter((e) => e.role === 'entity' && e.biome === b).sort((a, z) => a.price - z.price)

// ---------------- state ----------------
const DAY_SECONDS = 180, DAYS_PER_SEASON = 2
const state = {
  sap: 150, biome: store.get('biome', 'forest'), time: 0.1 * DAY_SECONDS, paused: true,
  seasonMode: 'auto', timeMode: 'auto', unlocked: new Set(store.get('unlocked', [])),
  gardens: Object.fromEntries(BIOME_IDS.map((b) => [b, []])), drops: [],
}
let W = innerWidth, H = innerHeight

const phase = () => (state.timeMode === 'day' ? 0.3 : state.timeMode === 'night' ? 0.78 : (state.time / DAY_SECONDS) % 1)
const dayNo = () => Math.floor(state.time / DAY_SECONDS) + 1
const season = () => state.seasonMode !== 'auto' ? state.seasonMode
  : state.biome === 'desert' || state.biome === 'tropical' ? 'summer'
  : SEASONS[(Math.floor((state.time / DAY_SECONDS) / DAYS_PER_SEASON) + 1) % 4] // start in summer
const isNight = () => skyAt(phase()).night > 0.5

// ---------------- layout ----------------
const world = $('#world'), fx = $('#fx')
function treeHeight(entry, y) { const depth = 0.8 + 0.2 * (y - PLOT.top) / (PLOT.bottom - PLOT.top); return entry.size * H * 0.3 * depth }
function layoutTree(g) {
  const e = g.t.entry, N = e.idle.frame, pad = e.idle.pad, b = e.bbox
  const k = treeHeight(e, g.y) / (b[3] - b[1])
  const s = g.t.el.style
  s.width = N * k + 'px'; s.left = g.x * W - ((b[0] + b[2]) / 2 + pad) * k + 'px'; s.top = g.y * H - (b[3] + pad) * k + 'px'
  s.zIndex = Math.round(g.y * 1000)
  g.box = { x0: g.x * W - (b[2] - b[0]) / 2 * k, x1: g.x * W + (b[2] - b[0]) / 2 * k, y0: g.y * H - (b[3] - b[1]) * k, y1: g.y * H }
}
function relayout() {
  W = innerWidth; H = innerHeight
  $('#backdrop').innerHTML = backdropSVG(state.biome, W, H)
  for (const g of garden()) layoutTree(g)
  const st = $('#stars'); st.innerHTML = ''
  for (let i = 0; i < 40; i++) { const s = document.createElement('i'); s.style.left = Math.random() * 100 + '%'; s.style.top = Math.random() * PLOT.grass * 70 + '%'; st.append(s) }
}
addEventListener('resize', relayout)
const garden = () => state.gardens[state.biome]

// ---------------- sapling placement: mildly apart, while still possible ----------------
function pickSpot(entry) {
  const others = garden(), want = 1.15
  const rOf = (e, y) => treeHeight(e, y) * 0.32 / W   // footprint radius in screen-width units
  let best = null, good = []
  for (let i = 0; i < 40; i++) {
    const x = 0.06 + Math.random() * 0.88, y = PLOT.top + Math.random() * (PLOT.bottom - PLOT.top)
    let score = Infinity
    for (const o of others) {
      const dx = (o.x - x), dy = (o.y - y) * (H / W) * 2.2       // depth is compressed: weigh it more
      score = Math.min(score, Math.hypot(dx, dy) / (rOf(o.target, o.y) + rOf(entry, y)))
    }
    const c = { x, y, score }
    if (score >= want) good.push(c)
    if (!best || score > best.score) best = c
  }
  return good.length ? good[Math.floor(Math.random() * good.length)] : best
}

// ---------------- trees ----------------
function plant(entry) {
  const spot = pickSpot(entry)
  const g = { x: spot.x, y: spot.y, target: entry, stage: 'falling', water: 1, dryFor: 0, moodUntil: 0, mood: null, hover: 0, petCooldown: 0, dropIn: 4 + Math.random() * 4, vy: 0, fallY: -(spot.y + 0.08), growIn: 5 + entry.size * 5 }
  g.t = makeTree(SAPLING, { season: season() }); g.t.el.classList.add('tree')
  world.append(g.t.el); garden().push(g); layoutTree(g)
  g.t.el.style.top = (g.fallY * H) + 'px'
  bindTree(g)
  return g
}
function grow(g) {
  const old = g.t; g.t = makeTree(g.target, { season: season() }); g.t.el.classList.add('tree')
  world.append(g.t.el); old.destroy(); g.stage = 'grown'; layoutTree(g); bindTree(g)
  play('plant.mature'); mood(g, 'happy', 1.6)
  if (!state.unlocked.has(g.target.id)) { state.unlocked.add(g.target.id); store.set('unlocked', [...state.unlocked]); showCodex(g.target); renderShop() }
}
function mood(g, e, secs) { g.mood = e; g.moodUntil = state.time + secs }
function bindTree(g) {
  const el = g.t.el
  el.onpointerdown = (ev) => {
    if (ev.button !== 0 || g.stage === 'falling') return
    if (g.t.expr === 'dead') { play('drop.rot'); g.t.destroy(); state.gardens[state.biome] = garden().filter((x) => x !== g); return }
    g.water = 1; g.dryFor = 0; mood(g, 'happy', 1.6); play('tree.water'); play('tree.happy', 0.6)
  }
  el.onpointerenter = () => { g.hovering = true }
  el.onpointerleave = () => { g.hovering = false; g.hover = 0 }
}

// ---------------- drops ----------------
function spawnDrop(g) {
  const d = document.createElement('div'); d.className = 'drop'
  d.innerHTML = '<img src="/art/ui/sap.svg" alt="">'
  const size = H * 0.055
  const o = { el: d, x: g.box.x0 + Math.random() * (g.box.x1 - g.box.x0), y: g.box.y0 + (g.box.y1 - g.box.y0) * 0.35, vy: -H * 0.25, floor: g.y * H + H * (0.01 + Math.random() * 0.03), life: 9, value: Math.round(4 + g.target.size * 8), size }
  Object.assign(d.style, { width: size + 'px', height: size + 'px', zIndex: 2000 })
  d.onpointerdown = (ev) => { ev.stopPropagation(); collect(o) }
  d.onpointerenter = (ev) => { if (ev.buttons & 1) collect(o) }   // drag-sweep
  fx.append(d); state.drops.push(o); play('drop.spawn', 0.5)
}
let sweepCount = 0, sweepTimer = 0
function collect(o) {
  if (o.dead) return; o.dead = true; o.el.remove()
  state.sap += o.value; updateSap(); play('drop.collectSap', 0.8)
  floatText(o.x, o.y, '+' + o.value)
  sweepCount++; sweepTimer = 0.6
  if (sweepCount === 5) play('drop.sweepCombo')
}
function floatText(x, y, txt) {
  const f = document.createElement('div'); f.className = 'float'; f.textContent = txt
  Object.assign(f.style, { left: x + 'px', top: y - 20 + 'px', fontSize: H * 0.035 + 'px' }); fx.append(f)
  setTimeout(() => f.remove(), 700)
}

// ---------------- HUD / shop ----------------
function updateSap() { $('#sap span').textContent = Math.floor(state.sap).toLocaleString(); for (const c of $('#shop').children) c.classList.toggle('poor', state.sap < c._price) }
let shopTrees = []
function renderShop() {
  shopTrees.forEach((t) => t.destroy()); shopTrees = []
  const shop = $('#shop'); shop.innerHTML = ''
  for (const e of species(state.biome)) {
    const c = document.createElement('div'); c.className = 'card'; c._price = e.price
    if (!state.unlocked.has(e.id)) c.classList.add('new')
    const t = makeTree(e, { season: season(), groove: 'beat' }); shopTrees.push(t)
    c.append(t.el); c.insertAdjacentHTML('beforeend', `<div class="nm">${e.name}</div><div class="pr"><img src="/art/ui/sap.svg" alt="">${e.price}</div>`)
    c.onclick = () => {
      if (state.paused) return
      if (state.sap < e.price) return play('ui.denied')
      state.sap -= e.price; updateSap(); play('ui.buy'); plant(e)
    }
    c.onpointerenter = () => play('ui.hover', 0.25)
    shop.append(c)
  }
  updateSap()
}
function renderBiomes() {
  const box = $('#biomes'); box.innerHTML = ''
  for (const b of BIOME_IDS) {
    const btn = document.createElement('button'); btn.title = BIOMES[b].label
    btn.innerHTML = `<img src="/art/bodies/${BIOMES[b].icon}.png" alt="${BIOMES[b].label}">`
    btn.classList.toggle('on', b === state.biome)
    btn.onclick = () => switchBiome(b)
    box.append(btn)
  }
}
function switchBiome(b) {
  if (b === state.biome) return
  for (const g of garden()) g.t.el.style.display = 'none'
  for (const d of state.drops) d.el.remove(); state.drops = []
  state.biome = b; store.set('biome', b); play('meta.biomeShift', 0.6)
  for (const g of garden()) g.t.el.style.display = ''
  renderBiomes(); renderShop(); relayout(); applySeason(true)
}

// ---------------- codex (educational unlock card) ----------------
let codexTree = null
function showCodex(e) {
  const m = $('#codex'); codexTree?.destroy()
  codexTree = makeTree(e, { season: 'summer', expr: 'happy', groove: 'beat' })
  m.innerHTML = `<div class="card"><div class="codex"><div class="pic"></div><div>
    <span class="tag">New species · ${BIOMES[e.biome]?.label ?? ''}</span><h2>${e.name}</h2><p class="sci">${e.sci}</p>
    <p><b>Native to:</b> ${e.native}</p><p>${e.blurb}</p></div></div><div class="row" style="text-align:right"><button>Lovely!</button></div></div>`
  m.querySelector('.pic').append(codexTree.el)
  m.classList.remove('hidden'); play('ui.unlock')
  m.querySelector('button').onclick = () => { m.classList.add('hidden'); play('ui.click') }
}

// ---------------- menu ----------------
function openMenu() {
  state.paused = true; play('ui.panelOpen')
  const m = $('#menu')
  m.innerHTML = `<div class="panel"><h2>Paused</h2>
    <label>Music <input type="range" id="mv" min="0" max="1" step="0.05" value="${settings.music}"><span id="mvv"></span></label>
    <label>Sound <input type="range" id="sv" min="0" max="1" step="0.05" value="${settings.sound}"><span id="svv"></span></label>
    <label>Season <select id="ss"><option value="auto">Auto</option>${SEASONS.map((s) => `<option>${s}</option>`).join('')}</select><span></span></label>
    <label>Time <select id="ts"><option value="auto">Auto</option><option value="day">Always day</option><option value="night">Always night</option></select><span></span></label>
    <div class="row"><button id="resume">Resume</button><button id="clear" style="background:#ffa1ac">Clear garden</button><a href="/" style="align-self:center">Asset lab</a></div>
    <div class="credits">Music: ${MUSIC.credit}<br>Tree art: "100 Happy Trees" icon pack (innerchildstudio, itch.io). Sounds: 2000 Game SFX Collection.</div></div>`
  const pct = (v) => Math.round(v * 100) + '%'
  const mv = m.querySelector('#mv'), sv = m.querySelector('#sv')
  m.querySelector('#mvv').textContent = pct(settings.music); m.querySelector('#svv').textContent = pct(settings.sound)
  mv.oninput = () => { setMusicVolume(+mv.value); m.querySelector('#mvv').textContent = pct(+mv.value) }
  sv.oninput = () => { setSoundVolume(+sv.value); m.querySelector('#svv').textContent = pct(+sv.value) }
  sv.onchange = () => play('ui.click')
  const ss = m.querySelector('#ss'), ts = m.querySelector('#ts'); ss.value = state.seasonMode; ts.value = state.timeMode
  ss.onchange = () => { state.seasonMode = ss.value; applySeason(true) }
  ts.onchange = () => { state.timeMode = ts.value }
  m.querySelector('#resume').onclick = closeMenu
  m.querySelector('#clear').onclick = () => { for (const g of garden()) g.t.destroy(); state.gardens[state.biome] = []; play('tree.die'); closeMenu() }
  m.classList.remove('hidden')
}
function closeMenu() { $('#menu').classList.add('hidden'); state.paused = false; play('ui.panelClose') }
$('#menubtn').onclick = () => ($('#menu').classList.contains('hidden') ? openMenu() : closeMenu())
addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('#title').classList.contains('hidden')) $('#menubtn').onclick() })

// ---------------- seasons / sky ----------------
let lastSeason = null
function applySeason(force) {
  const s = season(); if (!force && s === lastSeason) return; lastSeason = s
  for (const b of BIOME_IDS) for (const g of state.gardens[b]) g.t.setSeason(s)
  shopTrees.forEach((t) => t.setSeason(s))
  $('#season').textContent = s[0].toUpperCase() + s.slice(1)
}
function drawSky() {
  const p = phase(), sky = skyAt(p)
  $('#sky').style.background = `linear-gradient(${sky.top}, ${sky.bottom})`
  $('#night').style.opacity = sky.night * 0.42
  $('#stars').style.opacity = sky.night
  const arc = (t, el, show) => {
    const r = H * 0.09; el.style.width = el.style.height = r + 'px'
    el.style.left = (0.08 + 0.84 * t) * W - r / 2 + 'px'; el.style.top = (0.42 - Math.sin(Math.PI * t) * 0.24) * H + 'px'
    el.style.display = show ? '' : 'none'
  }
  const dayT = Math.min(1, Math.max(0, p / 0.64)), nightT = Math.min(1, Math.max(0, (p - 0.62) / 0.34))
  arc(dayT, $('#sun'), p < 0.64); arc(nightT, $('#moon'), p >= 0.62)
  $('#tod').textContent = (isNight() ? 'Night ' : 'Day ') + dayNo()
}

// ---------------- main loop ----------------
let last = performance.now()
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now
  tickAll(beatNow())
  if (!state.paused) step(dt)
  requestAnimationFrame(frame)
}
function step(dt) {
  state.time += dt
  drawSky(); applySeason(false)
  const night = isNight(), drain = (night ? 0.5 : 1) / 70
  for (const g of [...garden()]) {
    if (g.stage === 'falling') {
      g.vy += 2.4 * dt; g.fallY += g.vy * dt
      if (g.fallY >= 0) { g.stage = 'sapling'; layoutTree(g); play('plant.seedDrop') }
      else { layoutTree(g); g.t.el.style.top = parseFloat(g.t.el.style.top) + g.fallY * H + 'px' }
      continue
    }
    if (g.t.expr !== 'dead') {
      g.water = Math.max(0, g.water - drain * dt)
      g.dryFor = g.water <= 0 ? g.dryFor + dt : 0
      if (g.dryFor > 20) { g.t.setExpr('dead'); g.t.setSleeping(false); play('tree.die'); continue }
      if (g.hovering && g.petCooldown <= 0) { g.hover += dt; if (g.hover > 1) { mood(g, 'blush', 2.2); play('tree.blush', 0.6); g.petCooldown = 6; g.hover = 0 } }
      g.petCooldown -= dt
      if (g.stage === 'sapling' && (g.growIn -= dt) <= 0) { grow(g); continue }
      if (g.stage === 'grown' && !night && (g.dropIn -= dt) <= 0) { spawnDrop(g); g.dropIn = 7 + Math.random() * 5 }
      const wasSad = g.t.expr === 'sad'
      const e = state.time < g.moodUntil ? g.mood : night ? 'sleepy' : g.water < 0.3 ? 'sad' : 'neutral'
      g.t.setExpr(e); g.t.setSleeping(night && e === 'sleepy')
      if (e === 'sad' && !wasSad) play('tree.thirsty', 0.5)
    }
  }
  for (const o of state.drops) {
    if (o.dead) continue
    if (o.y < o.floor) { o.vy += H * 1.6 * dt; o.y = Math.min(o.floor, o.y + o.vy * dt) }
    else if ((o.life -= dt) <= 0) { o.dead = true; o.el.remove(); play('drop.rot', 0.4) }
    o.el.style.left = o.x - o.size / 2 + 'px'; o.el.style.top = o.y - o.size + 'px'
    o.el.style.opacity = o.life < 2 ? (Math.floor(o.life * 4) % 2 ? 0.4 : 1) : 1 // blink before rotting (hard swap)
  }
  state.drops = state.drops.filter((o) => !o.dead)
  if ((sweepTimer -= dt) <= 0) sweepCount = 0
}

// ---------------- boot ----------------
relayout(); renderBiomes(); renderShop(); applySeason(true); drawSky()
$('#start').onclick = () => { $('#title').classList.add('hidden'); state.paused = false; startMusic(); play('ui.click') }
requestAnimationFrame(frame)

if (import.meta.env.DEV) window.__ig = { state, plant, species, byId, switchBiome, updateSap }
