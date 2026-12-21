import './engine/sprite.css'
import './play.css'
import catalog from './data/catalog.json'
import { makeTree, tickAll, loadFaces, hitAlpha, alphaMask } from './engine/tree.js'
import { beatNow } from './engine/beat.js'
import { BIOMES, BIOME_IDS, PLOT, backdropSVG, skyAt } from './engine/biomes.js'
import { SEASONS } from './engine/seasons.js'
import { play, startMusic, setMusicVolume, setSoundVolume, settings, store, MUSIC } from './engine/audio.js'

await loadFaces()
const $ = (s) => document.querySelector(s)
const byId = Object.fromEntries(catalog.map((e) => [e.id, e]))
const SPROUT = byId['sprout_1662728'], SAPLING = byId['reforestation_6968217']
const plantable = (b) => catalog.filter((e) => (e.role === 'entity' || e.role === 'shrub') && e.biome === b && e.art)
const seedPrice = (b) => BIOMES[b].seed
const breedPrice = (e) => Math.round((seedPrice(e.biome) * 2 + e.price * 1.5) / 5) * 5
const nameOf = (id) => byId[id]?.name ?? id

// ---------------- state ----------------
const DAY_SECONDS = 180, DAYS_PER_SEASON = 2
const STAGES = [0.3, 0.42, 0.54, 0.66, 0.78, 0.9, 1.0]           // growth steps (instant jumps, never tweened)
const state = {
  sap: 200, wood: 0, biome: store.get('biome', 'forest'), time: 0.1 * DAY_SECONDS, paused: true, tool: 'water',
  seasonMode: 'auto', timeMode: 'auto', discovered: new Set(store.get('discovered', [])),
  gardens: Object.fromEntries(BIOME_IDS.map((b) => [b, []])), drops: [],
}
if (!BIOMES[state.biome]) state.biome = 'forest'
let W = innerWidth, H = innerHeight

const phaseOfDay = () => (state.timeMode === 'day' ? 0.3 : state.timeMode === 'night' ? 0.78 : (state.time / DAY_SECONDS) % 1)
const dayNo = () => Math.floor(state.time / DAY_SECONDS) + 1
const NO_SEASONS = new Set(['desert', 'tropical', 'savannah'])
const season = () => state.seasonMode !== 'auto' ? state.seasonMode : NO_SEASONS.has(state.biome) ? 'summer'
  : SEASONS[(Math.floor((state.time / DAY_SECONDS) / DAYS_PER_SEASON) + 1) % 4]
const isNight = () => skyAt(phaseOfDay()).night > 0.5
const garden = () => state.gardens[state.biome]

// ---------------- layout (integer pixels, anchored on the trunk base) ----------------
const world = $('#world'), fx = $('#fx')
const depth = (y) => 0.8 + 0.2 * (y - PLOT.top) / (PLOT.bottom - PLOT.top)
const scaleOf = (g) => (g.kind === 'tree' ? STAGES[g.stage] : 1)
function treeHeight(entry, y, s = 1) { return entry.size * H * 0.3 * depth(y) * s }
function layoutTree(g, yOffset = 0) {
  const e = g.t.entry, N = e.idle.frame, pad = e.idle.pad, b = e.bbox
  const k = treeHeight(e, g.y, scaleOf(g)) / (b[3] - b[1])
  const w = Math.max(2, Math.round((N * k) / 2) * 2)              // even integer → both frames land on whole pixels
  const kk = w / N
  const s = g.t.el.style
  s.width = w + 'px'
  s.left = Math.round(g.x * W - (e.baseX + pad) * kk) + 'px'
  s.top = Math.round(g.y * H - (b[3] + pad) * kk + yOffset) + 'px'
  s.zIndex = Math.round(g.y * 1000)
  g.rect = { x: g.x * W - (e.baseX + pad) * kk, y: g.y * H - (b[3] + pad) * kk, w }
  g.box = { x0: g.x * W - (e.baseX - b[0]) * kk, x1: g.x * W + (b[2] - e.baseX) * kk, y0: g.y * H - (b[3] - b[1]) * kk, y1: g.y * H }
}
function relayout() {
  W = innerWidth; H = innerHeight
  $('#backdrop').innerHTML = backdropSVG(state.biome, W, H)
  for (const g of garden()) layoutTree(g)
  const st = $('#stars'); st.innerHTML = ''
  for (let i = 0; i < 40; i++) { const s = document.createElement('i'); s.style.left = Math.random() * 100 + '%'; s.style.top = Math.random() * PLOT.grass * 70 + '%'; st.append(s) }
}
addEventListener('resize', relayout)

// ---------------- placement: mildly apart, while still possible ----------------
const footR = (size, y) => treeHeight({ size }, y) * 0.32 / W
function pickSpot(size) {
  const want = 1.15; let best = null; const good = []
  for (let i = 0; i < 40; i++) {
    const x = 0.06 + Math.random() * 0.88, y = PLOT.top + Math.random() * (PLOT.bottom - PLOT.top)
    let score = Infinity
    for (const o of garden()) {
      const d = Math.hypot(o.x - x, (o.y - y) * (H / W) * 2.2)
      score = Math.min(score, d / (footR(o.fullSize, o.y) + footR(size, y)))
    }
    const c = { x, y, score }
    if (score >= want) good.push(c)
    if (!best || score > best.score) best = c
  }
  return good.length ? good[Math.floor(Math.random() * good.length)] : best
}
// neighbours bop in opposite phases: a new tree takes the opposite phase of its nearest neighbour
function phaseFor(x, y) {
  let near = null, dmin = Infinity
  for (const o of garden()) { const d = Math.hypot(o.x - x, (o.y - y) * (H / W)); if (d < dmin) { dmin = d; near = o } }
  return near ? 1 - near.t.phase : 0
}

// ---------------- discovery: chance + real ecology ----------------
const R_NEAR = 0.13
function neighbours(g, r = R_NEAR) { return garden().filter((o) => o !== g && o.kind === 'tree' && Math.hypot(o.x - g.x, (o.y - g.y) * (H / W) * 2.2) < r) }
function ecoWeight(e, g) {
  const nb = neighbours(g), big = nb.some((o) => o.stage >= 4 && o.entry.size >= 0.9)
  const tag = e.eco ?? 'common'
  if (tag.startsWith('age:')) return [0, '']
  if (tag === 'common') return [1, 'A common tree in this biome.']
  if (tag === 'rare') return [0.25, 'A rare find!']
  if (tag === 'pioneer') return nb.length === 0 ? [2.5, 'Pioneer species: it loves open, sunny ground with no neighbours.'] : [0.4, '']
  if (tag === 'shade') return big ? [2.5, 'Shade-tolerant: it sprouted under the canopy of a bigger tree.'] : [0.4, '']
  if (tag === 'alone') return neighbours(g, R_NEAR * 1.6).length === 0 ? [1.6, 'It needs space: walnut roots release juglone, a chemical that holds back close neighbours.'] : [0.15, '']
  if (tag === 'host') return neighbours(g, R_NEAR * 0.8).some((o) => o.entry.size >= 0.9 && o.stage >= 3) ? [4, 'It needs a host: it climbed up the big tree right next to it.'] : [0.03, '']
  if (tag.startsWith('near:')) { const id = tag.slice(5); return nb.some((o) => o.entry.id === id) ? [6, `It sprouted next to your ${nameOf(id)}: they belong together.`] : [0.05, ''] }
  return [1, '']
}
function hintFor(e) {
  const tag = e.eco ?? 'common'
  if (tag === 'pioneer') return 'Try open ground, away from other trees.'
  if (tag === 'shade') return 'Try planting under a big tree.'
  if (tag === 'alone') return 'Needs lots of space.'
  if (tag === 'host') return 'Needs a big tree right beside it.'
  if (tag === 'rare') return 'Rare. Keep planting!'
  if (tag.startsWith('near:')) return state.discovered.has(tag.slice(5)) ? `Grows near ${nameOf(tag.slice(5))}.` : 'Grows near a particular tree of this biome.'
  if (tag.startsWith('age:')) return `Not from seed: let a ${nameOf(tag.slice(4))} grow very old.`
  return 'Common. Just plant seeds!'
}
const LUCKY = { pioneer: 'Lucky! It usually prefers open ground with no neighbours.', shade: 'Lucky! It usually starts life in the shade of a bigger tree.', alone: 'Lucky! It usually needs lots of space around it.', host: 'Very lucky! It usually needs a big host tree right beside it.' }
function rollSpecies(g) {
  const pool = plantable(state.biome).map((e, i) => {
    const [w, why] = ecoWeight(e, g), tag = e.eco ?? 'common'
    return { e, w: w / (1 + (e.rank ?? i) * 0.12), why: why || LUCKY[tag] || (tag.startsWith('near:') ? `Very lucky! It usually grows next to a ${nameOf(tag.slice(5))}.` : 'It sprouted here by chance.') }
  }).filter((p) => p.w > 0)
  let r = Math.random() * pool.reduce((s, p) => s + p.w, 0)
  for (const p of pool) if ((r -= p.w) <= 0) return p
  return pool[0]
}

// ---------------- trees ----------------
function spawn(kind, target) {
  // kind: 'seed' (mystery sprout) or 'sapling' (bred, known species)
  const size = target?.size ?? 0.9
  const spot = pickSpot(size)
  const g = { x: spot.x, y: spot.y, kind, target, fullSize: size, stage: 0, stageIn: kind === 'seed' ? 8 : 6, water: 1, dryFor: 0, mood: null, moodUntil: 0, hover: 0, petCooldown: 0, dropIn: 6, age: 0, falling: true, vy: 0, fallY: -(spot.y + 0.08) }
  g.entry = kind === 'seed' ? SPROUT : SAPLING
  g.t = makeTree(g.entry, { season: season(), phase: phaseFor(spot.x, spot.y) })
  world.append(g.t.el); garden().push(g); layoutTree(g, g.fallY * H)
  return g
}
function becomeTree(g, e, why) {
  const phase = g.t.phase, old = g.t
  g.kind = 'tree'; g.entry = e; g.stage = 0; g.fullSize = e.size; g.stageIn = stageTime(e)
  g.t = makeTree(e, { season: season(), phase }); world.append(g.t.el); old.destroy(); layoutTree(g)
  alphaMask(e)
  mood(g, 'happy', 1.6); play('plant.mature')
  if (!state.discovered.has(e.id)) {
    state.discovered.add(e.id); store.set('discovered', [...state.discovered])
    showCard(e, why, true); renderShop()
  }
}
const stageTime = (e) => 7 + e.size * 7
function mood(g, e, secs) { g.mood = e; g.moodUntil = state.time + secs }
function removeTree(g) { g.t.destroy(); state.gardens[state.biome] = garden().filter((x) => x !== g); if (hovered === g) hovered = null }

// ---------------- tools ----------------
function useTool(g) {
  if (g.falling) return
  if (state.tool === 'axe') return chop(g)
  if (g.t.expr === 'dead') { play('ui.denied'); floatText(g.x * W, g.box.y0, 'Chop it!'); return }
  g.water = 1; g.dryFor = 0; mood(g, 'happy', 1.6); play('tree.water'); play('tree.happy', 0.6)
}
function chop(g) {
  const dead = g.t.expr === 'dead', s = g.kind === 'tree' ? STAGES[g.stage] * g.entry.size : 0
  const wood = g.kind === 'tree' ? Math.max(1, Math.round(s * 14 * (dead ? 0.5 : 1))) : 0
  const cash = g.kind === 'tree' && !dead && g.stage >= 3 ? Math.round((g.entry.price ?? 40) * 0.25 * STAGES[g.stage]) : 0
  play('tool.chop'); setTimeout(() => play('tree.fell', 0.8), 120)
  const cx = g.x * W, cy = (g.box.y0 + g.box.y1) / 2
  if (wood) { state.wood += wood; floatText(cx, cy, `+${wood} wood`, '#e4996d') }
  if (cash) { state.sap += cash; setTimeout(() => floatText(cx, cy - H * 0.05, `+${cash}`), 150) }
  updateHud(); removeTree(g)
}
function setTool(t) {
  state.tool = t; play('tool.switch')
  document.querySelectorAll('#tools button').forEach((b) => b.classList.toggle('on', b.dataset.tool === t))
  $('#game').dataset.tool = t
  hovered?.t.el.classList.toggle('chop', t === 'axe')
}
addEventListener('keydown', (e) => { if (e.key === '1') setTool('water'); if (e.key === '2') setTool('axe') })

// ---------------- pixel-accurate picking (+ click again to cycle through stacked trees) ----------------
function treesAt(px, py) {
  return garden().filter((g) => {
    if (!g.rect) return false
    const u = (px - g.rect.x) / g.rect.w, v = (py - g.rect.y) / g.rect.w
    return u >= 0 && u <= 1 && v >= 0 && v <= 1 && hitAlpha(g.t.entry, u, v)
  }).sort((a, b) => b.y - a.y)                                   // frontmost first
}
let hovered = null, lastClick = { x: -99, y: -99, t: 0, i: 0 }
function setHover(g) {
  if (hovered === g) return
  hovered?.t.el.classList.remove('hover', 'chop')
  hovered = g; if (g) { g.t.el.classList.add('hover'); g.t.el.classList.toggle('chop', state.tool === 'axe') }
  for (const o of garden()) if (o !== g) { o.hovering = false; o.hover = 0 }
  if (g) g.hovering = true
}
$('#game').addEventListener('pointermove', (ev) => {
  if (state.paused || ev.target.closest('#hud, .modal')) return setHover(null)
  setHover(treesAt(ev.clientX, ev.clientY)[0] ?? null)
})
$('#game').addEventListener('pointerdown', (ev) => {
  if (state.paused || ev.button !== 0 || ev.target.closest('#hud, .modal, .drop')) return
  const hits = treesAt(ev.clientX, ev.clientY); if (!hits.length) return
  const again = Math.hypot(ev.clientX - lastClick.x, ev.clientY - lastClick.y) < 10 && performance.now() - lastClick.t < 600
  const i = again ? (lastClick.i + 1) % hits.length : 0
  lastClick = { x: ev.clientX, y: ev.clientY, t: performance.now(), i }
  setHover(hits[i]); useTool(hits[i])
})

// ---------------- drops ----------------
function spawnDrop(g) {
  const d = document.createElement('div'); d.className = 'drop'
  d.innerHTML = '<img src="/art/ui/sap.svg" alt="">'
  const size = H * 0.05
  const o = { el: d, x: g.box.x0 + Math.random() * (g.box.x1 - g.box.x0), y: g.box.y0 + (g.box.y1 - g.box.y0) * 0.35, vy: -H * 0.25, floor: g.y * H + H * (0.01 + Math.random() * 0.03), life: 9, value: Math.round((3 + g.entry.size * 8) * STAGES[g.stage]), size }
  Object.assign(d.style, { width: size + 'px', height: size + 'px', zIndex: 2000 })
  d.onpointerdown = (ev) => { ev.stopPropagation(); collect(o) }
  d.onpointerenter = (ev) => { if (ev.buttons & 1) collect(o) }   // drag-sweep
  fx.append(d); state.drops.push(o); play('drop.spawn', 0.5)
}
let sweepCount = 0, sweepTimer = 0
function collect(o) {
  if (o.dead) return; o.dead = true; o.el.remove()
  state.sap += o.value; updateHud(); play('drop.collectSap', 0.8)
  floatText(o.x, o.y, '+' + o.value)
  sweepCount++; sweepTimer = 0.6
  if (sweepCount === 5) play('drop.sweepCombo')
}
function floatText(x, y, txt, color) {
  const f = document.createElement('div'); f.className = 'float'; f.textContent = txt
  Object.assign(f.style, { left: x + 'px', top: y - 20 + 'px', fontSize: H * 0.032 + 'px', color: color ?? '#fff' }); fx.append(f)
  setTimeout(() => f.remove(), 800)
}

// ---------------- HUD / shop ----------------
function updateHud() {
  $('#sap span').textContent = Math.floor(state.sap).toLocaleString()
  $('#wood span').textContent = Math.floor(state.wood).toLocaleString()
  for (const c of $('#shop').children) c.classList.toggle('poor', state.sap < c._price)
  const all = plantable(state.biome)
  $('#lexbtn span').textContent = `${all.filter((e) => state.discovered.has(e.id)).length}/${all.length}`
}
let shopTrees = []
function card(entry, label, price, onBuy, phase, cls = '') {
  const c = document.createElement('div'); c.className = 'card ' + cls; c._price = price
  const t = makeTree(entry, { season: season(), phase }); shopTrees.push(t)
  c.append(t.el); c.insertAdjacentHTML('beforeend', `<div class="nm">${label}</div><div class="pr"><img src="/art/ui/sap.svg" alt="">${price}</div>`)
  c.onclick = () => {
    if (state.paused) return
    if (state.sap < price) return play('ui.denied')
    state.sap -= price; updateHud(); onBuy()
  }
  c.onpointerenter = () => play('ui.hover', 0.25)
  return c
}
function renderShop() {
  shopTrees.forEach((t) => t.destroy()); shopTrees = []
  const shop = $('#shop'); shop.innerHTML = ''
  shop.append(card(SPROUT, 'Mystery Seed', seedPrice(state.biome), () => { play('seed.buy'); spawn('seed') }, 0, 'seed'))
  plantable(state.biome).filter((e) => state.discovered.has(e.id) && !(e.eco ?? '').startsWith('age:'))
    .sort((a, b) => breedPrice(a) - breedPrice(b))
    .forEach((e, i) => shop.append(card(e, e.name, breedPrice(e), () => { play('ui.buy'); spawn('sapling', e) }, (i + 1) % 2)))
  updateHud()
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
  setHover(null)
  state.biome = b; store.set('biome', b); play('meta.biomeShift', 0.6)
  for (const g of garden()) g.t.el.style.display = ''
  renderBiomes(); renderShop(); relayout(); applySeason(true)
}

// ---------------- discovery card + lexicon ----------------
let cardTree = null
function showCard(e, why, isNew) {
  const m = $('#codex'); cardTree?.destroy()
  cardTree = makeTree(e, { season: 'summer', expr: 'happy', phase: 0 })
  const canBreed = e.biome === state.biome && !(e.eco ?? '').startsWith('age:')
  m.innerHTML = `<div class="card"><div class="codex"><div class="pic"></div><div>
    <span class="tag">${isNew ? 'New species · ' : ''}${BIOMES[e.biome]?.label ?? ''}</span><h2>${e.name}</h2><p class="sci">${e.sci}</p>
    <p><b>Native to:</b> ${e.native}</p><p>${e.blurb}</p>${why ? `<p class="why">🌱 ${why}</p>` : ''}</div></div>
    <div class="row" style="justify-content:flex-end">${canBreed && !isNew ? `<button class="breed">Breed · ${breedPrice(e)} sap</button>` : ''}<button class="ok">${isNew ? 'Lovely!' : 'Close'}</button></div></div>`
  m.querySelector('.pic').append(cardTree.el)
  m.classList.remove('hidden'); play(isNew ? 'discover.new' : 'ui.click')
  m.querySelector('.ok').onclick = () => { m.classList.add('hidden'); play('ui.click') }
  const br = m.querySelector('.breed')
  if (br) br.onclick = () => {
    if (state.sap < breedPrice(e)) return play('ui.denied')
    state.sap -= breedPrice(e); updateHud(); m.classList.add('hidden'); $('#lexicon').classList.add('hidden'); state.paused = false; play('ui.buy'); spawn('sapling', e)
  }
}
let lexTrees = [], lexBiome = null
function openLexicon(b = state.biome) {
  lexBiome = b; state.paused = true; play('lexicon.open')
  lexTrees.forEach((t) => t.destroy()); lexTrees = []
  const m = $('#lexicon')
  const species = catalog.filter((e) => e.biome === b && (e.role === 'entity' || e.role === 'shrub' || e.role === 'wanted'))
  const found = species.filter((e) => state.discovered.has(e.id)).length
  m.innerHTML = `<div class="panel lex"><div class="lexhead"><h2>Lexicon</h2><span>${found} / ${species.filter((e) => e.art).length} discovered</span><button class="x">✕</button></div>
    <div class="lextabs">${BIOME_IDS.map((x) => `<button data-b="${x}" class="${x === b ? 'on' : ''}"><img src="/art/bodies/${BIOMES[x].icon}.png" alt="">${BIOMES[x].label}</button>`).join('')}</div>
    <div class="lexgrid"></div></div>`
  const grid = m.querySelector('.lexgrid')
  species.sort((a, z) => (a.art === z.art ? (a.price ?? 9999) - (z.price ?? 9999) : a.art ? -1 : 1)).forEach((e, i) => {
    const c = document.createElement('div'), known = state.discovered.has(e.id)
    if (!e.art) { c.className = 'lexcard soon'; c.innerHTML = '<div class="ph">?</div><div class="nm">???</div><div class="hint">Not in the garden yet</div>'; grid.append(c); return }
    c.className = 'lexcard' + (known ? '' : ' locked')
    const t = makeTree(e, { season: 'summer', phase: i % 2, silhouette: !known }); lexTrees.push(t)
    c.append(t.el)
    c.insertAdjacentHTML('beforeend', known ? `<div class="nm">${e.name}</div><div class="sci">${e.sci}</div>` : `<div class="nm">???</div><div class="hint">${hintFor(e)}</div>`)
    if (known) c.onclick = () => showCard(e, '', false)
    grid.append(c)
  })
  m.querySelectorAll('.lextabs button').forEach((btn) => btn.onclick = () => openLexicon(btn.dataset.b))
  m.querySelector('.x').onclick = closeLexicon
  m.classList.remove('hidden')
}
function closeLexicon() { $('#lexicon').classList.add('hidden'); lexTrees.forEach((t) => t.destroy()); lexTrees = []; state.paused = false; play('lexicon.close') }
$('#lexbtn').onclick = () => ($('#lexicon').classList.contains('hidden') ? openLexicon() : closeLexicon())

// ---------------- menu ----------------
function openMenu() {
  state.paused = true; play('ui.panelOpen')
  const m = $('#menu')
  m.innerHTML = `<div class="panel"><h2>Paused</h2>
    <label>Music <input type="range" id="mv" min="0" max="1" step="0.05" value="${settings.music}"><span id="mvv"></span></label>
    <label>Sound <input type="range" id="sv" min="0" max="1" step="0.05" value="${settings.sound}"><span id="svv"></span></label>
    <label>Season <select id="ss"><option value="auto">Auto</option>${SEASONS.map((s) => `<option>${s}</option>`).join('')}</select><span></span></label>
    <label>Time <select id="ts"><option value="auto">Auto</option><option value="day">Always day</option><option value="night">Always night</option></select><span></span></label>
    <div class="row"><button id="resume">Resume</button><button id="clear" style="background:#ffa1ac">Clear garden</button><button id="forget" style="background:#fff">Forget discoveries</button></div>
    <div class="row"><a href="/">Asset lab</a><a href="/sfx.html">Sound editor</a></div>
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
  m.querySelector('#clear').onclick = () => { for (const g of [...garden()]) removeTree(g); play('tree.die'); closeMenu() }
  m.querySelector('#forget').onclick = () => { state.discovered = new Set(); store.set('discovered', []); renderShop(); play('ui.click') }
  m.classList.remove('hidden')
}
function closeMenu() { $('#menu').classList.add('hidden'); state.paused = false; play('ui.panelClose') }
$('#menubtn').onclick = () => ($('#menu').classList.contains('hidden') ? openMenu() : closeMenu())
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !$('#title').classList.contains('hidden')) return
  if (!$('#codex').classList.contains('hidden')) return $('#codex').classList.add('hidden')
  if (!$('#lexicon').classList.contains('hidden')) return closeLexicon()
  $('#menubtn').onclick()
})
document.querySelectorAll('#tools button').forEach((b) => b.onclick = () => setTool(b.dataset.tool))

// ---------------- seasons / sky ----------------
let lastSeason = null
function applySeason(force) {
  const s = season(); if (!force && s === lastSeason) return; lastSeason = s
  for (const b of BIOME_IDS) for (const g of state.gardens[b]) g.t.setSeason(s)
  shopTrees.forEach((t) => t.setSeason(s))
  $('#season').textContent = s[0].toUpperCase() + s.slice(1)
}
function drawSky() {
  const p = phaseOfDay(), sky = skyAt(p)
  $('#sky').style.background = `linear-gradient(${sky.top}, ${sky.bottom})`
  $('#night').style.opacity = sky.night * 0.42
  $('#stars').style.opacity = sky.night
  const arc = (t, el, show) => {
    const r = H * 0.09; el.style.width = el.style.height = r + 'px'
    el.style.left = (0.08 + 0.84 * t) * W - r / 2 + 'px'; el.style.top = (0.42 - Math.sin(Math.PI * t) * 0.24) * H + 'px'
    el.style.display = show ? '' : 'none'
  }
  arc(Math.min(1, Math.max(0, p / 0.64)), $('#sun'), p < 0.64); arc(Math.min(1, Math.max(0, (p - 0.62) / 0.34)), $('#moon'), p >= 0.62)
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
  const night = isNight(), drain = (night ? 0.5 : 1) / 75
  for (const g of [...garden()]) {
    if (g.falling) {
      g.vy += 2.4 * dt; g.fallY += g.vy * dt
      if (g.fallY >= 0) { g.falling = false; layoutTree(g); play('plant.seedDrop') } else layoutTree(g, g.fallY * H)
      continue
    }
    if (g.t.expr === 'dead') continue
    // small trees dry out fastest (as in real droughts)
    const sizeNow = g.kind === 'tree' ? STAGES[g.stage] : 0.3
    g.water = Math.max(0, g.water - drain * (1.4 - sizeNow * 0.6) * dt)
    g.dryFor = g.water <= 0 ? g.dryFor + dt : 0
    if (g.dryFor > 20) { g.t.setExpr('dead'); g.t.setSleeping(false); play('tree.die'); continue }
    if (g.hovering && state.tool === 'water' && g.petCooldown <= 0) { g.hover += dt; if (g.hover > 1) { mood(g, 'blush', 2.2); play('tree.blush', 0.6); g.petCooldown = 6; g.hover = 0 } }
    g.petCooldown -= dt; g.age += dt
    // growth: seed → (rolled) species, sapling → (bred) species, then instant stage steps
    if ((g.stageIn -= dt * (g.water > 0.3 ? 1 : 0.35)) <= 0) {
      if (g.kind === 'seed') { const p = rollSpecies(g); becomeTree(g, p.e, p.why); continue }
      if (g.kind === 'sapling') { becomeTree(g, g.target, ''); continue }
      if (g.stage < STAGES.length - 1) { g.stage++; g.stageIn = stageTime(g.entry); layoutTree(g); play('tree.grow', 0.5) }
      else if ((g.entry.eco ?? '') !== '' && catalog.some((e) => e.eco === 'age:' + g.entry.id) && g.age > 150) {
        const old = catalog.find((e) => e.eco === 'age:' + g.entry.id); play('tree.ancient')
        becomeTree(g, old, `Your ${g.entry.name} lived long enough to become ancient.`); g.stage = STAGES.length - 1; layoutTree(g)
      }
    }
    if (g.kind === 'tree' && g.stage >= 3 && !night && (g.dropIn -= dt) <= 0) { spawnDrop(g); g.dropIn = 7 + Math.random() * 5 }
    const wasSad = g.t.expr === 'sad'
    const e = state.time < g.moodUntil ? g.mood : night ? 'sleepy' : g.water < 0.3 ? 'sad' : 'neutral'
    g.t.setExpr(e); g.t.setSleeping(night && e === 'sleepy')
    if (e === 'sad' && !wasSad) play('tree.thirsty', 0.5)
  }
  for (const o of state.drops) {
    if (o.dead) continue
    if (o.y < o.floor) { o.vy += H * 1.6 * dt; o.y = Math.min(o.floor, o.y + o.vy * dt) }
    else if ((o.life -= dt) <= 0) { o.dead = true; o.el.remove(); play('drop.rot', 0.4) }
    o.el.style.left = Math.round(o.x - o.size / 2) + 'px'; o.el.style.top = Math.round(o.y - o.size) + 'px'
    o.el.style.opacity = o.life < 2 ? (Math.floor(o.life * 4) % 2 ? 0.4 : 1) : 1
  }
  state.drops = state.drops.filter((o) => !o.dead)
  if ((sweepTimer -= dt) <= 0) sweepCount = 0
}

// ---------------- boot ----------------
relayout(); renderBiomes(); renderShop(); applySeason(true); drawSky(); setTool('water')
$('#start').onclick = () => { $('#title').classList.add('hidden'); state.paused = false; startMusic(); play('ui.click') }
requestAnimationFrame(frame)

if (import.meta.env.DEV) window.__ig = { state, spawn, byId, switchBiome, updateHud, openLexicon, STAGES, garden }
