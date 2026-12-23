"""Round 13 art. Run inside the work folder: python3 round13.py <folder with the new art>"""
import sys, json, shutil, cv2, numpy as np
from lapfill import laplace_fill
B = 'out/bodies/'; A = json.load(open('out/face-anchors.json')); src = sys.argv[1]
rd = lambda k: (lambda im: im if im.shape[0] == 512 else cv2.resize(im, (512, 512), interpolation=cv2.INTER_AREA))(cv2.imread(f'{src}/{k}.png', cv2.IMREAD_UNCHANGED))
face = lambda x, y, s: [dict(cx=x, cy=y, eyeSpan=s, box=[x - 40, y - 20, x + 40, y + 20])]
# drawn faces: eyes, mouth, cheeks, and where the game's face goes
F = {'camphorbush': ([(203,429),(308,429),(256,438),(196,455),(315,455)], face(256, 434, 105)), 'rainbow_eucalyptus': ([(192,124),(320,124),(256,132)], face(256, 128, 128)),
     'riverbushwillow': ([(193,94),(318,94),(256,104)], face(256, 91, 120)), 'yuccatree': ([(209,368),(302,368),(256,375)], face(256, 372, 93))}
for k, (spots, fc) in F.items():
    im = rd(k); c3 = im[..., :3].astype(int); a = im[..., 3] > 100; dark = (c3.max(2) < 100) & a; hole = np.zeros(a.shape, np.uint8)
    pale = (c3.min(2) > 205) & (c3[..., 2] > 245) & a & (np.mgrid[0:512, 0:512][0] > 400)
    for m, big in ((dark, 2600), (pale, 4000)):
        n, l, st, c = cv2.connectedComponentsWithStats(m.astype(np.uint8), connectivity=8)
        for i in range(1, n):
            if 60 < st[i, 4] < big and any(np.hypot(c[i][0] - x, c[i][1] - y) < 16 for x, y in spots): hole[l == i] = 1
    hole = cv2.morphologyEx(cv2.dilate(hole, np.ones((9, 9), np.uint8)), cv2.MORPH_CLOSE, np.ones((21, 21), np.uint8)) > 0
    ln = dark & ~hole; hole &= ~cv2.dilate(ln.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
    cv2.imwrite(B + k + '.png', laplace_fill(im, hole & a, a & ~hole & ~cv2.dilate(ln.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool))); A[k] = fc
# sweetbay magnolia: new drawing with a gap in the middle line for the face
cv2.imwrite(B + 'tree5.png', rd('tree5')); A['tree5'] = face(257, 401, 82)
# cinnamon: young leaves are red, so the top one is red and the next two are on their way to green
im = rd('cinnamon'); hsv = cv2.cvtColor(im[..., :3], cv2.COLOR_BGR2HSV).astype(int); yy = np.mgrid[0:512, 0:512][0]; f = im[..., :3].astype(float)
leaf = (im[..., 3] > 0) & (hsv[..., 0] > 60) & (hsv[..., 0] < 95) & (hsv[..., 1] > 120)
v = np.clip((f.max(2) - 172) / 32, 0, 1)[..., None]; edge = np.clip(f.max(2) / 176, 0, 1)[..., None]
for m, lo, hi in ((leaf & (yy < 140) & (abs(np.mgrid[0:512, 0:512][1] - 256) < 64), (66, 62, 214), (92, 92, 250)), (leaf & (yy < 225) & (abs(np.mgrid[0:512, 0:512][1] - 256) >= 64), (74, 104, 226), (104, 146, 255))):
    im[..., :3] = np.where(m[..., None], (np.array(lo) * (1 - v) + np.array(hi) * v) * edge, im[..., :3]).astype(np.uint8)
cv2.imwrite(B + 'cinnamon.png', im); A['cinnamon'] = face(256, 446, 62)
A['hyparrhenia'] = face(256, 412, 96)                  # on the ground patch
json.dump(A, open('out/face-anchors.json', 'w'), indent=1)
