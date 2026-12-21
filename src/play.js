import './engine/sprite.css'
import './play.css'
import catalog from './data/catalog.json'
import { makeTree, tickAll, loadFaces, hitAlpha, alphaMask, fitToBox } from './engine/tree.js'
import { beatNow } from './engine/beat.js'
import { BIOMES, BIOME_IDS, PLOT, backdropSVG, skyAt } from './engine/biomes.js'
import { SEASONS } from './engine/seasons.js'
import { play, startMusic, pauseMusic, resumeMusic, setMusicVolume, setSoundVolume, settings, store, MUSIC } from './engine/audio.js'
import hotspots from '../public/art/cursors/hotspots.json'

await loadFaces()
const $ = (s) => document.querySelector(s)
const byId = Object.fromEntries(catalog.map((e) => [e.id, e]))
const SPROUT = byId['sprout_1662728'], ROOTBALL = byId['reforestation_6968217']
const plantable = (b) => catalog.filter((e) => (e.role === 'entity' || e.role === 'shrub') && e.biome === b && e.art)
const seedPrice = (b) => BIOMES[b].seed
const breedPrice = (e) => Math.round((seedPrice(e.biome) * 2 + e.price * 1.5) / 5) * 5
const nameOf = (id) => byId[id]?.name ?? id
const iconUrl = (id) => `/art/${byId[id]?.dir ?? 'trees'}/${id}.png`

export const RARITY = {
  common: { label: 'Common', color: '#9cda82', weight: 1 },
  uncommon: { label: 'Uncommon', color: '#6cc7f0', weight: 0.55 },
  rare: { label: 'Rare', color: '#c49bff', weight: 0.3 },
  legendary: { label: 'Legendary', color: '#ffc94d', weight: 0.12 },
}
const rarityOf = (e) => e.rarity ?? 'common'

// ---------------- state ----------------
const DAY_SECONDS = 180, DAYS_PER_SEASON = 2
const STAGES = [0.3, 0.42, 0.54, 0.66, 0.78, 0.9, 1.0]           // growth steps (instant jumps)
const TOOLS = [
  { id: 'watering-can', key: '1', name: 'Watering can' },
  { id: 'axe', key: '2', name: 'Axe' },
  { id: 'trowel', key: '3', name: 'Trowel' },
  { id: 'chainsaw', key: '4', name: 'Chainsaw', unlock: 40 },
]
const state = {
  sap: 200, wood: 0, biome: store.get('biome', 'forest'), time: 0.1 * DAY_SECONDS, tool: 'watering-can',
  seasonMode: 'auto', timeMode: 'auto', discovered: new Set(store.get('discovered', [])), unlocked: new Set(store.get('unlockedTools', [])),
  gardens: Object.fromEntries(BIOME_IDS.map((b) => [b, []])), drops: [], carry: null,
  pauses: new Set(['title']),
}
const paused = () => state.pauses.size > 0
function pause(why) { state.pauses.add(why); if (why === 'menu') pauseMusic() }
function unpause(why) { state.pauses.delete(why); if (why === 'menu') resumeMusic() }
if (!BIOMES[state.biome]) state.biome = 'forest'
let W = innerWidth, H = innerHeight
const pointer = { x: -999, y: -999 }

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
  s.zIndex = g.carried ? 5000 : Math.round(g.y * 1000)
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

// neighbours bop in opposite phases: a tree takes the opposite phase of its nearest neighbour
function phaseFor(x, y, self) {
  let near = null, dmin = Infinity
  for (const o of garden()) { if (o === self) continue; const d = Math.hypot(o.x - x, (o.y - y) * (H / W)); if (d < dmin) { dmin = d; near = o } }
  return near ? 1 - near.t.phase : 0
}

// ---------------- discovery: rarity × real ecology ----------------
const R_NEAR = 0.13
function neighbours(g, r = R_NEAR) { return garden().filter((o) => o !== g && o.kind === 'tree' && Math.hypot(o.x - g.x, (o.y - g.y) * (H / W) * 2.2) < r) }
function ecoFactor(e, g) {
  const nb = neighbours(g), big = nb.some((o) => o.stage >= 4 && o.entry.size >= 0.9)
  const tag = e.eco ?? 'common'
  if (tag.startsWith('age:')) return [0, '']
  if (tag === 'common') return [1, 'A common tree around here.']
  if (tag === 'rare') return [1, 'A rare find.']
  if (tag === 'pioneer') return nb.length === 0 ? [2.5, 'A pioneer species. It loves open, sunny ground with no neighbours.'] : [0.4, '']
  if (tag === 'shade') return big ? [2.5, 'Shade tolerant. It sprouted under the canopy of a bigger tree.'] : [0.4, '']
  if (tag === 'alone') return neighbours(g, R_NEAR * 1.6).length === 0 ? [1.6, 'It needs space. Walnut roots release juglone, a chemical that holds back close neighbours.'] : [0.15, '']
  if (tag === 'host') return neighbours(g, R_NEAR * 0.8).some((o) => o.entry.size >= 0.9 && o.stage >= 3) ? [4, 'It needs a host, and it climbed up the big tree right next to it.'] : [0.03, '']
  if (tag.startsWith('near:')) { const id = tag.slice(5); return nb.some((o) => o.entry.id === id) ? [6, `It sprouted next to your ${nameOf(id)}. They belong together.`] : [0.05, ''] }
  return [1, '']
}
const LUCKY = { pioneer: 'Lucky. It usually prefers open ground with no neighbours.', shade: 'Lucky. It usually starts life in the shade of a bigger tree.', alone: 'Lucky. It usually needs lots of space around it.', host: 'Very lucky. It usually needs a big host tree right beside it.' }
function hintFor(e) {
  const tag = e.eco ?? 'common'
  if (tag === 'pioneer') return 'Loves open ground, away from other trees...'
  if (tag === 'shade') return 'Likes the shade of a big tree...'
  if (tag === 'alone') return 'Needs lots of space...'
  if (tag === 'host') return 'Needs a big tree right beside it...'
  if (tag === 'rare') return 'Rare. Keep planting...'
  if (tag.startsWith('near:')) return 'Grows near a specific tree...'
  if (tag.startsWith('age:')) return 'Let a specific tree grow very old...'
  return 'Common. Just plant seeds...'
}
function rollSpecies(g) {
  const pool = plantable(state.biome).map((e) => {
    const [f, why] = ecoFactor(e, g), tag = e.eco ?? 'common'
    return { e, w: RARITY[rarityOf(e)].weight * f, why: why || LUCKY[tag] || (tag.startsWith('near:') ? `Very lucky. It usually grows next to a ${nameOf(tag.slice(5))}.` : 'It sprouted here by chance.') }
  }).filter((p) => p.w > 0)
  let r = Math.random() * pool.reduce((s, p) => s + p.w, 0)
  for (const p of pool) if ((r -= p.w) <= 0) return p
  return pool[0]
}

// ---------------- plants ----------------
const stageTime = (e) => 16 + e.size * 16
function newPlant(kind, target, x, y) {
  // kind 'seed': a Mystery Sprout until it reveals its species; kind 'tree': a bred tree, already known
  const g = { x, y, kind, target, stage: 0, stageIn: kind === 'seed' ? 20 : stageTime(target), water: 0.6, watered: false, dryFor: 0, mood: null, moodUntil: 0, hover: 0, petCooldown: 0, dropIn: 8, age: 0, chops: 0 }
  g.entry = kind === 'seed' ? SPROUT : target
  g.t = makeTree(g.entry, { season: season(), phase: phaseFor(x, y) })
  world.append(g.t.el); garden().push(g); layoutTree(g); alphaMask(g.entry)
  return g
}
function swapSprite(g, e) {
  const phase = g.t.phase, old = g.t
  g.entry = e; g.t = makeTree(e, { season: season(), phase }); world.append(g.t.el); old.destroy(); layoutTree(g); alphaMask(e)
}
function reveal(g, e, why) {
  g.kind = 'tree'; g.stage = 0; g.stageIn = stageTime(e); swapSprite(g, e)
  mood(g, 'happy', 1.6); play('plant.mature')
  discover(e, why)
}
function discover(e, why) {
  if (state.discovered.has(e.id)) return
  state.discovered.add(e.id); store.set('discovered', [...state.discovered])
  queueCard(e, why, true); renderShop()
}
function mood(g, e, secs) { g.mood = e; g.moodUntil = state.time + secs }
function dropTree(g) { state.gardens[state.biome] = garden().filter((x) => x !== g); if (hovered === g) setHover(null) }

// ---------------- carrying: buy-and-drag to plant, trowel moves ----------------
function plotY(py) { return Math.min(PLOT.bottom, Math.max(PLOT.top, py / H)) }
function canDrop(py) { return py / H > PLOT.top - 0.06 && !document.elementFromPoint(pointer.x, pointer.y)?.closest('#hud, #tools, .modal') }
function startCarry(c) {
  cancelCarry()
  state.carry = c
  if (c.type === 'buy') {
    const e = c.kind === 'seed' ? ROOTBALL : c.target
    c.g = { x: pointer.x / W, y: plotY(pointer.y), kind: c.kind === 'seed' ? 'seed' : 'tree', stage: 0, entry: e, carried: true }
    c.g.t = makeTree(e, { season: season(), ui: true }); c.g.t.el.classList.add('carried'); world.append(c.g.t.el)
  } else {
    c.from = { x: c.g.x, y: c.g.y }; c.g.carried = true; c.g.t.el.classList.add('carried'); play('tool.trowel')
  }
  $('#game').classList.add('carrying'); followCarry()
}
function followCarry() {
  const c = state.carry; if (!c) return
  c.g.x = Math.min(0.97, Math.max(0.03, pointer.x / W)); c.g.y = plotY(pointer.y)
  layoutTree(c.g)
  c.g.t.el.classList.toggle('invalid', !canDrop(pointer.y))
}
function placeCarry() {
  const c = state.carry; if (!c || !canDrop(pointer.y)) return false
  state.carry = null; $('#game').classList.remove('carrying')
  if (c.type === 'buy') {
    c.g.t.destroy()
    newPlant(c.kind, c.target, c.g.x, c.g.y)
    play('plant.seedDrop')
  } else {
    c.g.carried = false; c.g.t.el.classList.remove('carried', 'invalid'); c.g.t.phase = phaseFor(c.g.x, c.g.y, c.g); layoutTree(c.g); play('plant.seedDrop')
  }
  return true
}
function cancelCarry() {
  const c = state.carry; if (!c) return
  state.carry = null; $('#game').classList.remove('carrying')
  if (c.type === 'buy') { c.g.t.destroy(); state.sap += c.price; updateHud() }
  else { c.g.x = c.from.x; c.g.y = c.from.y; c.g.carried = false; c.g.t.el.classList.remove('carried', 'invalid'); layoutTree(c.g) }
  play('carry.cancel')
}

// ---------------- tools ----------------
function useTool(g) {
  const tool = state.tool
  if (tool === 'axe' || tool === 'chainsaw') return chopAt(g, tool)
  if (tool === 'trowel') {
    if (g.t.expr === 'dead' || (g.kind === 'tree' && g.stage >= STAGES.length - 1)) { play('ui.denied'); return floatText(pointer.x, pointer.y, 'Too big to move', '#fff') }
    return startCarry({ type: 'move', g })
  }
  if (g.t.expr === 'dead') { play('ui.denied'); return floatText(pointer.x, pointer.y, 'Fell it with the axe', '#fff') }
  g.water = 1; g.dryFor = 0; g.watered = true; mood(g, 'happy', 1.6); play('tree.water'); play('tree.happy', 0.6)
}
function chopAt(g, tool) {
  if (tool === 'axe' && ++g.chops < 3) {
    // nudge: a hard two-step shake, no tween
    const el = g.t.el, dir = pointer.x < g.x * W ? 1 : -1
    el.style.translate = `${dir * 5}px 0`; setTimeout(() => { el.style.translate = `${-dir * 2}px 0` }, 70); setTimeout(() => { el.style.translate = '' }, 140)
    play('tool.chop'); return
  }
  play(tool === 'chainsaw' ? 'tool.chainsaw' : 'tool.chop')
  fell(g, pointer.x < g.x * W ? 1 : -1)
}
function fell(g, dir) {
  dropTree(g)
  const dead = g.t.expr === 'dead', grown = g.kind === 'tree' ? STAGES[g.stage] * g.entry.size : 0
  const logs = g.kind === 'tree' ? Math.max(1, Math.min(6, Math.round(grown * 5 * (dead ? 0.5 : 1)))) : 0
  const cash = g.kind === 'tree' && !dead && g.stage >= 3 ? Math.round((g.entry.price ?? 40) * 0.25 * STAGES[g.stage]) : 0
  // fall over sideways around the trunk base, then fade out
  const e = g.t.entry, N = e.idle.frame, el = g.t.el
  el.style.transformOrigin = `${((e.baseX + e.idle.pad) / N) * 100}% ${((e.bbox[3] + e.idle.pad) / N) * 100}%`
  el.classList.add('felling'); g.t.frozen = true
  requestAnimationFrame(() => { el.style.transform = `rotate(${dir * 84}deg)` })
  setTimeout(() => play('tree.fell', 0.8), 450)
  setTimeout(() => { el.style.opacity = '0' }, 650)
  setTimeout(() => g.t.destroy(), 1100)
  // what it leaves behind lands where the crown hits the ground
  const len = (g.box.y1 - g.box.y0)
  setTimeout(() => {
    for (let i = 0; i < logs; i++) spawnDrop('wood', g.x * W + dir * len * (0.25 + 0.6 * (i + 0.5) / logs), g.y * H - H * 0.02, g.y * H + H * (Math.random() * 0.02), 1)
    if (cash) spawnDrop('sap', g.x * W + dir * len * 0.5, g.y * H - H * 0.04, g.y * H + H * 0.015, cash)
  }, 520)
}
function setTool(id) {
  const t = TOOLS.find((x) => x.id === id); if (!t) return
  if (t.unlock && !state.unlocked.has(id)) {
    if (state.wood < t.unlock) { play('ui.denied'); return floatText(W * 0.06, H * 0.5, `Needs ${t.unlock} wood`, '#fff') }
    state.wood -= t.unlock; state.unlocked.add(id); store.set('unlockedTools', [...state.unlocked]); play('tool.unlock'); renderTools(); updateHud()
  }
  if (state.carry?.type === 'move') cancelCarry()
  state.tool = id; play('tool.switch')
  document.querySelectorAll('#tools button').forEach((b) => b.classList.toggle('on', b.dataset.tool === id))
  const [hx, hy] = hotspots[id]
  $('#game').style.cursor = `url(/art/cursors/${id}.png) ${hx} ${hy}, auto`
  if (hovered) setHover(hovered, true)
}
function renderTools() {
  const box = $('#tools'); box.innerHTML = ''
  for (const t of TOOLS) {
    const locked = t.unlock && !state.unlocked.has(t.id)
    const b = document.createElement('button'); b.dataset.tool = t.id; b.title = `${t.name} (${t.key})`
    b.className = (state.tool === t.id ? 'on ' : '') + (locked ? 'locked' : '')
    b.innerHTML = `<img src="/art/tools/${t.id}.png" alt="${t.name}"><span class="key">${t.key}</span>${locked ? `<span class="lock"><img src="/art/icons/wood.png" alt="">${t.unlock}</span>` : ''}`
    b.onclick = () => setTool(t.id)
    box.append(b)
  }
}
addEventListener('keydown', (e) => { const t = TOOLS.find((x) => x.key === e.key); if (t && !paused()) setTool(t.id) })

// ---------------- pixel-accurate picking (+ click again to cycle through stacked trees) ----------------
const targetable = (g) => state.tool !== 'trowel' || (g.t.expr !== 'dead' && !(g.kind === 'tree' && g.stage >= STAGES.length - 1))
function treesAt(px, py) {
  return garden().filter((g) => {
    if (!g.rect || g.carried) return false
    const u = (px - g.rect.x) / g.rect.w, v = (py - g.rect.y) / g.rect.w
    return u >= 0 && u <= 1 && v >= 0 && v <= 1 && hitAlpha(g.t.entry, u, v)
  }).sort((a, b) => b.y - a.y)
}
let hovered = null, lastClick = { x: -99, y: -99, t: 0, i: 0 }
function setHover(g, force) {
  if (g && !targetable(g)) g = null
  if (hovered === g && !force) return
  hovered?.t.el.classList.remove('hover', 'chop')
  hovered = g
  if (g) { g.t.el.classList.add('hover'); g.t.el.classList.toggle('chop', state.tool === 'axe' || state.tool === 'chainsaw') }
  for (const o of garden()) if (o !== g) { o.hovering = false; o.hover = 0 }
  if (g) g.hovering = true
}
addEventListener('contextmenu', (e) => e.preventDefault())
$('#game').addEventListener('pointermove', (ev) => {
  pointer.x = ev.clientX; pointer.y = ev.clientY
  if (state.carry) return followCarry()
  if (paused() || ev.target.closest('#hud, #tools, .modal')) return setHover(null)
  setHover(treesAt(ev.clientX, ev.clientY)[0] ?? null)
})
$('#game').addEventListener('pointerdown', (ev) => {
  pointer.x = ev.clientX; pointer.y = ev.clientY
  if (ev.button === 2) { if (state.carry) cancelCarry(); return }
  if (ev.button !== 0) return
  if (state.carry) { if (!ev.target.closest('#hud, #tools, .modal')) placeCarry(); return }
  if (paused() || ev.target.closest('#hud, #tools, .modal')) return
  const hits = treesAt(ev.clientX, ev.clientY).filter(targetable); if (!hits.length) return
  const again = Math.hypot(ev.clientX - lastClick.x, ev.clientY - lastClick.y) < 10 && performance.now() - lastClick.t < 600
  const i = again ? (lastClick.i + 1) % hits.length : 0
  lastClick = { x: ev.clientX, y: ev.clientY, t: performance.now(), i }
  setHover(hits[i]); useTool(hits[i])
})
// drag from the shop and let go over the garden also plants
addEventListener('pointerup', (ev) => {
  const c = state.carry; if (!c || c.type !== 'buy' || !c.dragging) return
  c.dragging = false
  if (Math.hypot(ev.clientX - c.sx, ev.clientY - c.sy) > 24) placeCarry()
})

// ---------------- drops on the ground: collected by moving the cursor over them ----------------
const DROP = { sap: { img: '/art/ui/sap.png', to: '#sap', sound: 'drop.collectSap' }, wood: { img: '/art/icons/wood.png', to: '#wood', sound: 'drop.collectWood' } }
function spawnDrop(type, x, y, floor, value) {
  const d = document.createElement('img'); d.className = 'drop ' + type; d.src = DROP[type].img; d.alt = ''
  const size = H * (type === 'wood' ? 0.06 : 0.05)
  const o = { type, el: d, x, y, vy: -H * 0.25, vx: (Math.random() - 0.5) * H * 0.08, floor, life: type === 'sap' ? 14 : Infinity, value, size }
  Object.assign(d.style, { width: size + 'px', height: size + 'px', zIndex: 2000 })
  d.onpointerenter = () => collect(o)
  fx.append(d); state.drops.push(o)
  if (type === 'sap') play('drop.spawn', 0.5)
}
function collect(o) {
  if (o.dead || paused()) return; o.dead = true
  const target = $(DROP[o.type].to + ' img').getBoundingClientRect()
  const f = o.el; f.classList.add('flying'); f.onpointerenter = null
  requestAnimationFrame(() => Object.assign(f.style, { left: target.left + 'px', top: target.top + 'px', width: target.width + 'px', height: target.height + 'px' }))
  play(DROP[o.type].sound, 0.8)
  setTimeout(() => {
    f.remove()
    if (o.type === 'sap') state.sap += o.value; else state.wood += o.value
    updateHud(); const pill = $(DROP[o.type].to); pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump')
  }, 480)
}
function floatText(x, y, txt, color) {
  const f = document.createElement('div'); f.className = 'float'; f.textContent = txt
  Object.assign(f.style, { left: x + 'px', top: y - 20 + 'px', fontSize: H * 0.03 + 'px', color: color ?? '#fff' }); fx.append(f)
  setTimeout(() => f.remove(), 900)
}

// ---------------- HUD / shop ----------------
function updateHud() {
  $('#sap span').textContent = Math.floor(state.sap).toLocaleString()
  $('#wood span').textContent = Math.floor(state.wood).toLocaleString()
  for (const c of $('#shop').children) c.classList.toggle('poor', state.sap < c._price)
  const all = plantable(state.biome)
  $('#lexbtn span').textContent = `${all.filter((e) => state.discovered.has(e.id)).length}/${all.length}`
  document.querySelectorAll('#tools button.locked').forEach((b) => b.classList.toggle('affordable', state.wood >= TOOLS.find((t) => t.id === b.dataset.tool).unlock))
}
let shopTrees = []
function card(entry, label, price, carry, phase, rarity) {
  const c = document.createElement('div'); c.className = 'card'; c._price = price
  if (rarity) c.style.setProperty('--rar', RARITY[rarity].color)
  const pic = document.createElement('div'); pic.className = 'pic'
  const t = makeTree(entry, { season: season(), phase }); shopTrees.push(t); fitToBox(t); pic.append(t.el)
  c.append(pic); c.insertAdjacentHTML('beforeend', `<div class="nm">${label}</div><div class="pr"><img src="/art/ui/sap.png" alt="">${price}</div>`)
  c.onpointerdown = (ev) => {
    if (paused() || ev.button !== 0) return
    if (state.sap < price) return play('ui.denied')
    state.sap -= price; updateHud(); play(carry.kind === 'seed' ? 'seed.buy' : 'ui.buy')
    pointer.x = ev.clientX; pointer.y = ev.clientY
    startCarry({ type: 'buy', price, dragging: true, sx: ev.clientX, sy: ev.clientY, ...carry })
  }
  c.onpointerenter = () => play('ui.hover', 0.25)
  return c
}
function renderShop() {
  shopTrees.forEach((t) => t.destroy()); shopTrees = []
  const shop = $('#shop'); shop.innerHTML = ''
  shop.append(card(ROOTBALL, 'Mystery Seed', seedPrice(state.biome), { kind: 'seed' }, 0))
  plantable(state.biome).filter((e) => state.discovered.has(e.id) && !(e.eco ?? '').startsWith('age:'))
    .sort((a, b) => breedPrice(a) - breedPrice(b))
    .forEach((e, i) => shop.append(card(e, e.name, breedPrice(e), { kind: 'tree', target: e }, (i + 1) % 2, rarityOf(e))))
  updateHud()
}
function renderBiomes() {
  const box = $('#biomes'); box.innerHTML = ''
  for (const b of BIOME_IDS) {
    const btn = document.createElement('button'); btn.title = BIOMES[b].label
    btn.innerHTML = `<img src="/art/icons/${BIOMES[b].icon}.png" alt="${BIOMES[b].label}">`
    btn.classList.toggle('on', b === state.biome)
    btn.onclick = () => switchBiome(b)
    box.append(btn)
  }
}
function switchBiome(b) {
  if (b === state.biome) return
  cancelCarry()
  for (const g of garden()) g.t.el.style.display = 'none'
  for (const d of state.drops) d.el.remove(); state.drops = []
  setHover(null)
  state.biome = b; store.set('biome', b); play('meta.biomeShift', 0.6)
  for (const g of garden()) g.t.el.style.display = ''
  renderBiomes(); renderShop(); relayout(); applySeason(true)
}

// ---------------- discovery cards (queued, the game pauses while one is open) ----------------
const cardQueue = []
let cardTree = null
function queueCard(e, why, isNew) { cardQueue.push([e, why, isNew]); if ($('#codex').classList.contains('hidden')) nextCard() }
function nextCard() {
  const next = cardQueue.shift()
  if (!next) { $('#codex').classList.add('hidden'); unpause('card'); return }
  const [e, why, isNew] = next
  pause('card')
  const m = $('#codex'); cardTree?.destroy()
  cardTree = makeTree(e, { season: 'summer', expr: 'happy', phase: 0, ui: true }); fitToBox(cardTree)
  const canBreed = e.biome === state.biome && !(e.eco ?? '').startsWith('age:')
  const r = RARITY[rarityOf(e)]
  m.innerHTML = `<div class="card" style="--rar:${r.color}"><div class="codex"><div class="pic"></div><div>
    <div class="tags">${isNew ? '<span class="tag new">New species</span>' : ''}<span class="tag rar">${r.label}</span><span class="tag">${BIOMES[e.biome]?.label ?? ''}</span></div>
    <h2>${e.name}</h2><p class="sci">${e.sci}</p><p class="native">Native to ${e.native}</p><p>${e.blurb}</p>${why ? `<p class="why">${why}</p>` : ''}</div></div>
    <div class="row end">${canBreed && !isNew ? `<button class="breed">Breed for ${breedPrice(e)} sap</button>` : ''}<button class="ok">${isNew ? 'Lovely' : 'Close'}</button></div>
    ${cardQueue.length ? `<div class="more">${cardQueue.length} more waiting</div>` : ''}</div>`
  m.querySelector('.pic').append(cardTree.el)
  m.classList.remove('hidden'); play(isNew ? 'discover.new' : 'ui.click')
  m.querySelector('.ok').onclick = () => { play('ui.click'); nextCard() }
  const br = m.querySelector('.breed')
  if (br) br.onclick = () => {
    if (state.sap < breedPrice(e)) return play('ui.denied')
    state.sap -= breedPrice(e); updateHud(); play('ui.buy')
    cardQueue.length = 0; nextCard(); closeLexicon()
    startCarry({ type: 'buy', kind: 'tree', target: e, price: breedPrice(e) })
  }
}

// ---------------- lexicon (grouped by rarity) ----------------
let lexTrees = []
function openLexicon(b = state.biome) {
  pause('lexicon'); play('lexicon.open')
  lexTrees.forEach((t) => t.destroy()); lexTrees = []
  const m = $('#lexicon')
  const species = catalog.filter((e) => e.biome === b && (e.role === 'entity' || e.role === 'shrub' || e.role === 'wanted'))
  const withArt = species.filter((e) => e.art), found = withArt.filter((e) => state.discovered.has(e.id)).length
  m.innerHTML = `<div class="panel lex"><div class="lexhead"><h2>Lexicon</h2><span>${found} of ${withArt.length} discovered</span><button class="x">Close</button></div>
    <div class="lextabs">${BIOME_IDS.map((x) => `<button data-b="${x}" class="${x === b ? 'on' : ''}"><img src="/art/icons/${BIOMES[x].icon}.png" alt="">${BIOMES[x].label}</button>`).join('')}</div>
    <div class="lexbody"></div></div>`
  const body = m.querySelector('.lexbody')
  let n = 0
  for (const [rk, r] of Object.entries(RARITY)) {
    const list = withArt.filter((e) => rarityOf(e) === rk).sort((a, z) => (a.price ?? 0) - (z.price ?? 0))
    if (!list.length) continue
    body.insertAdjacentHTML('beforeend', `<h3 class="rarhead" style="--rar:${r.color}">${r.label}<span>${list.filter((e) => state.discovered.has(e.id)).length} of ${list.length}</span></h3>`)
    const grid = document.createElement('div'); grid.className = 'lexgrid'
    for (const e of list) {
      const known = state.discovered.has(e.id), c = document.createElement('div')
      c.className = 'lexcard' + (known ? '' : ' locked'); c.style.setProperty('--rar', r.color)
      const pic = document.createElement('div'); pic.className = 'pic'
      const t = makeTree(e, { season: 'summer', phase: n++ % 2, silhouette: !known, ui: true }); lexTrees.push(t); fitToBox(t); pic.append(t.el)
      c.append(pic)
      c.insertAdjacentHTML('beforeend', known ? `<div class="nm">${e.name}</div><div class="sci">${e.sci}</div>` : `<div class="nm">???</div><div class="hint">${hintFor(e)}</div>`)
      if (known) c.onclick = () => queueCard(e, '', false)
      grid.append(c)
    }
    body.append(grid)
  }
  const soon = species.filter((e) => !e.art)
  if (soon.length) {
    body.insertAdjacentHTML('beforeend', `<h3 class="rarhead soon">Not in the garden yet<span>${soon.length}</span></h3>`)
    const grid = document.createElement('div'); grid.className = 'lexgrid'
    for (let i = 0; i < soon.length; i++) grid.insertAdjacentHTML('beforeend', '<div class="lexcard soon"><div class="pic ph">?</div><div class="nm">???</div></div>')
    body.append(grid)
  }
  m.querySelectorAll('.lextabs button').forEach((btn) => btn.onclick = () => openLexicon(btn.dataset.b))
  m.querySelector('.x').onclick = closeLexicon
  m.classList.remove('hidden')
}
function closeLexicon() {
  if ($('#lexicon').classList.contains('hidden')) return
  $('#lexicon').classList.add('hidden'); lexTrees.forEach((t) => t.destroy()); lexTrees = []; unpause('lexicon'); play('lexicon.close')
}
$('#lexbtn').onclick = () => ($('#lexicon').classList.contains('hidden') ? openLexicon() : closeLexicon())

// ---------------- options ----------------
function openMenu() {
  cancelCarry(); pause('menu'); play('ui.panelOpen')
  const m = $('#menu')
  m.innerHTML = `<div class="panel"><h2>Options</h2>
    <label>Music <input type="range" id="mv" min="0" max="1" step="0.05" value="${settings.music}"><span id="mvv"></span></label>
    <label>Sound <input type="range" id="sv" min="0" max="1" step="0.05" value="${settings.sound}"><span id="svv"></span></label>
    <label>Season <select id="ss"><option value="auto">Auto</option>${SEASONS.map((s) => `<option value="${s}">${s[0].toUpperCase() + s.slice(1)}</option>`).join('')}</select><span></span></label>
    <label>Time <select id="ts"><option value="auto">Auto</option><option value="day">Always day</option><option value="night">Always night</option></select><span></span></label>
    <div class="row"><button id="resume">Resume</button><button id="clear" class="pink">Clear garden</button><button id="forget" class="plain">Forget discoveries</button></div>
    <div class="row"><a href="/">Asset lab</a><a href="/sfx.html">Sound editor</a></div>
    <div class="credits">Music "Blippy Trance" by Kevin MacLeod (incompetech.com), licensed under Creative Commons By Attribution 4.0 (creativecommons.org/licenses/by/4.0). Tree art from the "100 Happy Trees" icon pack by innerchildstudio. Sounds from the 2000 Game SFX Collection.</div></div>`
  const pct = (v) => Math.round(v * 100) + '%'
  const mv = m.querySelector('#mv'), sv = m.querySelector('#sv')
  m.querySelector('#mvv').textContent = pct(settings.music); m.querySelector('#svv').textContent = pct(settings.sound)
  mv.oninput = () => { setMusicVolume(+mv.value, true); m.querySelector('#mvv').textContent = pct(+mv.value) }
  sv.oninput = () => { setSoundVolume(+sv.value); m.querySelector('#svv').textContent = pct(+sv.value) }
  sv.onchange = () => play('ui.click')
  const ss = m.querySelector('#ss'), ts = m.querySelector('#ts'); ss.value = state.seasonMode; ts.value = state.timeMode
  ss.onchange = () => { state.seasonMode = ss.value; applySeason(true) }
  ts.onchange = () => { state.timeMode = ts.value }
  m.querySelector('#resume').onclick = closeMenu
  m.querySelector('#clear').onclick = () => { for (const g of [...garden()]) { dropTree(g); g.t.destroy() } play('tree.die'); closeMenu() }
  m.querySelector('#forget').onclick = () => { state.discovered = new Set(); store.set('discovered', []); renderShop(); play('ui.click') }
  m.classList.remove('hidden')
}
function closeMenu() { $('#menu').classList.add('hidden'); unpause('menu'); play('ui.panelClose') }
$('#menubtn').onclick = () => ($('#menu').classList.contains('hidden') ? openMenu() : closeMenu())
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || state.pauses.has('title')) return
  if (state.carry) return cancelCarry()
  if (!$('#codex').classList.contains('hidden')) return nextCard()
  if (!$('#lexicon').classList.contains('hidden')) return closeLexicon()
  $('#menubtn').onclick()
})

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
  tickAll(beatNow(), paused())
  if (!paused()) step(dt)
  requestAnimationFrame(frame)
}
function step(dt) {
  state.time += dt
  drawSky(); applySeason(false)
  const night = isNight(), drain = (night ? 0.5 : 1) / 75
  for (const g of [...garden()]) {
    if (g.carried || g.t.expr === 'dead') { if (!g.carried) g.t.setThirsty(false); continue }
    const sizeNow = g.kind === 'tree' ? STAGES[g.stage] : 0.3
    g.water = Math.max(0, g.water - drain * (1.4 - sizeNow * 0.6) * dt)   // small trees dry out fastest
    g.dryFor = g.water <= 0 ? g.dryFor + dt : 0
    if (g.dryFor > 25) { g.t.setExpr('dead'); g.t.setSleeping(false); g.t.setThirsty(false); play('tree.die'); continue }
    if (g.hovering && state.tool === 'watering-can' && g.petCooldown <= 0) { g.hover += dt; if (g.hover > 1) { mood(g, 'blush', 2.2); play('tree.blush', 0.6); g.petCooldown = 6; g.hover = 0 } }
    g.petCooldown -= dt; g.age += dt
    // nothing grows until it has been watered at least once
    if (g.watered && (g.stageIn -= dt * (g.water > 0.3 ? 1 : 0.35)) <= 0) {
      if (g.kind === 'seed') { const p = rollSpecies(g); reveal(g, p.e, p.why); continue }
      if (g.stage < STAGES.length - 1) { g.stage++; g.stageIn = stageTime(g.entry); layoutTree(g); play('tree.grow', 0.5) }
      else {
        const ancient = catalog.find((e) => e.eco === 'age:' + g.entry.id)
        if (ancient && g.age > 240) { play('tree.ancient'); swapSprite(g, ancient); mood(g, 'happy', 2); discover(ancient, `Your ${g.target?.name ?? 'oak'} lived long enough to become ancient.`) }
        g.stageIn = 9999
      }
    }
    if (g.kind === 'tree' && g.stage >= 3 && (g.dropIn -= dt) <= 0) {
      spawnDrop('sap', g.box.x0 + Math.random() * (g.box.x1 - g.box.x0), g.box.y0 + (g.box.y1 - g.box.y0) * 0.35, g.y * H + H * (0.01 + Math.random() * 0.03), Math.round((3 + g.entry.size * 8) * STAGES[g.stage]))
      g.dropIn = 8 + Math.random() * 6
    }
    const wasSad = g.t.expr === 'sad', thirsty = !g.watered || g.water < 0.3
    const e = state.time < g.moodUntil ? g.mood : night ? 'sleepy' : g.water < 0.3 ? 'sad' : 'neutral'
    g.t.setExpr(e); g.t.setSleeping(night && e === 'sleepy'); g.t.setThirsty(thirsty)
    if (e === 'sad' && !wasSad) play('tree.thirsty', 0.5)
  }
  for (const o of state.drops) {
    if (o.dead) continue
    if (o.y < o.floor) { o.vy += H * 1.6 * dt; o.y = Math.min(o.floor, o.y + o.vy * dt); o.x += o.vx * dt }
    else if ((o.life -= dt) <= 0) { o.dead = true; o.el.remove(); play('drop.rot', 0.4); continue }
    o.el.style.left = Math.round(o.x - o.size / 2) + 'px'; o.el.style.top = Math.round(o.y - o.size) + 'px'
    o.el.style.opacity = o.life < 2 ? (Math.floor(o.life * 4) % 2 ? 0.4 : 1) : 1
    if (Math.hypot(pointer.x - o.x, pointer.y - (o.y - o.size / 2)) < o.size * 0.75) collect(o)   // cursor resting on it
  }
  state.drops = state.drops.filter((o) => !o.dead)
}

// ---------------- boot ----------------
relayout(); renderBiomes(); renderTools(); renderShop(); applySeason(true); drawSky(); setTool('watering-can')
$('#start').onclick = () => { $('#title').classList.add('hidden'); unpause('title'); startMusic(); play('ui.click') }
requestAnimationFrame(frame)

if (import.meta.env.DEV) window.__ig = { state, newPlant, byId, switchBiome, updateHud, openLexicon, STAGES, garden, spawnDrop, setTool }
