"""Angry tools for plagues: finds the face on every tool picture and cursor, removes it and draws the angry one (from the dry tree) in its place.
in : public/art/tools/X.png and the big cursor sources   out: public/art/tools/angry/X.png, public/art/cursors/angry/X-2x.png"""
import sys, os, io, itertools
import numpy as np, cv2, cairosvg
from PIL import Image
sys.path.insert(0, 'tools')
from lapfill import laplace_fill
W = os.environ.get('WORK', '/home/claude/work/')
SVG = open('public/art/expressions/angry.svg').read()
def find(im):
    a = im[:, :, 3] > 200; dark = ((im[:, :, :3].astype(int).mean(2) < 75) & a).astype(np.uint8)
    n, lab, st, cen = cv2.connectedComponentsWithStats(dark, 8)
    s = (im.shape[0] / 512) ** 2
    c = [i for i in range(1, n) if 60 * s < st[i, 4] < 3500 * s and max(st[i, 2], st[i, 3]) < 75 * s ** .5]
    best = None
    for p, q in itertools.combinations(c, 2):
        ap, aq = st[p, 4], st[q, 4]
        if not .7 < ap / aq < 1.43: continue
        v = cen[q] - cen[p]; d = np.hypot(*v)
        if not 60 * s ** .5 < d < 190 * s ** .5: continue
        mid = (cen[p] + cen[q]) / 2
        for m in c:
            if m in (p, q): continue
            w = cen[m] - mid; along = abs(np.dot(w, v)) / d; across = abs((v[0]*w[1]-v[1]*w[0])) / d
            if along > .07 * d or across > .4 * d: continue
            sc = along / d + abs(1 - ap / aq) * .3 + across / d * .1
            if best is None or sc < best[0]: best = (sc, p, q, m)
    if best is None: return None
    _, p, q, m = best
    v = cen[q] - cen[p]; w = cen[m] - (cen[p] + cen[q]) / 2
    if (v[0]*w[1]-v[1]*w[0]) < 0: p, q = q, p                       # mouth must lie below the line from left eye to right eye
    return lab, (p, q, m), cen[p], cen[q]
def angry(im):
    r = find(im)
    if r is None: raise SystemExit('no face found')
    lab, ids, e1, e2 = r; k = max(3, round(im.shape[0] / 512 * 4))
    a = im[:, :, 3] > 10; fm = np.isin(lab, ids).astype(np.uint8); cv2.drawContours(fm, cv2.findContours(fm, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], -1, 1, -1)   # open mouths too
    hole = cv2.dilate(fm, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * k + 1,) * 2)).astype(bool) & a
    dark = (im[:, :, :3].astype(int).mean(2) < 110)
    out = Image.fromarray(cv2.cvtColor(laplace_fill(im, hole, a & ~hole & ~dark), cv2.COLOR_BGRA2RGBA))
    d = np.hypot(*(e2 - e1)); sc = d / 125 * 2; ang = np.degrees(np.arctan2(-(e2[1] - e1[1]), e2[0] - e1[0])); c = (e1 + e2) / 2
    f = Image.open(io.BytesIO(cairosvg.svg2png(bytestring=SVG.encode(), output_width=int(260 * sc), output_height=int(140 * sc)))).convert('RGBA').rotate(ang, Image.BICUBIC, expand=True)
    f = f.resize((f.width // 2, f.height // 2), Image.LANCZOS); L = Image.new('RGBA', out.size); L.paste(f, (round(c[0] - f.width / 2), round(c[1] - f.height / 2)))
    out.alpha_composite(L); return out
def load(p): return cv2.cvtColor(np.array(Image.open(p).convert('RGBA')), cv2.COLOR_RGBA2BGRA)
def shrink(im, size): return im.convert('RGBa').resize(size, Image.LANCZOS).convert('RGBA')
if __name__ == '__main__':
    os.makedirs('public/art/tools/angry', exist_ok=True); os.makedirs('public/art/cursors/angry', exist_ok=True)
    for n in ['axe', 'chainsaw', 'glove', 'trowel', 'watering-can', 'mulch']:
        shrink(angry(load(f'public/art/tools/{n}.png')), (256, 256)).save(f'public/art/tools/angry/{n}.png')
        print(n)
    # only tools that can be held during a plague need an angry cursor: the glove (the spray gun is always angry)
    g = Image.open('public/art/tools/angry/glove.png'); big = angry(load('public/art/tools/glove.png')).transpose(Image.FLIP_LEFT_RIGHT); big = big.crop(big.getbbox())
    o = Image.open('public/art/cursors/glove-2x.png'); shrink(big, o.size).save('public/art/cursors/angry/glove-2x.png')
