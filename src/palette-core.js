// Palette normalising + vector tracing. No DOM in here except ImageData.
export const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
export function lab(r, g, b) {
  const R = lin(r), G = lin(g), B = lin(b)
  let x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047, y = R * 0.2126 + G * 0.7152 + B * 0.0722, z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)
  x = f(x); y = f(y); z = f(z)
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
}
export const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2
export const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
export const unhex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const ALPHA = 128   // anything fainter is invisible fringe (that is where stray #ff0000 pixels live) and is ignored

export function histogram(data, use) {
  const m = new Map()
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    if (data[i + 3] < ALPHA || (use && !use[p])) continue
    const k = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]
    m.set(k, (m.get(k) ?? 0) + 1)
  }
  return [...m].map(([k, n]) => { const c = [k >> 16, (k >> 8) & 255, k & 255]; return { c, n, L: lab(...c) } })
}

// ---------- palette builders ----------
function kmeans(cols, k) {
  if (cols.length <= k) return cols.map((c) => c.c)
  const cent = [cols.reduce((a, b) => (b.n > a.n ? b : a)).L.slice()]
  const near = cols.map((c) => d2(cent[0], c.L))
  while (cent.length < k) {
    let bi = -1, bw = 0
    cols.forEach((c, i) => { const w = c.n * near[i]; if (w > bw) { bw = w; bi = i } })
    if (bi < 0) break
    cent.push(cols[bi].L.slice()); cols.forEach((c, i) => { near[i] = Math.min(near[i], d2(cols[bi].L, c.L)) })
  }
  const assign = new Array(cols.length).fill(0)
  for (let it = 0; it < 14; it++) {
    const sum = cent.map(() => [0, 0, 0, 0])
    cols.forEach((c, i) => {
      let bi = 0, bd = Infinity; for (let j = 0; j < cent.length; j++) { const d = d2(c.L, cent[j]); if (d < bd) { bd = d; bi = j } }
      assign[i] = bi; const s = sum[bi]; s[0] += c.L[0] * c.n; s[1] += c.L[1] * c.n; s[2] += c.L[2] * c.n; s[3] += c.n
    })
    cent.forEach((c, j) => { if (sum[j][3]) for (let q = 0; q < 3; q++) c[q] = sum[j][q] / sum[j][3] })
  }
  // each group is shown by its most used real colour, so no in-between shade is invented
  const pick = cent.map(() => null)
  cols.forEach((c, i) => { const j = assign[i]; if (!pick[j] || c.n > pick[j].n) pick[j] = c })
  return pick.filter(Boolean).map((p) => p.c)
}
function medianCut(cols, k) {
  const boxes = [cols]
  const weight = (b) => b.reduce((s, c) => s + c.n, 0)
  while (boxes.length < k) {
    boxes.sort((a, b) => weight(b) - weight(a))
    const i = boxes.findIndex((b) => b.length > 1); if (i < 0) break
    const box = boxes.splice(i, 1)[0]
    const span = (q) => { let a = 255, b = 0; for (const c of box) { a = Math.min(a, c.c[q]); b = Math.max(b, c.c[q]) } return b - a }
    const r = [0, 1, 2].map(span), q = r.indexOf(Math.max(...r))
    box.sort((a, b) => a.c[q] - b.c[q])
    const half = weight(box) / 2; let acc = 0, cut = 1
    for (let j = 0; j < box.length; j++) { acc += box[j].n; if (acc >= half) { cut = Math.max(1, Math.min(box.length - 1, j)); break } }
    boxes.push(box.slice(0, cut), box.slice(cut))
  }
  return boxes.map((b) => b.reduce((a, c) => (c.n > a.n ? c : a)).c)
}
export function lookAlikes(cols, dE) {
  const keep = []
  for (const c of [...cols].sort((a, b) => b.n - a.n)) if (!keep.some((k) => d2(k.L, c.L) < dE * dE)) keep.push(c)
  return keep.map((k) => k.c)
}

/**
 * Turn an image into clean colour regions.
 * opts { k, mode: 'kmeans'|'median'|'alike', dE, darkL, snap, master: [[r,g,b]], map: { '#from': '#to' } }
 * Returns { W, H, lab: Int16Array (-1 = transparent), base: colours found, pal: final colours, usage }
 */
export function segment(img, opts) {
  const { data, width: W, height: H } = img, n = W * H
  const LP = new Float32Array(n * 3), solid = new Uint8Array(n), memo = new Map()
  for (let p = 0, i = 0; p < n; p++, i += 4) {
    if (data[i + 3] < 8) continue                       // invisible fringe
    solid[p] = data[i + 3] >= ALPHA ? 2 : 1
    const key = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]
    let L = memo.get(key); if (!L) memo.set(key, L = lab(data[i], data[i + 1], data[i + 2]))
    LP[p * 3] = L[0]; LP[p * 3 + 1] = L[1]; LP[p * 3 + 2] = L[2]
  }
  const pd = (a, b) => (LP[a * 3] - LP[b * 3]) ** 2 + (LP[a * 3 + 1] - LP[b * 3 + 1]) ** 2 + (LP[a * 3 + 2] - LP[b * 3 + 2]) ** 2
  // flat pixels = inside an area. Edge blends between two areas do not get a vote on the palette.
  const flat = new Uint8Array(n)
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const p = y * W + x
    if (solid[p] === 2 && solid[p - 1] && solid[p + 1] && solid[p - W] && solid[p + W] && pd(p, p - 1) < 20 && pd(p, p + 1) < 20 && pd(p, p - W) < 20 && pd(p, p + W) < 20) flat[p] = 1
  }
  const cols = histogram(data, flat)
  const darks = cols.filter((c) => c.L[0] < opts.darkL)
  const outline = darks.length ? darks.reduce((a, b) => (b.n > a.n ? b : a)).c : null
  // a big dark area that clearly isn't outline (a grey pot, say) keeps its own colour
  const OL = outline && lab(...outline), total = cols.reduce((a, c) => a + c.n, 0)
  const areas = darks.filter((c) => c.n > total * 0.015 && d2(c.L, OL) > 144)
  const isOutline = (L) => OL && L[0] < opts.darkL && !areas.some((a) => d2(a.L, L) < d2(OL, L))
  const pool = cols.filter((c) => !isOutline(c.L)), k = Math.max(1, opts.k - (outline ? 1 : 0))
  let base = opts.mode === 'median' ? medianCut(pool, k) : opts.mode === 'alike' ? pool.sort((a, b) => b.n - a.n).slice(0, 400).map((c) => c.c) : kmeans(pool, k)
  // in every mode, colours closer than the look-alike distance become the one that is used most
  const votes = base.map((c) => ({ c, L: lab(...c), n: 0 }))
  for (const c of pool) { let b = null, bd = Infinity; for (const v of votes) { const d = d2(v.L, c.L); if (d < bd) { bd = d; b = v } } if (b) b.n += c.n }
  base = lookAlikes(votes, opts.dE).slice(0, 48)
  if (outline) base = [outline, ...base]
  const BL = base.map((c) => lab(...c))
  const L = new Int16Array(n).fill(-1), L2 = new Int16Array(n).fill(-1), T = new Float32Array(n)
  for (let p = 0; p < n; p++) if (solid[p]) {
    if (flat[p] && isOutline([LP[p * 3], LP[p * 3 + 1], LP[p * 3 + 2]])) { L[p] = 0; continue }
    let bi = 0, bd = Infinity
    for (let j = 0; j < BL.length; j++) { const d = (LP[p * 3] - BL[j][0]) ** 2 + (LP[p * 3 + 1] - BL[j][1]) ** 2 + (LP[p * 3 + 2] - BL[j][2]) ** 2; if (d < bd) { bd = d; bi = j } }
    L[p] = bi
  }
  // an edge pixel is a mix of the two areas it sits between: work out how much of each it holds
  const src = L.slice(), cnt = new Uint16Array(base.length)
  for (let p = 0; p < n; p++) {
    if (!solid[p] || flat[p]) continue
    const x = p % W, y = (p / W) | 0, cand = []
    for (let r = 2; r <= 4 && cand.length < 2; r++) {
      cand.length = 0; cnt.fill(0)
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W && Y < H) { const q = Y * W + X; if (flat[q] && !cnt[src[q]]++) cand.push(src[q]) } }
    }
    if (!cand.length) continue
    const c = [data[p * 4], data[p * 4 + 1], data[p * 4 + 2]]
    let best = Infinity, A = cand[0], B = -1, t = 0
    for (const j of cand) { const d = d2(c, base[j]); if (d < best) { best = d; A = j; B = -1; t = 0 } }
    for (let i = 0; i < cand.length; i++) for (let j = i + 1; j < cand.length; j++) {
      const a = base[cand[i]], b = base[cand[j]], ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2
      const u = Math.max(0, Math.min(1, ((c[0] - a[0]) * ab[0] + (c[1] - a[1]) * ab[1] + (c[2] - a[2]) * ab[2]) / len))
      const d = d2(c, [a[0] + ab[0] * u, a[1] + ab[1] * u, a[2] + ab[2] * u]) + 30
      if (d < best) { best = d; if (u <= 0.5) { A = cand[i]; B = cand[j]; t = u } else { A = cand[j]; B = cand[i]; t = 1 - u } }
    }
    if (best > 2500) continue                            // a thin detail in its own colour: keep it
    L[p] = A; L2[p] = B; T[p] = t
  }
  // final colours: optional snap to the game palette, then your own overrides, then merge equal ones
  let fin = base.map((c, j) => {
    let o = c
    if (opts.snap && opts.master?.length) { let bd = Infinity; for (const m of opts.master) { const d = d2(lab(...m), BL[j]); if (d < bd) { bd = d; o = m } } }
    const h = opts.map?.[hex(c)]; return h ? unhex(h) : o
  })
  const pal = [], to = fin.map((c) => { const h = hex(c); let i = pal.findIndex((q) => hex(q) === h); if (i < 0) { i = pal.length; pal.push(c) } return i })
  for (let p = 0; p < n; p++) { if (L[p] >= 0) L[p] = to[L[p]]; if (L2[p] >= 0) { L2[p] = to[L2[p]]; if (L2[p] === L[p]) L2[p] = -1 } }
  const cov = new Float32Array(n); for (let p = 0; p < n; p++) cov[p] = data[p * 4 + 3] / 255
  const was = L.slice(); despeckle(L, W, H, 14)
  for (let p = 0; p < n; p++) if (L[p] !== was[p]) { L2[p] = -1; if (L[p] < 0) cov[p] = 0 }
  const usage = new Array(pal.length).fill(0); for (let p = 0; p < n; p++) if (L[p] >= 0) usage[L[p]]++
  return { W, H, lab: L, lab2: L2, mix: T, cov, base, fin, pal, usage, outline: outline ? to[0] : -1 }
}
/** islands smaller than `min` pixels are absorbed by whatever surrounds them */
function despeckle(L, W, H, min) {
  const seen = new Uint8Array(L.length), stack = []
  for (let s = 0; s < L.length; s++) {
    if (seen[s] || L[s] < 0) continue
    const me = L[s], blob = [], around = new Map(); stack.push(s); seen[s] = 1
    while (stack.length) {
      const p = stack.pop(); blob.push(p); const x = p % W
      for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) {
        if (q < 0 || q >= L.length) continue
        if (L[q] === me) { if (!seen[q]) { seen[q] = 1; stack.push(q) } } else around.set(L[q], (around.get(L[q]) ?? 0) + 1)
      }
    }
    if (blob.length < min && around.size) { const to = [...around].sort((a, b) => b[1] - a[1])[0][0]; for (const p of blob) L[p] = to }
  }
}
export function toImageData(seg) {
  const out = new ImageData(seg.W, seg.H), o = out.data
  for (let p = 0; p < seg.lab.length; p++) { const j = seg.lab[p]; if (j < 0) continue; const c = seg.pal[j]; o[p * 4] = c[0]; o[p * 4 + 1] = c[1]; o[p * 4 + 2] = c[2]; o[p * 4 + 3] = 255 }
  return out
}

// ---------- vector tracing ----------
const K = (() => { const s = 0.8, k = [-3, -2, -1, 0, 1, 2, 3].map((x) => Math.exp(-x * x / (2 * s * s))), t = k.reduce((a, b) => a + b); return k.map((v) => v / t) })()
function blur(m, W, H) {
  const a = new Float32Array(W * H), b = new Float32Array(W * H)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let i = -3; i <= 3; i++) { const X = x + i; if (X >= 0 && X < W) v += m[y * W + X] * K[i + 3] } a[y * W + x] = v }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let i = -3; i <= 3; i++) { const Y = y + i; if (Y >= 0 && Y < H) v += a[Y * W + x] * K[i + 3] } b[y * W + x] = v }
  return b
}
const CASES = { 1: ['TL'], 14: ['LT'], 2: ['RT'], 13: ['TR'], 4: ['BR'], 11: ['RB'], 8: ['LB'], 7: ['BL'], 3: ['RL'], 12: ['LR'], 6: ['BT'], 9: ['TB'] }
/** sub-pixel outlines at the 0.5 level (marching squares, linked into closed loops) */
function contours(f, W, H) {
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : f[y * W + x])
  const w = W + 2, next = new Map(), id = (e, x, y) => { const X = x + 1, Y = y + 1; return e === 'T' ? 2 * (Y * w + X) : e === 'B' ? 2 * ((Y + 1) * w + X) : e === 'L' ? 2 * (Y * w + X) + 1 : 2 * (Y * w + X + 1) + 1 }
  for (let y = -1; y < H; y++) for (let x = -1; x < W; x++) {
    const a = at(x, y), b = at(x + 1, y), c = at(x + 1, y + 1), d = at(x, y + 1)
    const k = (a > 0.5 ? 1 : 0) | (b > 0.5 ? 2 : 0) | (c > 0.5 ? 4 : 0) | (d > 0.5 ? 8 : 0)
    if (k === 0 || k === 15) continue
    const mid = (a + b + c + d) / 4 > 0.5
    const segs = k === 5 ? (mid ? ['TR', 'BL'] : ['TL', 'BR']) : k === 10 ? (mid ? ['LT', 'RB'] : ['RT', 'LB']) : CASES[k]
    for (const s of segs) next.set(id(s[0], x, y), id(s[1], x, y))
  }
  const pt = (e) => {
    const h = !(e & 1), q = e >> 1, x = (q % w) - 1, y = ((q / w) | 0) - 1
    const u = at(x, y), v = h ? at(x + 1, y) : at(x, y + 1), t = (0.5 - u) / (v - u)
    return h ? [x + t + 0.5, y + 0.5] : [x + 0.5, y + t + 0.5]
  }
  const loops = []
  while (next.size) {
    const s = next.keys().next().value, loop = []; let e = s
    do { loop.push(pt(e)); const nx = next.get(e); next.delete(e); e = nx } while (e !== undefined && e !== s)
    if (loop.length > 5) loops.push(loop)
  }
  return loops
}
// Bezier fitting (Schneider, Graphics Gems)
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], add = (a, b) => [a[0] + b[0], a[1] + b[1]], mul = (a, s) => [a[0] * s, a[1] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1]
const unit = (a) => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l] }
const bez = (b, t) => { const m = 1 - t; return [0, 1].map((i) => m * m * m * b[0][i] + 3 * m * m * t * b[1][i] + 3 * m * t * t * b[2][i] + t * t * t * b[3][i]) }
function fit(P, i0, i1, t0, t1, err, out, depth = 0) {
  const n = i1 - i0, A = P[i0], B = P[i1]
  if (n < 2) { const d = Math.hypot(...sub(B, A)) / 3; out.push([A, add(A, mul(t0, d)), add(B, mul(t1, d)), B]); return }
  let u = [0]; for (let i = i0 + 1; i <= i1; i++) u.push(u[u.length - 1] + Math.hypot(...sub(P[i], P[i - 1])))
  const len = u[u.length - 1] || 1; u = u.map((v) => v / len)
  let b, worst = 0, at = (i0 + i1) >> 1
  for (let pass = 0; pass < 4; pass++) {
    let c00 = 0, c01 = 0, c11 = 0, x0 = 0, x1 = 0
    for (let i = 0; i <= n; i++) {
      const t = u[i], m = 1 - t, b0 = m * m * m, b1 = 3 * m * m * t, b2 = 3 * m * t * t, b3 = t * t * t
      const a0 = mul(t0, b1), a1 = mul(t1, b2), q = sub(P[i0 + i], add(mul(A, b0 + b1), mul(B, b2 + b3)))
      c00 += dot(a0, a0); c01 += dot(a0, a1); c11 += dot(a1, a1); x0 += dot(a0, q); x1 += dot(a1, q)
    }
    const det = c00 * c11 - c01 * c01, seg = Math.hypot(...sub(B, A))
    let l = det ? (x0 * c11 - x1 * c01) / det : 0, r = det ? (c00 * x1 - c01 * x0) / det : 0
    if (l < 1e-6 * seg || r < 1e-6 * seg || l > 3 * len || r > 3 * len) l = r = seg / 3
    b = [A, add(A, mul(t0, l)), add(B, mul(t1, r)), B]
    worst = 0
    for (let i = 1; i < n; i++) { const q = sub(bez(b, u[i]), P[i0 + i]), d = dot(q, q); if (d > worst) { worst = d; at = i0 + i } }
    if (worst < err * err) { out.push(b); return }
    if (worst > err * err * 16) break
    for (let i = 1; i < n; i++) {   // Newton step on the parameters
      const t = u[i], m = 1 - t, q = sub(bez(b, t), P[i0 + i])
      const d1 = [0, 1].map((j) => 3 * (m * m * (b[1][j] - b[0][j]) + 2 * m * t * (b[2][j] - b[1][j]) + t * t * (b[3][j] - b[2][j])))
      const dd = [0, 1].map((j) => 6 * (m * (b[2][j] - 2 * b[1][j] + b[0][j]) + t * (b[3][j] - 2 * b[2][j] + b[1][j])))
      const den = dot(d1, d1) + dot(q, dd); if (den) u[i] = Math.min(1, Math.max(0, t - dot(q, d1) / den))
    }
  }
  if (depth > 40) { out.push(b); return }
  const a = P[Math.max(i0, at - 2)], c = P[Math.min(i1, at + 2)], tc = unit(sub(a, c))
  fit(P, i0, at, t0, tc, err, out, depth + 1); fit(P, at, i1, mul(tc, -1), t1, err, out, depth + 1)
}
const f1 = (v) => String(Math.round(v * 10) / 10)
function loopPath(loop, err) {
  const n = loop.length, R = Math.min(4, (n / 4) | 0), turn = loop.map((p, i) => {
    const a = unit(sub(p, loop[(i - R + n) % n])), b = unit(sub(loop[(i + R) % n], p)); return Math.acos(Math.max(-1, Math.min(1, dot(a, b))))
  })
  const corners = []
  for (let i = 0; i < n; i++) if (turn[i] > 0.95) { let top = true; for (let j = -R; j <= R; j++) if (turn[(i + j + n) % n] > turn[i] || (turn[(i + j + n) % n] === turn[i] && j < 0)) { top = false; break } if (top) corners.push(i) }
  const smooth = !corners.length; if (smooth) corners.push(0)
  const curves = []
  corners.forEach((s, ci) => {
    const e = ci + 1 < corners.length ? corners[ci + 1] : corners[0] + n, P = []
    for (let i = s; i <= e; i++) P.push(loop[i % n])
    const m = P.length - 1, g = Math.min(3, m)
    let t0 = unit(sub(P[g], P[0])), t1 = unit(sub(P[m - g], P[m]))
    if (smooth) { t0 = unit(sub(loop[2 % n], loop[(n - 2) % n])); t1 = mul(t0, -1) }
    fit(P, 0, m, t0, t1, err, curves)
  })
  return 'M' + f1(curves[0][0][0]) + ' ' + f1(curves[0][0][1]) + curves.map((c) => 'C' + [c[1], c[2], c[3]].map((p) => f1(p[0]) + ' ' + f1(p[1])).join(' ')).join('') + 'Z'
}
/** Colour regions → layered SVG. Every layer runs 2 px under its neighbours, so no gaps can show between colours. */
export function toSVG(seg, { err = 0.45, title = '' } = {}) {
  const { W, H, lab: L, pal, usage } = seg
  const order = pal.map((_, j) => j).filter((j) => usage[j]).sort((a, b) => (b === seg.outline) - (a === seg.outline) || usage[b] - usage[a])
  const rank = new Int16Array(pal.length); order.forEach((j, r) => { rank[j] = r })
  const parts = []
  const { lab2, mix, cov } = seg
  for (const j of order) {
    const m = new Float32Array(W * H), near = new Uint8Array(W * H)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (L[y * W + x] === j) {
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W && Y < H) near[Y * W + X] = 1 }
    }
    for (let p = 0; p < m.length; p++) {
      if (!near[p] || L[p] < 0) continue
      const mine = (q) => q === j || (q >= 0 && rank[q] > rank[j]), t = lab2[p] >= 0 ? mix[p] : 0
      m[p] = ((mine(L[p]) ? 1 - t : 0) + (t && mine(lab2[p]) ? t : 0)) * cov[p]
    }
    const d = contours(blur(m, W, H), W, H).map((l) => loopPath(l, err)).join('')
    if (d) parts.push(`<path fill="${hex(pal[j])}" d="${d}"/>`)
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" fill-rule="evenodd">${title ? `<title>${title.replace(/[<&]/g, '')}</title>` : ''}\n${parts.join('\n')}\n</svg>\n`
}
