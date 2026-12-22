// Friends: little animals that help the garden. One grown tree has room for one friend.
//   stay  = sits on a random free grown tree and leaves when that tree is felled
//   roam  = walks the ground; its home tree only holds the slot, and it moves to another free tree if it can
export const FRIENDS = [
  { id: 'anton', name: 'Anton', kind: 'Red wood ant', sci: 'Formica rufa', price: 150, form: 'roam', w: 0.085, short: 'Collects sap for you.',
    text: 'Skitters over the ground and picks up sap for you.', native: 'Europe and northern Asia',
    blurb: 'Red wood ants carry hardened tree resin into their nests. It smells strong and keeps germs away from the colony.' },
  { id: 'wormy', name: 'Wormy', kind: 'Earthworm', sci: 'Lumbricus terrestris', price: 200, form: 'roam', w: 0.075, short: 'Plants grow twice as fast after a visit.',
    text: 'Slithers from plant to plant. Whatever he visits grows twice as fast for a while.', native: 'Europe',
    blurb: 'Earthworms pull leaves underground and turn them into rich soil. Their tunnels let air and water reach the roots.' },
  { id: 'lousel', name: 'Lousel', kind: 'Woodlouse', sci: 'Porcellio scaber', price: 150, form: 'stay', w: 0.072, needs: 'leafmulch', short: 'Mulch needs 2 leaves, not 3.',
    text: 'Mulch only needs 2 leaves instead of 3.', native: 'Europe',
    blurb: 'Woodlice munch dead leaves and rotting wood into crumbs that feed the soil. They are not insects but cousins of crabs.' },
  { id: 'staggle', name: 'Staggle', kind: 'Stag beetle', sci: 'Lucanus cervus', price: 200, form: 'stay', w: 0.07, short: 'Twice the wood from felled trees.',
    text: 'Felled trees give twice as much wood.', native: 'Europe',
    blurb: 'Stag beetle larvae live in dead wood for several years and slowly turn it into soil. Only the males have the big jaws.' },
  { id: 'cady', name: 'Cady', kind: 'Cicada', sci: 'Cicadoidea', price: 250, form: 'stay', w: 0.078, short: 'Sings, and every tree drops sap.',
    text: 'Sings now and then, and every tree drops sap at once.', native: 'warm places all over the world',
    blurb: 'Young cicadas live underground for years and sip sap from tree roots. Grown males sing by clicking tiny drums on their bellies.' },
  { id: 'butters', name: 'Butters', kind: 'Butterfly', sci: 'Polyommatus icarus', price: 250, form: 'roam', fly: true, w: 0.082, short: 'Grown trees drop double sap after a visit.',
    text: 'Flutters from tree to tree. Whichever grown tree she visits drops sap twice as often for a while.', native: 'Europe and Asia',
    blurb: 'Butterflies carry pollen on their legs while they sip nectar. They taste with their feet, so landing on a flower is already the first bite.' },
  { id: 'arachne', name: 'Arachne', kind: 'Spider', sci: 'Araneus diadematus', price: 300, form: 'stay', web: true, w: 0.08, short: 'Pests get stuck in her web.',
    text: 'Guards the tree she sits on. Pests that come close get stuck in her web.', native: 'Europe',
    blurb: 'A garden spider spins a new web almost every night and eats the old one. Insects avoid leaves with spider silk on them, even when the spider is gone.' },
].map((f) => ({ ...f, img: `/art/friends/${f.id}.png` }))
/** lexicon entries */
export const FRIEND_ENTRIES = FRIENDS.map((f) => ({ id: 'friend:' + f.id, role: 'friend', art: true, friend: f, name: f.name, sci: f.kind + ', ' + f.sci, native: f.native, blurb: f.blurb, img: f.img }))

const WEB = (() => {                                        // a round web behind Arachne
  const P = (r, i) => { const a = i / 8 * Math.PI * 2 + 0.2; return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}` }
  let d = ''; for (let i = 0; i < 8; i++) d += `M0 0L${P(96, i)}`
  for (const r of [30, 56, 84]) for (let i = 0; i < 8; i++) d += `M${P(r, i)}Q${P(r * 0.78, i + 0.5)} ${P(r, i + 1)}`
  return `<svg class="web" viewBox="-100 -100 200 200"><path d="${d}" stroke="#000" stroke-width="7"/><path d="${d}" stroke="#fff" stroke-width="3"/></svg>`
})()
const SING_EVERY = 40, BOOST = 45, STAY = 5
export const GROWN = 5

/** g = what the game hands over: state, world, size(), beat frame, helpers */
export function createFriends(G) {
  const list = () => G.state.friends
  const has = (id) => list().some((f) => f.id === id)
  const grown = (t) => t.kind === 'tree' && t.entry.role !== 'shrub' && t.stage >= GROWN && t.t.expr !== 'dead' && !t.morph
  const free = () => G.garden().filter((t) => grown(t) && !list().some((f) => f.home === t))
  const slots = () => { const n = free().length; return { used: list().length, total: list().length + n, free: n } }
  const shown = () => FRIENDS.filter((d) => !d.needs || G.unlocked(d.needs))

  function add(id, home, at) {
    const def = FRIENDS.find((d) => d.id === id), { W, H } = G.size()
    const el = document.createElement('div'); el.className = 'friend ' + def.form
    el.innerHTML = `${def.web ? WEB : ''}<img src="${def.img}" alt="" ${def.form === 'roam' ? 'data-base' : ''}>`
    const img = el.querySelector('img'); img.dataset.bop = def.fly ? 'x' : def.form === 'stay' ? home.t.phase : 0
    const f = { id, def, home, el, img, x: at?.x ?? home.x, y: at?.y ?? Math.min(G.plot.bottom, home.y + 0.03), dir: 1, wait: 0.6, goal: null, singIn: 12, lift: 0.1, flap: 0 }
    G.world.append(el); list().push(f); place(f)
    return f
  }
  function buy(id) {
    const def = FRIENDS.find((d) => d.id === id), spots = free()
    if (has(id)) return G.play('ui.denied')
    if (!spots.length) { G.play('ui.denied'); return G.say('Every grown tree has a friend already. Grow another one') }
    if (G.state.sap < def.price) { G.play('ui.denied'); return G.say(`${def.name} costs ${def.price} sap`) }
    G.state.sap -= def.price; G.play('friend.arrive')
    const f = add(id, spots[Math.floor(Math.random() * spots.length)])
    G.puff(centre(f)); G.discover('friend:' + id); G.changed()
  }
  function centre(f) { const r = f.box; return [r.x + r.w / 2, r.y + r.h / 2] }
  function leave(f, why) {
    G.state.friends = list().filter((o) => o !== f)
    G.float(...centre(f), why, '#fff'); G.play('friend.leave'); G.puff(centre(f)); f.el.remove(); G.changed()
  }
  /** a tree was felled */
  function treeGone(t) {
    for (const f of [...list()]) {
      if (f.home !== t) continue
      const next = f.def.form === 'roam' ? free()[0] : null
      if (next) f.home = next; else leave(f, `${f.def.name} moved out`)
    }
  }

  /** best place on a tree: painted, clear of its faces and of where mistletoe hangs */
  function perch(t, r) {
    const e = t.entry, b = e.bbox, w = t.t.winter, pad = e.idle.pad, N = e.idle.frame
    const faces = (w ? e.winter.faces : e.faces) ?? [], m = (w && e.winter?.mist) || e.mist
    let best = null
    for (let i = 1; i < 16; i++) for (let j = 1; j < 16; j++) {
      const x = b[0] + (b[2] - b[0]) * i / 16, y = b[1] + (b[3] - b[1]) * j / 16
      const paint = (dx, dy) => (G.hit(e, (x + dx * r + pad) / N, (y + dy * r + pad) / N, w) ? 1 : 0)
      const cover = paint(0, 0) * 2 + paint(-0.6, 0) + paint(0.6, 0) + paint(0, -0.6) + paint(0, 0.6)
      if (cover < 4) continue
      const away = Math.min(...faces.map((q) => Math.hypot((x - q.cx) / (q.eyeSpan * 0.75 + r), (y - q.cy) / (q.eyeSpan * 0.42 + r))), 1.3)
      const mist = m ? Math.min(1, Math.hypot(x - m[0], y - m[1]) / (r * 2)) : 1
      const s = away * 3 + mist * 0.8 + cover * 0.35 - Math.abs(j / 16 - 0.45) * 0.5
      if (!best || s > best[2]) best = [x, y, s]
    }
    return best ?? [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]
  }
  function place(f) {
    const { W, H } = G.size(), w = Math.round(f.def.w * H), ratio = f.img.naturalWidth ? f.img.naturalHeight / f.img.naturalWidth : 1, h = Math.round(w * ratio)
    let x, y, z
    if (f.def.form === 'stay') {
      const t = f.home, k = t.rect.w / t.entry.idle.frame, key = t.t.winter + '|' + t.entry.id + '|' + G.maskReady(t.entry, t.t.winter)
      if (f.key !== key) { f.key = key; f.at = perch(t, w / 2 / k) }
      x = t.rect.x + (f.at[0] + t.entry.idle.pad) * k - w / 2; y = t.rect.y + (f.at[1] + t.entry.idle.pad) * k - h / 2; z = Math.round(t.y * 1000)
    } else if (f.def.fly) { x = f.x * W - w / 2; y = (f.y - f.lift) * H - h / 2 + Math.sin(f.flap * 3) * H * 0.012; z = 1900 }
    else { x = f.x * W - w / 2; y = f.y * H - h; z = Math.round(f.y * 1000) }
    f.box = { x, y, w, h }
    Object.assign(f.el.style, { width: w + 'px', height: h + 'px', transform: `translate(${Math.round(x)}px, ${Math.round(y)}px)${f.dir < 0 ? ' scaleX(-1)' : ''}`, zIndex: z })
  }

  const rand = (a, b) => a + Math.random() * (b - a)
  const wander = () => ({ x: rand(G.xMin(), G.xMax()), y: rand(G.plot.top, G.plot.bottom), idle: true })
  function walk(f, gx, gy, speed, dt) {
    const { W, H } = G.size(), dx = (gx - f.x) * W, dy = (gy - f.y) * H, d = Math.hypot(dx, dy), s = speed * H * dt
    if (d <= s) { f.x = gx; f.y = gy; return true }
    f.x += dx / d * s / W; f.y += dy / d * s / H
    if (Math.abs(dx) > 3) f.dir = dx > 0 ? 1 : -1
    return false
  }
  function stepAnton(f, dt) {
    const { W, H } = G.size()
    if ((f.wait -= dt) > 0) return
    if (f.drop && (f.drop.dead || !G.state.drops.includes(f.drop))) f.drop = null
    if (!f.drop) {
      let bd = Infinity
      for (const o of G.state.drops) if (o.type === 'sap' && !o.dead && o.y >= o.floor) { const d = Math.hypot(o.x - f.x * W, (o.floor - f.y * H) * 1.4); if (d < bd) { bd = d; f.drop = o } }
    }
    if (f.drop) {
      f.goal = null
      if (walk(f, f.drop.x / W, Math.min(G.plot.bottom + 0.04, f.drop.floor / H), 0.3, dt)) { G.collect(f.drop); f.drop = null; f.wait = 0.15 }
    } else {
      f.goal ??= wander()
      if (walk(f, f.goal.x, f.goal.y, 0.14, dt)) { f.goal = null; f.wait = rand(0.8, 2.5) }
    }
  }
  const growing = (t) => !t.morph && !t.carried && t.t.expr !== 'dead' && t.watered && (t.kind === 'seed' || t.stage < GROWN)
  function stepWormy(f, dt) {
    if ((f.wait -= dt) > 0) return
    if (f.plant && (!G.garden().includes(f.plant) || !growing(f.plant))) f.plant = null
    if (!f.plant) f.plant = G.garden().filter((t) => growing(t) && (t.wormUntil ?? 0) < G.state.time + 15).sort((a, b) => (a.wormUntil ?? 0) - (b.wormUntil ?? 0) || G.dist(a, f) - G.dist(b, f))[0] ?? null
    const pulse = G.beatFrame() ? 1.7 : 0.3                                  // stretches and pulls, on the beat
    if (f.plant) {
      f.goal = null
      const side = f.x < f.plant.x ? -0.02 : 0.02
      if (walk(f, f.plant.x + side, Math.min(G.plot.bottom + 0.03, f.plant.y + 0.012), 0.1 * pulse, dt)) {
        f.plant.wormUntil = G.state.time + BOOST; G.puff(centre(f)); G.play('friend.worm'); G.float(f.x * G.size().W, f.y * G.size().H - 60, 'Growing twice as fast', '#c9f5a8')
        f.plant = null; f.wait = STAY
      }
    } else {
      f.goal ??= wander()
      if (walk(f, f.goal.x, f.goal.y, 0.06 * pulse, dt)) { f.goal = null; f.wait = rand(1, 3) }
    }
  }
  function stepButters(f, dt) {
    f.flap += dt; const open = Math.floor(f.flap * (f.wait > 0 ? 3 : 9)) % 2
    if (open !== f.open) { f.open = open; f.img.src = open ? f.def.img : '/art/friends/butters-2.png' }
    if ((f.wait -= dt) > 0) return
    if (f.plant && (!G.garden().includes(f.plant) || !grown(f.plant))) f.plant = null
    if (!f.plant) f.plant = G.garden().filter((t) => grown(t) && (t.pollenUntil ?? 0) < G.state.time + 12).sort((a, b) => (a.pollenUntil ?? 0) - (b.pollenUntil ?? 0) || G.dist(a, f) - G.dist(b, f))[0] ?? null
    const H = G.size().H, up = f.plant ? (f.plant.box.y1 - f.plant.box.y0) / H * 0.75 : 0.14
    f.lift += (up - f.lift) * Math.min(1, dt * 1.5)
    if (f.plant) {
      f.goal = null
      if (walk(f, f.plant.x, f.plant.y, 0.2, dt)) { f.plant.pollenUntil = G.state.time + BOOST; G.puff(centre(f)); G.play('friend.pollen'); G.float(...centre(f), 'Double sap', '#ffe27a'); f.plant = null; f.wait = 3.5 }
    } else { f.goal ??= wander(); if (walk(f, f.goal.x, f.goal.y, 0.11, dt)) { f.goal = null; f.wait = rand(0.5, 1.5) } }
  }
  function stepCady(f, dt) {
    if ((f.singIn -= dt) > 0) return
    f.singIn = SING_EVERY; G.play('friend.sing')
    f.el.classList.remove('sing'); void f.el.offsetWidth; f.el.classList.add('sing')
    for (const t of G.garden()) if (t.kind === 'tree' && t.t.expr !== 'dead' && !t.morph) G.dropSap(t)
  }
  const STEP = { anton: stepAnton, wormy: stepWormy, cady: stepCady, butters: stepButters }
  return {
    has, slots, shown, buy, treeGone, grown,
    step(dt) { for (const f of [...list()]) { STEP[f.id]?.(f, dt); place(f) } },
    relayout() { for (const f of list()) { f.key = null; place(f) } },
    clear() { for (const f of list()) f.el.remove(); G.state.friends = [] },
    save: () => list().map((f) => ({ id: f.id, home: G.garden().indexOf(f.home), x: f.x, y: f.y, s: f.singIn })),
    restore(saved, gardenList) { for (const s of saved ?? []) { const home = gardenList[s.home]; if (home && FRIENDS.some((d) => d.id === s.id) && !has(s.id)) add(s.id, home, s).singIn = s.s ?? 12 } },
  }
}
