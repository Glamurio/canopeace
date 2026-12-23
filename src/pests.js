// Plagues. The calm stops, an alarm rings, and a swarm comes in fast from every side.
// Everything is drawn on one canvas, so a hundred pests cost very little.
import bugs from '../public/art/bugs/bugs.json'

// biomes = where it shows up (none = everywhere), hits = how often it has to be hit, face = which way the drawing looks (1 right)
export const PESTS = {
  locust: { title: 'Plague of Locusts', slot: 'plague.locusts', size: 0.074, hits: 3, face: -1, count: (s) => 36 + 2.6 * s,
    name: 'Locusts', sci: 'Locusta migratoria', text: 'Fly in by the dozen, pick a tree and flutter around its crown. Every one of them nibbles all the time.',
    blurb: 'A locust is a grasshopper that changes in a crowd. When many meet, they turn bolder and darker and set off together. A swarm can hold billions.' },
  termite: { title: 'Plague of Termites', slot: 'plague.termites', size: 0.056, hits: 3, face: -1, ground: true, biomes: ['desert', 'savannah', 'tropical'], count: (s) => 30 + 2.2 * s,
    name: 'Termites', sci: 'Isoptera', text: 'Crawl in over the ground, hang on to a trunk and bite again and again.',
    blurb: 'Termites live in warm places and digest wood with the help of tiny organisms in their gut. In the savannah they build towers taller than a person.' },
  aphid: { title: 'Plague of Aphids', slot: 'plague.aphids', size: 0.044, hits: 3, face: -1, biomes: ['forest', 'orchard'], count: (s) => 13 + 1.0 * s,
    name: 'Aphids', sci: 'Aphidoidea', text: 'Hop onto a tree and multiply very fast. One is harmless, fifty are not. Get them early.',
    blurb: 'Aphids are often born already pregnant, so a few can become thousands within weeks. Ladybirds eat them by the hundred.' },
  slug: { title: 'Plague of Slugs', slot: 'plague.slugs', size: 0.078, hits: 6, face: -1, ground: true, biomes: ['forest', 'orchard'], count: (s) => 13 + 0.6 * s,
    name: 'Slugs', sci: 'Arion vulgaris', text: 'Slow, but they take twice as many hits. They eat everything they touch, even weeds.',
    blurb: 'A slug is a snail without a house. It can have more than ten thousand tiny teeth, and it can stretch to many times its length.' },
  rat: { title: 'Plague of Rats', slot: 'plague.rats', size: 0.066, hits: 3, face: 1, ground: true, waves: 4, biomes: ['forest', 'orchard', 'tropical', 'zen', 'alpine', 'swamp'], count: (s) => 34 + 1.8 * s,
    name: 'Rats', sci: 'Rattus rattus', text: 'Come in huge waves and bite as many trees as they can. Seedlings are gone in one bite.',
    blurb: 'Rats gnaw the bark off young trees in winter, when there is little else to eat. Their front teeth never stop growing.' },
  desertrat: { title: 'Plague of Rats', slot: 'plague.rats', size: 0.062, hits: 3, face: 1, ground: true, waves: 4, biomes: ['desert', 'savannah'], count: (s) => 34 + 1.8 * s,
    name: 'Desert Rats', sci: 'Gerbillinae', text: 'Come in huge waves and bite as many trees as they can. Seedlings are gone in one bite.',
    blurb: 'Many desert rodents never drink. They get all their water from seeds and plants, and sleep through the hot day underground.' },
  moth: { title: 'Plague of Moths', slot: 'plague.moths', size: 0.078, hits: 3, face: -1, night: true, count: (s) => 18 + 1.0 * s,
    name: 'Codling Moths', sci: 'Cydia pomonella', text: 'Only come at night. They do not bite, but they lay eggs. Swat the eggs quickly, or hungry grubs hatch from them.',
    blurb: 'The worm in the apple is not a worm. It is the grub of the codling moth, which tunnels through the fruit to eat the seeds.' },
  // not plagues of their own, they come out of the moths
  egg: { size: 0.036, hits: 1, face: 1, part: true }, grub: { size: 0.042, hits: 2, face: 1, part: true },
}
export const PLAGUES = Object.keys(PESTS).filter((k) => !PESTS[k].part)
const TEXT_1 = 'Ye who stands in defiance of God...'
// alarm three times, then the choir with the text; the plague breaks out on its last note
const ALARMS = [0.8, 1.65, 2.5], CHOIR_AT = 3.35, CHOIR = 3.86, SWARM_AT = CHOIR_AT + CHOIR, SPAWN_SECONDS = 30, MAX_PESTS = 190
const BITE = { locust: [0.3, 0.95], termite: [0.95, 4.6], aphid: [0.8, 0.45], slug: [0.4, 2.5], rat: [0.34, 1.15], desertrat: [0.34, 1.15], grub: [0.4, 2.3] }   // every x seconds, health
const HATCH = 3, GRUBS = 3
const GRIP = 0.052, PUFF = 0.082, PUFF_EVERY = 0.3
const rand = (a, b) => a + Math.random() * (b - a)
const pick = (l) => l[Math.floor(Math.random() * l.length)]

export function createPlagues(G) {
  const S = G.state, canvas = G.canvas, ctx = canvas.getContext('2d'), banner = G.banner
  let P = null, pests = [], puffs = [], sprites = {}, cooldown = 0
  const sheets = Object.fromEntries(Object.keys(PESTS).map((k) => { const i = new Image(); i.src = `art/bugs/${k}.png`; return [k, i] }))
  const trees = () => G.garden().filter((g) => g.kind === 'tree' && g.t.expr !== 'dead' && !g.morph)
  const strength = () => trees().reduce((a, g) => a + 0.4 + 0.12 * g.stage, 0)   // a grown tree counts 1
  const plan = (lost = 0) => { S.plagueIn = Math.max(75, 195 - 8 * strength()) + 20 * lost }
  const power = () => Math.min(1.5, 0.85 + 0.09 * (S.plagues ?? 0))

  // ---- timetable ----
  /** pests only come for a garden that can take it: the first time later, and never while it is still recovering */
  function ready() {
    if (!S.plagues && !S.friends.length && S.biome !== 'tropical') return false      // no friend, no first plague. The Tropics are wilder
    const l = trees(), big = l.filter((g) => g.stage >= 4).length
    return S.plagues ? l.length >= 4 && big >= 2 : l.length >= 5 && big >= 3 && S.earned >= 250
  }
  function schedule(dt) { if (ready() && (S.plagueIn -= dt) <= 0) start() }
  function choice() {
    const l = PLAGUES.filter((k) => (!PESTS[k].biomes || PESTS[k].biomes.includes(S.biome)) && (!PESTS[k].night || G.night()))
    const fresh = l.filter((k) => k !== S.lastPlague), pool = fresh.length ? fresh : l
    return pool.includes('moth') && Math.random() < 0.6 ? 'moth' : pick(pool)
  }
  function start(type) {
    if (P) return
    type = PESTS[type] ? type : choice()
    P = { type, def: PESTS[type], t: 0, phase: 'alarm', rang: 0, due: [], lost: 0, focusIn: 0 }
    S.lastPlague = type; S.plague = type
    G.stopMusic(0.8); G.primeMusic(P.def.slot); G.onStart(type)
  }
  function swarm() {
    P.phase = 'swarm'; P.t0 = P.t
    const n = Math.min(MAX_PESTS, Math.round(P.def.count(strength()) * power())), w = P.def.waves
    for (let i = 0; i < n; i++) P.due.push(w ? (i % w) * 7 + rand(0, 1.8) : i < n * 0.55 ? rand(0, 2.5) : rand(3, SPAWN_SECONDS - 1))
    P.due.sort((a, b) => a - b)
    G.playMusic(P.def.slot, { fade: 0.15, restart: true }); say(P.def.title, 'title')
  }
  function end(saved) {
    const type = P.type, lost = P.lost
    S.plagues = (S.plagues ?? 0) + 1; S.plague = null; P = null; pests = []; plan(lost)
    say(''); G.onEnd(saved, type, lost)
  }
  function say(text, cls = '') { banner.hidden = !text; banner.className = cls; banner.textContent = text; if (text) { void banner.offsetWidth; banner.classList.add('show') } }

  // ---- pests ----
  function spawn(at) {
    const { W, H, Z } = G.size(), k = at?.k ?? P.type, side = Math.random(), top = G.top(), D = PESTS[k]
    const p = { k, D, hp: D.hits, x: 0, y: 0, vx: 0, vy: 0, dir: 1, st: 'come', tree: null, age: Math.random() * 9, tick: rand(0, 0.4), hurt: 0, lift: 0, ox: 0, oy: 0, swap: 0, bites: 0 }
    if (at) Object.assign(p, at)
    else if (k === 'locust' || k === 'moth') { p.x = side < 0.4 ? -60 : side < 0.8 ? W + 60 : rand(0, W); p.y = side < 0.8 ? rand(top, H * 0.75) : top - 70 }
    else { p.x = side < 0.42 ? rand(-90, -40) : side < 0.84 ? W + rand(40, 90) : rand(W * 0.1, W * 0.9); p.y = side < 0.84 ? rand(H * 0.62, H * 0.95) : H + 50 }
    pests.push(p); return p
  }
  const rodent = (p) => p.k === 'rat' || p.k === 'desertrat'
  const food = (p) => (rodent(p) || p.k === 'slug' ? G.garden().filter((g) => !g.morph && g.t.expr !== 'dead') : trees())
  const onTree = (g) => pests.filter((q) => q.tree === g && q.st !== 'die').length
  /** the tree most of a swarm goes for; it moves on when that one is gone */
  function focus() { if (!lives(P.focus) || P.focusIn <= 0) { P.focusIn = 9; const l = trees().filter((g) => g !== P.focus); P.focus = pick(l.length ? l : trees()) ?? null } return P.focus }
  function choose(p, near) {
    const { W } = G.size(), l = food(p).filter((g) => g !== p.tree), all = l.length ? l : food(p)
    if (!all.length) return null
    if (rodent(p)) p.tree = all.map((g) => ({ g, s: onTree(g) * 0.35 + Math.abs(g.x * W - p.x) / W + Math.random() * 0.4 + g.hp * 0.012 - (g.kind === 'seed' ? 1 : 0) })).sort((a, b) => a.s - b.s)[0].g      // as many different trees as they can
    else if (['locust', 'termite'].includes(p.k) && Math.random() < 0.55 && focus()) p.tree = focus()
    else p.tree = all.map((g) => ({ g, s: Math.abs(g.x * W - p.x) / W * (near ? 1 : 0.5) + Math.random() * 0.5 })).sort((a, b) => a.s - b.s)[0].g   // mostly the closest ones, with some luck
    const b = p.tree.box, w = b.x1 - b.x0
    if (p.k === 'termite') { p.ox = (Math.random() < 0.5 ? -1 : 1) * w * rand(0.05, 0.13); p.oy = -(b.y1 - b.y0) * rand(0.02, 0.3) }
    else if (['aphid', 'moth', 'grub'].includes(p.k)) { const q = G.spot(p.tree); p.ox = q[0] - p.tree.x * W; p.oy = q[1] - b.y1 }
    else if (p.D.ground) { p.ox = (p.x < p.tree.x * W ? -1 : 1) * Math.min(w * 0.3, rand(14, 44)); p.oy = rand(-4, 14) }
    p.st = 'come'; p.hop = 0; p.bites = 0
    return p.tree
  }
  const lives = (g) => g && g.t.expr !== 'dead' && G.garden().includes(g)
  function bounce(p) { const { H, Z } = G.size(); p.st = 'bounce'; p.vx = rand(-0.5, 0.5) * H; p.vy = -rand(0.5, 0.8) * H; p.floor = Math.min(H * 0.95, (p.tree?.box.y1 ?? p.y) + rand(0, 30)); G.play('pest.boing', 0.5, 150) }
  function bite(p, amount) {
    const g = p.tree; g.hp = Math.max(0, g.hp - amount); g.bitten = 0.12; G.play('pest.bite', 0.5, 110)
    if (g.hp <= 0) { P.lost++; G.kill(g) }
  }
  /** a tree with a spider: whatever comes close sticks to the web */
  function web(p) {
    if (p.st === 'web' || p.st === 'die') return false
    for (const g of G.guarded()) {
      const b = g.box, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, r = Math.max(b.x1 - b.x0, b.y1 - b.y0) * 0.6
      if (Math.hypot(p.x - cx, p.y - cy) > r) continue
      if ((g.webIn ?? 0) > P.t) { if (p.tree === g) choose(p); return p.tree === g }
      g.webIn = P.t + 0.45; p.st = 'web'; p.age = 0; G.play('friend.web', 0.6, 200); return true
    }
    return false
  }
  function die(p) { p.st = 'die'; p.age = 0; p.vx = rand(-0.2, 0.2) * G.size().H; p.vy = -0.35 * G.size().H; G.play('pest.squish', 0.7, 70) }

  function move(p, dt) {
    const { W, H, Z } = G.size()
    p.age += dt; p.hurt = Math.max(0, p.hurt - dt)
    if (p.st === 'die') { p.vy += H * 2.2 * dt; p.x += p.vx * dt; p.y += p.vy * dt; return p.age < 0.55 }
    if (p.st === 'web') return p.age < 0.7
    if (p.st === 'flee') { p.x += p.vx * dt; p.y += p.vy * dt; return p.x > -90 && p.x < W + 90 && p.y > -90 && p.y < H + 90 }
    if (p.st === 'bounce') { p.vy += H * 2.4 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.vy > 0 && p.y >= p.floor) { p.y = p.floor; p.tree = null; p.st = 'come' } return true }
    if (p.k === 'egg') {
      if (!lives(p.tree)) return false
      p.x = p.tree.x * W + p.ox; p.y = p.tree.y * H + p.oy
      if ((p.hatch -= dt) > 0) return true
      for (let i = 0; i < GRUBS; i++) if (pests.length < MAX_PESTS) { const c = spawn({ k: 'grub', x: p.x + rand(-12, 12), y: p.y }); choose(c); c.tree = p.tree; const q = G.spot(p.tree); c.ox = p.ox * 0.6 + (q[0] - p.tree.x * W) * 0.4; c.oy = p.oy * 0.6 + (q[1] - p.tree.box.y1) * 0.4 }
      G.play('pest.hatch', 0.7, 80); return false
    }
    if (web(p)) return true
    if (!lives(p.tree)) {
      if (p.tree && p.st === 'on') { bounce(p); return true }
      if (!choose(p, true)) { p.st = 'flee'; p.vx = (p.x < W / 2 ? -1 : 1) * H; p.vy = -0.3 * H; return true }
    }
    const g = p.tree, b = g.box
    if (p.k === 'moth') return moth(p, dt, W, H, g)
    if (p.k === 'locust') {
      const cx = (b.x0 + b.x1) / 2, cy = b.y0 + (b.y1 - b.y0) * 0.36, rx = Math.max(30, (b.x1 - b.x0) * 0.6), ry = Math.max(26, (b.y1 - b.y0) * 0.4)
      if ((p.swap -= dt) <= 0) { p.swap = rand(0.22, 0.6); p.ox = rand(-1, 1) * rx; p.oy = rand(-1, 1) * ry }
      if ((p.stay = (p.stay ?? rand(4, 8)) - dt) <= 0) { p.stay = rand(4, 8); choose(p) }
      const dx = cx + p.ox - p.x, dy = cy + p.oy - p.y, d = Math.hypot(dx, dy) || 1, top = Math.min(1.25 * Z, d * 7)
      p.vx += (dx / d * top - p.vx) * Math.min(1, 7 * dt); p.vy += (dy / d * top - p.vy) * Math.min(1, 7 * dt)
      p.x += p.vx * dt; p.y += p.vy * dt; if (Math.abs(p.vx) > 40) p.dir = p.vx > 0 ? -1 : 1
      if (Math.abs(p.x - cx) < rx * 1.2 && Math.abs(p.y - cy) < ry * 1.3 && (p.tick -= dt) <= 0) { p.tick = BITE.locust[0]; bite(p, BITE.locust[1]) }
      return true
    }
    const tx = g.x * W + p.ox, ty = g.y * H + p.oy
    if (p.st === 'on') {
      p.x = tx; p.y = ty
      if (p.k === 'termite') { p.dir = p.ox > 0 ? 1 : -1; if ((p.tick -= dt) <= 0) { p.tick = BITE.termite[0]; p.snap = 0.16; bite(p, BITE.termite[1]) } p.snap = Math.max(0, (p.snap ?? 0) - dt) }
      else if (rodent(p)) {
        if (g.kind === 'seed' || g.stage === 0) { P.lost += g.kind === 'seed' ? 0 : 1; G.gobble(g); p.tree = null; p.st = 'come'; return true }
        if ((p.tick -= dt) <= 0) { p.tick = BITE.rat[0]; p.snap = 0.12; bite(p, BITE.rat[1]); if (++p.bites >= 5) choose(p) }
        p.snap = Math.max(0, (p.snap ?? 0) - dt); p.dir = p.ox > 0 ? -1 : 1
      } else if (p.k === 'slug') slime(p, dt)
      else if (p.k === 'grub') { if ((p.tick -= dt) <= 0) { p.tick = BITE.grub[0]; bite(p, BITE.grub[1]) } }
      else {
        if ((p.tick -= dt) <= 0) { p.tick = BITE.aphid[0]; bite(p, BITE.aphid[1]) }
        if (P.phase === 'swarm' && P.t - P.t0 < SPAWN_SECONDS && (p.breed = (p.breed ?? rand(1.6, 2.6)) - dt) <= 0) {
          p.breed = rand(1.8, 2.8)
          const here = pests.filter((q) => q.tree === g && q.st === 'on').length
          if (pests.length < Math.min(MAX_PESTS, (20 + 2.3 * strength()) * power())) { const c = spawn({ x: p.x, y: p.y }); c.tree = here < 14 ? g : null; if (c.tree) { const q = G.spot(g); c.ox = q[0] - g.x * W; c.oy = q[1] - b.y1 } G.play('pest.breed', 0.4, 120) }
        }
      }
      return true
    }
    if (p.k === 'slug') {
      slime(p, dt)
      const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), s = Z * 0.15 * dt * (0.4 + 1.2 * Math.abs(Math.sin(p.age * 5)))
      if (d <= s + 2) { p.st = 'on'; return true }
      p.x += dx / d * s; p.y += dy / d * s; if (Math.abs(dx) > 4) p.dir = dx > 0 ? -1 : 1
      return true
    }
    if (rodent(p)) {
      const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), s = Z * 0.72 * dt * (0.7 + 0.6 * Math.abs(Math.sin(p.age * 6)))
      if (d <= s + 2) { p.st = 'on'; p.tick = 0.1; return true }
      p.x += dx / d * s; p.y += dy / d * s + Math.sin(p.age * 13) * H * 0.05 * dt; if (Math.abs(dx) > 4) p.dir = dx > 0 ? 1 : -1
      return true
    }
    if (p.k === 'grub') {                                  // fell off, crawls to the next tree
      const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), s = Z * 0.2 * dt; if (d <= s + 2) { p.st = 'on'; return true }
      p.x += dx / d * s; p.y += dy / d * s; if (Math.abs(dx) > 4) p.dir = dx > 0 ? 1 : -1; return true
    }
    if (p.k === 'termite') {
      const dx = tx - p.x, gy = Math.abs(dx) < 26 ? ty : g.y * H, dy = gy - p.y, d = Math.hypot(dx, dy), s = Z * 0.46 * dt * (0.55 + 0.9 * Math.abs(Math.sin(p.age * 11)))
      if (d <= s + 2 && gy === ty) { p.st = 'on'; return true }
      if (d > 0.5) { p.x += dx / d * Math.min(s, d); p.y += dy / d * Math.min(s, d) }
      if (Math.abs(dx) > 4) p.dir = dx > 0 ? -1 : 1
      return true
    }
    // aphid: short, quick hops
    if (!p.hop) { const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), l = Math.min(d, Z * rand(0.13, 0.2)); if (d < 3) { p.st = 'on'; p.lift = 0; return true } p.hop = 0.001; p.fx = p.x; p.fy = p.y; p.hx = p.x + dx / d * l; p.hy = p.y + dy / d * l }
    p.hop = Math.min(1, p.hop + dt / 0.24); p.x = p.fx + (p.hx - p.fx) * p.hop; p.y = p.fy + (p.hy - p.fy) * p.hop; p.lift = Math.sin(Math.PI * p.hop) * H * 0.07
    if (p.hop >= 1) p.hop = 0
    return true
  }

  /** slugs eat whatever they touch, weeds too */
  function slime(p, dt) {
    if ((p.tick -= dt) > 0) return
    p.tick = BITE.slug[0]; const { W, H, Z } = G.size(); let any = false
    for (const g of G.garden()) if (lives(g) && !g.morph && Math.abs(g.x * W - p.x) < Z * 0.06 && Math.abs(g.y * H - p.y) < Z * 0.045) {
      const t = p.tree; p.tree = g; any = true
      if (g.kind === 'seed') { G.gobble(g); p.tree = t === g ? null : t } else { bite(p, BITE.slug[1]); p.tree = t }
    }
    for (const w of [...G.weeds()]) if (Math.abs(w.x * W - p.x) < Z * 0.05 && Math.abs(w.y * H - p.y) < Z * 0.04) { G.eatWeed(w); any = true }
    if (any) G.play('pest.slime', 0.5, 160)
  }
  /** moths land, leave a clutch of eggs and fly on */
  function moth(p, dt, W, H, g) {
    const tx = g.x * W + p.ox, ty = g.y * H + p.oy
    if (p.st === 'on') {
      p.x = tx; p.y = ty
      if ((p.sit -= dt) > 0) return true
      spawn({ k: 'egg', x: p.x, y: p.y, tree: g, ox: p.ox, oy: p.oy + H * 0.012, st: 'on', hatch: HATCH + rand(-0.4, 0.8) }); G.play('pest.lay', 0.5, 90)
      choose(p); return true
    }
    if ((p.swap -= dt) <= 0) { p.swap = rand(0.2, 0.5); p.wx = rand(-1, 1); p.wy = rand(-1, 1) }
    const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1, v = Math.min(0.62 * Z, d * 5 + Z * 0.08), wob = Math.min(1, d / (Z * 0.2)) * Z * 0.42
    p.vx += (dx / d * v + p.wx * wob - p.vx) * Math.min(1, 7 * dt); p.vy += (dy / d * v + p.wy * wob - p.vy) * Math.min(1, 7 * dt)
    p.x += p.vx * dt; p.y += p.vy * dt; if (Math.abs(p.vx) > 40) p.dir = p.vx > 0 ? -1 : 1
    if (d < Z * 0.02) { p.st = 'on'; p.sit = rand(0.9, 1.5); p.vx = p.vy = 0 }
    return true
  }

  // ---- the player's hands ----
  const under = (x, y, r) => pests.filter((p) => p.st !== 'die' && p.st !== 'web' && Math.hypot(p.x - x, p.y - p.lift - (p.D.ground && !(p.k === 'termite' && p.st === 'on') ? p.D.size * G.size().Z * 0.38 : 0) - y) < r)
  function swat(x, y) {
    const { H, Z } = G.size(), hit = under(x, y, GRIP * Z + 8)
    puffs.push({ x, y, t: 0, k: 'swat', hit: hit.length > 0 })
    G.play(hit.length ? 'pest.bonk' : 'pest.miss', hit.length ? 0.7 : 0.35, 40)
    for (const p of hit) { p.hurt = 0.14; if ((p.hp -= G.grip()) <= 0) die(p); else if (p.k === 'locust' || p.k === 'moth') { if (p.st === 'on') p.sit = 0.6; p.vx += rand(-1, 1) * H * 0.7; p.vy -= H * 0.4 } }
  }
  function strike(p, n) { p.hurt = 0.14; if ((p.hp -= n) <= 0 && p.st !== 'die') die(p) }
  function spray(x, y) {
    if (cooldown > 0) return
    const { H, Z } = G.size(); cooldown = PUFF_EVERY; puffs.push({ x, y, t: 0, k: 'spray', bits: Array.from({ length: 11 }, () => [rand(0, 6.28), rand(0.2, 1), rand(0.25, 0.5)]) })
    G.play('pest.spray', 0.7); for (const p of under(x, y, PUFF * Z)) strike(p, 3)
  }

  // ---- step and draw ----
  function step(dt) {
    P.t += dt; P.focusIn -= dt
    if (P.phase === 'alarm') {
      if (P.rang < ALARMS.length && P.t >= ALARMS[P.rang]) { P.rang++; G.play('plague.alarm') }
      if (!P.sung && P.t >= CHOIR_AT) { P.sung = true; say(TEXT_1); G.play('plague.choir') }
      if (P.t >= SWARM_AT) swarm()
      return
    }
    const s = P.t - P.t0
    if (s > 2.6 && !banner.hidden) say('')
    while (P.due.length && P.due[0] <= s) { P.due.shift(); if (pests.length < MAX_PESTS) spawn() }
    const n0 = pests.length, alive = pests.filter((p) => move(p, dt)); pests = alive.concat(pests.slice(n0))   // the newborn were added while everyone moved
    if (!trees().length) { P.due = []; for (const p of pests) if (!['die', 'flee', 'web'].includes(p.st)) { p.st = 'flee'; p.vx = (p.x < G.size().W / 2 ? -1 : 1) * G.size().H; p.vy = -G.size().H * 0.3 } }
    // nothing left in the garden: it is over, even if more were on their way
    if (!pests.length && (s > 2.8 || !P.due.length)) end(trees().length > 0)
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
    const { W, H, Z } = G.size(), r = devicePixelRatio || 1
    if (canvas.width !== Math.round(W * r) || canvas.height !== Math.round(H * r)) { canvas.width = Math.round(W * r); canvas.height = Math.round(H * r); sprites = {} }
    if (!pests.length && !puffs.length) { if (!blank) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); blank = true } return }
    blank = false; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height)
    for (const p of pests) {
      const px = Math.round(p.D.size * Z * r), sp = sprite(p.k, px); if (!sp) continue
      const f = p.k === 'locust' ? Math.floor(p.age * 26) % 2 : p.k === 'moth' ? (p.st === 'on' ? 0 : Math.floor(p.age * 20) % 2) : p.k === 'egg' ? (p.hatch < 1.4 ? Math.floor(p.age * 14) % 2 : 0) : Math.floor(p.age * (p.k === 'slug' ? 4 : p.st === 'on' ? 16 : 12)) % 2, im = sp[f]
      let jx = 0, jy = 0, rot = 0, a = 1, sc = 1
      if (p.st === 'on' && p.k === 'aphid') { jx = Math.sin(p.age * 61) * 2; jy = Math.cos(p.age * 47) * 1.6 }
      if (p.k === 'egg' && p.hatch < 1.4) jx = Math.sin(p.age * 60) * 2.5
      if (rodent(p) && p.snap) jx = p.dir * 6
      if (p.k === 'termite') { if (p.snap) jx = -p.dir * 5; }
      if (p.st === 'bounce' && p.k !== 'locust') rot = p.age * 12
      if (p.st === 'die') { rot = p.age * 9 * p.dir; a = 1 - Math.max(0, p.age - 0.3) * 4 }
      if (p.st === 'web') { sc = 1 - p.age * 0.7; a = 1 - Math.max(0, p.age - 0.45) * 4; jx = Math.sin(p.age * 70) * 3 }
      if (p.hurt) sc = 0.8
      ctx.globalAlpha = Math.max(0, a); ctx.setTransform(p.dir * sc, 0, 0, sc, (p.x + jx) * r, (p.y - p.lift + jy) * r); if (rot) ctx.rotate(rot)
      const oy = p.D.ground && !(p.k === 'termite' && p.st === 'on') ? im.height * 0.95 : im.height / 2
      ctx.drawImage(im, -im.width / 2, -oy)
    }
    ctx.globalAlpha = 1; ctx.lineCap = 'round'
    for (const q of puffs) {
      q.t += dt; ctx.setTransform(r, 0, 0, r, q.x * r, q.y * r)
      if (q.k === 'swat') { const k = q.t / 0.18, R = GRIP * Z; ctx.globalAlpha = 1 - k * 0.6; ctx.strokeStyle = '#000'; ctx.lineWidth = 7; const rays = () => { ctx.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + 0.4; ctx.moveTo(Math.cos(a) * R * (0.7 + k * 0.3), Math.sin(a) * R * (0.7 + k * 0.3)); ctx.lineTo(Math.cos(a) * R * (1 + k * 0.4), Math.sin(a) * R * (1 + k * 0.4)) } ctx.stroke() }; if (q.hit) { rays(); ctx.strokeStyle = '#ffd56b'; ctx.lineWidth = 3; rays() } }
      else for (const [a, d, s] of q.bits) { const k = Math.min(1, q.t / 0.16), R = PUFF * Z; ctx.globalAlpha = Math.max(0, 1 - Math.max(0, q.t - 0.18) * 5); ctx.beginPath(); ctx.arc(Math.cos(a) * R * d * k, Math.sin(a) * R * d * k, R * s * (0.4 + k * 0.6), 0, 6.283); ctx.fillStyle = '#d9f5ff'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.stroke() }
    }
    ctx.globalAlpha = 1; puffs = puffs.filter((q) => q.t < (q.k === 'swat' ? 0.18 : 0.38))
  }
  return {
    active: () => !!P, phase: () => P?.phase ?? null, count: () => pests.length, list: () => pests,
    schedule, ready, start, step, draw, swat, spray, strike,
    clear() { P = null; pests = []; puffs = []; S.plague = null; say('') },
  }
}
