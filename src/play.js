import './engine/sprite.css'
import './play.css'
import catalog from './data/catalog.json'
import { makeTree, tickAll, loadFaces, hitAlpha, alphaMask, fitToBox, placeSprite } from './engine/tree.js'
import { beatNow } from './engine/beat.js'
import { BIOMES, BIOME_IDS, PLOT, CLIMATE, WEATHER, WEATHER_TEMP, backdropSVG, skyAt } from './engine/biomes.js'
import { SEASONS } from './engine/seasons.js'
import { play, startMusic, pauseMusic, resumeMusic, setMusicVolume, setSoundVolume, settings, store, MUSIC } from './engine/audio.js'
import hotspots from '../public/art/cursors/hotspots.json'

await loadFaces()
const $ = (s) => document.querySelector(s)
const byId = Object.fromEntries(catalog.map((e) => [e.id, e]))
const SPROUT = byId['sprout_1662728'], ROOTBALL = byId['reforestation_6968217']
const plantable = (b) => catalog.filter((e) => (e.role === 'entity' || e.role === 'shrub') && e.biome === b && e.art)
const WEEDS = catalog.filter((e) => e.role === 'weed')
const seedPrice = (b) => BIOMES[b].seed
const breedPrice = (e) => Math.round((seedPrice(e.biome) * 2 + e.price * 1.5) / 5) * 5
const nameOf = (id) => byId[id]?.name ?? id
const iconUrl = (id) => `/art/${byId[id]?.dir ?? 'trees'}/${id}.png`
const deg = (v) => `${v < 0 ? '\u2212' : ''}${Math.abs(Math.round(v))}\u00b0`

export const RARITY = {
  common: { label: 'Common', color: '#9cda82', weight: 1 },
  uncommon: { label: 'Uncommon', color: '#6cc7f0', weight: 0.55 },
  rare: { label: 'Rare', color: '#c49bff', weight: 0.3 },
  legendary: { label: 'Legendary', color: '#ffc94d', weight: 0.12 },
}
const rarityOf = (e) => e.rarity ?? 'common'

// ---------------- tuning ----------------
const DAY_SECONDS = 180, DAYS_PER_SEASON = 2
const SPROUT_STAGES = [0.75, 1.0]                     // the sprout keeps its sprite for its first growth step
const SPROUT_TIME = [22, 20]                           // seconds (after the first watering) per sprout stage
const TREE_STAGES = [0.45, 0.56, 0.67, 0.78, 0.89, 1.0]
const treeStageTime = (e) => 22 + e.size * 16
const SAP_VALUE = 10, START_SAP = 100, FIRST_DROP = 12
const MULCH_COST = 3, MULCH_SECONDS = DAY_SECONDS * 2
const TOOLS = [
  { id: 'watering-can', key: '1', name: 'Watering can', img: '/art/tools/watering-can.png' },
  { id: 'axe', key: '2', name: 'Axe', img: '/art/tools/axe.png' },
  { id: 'trowel', key: '3', name: 'Trowel', img: '/art/tools/trowel.png' },
  { id: 'chainsaw', key: '4', name: 'Chainsaw', img: '/art/tools/chainsaw.png', unlock: 40 },
  { id: 'mulch', key: '5', name: `Leaf mulch (${MULCH_COST} leaves)`, img: '/art/icons/leaves.png' },
]
const SEASON_ICON = { spring: 'spring_3750695', summer: 'summer', autumn: 'autumn_3750724', winter: 'winter_3750747' }
const WEATHER_ICON = { sun: 'sun', rain: 'rain', storm: 'storm', snow: 'snow', sandstorm: 'sandstorm' }
const WEATHER_NAME = { clear: 'Clear', sun: 'Heat wave', rain: 'Rain', storm: 'Storm', snow: 'Snow', sandstorm: 'Sandstorm' }

// ---------------- state ----------------
const state = {
  sap: START_SAP, wood: 0, leaves: 0, biome: store.get('biome', 'forest'), time: 0.1 * DAY_SECONDS, tool: 'watering-can',
  seasonMode: 'auto', timeMode: 'auto', discovered: new Set(store.get('discovered', [])), unlocked: new Set(store.get('unlockedTools', [])),
  gardens: Object.fromEntries(BIOME_IDS.map((b) => [b, []])), weeds: Object.fromEntries(BIOME_IDS.map((b) => [b, []])),
  drops: [], falling: [], weather: { kind: 'clear', left: 30 }, weedIn: 35, mistIn: 80, lightningIn: 12, lucky: 0,
  pauses: new Set(['title']), pouring: false,
}
const paused = () => state.pauses.size > 0
function pause(why) { state.pauses.add(why); if (why === 'menu') pauseMusic(); stopPouring() }
function unpause(why) { state.pauses.delete(why); if (why === 'menu') resumeMusic() }
if (!BIOMES[state.biome]) state.biome = 'forest'
let W = innerWidth, H = innerHeight
const pointer = { x: -999, y: -999 }

const phaseOfDay = () => (state.timeMode === 'day' ? 0.3 : state.timeMode === 'night' ? 0.78 : (state.time / DAY_SECONDS) % 1)
const dayNo = () => Math.floor(state.time / DAY_SECONDS) + 1
const hasSeasons = (b = state.biome) => !('all' in CLIMATE[b])
const season = () => state.seasonMode !== 'auto' ? state.seasonMode : !hasSeasons() ? 'summer'
  : SEASONS[(Math.floor((state.time / DAY_SECONDS) / DAYS_PER_SEASON) + 1) % 4]
const isNight = () => skyAt(phaseOfDay()).night > 0.5
const garden = () => state.gardens[state.biome]
const weeds = () => state.weeds[state.biome]
function baseTemp() { const c = CLIMATE[state.biome]; return c.all ?? c[season()] }
function airTemp() { return baseTemp() - CLIMATE[state.biome].night * skyAt(phaseOfDay()).night + WEATHER_TEMP[state.weather.kind] }

// ---------------- layout (integer pixels, anchored on the trunk base) ----------------
const world = $('#world'), fx = $('#fx')
const depth = (y) => 0.8 + 0.2 * (y - PLOT.top) / (PLOT.bottom - PLOT.top)
const scaleOf = (g) => (g.kind === 'seed' ? SPROUT_STAGES[g.stage] : g.kind === 'tree' ? TREE_STAGES[g.stage] : 1)
/** place a sprite so its trunk base stands on (x, y) at the given height scale */
function placeAt(t, x, y, scale, z) {
  const e = t.entry, N = e.idle.frame, pad = e.idle.pad, b = e.bbox
  const k = (e.size * H * 0.3 * depth(y) * scale) / (b[3] - b[1])
  const w = placeSprite(t, { width: N * k, left: 0, top: 0 }), kk = w / N
  placeSprite(t, { width: w, left: x * W - (e.baseX + pad) * kk, top: y * H - (b[3] + pad) * kk })
  t.el.style.zIndex = z ?? Math.round(y * 1000)
  return { rect: { x: x * W - (e.baseX + pad) * kk, y: y * H - (b[3] + pad) * kk, w }, box: { x0: x * W - (e.baseX - b[0]) * kk, x1: x * W + (b[2] - e.baseX) * kk, y0: y * H - (b[3] - b[1]) * kk, y1: y * H } }
}
function layout(g) {
  const r = placeAt(g.t, g.x, g.y, scaleOf(g), g.carried ? 5000 : undefined)
  g.rect = r.rect; g.box = r.box
  if (g.mulchEl) {
    const w = (g.box.x1 - g.box.x0) * 0.55, h = w * 0.22
    Object.assign(g.mulchEl.style, { left: Math.round(g.x * W - w / 2) + 'px', top: Math.round(g.y * H - h * 0.6) + 'px', width: Math.round(w) + 'px', height: Math.round(h) + 'px', zIndex: Math.round(g.y * 1000) - 1, display: g.carried ? 'none' : '' })
  }
  if (g.morph?.sil) placeAt(g.morph.sil, g.x, g.y, TREE_STAGES[0])
}
function relayout() {
  W = innerWidth; H = innerHeight
  $('#backdrop').innerHTML = backdropSVG(state.biome, W, H)
  for (const g of [...garden(), ...weeds()]) layout(g)
  const st = $('#stars'); st.innerHTML = ''
  for (let i = 0; i < 40; i++) { const s = document.createElement('i'); s.style.left = Math.random() * 100 + '%'; s.style.top = Math.random() * PLOT.grass * 70 + '%'; st.append(s) }
  const c = $('#weather'); c.width = W; c.height = H
}
addEventListener('resize', relayout)

// neighbours bop in opposite phases: a tree takes the opposite phase of its nearest neighbour
function phaseFor(x, y, self) {
  let near = null, dmin = Infinity
  for (const o of [...garden(), ...weeds()]) { if (o === self || !o.t) continue; const d = Math.hypot(o.x - x, (o.y - y) * (H / W)); if (d < dmin) { dmin = d; near = o } }
  return near ? 1 - near.t.phase : 0
}
const dist = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * (H / W) * 2.2)
/** a free spot in the plot, as far from everything as possible */
function pickSpot(near) {
  let best = null, bd = -1
  for (let i = 0; i < 40; i++) {
    const c = near ? { x: Math.min(0.95, Math.max(0.05, near.x + (Math.random() - 0.5) * 0.14)), y: Math.min(PLOT.bottom, Math.max(PLOT.top, near.y + (Math.random() - 0.5) * 0.08)) }
      : { x: 0.05 + Math.random() * 0.9, y: PLOT.top + Math.random() * (PLOT.bottom - PLOT.top) }
    const others = [...garden(), ...weeds(), ...state.falling]
    const d = Math.min(1, ...others.map((o) => dist(o, c)))
    if (near && d < 0.035) continue
    if (d > bd) { bd = d; best = c }
    if (!near && d > 0.12 && i > 12) break
  }
  return best ?? { x: 0.5, y: (PLOT.top + PLOT.bottom) / 2 }
}

// ---------------- discovery: rarity × real ecology ----------------
const R_NEAR = 0.13
function neighbours(g, r = R_NEAR) { return garden().filter((o) => o !== g && o.kind === 'tree' && dist(o, g) < r) }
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
  if (e.role === 'weed') return e.id === 'mistletoe' ? 'Grows on big trees...' : e.id === 'clover4' ? 'Look closely at the clover...' : 'Turns up on its own...'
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
  const luck = state.lucky > 0
  const pool = plantable(state.biome).map((e) => {
    const [f, why] = ecoFactor(e, g), tag = e.eco ?? 'common', r = rarityOf(e)
    const boost = luck && (r === 'rare' || r === 'legendary') ? 3 : 1
    return { e, w: RARITY[r].weight * f * boost, why: why || LUCKY[tag] || (tag.startsWith('near:') ? `Very lucky. It usually grows next to a ${nameOf(tag.slice(5))}.` : 'It sprouted here by chance.') }
  }).filter((p) => p.w > 0)
  if (luck) state.lucky--
  let r = Math.random() * pool.reduce((s, p) => s + p.w, 0)
  for (const p of pool) if ((r -= p.w) <= 0) return p
  return pool[0]
}

// ---------------- plants ----------------
function newPlant(kind, target, x, y) {
  // kind 'seed': a Mystery Sprout until it turns into its species; kind 'tree': a bred tree, already known
  const g = { x, y, kind, target, stage: 0, stageIn: kind === 'seed' ? SPROUT_TIME[0] : treeStageTime(target), water: 0.55, watered: false, hp: 60,
    blushUntil: 0, mulchUntil: 0, dropIn: FIRST_DROP, leafIn: 20, age: 0, chops: 0, mist: false }
  g.entry = kind === 'seed' ? SPROUT : target
  g.t = makeTree(g.entry, { season: season(), phase: phaseFor(x, y) })
  world.append(g.t.el); garden().push(g); layout(g); alphaMask(g.entry)
  return g
}
function swapSprite(g, e) {
  const phase = g.t.phase, old = g.t
  g.entry = e; g.t = makeTree(e, { season: season(), phase }); world.append(g.t.el); old.destroy(); layout(g); alphaMask(e)
  if (g.mist) g.t.setMistletoe(true)
}
function discover(e, why) {
  if (state.discovered.has(e.id)) return
  state.discovered.add(e.id); store.set('discovered', [...state.discovered])
  queueCard(e, why, true); renderShop()
}
function blush(g, secs = 1.8) { g.blushUntil = state.time + secs }
function removePlant(g) { state.gardens[state.biome] = garden().filter((x) => x !== g); if (hovered === g) setHover(null); g.mulchEl?.remove() }

// ---- Pokemon-style morph: black sprout flickers into the black tree, a white flash, then colour ----
const FLICKER = [0.22, 0.4, 0.55, 0.67, 0.77, 0.85, 0.92, 0.98, 1.03, 1.08, 1.12]
const FLASH_AT = 1.16, REVEAL_AT = 1.3
function startMorph(g) {
  const p = rollSpecies(g)                               // the species is locked in right now
  g.morph = { t: 0, e: p.e, why: p.why, i: 0, flash: false }
  g.t.setSilhouette(true)
  const sil = makeTree(p.e, { season: season(), phase: g.t.phase, silhouette: true })
  sil.el.style.display = 'none'; world.append(sil.el); g.morph.sil = sil; alphaMask(p.e)
  layout(g); play('morph.start')
}
function stepMorph(g, dt) {
  const m = g.morph; m.t += dt
  while (m.i < FLICKER.length && m.t >= FLICKER[m.i]) {
    const showTree = m.i % 2 === 0
    m.sil.el.style.display = showTree ? '' : 'none'; g.t.el.style.display = showTree ? 'none' : ''
    m.i++
  }
  if (!m.flash && m.t >= FLASH_AT) { m.flash = true; m.sil.el.style.display = ''; g.t.el.style.display = 'none'; m.sil.el.classList.add('flash') }
  if (m.t >= REVEAL_AT) finishMorph(g)
}
function finishMorph(g, quiet) {
  const m = g.morph; if (!m) return
  g.morph = null
  g.t.destroy(); g.t = m.sil; g.t.el.style.display = ''; g.t.el.classList.remove('flash'); g.t.setSilhouette(false)
  g.kind = 'tree'; g.entry = m.e; g.stage = 0; g.stageIn = treeStageTime(m.e); g.dropIn = FIRST_DROP
  layout(g); blush(g, 1.6)
  if (!quiet) { sparkle(g); play('plant.mature') }
  discover(m.e, m.why)
}
function sparkle(g) {
  const cx = (g.box.x0 + g.box.x1) / 2, cy = (g.box.y0 + g.box.y1) / 2, r = (g.box.x1 - g.box.x0) * 0.6
  for (let i = 0; i < 14; i++) {
    const s = document.createElement('i'); s.className = 'spark' + (i % 3 ? '' : ' big')
    Object.assign(s.style, { left: cx + 'px', top: cy + 'px' }); fx.append(s)
    const a = (i / 14) * Math.PI * 2 + Math.random() * 0.3, d = r * (0.6 + Math.random() * 0.6)
    requestAnimationFrame(() => requestAnimationFrame(() => { s.style.transform = `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d}px) scale(0.2)`; s.style.opacity = '0' }))
    setTimeout(() => s.remove(), 650)
  }
}

// ---------------- buying: the seed drops from the sky onto a free spot ----------------
function buy(kind, target, price) {
  if (state.sap < price) return play('ui.denied')
  state.sap -= price; updateHud(); play(kind === 'seed' ? 'seed.buy' : 'ui.buy')
  const spot = pickSpot()
  const img = document.createElement('img'); img.className = 'falling'; img.src = iconUrl(ROOTBALL.id); img.alt = ''
  const size = H * 0.08
  Object.assign(img.style, { width: size + 'px', height: size + 'px', left: Math.round(spot.x * W - size / 2) + 'px', zIndex: 4000 })
  fx.append(img)
  state.falling.push({ kind, target, x: spot.x, y: spot.y, py: -size, vy: 0, el: img, size })
}
function land(f) {
  f.el.remove(); state.falling = state.falling.filter((o) => o !== f)
  newPlant(f.kind, f.target, f.x, f.y); play('plant.seedDrop')
}

// ---------------- carrying (trowel): move anything that is not fully grown ----------------
function plotY(py) { return Math.min(PLOT.bottom, Math.max(PLOT.top, py / H)) }
function canDrop(py) { return py / H > PLOT.top - 0.06 && !document.elementFromPoint(pointer.x, pointer.y)?.closest('#hud, #tools, .modal') }
let carry = null
function startCarry(g) {
  carry = { g, from: { x: g.x, y: g.y } }; g.carried = true; g.t.el.classList.add('carried'); play('tool.trowel')
  $('#game').classList.add('carrying'); followCarry()
}
function followCarry() {
  if (!carry) return
  const g = carry.g
  g.x = Math.min(0.97, Math.max(0.03, pointer.x / W)); g.y = plotY(pointer.y); layout(g)
  g.t.el.classList.toggle('invalid', !canDrop(pointer.y))
}
function placeCarry() {
  if (!carry || !canDrop(pointer.y)) return false
  const g = carry.g; carry = null; $('#game').classList.remove('carrying')
  g.carried = false; g.t.el.classList.remove('carried', 'invalid'); g.t.phase = phaseFor(g.x, g.y, g); layout(g); play('plant.seedDrop')
  return true
}
function cancelCarry() {
  if (!carry) return
  const { g, from } = carry; carry = null; $('#game').classList.remove('carrying')
  g.x = from.x; g.y = from.y
  g.carried = false; g.t.el.classList.remove('carried', 'invalid'); layout(g)
  play('carry.cancel')
}

// ---------------- tools ----------------
const movable = (g) => g.kind === 'weed' || (!g.morph && g.t.expr !== 'dead' && !(g.kind === 'tree' && g.stage >= TREE_STAGES.length - 1))
function useTool(g) {
  const tool = state.tool
  if (g.kind === 'weed') { if (tool === 'trowel') pullWeed(g); return }
  if (g.morph) return
  if (tool === 'axe' || tool === 'chainsaw') {
    if (g.mist) { g.mist = false; g.t.setMistletoe(false); play('mistletoe.prune'); blush(g); floatText(pointer.x, pointer.y, 'Pruned', '#fff'); return }
    return chopAt(g, tool)
  }
  if (tool === 'trowel') {
    if (!movable(g)) { play('ui.denied'); return floatText(pointer.x, pointer.y, g.t.expr === 'dead' ? 'Fell it with the axe' : 'Too big to move', '#fff') }
    return startCarry(g)
  }
  if (g.t.expr === 'dead') { play('ui.denied'); return floatText(pointer.x, pointer.y, 'Fell it with the axe', '#fff') }
  if (tool === 'mulch') {
    if (state.leaves < MULCH_COST) { play('ui.denied'); return floatText(pointer.x, pointer.y, `Needs ${MULCH_COST} leaves`, '#fff') }
    state.leaves -= MULCH_COST; updateHud()
    g.mulchUntil = state.time + MULCH_SECONDS; blush(g); play('tree.mulch')
    if (!g.mulchEl) { g.mulchEl = document.createElement('div'); g.mulchEl.className = 'mulch'; world.append(g.mulchEl) }
    layout(g); return
  }
  waterTree(g, 1)
}
function waterTree(g, amount) {
  if (g.morph || g.t.expr === 'dead' || g.kind === 'weed') return
  const first = !g.pourId || g.pourId !== state.pourId
  g.water = Math.min(1, g.water + amount); g.watered = true
  if (first) { g.pourId = state.pourId; blush(g); play('tree.water', 0.6); play('tree.blush', 0.4) }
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
  removePlant(g)
  const dead = g.t.expr === 'dead', grown = g.kind === 'tree' ? TREE_STAGES[g.stage] * g.entry.size : 0
  const logs = g.kind === 'tree' ? Math.max(1, Math.min(6, Math.round(grown * 5 * (dead ? 0.5 : 1)))) : 0
  const cash = g.kind === 'tree' && !dead && g.stage >= 2 ? Math.max(1, Math.round(g.stage / 2)) : 0
  const e = g.t.entry, N = e.idle.frame, el = g.t.el
  el.style.transformOrigin = `${((e.baseX + e.idle.pad) / N) * 100}% ${((e.bbox[3] + e.idle.pad) / N) * 100}%`
  el.classList.add('felling'); g.t.frozen = true
  requestAnimationFrame(() => { el.style.transform = `rotate(${dir * 84}deg)` })
  setTimeout(() => play('tree.fell', 0.8), 450)
  setTimeout(() => { el.style.opacity = '0' }, 650)
  setTimeout(() => g.t.destroy(), 1100)
  const len = g.box.y1 - g.box.y0
  setTimeout(() => {
    for (let i = 0; i < logs; i++) spawnDrop('wood', g.x * W + dir * len * (0.25 + 0.6 * (i + 0.5) / logs), g.y * H - H * 0.02, g.y * H + H * (Math.random() * 0.02), 1)
    for (let i = 0; i < cash; i++) spawnDrop('sap', g.x * W + dir * len * (0.4 + 0.2 * i), g.y * H - H * 0.04, g.y * H + H * 0.015, SAP_VALUE)
  }, 520)
}
function setTool(id) {
  const t = TOOLS.find((x) => x.id === id); if (!t) return
  if (t.unlock && !state.unlocked.has(id)) {
    if (state.wood < t.unlock) { play('ui.denied'); return floatText(W * 0.06, H * 0.5, `Needs ${t.unlock} wood`, '#fff') }
    state.wood -= t.unlock; state.unlocked.add(id); store.set('unlockedTools', [...state.unlocked]); play('tool.unlock'); renderTools(); updateHud()
  }
  if (carry) cancelCarry()
  state.tool = id; play('tool.switch')
  document.querySelectorAll('#tools button').forEach((b) => b.classList.toggle('on', b.dataset.tool === id))
  const [hx, hy] = hotspots[id]
  $('#game').style.setProperty('--cursor', `url(/art/cursors/${id}.png) ${hx} ${hy}, auto`)
  if (hovered) setHover(hovered, true)
}
{ const [hx, hy] = hotspots['watering-can-pour']; $('#game').style.setProperty('--cursor-pour', `url(/art/cursors/watering-can-pour.png) ${hx} ${hy}, auto`) }
function renderTools() {
  const box = $('#tools'); box.innerHTML = ''
  for (const t of TOOLS) {
    const locked = t.unlock && !state.unlocked.has(t.id)
    const b = document.createElement('button'); b.dataset.tool = t.id; b.title = `${t.name} (${t.key})`
    b.className = (state.tool === t.id ? 'on ' : '') + (locked ? 'locked' : '')
    b.innerHTML = `<img src="${t.img}" alt="${t.name}"><span class="key">${t.key}</span>${locked ? `<span class="lock"><img src="/art/icons/wood.png" alt="">${t.unlock}</span>` : ''}`
    b.onclick = () => setTool(t.id)
    box.append(b)
  }
}
addEventListener('keydown', (e) => { const t = TOOLS.find((x) => x.key === e.key); if (t && !paused()) setTool(t.id) })

// ---------------- pixel-accurate picking (+ click again to cycle through stacked plants) ----------------
const targetable = (g) => g.kind === 'weed' ? state.tool === 'trowel' : !g.morph && (state.tool !== 'trowel' || movable(g))
function plantsAt(px, py) {
  return [...garden(), ...weeds()].filter((g) => {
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
}
function stopPouring() { if (!state.pouring) return; state.pouring = false; $('#game').classList.remove('pouring') }
addEventListener('contextmenu', (e) => e.preventDefault())
$('#game').addEventListener('pointermove', (ev) => {
  pointer.x = ev.clientX; pointer.y = ev.clientY
  if (carry) return followCarry()
  if (paused() || ev.target.closest('#hud, #tools, .modal')) return setHover(null)
  setHover(plantsAt(ev.clientX, ev.clientY)[0] ?? null)
})
$('#game').addEventListener('pointerdown', (ev) => {
  pointer.x = ev.clientX; pointer.y = ev.clientY
  if (ev.button === 2) { if (carry) cancelCarry(); return }
  if (ev.button !== 0) return
  if (carry) { if (!ev.target.closest('#hud, #tools, .modal')) placeCarry(); return }
  if (paused() || ev.target.closest('#hud, #tools, .modal')) return
  if (state.tool === 'watering-can') { state.pouring = true; state.pourId = (state.pourId ?? 0) + 1; $('#game').classList.add('pouring') }
  const hits = plantsAt(ev.clientX, ev.clientY).filter(targetable); if (!hits.length) return
  const again = Math.hypot(ev.clientX - lastClick.x, ev.clientY - lastClick.y) < 10 && performance.now() - lastClick.t < 600
  const i = again ? (lastClick.i + 1) % hits.length : 0
  lastClick = { x: ev.clientX, y: ev.clientY, t: performance.now(), i }
  setHover(hits[i])
  if (state.tool === 'watering-can') return waterTree(hits[i], 0.5)
  useTool(hits[i])
})
addEventListener('pointerup', stopPouring)
addEventListener('blur', stopPouring)

// ---------------- weeds and mistletoe ----------------
const R_WEED = 0.1
function rollWeed() {
  const r = Math.random()
  if (r < 0.25) return byId.dandelion
  if (r < 0.45) return byId.thistle
  if (r < 0.7) return Math.random() < 1 / 12 ? byId.clover4 : byId.clover
  if (r < 0.85) return byId.mugwort
  return byId.nettle
}
function spawnWeed() {
  const young = garden().filter((g) => !g.morph && (g.kind === 'seed' || g.stage < 3))
  const near = young.length && Math.random() < 0.6 ? young[Math.floor(Math.random() * young.length)] : null
  const spot = pickSpot(near), e = rollWeed()
  const w = { kind: 'weed', entry: e, x: spot.x, y: spot.y }
  w.t = makeTree(e, { season: season(), phase: phaseFor(spot.x, spot.y) })
  world.append(w.t.el); weeds().push(w); layout(w); alphaMask(e); play('weed.spawn')
  discover(e, e.id === 'clover4' ? 'One in thousands. Pull it with the trowel for luck.' : 'Weeds hold back young trees nearby. Pull them out with the trowel.')
}
function pullWeed(w) {
  state.weeds[state.biome] = weeds().filter((x) => x !== w); if (hovered === w) setHover(null)
  const el = w.t.el; el.classList.add('pulled'); setTimeout(() => w.t.destroy(), 420)
  play('weed.pull')
  if (w.entry.id === 'clover4') {
    play('clover.lucky'); state.lucky += 3
    for (let i = 0; i < 5; i++) spawnDrop('sap', w.x * W + (i - 2) * H * 0.04, w.y * H - H * 0.05, w.y * H + H * 0.01 * i, SAP_VALUE)
    floatText(w.x * W, w.y * H - H * 0.12, 'Lucky. Rare finds are likelier for 3 seeds', '#ffe27a')
  }
}
const blockedByWeed = (g) => (g.kind === 'seed' || g.stage < 3) && weeds().some((w) => dist(w, g) < R_WEED)
function spawnMistletoe() {
  const hosts = garden().filter((g) => g.kind === 'tree' && g.stage >= 3 && !g.mist && g.entry.mist && g.t.expr !== 'dead' && !g.carried)
  if (!hosts.length) return
  const g = hosts[Math.floor(Math.random() * hosts.length)]
  g.mist = true; g.t.setMistletoe(true); play('weed.spawn')
  discover(byId.mistletoe, 'It slowly drains the tree it grows on. Prune it off with the axe.')
}

// ---------------- drops on the ground: collected by moving the cursor over them ----------------
const DROP = {
  sap: { img: '/art/ui/sap.png', to: '#sap', sound: 'drop.collectSap', size: 0.05 },
  wood: { img: '/art/icons/wood.png', to: '#wood', sound: 'drop.collectWood', size: 0.06 },
  leaves: { img: '/art/icons/leaves.png', to: '#leaves', sound: 'drop.collectLeaves', size: 0.05 },
}
function spawnDrop(type, x, y, floor, value) {
  const d = document.createElement('img'); d.className = 'drop ' + type; d.src = DROP[type].img; d.alt = ''
  const size = H * DROP[type].size
  const o = { type, el: d, x, y, vy: -H * 0.25, vx: (Math.random() - 0.5) * H * 0.08, floor, life: type === 'wood' ? Infinity : 16, value, size }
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
    f.remove(); state[o.type] += o.value
    updateHud(); const pill = $(DROP[o.type].to); pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump')
  }, 480)
}
function floatText(x, y, txt, color) {
  const f = document.createElement('div'); f.className = 'float'; f.textContent = txt
  Object.assign(f.style, { left: x + 'px', top: y - 20 + 'px', fontSize: H * 0.03 + 'px', color: color ?? '#fff' }); fx.append(f)
  setTimeout(() => f.remove(), 1100)
}

// ---------------- weather ----------------
function rollWeather() {
  const odds = { ...WEATHER[state.biome] }
  if (baseTemp() > 4) { odds.rain = (odds.rain ?? 0) + (odds.snow ?? 0); odds.snow = 0 }
  else { odds.snow = (odds.snow ?? 0) + (odds.rain ?? 0) * 0.7; odds.rain = (odds.rain ?? 0) * 0.3 }
  if (hasSeasons() && season() === 'summer') odds.sun = (odds.sun ?? 0) * 1.6
  if (hasSeasons() && season() === 'winter') odds.sun = 0
  let r = Math.random() * Object.values(odds).reduce((s, v) => s + v, 0)
  for (const [k, v] of Object.entries(odds)) if ((r -= v) <= 0) return k
  return 'clear'
}
function setWeather(kind, quiet) {
  const changed = kind !== state.weather.kind
  state.weather = { kind, left: 45 + Math.random() * 35 }
  state.lightningIn = 6 + Math.random() * 10
  $('#game').dataset.weather = kind
  if (changed && !quiet) play('weather.change', 0.6)
  updateClock()
}
const drops = []
function drawWeather(dt) {
  const c = $('#weather'), ctx = c.getContext('2d'), k = state.weather.kind
  ctx.clearRect(0, 0, W, H)
  const want = k === 'rain' ? 140 : k === 'storm' ? 220 : k === 'snow' ? 120 : k === 'sandstorm' ? 160 : 0
  while (drops.length < want) drops.push({ x: Math.random() * W, y: Math.random() * H, s: 0.6 + Math.random() * 0.8 })
  drops.length = Math.min(drops.length, want)
  if (!want) return
  ctx.lineCap = 'round'
  for (const d of drops) {
    if (k === 'snow') {
      d.y += 60 * d.s * dt; d.x += Math.sin(d.y / 40 + d.s * 9) * 20 * dt
      ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(d.x, d.y, 2.5 + d.s * 2.5, 0, 7); ctx.fill()
    } else if (k === 'sandstorm') {
      d.x += 700 * d.s * dt; d.y += 40 * dt
      ctx.strokeStyle = 'rgba(214,170,100,0.55)'; ctx.lineWidth = 2 + d.s * 2; ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 40 * d.s, d.y - 2); ctx.stroke()
    } else {
      const v = k === 'storm' ? 1300 : 950
      d.y += v * d.s * dt; d.x -= v * 0.18 * d.s * dt
      ctx.strokeStyle = 'rgba(190,220,255,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + 5, d.y - 22 * d.s); ctx.stroke()
    }
    if (d.y > H + 20) { d.y = -20; d.x = Math.random() * W * 1.2 }
    if (d.x > W + 50) { d.x = -50; d.y = Math.random() * H }
    if (d.x < -50) d.x = W + 40
  }
}
function lightning() {
  const tall = garden().filter((g) => g.kind === 'tree' && g.t.expr !== 'dead' && !g.carried).sort((a, b) => (b.box.y1 - b.box.y0) - (a.box.y1 - a.box.y0)).slice(0, 3)
  $('#flash').classList.remove('on'); void $('#flash').offsetWidth; $('#flash').classList.add('on')
  play('weather.lightning')
  if (!tall.length) return
  const g = tall[Math.floor(Math.random() * tall.length)]
  g.hp = Math.max(0, g.hp - 35); play('tree.hurt', 0.6)
  floatText((g.box.x0 + g.box.x1) / 2, g.box.y0, 'Lightning', '#fff3a0')
}

// ---------------- HUD / shop ----------------
function updateHud() {
  $('#sap span').textContent = Math.floor(state.sap).toLocaleString()
  $('#wood span').textContent = Math.floor(state.wood).toLocaleString()
  $('#leaves span').textContent = Math.floor(state.leaves).toLocaleString()
  for (const c of $('#shop').children) c.classList.toggle('poor', state.sap < c._price)
  const all = plantable(state.biome)
  $('#lexbtn span').textContent = `${all.filter((e) => state.discovered.has(e.id)).length}/${all.length}`
  document.querySelectorAll('#tools button.locked').forEach((b) => b.classList.toggle('affordable', state.wood >= TOOLS.find((t) => t.id === b.dataset.tool).unlock))
  $('#tools [data-tool="mulch"]')?.classList.toggle('poor', state.leaves < MULCH_COST)
}
function updateClock() {
  const s = season(), w = state.weather.kind
  $('#clock').innerHTML = `${hasSeasons() ? `<img src="/art/icons/${SEASON_ICON[s]}.png" alt="${s}" title="${s[0].toUpperCase() + s.slice(1)}">` : ''}<span>${isNight() ? 'Night' : 'Day'} ${dayNo()}</span>`
    + `${WEATHER_ICON[w] ? `<img src="/art/icons/${WEATHER_ICON[w]}.png" alt="" title="${WEATHER_NAME[w]}">` : ''}<span class="temp">${deg(airTemp())}</span>`
}
let shopTrees = []
function card(entry, label, price, onBuy, phase, rarity, fixedSeason) {
  const c = document.createElement('div'); c.className = 'card'; c._price = price
  if (rarity) c.style.setProperty('--rar', RARITY[rarity].color)
  const pic = document.createElement('div'); pic.className = 'pic'
  c.append(pic); c.insertAdjacentHTML('beforeend', `<div class="nm">${label}</div><div class="pr"><img src="/art/ui/sap.png" alt="">${price}</div>`)
  c.onpointerdown = (ev) => { if (!paused() && ev.button === 0) onBuy() }
  c.onpointerenter = () => play('ui.hover', 0.25)
  c._mount = () => { const t = makeTree(entry, { season: fixedSeason ?? season(), phase }); t.fixedSeason = fixedSeason; shopTrees.push(t); pic.append(t.el); fitToBox(t, pic) }
  return c
}
function renderShop() {
  shopTrees.forEach((t) => t.destroy()); shopTrees = []
  const shop = $('#shop'); shop.innerHTML = ''
  const cards = [card(ROOTBALL, 'Mystery Seed', seedPrice(state.biome), () => buy('seed', null, seedPrice(state.biome)), 0, null, 'summer')]
  plantable(state.biome).filter((e) => state.discovered.has(e.id) && !(e.eco ?? '').startsWith('age:'))
    .sort((a, b) => breedPrice(a) - breedPrice(b))
    .forEach((e, i) => cards.push(card(e, e.name, breedPrice(e), () => buy('tree', e, breedPrice(e)), (i + 1) % 2, rarityOf(e))))
  for (const c of cards) { shop.append(c); c._mount() }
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
  for (const f of [...state.falling]) land(f)
  for (const g of garden()) if (g.morph) finishMorph(g, true)
  for (const g of [...garden(), ...weeds()]) { g.t.el.style.display = 'none'; if (g.mulchEl) g.mulchEl.style.display = 'none' }
  for (const d of state.drops) d.el.remove(); state.drops = []
  setHover(null)
  state.biome = b; store.set('biome', b); play('meta.biomeShift', 0.6)
  for (const g of [...garden(), ...weeds()]) { g.t.el.style.display = ''; if (g.mulchEl) g.mulchEl.style.display = '' }
  renderBiomes(); renderShop(); relayout(); applySeason(true); setWeather(rollWeather(), true)
}

// ---------------- temperature tags (lexicon, discovery card) ----------------
function tempWords(e) {
  if (!e.temp) return ''
  const [c, h] = e.temp, w = []
  if (c <= -35) w.push('Frost proof'); else if (c >= 0) w.push('Frost tender')
  if (h >= 44) w.push('Heat lover'); else if (h <= 31) w.push('Heat shy')
  return w.join(', ')
}
function tempChips(e) {
  if (!e.temp) return ''
  const words = tempWords(e)
  return `<div class="tchips"><span class="tchip"><img src="/art/icons/tempcold.png" alt="">${deg(e.temp[0])}</span><span class="tchip"><img src="/art/icons/temphot.png" alt="">${deg(e.temp[1])}</span>${words ? `<span class="tword">${words}</span>` : ''}</div>`
}
const WEED_TIP = {
  mistletoe: 'Drains the tree it grows on. Prune it off with the axe.',
  clover4: 'Pull it with the trowel for luck. Rare finds get likelier for your next 3 seeds.',
}

// ---------------- discovery cards (queued, the game pauses while one is open) ----------------
const cardQueue = []
let cardTree = null
function queueCard(e, why, isNew) { cardQueue.push([e, why, isNew]); if ($('#codex').classList.contains('hidden')) nextCard() }
function nextCard() {
  const next = cardQueue.shift()
  if (!next) { $('#codex').classList.add('hidden'); cardTree?.destroy(); cardTree = null; unpause('card'); return }
  const [e, why, isNew] = next
  pause('card')
  const m = $('#codex'); cardTree?.destroy()
  const weed = e.role === 'weed'
  const canBreed = !weed && e.biome === state.biome && !(e.eco ?? '').startsWith('age:')
  const r = weed ? { label: 'Weed', color: '#d9c7a3' } : RARITY[rarityOf(e)]
  m.innerHTML = `<div class="card" style="--rar:${r.color}"><div class="codex"><div class="pic"></div><div>
    <div class="tags">${isNew ? '<span class="tag new">New species</span>' : ''}<span class="tag rar">${r.label}</span>${weed ? '' : `<span class="tag">${BIOMES[e.biome]?.label ?? ''}</span>`}</div>
    <h2>${e.name}</h2><p class="sci">${e.sci}</p><p class="native">Native to ${e.native}</p>${tempChips(e)}<p>${e.blurb}</p>${why ? `<p class="why">${why}</p>` : weed ? `<p class="why">${WEED_TIP[e.id] ?? 'Weeds hold back young trees nearby. Pull them out with the trowel.'}</p>` : ''}</div></div>
    <div class="row end">${canBreed && !isNew ? `<button class="breed">Breed for ${breedPrice(e)} sap</button>` : ''}<button class="ok">${isNew ? 'Lovely' : 'Close'}</button></div>
    ${cardQueue.length ? `<div class="more">${cardQueue.length} more waiting</div>` : ''}</div>`
  m.classList.remove('hidden')
  const pic = m.querySelector('.pic')
  cardTree = makeTree(e, { season: 'summer', expr: 'happy', phase: 0, ui: true }); pic.append(cardTree.el); fitToBox(cardTree, pic)
  if (e.id === 'mistletoe') { cardTree.destroy(); cardTree = null; pic.innerHTML = '<img class="flat" src="/art/weeds/mistletoe.png" alt="">' }
  play(isNew ? 'discover.new' : 'ui.click')
  m.querySelector('.ok').onclick = () => { play('ui.click'); nextCard() }
  const br = m.querySelector('.breed')
  if (br) br.onclick = () => { cardQueue.length = 0; nextCard(); closeLexicon(); buy('tree', e, breedPrice(e)) }
}

// ---------------- lexicon (grouped by rarity, plus weeds) ----------------
let lexTrees = []
function lexCard(e, known, phase, color) {
  const c = document.createElement('div'); c.className = 'lexcard' + (known ? '' : ' locked'); c.style.setProperty('--rar', color)
  const pic = document.createElement('div'); pic.className = 'pic'; c.append(pic)
  c.insertAdjacentHTML('beforeend', known ? `<div class="nm">${e.name}</div><div class="sci">${e.sci}</div>${tempChips(e)}` : `<div class="nm">???</div><div class="hint">${hintFor(e)}</div>`)
  if (known) c.onclick = () => queueCard(e, '', false)
  c._mount = () => {
    if (e.id === 'mistletoe') { pic.innerHTML = `<img class="flat${known ? '' : ' sil'}" src="/art/weeds/mistletoe.png" alt="">`; return }
    const t = makeTree(e, { season: 'summer', phase, silhouette: !known, ui: true }); lexTrees.push(t); pic.append(t.el); fitToBox(t, pic)
  }
  return c
}
function openLexicon(b = state.biome) {
  pause('lexicon'); play('lexicon.open')
  lexTrees.forEach((t) => t.destroy()); lexTrees = []
  const m = $('#lexicon')
  const isWeeds = b === 'weeds'
  const species = isWeeds ? WEEDS : catalog.filter((e) => e.biome === b && (e.role === 'entity' || e.role === 'shrub' || e.role === 'wanted'))
  const withArt = species.filter((e) => e.art), found = withArt.filter((e) => state.discovered.has(e.id)).length
  m.innerHTML = `<div class="panel lex"><div class="lexhead"><h2>Lexicon</h2><span>${found} of ${withArt.length} discovered</span><button class="x">Close</button></div>
    <div class="lextabs">${BIOME_IDS.map((x) => `<button data-b="${x}" class="${x === b ? 'on' : ''}"><img src="/art/icons/${BIOMES[x].icon}.png" alt="">${BIOMES[x].label}</button>`).join('')}<button data-b="weeds" class="${isWeeds ? 'on' : ''}"><img src="/art/weeds/dandelion.png" alt="" onerror="this.remove()">Weeds</button></div>
    <div class="lexbody"></div></div>`
  m.classList.remove('hidden')
  const body = m.querySelector('.lexbody'), cards = []
  let n = 0
  const section = (title, color, list, cls = '') => {
    body.insertAdjacentHTML('beforeend', `<h3 class="rarhead ${cls}" style="--rar:${color}">${title}<span>${list.filter((e) => state.discovered.has(e.id)).length} of ${list.length}</span></h3>`)
    const grid = document.createElement('div'); grid.className = 'lexgrid'
    for (const e of list) { const c = lexCard(e, state.discovered.has(e.id), n++ % 2, color); grid.append(c); cards.push(c) }
    body.append(grid)
  }
  if (isWeeds) section('Weeds', '#d9c7a3', withArt)
  else for (const [rk, r] of Object.entries(RARITY)) {
    const list = withArt.filter((e) => rarityOf(e) === rk).sort((a, z) => (a.price ?? 0) - (z.price ?? 0))
    if (list.length) section(r.label, r.color, list)
  }
  const soon = species.filter((e) => !e.art)
  if (soon.length) {
    body.insertAdjacentHTML('beforeend', `<h3 class="rarhead soon">Not in the garden yet<span>${soon.length}</span></h3>`)
    const grid = document.createElement('div'); grid.className = 'lexgrid'
    for (let i = 0; i < soon.length; i++) grid.insertAdjacentHTML('beforeend', '<div class="lexcard soon"><div class="pic ph">?</div><div class="nm">???</div></div>')
    body.append(grid)
  }
  for (const c of cards) c._mount()
  m.querySelectorAll('.lextabs button').forEach((btn) => btn.onclick = () => openLexicon(btn.dataset.b))
  m.querySelector('.x').onclick = closeLexicon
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
    <label>Weather <select id="ws">${Object.keys(WEATHER_NAME).map((k) => `<option value="${k}">${WEATHER_NAME[k]}</option>`).join('')}</select><span></span></label>
    <div class="row"><button id="resume">Resume</button><button id="clear" class="pink">Clear garden</button><button id="forget" class="plain">Forget discoveries</button></div>
    <div class="row"><a href="/">Asset lab</a><a href="/sfx.html">Sound editor</a></div>
    <div class="credits"><p class="music"></p><p>Tree art from the "100 Happy Trees" icon pack by innerchildstudio. Sounds from the 2000 Game SFX Collection.</p></div></div>`
  m.querySelector('.music').textContent = MUSIC.credit
  const pct = (v) => Math.round(v * 100) + '%'
  const mv = m.querySelector('#mv'), sv = m.querySelector('#sv')
  m.querySelector('#mvv').textContent = pct(settings.music); m.querySelector('#svv').textContent = pct(settings.sound)
  mv.oninput = () => { setMusicVolume(+mv.value, true); m.querySelector('#mvv').textContent = pct(+mv.value) }
  sv.oninput = () => { setSoundVolume(+sv.value); m.querySelector('#svv').textContent = pct(+sv.value) }
  sv.onchange = () => play('ui.click')
  const ss = m.querySelector('#ss'), ts = m.querySelector('#ts'), ws = m.querySelector('#ws'); ss.value = state.seasonMode; ts.value = state.timeMode; ws.value = state.weather.kind
  ss.onchange = () => { state.seasonMode = ss.value; applySeason(true) }
  ts.onchange = () => { state.timeMode = ts.value; updateClock() }
  ws.onchange = () => setWeather(ws.value)
  m.querySelector('#resume').onclick = closeMenu
  m.querySelector('#clear').onclick = () => {
    for (const g of [...garden()]) { removePlant(g); g.morph?.sil.destroy(); g.t.destroy() }
    for (const w of [...weeds()]) w.t.destroy(); state.weeds[state.biome] = []
    play('tree.die'); closeMenu()
  }
  m.querySelector('#forget').onclick = () => { state.discovered = new Set(); store.set('discovered', []); renderShop(); play('ui.click') }
  m.classList.remove('hidden')
}
function closeMenu() { $('#menu').classList.add('hidden'); unpause('menu'); play('ui.panelClose') }
$('#menubtn').onclick = () => ($('#menu').classList.contains('hidden') ? openMenu() : closeMenu())
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || state.pauses.has('title')) return
  if (carry) return cancelCarry()
  if (!$('#codex').classList.contains('hidden')) return nextCard()
  if (!$('#lexicon').classList.contains('hidden')) return closeLexicon()
  $('#menubtn').onclick()
})

// ---------------- seasons / sky ----------------
let lastSeason = null
function applySeason(force) {
  const s = season(); if (!force && s === lastSeason) return
  const changed = s !== lastSeason; lastSeason = s
  for (const b of BIOME_IDS) for (const g of [...state.gardens[b], ...state.weeds[b]]) g.t.setSeason(s)
  shopTrees.forEach((t) => { if (!t.fixedSeason) t.setSeason(s) })
  if (changed && !force) setWeather(rollWeather())
  updateClock()
}
let lastSky = ''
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
  const key = `${isNight()}|${dayNo()}|${Math.round(airTemp())}`
  if (key !== lastSky) { lastSky = key; updateClock() }
}

// ---------------- main loop ----------------
let last = performance.now()
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now
  tickAll(beatNow(), paused())
  if (!paused()) { step(dt); drawWeather(dt) }
  requestAnimationFrame(frame)
}
function step(dt) {
  state.time += dt
  drawSky(); applySeason(false)
  const night = isNight(), T = airTemp(), wk = state.weather.kind, wet = wk === 'rain' || wk === 'storm'
  // weather clock
  if ((state.weather.left -= dt) <= 0) setWeather(rollWeather())
  if (wk === 'storm' && (state.lightningIn -= dt) <= 0) { lightning(); state.lightningIn = 14 + Math.random() * 14 }
  // weeds and mistletoe turn up once something is growing
  if (garden().length) {
    if ((state.weedIn -= dt) <= 0) { if (weeds().length < 5) spawnWeed(); state.weedIn = 30 + Math.random() * 20 }
    if ((state.mistIn -= dt) <= 0) { if (Math.random() < 0.6) spawnMistletoe(); state.mistIn = 70 + Math.random() * 40 }
  }
  // falling seeds
  for (const f of [...state.falling]) {
    f.vy += H * 2.2 * dt; f.py += f.vy * dt
    const floor = f.y * H - f.size * 0.9
    if (f.py >= floor) land(f); else f.el.style.top = Math.round(f.py) + 'px'
  }
  // pouring: everything under the spout gets water
  if (state.pouring && state.tool === 'watering-can') for (const g of plantsAt(pointer.x, pointer.y)) waterTree(g, 1.2 * dt)
  for (const g of [...garden()]) {
    if (g.morph) { stepMorph(g, dt); continue }
    if (g.carried) continue
    if (g.t.expr === 'dead') { g.t.setStatus([]); continue }
    const young = g.kind === 'seed' || g.stage < 2, mulched = g.mulchUntil > state.time
    const scale = scaleOf(g) * (g.kind === 'seed' ? 0.3 : 1)
    // water: drains faster in heat and for small plants, mulch halves it, rain refills it
    const heat = T > 25 ? 1 + (T - 25) * 0.04 : 1
    g.water = Math.max(0, g.water - ((night ? 0.5 : 1) / 75) * (1.4 - scale * 0.6) * heat * (mulched ? 0.5 : 1) * dt)
    if (wet) { g.water = Math.min(1, g.water + 0.06 * dt); g.watered = true }
    // stress
    const [cold, hot] = g.entry.temp ?? [-60, 60]
    const tooCold = T < cold + (young ? 3 : 0), tooHot = T > hot
    const thirsty = g.water < 0.25
    let drain = 0
    if (thirsty) drain += 1.4
    if (tooCold) drain += 0.9
    if (tooHot) drain += 0.9 * (g.water > 0.6 || mulched ? 0.5 : 1)       // well-watered trees cool their leaves
    if (wk === 'sandstorm') drain += 0.5 * (young ? 2 : 1)
    if (g.mist) drain += 0.35
    if (drain) g.hp -= drain * dt
    else if (g.water > 0.3) g.hp = Math.min(100, g.hp + 0.8 * dt)
    if (g.hp <= 0) { g.hp = 0; g.t.setExpr('dead'); g.t.setStatus([]); play('tree.die'); continue }
    g.age += dt
    // growth: only after the first watering, never while a weed is crowding a young plant
    const rate = !g.watered || blockedByWeed(g) ? 0 : g.hp >= 50 ? 1 : g.hp >= 25 ? 0.4 : 0
    if (rate && (g.stageIn -= dt * rate * (g.water > 0.3 ? 1 : 0.4)) <= 0) {
      if (g.kind === 'seed') {
        if (g.stage === 0) { g.stage = 1; g.stageIn = SPROUT_TIME[1]; layout(g); play('tree.grow', 0.5) }
        else { startMorph(g); continue }
      } else if (g.stage < TREE_STAGES.length - 1) { g.stage++; g.stageIn = treeStageTime(g.entry); layout(g); play('tree.grow', 0.5) }
      else {
        const ancient = catalog.find((e) => e.eco === 'age:' + g.entry.id)
        if (ancient && g.age > 240) { play('tree.ancient'); swapSprite(g, ancient); blush(g, 2); discover(ancient, `Your ${g.target?.name ?? 'oak'} lived long enough to become ancient.`) }
        g.stageIn = 9999
      }
    }
    // drops, day and night, from the moment it is a real tree
    if (g.kind === 'tree' && (g.dropIn -= dt) <= 0) {
      spawnDrop('sap', g.box.x0 + Math.random() * (g.box.x1 - g.box.x0), g.box.y0 + (g.box.y1 - g.box.y0) * 0.35, g.y * H + H * (0.01 + Math.random() * 0.03), SAP_VALUE)
      g.dropIn = 13 - g.stage * 0.7 + Math.random() * 3
    }
    if (g.kind === 'tree' && g.entry.leaf === 'deciduous' && g.stage >= 1 && (g.leafIn -= dt) <= 0) {
      const s = season(), autumn = s === 'autumn' || !hasSeasons()
      if (!(s === 'winter' && g.entry.winter)) {
        const n = autumn ? 1 + (Math.random() < 0.4 ? 1 : 0) : 1
        for (let i = 0; i < n; i++) spawnDrop('leaves', g.box.x0 + Math.random() * (g.box.x1 - g.box.x0), g.box.y0 + (g.box.y1 - g.box.y0) * 0.3, g.y * H + H * (0.01 + Math.random() * 0.03), 1)
      }
      g.leafIn = s === 'autumn' ? 7 + Math.random() * 4 : !hasSeasons() ? 26 + Math.random() * 10 : 34 + Math.random() * 14
    }
    // face and status
    const status = []
    if (thirsty) status.push('thirsty')
    if (tooCold) status.push('cold'); else if (tooHot) status.push('hot')
    const sleeping = night && !status.length && g.hp >= 50
    if (sleeping) status.push('sleep')
    const e = state.time < g.blushUntil ? 'blush' : sleeping ? 'sleepy' : g.hp >= 75 ? 'happy' : g.hp >= 50 ? 'neutral' : g.hp >= 25 ? 'sad' : 'dizzy'
    if (e === 'sad' && g.t.expr !== 'sad' && g.t.expr !== 'dizzy') play('tree.thirsty', 0.5)
    g.t.setExpr(e); g.t.setStatus(status)
  }
  for (const o of state.drops) {
    if (o.dead) continue
    if (o.y < o.floor) { o.vy += H * 1.6 * dt; o.y = Math.min(o.floor, o.y + o.vy * dt); o.x += o.vx * dt }
    else if ((o.life -= dt) <= 0) { o.dead = true; o.el.remove(); continue }
    o.el.style.left = Math.round(o.x - o.size / 2) + 'px'; o.el.style.top = Math.round(o.y - o.size) + 'px'
    o.el.style.opacity = o.life < 2 ? (Math.floor(o.life * 4) % 2 ? 0.4 : 1) : 1
    if (Math.hypot(pointer.x - o.x, pointer.y - (o.y - o.size / 2)) < o.size * 0.75) collect(o)   // cursor resting on it
  }
  state.drops = state.drops.filter((o) => !o.dead)
}

// ---------------- boot ----------------
relayout(); renderBiomes(); renderTools(); renderShop(); setWeather(rollWeather(), true); applySeason(true); drawSky(); setTool('watering-can'); updateHud()
$('#start').onclick = () => { $('#title').classList.add('hidden'); unpause('title'); startMusic(); play('ui.click') }
requestAnimationFrame(frame)

if (import.meta.env.DEV) window.__ig = { state, newPlant, byId, switchBiome, updateHud, openLexicon, garden, weeds, spawnDrop, setTool, spawnWeed, spawnMistletoe, setWeather, airTemp, buy, queueCard }
