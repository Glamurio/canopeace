"""Where animals sit and ivy climbs. Finds the trunk of every tree by its colour at the ground, everything else is crown.
Adds perch = {trunk: [x, y], crown: [x, y], bark: [x0, x1, top, base]} to src/data/catalog.json (source pixels).
Also applies FACE_SET, faces placed by hand. usage: python3 tools/perches.py  (after measure.py)"""
import json, colorsys
import cv2, numpy as np
from PIL import Image
FACE_SET = {'joshua-tree': dict(cx=255.7, cy=233, eyeSpan=80), 'moso-bamboo': dict(cx=255.6, cy=206, eyeSpan=62)}
PERCH_SET = {'joshua-tree': dict(trunk=[256, 340], bark=[228, 284, 260, 512]), 'black-mulberry': dict(trunk=[262, 425])}
C = json.load(open('src/data/catalog.json')); yy, xx = np.mgrid[0:512, 0:512]
def analyse(e):
    a = np.array(Image.open(f"public/art/bodies/{e['id']}.png").convert('RGBA')); al = a[..., 3] > 200; rgb = a[..., :3].astype(np.float32); lum = rgb.mean(2)
    hsv = cv2.cvtColor(a[..., :3], cv2.COLOR_RGB2HSV).astype(int); fill = al & (lum > 62)
    x0, y0, x1, y1 = e['bbox']; H, W = y1 - y0, x1 - x0; bx = e['baseX']
    band = fill & (yy > y1 - .2 * H) & (yy < y1 - .03 * H) & (abs(xx - bx) < max(16, .07 * W))
    if band.sum() < 40: band = fill & (yy > y1 - .3 * H) & (abs(xx - bx) < .15 * W)
    v = hsv[band]; key = v[:, 0] // 4; h = np.bincount(key).argmax() * 4 + 2; sat = np.median(v[key == h // 4, 1])
    dh = np.minimum(abs(hsv[..., 0] - h), 180 - abs(hsv[..., 0] - h)); T = fill & (dh < 9) & (abs(hsv[..., 1] - sat) < 75)
    n, lab = cv2.connectedComponents(cv2.morphologyEx(T.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3))), connectivity=8)
    near = np.unique(lab[band & (lab > 0)]); T = np.isin(lab, near[near > 0]) if len(near) else T
    rows = [(y, *np.nonzero(T[y] & (abs(xx[y] - bx) < .3 * W))[0][[0, -1]]) for y in range(y0, y1) if (T[y] & (abs(xx[y] - bx) < .3 * W)).sum() > 8]
    if not rows: rows = [(y, bx - 30, bx + 30) for y in range(int(y1 - .3 * H), y1)]
    top = min(r[0] for r in rows); top = max(top, y1 - .8 * H)
    faces = e['faces'] + (e.get('winter', {}).get('faces') or [])
    away = lambda x, y: min([np.hypot((x - f['cx']) / (f['eyeSpan'] * .75 + 40), (y - f['cy']) / (f['eyeSpan'] * .45 + 48)) for f in faces] + [1.2])
    best = None
    for y, l, r in rows:
        if y < top + 20 or y > y1 - 45 or r - l > .5 * W: continue
        for x in ((l + r) / 2, l + 12, r - 12):
            s = away(x, y) * 3 - abs(x - (l + r) / 2) / 60 - abs((y1 - y) / H - .3)
            if best is None or s > best[0]: best = (s, x, y)
    tr = best[1:] if best else (bx, y1 - .25 * H)
    crown = al & (yy < y1 - .32 * H) & ~T if (al & (yy < y1 - .32 * H) & ~T).sum() > .12 * al.sum() else al & (yy < y1 - .45 * H)
    d = np.minimum(cv2.distanceTransform(crown.astype(np.uint8), cv2.DIST_L2, 5) + cv2.distanceTransform(al.astype(np.uint8), cv2.DIST_L2, 5) * .5, 60)
    ys, xs = np.nonzero(crown[::6, ::6]); sc = [(d[y * 6, x * 6] / 40 + away(x * 6, y * 6) * 3 + (.4 if y * 6 < y1 - .5 * H else 0), x * 6, y * 6) for y, x in zip(ys, xs)]
    cr = max(sc)[1:] if sc else ((x0 + x1) / 2, y0 + .25 * H)
    low = [r for r in rows if y1 - .28 * H < r[0] < y1 - .04 * H and r[2] - r[1] < .6 * W] or rows
    l, r = np.median([q[1] for q in low]), np.median([q[2] for q in low])
    return dict(trunk=[round(float(v)) for v in tr], crown=[round(float(v)) for v in cr], bark=[round(float(l)), round(float(r)), round(float(top)), y1])
for e in C:
    if e['id'] in FACE_SET:
        e['faces'] = [dict(FACE_SET[e['id']])]; e['idle']['faceOffsetB'] = [[0, round((e['bbox'][3] - e['faces'][0]['cy']) * e['idle']['squash'], 2)]]
    if e.get('art') and e['role'] == 'entity': e['perch'] = {**analyse(e), **PERCH_SET.get(e['id'], {})}
json.dump(C, open('src/data/catalog.json', 'w'), indent=1)
