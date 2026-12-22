"""Round 10 animals: rats, slugs, moths, grubs, eggs, goose, jay, woodpecker, starling, cat, hive, bees and ivy.
Reads assets/friends, assets/pests, assets/weeds. Writes public/art/bugs (two frames per sheet, sizes in bugs.json),
public/art/friends (name.png, name-2.png, name-fly.png, name-fly2.png) and public/art/weeds."""
import io, json
import cairosvg, cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
F, P, B, O = 'assets/friends/', 'assets/pests/', 'public/art/bugs/', 'public/art/friends/'
def load(p): return Image.open(p).convert('RGBA')
def svg(body, w=512, h=512): return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">{body}</svg>'.encode(), output_width=w, output_height=h))).convert('RGBA')
def fit(im, w, h): return im.convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA')
def pad(im, l, t, r, b): o = Image.new('RGBA', (im.width + l + r, im.height + t + b)); o.paste(im, (l, t)); return o
def poly(pts, size):                                        # soft mask
    m = Image.new('L', (size[0] * 4, size[1] * 4)); ImageDraw.Draw(m).polygon([(x * 4, y * 4) for x, y in pts], fill=255); return m.resize(size, Image.LANCZOS)
def cut(im, m): a = np.array(im); a[..., 3] = (a[..., 3].astype(int) * np.array(m) // 255); return Image.fromarray(a)
def drop(im, m): return cut(im, Image.eval(m, lambda v: 255 - v))
def over(*l): o = Image.new('RGBA', l[0].size); [o.alpha_composite(i) for i in l]; return o
def tidy(im, least=900):                                    # no stray pixels
    a = np.array(im); n, lab, st, _ = cv2.connectedComponentsWithStats((a[..., 3] > 30).astype(np.uint8), connectivity=8)
    for i in range(1, n):
        if st[i, 4] < least: a[lab == i] = 0
    return Image.fromarray(a)
def turn(im, a): return pad(im, 60, 60, 60, 60).rotate(a, Image.BICUBIC)
def squash(im, y, k):                                       # flatten towards the line y
    h = max(1, round(im.height * k)); s = fit(im, im.width, h); o = Image.new('RGBA', im.size); o.paste(s, (0, round(y - y * k))); return o
def box(frames): b = [f.getbbox() for f in frames]; return min(x[0] for x in b), min(x[1] for x in b), max(x[2] for x in b), max(x[3] for x in b)
meta = json.load(open(B + 'bugs.json'))
def sheet(name, frames, size, icon=None):
    b = box(frames); frames = [f.crop(b) for f in frames]; w, h = frames[0].size; k = size / max(w, h); W, H = round(w * k), round(h * k)
    o = Image.new('RGBA', (W * 2, H)); [o.paste(fit(f, W, H), (i * W, 0)) for i, f in enumerate(frames)]; o.save(B + name + '.png'); meta[name] = [W, H]
    i = icon or frames[0]; i = i.crop(i.getbbox()); k = 200 / max(i.size); fit(i, round(i.width * k), round(i.height * k)).save(B + name + '-icon.png')
def friend(names, frames, size=304):
    b = box(frames); frames = [f.crop(b) for f in frames]; k = size / max(frames[0].size)
    for n, f in zip(names, frames): pad(fit(f, round(f.width * k), round(f.height * k)), 4, 4, 4, 4).save(O + n + '.png')
L = 'stroke="#000" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"'

# ---- pests ----
for n in ('rat', 'desertrat'): r = load(P + n + '.png'); sheet(n, [turn(r, 5), turn(r, -6)], 200, r)
g = load(P + 'grub.png'); sheet('grub', [turn(g, 9), turn(g, -9)], 150, g)
SHAPE = 'M14 100 C10 70 64 70 68 108 C70 150 90 182 126 182 C162 182 180 150 182 108 C186 70 240 70 236 104 C230 140 208 160 208 208 C208 268 236 300 292 320 C360 344 446 346 492 398 C508 422 492 436 470 436 H160 C90 436 44 380 44 310 V200 C44 160 14 130 14 100Z'
def slug(dx):                                               # the snail without its house, tail stretched on the second frame
    s = SHAPE if not dx else SHAPE.replace('446 346 492 398 C508 422 492 436 470 436', '410 344 452 396 C466 420 452 436 430 436').replace('292 320', '284 312')
    return svg(f'<defs><clipPath id="c"><path d="{s}"/></clipPath></defs><path d="{s}" fill="#ff9a5c"/><g clip-path="url(#c)"><path d="M122 180 C100 300 170 420 300 440 H512 V60 H122Z" fill="#ffb78c"/></g><path d="{s}" fill="none" {L}/><path d="M66 212 l26 9 M186 212 l-26 9 M78 232v14 M174 232v14 M104 268 q22 -22 44 0" fill="none" {L}/>')
sheet('slug', [slug(0), slug(1)], 200)
m = load(P + 'moth.png'); w = poly([(170, 260), (186, 196), (207, 158), (224, 108), (252, 46), (292, 0), (512, 0), (512, 185), (472, 228), (396, 264), (380, 246), (300, 262), (220, 266)], m.size)
wings, body = cut(m, w), drop(m, w); a_ = np.array(body); a_[:250][np.array(w.filter(ImageFilter.MaxFilter(7)))[:250] > 0] = 0; body = Image.fromarray(a_); sheet('moth', [over(body, wings), over(body, squash(wings, 262, .42))], 210, m)
EGG = ''.join(f'<ellipse cx="{x}" cy="{y}" rx="52" ry="62" fill="#fffbe9" {L}/><path d="M{x-20} {y-22} q8 -16 22 -18" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"/><circle cx="{x+8}" cy="{y+14}" r="12" fill="#e8b27a"/>' for x, y in ((100, 100), (210, 90), (155, 190), (265, 185)))
e = svg(EGG, 340, 270); sheet('egg', [e, squash(e, 270, .9)], 130)

# ---- birds that need feet: the pelican's ----
pel = load(F + 'pelican.png'); feet = pel.crop((132, 412, 372, 512))
def stand(im, x, y, k):                                     # y = where the legs disappear behind the body
    f = fit(feet, round(feet.width * k), round(feet.height * k)); o = Image.new('RGBA', (im.width, 640)); o.paste(f, (x, y)); o.alpha_composite(im); return o
goose = stand(load(F + 'goose.png'), 78, 488, 1.0); friend(['goose', 'goose-2'], [turn(goose, 4), turn(goose, -5)])
jay = stand(load(F + 'jay.png'), 110, 462, .9); friend(['jay', 'jay-2'], [turn(jay, 3), turn(jay, -6)])
cat = load(F + 'cat.png'); friend(['cat', 'cat-2'], [turn(cat, 4), turn(cat, -5)])
friend(['hive'], [load(F + 'hive.png')])
b = load(F + 'bee.png'); w = poly([(224, 0), (512, 0), (512, 215), (397, 215), (385, 196), (350, 180), (310, 168), (290, 163), (262, 138), (243, 100), (222, 88)], b.size)
wings, body = cut(b, w), drop(b, w); friend(['bee', 'bee-2'], [over(body, wings), over(body, squash(wings, 180, .5))], 200)

def wing(x, y, a, s, c1, c2):                               # a spread wing, shoulder at x y
    return f'<g transform="translate({x} {y}) rotate({a}) scale({s})"><path d="M-46 14 C-70 -70 -84 -170 -40 -262 C-26 -276 -12 -262 -4 -238 C8 -262 28 -258 34 -226 C48 -244 66 -230 66 -196 C82 -204 92 -186 88 -152 C84 -90 70 -30 44 16 C20 40 -26 40 -46 14Z" fill="{c1}" {L}/><path d="M-22 0 C-40 -60 -44 -110 -34 -160" fill="none" stroke="{c2}" stroke-width="22" stroke-linecap="round"/></g>'
def fly(body, x, y, s, c1, c2, back):                       # wings up, wings down
    big = pad(body, 100, 180, 60, 120); X, Y = x + 100, y + 180; W, H = big.size
    return [over(svg(wing(X + 46, Y - 6, 22, s, back, c2), W, H), big, svg(wing(X, Y, -14, s, c1, c2), W, H)),
            over(svg(wing(X + 46, Y - 6, 128, s * .8, back, c2), W, H), big, svg(wing(X, Y, -138, s, c1, c2), W, H))]
s = load(F + 'starling.png'); friend(['starling', 'starling-2'], [turn(s, 0), turn(s, -10)])
bare = drop(s, poly([(0, 330), (60, 300), (130, 170), (200, 160), (222, 200), (262, 222), (275, 260), (240, 340), (160, 366), (120, 404), (0, 404)], s.size))
bare = drop(bare, poly([(140, 430), (300, 430), (300, 512), (140, 512)], s.size))           # legs tucked in
patch = svg(f'<path d="M212 172 C150 190 108 262 100 330 C96 372 104 400 118 424 L250 424 L292 224 C250 224 226 204 212 172Z" fill="#5c778f"/><path d="M208 172 C150 190 108 262 100 330 C96 372 100 400 110 420 M14 446 C24 420 40 404 62 402 C84 402 96 400 110 396" fill="none" {L}/>')
bare = tidy(bare, 2500)
f = fly(over(patch, bare), 208, 268, .95, '#40505f', '#566b80', '#35424f'); friend(['starling-fly', 'starling-fly2'], f, 340)
w = load(F + 'woodpecker.png'); friend(['woodpecker-icon'], [w])
claw = poly([(230, 288), (262, 288), (285, 262), (312, 254), (326, 262), (331, 283), (320, 300), (306, 306), (320, 316), (331, 337), (327, 354), (312, 362), (304, 372), (304, 384), (315, 400), (312, 418), (299, 430), (283, 424), (266, 402), (230, 404)], w.size)
keep = Image.fromarray(np.maximum.reduce([np.array(claw), np.array(poly([(0, 0), (237, 0), (237, 512), (0, 512)], w.size)), np.array(poly([(230, 60), (300, 130), (340, 170), (342, 214), (285, 226), (262, 262), (255, 290), (230, 290)], w.size))]))
bird = cut(w, keep); a = np.array(bird).astype(int); rgb = a[..., :3]
trunk = (rgb[..., 0] > 195) & (rgb[..., 1] > 110) & (rgb[..., 1] < 190) & (rgb[..., 2] < 150) & (np.arange(512)[None] > 236)
trunk &= np.arange(512)[:, None] > 226
trunk = cv2.dilate(trunk.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
a[..., 3][trunk & (np.arange(512)[None] > 236)] = 0; bird = tidy(Image.fromarray(a.astype(np.uint8))); friend(['woodpecker', 'woodpecker-2'], [turn(bird, 0), turn(bird, -9)])
bare = drop(bird, poly([(40, 300), (75, 268), (110, 258), (190, 262), (215, 310), (180, 400), (150, 432), (130, 460), (60, 490), (40, 470)], bird.size))
bare = drop(bare, poly([(243, 280), (340, 246), (340, 436), (250, 410)], bird.size))
patch = svg(f'<path d="M122 262 C98 320 112 400 166 424 L214 414 L214 240 L140 240Z" fill="#6c7c8d"/><path d="M122 262 C98 320 112 400 166 424" fill="none" {L}/>')
bare = tidy(bare, 2500)
f = fly(over(patch, bare), 158, 318, .8, '#f0eefc', '#ffffff', '#cfcdf0'); friend(['woodpecker-fly', 'woodpecker-fly2'], f, 340)

# ---- ivy: the picture for the lexicon, and single strands that climb a trunk ----
iv = load('assets/weeds/ivy.png'); iv.save('public/art/weeds/ivy.png'); A = np.array(iv)
n, lab, st, _ = cv2.connectedComponentsWithStats((A[..., 3] > 20).astype(np.uint8), connectivity=8)
big = sorted([i for i in range(1, n) if st[i, 4] > 3000], key=lambda i: st[i, 0]); print('ivy strands', [st[i].tolist() for i in big])
for name, i in (('ivy-l', big[0]), ('ivy-r', big[-1])):
    x, y, ww, hh, _ = st[i]; c = A.copy(); c[lab != i] = 0; Image.fromarray(c).crop((x, y, x + ww, y + hh)).save(f'public/art/weeds/{name}.png')
json.dump(meta, open(B + 'bugs.json', 'w')); print(meta)
