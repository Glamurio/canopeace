import './engine/sprite.css'
import './style.css'
import catalog from './data/catalog.json'
import sfx from './data/sfx.json'
import { makeTree, tickAll, loadFaces, EXPRESSIONS } from './engine/tree.js'
import { beatNow } from './engine/beat.js'
import { BIOMES, BIOME_IDS } from './engine/biomes.js'
import { SEASONS } from './engine/seasons.js'
import { play, playMusic, stopMusic, setMusicVolume, settings, musicCredits } from './engine/audio.js'

await loadFaces()
const originals = import.meta.glob(['/assets/trees/*.png', '/assets/icons/*.png', '/assets/weeds/*.png', '/assets/unsorted/*.png'], { eager: true, query: '?url', import: 'default' })
const origUrl = (e) => originals[`/assets/${e.dir ?? 'trees'}/${e.src}.png`]

const EXPR_SFX = { happy: 'tree.happy', blush: 'tree.blush', sad: 'tree.thirsty', dead: 'tree.die', sleepy: 'ui.click' }
const ROLE_ORDER = ['entity', 'shrub', 'weed', 'wanted', 'wanted-shrub', 'seedling', 'sapling', 'unassigned', 'event-icon', 'state', 'enemy', 'decor', 'season-icon', 'weather-icon', 'status-icon', 'biome-icon', 'ui-icon']

// ---------- filter bar ----------
const filt = { biomes: new Set(), role: 'plants', season: 'summer', night: false, idle: true, orig: false, q: '' }
// trees and shrubs together are 'plants', so nothing that grows is hidden by default
const roleOk = (e) => filt.role === 'all' || (filt.role === 'plants' ? e.role === 'entity' || e.role === 'shrub' : e.role === filt.role)
const biomeBar = document.getElementById('biomefilter')
for (const b of [...BIOME_IDS, 'other']) {
  const n = catalog.filter((e) => (b === 'other' ? !BIOMES[e.biome] : e.biome === b) && roleOk(e)).length
  const btn = document.createElement('button'); btn.dataset.b = b
  btn.innerHTML = b === 'other' ? 'Other' : `<img src="/art/icons/${BIOMES[b].icon}.png" alt="">${BIOMES[b].label}`
  btn.onclick = () => { filt.biomes.has(b) ? filt.biomes.delete(b) : filt.biomes.add(b); btn.classList.toggle('on'); apply(); play('ui.click') }
  biomeBar.append(btn)
}
const roleSel = document.getElementById('role')
roleSel.append(new Option('all plants', 'plants'), new Option('everything', 'all'))
ROLE_ORDER.forEach((r) => roleSel.append(new Option({ entity: 'trees only', shrub: 'shrubs only' }[r] ?? r, r)))
roleSel.value = filt.role
roleSel.onchange = () => { filt.role = roleSel.value; apply() }
const seasonSel = document.getElementById('season')
SEASONS.forEach((s) => seasonSel.append(new Option(s, s))); seasonSel.value = 'summer'
seasonSel.onchange = () => { filt.season = seasonSel.value; trees.forEach((t) => t.setSeason(filt.season)) }
document.getElementById('night').onchange = (ev) => { filt.night = ev.target.checked; trees.forEach((t) => { t.setExpr(filt.night ? 'sleepy' : 'neutral'); t.setStatus(filt.night ? ['sleep'] : []) }) }
document.getElementById('idle').onchange = (ev) => { filt.idle = ev.target.checked }
document.getElementById('orig').onchange = (ev) => { filt.orig = ev.target.checked; grid.classList.toggle('show-orig', filt.orig) }
// review: least certain names first, optionally only the doubtful ones
const sortSel = document.getElementById('sort'), certSel = document.getElementById('cert')
sortSel.onchange = () => { const by = sortSel.value === 'cert' ? (a, z) => (a._e.certainty ?? 99) - (z._e.certainty ?? 99) || a._i - z._i : (a, z) => a._i - z._i; grid.append(...[...grid.children].sort(by)) }
certSel.onchange = () => { filt.cert = +certSel.value; apply() }
document.getElementById('q').oninput = (ev) => { filt.q = ev.target.value.toLowerCase(); apply() }
const musicBtn = document.getElementById('music')
musicBtn.onclick = () => {
  const on = musicBtn.classList.toggle('on')
  if (!on) return stopMusic(0.3)
  if (settings.music === 0) setMusicVolume(0.5)
  playMusic('biome.forest', { fade: 0.3 })
}

// ---------- grid ----------
const grid = document.getElementById('grid')
const trees = []
const ordered = [...catalog].sort((a, z) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(z.role) || BIOME_IDS.indexOf(a.biome) - BIOME_IDS.indexOf(z.biome) || a.size - z.size)
for (const e of ordered) {
  const card = document.createElement('div'); card.className = 'card' + (e.art ? '' : ' noart'); card._e = e; card._i = grid.children.length
  const wrap = document.createElement('div'); wrap.className = 'stage'
  let t = null
  if (e.art) {
    t = makeTree(e, { season: filt.season, phase: trees.length % 2 })
    // scale each sprite to its world size so relative sizes are visible (oak = 1.0)
    t.el.style.width = Math.min(100, e.size * 80) + '%'
    t.el.style.transform = `translateY(${((e.idle.frame - e.bbox[3] - e.idle.pad) / e.idle.frame) * 100}%)`
    const orig = document.createElement('img'); orig.className = 'orig'; orig.src = origUrl(e) ?? ''; orig.alt = ''
    orig.style.width = Math.min(100, e.size * 80) + '%'
    orig.style.transform = `translateY(${((512 - e.bbox[3]) / 512) * 100}%)`
    wrap.append(t.el, orig)
  } else wrap.innerHTML = '<div class="needart">needs art</div>'
  card.append(wrap)
  const cert = e.certainty == null ? (e.role === 'entity' || e.role === 'shrub' ? '<span class="tag named">named</span>' : '') : `<span class="tag cert c${e.certainty <= 3 ? 'low' : e.certainty <= 6 ? 'mid' : 'high'}" title="${e.certaintyWhy ?? ''}">ID ${e.certainty}/10</span>`
  card.insertAdjacentHTML('beforeend', `<h3>${e.name}</h3>${e.sci ? `<div class="sci">${e.sci}</div>` : ''}
    <div class="meta"><span class="tag ${e.role}">${e.role}</span><span class="tag">${BIOMES[e.biome]?.label ?? e.biome}</span>${cert}${e.size ? `<span class="tag">size ${e.size}</span>` : ''}${e.eco ? `<span class="tag">${e.eco.replace('near:', 'near ').replace('age:', 'old ')}</span>` : ''}</div>
    ${e.certaintyWhy && e.certainty != null ? `<p class="why">${e.certaintyWhy}</p>` : ''}
    ${e.native ? `<p class="blurb"><b>${e.native}.</b> ${e.blurb}</p>` : e.blurb ? `<p class="blurb">${e.blurb}</p>` : ''}<div class="id">${e.art ? e.id : ''}</div>`)
  card.onclick = () => {
    if (!t || !t.entry.faces.length) return play('ui.denied')
    const next = EXPRESSIONS[(EXPRESSIONS.indexOf(t.expr) + 1) % EXPRESSIONS.length]
    t.setExpr(next); t.setStatus(next === 'sleepy' ? ['sleep'] : []); play(EXPR_SFX[next] ?? 'ui.click')
  }
  grid.append(card); if (t) trees.push(t)
}
function apply() {
  for (const c of grid.children) {
    const e = c._e
    const okB = !filt.biomes.size || filt.biomes.has(BIOMES[e.biome] ? e.biome : 'other')
    const okR = roleOk(e)
    const okQ = !filt.q || (e.name + ' ' + e.sci + ' ' + e.id).toLowerCase().includes(filt.q)
    const okC = !filt.cert || (e.certainty != null && e.certainty <= filt.cert)
    c.style.display = okB && okR && okQ && okC ? '' : 'none'
  }
  const shown = [...grid.children].filter((c) => c.style.display !== 'none').length
  document.getElementById('count').textContent = `${shown} shown`
  for (const btn of biomeBar.children) {
    const b = btn.dataset.b
    const n = catalog.filter((e) => (b === 'other' ? !BIOMES[e.biome] : e.biome === b) && roleOk(e)).length
    btn.dataset.n = n
  }
}
apply()

const exprBox = document.getElementById('exprs')
for (const ex of EXPRESSIONS) {
  const b = document.createElement('button'); b.textContent = ex
  b.onclick = () => { trees.forEach((t) => { if (t.entry.faces.length) { t.setExpr(ex); t.setStatus(ex === 'sleepy' ? ['sleep'] : []) } }); play(EXPR_SFX[ex] ?? 'ui.click') }
  exprBox.append(b)
}

function loop() { if (filt.idle) tickAll(beatNow()); else trees.forEach((t) => t.setFrame(0)); requestAnimationFrame(loop) }
requestAnimationFrame(loop)

// ---------- tabs + sfx ----------
let palMounted = false
document.querySelectorAll('nav button[data-tab]').forEach((b) => b.onclick = () => {
  document.querySelectorAll('nav button[data-tab], .tab').forEach((x) => x.classList.remove('on'))
  b.classList.add('on'); document.getElementById(b.dataset.tab).classList.add('on'); play('ui.click')
  if (b.dataset.tab === 'palette' && !palMounted) { palMounted = true; import('./palette.js').then((m) => m.mountPalette(document.getElementById('palette'))) }
})
const list = document.getElementById('sfxlist')
for (const [ev, s] of Object.entries(sfx)) {
  const row = document.createElement('div'); row.className = 'sfx'
  const b = document.createElement('button'); b.textContent = 'Play'; b.onclick = () => play(ev)
  row.append(b); row.insertAdjacentHTML('beforeend', `<div><b>${ev}</b> <small>${s.note}</small><small>${s.source}</small></div>`)
  list.append(row)
}
document.getElementById('credit').textContent = musicCredits()
