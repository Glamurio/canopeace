import './engine/sprite.css'
import './play.css'
import catalog from './data/catalog.json'
import { makeTree, tickAll, loadFaces, hitAlpha, alphaMask, fitToBox, placeSprite, STATUS_ICON } from './engine/tree.js'
import { beatNow, grooveFrame } from './engine/beat.js'
import { BIOMES, BIOME_IDS, PLOT, ROUTE, WEATHER, skyAt, poolsFor, inPool, unit } from './engine/biomes.js'
import { backdropSVG } from './engine/backdrop.js'
import { play, playMusic, stopMusic, primeMusic, pauseMusic, resumeMusic, setMusicVolume, setSoundVolume, settings, store, musicCredits } from './engine/audio.js'
import { createFriends, FRIENDS, FRIEND_ENTRIES, newId } from './friends.js'
import { createTips } from './tips.js'
import { createPlagues, PESTS, PLAGUES } from './pests.js'
import worldMap from './data/world.json'
import renamed from './data/renamed.json'
import hotspots from '../public/art/cursors/hotspots.json'

await loadFaces()
const $ = (s, r = document) => r.querySelector(s)
const PEST_ENTRIES = PLAGUES.map((k) => ({ id: 'pest:' + k, role: 'pest', pest: PESTS[k], art: true, name: PESTS[k].name, sci: PESTS[k].sci, blurb: PESTS[k].blurb, img: `art/bugs/${k}-icon.png` }))
const byId = Object.fromEntries([...catalog, ...FRIEND_ENTRIES, ...PEST_ENTRIES].map((e) => [e.id, e]))
const SPROUT = byId['mystery-sprout'], ROOTBALL = byId['sapling']
const plantable = (b) => catalog.filter((e) => (e.role === 'entity' || e.role === 'shrub') && e.biome === b && e.art)
const WEEDS = catalog.filter((e) => e.role === 'weed')
const plantId = (id) => (byId[id] ? id : renamed[id] ?? id)          // saves from before the plants got their real names
const nameOf = (id) => byId[id]?.name ?? id

// ---------------- rules ----------------
export const RARITY = {
  common: { label: 'Common', color: '#9cda82', weight: 1, drop: 14, tip: 'Turns up often. Drops 10 sap every 14 seconds or so.' },
  uncommon: { label: 'Uncommon', color: '#6cc7f0', weight: 0.55, drop: 11, tip: 'Turns up now and then. Drops 30 sap every 11 seconds or so.' },
  rare: { label: 'Rare', color: '#c49bff', weight: 0.3, drop: 8.5, tip: 'Needs a very particular spot. Drops 60 sap every 8 to 9 seconds.' },
  legendary: { label: 'Legendary', color: '#ffc94d', weight: 0.12, drop: 6.5, tip: 'Hardly ever turns up. Drops 100 sap every 6 to 7 seconds.' },
}
const rarityOf = (e) => e.rarity ?? 'common'
/** a drop is always worth a tenth of what the tree costs */
const sapOf = (e) => (e.price ?? 100) / 10
const SEED_PRICE = 50, START_SAP = 100, SAP_PER_STOP = 50, SAP_VALUE = 10, STARTERS = 3, THIRSTY = 0.25, SEED_THIRSTY = 0.55, FIRST_DROP = 12
const DAY_SECONDS = 180
const SPROUT_STAGES = [0.75, 1.0], SPROUT_TIME = [22, 20]
const TREE_STAGES = [0.45, 0.56, 0.67, 0.78, 0.89, 1.0]
const treeStageTime = (e) => 22 + e.size * 16
const WEED_STAGES = [0.28, 0.5, 0.75, 1.0], WEED_STEP = 5, MAX_WEEDS = 14
const mulchCost = () => Math.max(1, 3 - friends.count('louse')), MULCH_SECONDS = DAY_SECONDS * 2
const FRESH = 25                                         // seconds after watering in which a heat wave does nothing
const WEATHER_ICON = { sun: 'heat', rain: 'rain', storm: 'storm', snow: 'snow', sandstorm: 'sandstorm' }
const WEATHER_TIP = { sun: 'Soil dries almost twice as fast. A plant you have just watered is safe for a while.', rain: 'Waters every plant.', storm: 'Rain, and lightning that can hit a tall tree.', snow: 'Piles up on the trees.', sandstorm: 'Wears down plants that stand in the open.' }
const WEATHER_NAME = { clear: 'Clear', sun: 'Heat', rain: 'Rain', storm: 'Storm', snow: 'Snow', sandstorm: 'Sandstorm' }

// ---------------- upgrades: bought with wood, for this run only ----------------
const UPGRADES = [
  { id: 'leafmulch', name: 'Leaf mulch', cost: 6, with: 'louse', icon: 'art/tools/mulch.png', text: 'Trees start dropping leaves and pine cones, and you get the mulch tool. Mulch keeps the soil wet and shields roots from sandstorms.' },
  { id: 'bigcan', name: 'Wide spout', cost: 8, icon: 'art/tools/watering-can.png', text: 'The watering can reaches every plant around it, not just the one under it.' },
  { id: 'chainsaw', name: 'Chainsaw', cost: 10, icon: 'art/tools/chainsaw.png', text: 'Clears a dead tree in one cut, not three.' },
  { id: 'thickglove', name: 'Thick glove', cost: 14, icon: 'art/tools/glove.png', text: 'Every swat counts double.' },
  { id: 'spraygun', name: 'Spray gun', cost: 25, icon: 'art/tools/spraygun.png', text: 'Knocks out every pest it touches in one puff, slugs in two. Hold the button to keep spraying.' },
]
// ---------------- experience: just playing unlocks new friends, for the next run ----------------
const XP = { sap: 0.1, discover: 15, plague: 20, goal: 80 }
const LEVELS = [80, 200, 360, 560, 800, 1100, 1450, 1850, 2300]        // experience for level 1, 2, 3 and so on
const levelOf = (xp) => LEVELS.filter((n) => xp >= n).length
const meta = { xp: store.get('xp', 0), unlocked: new Set(store.get('unlocks', [])), beaten: new Set(store.get('beaten', [])) }
const friendOpen = (id) => { const d = FRIENDS.find((f) => f.id === id); return !d.level || levelOf(meta.xp) >= d.level || meta.unlocked.has('friend:' + id) }
/** what a run is worth. paid = sap that an older version of the game already counted while playing */
const NO_TALLY = { species: 0, plagues: 0, paid: 0 }
function runXp({ earned, won, tally }) {
  const rows = [[`${Math.floor(earned).toLocaleString()} sap`, Math.floor(Math.max(0, earned - tally.paid) * XP.sap)], [`${tally.species} new species`, tally.species * XP.discover], [`${tally.plagues} ${tally.plagues === 1 ? 'plague' : 'plagues'} survived`, tally.plagues * XP.plague], ['Place finished', won ? XP.goal : 0]].filter((r) => r[1] > 0)
  return { rows, total: rows.reduce((a, r) => a + r[1], 0) }
}
/** some upgrades arrive together with a friend */
const shut = (u) => !!u.with && !has(u.id) && !has('friend:' + u.with)
/** upgrades of this run, and the friends that were unlocked when it started */
const has = (id) => (id.startsWith('friend:') ? state.pool.has(id.slice(7)) : state.upgrades.has(id))
// finishing a place opens the next one on the route (places unlocked with wood in older versions stay open)
const stop = (b) => ROUTE.findIndex((r) => r.id === b)
const goalOf = (b) => ROUTE[stop(b)].goal
/** every further stop starts with a bit more sap */
const startSap = (b) => START_SAP + SAP_PER_STOP * stop(b)
const biomeOpen = (b) => stop(b) === 0 || meta.beaten.has(ROUTE[stop(b) - 1].id) || meta.beaten.has(b) || meta.unlocked.has('biome:' + b)
function saveMeta() { store.set('unlocks', [...meta.unlocked]); store.set('beaten', [...meta.beaten]) }

const TOOLS = () => [
  { id: 'watering-can', key: '1', name: 'Watering can', img: 'art/tools/watering-can.png', tip: 'Hold the button and sweep over your plants to water them.' },
  { id: 'glove', key: '2', name: 'Glove', img: 'art/tools/glove.png', tip: 'Plucks weeds, pulls mistletoe and ivy, shakes off snow and swats pests. Turns into an axe over a dead tree.' },
  { id: 'trowel', key: '3', name: 'Trowel', img: 'art/tools/trowel.png', tip: 'Picks up a young tree or a weed so you can place it somewhere else.' },
  ...(has('leafmulch') ? [{ id: 'mulch', key: '4', name: 'Leaf mulch', img: 'art/tools/mulch.png', tip: `Fallen leaves and pine cones fill it up, ${mulchCost()} for one use. Halves water loss and keeps sandstorms out for two days.` }] : []),
  ...(has('spraygun') ? [{ id: 'spraygun', key: has('leafmulch') ? '5' : '4', name: 'Spray gun', img: 'art/tools/spraygun.png', tip: 'Knocks out every pest it touches. Hold the button to keep spraying.' }] : []),
]

// ---------------- run state ----------------
const state = {
  inRun: false, biome: 'forest', sap: START_SAP, leaves: 0, wood: 0, upgrades: new Set(), pool: new Set(), time: 0.1 * DAY_SECONDS, tool: 'watering-can',
  timeMode: 'auto', discovered: new Set(store.get('discovered', []).map((id) => (id.startsWith('friend:') ? 'friend:' + newId(id.slice(7)) : plantId(id)))),
  garden: [], weeds: [], drops: [], falling: [], friends: [], ivyIn: 55, weather: { kind: 'clear', left: 30 }, weedIn: 30, mistIn: 80, lightningIn: 12, lucky: 0, earned: 0, won: false, plague: null, plagueIn: 40, plagues: 0, tally: { ...NO_TALLY }, spraying: false,
  pauses: new Set(['mainmenu']), pouring: false, pools: [],
}
const paused = () => state.pauses.size > 0
function pause(why) { state.pauses.add(why); $('#tip').hidden = true; if (why === 'menu') pauseMusic(); stopPouring() }
function unpause(why) { state.pauses.delete(why); if (why === 'menu') resumeMusic() }
// Z is the length everything in the garden is measured in, UI the size of header and tools, PZ the size of windows
let W, H, Z, UI, PZ, HUD_H, SIDE, tall
function measure() {
  const fit = (lo, v, hi) => Math.min(hi, Math.max(lo, v)), px = (k, v) => document.documentElement.style.setProperty(k, v)
  W = innerWidth; H = innerHeight; Z = unit(W, H); tall = W / H < 0.85
  UI = tall ? fit(0.5, W / 640, 2) : fit(0.5, Math.min(W / 1700, H / 940), 2.8)
  PZ = tall ? fit(0.62, Math.min(W / 600, H / 900), 2) : fit(0.72, Math.min(W / 1250, H / 900), 2.6)
  const hud = tall ? 292 : 200; HUD_H = Math.round(hud * UI); SIDE = Math.round((tall ? 60 : 175) * UI)      // SIDE = dead space on both sides, clear of the tools
  px('--ui', UI); px('--pz', PZ); px('--hud', hud + 'px'); px('--uw', W / UI + 'px'); px('--pw', W / PZ + 'px'); px('--ph', H / PZ + 'px')
  document.querySelector('#game').classList.toggle('tall', tall)
}
measure()
const pointer = { x: -999, y: -999 }
const garden = () => state.garden, weeds = () => state.weeds

const phaseOfDay = () => (state.timeMode === 'day' ? 0.3 : state.timeMode === 'night' ? 0.78 : (state.time / DAY_SECONDS) % 1)
const dayNo = () => Math.floor(state.time / DAY_SECONDS) + 1
const isNight = () => skyAt(phaseOfDay()).night > 0.5

// ---------------- layout ----------------
const world = $('#world'), fx = $('#fx')
const xMin = () => SIDE / W, xMax = () => 1 - SIDE / W
const clampX = (x) => Math.min(xMax(), Math.max(xMin(), x))
const depth = (y) => 0.8 + 0.2 * (y - PLOT.top) / (PLOT.bottom - PLOT.top)
const scaleOf = (g) => (g.kind === 'seed' ? SPROUT_STAGES[g.stage] : g.kind === 'tree' ? TREE_STAGES[g.stage] : WEED_STAGES[g.stage])
/** status icons live in a layer above every sprite, and always end above the eyes of their own tree */
function placeStatus(t, left, top, kk, carried) {
  const e = t.entry, pad = e.idle.pad, b = e.bbox, h = Math.round(Math.max(24, Z * 0.055)), faces = e.faces ?? []
  const eye = Math.min(...faces.map((f) => f.cy - f.eyeSpan * 0.32), b[1] + (b[3] - b[1]) * 0.35)
  if (t.status.parentNode !== world) world.append(t.status)
  Object.assign(t.status.style, { height: h + 'px', left: Math.round(left + (b[0] + (b[2] - b[0]) * 0.72 + pad) * kk) + 'px', top: Math.round(Math.min(top + (b[1] + pad) * kk - h * 0.55, top + (eye + pad) * kk - h - 6)) + 'px', right: 'auto', zIndex: carried ? 5001 : 4000 })
}
function placeAt(t, x, y, scale, z) {
  const e = t.entry, N = e.idle.frame, pad = e.idle.pad, b = e.bbox
  const k = (e.size * Z * 0.3 * depth(y) * scale) / (b[3] - b[1])
  const w = placeSprite(t, { width: N * k, left: 0, top: 0 }), kk = w / N
  placeSprite(t, { width: w, left: x * W - (e.baseX + pad) * kk, top: y * H - (b[3] + pad) * kk })
  t.el.style.zIndex = z ?? Math.round(y * 1000)
  placeStatus(t, x * W - (e.baseX + pad) * kk, y * H - (b[3] + pad) * kk, kk, z === 5000)
  return { rect: { x: x * W - (e.baseX + pad) * kk, y: y * H - (b[3] + pad) * kk, w }, box: { x0: x * W - (e.baseX - b[0]) * kk, x1: x * W + (b[2] - e.baseX) * kk, y0: y * H - (b[3] - b[1]) * kk, y1: y * H } }
}
function layout(g) {
  const r = placeAt(g.t, g.x, g.y, scaleOf(g), g.carried ? 5000 : undefined)
  g.rect = r.rect; g.box = r.box
  if (g.mulchEl) {
    const w = (g.box.x1 - g.box.x0) * 0.55, h = w * 0.22
    Object.assign(g.mulchEl.style, { left: Math.round(g.x * W - w / 2) + 'px', top: Math.round(g.y * H - h * 0.6) + 'px', width: Math.round(w) + 'px', height: Math.round(h) + 'px', zIndex: Math.round(g.y * 1000) - 1, display: g.carried ? 'none' : '' })
  }
  if (g.ivy) placeIvy(g)
  if (g.morph?.sil) placeAt(g.morph.sil, g.x, g.y, TREE_STAGES[0])
}
function relayout() {
  const w0 = W, h0 = H; measure()
  const scene = backdropSVG(state.biome, W, H); $('#backdrop').innerHTML = scene.svg
  world.querySelectorAll('.decor').forEach((d) => d.remove())
  for (const p of scene.props) {                          // rocks, grass and ferns stand between the plants, sorted by where they touch the ground
    const w = Math.ceil(p.w * 1.15), h = Math.ceil(p.h + p.w * 0.12)
    world.insertAdjacentHTML('beforeend', `<svg class="decor" width="${w}" height="${h}" style="left:${Math.round(p.x - w / 2)}px;top:${Math.round(p.y - p.h)}px;z-index:${Math.round(p.y / H * 1000)}"><ellipse cx="${w / 2}" cy="${p.h}" rx="${p.w * 0.56}" ry="${p.w * 0.09}" fill="${p.shade}" opacity=".22"/><use href="#${p.use}" x="${(w - p.w) / 2}" y="0" width="${p.w}" height="${p.h}"/></svg>`)
  }
  for (const o of state.drops) { o.x *= W / w0; o.y *= H / h0; o.floor *= H / h0 }
  state.pools = poolsFor(state.biome, W, H, SIDE)
  for (const g of [...garden(), ...weeds()]) layout(g)
  friends.relayout()
  const st = $('#stars'); st.innerHTML = ''
  for (let i = 0; i < 40; i++) { const s = document.createElement('i'); s.style.left = Math.random() * 100 + '%'; s.style.top = Math.random() * PLOT.grass * 70 + '%'; st.append(s) }
  const c = $('#weather'); c.width = W; c.height = H
  fitShop()
}
addEventListener('resize', relayout)

function phaseFor(x, y, self) {
  let near = null, dmin = Infinity
  for (const o of [...garden(), ...weeds()]) { if (o === self || !o.t) continue; const d = Math.hypot(o.x - x, (o.y - y) * (H / W)); if (d < dmin) { dmin = d; near = o } }
  return near ? 1 - near.t.phase : 0
}
const dist = (a, b) => Math.hypot((a.x - b.x) * W, (a.y - b.y) * H * 2.2) / (Z * 1.78)          // 1 = the width of a wide screen
const wet = (o) => inPool(state.pools, o.x * W, o.y * H)
function pickSpot(near, spread = 0.14) {
  let best = null, bd = -1
  for (let i = 0; i < 40; i++) {
    const c = near ? { x: clampX(near.x + (Math.random() - 0.5) * spread), y: Math.min(PLOT.bottom, Math.max(PLOT.top, near.y + (Math.random() - 0.5) * spread * 0.55)) }
      : { x: xMin() + Math.random() * (xMax() - xMin()), y: PLOT.top + Math.random() * (PLOT.bottom - PLOT.top) }
    const d = Math.min(1, ...[...garden(), ...weeds(), ...state.falling].map((o) => dist(o, c)))
    if (near && d < 0.03) continue
    if (d > bd) { bd = d; best = c }
    if (!near && d > 0.12 && i > 12) break
  }
  return best ?? { x: 0.5, y: (PLOT.top + PLOT.bottom) / 2 }
}

// ---------------- ecology gates: a species only ever sprouts where its need is met ----------------
const R_NEAR = 0.13
function neighbours(g, r = R_NEAR) { return garden().filter((o) => o !== g && o.kind === 'tree' && dist(o, g) < r) }
const ECO = {
  common: { label: 'Anywhere', tip: 'Sprouts anywhere in its biome.' },
  rare: { label: 'Elusive', tip: 'No special needs, it just turns up very rarely.' },
  pioneer: { label: 'Pioneer', tip: 'Always the first to grow. Everything else waits until three trees or shrubs are standing. After that, pioneers only sprout on open ground with no trees nearby.' },
  shade: { label: 'Shade', tip: 'Only sprouts under the canopy of a big, grown tree.' },
  alone: { label: 'Loner', tip: 'Only sprouts with lots of empty space around it.' },
  host: { label: 'Climber', tip: 'Only sprouts right next to a big host tree it can climb.' },
  near: { label: 'Companion', tip: 'Only sprouts right next to one particular kind of tree.' },
  age: { label: 'Ancient', tip: 'Never grows from a seed. A particular tree has to grow very old first.' },
  water: { label: 'Water', tip: 'Only sprouts in standing water.' },
  bank: { label: 'Waterside', tip: 'Only sprouts on the wet ground right beside a pool.' },
}
const ecoKey = (e) => (e.eco ?? 'common').split(':')[0]
function ecoMet(e, g) {
  const tag = e.eco ?? 'common', inWater = wet(g)
  if (tag === 'water') return inWater
  if (inWater) return false
  if (tag === 'bank') return inPool(state.pools, g.x * W, g.y * H, 1.9)
  if (tag.startsWith('age:')) return false
  if (tag === 'pioneer') return neighbours(g).length === 0
  if (tag === 'shade') return neighbours(g).some((o) => o.stage >= 4 && o.entry.size >= 0.9)
  if (tag === 'alone') return neighbours(g, R_NEAR * 1.6).length === 0
  if (tag === 'host') return neighbours(g, R_NEAR * 0.8).some((o) => o.entry.size >= 0.9 && o.stage >= 3)
  if (tag.startsWith('near:')) return neighbours(g).some((o) => o.entry.id === tag.slice(5))
  return true
}
/** nothing else grows until the first few plants are standing */
const settled = () => garden().filter((g) => g.kind === 'tree' && g.t.expr !== 'dead').length >= STARTERS
const isPioneer = (e) => ecoKey(e) === 'pioneer'
function pioneerPool(g) {
  const all = plantable(state.biome).filter((e) => isPioneer(e) && !wet(g)), low = all.filter((e) => e.role === 'shrub')
  return low.length && !garden().some((o) => o !== g && o.kind === 'tree' && o.t.expr !== 'dead') ? low : all           // a shrub comes first of all
}
const WHY = {
  pioneer: 'It found open ground with no trees around.', shade: 'It sprouted under the canopy of a big tree.', alone: 'It had lots of space to itself.',
  host: 'It found a big host tree to climb.', water: 'It took root in standing water.', bank: 'It found wet ground beside a pool.', common: 'A common tree around here.', rare: 'A rare find.',
}
function rollSpecies(g) {
  const luck = state.lucky > 0
  const first = settled() ? [] : pioneerPool(g)
  const pool = (first.length ? first : plantable(state.biome).filter((e) => ecoMet(e, g))).map((e) => {
    const r = rarityOf(e)
    return { e, w: RARITY[r].weight * (luck && (r === 'rare' || r === 'legendary') ? 3 : 1), why: (e.eco ?? '').startsWith('near:') ? `It sprouted next to a ${nameOf(e.eco.slice(5))}.` : WHY[e.eco ?? 'common'] }
  })
  if (!pool.length) return null
  if (luck) state.lucky--
  let r = Math.random() * pool.reduce((s, p) => s + p.w, 0)
  for (const p of pool) if ((r -= p.w) <= 0) return p
  return pool[0]
}

// ---------------- plants ----------------
function newPlant(kind, target, x, y) {
  const g = { x, y, kind, target, stage: 0, stageIn: kind === 'seed' ? SPROUT_TIME[0] : treeStageTime(target), water: 0.55, watered: false, hp: 60,
    blushUntil: 0, mulchUntil: 0, dropIn: FIRST_DROP, leafIn: 20, coneIn: 25, age: 0, chops: 0, mist: false, snow: 0, ivy: 0 }
  g.entry = kind === 'seed' ? SPROUT : target
  g.t = makeTree(g.entry, { phase: phaseFor(x, y) })
  world.append(g.t.el); garden().push(g); layout(g); alphaMask(g.entry)
  return g
}
function swapSprite(g, e) {
  const phase = g.t.phase, old = g.t
  g.entry = e; g.t = makeTree(e, { phase }); world.append(g.t.el); old.destroy(); layout(g); alphaMask(e)
  if (g.mist) g.t.setMistletoe(true)
  if (g.ivy) placeIvy(g)
}
function discover(e) {
  if (state.discovered.has(e.id)) return
  state.discovered.add(e.id); store.set('discovered', [...state.discovered])
  if (state.inRun) state.tally.species++
  queueCard(e, true); renderShop()
}
function blush(g, secs = 1.8) { g.blushUntil = state.time + secs }
/** snow on a branch, 0 to 3; Alpine only */
function setSnow(g, v) { g.snow = v; g.t.setSnow(v < 0.2 ? 0 : Math.min(3, 1 + Math.floor(v * 2.99))) }
/** ivy climbs the bark on both sides of the trunk, so the face stays free */
const IVY_BIOMES = ['forest', 'orchard', 'swamp', 'zen']
const IVY_STAGES = [0.4, 0.7, 1]
function placeIvy(g) {
  const e = g.entry, B = e.perch?.bark; if (!B) return
  const N = e.idle.frame, pad = e.idle.pad, tall = Math.min(300, Math.max(150, (B[3] - B[2]) * 0.95)) * IVY_STAGES[g.ivy - 1], pc = (v) => v / N * 100 + '%'
  if (!g.t.ivyEl) { g.t.ivyEl = document.createElement('div'); g.t.ivyEl.className = 'ivy'; g.t.ivyEl.innerHTML = '<img src="art/weeds/ivy-l.png" data-bop="x" alt=""><img src="art/weeds/ivy-r.png" data-bop="x" alt="">'; g.t.body.after(g.t.ivyEl) }
  const [l, r] = g.t.ivyEl.children, wl = tall * 155 / 430, wr = tall * 184 / 512
  Object.assign(l.style, { left: pc(B[0] + pad - wl * 0.62), top: pc(B[3] + pad - tall - 4), height: pc(tall) }); Object.assign(r.style, { left: pc(B[1] + pad - wr * 0.42), top: pc(B[3] + pad - tall - 4), height: pc(tall) })
}
function spawnIvy() {
  const hosts = garden().filter((g) => g.kind === 'tree' && g.stage >= 1 && !g.ivy && g.entry.perch && g.t.expr !== 'dead' && !g.carried && !g.morph)
  if (!hosts.length || garden().filter((g) => g.ivy).length > 3) return
  const g = hosts[Math.floor(Math.random() * hosts.length)]; g.ivy = 1; g.ivyIn = 12; placeIvy(g); play('weed.spawn')
}
const smothered = (g) => g.ivy > 0 && g.stage < 4
function shakeSnow(g) {
  const v = g.snow; setSnow(g, 0); g.snapIn = null; g.water = Math.min(1, g.water + v * 0.6); g.watered = true
  play('snow.shake'); blush(g); floatText(pointer.x, pointer.y, 'It melts and waters the roots', '#d9f5ff')
  const el = g.t.el; el.style.translate = '6px 0'; setTimeout(() => { el.style.translate = '-5px 0' }, 70); setTimeout(() => { el.style.translate = '' }, 150)
  for (let i = 0; i < 12; i++) {
    const f = document.createElement('i'); f.className = 'flake'; fx.append(f)
    Object.assign(f.style, { left: g.box.x0 + Math.random() * (g.box.x1 - g.box.x0) + 'px', top: g.box.y0 + Math.random() * (g.box.y1 - g.box.y0) * 0.4 + 'px' })
    requestAnimationFrame(() => requestAnimationFrame(() => { f.style.transform = `translateY(${(g.box.y1 - g.box.y0) * 0.6}px)`; f.style.opacity = 0 })); setTimeout(() => f.remove(), 700)
  }
}
/** a grown tree next to it, or mulch on its roots, keeps a sandstorm out */
const sheltered = (g) => g.mulchUntil > state.time || neighbours(g, R_NEAR * 1.3).some((o) => o.stage >= 4 && o.t.expr !== 'dead')
function killPlant(g) { g.hp = 0; g.t.setExpr('dead'); g.t.setStatus([]); play('tree.die', 1, 120) }
function removePlant(g) { state.garden = garden().filter((x) => x !== g); if (hovered === g) setHover(null); g.mulchEl?.remove() }

// ---- Pokemon-style morph ----
const FLICKER = [0.22, 0.4, 0.55, 0.67, 0.77, 0.85, 0.92, 0.98, 1.03, 1.08, 1.12]
const FLASH_AT = 1.16, REVEAL_AT = 1.3
function startMorph(g) {
  const p = rollSpecies(g)                               // the species is locked in right now
  if (!p) {                                              // nothing in this biome can live here
    g.hp = 0; g.t.setExpr('dead'); g.t.setStatus([]); play('tree.die')
    floatText(g.x * W, g.y * H - H * 0.1, 'Nothing could take root here', '#fff'); return
  }
  g.morph = { t: 0, e: p.e, i: 0, flash: false }
  g.t.setSilhouette(true)
  const sil = makeTree(p.e, { phase: g.t.phase, silhouette: true })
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
  discover(m.e)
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
  if (plagues.active()) { play('ui.denied'); return floatText(W / 2, HUD_H + Z * 0.2, 'Not during a plague', '#fff', true) }
  if (kind === 'tree' && !isPioneer(target) && !settled()) { play('ui.denied'); return floatText(W / 2, HUD_H + Z * 0.2, `Grow ${STARTERS} pioneers first`, '#fff', true) }
  if (state.sap < price) return play('ui.denied')
  state.sap -= price; updateHud(); play(kind === 'seed' ? 'seed.buy' : 'ui.buy')
  let spot = pickSpot(); for (let i = 0; i < 30 && !settled() && wet(spot); i++) spot = pickSpot()          // pioneers need dry feet
  const t = makeTree(ROOTBALL); t.el.classList.add('falling'); fx.append(t.el)
  const w = placeSprite(t, { width: Z * 0.09, left: spot.x * W - Z * 0.045, top: -Z * 0.1 })
  state.falling.push({ kind, target, x: spot.x, y: spot.y, py: -w, vy: 0, t, size: w })
}
function land(f) {
  f.t.destroy(); state.falling = state.falling.filter((o) => o !== f)
  newPlant(f.kind, f.target, f.x, f.y); play('plant.seedDrop')
}

// ---------------- carrying (trowel) ----------------
const plotY = (py) => Math.min(PLOT.bottom, Math.max(PLOT.top, py / H))
const canDrop = () => pointer.y / H > PLOT.top - 0.06 && pointer.x > SIDE && pointer.x < W - SIDE && !document.elementFromPoint(pointer.x, pointer.y)?.closest('#hud, #tools, #hint, #goal, .modal')
let carry = null
function startCarry(g) {
  if (g.roll) { g.x = clampX(g.x); stopRoll(g) }
  carry = { g, from: { x: g.x, y: g.y } }; g.carried = true; g.t.el.classList.add('carried'); play('tool.trowel')
  $('#game').classList.add('carrying'); followCarry()
}
function followCarry() {
  if (!carry) return
  const g = carry.g; g.x = clampX(pointer.x / W); g.y = plotY(pointer.y); layout(g)
  g.t.el.classList.toggle('invalid', !canDrop())
}
function placeCarry() {
  if (!carry || !canDrop()) return false
  const g = carry.g; carry = null; $('#game').classList.remove('carrying')
  g.carried = false; g.t.el.classList.remove('carried', 'invalid'); g.t.phase = phaseFor(g.x, g.y, g); layout(g); play('plant.seedDrop')
  return true
}
function cancelCarry() {
  if (!carry) return
  const { g, from } = carry; carry = null; $('#game').classList.remove('carrying')
  g.x = from.x; g.y = from.y; g.carried = false; g.t.el.classList.remove('carried', 'invalid'); layout(g)
  play('carry.cancel')
}

// ---------------- tools ----------------
const movable = (g) => g.kind === 'weed' || (!g.morph && g.t.expr !== 'dead' && !(g.kind === 'tree' && g.stage >= TREE_STAGES.length - 1))
function useTool(g) {
  const tool = state.tool
  if (tool === 'trowel') {
    if (!movable(g)) { play('ui.denied'); return floatText(pointer.x, pointer.y, g.t.expr === 'dead' ? 'Clear it with the glove' : 'Too big to move', '#fff') }
    return startCarry(g)
  }
  if (g.kind === 'weed') { if (tool === 'glove') pluckWeed(g); return }
  if (g.morph) return
  if (tool === 'spraygun') return
  if (tool === 'glove') {
    if (g.t.expr === 'dead') return chopAt(g, g.kind === 'seed' || has('chainsaw') ? 'chainsaw' : 'axe')
    if (g.snow >= 0.2) return shakeSnow(g)
    if (g.ivy) { g.ivy = 0; g.t.ivyEl?.remove(); g.t.ivyEl = null; play('tool.glove'); play('weed.pull', 0.7); blush(g); return discover(byId.ivy) }
    if (g.mist) { g.mist = false; g.t.setMistletoe(false); play('tool.glove'); play('mistletoe.prune', 0.6); blush(g); discover(byId.mistletoe) }
    return
  }
  if (g.t.expr === 'dead') { play('ui.denied'); return floatText(pointer.x, pointer.y, 'Clear it with the glove', '#fff') }
  if (tool === 'mulch') {
    if (state.leaves < mulchCost()) { play('ui.denied'); return floatText(pointer.x, pointer.y, 'Collect more leaves first', '#fff') }
    state.leaves -= mulchCost(); updateHud()
    g.mulchUntil = state.time + MULCH_SECONDS; blush(g); play('tree.mulch')
    if (!g.mulchEl) { g.mulchEl = document.createElement('div'); g.mulchEl.className = 'mulch'; world.append(g.mulchEl) }
    layout(g); return
  }
  waterTree(g, 0)
}
function waterTree(g, amount) {
  if (g.morph || g.t.expr === 'dead' || g.kind === 'weed') return
  // the first drop counts at once: the soil is wet, the icon goes and you hear it. Kept under the can, it splashes on every second or so
  const first = g.pourId !== state.pourId || g.water < SEED_THIRSTY || state.time > (g.splashIn ?? 0)
  g.water = first ? Math.min(1, Math.max(0.8, g.water + 0.5)) : Math.min(1, g.water + amount); g.watered = true; g.freshUntil = state.time + FRESH
  if (first) { g.pourId = state.pourId; g.splashIn = state.time + 1.1; blush(g); play('tree.water', 0.6); play('tree.blush', 0.4); bits('water', g) }
}
function chopAt(g, tool) {
  if (tool === 'axe' && ++g.chops < 3) {
    const el = g.t.el, dir = pointer.x < g.x * W ? 1 : -1
    el.style.translate = `${dir * 5}px 0`; setTimeout(() => { el.style.translate = `${-dir * 2}px 0` }, 70); setTimeout(() => { el.style.translate = '' }, 140)
    play('tool.chop'); return
  }
  play(has('chainsaw') ? 'tool.chainsaw' : 'tool.chop')
  fell(g, pointer.x < g.x * W ? 1 : -1)
}
function fell(g, dir) {
  removePlant(g)
  const grown = g.kind === 'tree' ? TREE_STAGES[g.stage] * g.entry.size : 0
  const logs = g.kind === 'tree' ? Math.max(1, Math.min(6, Math.round(grown * 5))) : 0
  const woodEach = 1 + friends.count('stag')
  const e = g.t.entry, N = e.idle.frame, el = g.t.el
  el.style.transformOrigin = `${((e.baseX + e.idle.pad) / N) * 100}% ${((e.bbox[3] + e.idle.pad) / N) * 100}%`
  el.classList.add('felling'); g.t.frozen = true
  requestAnimationFrame(() => { el.style.transform = `rotate(${dir * 84}deg)` })
  setTimeout(() => play('tree.fell', 0.8), 450)
  setTimeout(() => { el.style.opacity = '0' }, 650)
  setTimeout(() => g.t.destroy(), 1100)
  const len = g.box.y1 - g.box.y0
  setTimeout(() => {
    for (let i = 0; i < logs; i++) spawnDrop('wood', g.x * W + dir * len * (0.25 + 0.6 * (i + 0.5) / logs), g.y * H - H * 0.02, g.y * H + H * (Math.random() * 0.02), woodEach)
  }, 520)
}
const FIGHT = ['glove', 'spraygun']                       // the only tools that work during a plague
function setTool(id) {
  const t = TOOLS().find((x) => x.id === id); if (!t) return
  if (plagues.active() && !FIGHT.includes(id)) return play('ui.denied')
  if (carry) cancelCarry()
  state.tool = id; play('tool.switch')
  stopPouring(); document.querySelectorAll('#tools button').forEach((b) => b.classList.toggle('on', b.dataset.tool === id))
  if (hovered) setHover(hovered, true)
}
// the tool in your hand is drawn by the game (not the browser), so it can bop like every other icon
const cursorEl = $('#cursor'), cursorImg = $('#cursor img')
const cursorK = () => Math.max(0.6, UI)
let cursorKey = '', overField = false
const cursorSrc = (id) => (id === 'glove' && plagues.active() ? 'art/cursors/angry/glove-2x.png' : `art/cursors/${id}-2x.png`)
const cursorImgs = Object.keys(hotspots).map((k) => { const i = new Image(); i.src = `art/cursors/${k}-2x.png`; return i })
function drawCursor() {
  const on = overField && state.inRun && !paused() && !carry
  const id = state.pouring && state.tool === 'watering-can' ? 'watering-can-pour' : chopping() ? (has('chainsaw') ? 'chainsaw' : 'axe') : state.tool, key = on ? cursorSrc(id) + '@' + cursorK() : ''
  if (key !== cursorKey) {
    cursorKey = key; cursorEl.hidden = !on; $('#game').classList.toggle('tooling', on)
    if (on) { cursorImg.src = cursorSrc(id); const s = cursorImgs[Object.keys(hotspots).indexOf(id)]; if (s.naturalWidth) { cursorImg.style.width = s.naturalWidth / 2 * cursorK() + 'px'; cursorImg.style.height = s.naturalHeight / 2 * cursorK() + 'px' } }
  }
  if (on) cursorEl.style.transform = `translate(${pointer.x - hotspots[id][0] * cursorK()}px, ${pointer.y - hotspots[id][1] * cursorK()}px)`
}
document.documentElement.addEventListener('pointerleave', () => { overField = false })
function renderTools() {
  const box = $('#tools'); box.innerHTML = ''
  for (const t of TOOLS()) {
    const b = document.createElement('button'); b.dataset.tool = t.id; b.dataset.tip = `${t.name} (key ${t.key}). ${t.tip}`
    b.className = (state.tool === t.id ? 'on' : '') + (plagues.active() && !FIGHT.includes(t.id) ? ' barred' : '')
    b.innerHTML = `<img src="${plagues.active() && t.id !== 'spraygun' ? t.img.replace('/tools/', '/tools/angry/') : t.img}" alt="${t.name}"><span class="key">${t.key}</span>${t.id === 'mulch' ? '<span class="uses">0</span>' : ''}`
    b.onclick = () => setTool(t.id)
    box.append(b)
  }
  updateHud()
  if (!TOOLS().some((t) => t.id === state.tool)) setTool('watering-can')
}
addEventListener('keydown', (e) => { const t = TOOLS().find((x) => x.key === e.key); if (t && state.inRun && !paused()) setTool(t.id) })

// ---------------- picking ----------------
const targetable = (g) => {
  if (g.morph) return false
  if (state.tool === 'trowel') return movable(g)
  if (g.kind === 'weed') return state.tool === 'glove'
  if (state.tool === 'glove') return g.t.expr === 'dead' || g.mist || g.ivy || g.snow >= 0.2
  if (state.tool === 'spraygun') return false
  return true
}
function plantsAt(px, py) {
  return [...garden(), ...weeds()].filter((g) => {
    if (!g.rect || g.carried) return false
    const u = (px - g.rect.x) / g.rect.w, v = (py - g.rect.y) / g.rect.w
    return u >= 0 && u <= 1 && v >= 0 && v <= 1 && hitAlpha(g.t.entry, u, v)
  }).sort((a, b) => b.y - a.y)
}
let hovered = null, lastClick = { x: -99, y: -99, t: 0, i: 0 }
const chopping = () => state.tool === 'glove' && hovered?.t.expr === 'dead' && !plagues.active()
function setHover(g, force) {
  if (g && !targetable(g)) g = null
  if (hovered === g && !force) return
  hovered?.t.el.classList.remove('hover', 'chop')
  hovered = g
  if (g) { g.t.el.classList.add('hover'); g.t.el.classList.toggle('chop', chopping()) }
}
/** right click looks up whatever is under the pointer */
function lookUp(ev) {
  if (!state.inRun || paused() || plagues.active() || ev.target.closest('#hud, #tools, #hint, #goal, .modal')) return
  const f = friends.at(ev.clientX, ev.clientY), g = plantsAt(ev.clientX, ev.clientY)[0]
  if (f) return queueCard(byId['friend:' + f.id], false)
  if (g && g.kind !== 'seed' && !g.morph) queueCard(g.entry, false)
}
function stopPouring() { state.spraying = false; if (!state.pouring) return; state.pouring = false; $('#game').classList.remove('pouring') }
addEventListener('contextmenu', (e) => e.preventDefault())
$('#game').addEventListener('pointermove', (ev) => {
  pointer.x = ev.clientX; pointer.y = ev.clientY
  overField = ev.pointerType !== 'touch' && !ev.target.closest('#hud, #tools, #hint, #goal, .modal, .screen'); drawCursor()
  showTip(ev)
  if (carry) return followCarry()
  if (!state.inRun || paused() || ev.target.closest('#hud, #tools, #hint, #goal, .modal')) return setHover(null)
  setHover(plagues.active() ? null : plantsAt(ev.clientX, ev.clientY)[0] ?? null)
})
$('#game').addEventListener('pointerdown', (ev) => {
  pointer.x = ev.clientX; pointer.y = ev.clientY
  if (ev.button === 2) { if (carry) cancelCarry(); else lookUp(ev); return }
  if (ev.button !== 0) return
  if (carry) { if (!ev.target.closest('#hud, #tools, #hint, #goal, .modal')) placeCarry(); return }
  if (!state.inRun || paused() || ev.target.closest('#hud, #tools, #hint, #goal, .modal')) return
  if (plagues.active()) {
    if (state.tool === 'glove') return plagues.swat(pointer.x, pointer.y)
    if (state.tool === 'spraygun') { state.spraying = true; return plagues.spray(pointer.x, pointer.y) }
    play('ui.denied'); return floatText(pointer.x, pointer.y, 'Swat the pests first', '#fff')
  }
  if (state.tool === 'spraygun') { state.spraying = true; return plagues.spray(pointer.x, pointer.y) }
  if (state.tool === 'watering-can') { state.pouring = true; state.pourId = (state.pourId ?? 0) + 1; $('#game').classList.add('pouring') }
  const hits = plantsAt(ev.clientX, ev.clientY).filter(targetable); if (!hits.length) return
  const again = Math.hypot(ev.clientX - lastClick.x, ev.clientY - lastClick.y) < 10 && performance.now() - lastClick.t < 600
  const i = again ? (lastClick.i + 1) % hits.length : 0
  lastClick = { x: ev.clientX, y: ev.clientY, t: performance.now(), i }
  setHover(hits[i]); useTool(hits[i])
})
addEventListener('pointerup', stopPouring)
addEventListener('blur', stopPouring)

// ---------------- weeds: start tiny, grow fast, spread once grown ----------------
const R_WEED = 0.1, DRY = ['desert', 'savannah']
function rollWeed() {
  if (DRY.includes(state.biome) && Math.random() < 0.4) return byId.tumbleweed
  const r = Math.random()
  if (r < 0.25) return byId.dandelion
  if (r < 0.45) return byId.thistle
  if (r < 0.7) return Math.random() < 1 / 12 ? byId.clover4 : byId.clover
  if (r < 0.85) return byId.mugwort
  return byId.nettle
}
function spawnWeed(e, spot) {
  if (weeds().length >= MAX_WEEDS) return
  if (!spot) {
    const young = garden().filter((g) => !g.morph && (g.kind === 'seed' || g.stage < 3))
    spot = pickSpot(young.length && Math.random() < 0.6 ? young[Math.floor(Math.random() * young.length)] : null)
  }
  if (wet(spot)) return
  e ??= rollWeed()
  if (e.id === 'tumbleweed') return rollIn(e, spot)
  addWeed(e, spot); play('weed.spawn')
}
/** a tumbleweed comes in from the side, bounces along and plops down */
function rollIn(e, spot) {
  const dir = Math.random() < 0.5 ? 1 : -1, from = dir > 0 ? -0.08 : 1.08
  const w = addWeed(e, { x: from, y: spot.y }, { stage: WEED_STAGES.length - 1, spreadIn: 45 + Math.random() * 20 })
  w.roll = { from, to: spot.x, t: 0, secs: Math.max(1.6, Math.abs(spot.x - from) / 0.16) }; w.t.frozen = true
}
function stepRoll(w, dt) {
  const r = w.roll; r.t = Math.min(1, r.t + dt / r.secs)
  const go = 1 - (1 - r.t) ** 1.6, hop = Math.abs(Math.sin(go * Math.abs(r.to - r.from) * 22)) * (1 - r.t * 0.85)
  w.x = r.from + (r.to - r.from) * go; layout(w)
  const b = w.entry.bbox, N = w.entry.idle.frame, p = w.entry.idle.pad, s = w.t.el.style
  s.transformOrigin = `${((b[0] + b[2]) / 2 + p) / N * 100}% ${((b[1] + b[3]) / 2 + p) / N * 100}%`
  s.transform = `translateY(${-hop * H * 0.05}px) rotate(${(w.x - r.to) * W / ((w.box.x1 - w.box.x0) / 2)}rad)`
  if (r.t >= 1) { stopRoll(w); play('weed.spawn') }
}
function stopRoll(w) { if (!w.roll) return; w.roll = null; w.t.frozen = false; w.t.el.style.transform = ''; w.t.el.style.transformOrigin = '' }
function addWeed(e, spot, more) {
  const w = { kind: 'weed', entry: e, x: spot.x, y: spot.y, stage: 0, stageIn: WEED_STEP, spreadIn: 26 + Math.random() * 10, ...more }
  w.t = makeTree(e, { phase: phaseFor(spot.x, spot.y) })
  world.append(w.t.el); weeds().push(w); layout(w); alphaMask(e); return w
}
/** eaten by a goose or a slug: gone, but nothing learned */
function eatWeed(w) { stopRoll(w); state.weeds = weeds().filter((x) => x !== w); if (hovered === w) setHover(null); w.t.el.classList.add('pulled'); setTimeout(() => w.t.destroy(), 420) }
function pluckWeed(w) {
  stopRoll(w)
  discover(w.entry)
  state.weeds = weeds().filter((x) => x !== w); if (hovered === w) setHover(null)
  w.t.el.classList.add('pulled'); setTimeout(() => w.t.destroy(), 420)
  play('tool.glove'); play('weed.pull', 0.7)
  if (w.entry.id === 'clover4' && w.stage >= WEED_STAGES.length - 1) {
    play('clover.lucky'); state.lucky += 3
    for (let i = 0; i < 5; i++) spawnDrop('sap', w.x * W + (i - 2) * H * 0.04, w.y * H - H * 0.05, w.y * H + H * 0.01 * i, SAP_VALUE)
    floatText(w.x * W, w.y * H - H * 0.12, 'Lucky. Rare finds are likelier for 3 seeds', '#ffe27a')
  }
}
const blockedByWeed = (g) => (g.kind === 'seed' || g.stage < 3) && weeds().some((w) => w.stage >= 1 && !w.roll && dist(w, g) < R_WEED)
function spawnMistletoe() {
  const hosts = garden().filter((g) => g.kind === 'tree' && g.stage >= 3 && !g.mist && g.entry.mist && g.t.expr !== 'dead' && !g.carried)
  if (!hosts.length) return
  const g = hosts[Math.floor(Math.random() * hosts.length)]
  g.mist = true; g.t.setMistletoe(true); play('weed.spawn')
}

// ---------------- drops: collected by moving the cursor over them ----------------
const DROP = {
  sap: { img: 'art/ui/sap.png', to: '#sap', sound: 'drop.collectSap', size: 0.05 },
  wood: { img: 'art/icons/wood.png', to: '#wood', sound: 'drop.collectWood', size: 0.06 },
  leaves: { img: 'art/icons/leaves.png', to: '#tools [data-tool="mulch"]', sound: 'drop.collectLeaves', size: 0.05 },
  cones: { img: 'art/icons/pinecone.png', to: '#tools [data-tool="mulch"]', sound: 'drop.collectCone', size: 0.05 },
}
function spawnDrop(type, x, y, floor, value, quiet) {
  const d = document.createElement('img'); d.className = 'drop ' + type; d.src = DROP[type].img; d.alt = ''
  const size = Math.max(22, Z * DROP[type].size) * (type === 'sap' ? { 30: 1.15, 60: 1.3, 100: 1.5 }[value] ?? 1 : 1)   // bigger drops are worth more
  const o = { type, el: d, x, y, vy: -H * 0.25, vx: (Math.random() - 0.5) * H * 0.08, floor, life: type === 'wood' ? Infinity : 16, value, size }
  Object.assign(d.style, { width: size + 'px', height: size + 'px', zIndex: 2000 })
  d.onpointerenter = () => collect(o)
  fx.append(d); state.drops.push(o)
  if (type === 'sap' && !quiet) play('drop.spawn', 0.5)
}
const dropSap = (g) => spawnDrop('sap', g.box.x0 + Math.random() * (g.box.x1 - g.box.x0), g.box.y0 + (g.box.y1 - g.box.y0) * 0.35, g.y * H + H * (0.01 + Math.random() * 0.03), sapOf(g.entry))
function collect(o) {
  if (o.dead || paused()) return; o.dead = true
  const pill = $(DROP[o.type].to); if (!pill) return o.el.remove()
  pill.hidden = false
  const target = $('img', pill).getBoundingClientRect()
  const f = o.el; f.classList.add('flying'); f.onpointerenter = null
  requestAnimationFrame(() => Object.assign(f.style, { left: target.left + 'px', top: target.top + 'px', width: target.width + 'px', height: target.height + 'px' }))
  play(DROP[o.type].sound, 0.8)
  setTimeout(() => {
    f.remove()
    state[o.type === 'cones' ? 'leaves' : o.type] += o.value
    if (o.type === 'sap') state.earned += o.value
    updateHud(); pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump')
  }, 480)
}
function floatText(x, y, txt, color, mid) {
  const f = document.createElement('div'); f.className = 'float'; f.textContent = txt
  Object.assign(f.style, { left: x + 'px', top: y - 20 + 'px', fontSize: Math.max(15, Z * 0.03) + 'px', color: color ?? '#fff' }); fx.append(f)
  const w = f.offsetWidth; f.style.left = Math.max(8, Math.min(W - w - 8, mid ? x - w / 2 : x)) + 'px'
  setTimeout(() => f.remove(), 1100)
}

// ---------------- weather ----------------
function rollWeather() {
  const odds = { ...WEATHER[state.biome] }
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
const rainDrops = []
function drawWeather(dt) {
  const c = $('#weather'), ctx = c.getContext('2d'), k = state.weather.kind
  ctx.clearRect(0, 0, W, H)
  const want = !state.inRun ? 0 : k === 'rain' ? 140 : k === 'storm' ? 220 : k === 'snow' ? 120 : k === 'sandstorm' ? 160 : 0
  while (rainDrops.length < want) rainDrops.push({ x: Math.random() * W, y: Math.random() * H, s: 0.6 + Math.random() * 0.8 })
  rainDrops.length = Math.min(rainDrops.length, want)
  if (!want) return
  ctx.lineCap = 'round'
  for (const d of rainDrops) {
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

// ---------------- tags (lexicon, discovery card) with hover explanations ----------------
const TYPE_TIP = { Grass: 'A tall grass. Stays low and fills the front rows.', Moss: 'Has no real roots and soaks up water like a sponge.', 'Water plant': 'Grows with its feet in water or right beside it.', 'Air plant': 'Sits on other plants and lives on rain and air. It does not harm its host.', Herb: 'Has no wood at all, even when it is big.', Carnivore: 'Eats insects, because the soil it lives in has hardly any food.', Tree: 'A tree. Grows through six steps and drops resources once it is a real tree.', Shrub: 'A small woody plant. Stays low and fills the front rows.', Succulent: 'Stores water in thick stems or leaves, so it copes with drought.', Weed: 'Turns up on its own. A grown weed holds back young trees next to it and slowly spreads. Pluck it with the glove.' }
const LEAF = { deciduous: ['Deciduous', 'Sheds its leaves once a year in the wild. Here it drops leaves for the mulch tool.'], evergreen: ['Evergreen', 'Keeps its leaves all year.'] }
const esc = (t) => t.replace(/"/g, '&quot;')
function plantType(e) { return e.kind ? e.kind : e.role === 'weed' ? 'Weed' : e.leaf === 'none' && e.role !== 'weed' ? 'Succulent' : e.role === 'shrub' ? 'Shrub' : 'Tree' }
function tagsFor(e) {
  if (e.role === 'pest') return `<div class="tags"><span class="tag" style="background:#ff9a8a" data-tip="Comes in plagues and harms trees.">Pest</span>${e.pest.night ? '<span class="tag type" data-tip="Only comes after dark.">Night</span>' : ''}${(e.pest.biomes ?? []).length ? e.pest.biomes.map((b) => `<span class="tag biome" data-tip="Shows up in the ${BIOMES[b].label} biome.">${BIOMES[b].label}</span>`).join('') : '<span class="tag biome" data-tip="Shows up in every biome.">Everywhere</span>'}</div>`
  const out = []
  const tag = (cls, label, tip, style = '') => out.push(`<span class="tag ${cls}" data-tip="${esc(tip)}" ${style}>${label}</span>`)
  if (e.friend) {
    tag('type', 'Friend', 'Helps in your garden. Every fully grown tree has room for one friend.')
    if (e.friend.form === 'sit') tag('eco', 'Homebody', 'Lives on a tree. If that tree goes, it hops to the next one without a friend.'); else tag('eco', 'Wanderer', 'Lives on the ground or in the air.')
    if (e.friend.guard) tag('leaf', 'Guard', 'Fights pests during a plague.')
    return `<div class="tags">${out.join('')}</div>`
  }
  const type = plantType(e); tag('type', type, TYPE_TIP[type])
  if (e.role !== 'weed') {
    const r = RARITY[rarityOf(e)]; tag('rar', r.label, `${r.tip} Breeds for ${e.price} sap.`, `style="--rar:${r.color}"`)
    tag('biome', BIOMES[e.biome]?.label ?? '', `Grows in the ${BIOMES[e.biome]?.label ?? ''} biome.`)
    const k = ecoKey(e), ec = ECO[k]
    if (ec) tag('eco', ec.label, k === 'near' ? `Only sprouts right next to a ${nameOf(e.eco.slice(5))}.` : k === 'age' ? `Never grows from a seed. A ${nameOf(e.eco.slice(4))} has to grow very old first.` : ec.tip)
  }
  if (e.cone) tag('leaf', 'Conifer', 'Bears cones. Drops pine cones that fill the mulch tool like leaves do.')
  if (LEAF[e.leaf] && !(e.cone && e.leaf === 'evergreen')) tag('leaf', ...LEAF[e.leaf])
  if (e.fruit) tag('fruit', 'Fruit', 'Bears fruit.')
  return `<div class="tags">${out.join('')}</div>`
}

// ---------------- tooltip ----------------
const tipEl = $('#tip')
function showTip(ev) {
  const t = ev.target.closest?.('[data-tip]')
  if (!t) { tipEl.hidden = true; return }
  tipEl.textContent = t.dataset.tip; tipEl.hidden = false
  const r = tipEl.getBoundingClientRect()
  tipEl.style.left = Math.min(innerWidth - r.width - 8, ev.clientX + 14) + 'px'
  tipEl.style.top = Math.min(innerHeight - r.height - 8, ev.clientY + 18) + 'px'
}
addEventListener('pointermove', (e) => { if (!e.target.closest('#game')) showTip(e) })

// ---------------- HUD / shop ----------------
function updateHud() {
  for (const k of ['sap', 'wood']) {                     // the box keeps its size, long numbers get a smaller font
    const s = $(`#${k} span`), v = Math.floor(state[k]).toLocaleString()
    if (s.textContent !== v) { s.textContent = v; s.style.fontSize = Math.min(27, 27 * 4.6 / v.length) + 'px' }
  }
  $('#wood').classList.toggle('ready', UPGRADES.some((u) => !has(u.id) && !shut(u) && state.wood >= u.cost))
  const open = settled()
  for (const c of $('#shop').children) { c.classList.toggle('poor', state.sap < c._price); c.classList.toggle('barred', !open && !!c._late) }
  const goal = goalOf(state.biome), got = Math.min(goal, state.earned)
  $('#goal i').style.width = got / goal * 100 + '%'; $('#goal span').textContent = state.won ? 'Finished' : `${Math.floor(got).toLocaleString()} of ${goal.toLocaleString()}`
  const all = plantable(state.biome)
  $('#lexbtn').dataset.tip = `Lexicon. You have found ${all.filter((e) => state.discovered.has(e.id)).length} of ${all.length} species.`
  const mb = $('#tools [data-tool="mulch"]')
  if (mb) {
    const cost = mulchCost(), uses = Math.floor(state.leaves / cost), part = (state.leaves % cost) / cost
    mb.classList.toggle('poor', !uses); mb.style.setProperty('--fill', (uses && !part ? 100 : part * 100) + '%'); $('.uses', mb).textContent = uses
  }
}
function updateClock() {
  const w = state.weather.kind
  $('#clock').textContent = `${isNight() ? 'Night' : 'Day'} ${dayNo()}`
  $('#wx').innerHTML = WEATHER_ICON[w] ? `<img src="art/icons/${WEATHER_ICON[w]}.png" alt="${WEATHER_NAME[w]}" data-tip="${WEATHER_NAME[w]}. ${WEATHER_TIP[w]}">` : ''
}
let shopTrees = []
function card(entry, label, price, onBuy, phase, rarity) {
  const c = document.createElement('div'); c.className = 'card'; c._price = price
  c.style.setProperty('--rar', rarity ? RARITY[rarity].color : '#ff9f5a')
  const pic = document.createElement('div'); pic.className = 'pic'
  c.append(pic); c.insertAdjacentHTML('beforeend', `<div class="pr"><img src="art/ui/sap.png" alt="">${price}</div>`)
  c.dataset.tip = rarity ? `Breed a ${label} for ${price} sap. It drops ${sapOf(entry)} sap at a time.${isPioneer(entry) ? ' A pioneer, so it can always grow.' : ` Needs ${STARTERS} plants in the garden first.`}` : `A Mystery Seed for ${price} sap. What it becomes depends on where it lands.`
  c.onpointerdown = (ev) => { if (!paused() && ev.button === 0) onBuy() }
  c.onpointerenter = () => play('ui.hover', 0.25)
  c._mount = () => { const t = makeTree(entry, { phase, ui: true }); shopTrees.push(t); pic.append(t.el); fitToBox(t, pic) }
  return c
}
function renderShop() {
  shopTrees.forEach((t) => t.destroy()); shopTrees = []
  const shop = $('#shop'); shop.innerHTML = ''
  const cards = [card(ROOTBALL, 'Mystery Seed', SEED_PRICE, () => buy('seed', null, SEED_PRICE), 0, null, 'summer')]
  plantable(state.biome).filter((e) => state.discovered.has(e.id) && !(e.eco ?? '').startsWith('age:'))
    .sort((a, b) => a.price - b.price || a.name.localeCompare(b.name))
    .forEach((e, i) => { const c = card(e, e.name, e.price, () => buy('tree', e, e.price), (i + 1) % 2, rarityOf(e)); c._late = !isPioneer(e); cards.push(c) })
  for (const c of cards) shop.append(c)
  fitShop()
  for (const c of cards) c._mount()
  updateHud()
}
/** choose rows and card size so every card is visible. It is a grid with a fixed number of columns, so nothing can wrap or stick out */
function fitShop() {
  const shop = $('#shop'), n = shop.children.length, cs = getComputedStyle(shop), gap = 8
  const w = shop.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), h = shop.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)
  if (!n || w <= 0) return
  const width = (rows) => (w + gap) / Math.ceil(n / rows) - gap, room = (rows) => Math.min(width(rows), (h + gap) / rows - gap)
  let rows = 1; if (width(1) < 104) for (const r of [2, 3, 4, 5]) if (room(r) > room(rows)) rows = r      // the number of rows that leaves the biggest cards
  const cw = Math.max(20, Math.min(rows === 1 ? 150 : 190, Math.floor(width(rows)))), ch = Math.floor((h + gap) / rows - gap)
  shop.style.setProperty('--cols', Math.ceil(n / rows)); shop.style.setProperty('--cw', cw + 'px'); shop.style.setProperty('--ch', ch + 'px')
  shop.className = rows === 1 ? '' : 'compact'
}

new ResizeObserver(() => fitShop()).observe($('#shop'))

// ---------------- friends: whenever a tree has grown up, pick one of three ----------------
let friendTick = 0
const friends = createFriends({
  state, world, garden, weeds, plot: PLOT, xMin, xMax, dist, play, collect, dropSap, eatWeed, spot: () => pickSpot(),
  size: () => ({ W, H, Z }), unlocked: (id) => has(id), beatFrame: () => grooveFrame(beatNow(), 0),
  pests: () => plagues.list(), strike: (p, n) => plagues.strike(p, n), fx: bits,
  bury: (at) => { newPlant('seed', null, at.x, at.y); play('plant.seedDrop') },
  puff: ([x, y]) => sparkle({ box: { x0: x - 40, x1: x + 40, y0: y - 40, y1: y + 40 } }),
  discover: (id) => { if (!state.discovered.has(id)) { state.discovered.add(id); store.set('discovered', [...state.discovered]) } }, changed: () => updateHud(),
})
/** little bits that show a boost: leaves for growth, gold dust for more sap, blossoms for a pollinated tree, notes for a song */
const BIT = {
  grow: '<image href="art/icons/leaves.png" width="36" height="36"/>',
  water: '<path d="M18 4C26 15 29 20 29 25a11 11 0 0 1-22 0C7 20 10 15 18 4Z" fill="#7fd0f2"/>',
  pollen: '<circle cx="18" cy="18" r="11" fill="#ffd84d"/>',
  bloom: '<g fill="#ffb3d1"><circle cx="18" cy="9" r="7"/><circle cx="27" cy="16" r="7"/><circle cx="24" cy="27" r="7"/><circle cx="12" cy="27" r="7"/><circle cx="9" cy="16" r="7"/></g><circle cx="18" cy="19" r="5" fill="#ffe27a"/>',
  sing: '<path d="M13 28V8l14-4v19" fill="none"/><ellipse cx="9" cy="28" rx="5" ry="4" fill="#000"/><ellipse cx="23" cy="24" rx="5" ry="4" fill="#000"/>',
}
function bits(kind, at) {
  const tree = !Array.isArray(at), n = kind === 'sing' ? 5 : 3
  for (let i = 0; i < n; i++) {
    const b = document.createElement('i'); b.className = 'bit ' + kind; b.innerHTML = `<svg viewBox="0 0 36 36" stroke="#3a2f2a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${BIT[kind]}</svg>`
    const w = tree ? at.box.x1 - at.box.x0 : 60, h = tree ? at.box.y1 - at.box.y0 : 60
    const x = tree ? at.box.x0 + w * (0.12 + Math.random() * 0.76) : at[0] + (Math.random() - 0.5) * 50, y = tree ? (kind === 'grow' ? at.box.y1 - h * 0.1 : at.box.y0 + h * (0.08 + Math.random() * 0.4)) : at[1]
    Object.assign(b.style, { left: x + 'px', top: y + 'px', animationDelay: i * 0.18 + 's' }); b.style.setProperty('--dx', (Math.random() - 0.5) * 60 + 'px'); b.style.setProperty('--dy', (kind === 'pollen' ? h * 0.35 : kind === 'water' ? h * 0.3 : -h * (kind === 'grow' ? 0.75 : 0.25)) + 'px')
    fx.append(b); setTimeout(() => b.remove(), 1700 + i * 180)
  }
}
function openPick() {
  const l = friends.offers(); if (!l.length) return
  pause('pick'); stopPouring(); cancelCarry(); setHover(null); play('friend.pick')
  const m = $('#pick')
  m.innerHTML = `<div class="panel pick"><div class="newline">A new friend wants to move in!</div><p class="lead">Your tree is fully grown. Pick one.</p><div class="offers">${l.map((d) => {
    const n = friends.count(d.id)
    return `<button data-f="${d.id}"><img src="${d.img}" alt=""><b>${d.name}</b><span>${d.text}</span>${n ? `<small>You have ${n}</small>` : ''}</button>` }).join('')}</div></div>`
  m.classList.remove('hidden')
  m.querySelectorAll('.offers button').forEach((b) => b.onclick = () => { m.classList.add('hidden'); unpause('pick'); friends.join(b.dataset.f); renderTools(); saveRun() })
}

// ---------------- first time tips: one short sentence when something shows up for the first time ----------------
const tips = createTips({ box: $('#hint'), store, play, paused: () => paused() || !state.inRun })
function watchTips() {
  const g = garden(), alive = g.filter((x) => x.t.expr !== 'dead')
  if (!g.length && !state.falling.length) return tips.show('seed')
  tips.show('water', () => alive.find((x) => !x.watered))
  if (state.drops.some((o) => o.type === 'sap')) tips.show('sap')
  tips.show('thirsty', () => alive.find((x) => x.watered && x.t.statuses.includes('thirsty')))
  tips.show('snow', () => alive.find((x) => x.snow > 0.5))
  tips.show('sand', () => alive.find((x) => x.t.statuses.includes('sand')))
  tips.show('weed', () => weeds()[0])
  tips.show('mistletoe', () => alive.find((x) => x.mist))
  tips.show('dead', () => garden().find((x) => x.t.expr === 'dead'))
  if (state.wood > 0) tips.show('wood')
  if (g.some((x) => x.kind === 'tree')) tips.show('pioneer')
  if (has('leafmulch') && state.leaves >= mulchCost()) tips.show('mulch')
  if (alive.some((x) => x.t.statuses.includes('sleep'))) tips.show('sleep')
  tips.show('ivy', () => alive.find(smothered))
  if (state.friends.length) tips.show('friend')
  if (state.earned > 200) tips.show('goal')
}

// ---------------- plagues: everything stops, the trees are scared, the tools are angry ----------------
let toolBefore = null
const plagues = createPlagues({
  state, garden, canvas: $('#swarm'), banner: $('#plague'), play, playMusic, stopMusic, primeMusic, kill: killPlant,
  size: () => ({ W, H, Z }), top: () => HUD_H,
  spot(g) {                                               // any painted point of a tree
    for (let i = 0; i < 24; i++) { const x = g.box.x0 + Math.random() * (g.box.x1 - g.box.x0), y = g.box.y0 + Math.random() * (g.box.y1 - g.box.y0); if (hitAlpha(g.t.entry, (x - g.rect.x) / g.rect.w, (y - g.rect.y) / g.rect.w)) return [x, y] }
    return [g.x * W, (g.box.y0 + g.box.y1) / 2]
  },
  weeds, eatWeed, night: isNight, grip: () => (has('thickglove') ? 2 : 1), guarded: () => friends.guards(),
  gobble(g) {                                             // a seedling, gone in one bite
    sparkle(g); play('pest.gobble', 1, 90); removePlant(g); g.t.destroy()
  },
  onStart(type) {
    cancelCarry(); stopPouring(); setHover(null); tips.hide(); toolBefore = state.tool
    $('#game').classList.add('plague'); renderTools(); setTool(has('spraygun') ? 'spraygun' : 'glove')
    if (!store.get('plagueSeen', false)) { store.set('plagueSeen', true); plagueIntro(type) }
  },
  onEnd(saved, type) {
    $('#game').classList.remove('plague'); renderTools(); if (toolBefore) setTool(toolBefore)
    for (const g of garden()) g.t.el.style.translate = ''
    state.tally.plagues++; discover(byId['pest:' + type])
    if (saved) { play('plague.over'); floatText(W / 2, H * 0.4, 'The garden made it', '#c9f5a8', true) }
    if (state.inRun) playMusic('biome.' + state.biome, { fade: 5 }); saveRun()
  },
})
/** the very first plague waits until the player knows what to do */
function plagueIntro(type) {
  pause('intro'); play('ui.panelOpen')
  const m = $('#pick'), spray = has('spraygun')
  m.innerHTML = `<div class="panel pick intro"><div class="newline red">Pest attack!</div><div class="codex"><div class="pic"><img class="flat" src="art/bugs/${type}-icon.png" alt=""></div><div><p class="say">Pests are coming for your trees. Click them fast to swat them!</p>
    <p>${spray ? 'Hold the spray gun on them.' : 'The glove hits everything under it. Most pests need three hits.'} Your trees need nothing else until it is over. Beat every pest and the attack ends early.</p></div></div><div class="row end"><button class="ok">I am ready</button></div></div>`
  m.classList.remove('hidden')
  $('.ok', m).onclick = () => { m.classList.add('hidden'); unpause('intro'); play('ui.click') }
}
function stepPlague(dt) {
  plagues.step(dt); if (state.spraying) plagues.spray(pointer.x, pointer.y)
  if (!plagues.active()) return
  for (const g of garden()) {
    if (g.morph || g.t.expr === 'dead') continue
    g.t.setExpr('scared'); g.t.setStatus([])
    if (g.bitten > 0) { g.bitten -= dt; g.t.el.style.translate = `${Math.random() < 0.5 ? -2 : 2}px 0`; if (g.bitten <= 0) g.t.el.style.translate = '' }
  }
  friends.step(dt, true)
}

// ---------------- reaching the sap goal ----------------
function checkGoal() {
  if (state.won || state.earned < goalOf(state.biome)) return
  const here = stop(state.biome), first = !meta.beaten.has(state.biome), next = ROUTE[here + 1]
  state.won = true; meta.beaten.add(state.biome); saveMeta(); updateHud(); saveRun()
  pause('goal'); play('goal.reached')
  const m = $('#victory')
  m.innerHTML = `<div class="card" style="--rar:#ffd56b"><div class="newline">${BIOMES[state.biome].label} is in full bloom!</div>
    <p class="big">You collected ${goalOf(state.biome).toLocaleString()} sap.</p>
    <div class="prizes"><div><img src="art/friends/goose.png" alt=""><b>${XP.goal} experience when you leave</b></div>${next && first ? `<div><img src="art/icons/${BIOMES[next.id].icon}.png" alt=""><b>${BIOMES[next.id].label} opens</b></div>` : ''}</div>
    <div class="row end"><button class="plain stay">Keep growing here</button><button class="ok">${next ? 'Travel on' : 'See the map'}</button></div></div>`
  m.classList.remove('hidden')
  const shut = () => { m.classList.add('hidden'); unpause('goal'); play('ui.click') }
  $('.stay', m).onclick = shut
  $('.ok', m).onclick = () => { shut(); finishRun(showBiomes) }
}

// ---------------- discovery cards (queued, the game pauses while one is open) ----------------
const FRIEND_COLOR = '#ffb3a8'
const flatImg = (e) => e.img ?? (e.id === 'mistletoe' || e.id === 'ivy' ? `art/weeds/${e.id}.png` : null)
const cardQueue = []
let cardTree = null
function queueCard(e, isNew) { cardQueue.push([e, isNew]); if ($('#codex').classList.contains('hidden')) nextCard() }
function nextCard() {
  const next = cardQueue.shift()
  if (!next) { $('#codex').classList.add('hidden'); cardTree?.destroy(); cardTree = null; unpause('card'); return }
  const [e, isNew] = next
  pause('card')
  const m = $('#codex'); cardTree?.destroy(); cardTree = null
  const r = e.role === 'pest' ? '#ff9a8a' : e.role === 'weed' ? '#d9c7a3' : e.friend ? FRIEND_COLOR : RARITY[rarityOf(e)].color
  const canBreed = state.inRun && e.role !== 'weed' && e.role !== 'pest' && !e.friend && e.biome === state.biome && !(e.eco ?? '').startsWith('age:')
  m.innerHTML = `<div class="card entry" style="--rar:${r}">${isNew ? `<div class="newline">New species discovered!</div>` : ''}<div class="codex"><div class="pic"></div><div>
    <h2>${e.name}</h2>${e.sci ? `<p class="sci">${e.sci}</p>` : ''}${tagsFor(e)}${e.native ? `<p class="native">Native to ${e.native}</p>` : ''}${e.friend || e.pest ? `<p><b>${(e.friend ?? e.pest).text}</b></p>` : ''}<p>${e.blurb}</p></div></div>
    <div class="row end">${canBreed && !isNew ? `<button class="breed">Breed for ${e.price} sap</button>` : ''}<button class="ok">${isNew ? 'Lovely' : 'Close'}</button></div>
    ${cardQueue.length ? `<div class="more">${cardQueue.length} more waiting</div>` : ''}</div>`
  m.classList.remove('hidden')
  const pic = $('.pic', m)
  if (flatImg(e)) pic.innerHTML = `<img class="flat" src="${flatImg(e)}" alt="">`
  else { cardTree = makeTree(e, { expr: 'happy', phase: 0, ui: true }); pic.append(cardTree.el); fitToBox(cardTree, pic) }
  play(isNew ? 'discover.new' : 'ui.click')
  $('.ok', m).onclick = () => { play('ui.click'); nextCard() }
  const br = $('.breed', m)
  if (br) br.onclick = () => { cardQueue.length = 0; nextCard(); closeLexicon(); buy('tree', e, e.price) }
}

// ---------------- lexicon ----------------
let lexTrees = []
function lexCard(e, known, phase, color) {
  const c = document.createElement('div'); c.className = 'lexcard' + (known ? '' : ' locked'); c.style.setProperty('--rar', color)
  const pic = document.createElement('div'); pic.className = 'pic'; c.append(pic)
  c.insertAdjacentHTML('beforeend', known ? `<div class="nm">${e.name}</div>${e.sci ? `<div class="sci">${e.sci}</div>` : ''}` : `<div class="nm">???</div><div class="hint">${hintFor(e)}</div>`)
  if (known) c.onclick = () => queueCard(e, false)
  c._mount = () => {
    if (flatImg(e)) { pic.innerHTML = `<img class="flat${known ? '' : ' sil'}" src="${flatImg(e)}" alt="">`; return }
    const t = makeTree(e, { phase, silhouette: !known, ui: true }); lexTrees.push(t); pic.append(t.el); fitToBox(t, pic)
  }
  return c
}
function hintFor(e) {
  if (e.role === 'pest') return e.pest.night ? 'Comes in the dark...' : 'Comes when your garden grows...'
  if (e.friend) return !friendOpen(e.friend.id) ? `Joins at level ${e.friend.level}...` : 'May move in when a tree is fully grown...'
  if (e.role === 'weed') return e.id === 'mistletoe' ? 'Grows on big trees...' : e.id === 'ivy' ? 'Climbs up the bark...' : e.id === 'clover4' ? 'Look closely at the clover...' : e.id === 'tumbleweed' ? 'Rolls through dry places...' : 'Turns up on its own...'
  const k = ecoKey(e)
  return { common: 'Common. Just plant seeds...', rare: 'Rare. Keep planting...', pioneer: 'Loves open ground, away from other trees...', shade: 'Likes the shade of a big tree...', alone: 'Needs lots of space...', host: 'Needs a big tree right beside it...', near: 'Grows near a specific tree...', age: 'Let a specific tree grow very old...', water: 'Grows in standing water...', bank: 'Grows right beside the water...' }[k] ?? 'Just plant seeds...'
}
function openLexicon(b = state.biome) {
  pause('lexicon'); play('lexicon.open')
  lexTrees.forEach((t) => t.destroy()); lexTrees = []
  const m = $('#lexicon'), isWeeds = b === 'weeds', isFriends = b === 'friends', isPests = b === 'pests'
  const species = isPests ? PEST_ENTRIES : isFriends ? FRIEND_ENTRIES : isWeeds ? WEEDS : catalog.filter((e) => e.biome === b && (e.role === 'entity' || e.role === 'shrub' || e.role === 'wanted'))
  const withArt = species.filter((e) => e.art), found = withArt.filter((e) => state.discovered.has(e.id)).length
  m.innerHTML = `<div class="panel lex"><div class="lexhead"><h2>Lexicon</h2><span>${found} of ${withArt.length} discovered</span><button class="x">Close</button></div>
    <div class="lextabs">${BIOME_IDS.map((x) => `<button data-b="${x}" class="${x === b ? 'on' : ''}"><img src="art/icons/${BIOMES[x].icon}.png" alt="">${BIOMES[x].label}</button>`).join('')}<button data-b="weeds" class="${isWeeds ? 'on' : ''}"><img src="art/weeds/dandelion.png" alt="">Weeds</button><button data-b="friends" class="${isFriends ? 'on' : ''}"><img src="art/friends/goose.png" alt="">Friends</button><button data-b="pests" class="${isPests ? 'on' : ''}"><img src="art/bugs/aphid-icon.png" alt="">Pests</button></div>
    <div class="lexbody"></div></div>`
  m.classList.remove('hidden')
  const body = $('.lexbody', m), cards = []
  let n = 0
  const section = (title, color, list, cls = '') => {
    body.insertAdjacentHTML('beforeend', `<h3 class="rarhead ${cls}" style="--rar:${color}">${title}<span>${list.filter((e) => state.discovered.has(e.id)).length} of ${list.length}</span></h3>`)
    const grid = document.createElement('div'); grid.className = 'lexgrid'
    for (const e of list) { const c = lexCard(e, state.discovered.has(e.id), n++ % 2, color); grid.append(c); cards.push(c) }
    body.append(grid)
  }
  if (isPests) section('Pests', '#ff9a8a', withArt)
  else if (isFriends) section('Friends', FRIEND_COLOR, withArt)
  else if (isWeeds) section('Weeds', '#d9c7a3', withArt)
  else for (const [rk, r] of Object.entries(RARITY)) {
    const list = withArt.filter((e) => rarityOf(e) === rk).sort((a, z) => a.name.localeCompare(z.name))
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
  $('.x', m).onclick = closeLexicon
}
function closeLexicon() {
  if ($('#lexicon').classList.contains('hidden')) return
  $('#lexicon').classList.add('hidden'); lexTrees.forEach((t) => t.destroy()); lexTrees = []; unpause('lexicon'); play('lexicon.close')
}
$('#lexbtn').onclick = () => ($('#lexicon').classList.contains('hidden') ? openLexicon() : closeLexicon())

// ---------------- glossary ----------------
function openGlossary() {
  pause('glossary'); play('ui.panelOpen')
  const face = (e) => `<span class="gface" data-face="${e}"></span>`
  const row = (icon, title, text) => `<div class="grow">${icon}<div>${title ? `<b>${title}</b>` : ''}<p>${text}</p></div></div>`
  const img = (src) => `<img src="${src}" alt="">`
  const m = $('#glossary')
  m.innerHTML = `<div class="panel lex"><div class="lexhead"><h2>Glossary</h2><button class="x">Close</button></div><div class="lexbody gloss">
    <h3>Health</h3><p class="lead">Every plant has health from 0 to 100, and its face shows where it stands. Stress drains it, and calm days with water heal it.</p>
    <div class="ggrid">${row(face('happy'), 'Happy', '75 health or more.')}${row(face('neutral'), 'Neutral', '50 to 75. New plants start here.')}${row(face('sad'), 'Sad', '25 to 50. Grows slower.')}${row(face('dizzy'), 'Dizzy', 'Below 25. Stops growing.')}${row(face('dead'), 'Dead', 'Clear it with the glove to make room. It leaves wood.')}${row(face('scared'), 'Scared', 'A plague is here.')}${row(face('blush'), 'Blush', 'A short thank you after watering, mulching or pulling mistletoe.')}</div>
    <h3>Status effects</h3><p class="lead">Shown at the top right of a plant.</p>
    <div class="ggrid">${row(img('art/zz/zz2.svg'), 'Sleeping', 'Asleep at night when nothing is wrong. Sleep heals a damaged plant faster.')}${row(img(STATUS_ICON.thirsty), 'Thirsty', 'The soil is dry. Loses health fast. Water it.')}${row(img(STATUS_ICON.snow), 'Snowed under', 'Taiga only. Snow piles up on the branches and can snap one. Shake it off with the glove and it waters the roots.')}${row(img(STATUS_ICON.sand), 'Sandblasted', 'A sandstorm hits this plant. Grown trees next to it or mulch keep the sand out.')}${row(img('art/weeds/mistletoe.png'), 'Mistletoe', 'Hangs in a grown tree and slowly drains it. Pull it off with the glove.')}${row(img('art/weeds/ivy.png'), 'Ivy', 'Climbs up the bark. Big trees do not mind, but a young tree stops growing. Pull it off with the glove.')}</div>
    <h3>Weather</h3>
    <div class="ggrid">${row(img('art/icons/rain.png'), 'Rain', 'Waters every plant.')}${row(img('art/icons/storm.png'), 'Storm', 'Rain plus lightning that can hit one of the tallest trees.')}${row(img('art/icons/snow.png'), 'Snow', 'Taiga only. Piles up on the trees.')}${row(img('art/icons/heat.png'), 'Heat', 'Dries the soil almost twice as fast. Water more often.')}${row(img('art/icons/sandstorm.png'), 'Sandstorm', 'Desert only. Wears down plants that stand in the open. Grown trees and mulch keep it out.')}</div>
    <h3>Plagues</h3><p class="lead">The more trees you have, the bigger and the more often they come. Trees get scared and need nothing until it is over. Only the glove and the spray gun work. Most pests need three hits, slugs need six. Beat them all and the plague ends early.</p>
    <div class="ggrid">${PEST_ENTRIES.map((p) => row(img(p.img), p.name, p.pest.text)).join('')}</div>
    <h3>Friends</h3><p class="lead">Whenever a tree is fully grown, you pick one of three friends. The same friend can come more than once. More of them unlock as you play. Right click a friend or a tree to read about it.</p>
    <div class="ggrid">${FRIENDS.map((f) => row(img(f.img), f.name, f.text)).join('')}</div>
    <h3>Resources</h3>
    <div class="ggrid">${row(img('art/ui/sap.png'), 'Sap', 'Dropped by trees. Every drop is worth a tenth of what the tree costs, and rarer trees drop more often. Buys seeds and saplings. Collect enough in one run to finish the biome. Spending it does not set you back.')}${row(img('art/icons/wood.png'), 'Wood', 'Left behind by dead trees. Click the wood at the top left to buy better tools for this run.')}${row(img('art/icons/leaves.png'), 'Leaves', 'Dropped by deciduous trees once you own leaf mulch. They fill up the mulch tool.')}${row(img('art/icons/pinecone.png'), 'Pine cones', 'Dropped by conifers once you own leaf mulch. One cone counts as one leaf.')}</div>
    <h3>Tags</h3><p class="lead">Hover any tag in the lexicon for details.</p>
    <div class="ggrid gtags">${Object.values(RARITY).map((r) => row(`<span class="tag rar" style="--rar:${r.color}">${r.label}</span>`, '', r.tip)).join('')}${Object.values(ECO).map((x) => row(`<span class="tag eco">${x.label}</span>`, '', x.tip)).join('')}${Object.entries(TYPE_TIP).map(([k, v]) => row(`<span class="tag type">${k}</span>`, '', v)).join('')}</div>
  </div></div>`
  m.querySelectorAll('.gface').forEach(async (f) => { f.innerHTML = await (await fetch(`art/expressions/${f.dataset.face}.svg`)).text() })
  m.classList.remove('hidden')
  $('.x', m).onclick = closeGlossary
}
function closeGlossary() { if ($('#glossary').classList.contains('hidden')) return; $('#glossary').classList.add('hidden'); unpause('glossary'); play('ui.panelClose') }
$('#glossbtn').onclick = openGlossary

// ---------------- options ----------------
function openMenu() {
  cancelCarry(); pause('menu'); play('ui.panelOpen')
  const m = $('#menu')
  m.innerHTML = `<div class="panel"><h2>Options</h2>
    <label>Music <input type="range" id="mv" min="0" max="1" step="0.05" value="${settings.music}"><span id="mvv"></span></label>
    <label>Sound <input type="range" id="sv" min="0" max="1" step="0.05" value="${settings.sound}"><span id="svv"></span></label>
    ${state.inRun ? `<label>Time <select id="ts"><option value="auto">Auto</option><option value="day">Always day</option><option value="night">Always night</option></select><span></span></label>
    <label>Weather <select id="ws">${Object.keys(WEATHER_NAME).map((k) => `<option value="${k}">${WEATHER_NAME[k]}</option>`).join('')}</select><span></span></label>` : ''}
    <div class="row"><button id="resume">${state.inRun ? 'Resume' : 'Close'}</button>${state.inRun ? '<button id="tomenu" class="plain">Save and leave</button><button id="finish" class="pink">End run</button>' : ''}<button id="tipsagain" class="plain">Show tips again</button><button id="forget" class="plain">Forget discoveries</button></div>
    ${import.meta.env.DEV ? '<div class="row"><a href="/">Asset lab</a><a href="/sfx.html">Sound editor</a></div>' : ''}</div>`
  const pct = (v) => Math.round(v * 100) + '%'
  const mv = $('#mv', m), sv = $('#sv', m)
  $('#mvv', m).textContent = pct(settings.music); $('#svv', m).textContent = pct(settings.sound)
  mv.oninput = () => { setMusicVolume(+mv.value, true); $('#mvv', m).textContent = pct(+mv.value) }
  sv.oninput = () => { setSoundVolume(+sv.value); $('#svv', m).textContent = pct(+sv.value) }
  sv.onchange = () => play('ui.click')
  if (state.inRun) {
    const ts = $('#ts', m), ws = $('#ws', m); ts.value = state.timeMode; ws.value = state.weather.kind
    ts.onchange = () => { state.timeMode = ts.value; updateClock() }
    ws.onchange = () => setWeather(ws.value)
    $('#tomenu', m).onclick = () => { closeMenu(); endRun() }
    $('#finish', m).onclick = (ev) => { if (!ev.target.dataset.sure) { ev.target.dataset.sure = 1; ev.target.textContent = 'Clear this garden?'; return play('ui.click') } closeMenu(); finishRun() }
  }
  $('#resume', m).onclick = closeMenu
  $('#tipsagain', m).onclick = () => { tips.reset(); play('ui.click'); $('#tipsagain', m).textContent = 'Tips are back' }
  $('#forget', m).onclick = () => { state.discovered = new Set(); store.set('discovered', []); renderShop(); play('ui.click') }
  m.classList.remove('hidden')
}
function openCredits() {
  pause('glossary'); play('ui.panelOpen')
  const m = $('#glossary')
  m.innerHTML = `<div class="panel creditsbox"><div class="lexhead"><h2>Credits</h2><button class="x">Close</button></div><h3>Art</h3><p>Sprites and icons from Magnific</p><h3>Music</h3><p class="music"></p><h3>Sounds</h3><p>2000 Game Sound FX Collection</p><p>Dark Choir 01 by freesound_community (Pixabay)</p></div>`
  $('.music', m).textContent = musicCredits(); m.classList.remove('hidden'); $('.x', m).onclick = closeGlossary
}
function closeMenu() { $('#menu').classList.add('hidden'); unpause('menu'); play('ui.panelClose') }
$('#menubtn').onclick = () => ($('#menu').classList.contains('hidden') ? openMenu() : closeMenu())
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return
  if (carry) return cancelCarry()
  if (!$('#pick').classList.contains('hidden')) return
  if (!$('#codex').classList.contains('hidden')) return nextCard()
  if (!$('#lexicon').classList.contains('hidden')) return closeLexicon()
  if (!$('#glossary').classList.contains('hidden')) return closeGlossary()
  if (!$('#workshop').classList.contains('hidden')) return closeWorkshop()
  if (!$('#menu').classList.contains('hidden')) return closeMenu()
  if (!$('#biomesel').classList.contains('hidden') || !$('#unlocks').classList.contains('hidden')) return showMain()
  if (state.inRun) openMenu()
})

// ---------------- main menu, biome select, unlocks ----------------
let menuTrees = []
function showScreen(id) {
  $('#tip').hidden = true
  for (const s of ['#mainmenu', '#biomesel', '#unlocks']) $(s).classList.toggle('hidden', s !== id)
  $('#game').classList.toggle('menu', !!id)
}
function showMain() {
  menuTrees.forEach((t) => t.destroy()); menuTrees = []
  showScreen('#mainmenu'); playMusic('menu')
  $('#mmlevel').textContent = `${FRIENDS.filter((f) => friendOpen(f.id)).length} of ${FRIENDS.length}`
  const run = savedRun(); $('#mmcontinue').hidden = !run
  if (run) $('#mmcontinue').innerHTML = `Continue <span class="runtag"><img src="art/icons/${BIOMES[run.biome].icon}.png" alt="">Day ${Math.floor(run.time / DAY_SECONDS) + 1}</span>`
  $('#mmplay').textContent = run ? 'New run' : 'Play'; $('#mmplay').classList.toggle('big', !run)
  const row = $('#mmtrees'); row.innerHTML = ''
  for (const [i, id] of ['english-oak', 'cherry-blossom', 'saguaro', 'siberian-fir', 'mango'].entries()) {
    const box = document.createElement('div'); box.className = 'pic'; row.append(box)
    const t = makeTree(byId[id], { expr: 'happy', phase: i % 2, ui: true }); menuTrees.push(t); box.append(t.el); fitToBox(t, box)
  }
}
/** places an icon in a round frame by what is drawn in it, so nothing sticks out and nothing sits off centre */
function inCircle([x0, y0, x1, y1]) {
  const w = x1 - x0, h = y1 - y0, k = 92 / Math.hypot(w, h)
  return `width:${512 * k}%;height:${512 * k}%;left:${50 - (x0 + w / 2) * k}%;top:${50 - (y0 + h / 2) * k}%;--base:${y1 / 5.12}%`
}
function showBiomes() {
  showScreen('#biomesel')
  $('#biomelead').textContent = savedRun() ? 'Collect enough sap in one run to finish a place and travel on. A new run ends your saved one.' : 'Collect enough sap in one run to finish a place and travel on.'
  const M = worldMap, P = ROUTE.map((r) => ({ ...r, xy: M.pins[r.id], open: biomeOpen(r.id), done: meta.beaten.has(r.id) }))
  // the route: a dashed line from stop to stop, bent a little; from Siberia it leaves the map and comes back on the other side
  const leg = (a, b) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return `M${a} Q${mx + (b[1] - a[1]) * 0.14},${my - Math.abs(b[0] - a[0]) * 0.12 - l * 0.04} ${b}` }
  const legs = P.slice(1).map((p, i) => { const a = P[i].xy, b = p.xy, far = a[0] - b[0] > M.w / 2; return { on: p.open, d: far ? leg(a, [M.w + 40, a[1] - 40]) + leg([-40, a[1] - 40], b) : leg(a, b) } })
  $('#map').innerHTML = `<svg viewBox="0 0 ${M.w} ${M.h}"><defs><clipPath id="landclip"><path d="${M.land}"/></clipPath></defs>
    <g clip-path="url(#landclip)"><path d="${M.land}" fill="#8fce7c"/><path d="${M.land}" fill="#a9df92" transform="translate(-9 -9)"/></g><path class="coast" d="${M.land}"/>
    ${legs.map((l) => `<path class="leg${l.on ? ' on' : ''}" d="${l.d}"/>`).join('')}</svg>`
  const next = P.find((p) => p.open && !p.done)
  for (const p of P) {
    const c = document.createElement('button'); c.className = 'pin' + (p.open ? '' : ' locked') + (p.done ? ' done' : '') + (p === next ? ' next' : '') + (p.id === 'alpine' ? ' up' : '')
    c.style.left = p.xy[0] / M.w * 100 + '%'; c.style.top = p.xy[1] / M.h * 100 + '%'
    c.innerHTML = `<span class="disc"><img src="art/icons/${BIOMES[p.id].icon}.png" alt="" style="${inCircle(BIOMES[p.id].box)}"></span><span class="lb">${p.open ? BIOMES[p.id].label : '???'}${p.done ? '<small>Finished</small>' : p.open ? `<small><img src="art/ui/sap.png" alt="">${p.goal.toLocaleString()}</small>` : ''}</span>`
    c.dataset.tip = p.open ? `${BIOMES[p.id].label}, ${p.place}. Collect ${p.goal.toLocaleString()} sap in one run.` : 'Finish the place before it to travel here.'
    c.onclick = () => { if (!p.open) return play('ui.denied'); const old = savedRun(); if (old) { store.set('run', null); showResult(old, () => startRun(p.id)) } else startRun(p.id) }
    $('#map').append(c)
  }
}
/** friends: unlocked by playing */
function showUnlocks() {
  showScreen('#unlocks')
  const l = levelOf(meta.xp), from = LEVELS[l - 1] ?? 0, to = LEVELS[l]
  $('#xpbar i').style.width = (to ? (meta.xp - from) / (to - from) * 100 : 100) + '%'; $('#xpbar b').textContent = `Level ${l}`; $('#xpbar span').textContent = to ? `${Math.floor(meta.xp - from)} of ${to - from} experience` : 'Everyone is here'
  const g = $('#unlockgrid'); g.innerHTML = ''
  for (const f of [...FRIENDS].sort((a, b) => (a.level ?? 0) - (b.level ?? 0))) {
    const open = friendOpen(f.id)
    g.insertAdjacentHTML('beforeend', `<div class="ucard${open ? ' got' : ' shut'}"><img src="${f.img}" alt=""><div><b>${open ? f.name : '???'}</b><p>${open ? f.text : 'Keep playing to meet this one.'}${UPGRADES.some((u) => u.with === f.id) ? ' Brings leaf mulch to the workshop.' : ''}</p></div>${f.level ? `<span class="lvl">Level ${f.level}</span>` : ''}</div>`)
  }
}
/** the workshop: wood buys better tools, for this run */
function openWorkshop() {
  if (!state.inRun || plagues.active()) return play('ui.denied')
  cancelCarry(); pause('shop'); play('ui.panelOpen')
  const m = $('#workshop')
  const draw = () => {
    m.innerHTML = `<div class="panel wide"><div class="lexhead"><h2>Workshop</h2><span class="woodtag big"><img src="art/icons/wood.png" alt=""><b>${state.wood}</b></span><button class="x">Close</button></div>
      <p class="lead">Dead trees leave wood. What you build here lasts for this run.</p><div class="ugrid">${UPGRADES.map((u) => { const got = has(u.id); if (shut(u)) return `<div class="ucard shut"><img src="${u.icon}" alt=""><div><b>${u.name}</b><p>Arrives together with the ${FRIENDS.find((f) => f.id === u.with).name}. Keep playing to unlock both.</p></div></div>`; return `<div class="ucard${got ? ' got' : ''}"><img src="${u.icon}" alt=""><div><b>${u.name}</b><p>${u.text}</p></div><button data-u="${u.id}" ${got || state.wood < u.cost ? 'disabled' : ''}>${got ? 'Built' : `<img src="art/icons/wood.png" alt="">${u.cost}`}</button></div>` }).join('')}</div></div>`
    $('.x', m).onclick = closeWorkshop
    m.querySelectorAll('[data-u]').forEach((b) => b.onclick = () => {
      const u = UPGRADES.find((q) => q.id === b.dataset.u); if (has(u.id) || shut(u) || state.wood < u.cost) return play('ui.denied')
      state.wood -= u.cost; state.upgrades.add(u.id); play('meta.unlock'); renderTools(); draw(); saveRun()
    })
  }
  draw(); m.classList.remove('hidden')
}
function closeWorkshop() { if ($('#workshop').classList.contains('hidden')) return; $('#workshop').classList.add('hidden'); unpause('shop'); play('ui.panelClose') }
$('#wood').onclick = openWorkshop
$('#mmcontinue').onclick = () => { play('ui.click'); resumeRun() }
$('#mmplay').onclick = () => { play('ui.click'); showBiomes() }
$('#mmunlocks').onclick = () => { play('ui.click'); showUnlocks() }
$('#mmlex').onclick = () => openLexicon('forest')
$('#mmgloss').onclick = openGlossary
$('#mmopts').onclick = openMenu
$('#mmcredits').onclick = openCredits
document.querySelectorAll('.back').forEach((b) => b.onclick = () => { play('ui.click'); showMain() })

// ---------------- saved run: written every few seconds and when the tab closes ----------------
const round = (v) => Math.round(v * 1000) / 1000
function saveRun() {
  if (!state.inRun) return
  const plant = (g) => {
    const p = carry?.g === g ? carry.from : g
    return { k: g.morph ? 'seed' : g.kind, e: g.morph ? null : g.entry.id, tg: g.target?.id ?? null, x: round(p.x), y: round(p.y), s: g.stage, si: round(g.stageIn), w: round(g.water), wd: g.watered, hp: round(g.hp), dead: g.t.expr === 'dead', mu: g.mulchUntil > state.time ? round(g.mulchUntil) : 0, d: [g.dropIn, g.leafIn, g.coneIn].map(round), pu: round(g.pollenUntil ?? 0), wu: round(g.wormUntil ?? 0), a: round(g.age), ch: g.chops, mi: g.mist, sn: round(g.snow ?? 0), iv: g.ivy, ho: g.honey ? 1 : 0 }
  }
  store.set('run', { v: 1, biome: state.biome, sap: state.sap, leaves: state.leaves, wood: state.wood, up: [...state.upgrades], pool: [...state.pool], time: round(state.time), weather: state.weather, weedIn: state.weedIn, mistIn: state.mistIn, lucky: state.lucky, tool: state.tool, timeMode: state.timeMode,
    earned: state.earned, won: state.won, tally: state.tally, plague: state.plague, plagueIn: round(state.plagueIn), plagues: state.plagues, lastPlague: state.lastPlague,
    friends: friends.save(), ivyIn: round(state.ivyIn),
    garden: garden().map(plant),
    weeds: weeds().map((w) => { const p = carry?.g === w ? carry.from : w.roll ? { x: w.roll.to, y: w.y } : w; return { e: w.entry.id, x: round(p.x), y: round(p.y), s: w.stage, si: round(w.stageIn), sp: round(w.spreadIn) } }),
    falling: state.falling.map((f) => ({ k: f.kind, tg: f.target?.id ?? null, x: round(f.x), y: round(f.y) })),
    drops: state.drops.filter((o) => !o.dead).map((o) => ({ t: o.type, x: round(o.x / W), y: round(o.floor / H), v: o.value })) })
}
const savedRun = () => { const r = store.get('run', null); return r?.v === 1 && BIOMES[r.biome] ? r : null }
function resumeRun() {
  const r = savedRun(); if (!r) return
  startRun(r.biome)
  state.upgrades = new Set(r.up ?? []); if (r.pool) state.pool = new Set(r.pool)
  Object.assign(state, { sap: r.sap, leaves: r.leaves, wood: r.wood ?? 0, time: r.time, weedIn: r.weedIn, mistIn: r.mistIn, ivyIn: r.ivyIn ?? 60, lucky: r.lucky, timeMode: r.timeMode, earned: r.earned ?? 0, won: !!r.won, tally: r.tally ?? { ...NO_TALLY, paid: r.earned ?? 0 }, plagueIn: r.plagueIn ?? 60, plagues: r.plagues ?? 0, lastPlague: r.lastPlague })
  const byIndex = []
  for (const [i, p] of r.garden.entries()) {
    const target = byId[plantId(p.tg)] ?? null, entry = byId[plantId(p.e)]
    if (p.k === 'tree' && !entry?.idle) continue           // species that no longer exists
    const g = newPlant(p.k, p.k === 'tree' ? entry : target, p.x, p.y)
    Object.assign(g, { target, stage: p.s, stageIn: p.si, water: p.w, watered: p.wd, hp: p.hp, mulchUntil: p.mu, dropIn: p.d[0], leafIn: p.d[1], coneIn: p.d[2], age: p.a, chops: p.ch, mist: p.mi, wormUntil: p.wu ?? 0, pollenUntil: p.pu ?? 0, ivy: p.iv ?? 0, ivyIn: 12, honey: !!p.ho })
    byIndex[i] = g
    if (p.mu) { g.mulchEl = document.createElement('div'); g.mulchEl.className = 'mulch'; world.append(g.mulchEl) }
    if (p.mi) g.t.setMistletoe(true)
    if (p.dead) g.t.setExpr('dead')
    layout(g); if (p.sn) setSnow(g, p.sn)
  }
  friends.restore(r.friends, byIndex); renderTools()
  for (const p of r.weeds) if (byId[p.e]) addWeed(byId[p.e], p, { stage: p.s, stageIn: p.si, spreadIn: p.sp })
  for (const f of r.falling) newPlant(f.k, byId[plantId(f.tg)] ?? null, f.x, f.y)
  for (const d of r.drops) spawnDrop(d.t, d.x * W, d.y * H - 2, d.y * H, d.v, true)
  state.weather = r.weather; $('#game').dataset.weather = r.weather.kind
  drawSky(); setTool(TOOLS().some((t) => t.id === r.tool) ? r.tool : 'watering-can'); updateHud(); updateClock()
  if (r.plague) plagues.start(r.plague)                  // no escaping a plague by reloading
}
setInterval(saveRun, 4000)
addEventListener('pagehide', saveRun)
document.addEventListener('visibilitychange', () => { if (document.hidden) saveRun() })

function clearRun() {
  cancelCarry(); friends.clear(); tips.hide(); $('#pick').classList.add('hidden'); $('#workshop').classList.add('hidden'); plagues.clear(); $('#game').classList.remove('plague'); $('#victory').classList.add('hidden')
  for (const g of garden()) { g.morph?.sil.destroy(); g.t.destroy(); g.mulchEl?.remove() }
  for (const w of weeds()) w.t.destroy()
  for (const f of state.falling) f.t.destroy()
  for (const d of state.drops) d.el.remove()
  Object.assign(state, { garden: [], weeds: [], drops: [], falling: [], sap: startSap(state.biome), leaves: 0, wood: 0, upgrades: new Set(), pool: new Set(FRIENDS.filter((f) => friendOpen(f.id)).map((f) => f.id)), time: 0.1 * DAY_SECONDS, weedIn: 30, mistIn: 80, ivyIn: 55, lucky: 0, earned: 0, won: false, tally: { ...NO_TALLY }, plagueIn: 40, plagues: 0, lastPlague: null, timeMode: 'auto' })
}
function startRun(b) {
  clearRun()
  state.biome = b; state.inRun = true; state.sap = startSap(b)
  showScreen(null); state.pauses.delete('mainmenu')
  relayout(); renderTools(); renderShop(); setWeather(rollWeather(), true); drawSky(); setTool('watering-can'); updateHud()
  play('meta.biomeShift', 0.6); playMusic('biome.' + b)
}
/** the run is over for good: count the experience, then go on */
function finishRun(then = showMain) {
  saveRun(); const r = savedRun(); state.inRun = false; clearRun(); store.set('run', null)
  state.pauses.add('mainmenu'); renderShop(); showMain(); showResult(r, then)
}
/** what the run was worth, and which friends that brings */
function showResult(r, then) {
  const { rows, total } = runXp({ earned: r.earned ?? 0, won: !!r.won, tally: r.tally ?? { ...NO_TALLY, paid: r.earned ?? 0 } })
  if (!total) return then?.()
  const before = levelOf(meta.xp); meta.xp += total; store.set('xp', Math.round(meta.xp * 10) / 10)
  const l = levelOf(meta.xp), from = LEVELS[l - 1] ?? 0, to = LEVELS[l], fresh = FRIENDS.filter((f) => f.level > before && f.level <= l && !meta.unlocked.has('friend:' + f.id))
  pause('result'); play(fresh.length ? 'meta.unlock' : 'ui.panelOpen')
  const m = $('#victory')
  m.innerHTML = `<div class="card" style="--rar:#ffd56b"><div class="newline">Your run in ${BIOMES[r.biome].label}</div>
    <div class="tally">${rows.map(([a, b]) => `<span>${a}</span><b>${b}</b>`).join('')}<span class="sum">Experience</span><b class="sum">${total}</b></div>
    <div class="xpbar"><b>Level ${l}</b><div class="bar"><i style="width:${to ? (meta.xp - from) / (to - from) * 100 : 100}%"></i><span>${to ? `${Math.floor(meta.xp - from)} of ${to - from}` : 'Everyone is here'}</span></div></div>
    ${fresh.map((f) => `<div class="joined"><img src="${f.img}" alt=""><span><b>${f.name}</b> can join you from now on.${UPGRADES.some((u) => u.with === f.id) ? ' The workshop gets leaf mulch too.' : ''}</span></div>`).join('')}
    <div class="row end"><button class="ok">Go on</button></div></div>`
  m.classList.remove('hidden')
  $('.ok', m).onclick = () => { m.classList.add('hidden'); unpause('result'); play('ui.click'); then?.() }
}
function endRun() {
  saveRun(); clearRun(); state.inRun = false; state.pauses.add('mainmenu'); renderShop(); showMain()
}

// ---------------- sky ----------------
let lastSky = ''
function drawSky() {
  const p = phaseOfDay(), sky = skyAt(p)
  $('#sky').style.background = `linear-gradient(${sky.top}, ${sky.bottom})`
  $('#night').style.opacity = sky.night * 0.42
  $('#stars').style.opacity = sky.night
  const arc = (t, el, show) => {
    const r = Z * 0.12; el.style.width = el.style.height = r + 'px'
    el.style.left = (0.08 + 0.84 * t) * W - r / 2 + 'px'; el.style.top = 0.42 * H - Math.sin(Math.PI * t) * Math.max(0, 0.42 * H - HUD_H - 14) + 'px'
    el.style.display = show ? '' : 'none'
  }
  arc(Math.min(1, Math.max(0, p / 0.64)), $('#sun'), p < 0.64); arc(Math.min(1, Math.max(0, (p - 0.62) / 0.34)), $('#moon'), p >= 0.62)
  const key = `${isNight()}|${dayNo()}`
  if (key !== lastSky) { lastSky = key; updateClock() }
}

// ---------------- every icon bops on the beat too (hard two-frame swap, neighbours alternate) ----------------
const TREE_ICON = new RegExp(['meadow', 'tree-house', 'art/weeds/', ...BIOME_IDS.map((b) => `icons/${BIOMES[b].icon}\\.`)].join('|'))
let bopN = 0, lastBeat = -1
function bopIcons(beat) {
  const k = grooveFrame(beat, 0)
  if (k === lastBeat) return
  lastBeat = k; document.body.dataset.beat = k
  for (const im of document.querySelectorAll('img:not([data-bop]), .gface:not([data-bop])')) {
    im.dataset.bop = im.classList.contains('mistletoe') || im.closest('.tag') ? 'x' : bopN++ % 2   // tags hold still
    if (im.src && TREE_ICON.test(im.src)) im.dataset.base = ''
  }
}

// ---------------- main loop ----------------
let last = performance.now()
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now
  const beat = beatNow()
  tickAll(beat, paused()); bopIcons(beat); drawCursor()
  if (state.inRun && !paused()) { step(dt); drawWeather(dt); plagues.draw(dt) }
  tips.tick(dt)
  requestAnimationFrame(frame)
}
function stepFalling(dt) {
  for (const f of [...state.falling]) {
    f.vy += H * 2.2 * dt; f.py += f.vy * dt
    const floor = f.y * H - f.size * 0.9
    if (f.py >= floor) land(f); else f.t.el.style.top = Math.round(f.py) + 'px'
  }
}
function stepDrops(dt, keep) {
  for (const o of state.drops) {
    if (o.dead) continue
    if (o.y < o.floor) { o.vy += H * 1.6 * dt; o.y = Math.min(o.floor, o.y + o.vy * dt); o.x += o.vx * dt }
    else if (!keep && (o.life -= dt) <= 0) { o.dead = true; o.el.remove(); continue }
    o.el.style.left = Math.round(o.x - o.size / 2) + 'px'; o.el.style.top = Math.round(o.y - o.size) + 'px'
    o.el.style.opacity = o.life < 2 ? (Math.floor(o.life * 4) % 2 ? 0.4 : 1) : 1
    if (Math.hypot(pointer.x - o.x, pointer.y - (o.y - o.size / 2)) < o.size * 0.75) collect(o)
  }
  state.drops = state.drops.filter((o) => !o.dead)
}
function step(dt) {
  // during a plague the clock, the weather and every need stand still
  if (plagues.active()) { stepFalling(dt); stepPlague(dt); stepDrops(dt, true); return }
  state.time += dt; plagues.schedule(dt)
  drawSky()
  const night = isNight(), wk = state.weather.kind, raining = wk === 'rain' || wk === 'storm'
  if ((state.weather.left -= dt) <= 0) setWeather(rollWeather())
  if (wk === 'storm' && (state.lightningIn -= dt) <= 0) { lightning(); state.lightningIn = 14 + Math.random() * 14 }
  // weeds only start turning up once the first tree has been found
  if (garden().some((g) => g.kind === 'tree')) {
    if ((state.weedIn -= dt) <= 0) { spawnWeed(); state.weedIn = 34 + Math.random() * 16 }
    if ((state.mistIn -= dt) <= 0) { if (Math.random() < 0.6) spawnMistletoe(); state.mistIn = 70 + Math.random() * 40 }
    if (IVY_BIOMES.includes(state.biome) && (state.ivyIn -= dt) <= 0) { spawnIvy(); state.ivyIn = 55 + Math.random() * 40 }
  }
  for (const w of [...weeds()]) {
    if (w.carried) continue
    if (w.roll) { stepRoll(w, dt); continue }
    if (w.stage < WEED_STAGES.length - 1) { if ((w.stageIn -= dt) <= 0) { w.stage++; w.stageIn = WEED_STEP; layout(w) } }
    else if ((w.spreadIn -= dt) <= 0) { spawnWeed(w.entry.id === 'clover4' ? byId.clover : w.entry, pickSpot(w, 0.1)); w.spreadIn = 24 + Math.random() * 10 }
  }
  stepFalling(dt)
  if (state.pouring && state.tool === 'watering-can') for (const g of has('bigcan') ? garden().filter((o) => o.box && !o.carried && pointer.x > o.box.x0 - H * 0.07 && pointer.x < o.box.x1 + H * 0.07 && pointer.y > o.box.y0 - H * 0.07 && pointer.y < o.box.y1 + H * 0.07) : plantsAt(pointer.x, pointer.y)) waterTree(g, 1.2 * dt)
  for (const g of [...garden()]) {
    if (g.morph) { stepMorph(g, dt); continue }
    if (g.carried) continue
    if (g.t.expr === 'dead') { g.t.setStatus([]); continue }
    const young = g.kind === 'seed' || g.stage < 2, mulched = g.mulchUntil > state.time
    const scale = scaleOf(g) * (g.kind === 'seed' ? 0.3 : 1)
    const heat = (wk === 'sun' && state.time > (g.freshUntil ?? 0) ? 1.8 : 1) * (state.biome === 'desert' ? 1.15 : 1) * (g.entry.leaf === 'none' ? 0.5 : 1)   // succulents store water
    g.water = Math.max(0, g.water - ((night ? 0.5 : 1) / 75) * (1.4 - scale * 0.6) * heat * (mulched ? 0.5 : 1) * dt)
    if (raining || wet(g)) { g.water = Math.min(1, g.water + 0.06 * dt); g.watered = true }
    const thirsty = g.water < THIRSTY, asks = thirsty || (g.kind === 'seed' && (g.water < SEED_THIRSTY || !g.watered)) || !g.watered,   // seeds ask for water long before it hurts them
       blasted = wk === 'sandstorm' && !sheltered(g)
    if (state.biome === 'alpine' && g.kind === 'tree') {
      if (wk === 'snow') setSnow(g, Math.min(1, g.snow + dt / 34))
      else if (g.snow > 0) { setSnow(g, Math.max(0, g.snow - dt / 60)); g.water = Math.min(1, g.water + dt / 120) }
      if (g.snow >= 1) {                                   // too heavy: a branch goes unless someone shakes it off
        g.snapIn = (g.snapIn ?? 9) - dt
        if (g.snapIn <= 0) { g.snapIn = null; setSnow(g, 0); g.hp = Math.max(1, g.hp - 30); play('snow.snap'); floatText(g.x * W - 60, g.box.y0, 'A branch snapped', '#fff') }
      } else g.snapIn = null
    }
    if (g.ivy && g.ivy < 3 && (g.ivyIn -= dt) <= 0) { g.ivy++; g.ivyIn = 14; placeIvy(g) }
    let drain = 0
    if (thirsty) drain += 1.4
    if (blasted) drain += young ? 1.1 : 0.45
    if (g.mist) drain += 0.35
    if (drain) g.hp -= drain * dt
    else if (g.water > 0.3) g.hp = Math.min(100, g.hp + (g.t.statuses.includes('sleep') ? 2 : 0.8) * dt)       // sleep heals
    if (g.hp <= 0) { killPlant(g); continue }
    g.age += dt
    const rate = (!g.watered || blockedByWeed(g) || smothered(g) ? 0 : g.hp >= 50 ? 1 : g.hp >= 25 ? 0.4 : 0) * ((g.wormUntil ?? 0) > state.time ? 2 : 1)
    if (rate && (g.stageIn -= dt * rate * (g.water > 0.3 ? 1 : 0.4)) <= 0) {
      if (g.kind === 'seed') {
        if (g.stage === 0) { g.stage = 1; g.stageIn = SPROUT_TIME[1]; layout(g); play('tree.grow', 0.5) }
        else { startMorph(g); continue }
      } else if (g.stage < TREE_STAGES.length - 1) { g.stage++; g.stageIn = treeStageTime(g.entry); layout(g); play('tree.grow', 0.5) }
      else {
        const ancient = catalog.find((e) => e.eco === 'age:' + g.entry.id)
        if (ancient && g.age > 240) { play('tree.ancient'); swapSprite(g, ancient); blush(g, 2); discover(ancient) }
        g.stageIn = 9999
      }
    }
    // drops: rarer trees drop more often
    if (g.kind === 'tree') {
      if ((g.dropIn -= dt * ((g.pollenUntil ?? 0) > state.time ? 2 : 1)) <= 0) {
        dropSap(g); if (g.honey) { g.honey = false; dropSap(g) }
        g.dropIn = RARITY[rarityOf(g.entry)].drop - g.stage * 0.4 + Math.random() * 2
      }
      if (has('leafmulch') && g.entry.leaf === 'deciduous' && g.stage >= 1 && (g.leafIn -= dt) <= 0) {
        for (let i = 0; i < (Math.random() < 0.4 ? 2 : 1); i++) spawnDrop('leaves', g.box.x0 + Math.random() * (g.box.x1 - g.box.x0), g.box.y0 + (g.box.y1 - g.box.y0) * 0.3, g.y * H + H * (0.01 + Math.random() * 0.03), 1)
        g.leafIn = 24 + Math.random() * 10
      }
      if (has('leafmulch') && g.entry.cone && g.stage >= 2 && (g.coneIn -= dt) <= 0) {
        spawnDrop('cones', g.box.x0 + Math.random() * (g.box.x1 - g.box.x0), g.box.y0 + (g.box.y1 - g.box.y0) * 0.4, g.y * H + H * (0.01 + Math.random() * 0.03), 1)
        g.coneIn = 30 + Math.random() * 12
      }
    }
    const status = []
    if (asks) status.push('thirsty')
    if (g.snow > 0.66) status.push('snow')
    if (blasted) status.push('sand')
    const sleeping = night && !status.length
    if (sleeping) status.push('sleep')
    const e = state.time < g.blushUntil ? 'blush' : sleeping ? 'sleepy' : g.hp >= 75 ? 'happy' : g.hp >= 50 ? 'neutral' : g.hp >= 25 ? 'sad' : 'dizzy'
    if (e === 'sad' && g.t.expr !== 'sad' && g.t.expr !== 'dizzy') play('tree.thirsty', 0.5)
    g.t.setExpr(e); g.t.setStatus(status)
  }
  friends.step(dt)
  if ((friendTick -= dt) <= 0) { friendTick = 0.5; watchTips(); if (!paused() && !carry && friends.slots().free > 0) openPick() }
  stepDrops(dt)
  checkGoal()
}

// ---------------- boot ----------------
relayout(); renderTools(); setWeather('clear', true); drawSky(); updateHud(); showMain()
requestAnimationFrame(frame)

if (import.meta.env.DEV) window.__ig = { finishRun, showResult, discover, relayout, stepPlague,  isNight, collect, pluckWeed, waterTree, step, friends, tips, dropSap, saveRun, resumeRun, state, meta, newPlant, byId, updateHud, openLexicon, openPick, openCredits, spawnIvy, placeIvy, smothered, bits, garden, weeds, spawnDrop, setTool, spawnWeed, spawnMistletoe, setWeather, plagues, checkGoal, setSnow, showBiomes, buy, queueCard, startRun, endRun, showUnlocks, openWorkshop, settled, rollSpecies, fitShop, renderShop, chopping, setHover, watchTips }
