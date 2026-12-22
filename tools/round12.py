"""Round 12 art. Run inside the work folder: python3 round12.py <folder with the new art>
Cuts the drawn faces, places faces on plants that came without one and turns the aspen green.
The drawn (golden) aspen body is kept as out/bodies_drawn_aspen.png for public/art/alt."""
import sys, os, json, shutil, cv2, numpy as np
from lapfill import laplace_fill
B = 'out/bodies/'; A = json.load(open('out/face-anchors.json')); src = sys.argv[1]
if not os.path.exists(B + 'blackmangrove.png'): shutil.copy(B + 'mangrove.png', B + 'blackmangrove.png'); A['blackmangrove'] = A['mangrove']
# drawn faces: eyes, mouth, cheeks (source pixels) and where the game's face goes (x, y, eye distance, tilt)
F = {
 'Ficus_citrifolia': ([(162,166),(349,166),(256,179)], [(256,171,187)]), 'aspen': ([(194,83),(317,83),(256,109)], [(256,92,123)]),
 'bromeliad': ([(191,383),(320,383),(256,411),(173,417),(338,417)], [(256,395,129)]), 'butternuttree': ([(182,255),(315,254),(247,265)], [(249,258,132)]),
 'cacao': ([(201,444),(312,444),(257,452)], [(257,446,111)]), 'cattail': ([(272,148),(340,216),(300,188),(246,162),(326,243)], [(302,186,96,45)]),
 'ghostgum': ([(179,386),(333,386),(256,396)], [(256,390,154)]), 'lotus': ([(196,310),(316,310),(256,319)], [(256,313,120)]),
 'mangrove': ([(193,91),(318,91),(256,112),(45,237),(169,237),(107,246),(342,237),(466,237),(404,246)], [(256,98,125),(107,240,124),(404,240,124)]),
 'moss': ([(249,194),(383,193),(315,204),(231,224),(398,225)], [(316,201,134)]), 'pineappletree': ([(193,319),(318,319),(255,329)], [(256,322,125)]),
 'raisinbush': ([(190,324),(321,324),(255,335),(172,354),(339,353)], [(256,331,131)]), 'tumbleweed': ([(279,182),(372,274),(317,237),(254,200),(354,299)], [(319,234,175,45)]),
 'watercress': ([(268,380),(394,380),(331,389)], [(331,383,126)]), 'whitemangrove': ([(181,139),(330,139),(256,160),(176,174),(335,174)], [(256,148,149)]),
 'windmillpalm': ([(180,192),(330,192),(256,203),(176,215),(334,216)], [(256,198,150)])}
# no face in the drawing
PUT = {'agave': [(213,392,74)], 'bald-cypress': [(256,43,50)], 'breadfruittree': [(256,104,70)], 'hyparrhenia': [(256,337,84)], 'kapok': [(236,128,128)],
 'papaya': [(256,440,50)], 'spanishmoss': [(113,104,62),(418,290,56)], 'yuccatree': [(256,392,66)]}
face = lambda t: dict(cx=t[0], cy=t[1], eyeSpan=t[2], box=[t[0]-40, t[1]-20, t[0]+40, t[1]+20], **({'tilt': t[3]} if len(t) > 3 else {}))
for k, (spots, faces) in F.items():
    im = cv2.imread(f'{src}/{k}.png', cv2.IMREAD_UNCHANGED); b, g, r = (im[..., i].astype(int) for i in range(3))
    lum = im[..., :3].max(2).astype(int); a = im[..., 3] > 100; hole = np.zeros(a.shape, np.uint8)
    dark = (lum < 100) & a; pale = (im[..., :3].min(2) > 235) & a; pink = (r > 225) & (g < 175) & (b < 180) & (g > 110) & a
    lim = 14 if k == 'tumbleweed' else 24
    for m, big in ((dark, 4500), (pale, 4000), (pink, 3200)):
        if m is pink and k not in ('bromeliad', 'cattail', 'tumbleweed'): continue
        n, l, st, c = cv2.connectedComponentsWithStats(m.astype(np.uint8), connectivity=8)
        for i in range(1, n):
            if 60 < st[i, 4] < big and any(np.hypot(c[i][0] - x, c[i][1] - y) < lim for x, y in spots): hole[l == i] = 1
    hole = cv2.morphologyEx(cv2.dilate(hole, np.ones((9, 9), np.uint8)), cv2.MORPH_CLOSE, np.ones((21, 21), np.uint8)) > 0
    line = dark & ~hole; hole &= ~cv2.dilate(line.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
    cv2.imwrite(B + k + '.png', laplace_fill(im, hole & a, a & ~hole & ~cv2.dilate(line.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool))); A[k] = [face(t) for t in faces]
for k, faces in PUT.items(): shutil.copy(f'{src}/{k}.png', B + k + '.png'); A[k] = [face(t) for t in faces]
# aspen: summer green, the drawn gold stays for autumn
im = cv2.imread(B + 'aspen.png', cv2.IMREAD_UNCHANGED); cv2.imwrite('out/bodies_drawn_aspen.png', im)
f = im[..., :3].astype(float); m = (im[..., 3] > 0) & (f[..., 2] - f[..., 0] > 70)
t = np.clip((f[..., 1] - 205) / 14, 0, 1)[..., None]; new = np.array([101, 181, 111.]) * (1 - t) + np.array([138, 216, 151.]) * t
shade = np.clip(f.max(2) / 248, 0, 1)[..., None]; im[..., :3] = np.where(m[..., None], new * shade, f).astype(np.uint8); cv2.imwrite(B + 'aspen.png', im)
json.dump(A, open('out/face-anchors.json', 'w'), indent=1)
