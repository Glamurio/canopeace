// Friends: animals that help the garden. Every fully grown tree has room for one friend, and the same animal can come twice.
//   sit  = lives on a tree (crown, trunk or the side of the trunk). If the tree goes, it hops to the next free one,
//          or waits on the ground until there is one
//   roam = lives on the ground, fly = flies around
// Whenever a tree has grown up, the player picks one of three. Playing unlocks more animals for the next run.
const A = (n) => `art/friends/${n}.png`
export const FRIENDS = [
  { id: 'ant', name: 'Red Wood Ant', sci: 'Formica rufa', form: 'roam', w: 0.085, img: A('anton'),
    text: 'Skitters over the ground and picks up sap for you.', native: 'Europe and northern Asia',
    blurb: 'Red wood ants carry hardened tree resin into their nests. It smells strong and keeps germs away from the colony.' },
  { id: 'worm', name: 'Earthworm', sci: 'Lumbricus terrestris', form: 'roam', w: 0.075, img: A('wormy'),
    text: 'Slithers from plant to plant. Whatever it visits grows twice as fast for a while.', native: 'Europe',
    blurb: 'Earthworms pull leaves underground and turn them into rich soil. Their tunnels let air and water reach the roots.' },
  { id: 'butterfly', name: 'Butterfly', sci: 'Polyommatus icarus', form: 'fly', w: 0.082, img: A('butters'), img2: A('butters-2'),
    text: 'Flutters from tree to tree. A grown tree it visits drops sap twice as often for a while.', native: 'Europe and Asia',
    blurb: 'Butterflies carry pollen on their legs while they sip nectar. They taste with their feet, so landing on a flower is already the first bite.' },
  { id: 'stag', name: 'Stag Beetle', sci: 'Lucanus cervus', form: 'sit', spot: 'trunk', w: 0.078, img: A('staggle'), max: 3,
    text: 'Dead trees leave twice the wood. Every further beetle adds the same amount again.', native: 'Europe',
    blurb: 'Stag beetle larvae live in dead wood for several years and slowly turn it into soil. Only the males have the big jaws.' },
  { id: 'louse', name: 'Woodlouse', sci: 'Porcellio scaber', form: 'sit', spot: 'trunk', w: 0.075, img: A('lousel'), max: 2, level: 5, needs: 'leafmulch',
    text: 'Leaf mulch needs one leaf less.', native: 'Europe',
    blurb: 'Woodlice munch dead leaves and rotting wood into crumbs that feed the soil. They are not insects but cousins of crabs.' },
  { id: 'cicada', name: 'Cicada', sci: 'Cicadoidea', form: 'sit', spot: 'trunk', w: 0.082, img: A('cady'), level: 2,
    text: 'Sings now and then, and every tree drops sap at once.', native: 'warm places all over the world',
    blurb: 'Young cicadas live underground for years and sip sap from tree roots. Grown males sing by clicking tiny drums on their bellies.' },
  { id: 'goose', name: 'Goose', sci: 'Anser anser domesticus', form: 'roam', w: 0.105, img: A('goose'), img2: A('goose-2'), level: 1,
    text: 'Waddles around and eats weeds.', native: 'Europe and Asia',
    blurb: 'Farmers have used geese to weed orchards and cotton fields for a long time. Geese love fresh grass and leave most crops alone.' },
  { id: 'jay', name: 'Eurasian Jay', sci: 'Garrulus glandarius', form: 'roam', w: 0.088, img: A('jay'), img2: A('jay-2'), level: 3, max: 2,
    text: 'Buries a Mystery Seed now and then.', native: 'Europe and Asia',
    blurb: 'A jay hides thousands of acorns every autumn. The ones it forgets grow into new oaks, so jays plant whole forests by accident.' },
  { id: 'hive', name: 'Beehive', sci: 'Apis mellifera', form: 'sit', spot: 'crown', w: 0.095, img: A('hive'), level: 6,
    text: 'Sends out three bees. A tree they pollinate blooms, and its next sap drop is doubled.', native: 'Europe, Africa and Western Asia',
    blurb: 'One honey bee visits thousands of flowers a day. It takes the life work of about twelve bees to make a single teaspoon of honey.' },
  { id: 'spider', name: 'Garden Spider', sci: 'Araneus diadematus', form: 'sit', spot: 'crown', web: true, w: 0.08, img: A('arachne'), level: 4, guard: true,
    text: 'Guards the crown it sits in. Pests that come close get stuck in its web.', native: 'Europe',
    blurb: 'A garden spider spins a new web almost every night and eats the old one. Insects avoid leaves with spider silk on them, even when the spider is gone.' },
  { id: 'woodpecker', name: 'Woodpecker', sci: 'Picidae', form: 'sit', spot: 'side', w: 0.088, img: A('woodpecker-icon'), body: A('woodpecker'), body2: A('woodpecker-2'), wings: [A('woodpecker-fly'), A('woodpecker-fly2')], level: 8, guard: true,
    hunts: ['aphid', 'termite', 'grub', 'egg'], speed: 1.15, every: 0.42, text: 'During a plague it flies from tree to tree and picks off pests that sit on them, such as aphids, termites and grubs.', native: 'forests almost everywhere',
    blurb: 'A woodpecker hammers up to twenty times a second. Its long, sticky tongue reaches deep into the bark for beetle larvae.' },
  { id: 'starling', name: 'Common Starling', sci: 'Sturnus vulgaris', form: 'roam', w: 0.082, img: A('starling'), img2: A('starling-2'), wings: [A('starling-fly'), A('starling-fly2')], level: 9, guard: true,
    hunts: ['locust', 'moth'], speed: 1.5, every: 0.3, text: 'Takes off during a plague and snaps flying pests out of the air.', native: 'Europe and Western Asia',
    blurb: 'Starlings gather in huge flocks that move like smoke. In parts of Asia people build nesting walls for a cousin of theirs that eats locusts.' },
  { id: 'cat', name: 'Cat', sci: 'Felis catus', form: 'roam', w: 0.1, img: A('cat'), img2: A('cat-2'), level: 7, guard: true,
    hunts: ['rat', 'desertrat', 'slug', 'termite'], ground: true, speed: 1.35, every: 0.24, text: 'Naps most of the time. During a plague it pounces on rats and everything else on the ground.', native: 'the Near East',
    blurb: 'Cats moved in with the first farmers around ten thousand years ago, because grain attracted mice. Nobody asked them to.' },
]
const OLD = { anton: 'ant', wormy: 'worm', lousel: 'louse', staggle: 'stag', cady: 'cicada', butters: 'butterfly', arachne: 'spider' }
export const newId = (id) => OLD[id] ?? id
export const friendById = (id) => FRIENDS.find((d) => d.id === newId(id))
/** lexicon entries */
export const FRIEND_ENTRIES = FRIENDS.map((f) => ({ id: 'friend:' + f.id, role: 'friend', art: true, friend: f, name: f.name, sci: f.sci, native: f.native, blurb: f.blurb, img: f.img }))

const WEB = (() => {                                        // a round web behind the spider
  const P = (r, i) => { const a = i / 8 * Math.PI * 2 + 0.2; return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}` }
  let d = ''; for (let i = 0; i < 8; i++) d += `M0 0L${P(96, i)}`
  for (const r of [30, 56, 84]) for (let i = 0; i < 8; i++) d += `M${P(r, i)}Q${P(r * 0.78, i + 0.5)} ${P(r, i + 1)}`
  return `<svg class="web" viewBox="-100 -100 200 200"><path d="${d}" stroke="#000" stroke-width="7"/><path d="${d}" stroke="#fff" stroke-width="3"/></svg>`
})()
const SING_EVERY = 40, BOOST = 45, STAY = 5, MAX_PLANTS = 28
export const GROWN = 5
const rand = (a, b) => a + Math.random() * (b - a)

/** g = what the game hands over: state, world, size(), beat frame, helpers */
export function createFriends(G) {
  const list = () => G.state.friends
  const count = (id) => list().filter((f) => f.id === id).length
  const grown = (t) => t && t.kind === 'tree' && t.entry.role !== 'shrub' && t.stage >= GROWN && t.t.expr !== 'dead' && !t.morph
  const trees = () => G.garden().filter(grown)
  const free = () => trees().filter((t) => !t.carried && !list().some((f) => f.home === t))
  const slots = () => { const n = trees().length; return { used: list().length, total: n, free: Math.max(0, n - list().length) } }
  const unlocked = (d) => !d.level || G.unlocked('friend:' + d.id)

  /** three different animals to choose from */
  function offers(n = 3) {
    const pool = FRIENDS.filter((d) => unlocked(d) && (!d.needs || G.unlocked(d.needs)) && count(d.id) < (d.max ?? 99)), out = []
    while (out.length < n && pool.length) out.push(...pool.splice(Math.floor(Math.random() * pool.length), 1))
    return out
  }

  function add(id, home, at) {
    const def = friendById(id), sit = def.form === 'sit'
    const el = document.createElement('div'); el.className = 'friend ' + def.form
    el.innerHTML = `${def.web ? WEB : ''}<img src="${def.body ?? def.img}" alt="" ${def.form === 'roam' ? 'data-base' : ''}>`
    const img = el.querySelector('img'); img.dataset.bop = def.form === 'fly' ? 'x' : home ? home.t.phase : 0
    const f = { id: def.id, def, home: sit ? home : null, el, img, src: def.body ?? def.img, x: at?.x ?? home?.x ?? 0.5, y: at?.y ?? Math.min(G.plot.bottom, (home?.y ?? 0.8) + 0.03), dir: 1, wait: 0.6, goal: null, singIn: 12, lift: 0.1, t: rand(0, 9), cool: 0, bees: [] }
    G.world.append(el); list().push(f)
    if (def.id === 'hive') for (let i = 0; i < 3; i++) { const b = document.createElement('div'); b.className = 'friend bee'; b.innerHTML = `<img src="${A('bee')}" data-bop="x" alt="">`; G.world.append(b); f.bees.push({ el: b, img: b.firstChild, x: 0, y: 0, tree: null, wait: 0.6 + i * 1.3, t: i, dir: 1, fresh: true }) }
    f.img.onload = () => { f.ratio = f.img.naturalHeight / f.img.naturalWidth; place(f) }
    place(f); return f
  }
  /** the picked friend moves in, on the tree that has just grown up if it needs one */
  function join(id) {
    const homes = free(), f = add(id, friendById(id).form === 'sit' ? homes[homes.length - 1] : trees()[0])
    if (f.def.form === 'sit' && !f.home) drop(f)
    G.play('friend.arrive'); G.puff(centre(f)); G.discover('friend:' + f.id); G.changed(); return f
  }
  const centre = (f) => { const r = f.box; return [r.x + r.w / 2, r.y + r.h / 2] }

  /** where a sitting friend belongs on its tree, in screen pixels (its centre) */
  function seat(f, t = f.home) {
    const e = t.entry, k = t.rect.w / e.idle.frame, pad = e.idle.pad, p = e.perch, w = f.def.w * G.size().Z
    const at = (x, y) => [t.rect.x + (x + pad) * k, t.rect.y + (y + pad) * k]
    if (!p) return [t.x * G.size().W, (t.box.y0 + t.box.y1) / 2]
    if (f.def.spot === 'crown') return at(...p.crown)
    if (f.def.spot === 'side') { const [x, y] = at(p.bark[0], (Math.max(p.bark[2], p.bark[3] - 230) + p.bark[3]) / 2 - 20); return [x - w * 0.36, y] }
    return at(...p.trunk)
  }
  // ---- losing a home ----
  function drop(f) { const { W, H, Z } = G.size(), [cx, cy] = f.box ? centre(f) : [f.x * W, f.y * H]; f.home = null; f.lost = { cx, cy, vy: 0, floor: Math.min(H * 0.95, Math.max(cy, (f.y ?? 0.8) * H)), look: 0.5 } }
  function hopTo(f, t) { const c = f.lost ? [f.lost.cx, f.lost.cy] : centre(f); f.lost = null; f.home = t; f.x = t.x; f.y = t.y; f.hop = { t: 0, from: c }; f.img.dataset.bop = t.t.phase; G.play('friend.hop', 0.6, 60) }
  function settle(f, dt) {                                  // true while it is on its way
    if (f.hop) { f.hop.t += dt / 0.55; if (f.hop.t >= 1) f.hop = null; return true }
    if (f.lost) {
      const l = f.lost, { H, Z } = G.size()
      if (l.cy < l.floor) { l.vy += H * 2.2 * dt; l.cy = Math.min(l.floor, l.cy + l.vy * dt) }
      else if ((l.look -= dt) <= 0) { l.look = 0.4; const t = free()[0]; if (t) hopTo(f, t) }
      return true
    }
    if (!grown(f.home) || !G.garden().includes(f.home)) { const t = free()[0]; if (t) hopTo(f, t); else drop(f); return true }
    f.x = f.home.x; f.y = f.home.y; return false
  }

  // ---- drawing ----
  function show(f, src) { if (f.src !== src) { f.src = src; f.img.src = src } }
  function place(f) {
    const { W, H, Z } = G.size(), wing = f.air && f.def.wings, w = Math.round(f.def.w * Z * (wing ? 1.25 : 1)), h = Math.round(w * (f.ratio ?? 1)); let x, y, z, rot = 0
    if (f.air) { x = f.air.x - w / 2; y = f.air.y - (f.def.ground ? h : h / 2); z = 3600 }
    else if (f.def.form === 'sit') {
      let c
      if (f.lost) { c = [f.lost.cx, f.lost.cy]; rot = f.lost.cy >= f.lost.floor ? (Math.floor(f.t * 9) % 2 ? 11 : -11) : Math.floor(f.t * 12) * 45; y = c[1] - h; z = Math.round(f.lost.floor / H * 1000) }
      else if (f.hop) { const a = f.hop.from, b = seat(f), k = Math.min(1, f.hop.t); c = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(Math.PI * k) * H * 0.16]; z = 3600 }
      else c = f.home ? seat(f) : [f.x * W, f.y * H]
      x = c[0] - w / 2; y ??= c[1] - h / 2; z ??= 3000      // always on top, so no crown can hide them
    } else if (f.def.form === 'fly') { x = f.x * W - w / 2; y = (f.y - f.lift) * H - h / 2 + Math.sin(f.t * 3) * H * 0.012; z = 3100 }
    else { x = f.x * W - w / 2; y = f.y * H - h - (f.leap ?? 0) * H; z = Math.round(f.y * 1000) }
    f.box = { x, y, w, h }
    Object.assign(f.el.style, { width: w + 'px', height: h + 'px', transform: `translate(${Math.round(x)}px, ${Math.round(y)}px)${rot ? ` rotate(${rot}deg)` : ''}${f.dir < 0 ? ' scaleX(-1)' : ''}`, zIndex: z })
    f.el.classList.toggle('waiting', !!f.lost)
  }
  const wander = () => ({ x: rand(G.xMin(), G.xMax()), y: rand(G.plot.top, G.plot.bottom), idle: true })
  function walk(f, gx, gy, speed, dt) {
    const { W, H, Z } = G.size(), dx = (gx - f.x) * W, dy = (gy - f.y) * H, d = Math.hypot(dx, dy), s = speed * Z * dt
    if (d <= s) { f.x = gx; f.y = gy; return true }
    f.x += dx / d * s / W; f.y += dy / d * s / H
    if (Math.abs(dx) > 3) f.dir = dx > 0 ? 1 : -1
    return false
  }
  const stride = (f, moving, rate = 5) => show(f, moving && Math.floor(f.t * rate) % 2 ? f.def.img2 : f.def.img)
  function stroll(f, dt, speed, rest, rate) {
    if ((f.wait -= dt) > 0) { stride(f, false); return }
    f.goal ??= wander(); stride(f, true, rate)
    if (walk(f, f.goal.x, f.goal.y, speed, dt)) { f.goal = null; f.wait = rand(...rest) }
  }

  // ---- what everyone does on a normal day ----
  const growing = (t) => !t.morph && !t.carried && t.t.expr !== 'dead' && t.watered && (t.kind === 'seed' || t.stage < GROWN)
  const DO = {
    ant(f, dt) {
      const { W, H, Z } = G.size()
      if ((f.wait -= dt) > 0) return
      if (f.drop && (f.drop.dead || !G.state.drops.includes(f.drop))) f.drop = null
      if (!f.drop) {
        let bd = Infinity
        for (const o of G.state.drops) if (o.type === 'sap' && !o.dead && o.y >= o.floor && !list().some((q) => q !== f && q.drop === o)) { const d = Math.hypot(o.x - f.x * W, (o.floor - f.y * H) * 1.4); if (d < bd) { bd = d; f.drop = o } }
      }
      if (f.drop) {
        f.goal = null
        if (walk(f, f.drop.x / W, Math.min(G.plot.bottom + 0.04, f.drop.floor / H), 0.3, dt)) { G.collect(f.drop); f.drop = null; f.wait = 0.15 }
      } else { f.goal ??= wander(); if (walk(f, f.goal.x, f.goal.y, 0.14, dt)) { f.goal = null; f.wait = rand(0.8, 2.5) } }
    },
    worm(f, dt) {
      if ((f.wait -= dt) > 0) return
      if (f.plant && (!G.garden().includes(f.plant) || !growing(f.plant))) f.plant = null
      if (!f.plant) f.plant = G.garden().filter((t) => growing(t) && (t.wormUntil ?? 0) < G.state.time + 15 && !list().some((q) => q !== f && q.plant === t)).sort((a, b) => (a.wormUntil ?? 0) - (b.wormUntil ?? 0) || G.dist(a, f) - G.dist(b, f))[0] ?? null
      const pulse = G.beatFrame() ? 1.7 : 0.3                // stretches and pulls, on the beat
      if (f.plant) {
        f.goal = null
        if (walk(f, f.plant.x + (f.x < f.plant.x ? -0.02 : 0.02), Math.min(G.plot.bottom + 0.03, f.plant.y + 0.012), 0.1 * pulse, dt)) { f.plant.wormUntil = G.state.time + BOOST; f.plant.fxIn = 0; G.play('friend.worm'); f.plant = null; f.wait = STAY }
      } else { f.goal ??= wander(); if (walk(f, f.goal.x, f.goal.y, 0.06 * pulse, dt)) { f.goal = null; f.wait = rand(1, 3) } }
    },
    butterfly(f, dt) {
      show(f, Math.floor(f.t * (f.wait > 0 ? 3 : 9)) % 2 ? f.def.img : f.def.img2)
      if ((f.wait -= dt) > 0) return
      if (f.plant && (!G.garden().includes(f.plant) || !grown(f.plant))) f.plant = null
      if (!f.plant) f.plant = trees().filter((t) => (t.pollenUntil ?? 0) < G.state.time + 12 && !list().some((q) => q !== f && q.plant === t)).sort((a, b) => (a.pollenUntil ?? 0) - (b.pollenUntil ?? 0) || G.dist(a, f) - G.dist(b, f))[0] ?? null
      const { H, Z } = G.size(), up = f.plant ? (f.plant.box.y1 - f.plant.box.y0) / H * 0.75 : 0.14
      f.lift += (up - f.lift) * Math.min(1, dt * 1.5)
      if (f.plant) { f.goal = null; if (walk(f, f.plant.x, f.plant.y, 0.2, dt)) { f.plant.pollenUntil = G.state.time + BOOST; f.plant.fxIn = 0; G.play('friend.pollen'); f.plant = null; f.wait = 3.5 } }
      else { f.goal ??= wander(); if (walk(f, f.goal.x, f.goal.y, 0.11, dt)) { f.goal = null; f.wait = rand(0.5, 1.5) } }
    },
    cicada(f, dt) {
      if ((f.singIn -= dt) > 0) return
      f.singIn = SING_EVERY; G.play('friend.sing'); G.fx('sing', centre(f))
      f.el.classList.remove('sing'); void f.el.offsetWidth; f.el.classList.add('sing')
      for (const t of G.garden()) if (t.kind === 'tree' && t.t.expr !== 'dead' && !t.morph) G.dropSap(t)
    },
    goose(f, dt) {
      if (f.eat) { stride(f, true, 9); if ((f.wait -= dt) <= 0) { if (G.weeds().includes(f.eat)) { G.eatWeed(f.eat); G.play('friend.munch') } f.eat = null; f.wait = 0.8 } return }
      const w = G.weeds().filter((o) => !o.carried && !list().some((q) => q !== f && q.weed === o)).sort((a, b) => G.dist(a, f) - G.dist(b, f))[0]; f.weed = w
      if (!w) return stroll(f, dt, 0.09, [1.5, 4], 4)
      f.goal = null; stride(f, true, 5)
      const side = f.x < w.x ? -0.022 : 0.022
      if (walk(f, w.x + side, w.y + 0.004, 0.17, dt)) { f.dir = side < 0 ? 1 : -1; f.eat = w; f.wait = 0.9; if (Math.random() < 0.4) G.play('friend.honk', 0.7) }
    },
    jay(f, dt) {
      f.leap = 0
      if (f.dig) { stride(f, true, 9); if ((f.wait -= dt) <= 0) { G.bury(f.dig); f.dig = null; f.wait = 1.5; f.buryIn = rand(45, 70) } return }
      if ((f.buryIn = (f.buryIn ?? rand(20, 35)) - dt) <= 0 && !f.bury && G.garden().length < MAX_PLANTS) { f.bury = G.spot(); f.wait = 0 }
      if ((f.wait -= dt) > 0) { stride(f, false); return }
      f.goal ??= wander(); const g = f.bury ?? f.goal
      f.leap = Math.abs(Math.sin(f.t * 9)) * 0.018; stride(f, false)
      if (walk(f, g.x - (f.bury ? 0.025 : 0), g.y, 0.2, dt)) { f.leap = 0; if (f.bury) { f.dir = 1; f.dig = f.bury; f.bury = null; f.wait = 1.1; G.play('friend.bury') } else { f.goal = null; f.wait = rand(1, 3) } }
    },
    starling(f, dt) { f.leap = f.wait > 0 ? 0 : Math.abs(Math.sin(f.t * 10)) * 0.016; stroll(f, dt, 0.18, [0.6, 2.4], 3) },
    cat(f, dt) { stroll(f, dt, 0.12, [5, 12], 5) },
    woodpecker(f) { show(f, f.t % 6 < 0.9 && Math.floor(f.t * 14) % 2 ? f.def.body2 : f.def.body) },
  }
  function stepBees(f, dt, calm) {
    const { W, H, Z } = G.size(), [hx, hy] = centre(f), w = Math.round(Z * 0.042)
    for (const b of f.bees) {
      if (b.fresh) { b.x = hx; b.y = hy; b.fresh = false }
      b.t += dt; const src = A(Math.floor(b.t * 18) % 2 ? 'bee' : 'bee-2'); if (b.src !== src) { b.src = src; b.img.src = src }
      if (b.tree && (!grown(b.tree) || !G.garden().includes(b.tree))) b.tree = null
      if ((b.wait -= dt) <= 0) {
        if (!b.tree && !b.home && calm) { const l = trees().filter((t) => !t.honey && !list().some((q) => q.bees.some((o) => o.tree === t))); b.tree = l[Math.floor(Math.random() * l.length)] ?? null; if (!b.tree) b.wait = 1 }
        const [gx, gy] = b.tree ? [b.tree.x * W, b.tree.box.y0 + (b.tree.box.y1 - b.tree.box.y0) * 0.25] : [hx, hy + H * 0.02], dx = gx - b.x, dy = gy - b.y, d = Math.hypot(dx, dy), s = Z * 0.24 * dt
        if (d <= s + 1) { if (b.tree) { b.tree.honey = true; b.tree.fxIn = 0; G.play('friend.bee', 0.6, 200); b.tree = null; b.home = true; b.wait = 1.6 } else { b.home = false; b.wait = rand(2, 5) } }
        else { b.x += dx / d * s; b.y += dy / d * s; if (Math.abs(dx) > 4) b.dir = dx > 0 ? -1 : 1 }
      }
      Object.assign(b.el.style, { width: w + 'px', height: w + 'px', zIndex: 3200, transform: `translate(${Math.round(b.x - w / 2 + Math.sin(b.t * 5) * 5)}px, ${Math.round(b.y - w / 2 + Math.cos(b.t * 7) * 5)}px)${b.dir < 0 ? ' scaleX(-1)' : ''}` })
    }
  }

  // ---- plagues: the hunters go to work, everyone else keeps their head down ----
  function hunt(f, dt) {
    const { W, H, Z } = G.size(), D = f.def
    f.cool -= dt
    const ok = (p) => D.hunts.includes(p.k) && !['die', 'web', 'flee'].includes(p.st) && p.x > 0 && p.x < W && p.y > 0
    if (!f.prey || !ok(f.prey) || !G.pests().includes(f.prey)) {
      const at = f.air ?? { x: f.x * W, y: f.y * H }, l = G.pests().filter((p) => ok(p) && !list().some((q) => q !== f && q.prey === p))
      f.prey = l.sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y))[0] ?? null
    }
    if (!f.prey) return goHome(f, dt)
    f.air ??= D.ground ? { x: f.x * W, y: f.y * H } : { x: centre(f)[0], y: centre(f)[1] }
    show(f, D.wings ? D.wings[Math.floor(f.t * 11) % 2] : Math.floor(f.t * 12) % 2 ? D.img2 : D.img)
    const dx = f.prey.x - f.air.x, dy = f.prey.y - f.air.y, d = Math.hypot(dx, dy), s = D.speed * Z * dt
    if (Math.abs(dx) > 4) f.dir = dx > 0 ? 1 : -1
    if (d > s + H * 0.03) { f.air.x += dx / d * s; f.air.y += dy / d * s }
    else if (f.cool <= 0) { f.cool = D.every; G.strike(f.prey, 3); G.play('friend.pounce', 0.5, 90) }
  }
  function goHome(f, dt) {                                  // back to the tree or down to the ground
    if (!f.air) return
    const { W, H, Z } = G.size(), D = f.def, [gx, gy] = D.form === 'sit' ? (f.home && !f.lost ? seat(f) : [f.air.x, f.air.y]) : [Math.min(G.xMax(), Math.max(G.xMin(), f.air.x / W)) * W, Math.min(G.plot.bottom, Math.max(G.plot.top, f.air.y / H)) * H]
    const dx = gx - f.air.x, dy = gy - f.air.y, d = Math.hypot(dx, dy), s = D.speed * 0.6 * Z * dt
    show(f, D.wings ? D.wings[Math.floor(f.t * 9) % 2] : D.img)
    if (d <= s) { f.x = gx / W; f.y = gy / H; f.air = null; f.goal = null; f.wait = 0.5; show(f, D.body ?? D.img); f.dir = 1 } else { f.air.x += dx / d * s; f.air.y += dy / d * s; if (Math.abs(dx) > 4) f.dir = dx > 0 ? 1 : -1 }
  }

  /** boosts show as little bits floating around the plant, never as words */
  function boosts(dt) {
    for (const t of G.garden()) {
      if (t.carried || t.t.expr === 'dead') continue
      const kind = t.honey ? 'bloom' : (t.pollenUntil ?? 0) > G.state.time ? 'pollen' : (t.wormUntil ?? 0) > G.state.time && growing(t) ? 'grow' : null
      if (kind && (t.fxIn = (t.fxIn ?? 0) - dt) <= 0) { t.fxIn = kind === 'bloom' ? 1.5 : 1.1; G.fx(kind, t) }
    }
  }
  return {
    count, slots, offers, unlocked, join, grown, list,
    has: (id) => count(id) > 0,
    guards: () => list().filter((f) => f.def.web && f.home && !f.lost && !f.hop).map((f) => f.home),
    at: (x, y) => list().find((f) => { const b = f.box; return b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h }),
    step(dt, plague = false) {
      for (const f of list()) {
        f.t += dt
        const moving = f.def.form === 'sit' && !f.air && settle(f, dt)
        if (f.air && f.def.form === 'sit' && f.home && !grown(f.home)) { f.home = free()[0] ?? null; if (!f.home) f.lost = null }
        if (!moving) { if (plague) { if (f.def.hunts) hunt(f, dt) } else if (f.air) goHome(f, dt); else DO[f.id]?.(f, dt) }
        if (f.def.form === 'sit' && !f.air && !f.home && !f.lost) drop(f)
        place(f); if (f.bees.length) stepBees(f, dt, !plague && !moving)
      }
      if (!plague) boosts(dt)
    },
    relayout() { for (const f of list()) place(f) },
    clear() { for (const f of list()) { f.el.remove(); f.bees.forEach((b) => b.el.remove()) } G.state.friends = [] },
    save: () => list().map((f) => ({ id: f.id, home: f.home ? G.garden().indexOf(f.home) : -1, x: f.x, y: f.y, s: f.singIn })),
    restore(saved, gardenList) {
      for (const s of saved ?? []) { const d = friendById(s.id); if (!d) continue; const f = add(s.id, gardenList[s.home] ?? null, s); f.singIn = s.s ?? 12; if (d.form === 'sit' && !f.home) drop(f) }
    },
  }
}
