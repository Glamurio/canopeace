// Plagues. The calm stops, an alarm rings, and a swarm comes in fast from every side.
// Everything is drawn on one canvas, so a hundred pests cost very little.
import bugs from '../public/art/bugs/bugs.json'

export const PESTS = {
  locust: { title: 'Plague of Locusts', slot: 'plague.locusts', size: 0.074, count: (s) => 10 + 5 * s,
    name: 'Locusts', text: 'Fly in by the dozen and flutter around the crowns. Every one of them nibbles all the time.' },
  termite: { title: 'Plague of Termites', slot: 'plague.termites', size: 0.056, count: (s) => 6 + 3 * s,
    name: 'Termites', text: 'Crawl in over the ground, hang on to a trunk and bite again and again.' },
  aphid: { title: 'Plague of Aphids', slot: 'plague.aphids', size: 0.044, count: (s) => 8 + 2 * s,
    name: 'Aphids', text: 'Hop onto a tree and multiply. One is harmless, fifty are not. Get them early.' },
}
const TEXT_1 = 'Ye who stands in defiance of God...'
const ALARMS = [0.9, 1.75, 2.6], SWARM_AT = 4.0, SPAWN_SECONDS = 30, MIN_TREES = 4, MAX_PESTS = 180
const GRIP = 0.052, PUFF = 0.082, PUFF_EVERY = 0.3
const rand = (a, b) => a + Math.random() * (b - a)
const pick = (l) => l[Math.floor(Math.random() * l.length)]

export function createPlagues(G) {
  const S = G.state, canvas = G.canvas, ctx = canvas.getContext('2d'), banner = G.banner
  let P = null, pests = [], puffs = [], sprites = {}, cooldown = 0
  const sheets = Object.fromEntries(Object.keys(PESTS).map((k) => { const i = new Image(); i.src = `/art/bugs/${k}.png`; return [k, i] }))
  const trees = () => G.garden().filter((g) => g.kind === 'tree' && g.t.expr !== 'dead' && !g.morph)
  const strength = () => trees().reduce((a, g) => a + 0.4 + 0.12 * g.stage, 0)   // a grown tree counts 1
  const plan = () => { S.plagueIn = Math.max(70, 190 - 8 * strength()) }

  // ---- timetable ----
  function schedule(dt) {
    if (trees().length < MIN_TREES || !trees().some((g) => g.stage >= 4)) return
    if ((S.plagueIn -= dt) <= 0) start()
  }
  function start(type) {
    if (P) return
    type ??= pick(Object.keys(PESTS).filter((k) => k !== S.lastPlague))
    P = { type, def: PESTS[type], t: 0, phase: 'alarm', rang: 0, due: [] }
    S.lastPlague = type; S.plague = type
    G.stopMusic(0.8); G.primeMusic(P.def.slot); G.onStart()
  }
  function swarm() {
    P.phase = 'swarm'; P.t0 = P.t
    const n = Math.min(MAX_PESTS, Math.round(P.def.count(strength()) * (0.75 + 0.14 * (S.plagues ?? 0))))
    for (let i = 0; i < n; i++) P.due.push(i < n * 0.45 ? rand(0, 2.5) : rand(3, SPAWN_SECONDS - 1))
    P.due.sort((a, b) => a - b)
    G.playMusic(P.def.slot, { fade: 0.15, restart: true }); say(P.def.title, 'title'); G.discover(P.type)
  }
  function end(saved) {
    S.plagues = (S.plagues ?? 0) + 1; S.plague = null; P = null; pests = []; plan()
    say(''); G.onEnd(saved)
  }
  function say(text, cls = '') { banner.hidden = !text; banner.className = cls; banner.textContent = text; if (text) { void banner.offsetWidth; banner.classList.add('show') } }

  // ---- pests ----
  function spawn(at) {
    const { W, H } = G.size(), k = P.type, side = Math.random(), top = G.top()
    const p = { k, hp: 3, x: 0, y: 0, vx: 0, vy: 0, dir: 1, st: 'come', tree: null, age: Math.random() * 9, tick: rand(0, 0.4), hurt: 0, lift: 0, ox: 0, oy: 0, swap: 0 }
    if (at) Object.assign(p, at)
    else if (k === 'locust') { p.x = side < 0.4 ? -60 : side < 0.8 ? W + 60 : rand(0, W); p.y = side < 0.8 ? rand(top, H * 0.75) : top - 70 }
    else { p.x = side < 0.4 ? -50 : side < 0.8 ? W + 50 : rand(W * 0.1, W * 0.9); p.y = side < 0.8 ? rand(H * 0.62, H * 0.95) : H + 50 }
    pests.push(p); return p
  }
  function choose(p, near) {
    const { W } = G.size(), l = trees().filter((g) => g !== p.tree); const all = l.length ? l : trees()
    if (!all.length) return null
    // mostly the closest ones, with some luck, so a swarm spreads out
    p.tree = all.map((g) => ({ g, s: Math.abs(g.x * W - p.x) / W * (near ? 1 : 0.5) + Math.random() * 0.5 })).sort((a, b) => a.s - b.s)[0].g
    const b = p.tree.box
    if (p.k === 'termite') { p.ox = (Math.random() < 0.5 ? -1 : 1) * (b.x1 - b.x0) * rand(0.05, 0.13); p.oy = -(b.y1 - b.y0) * rand(0.02, 0.3) }
    if (p.k === 'aphid') { const q = G.spot(p.tree); p.ox = q[0] - p.tree.x * W; p.oy = q[1] - p.tree.box.y1 }
    p.st = 'come'; p.hop = 0
    return p.tree
  }
  const lives = (g) => g && g.t.expr !== 'dead' && G.garden().includes(g)
  function bounce(p) { const { H } = G.size(); p.st = 'bounce'; p.vx = rand(-0.5, 0.5) * H; p.vy = -rand(0.5, 0.8) * H; p.floor = Math.min(H * 0.95, (p.tree?.box.y1 ?? p.y) + rand(0, 30)); G.play('pest.boing', 0.5, 150) }
  function bite(p, amount) {
    const g = p.tree; g.hp = Math.max(0, g.hp - amount); g.bitten = 0.12; G.play('pest.bite', 0.5, 110)
    if (g.hp <= 0) G.kill(g)
  }
  /** Arachne's tree: whatever comes close sticks to the web */
  function web(p) {
    const g = G.guarded(); if (!g || p.st === 'web' || p.st === 'die') return false
    const b = g.box, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, r = Math.max(b.x1 - b.x0, b.y1 - b.y0) * 0.6
    if (Math.hypot(p.x - cx, p.y - cy) > r) return false
    if (P.webIn > 0) { if (p.tree === g) choose(p); return p.tree === g }
    P.webIn = 0.45; p.st = 'web'; p.age = 0; G.play('friend.web', 0.6, 200); return true
  }
  function die(p) { p.st = 'die'; p.age = 0; p.vx = rand(-0.2, 0.2) * G.size().H; p.vy = -0.35 * G.size().H; G.play('pest.squish', 0.7, 70) }

  function move(p, dt) {
    const { W, H } = G.size()
    p.age += dt; p.hurt = Math.max(0, p.hurt - dt)
    if (p.st === 'die') { p.vy += H * 2.2 * dt; p.x += p.vx * dt; p.y += p.vy * dt; return p.age < 0.55 }
    if (p.st === 'web') return p.age < 0.7
    if (p.st === 'flee') { p.x += p.vx * dt; p.y += p.vy * dt; return p.x > -90 && p.x < W + 90 && p.y > -90 && p.y < H + 90 }
    if (p.st === 'bounce') { p.vy += H * 2.4 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.vy > 0 && p.y >= p.floor) { p.y = p.floor; p.tree = null; p.st = 'come' } return true }
    if (web(p)) return true
    if (!lives(p.tree)) {
      if (p.tree && p.st === 'on') { bounce(p); return true }
      if (!choose(p, true)) { p.st = 'flee'; p.vx = (p.x < W / 2 ? -1 : 1) * H; p.vy = -0.3 * H; return true }
    }
    const g = p.tree, b = g.box
    if (p.k === 'locust') {
      const cx = (b.x0 + b.x1) / 2, cy = b.y0 + (b.y1 - b.y0) * 0.36, rx = Math.max(30, (b.x1 - b.x0) * 0.6), ry = Math.max(26, (b.y1 - b.y0) * 0.4)
      if ((p.swap -= dt) <= 0) { p.swap = rand(0.22, 0.6); p.ox = rand(-1, 1) * rx; p.oy = rand(-1, 1) * ry }
      if ((p.stay = (p.stay ?? rand(4, 8)) - dt) <= 0) { p.stay = rand(4, 8); choose(p) }
      const dx = cx + p.ox - p.x, dy = cy + p.oy - p.y, d = Math.hypot(dx, dy) || 1, top = Math.min(1.25 * H, d * 7)
      p.vx += (dx / d * top - p.vx) * Math.min(1, 7 * dt); p.vy += (dy / d * top - p.vy) * Math.min(1, 7 * dt)
      p.x += p.vx * dt; p.y += p.vy * dt; if (Math.abs(p.vx) > 40) p.dir = p.vx > 0 ? -1 : 1
      if (Math.abs(p.x - cx) < rx * 1.2 && Math.abs(p.y - cy) < ry * 1.3 && (p.tick -= dt) <= 0) { p.tick = 0.3; bite(p, 0.25) }
      return true
    }
    const tx = g.x * W + p.ox, ty = g.y * H + p.oy
    if (p.st === 'on') {
      p.x = tx; p.y = ty
      if (p.k === 'termite') { p.dir = p.ox > 0 ? 1 : -1; if ((p.tick -= dt) <= 0) { p.tick = 0.95; p.snap = 0.16; bite(p, 1.55) } p.snap = Math.max(0, (p.snap ?? 0) - dt) }
      else {
        if ((p.tick -= dt) <= 0) { p.tick = 0.8; bite(p, 0.45) }
        if (P.phase === 'swarm' && P.t - P.t0 < SPAWN_SECONDS && (p.breed = (p.breed ?? rand(1.4, 2.6)) - dt) <= 0) {
          p.breed = rand(1.8, 3)
          const here = pests.filter((q) => q.tree === g && q.st === 'on').length
          if (pests.length < Math.min(MAX_PESTS, (20 + 9 * strength()) * (0.75 + 0.14 * (S.plagues ?? 0)))) { const c = spawn({ x: p.x, y: p.y }); c.tree = here < 14 ? g : null; if (c.tree) { const q = G.spot(g); c.ox = q[0] - g.x * W; c.oy = q[1] - b.y1 } G.play('pest.breed', 0.4, 120) }
        }
      }
      return true
    }
    if (p.k === 'termite') {
      const dx = tx - p.x, gy = Math.abs(dx) < 26 ? ty : g.y * H, dy = gy - p.y, d = Math.hypot(dx, dy), s = H * 0.46 * dt * (0.55 + 0.9 * Math.abs(Math.sin(p.age * 11)))
      if (d <= s + 2 && gy === ty) { p.st = 'on'; return true }
      if (d > 0.5) { p.x += dx / d * Math.min(s, d); p.y += dy / d * Math.min(s, d) }
      if (Math.abs(dx) > 4) p.dir = dx > 0 ? -1 : 1
      return true
    }
    // aphid: short, quick hops
    if (!p.hop) { const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), l = Math.min(d, H * rand(0.13, 0.2)); if (d < 3) { p.st = 'on'; p.lift = 0; return true } p.hop = 0.001; p.fx = p.x; p.fy = p.y; p.hx = p.x + dx / d * l; p.hy = p.y + dy / d * l }
    p.hop = Math.min(1, p.hop + dt / 0.24); p.x = p.fx + (p.hx - p.fx) * p.hop; p.y = p.fy + (p.hy - p.fy) * p.hop; p.lift = Math.sin(Math.PI * p.hop) * H * 0.07
    if (p.hop >= 1) p.hop = 0
    return true
  }

  // ---- the player's hands ----
  const under = (x, y, r) => pests.filter((p) => p.st !== 'die' && p.st !== 'web' && Math.hypot(p.x - x, p.y - p.lift - y) < r)
  function swat(x, y) {
    const { H } = G.size(), hit = under(x, y, GRIP * H + 8)
    puffs.push({ x, y, t: 0, k: 'swat', hit: hit.length > 0 })
    G.play(hit.length ? 'pest.bonk' : 'pest.miss', hit.length ? 0.7 : 0.35, 40)
    for (const p of hit) { p.hurt = 0.14; if (--p.hp <= 0) die(p); else if (p.k === 'locust') { p.vx += rand(-1, 1) * H * 0.7; p.vy -= H * 0.4 } }
  }
  function spray(x, y) {
    if (cooldown > 0) return
    const { H } = G.size(); cooldown = PUFF_EVERY; puffs.push({ x, y, t: 0, k: 'spray', bits: Array.from({ length: 11 }, () => [rand(0, 6.28), rand(0.2, 1), rand(0.25, 0.5)]) })
    G.play('pest.spray', 0.7); for (const p of under(x, y, PUFF * H)) die(p)
  }

  // ---- step and draw ----
  function step(dt) {
    P.t += dt; P.webIn = Math.max(0, (P.webIn ?? 0) - dt)
    if (P.phase === 'alarm') {
      if (P.rang < ALARMS.length && P.t >= ALARMS[P.rang]) { if (!P.rang) say(TEXT_1); P.rang++; G.play('plague.alarm') }
      if (P.t >= SWARM_AT) swarm()
      return
    }
    const s = P.t - P.t0
    if (s > 2.6 && !banner.hidden) say('')
    while (P.due.length && P.due[0] <= s) { P.due.shift(); if (pests.length < MAX_PESTS) spawn() }
    pests = pests.filter((p) => move(p, dt))
    if (!trees().length) { P.due = []; for (const p of pests) if (!['die', 'flee', 'web'].includes(p.st)) { p.st = 'flee'; p.vx = (p.x < G.size().W / 2 ? -1 : 1) * G.size().H; p.vy = -G.size().H * 0.3 } }
    if (!P.due.length && !pests.length) end(trees().length > 0)
  }
  /** pre-sized frames, so the browser never shrinks a big picture into a tiny bug */
  function sprite(k, px) {
    const key = k + px; if (sprites[key]) return sprites[key]
    const im = sheets[k]; if (!im.complete || !im.naturalWidth) return null
    const [w, h] = bugs[k], hh = Math.round(px * h / w)
    return (sprites[key] = [0, 1].map((f) => {
      let c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, f * w, 0, w, h, 0, 0, w, h)
      while (c.width > px * 2) { const n = document.createElement('canvas'); n.width = Math.round(c.width / 2); n.height = Math.round(c.height / 2); const x = n.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, n.width, n.height); c = n }
      const o = document.createElement('canvas'); o.width = px; o.height = hh; const x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, px, hh); return o
    }))
  }
  let blank = true
  function draw(dt) {
    cooldown = Math.max(0, cooldown - dt)
    const { W, H } = G.size(), r = devicePixelRatio || 1
    if (canvas.width !== Math.round(W * r) || canvas.height !== Math.round(H * r)) { canvas.width = Math.round(W * r); canvas.height = Math.round(H * r); sprites = {} }
    if (!pests.length && !puffs.length) { if (!blank) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); blank = true } return }
    blank = false; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height)
    for (const p of pests) {
      const px = Math.round(PESTS[p.k].size * H * r), sp = sprite(p.k, px); if (!sp) continue
      const f = p.k === 'locust' ? Math.floor(p.age * 26) % 2 : Math.floor(p.age * (p.st === 'on' ? 16 : 12)) % 2, im = sp[f]
      let jx = 0, jy = 0, rot = 0, a = 1, sc = 1
      if (p.st === 'on' && p.k === 'aphid') { jx = Math.sin(p.age * 61) * 2; jy = Math.cos(p.age * 47) * 1.6 }
      if (p.k === 'termite') { if (p.snap) jx = -p.dir * 5; if (p.st === 'bounce') rot = p.age * 12 }
      if (p.st === 'die') { rot = p.age * 9 * p.dir; a = 1 - Math.max(0, p.age - 0.3) * 4 }
      if (p.st === 'web') { sc = 1 - p.age * 0.7; a = 1 - Math.max(0, p.age - 0.45) * 4; jx = Math.sin(p.age * 70) * 3 }
      if (p.hurt) sc = 0.8
      ctx.globalAlpha = Math.max(0, a); ctx.setTransform(p.dir * sc, 0, 0, sc, (p.x + jx) * r, (p.y - p.lift + jy) * r); if (rot) ctx.rotate(rot)
      const oy = p.k === 'termite' && p.st !== 'on' ? im.height * 0.95 : im.height / 2
      ctx.drawImage(im, -im.width / 2, -oy)
    }
    ctx.globalAlpha = 1; ctx.lineCap = 'round'
    for (const q of puffs) {
      q.t += dt; ctx.setTransform(r, 0, 0, r, q.x * r, q.y * r)
      if (q.k === 'swat') { const k = q.t / 0.18, R = GRIP * H; ctx.globalAlpha = 1 - k * 0.6; ctx.strokeStyle = '#000'; ctx.lineWidth = 7; const rays = () => { ctx.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + 0.4; ctx.moveTo(Math.cos(a) * R * (0.7 + k * 0.3), Math.sin(a) * R * (0.7 + k * 0.3)); ctx.lineTo(Math.cos(a) * R * (1 + k * 0.4), Math.sin(a) * R * (1 + k * 0.4)) } ctx.stroke() }; if (q.hit) { rays(); ctx.strokeStyle = '#ffd56b'; ctx.lineWidth = 3; rays() } }
      else for (const [a, d, s] of q.bits) { const k = Math.min(1, q.t / 0.16), R = PUFF * H; ctx.globalAlpha = Math.max(0, 1 - Math.max(0, q.t - 0.18) * 5); ctx.beginPath(); ctx.arc(Math.cos(a) * R * d * k, Math.sin(a) * R * d * k, R * s * (0.4 + k * 0.6), 0, 6.283); ctx.fillStyle = '#d9f5ff'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.stroke() }
    }
    ctx.globalAlpha = 1; puffs = puffs.filter((q) => q.t < (q.k === 'swat' ? 0.18 : 0.38))
  }
  return {
    active: () => !!P, phase: () => P?.phase ?? null, count: () => pests.length, list: () => pests,
    schedule, start, step, draw, swat, spray,
    clear() { P = null; pests = []; puffs = []; S.plague = null; say('') },
  }
}
