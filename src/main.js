import './style.css'
import catalog from './data/catalog.json'
import sfx from './data/sfx.json'

// Original (face-baked) art, bundled by Vite straight from /assets for the comparison toggle.
const originals = import.meta.glob(['/assets/*.png', '/assets/mine/*.webp'], { eager: true, query: '?url', import: 'default' })
const origUrl = (id) => originals[`/assets/${id}.png`] ?? originals[`/assets/mine/${id}.webp`]

export const EXPRESSIONS = ['neutral', 'happy', 'blush', 'thirsty', 'sad', 'wilted', 'sleepy', 'shocked', 'dizzy', 'angry', 'dead']
const EXPR_SFX = { happy: 'tree.happy', blush: 'tree.blush', thirsty: 'tree.thirsty', sad: 'tree.hurt', dead: 'tree.die', dizzy: 'pest.bonk', shocked: 'pest.warning', wilted: 'tree.drink' }
const FACE_BOX = { w: 260, h: 140, ox: 130, oy: 70, span: 125 } // expression SVG geometry (see public/art/expressions)

const svgText = {}
await Promise.all(EXPRESSIONS.map(async (e) => { svgText[e] = await (await fetch(`/art/expressions/${e}.svg`)).text() }))

const audio = {}
export function play(event, vol = 0.5) {
  const s = sfx[event]; if (!s) return
  const a = (audio[event] ??= new Audio('/' + s.file)).cloneNode()
  a.volume = vol; a.playbackRate = 0.94 + Math.random() * 0.12; a.play().catch(() => {})
}

// ---------- a tree: 2-frame idle body + swappable face(s) ----------
const live = new Set()
export function makeTree(entry, expr = 'neutral') {
  const N = entry.idle.frame, pad = entry.idle.pad
  const el = document.createElement('div'); el.className = 'sprite'
  const body = document.createElement('div'); body.className = 'body'
  body.style.backgroundImage = `url(/art/idle/${entry.id}.png)`
  const orig = document.createElement('img'); orig.className = 'orig'; orig.src = origUrl(entry.id); orig.alt = ''
  // original is 512 (no pad): inset it so it lines up with the padded frame
  orig.style.inset = `${pad / N * 100}%`; orig.style.width = orig.style.height = `${512 / N * 100}%`
  el.append(body, orig)
  const faces = entry.faces.map((f, i) => {
    const d = document.createElement('div'); d.className = 'face'
    const s = f.eyeSpan / FACE_BOX.span
    const pos = (dx, dy) => ({ left: (f.cx + pad + dx - FACE_BOX.ox * s) / N * 100, top: (f.cy + pad + dy - FACE_BOX.oy * s) / N * 100 })
    const [bx, by] = entry.idle.faceOffsetB[i] ?? [0, 0]
    d._pos = [pos(0, 0), pos(bx, by)]
    d.style.width = FACE_BOX.w * s / N * 100 + '%'; d.style.height = FACE_BOX.h * s / N * 100 + '%'
    d.style.setProperty('--blush', f.blushColor ?? '#ffa1ac')
    d._hasBlush = !!f.blushColor
    el.append(d); return d
  })
  const t = { el, body, faces, frame: -1, period: 420 + Math.random() * 180, phase: Math.random() * 1000, expr: null, idle: true }
  t.setExpr = (e) => {
    t.expr = e
    for (const d of faces) {
      d.innerHTML = svgText[e]
      const b = d.querySelector('.blush'); if (b && !d._hasBlush && e !== 'blush') b.style.display = 'none'
    }
  }
  t.setFrame = (k) => {
    if (k === t.frame) return; t.frame = k
    body.classList.toggle('b', k === 1)
    for (const d of faces) { const p = d._pos[k]; d.style.left = p.left + '%'; d.style.top = p.top + '%' }
  }
  t.setExpr(expr); t.setFrame(0); live.add(t)
  return t
}

let idleOn = true
function tick(now) {
  for (const t of live) t.setFrame(idleOn && t.idle ? Math.floor((now + t.phase) / t.period) % 2 : 0) // hard swap, no tween
  requestAnimationFrame(tick)
}
requestAnimationFrame(tick)

// ---------- Asset lab ----------
const grid = document.getElementById('grid')
const roles = [...new Set(catalog.map((e) => e.role))]
const roleSel = document.getElementById('role')
roles.forEach((r) => roleSel.append(new Option(r, r)))
const trees = []
for (const e of catalog) {
  const card = document.createElement('div'); card.className = 'card'; card.dataset.role = e.role
  const t = makeTree(e)
  card.append(t.el)
  card.insertAdjacentHTML('beforeend', `<h3>${e.name}</h3><div class="meta"><span class="tag ${e.confidence.startsWith('named') ? 'named' : 'guess'}">${e.confidence}</span><span class="tag ${e.role}">${e.role}</span><span class="tag">${e.biome}</span>${e.faces.length > 1 ? `<span class="tag">${e.faces.length} faces</span>` : ''}</div><div class="id">${e.id}</div>`)
  card.title = e.notes
  card.onclick = () => {
    if (!t.faces.length) return play('ui.denied')
    const next = EXPRESSIONS[(EXPRESSIONS.indexOf(t.expr) + 1) % EXPRESSIONS.length]
    t.setExpr(next); play(EXPR_SFX[next] ?? 'ui.click')
  }
  grid.append(card); trees.push(t)
}
const exprBox = document.getElementById('exprs')
for (const ex of EXPRESSIONS) {
  const b = document.createElement('button'); b.textContent = ex
  b.onclick = () => { trees.forEach((t) => t.setExpr(ex)); play(EXPR_SFX[ex] ?? 'ui.click') }
  exprBox.append(b)
}
roleSel.onchange = () => { for (const c of grid.children) c.style.display = !roleSel.value || c.dataset.role === roleSel.value ? '' : 'none' }
document.getElementById('idle').onchange = (ev) => { idleOn = ev.target.checked }
document.getElementById('orig').onchange = (ev) => grid.classList.toggle('show-orig', ev.target.checked)

// ---------- tabs ----------
document.querySelectorAll('nav button').forEach((b) => b.onclick = () => {
  document.querySelectorAll('nav button, .tab').forEach((x) => x.classList.remove('on'))
  b.classList.add('on'); document.getElementById(b.dataset.tab).classList.add('on'); play('ui.click')
})

// ---------- style mock scene ----------
const stage = document.getElementById('stage')
stage.insertAdjacentHTML('beforeend', '<img class="bg" src="/art/ui/bg-meadow.svg" alt="">')
const byId = Object.fromEntries(catalog.map((e) => [e.id, e]))
const SCENE = [['tree_2880298', 'happy', 190, 240], ['cactus_7160075', 'blush', 420, 190], ['pine_6248093', 'thirsty', 600, 210], ['apple-tree_8709776', 'neutral', 800, 240], ['tree_9113212', 'dead', 1010, 220]]
for (const [id, ex, cx, size] of SCENE) {
  const e = byId[id], N = e.idle.frame, pad = e.idle.pad
  const t = makeTree(e, ex)
  const w = size * N / 512 // frame incl. padding, in 1280-space
  const baseY = 610 // soil line
  const top = baseY - (e.bbox[3] + pad) / N * w
  Object.assign(t.el.style, { position: 'absolute', width: w / 12.8 + '%', left: (cx - w / 2) / 12.8 + '%', top: top / 7.2 + '%' })
  t.el.onclick = () => { const n = EXPRESSIONS[(EXPRESSIONS.indexOf(t.expr) + 1) % EXPRESSIONS.length]; t.setExpr(n); play(EXPR_SFX[n] ?? 'ui.click') }
  stage.append(t.el)
}
const hud = document.createElement('div'); hud.className = 'hud'
hud.innerHTML = await (await fetch('/art/ui/hud-mock.svg')).text()
hud.querySelector('svg').setAttribute('width', '100%'); hud.querySelector('svg').setAttribute('height', '100%')
hud.style.pointerEvents = 'none'
stage.append(hud)

// ---------- SFX draft ----------
const list = document.getElementById('sfxlist')
for (const [ev, s] of Object.entries(sfx)) {
  const row = document.createElement('div'); row.className = 'sfx'
  const b = document.createElement('button'); b.textContent = '▶'; b.onclick = () => play(ev, 0.7)
  row.append(b); row.insertAdjacentHTML('beforeend', `<div><b>${ev}</b> <small>${s.note}</small><small>${s.source}</small></div>`)
  list.append(row)
}
