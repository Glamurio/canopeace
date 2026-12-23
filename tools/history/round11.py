"""Round 11 art. Run inside the work folder (needs out/bodies, out/face-anchors.json).
 step 1  python3 round11.py fix <new art folder>   cuts the faces of the new cacti, adds berries, removes loose blossoms
 step 2  python3 round11.py green                  deciduous trees that were drawn in autumn or in bloom turn green
Between the two, the drawn colours are saved as public/art/alt/<id>.png (autumn or bloom sheet)."""
import sys, io, json, cv2, numpy as np, cairosvg
from PIL import Image
from lapfill import laplace_fill
B = 'out/bodies/'
def rd(k): return cv2.imread(B + k + '.png', cv2.IMREAD_UNCHANGED)
def wr(k, im): cv2.imwrite(B + k + '.png', im)
A = json.load(open('out/face-anchors.json'))
# where the drawn faces are: eyes, mouth, cheeks (source pixels), and where the game's face goes
NEW = {
 'angelswings': ([(234, 170), (444, 170), (339, 180)], (339, 178, 104)), 'bonkerhedgehog': ([(193, 219), (319, 219), (256, 229)], (256, 224, 126)),
 'desertgemopuntia': ([(193, 426), (319, 426), (256, 435), (177, 453), (335, 453)], (256, 432, 126)), 'opuntia_austrina': ([(170, 321), (269, 321), (219, 334), (168, 342), (271, 342)], (219, 328, 99)),
 'organpipe': ([(177, 194), (301, 194), (239, 209), (173, 221), (305, 221)], (239, 204, 124)), 'polkadotcactus': ([(175, 194), (336, 194), (256, 202)], (256, 198, 161)),
 'pricklypear': ([(195, 335), (318, 335), (256, 359), (177, 367), (335, 367)], (256, 346, 120)), 'venusflytrap': ([(304, 191), (407, 123), (366, 176)], (362, 160, 96))}
def fix(src):
    for k, (spots, (cx, cy, span)) in NEW.items():
        im = cv2.imread(f'{src}/{k}.png', cv2.IMREAD_UNCHANGED)
        if k == 'polkadotcactus': im[190:216, 232:280, :3] = im[203, 226, :3]   # this mouth sits on one flat colour
        lum = im[..., :3].astype(int).mean(2); a = im[..., 3] > 100
        dark = (lum < 100) & a; white = (im[..., :3].min(2) > 235) & a; hole = np.zeros(a.shape, np.uint8)
        for m, big in ((dark, 3200), (white, 6000)):
            n, l, st, c = cv2.connectedComponentsWithStats(m.astype(np.uint8), connectivity=8)
            for i in range(1, n):
                if st[i, 4] < big and any(np.hypot(c[i][0] - x, c[i][1] - y) < 34 for x, y in spots): hole[l == i] = 1
        hole = cv2.morphologyEx(cv2.dilate(hole, np.ones((9, 9), np.uint8)), cv2.MORPH_CLOSE, np.ones((21, 21), np.uint8)) > 0
        hole &= ~cv2.dilate((dark & ~hole).astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
        wr(k, laplace_fill(im, hole & a, a & ~hole & ~cv2.dilate((dark & ~hole).astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool)))
        A[k] = [dict(cx=cx, cy=cy, eyeSpan=span, box=[cx - 40, cy - 20, cx + 40, cy + 20])]
    im = rd('sakura_14950958'); n, l, st, _ = cv2.connectedComponentsWithStats((im[..., 3] > 30).astype(np.uint8), connectivity=8)
    main = 1 + np.argmax(st[1:, 4]); im[l != main] = 0; wr('sakura_14950958', im); print('sakura parts removed', n - 2)
    berries('tree_2036009', 'rowan', 6, 30, 7); berries('tree7', 'mulberry', 9, 21, 3); berries('tree4', 'strawberry', 6, 32, 5)
    json.dump(A, open('out/face-anchors.json', 'w'), indent=1)
def art(kind, x, y, i):
    s = 'stroke="#000" stroke-width="11" stroke-linejoin="round"'
    if kind == 'mulberry': return f'<circle cx="{x}" cy="{y}" r="16" fill="{("#74459a", "#53307a")[i % 2]}" stroke="#000" stroke-width="10"/>'
    if kind == 'rowan':
        p = [(-12, 7), (12, 7), (0, -12)]
        return ''.join(f'<circle cx="{x+a}" cy="{y+b}" r="12" fill="#000" stroke="#000" stroke-width="10"/>' for a, b in p) + ''.join(f'<circle cx="{x+a}" cy="{y+b}" r="9.5" fill="{("#ff5a5f", "#f2404a")[j % 2]}"/>' for j, (a, b) in enumerate(p))
    return (f'<path d="M{x} {y+27} C{x-13} {y+20} {x-25} {y+4} {x-21} {y-10} C{x-16} {y-20} {x+16} {y-20} {x+21} {y-10} C{x+25} {y+4} {x+13} {y+20} {x} {y+27}Z" fill="#ff5a5f" {s}/>'
            f'<path d="M{x-17} {y-15} L{x-7} {y-9} L{x} {y-15} L{x+7} {y-9} L{x+17} {y-15} L{x} {y-24}Z" fill="#8fe07a" stroke="#000" stroke-width="7" stroke-linejoin="round"/>'
            f'<g fill="#fff3c4"><circle cx="{x-8}" cy="{y+3}" r="2.6"/><circle cx="{x+8}" cy="{y+3}" r="2.6"/><circle cx="{x}" cy="{y+13}" r="2.6"/></g>')
def berries(k, kind, n, r, seed):
    im = rd(k); hsv = cv2.cvtColor(im[..., :3], cv2.COLOR_BGR2HSV); leaf = ((im[..., 3] > 200) & (hsv[..., 0] > 32) & (hsv[..., 0] < 95) & (hsv[..., 1] > 40)).astype(np.uint8)
    yy, xx = np.mgrid[0:512, 0:512]
    for f in A[k]: leaf[(abs(xx - f['cx']) < f['eyeSpan'] * .72 + r * .5) & (abs(yy - f['cy']) < f['eyeSpan'] * .34 + r * .7)] = 0
    leaf[0] = leaf[-1] = 0; d = cv2.distanceTransform(leaf, cv2.DIST_L2, 5); ok = d > r + 3; pts = []; rng = np.random.default_rng(seed); ys, xs = np.nonzero(ok)
    for _ in range(n):                                       # as far apart as possible
        c = rng.choice(len(xs), min(900, len(xs)), replace=False); far = [min([np.hypot(xs[i] - x, ys[i] - y) for x, y in pts] + [220 + rng.random()]) for i in c]; b = c[int(np.argmax(far))]
        if max(far) < 2.1 * r: break
        pts.append((int(xs[b]), int(ys[b])))
    g = cairosvg.svg2png(bytestring=('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">' + ''.join(art(kind, x, y, i) for i, (x, y) in enumerate(pts)) + '</svg>').encode(), output_width=512, output_height=512)
    o = Image.fromarray(cv2.cvtColor(im, cv2.COLOR_BGRA2RGBA)); o.alpha_composite(Image.open(io.BytesIO(g)).convert('RGBA')); wr(k, cv2.cvtColor(np.array(o), cv2.COLOR_RGBA2BGRA)); print(kind, len(pts))
# id: list of (hue from, hue to, least saturation, shade, light, lowest row)
P = [(330, 360, .12), (0, 6, .12)]
GREEN = {
 'bitternut-hickory_7160227': [(34, 56, .3, '#5fb865', '#92d88a')], 'honey-locust_7160090': [(34, 56, .3, '#8cc63f', '#b9df68')], 'tree_1662720': [(345, 372, .4, '#2fae66', '#66d08a')],
 'tree_1662753': [(345, 375, .55, '#4aa858', '#80cf78')], 'cherry-blossom_7160065': [(325, 372, .1, '#7cc65f', '#c6ecaa')], 'sakura_14950958': [(325, 372, .1, '#4fae62', '#a9e3a4')],
 'wisteria_7160176': [(225, 275, .08, '#5dbb7d', '#97dba8')], 'tree_5415090': [(27, 48, .4, '#58b05a', '#90d283')], 'pine_2069275': [(31, 50, .4, '#5fa85c', '#8bcb7f')],
 'tree_9113212': [(200, 290, 0, '#4fb07a', '#a5e6bf')], 'jacaranda_7160062': [(225, 275, .08, '#52b585', '#90dcb0')], 'peacock_7160193': [(345, 378, .45, '#6cbf4f', '#a3dd7d')],
 'tree_7284239': [(285, 345, .08, '#45b37a', '#84d6a5')], 'tree_1662762': [(33, 60, .35, '#83c653', '#bde58a')], 'almond': [(325, 372, .1, '#7fbf6a', '#aedd96')],
 'pine3': [(0, 360, 0, '#4a9468', '#a9dcb4', 393)], 'tree_6248040': [(215, 275, 0, '#a9ecd6', '#c4f5e4')]}
def green():
    h2 = lambda h: np.array([int(h[i:i + 2], 16) for i in (5, 3, 1)], float)
    for k, rules in GREEN.items():
        im = rd(k); f = im[..., :3].astype(float) / 255; mx, mn = f.max(2), f.min(2); L = (mx + mn) / 2; d = mx - mn; S = np.where(d > 0, d / np.maximum(1e-6, 1 - abs(2 * L - 1)), 0)
        b, g, r = f[..., 0], f[..., 1], f[..., 2]; dd = np.maximum(d, 1e-6)
        H = np.where(mx == r, ((g - b) / dd) % 6, np.where(mx == g, (b - r) / dd + 2, (r - g) / dd + 4)) * 60
        yy = np.mgrid[0:512, 0:512][0]
        for u in rules:
            lo, hi, s, dark, light = u[:5]; low = u[5] if len(u) > 5 else 512
            m = (im[..., 3] > 0) & (L > .33) & (S >= s) & (((H >= lo) & (H <= hi)) | (H + 360 <= hi)) & (yy < low)
            if k in ('tree_9113212', 'tree_6248040'): m |= (im[..., 3] > 0) & (L > .93)
            if k == 'sakura_14950958': m &= r > .87                   # the trunk is pink too, but duller
            if k == 'pine3': m = (im[..., 3] > 0) & (L > .28) & (yy < low)
            core = m & (im[..., 3] > 250); a, z = np.percentile(L[core], [4, 96]); t = np.clip((L - a) / max(.02, z - a), 0, 1)[..., None]
            new = h2(dark) * (1 - t) + h2(light) * t; edge = np.clip((L - .02) / max(.05, a - .02), 0, 1)[..., None]   # soft edge next to the outline
            out = np.where(L[..., None] < a, new * edge, new); im[..., :3] = np.where(m[..., None], out, im[..., :3]).astype(np.uint8)
        wr(k, im)
def ginkgo():                                               # its trunk is hidden behind the tiers, so the bare tree is drawn
    t = 'M196 500 C214 440 222 380 226 300 L236 70 C238 48 272 48 274 70 L286 300 C290 380 298 440 316 500Z'
    b = [(256, 330, 150, 262), (256, 300, 366, 228), (256, 220, 170, 160), (256, 190, 340, 128)]
    line = lambda w, c: ''.join(f'<path d="M{x} {y} L{u} {v} M{(x+2*u)/3} {(y+2*v)/3} L{(x+2*u)/3+(12 if u>x else -12)} {(y+2*v)/3-46}" stroke="{c}" stroke-width="{w}" stroke-linecap="round" fill="none"/>' for x, y, u, v in b)
    g = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">{line(38, "#000")}<path d="{t}" fill="#db8853" stroke="#000" stroke-width="15" stroke-linejoin="round"/>{line(16, "#db8853")}<path d="M206 492 C222 440 232 380 236 300 L244 90 L254 90 C252 260 250 400 236 492Z" fill="#c56d33"/></svg>'
    Image.open(io.BytesIO(cairosvg.svg2png(bytestring=g.encode(), output_width=512, output_height=512))).save('out_w/bodies/tree_1662762.png')
    w = json.load(open('out_w/face-anchors.json')); w['tree_1662762'] = [dict(cx=257, cy=398, eyeSpan=58, box=[230, 380, 284, 410])]; json.dump(w, open('out_w/face-anchors.json', 'w'), indent=1)
    m = json.load(open('out_w/mist.json')); m['tree_1662762'] = [340, 134, 14]; json.dump(m, open('out_w/mist.json', 'w'))
if sys.argv[1] == 'ginkgo': ginkgo()
if sys.argv[1] == 'fix': fix(sys.argv[2])
if sys.argv[1] == 'green': green()
