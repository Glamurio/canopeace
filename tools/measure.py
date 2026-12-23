"""After a picture in public/art/bodies is new or changed: draws its two idle frames and measures it for the catalog.
Names, biomes, texts and faces are edited by hand in src/data/catalog.json, this script never touches them.
usage: python3 tools/measure.py <id> [<id> ...]     then: python3 tools/perches.py, and save it once in the Palette tab"""
import json, sys
import cv2, numpy as np
PAD, SQUASH = 12, 0.028
C = json.load(open('src/data/catalog.json')); by = {e['id']: e for e in C}

def warp(im, base, sq, S=2):
    f = im.astype(np.float32); f[..., :3] *= f[..., 3:] / 255; N = im.shape[0]
    P = cv2.resize(f, (N * S, N * S), interpolation=cv2.INTER_CUBIC); yy, xx = np.mgrid[0:N * S, 0:N * S].astype(np.float32)
    P = cv2.remap(P, xx, ((base - (base - yy / S) / (1 - sq)) * S).astype(np.float32), cv2.INTER_LINEAR)
    f = np.clip(cv2.resize(P, (N, N), interpolation=cv2.INTER_AREA), 0, 255); a = f[..., 3:]
    return (np.concatenate([np.clip(np.where(a > .5, f[..., :3] * 255 / np.maximum(a, 1e-3), 0), 0, 255), a], 2) + .5).astype(np.uint8)

for k in sys.argv[1:]:
    e = by[k]; im = cv2.imread(f'public/art/bodies/{k}.png', cv2.IMREAD_UNCHANGED); assert im.shape == (512, 512, 4), (k, im.shape)
    A = im[..., 3]; ys, xs = np.nonzero(A > 0); e['bbox'] = [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1]
    ys, xs = np.nonzero(A > 40); y0, y1 = ys.min(), ys.max(); band = xs[ys >= max(y0, int(y1 - (y1 - y0) * .08))]; e['baseX'] = round(float(band.min() + band.max()) / 2, 1)
    big = cv2.copyMakeBorder(im, PAD, PAD, PAD, PAD, cv2.BORDER_CONSTANT, value=(0, 0, 0, 0)); base = int(np.nonzero((big[..., 3] > 20).any(1))[0].max())
    cv2.imwrite(f'public/art/idle/{k}.png', np.concatenate([warp(big, base, 0), warp(big, base, SQUASH)], 1))
    e['idle'] = dict(pad=PAD, frame=512 + 2 * PAD, faceOffsetB=[[0, round((base - f['cy'] - PAD) * SQUASH, 2)] for f in e.get('faces', [])], squash=SQUASH)
    if 'mist' in e:                                          # a clean spot in the crown for mistletoe
        m = (A > 200).astype(np.uint8); m[int(y0 + (y1 - y0) * .62):] = 0; yy, xx = np.mgrid[0:512, 0:512]
        for f in e['faces']: m[((xx - f['cx']) / 1.25) ** 2 + ((yy - f['cy']) / .9) ** 2 < (f['eyeSpan'] * .75) ** 2] = 0
        d = cv2.distanceTransform(m, cv2.DIST_L2, 5); y, x = np.unravel_index(d.argmax(), d.shape); e['mist'] = [int(x), int(y), round(float(d[y, x]), 1)]
    print(k, e['bbox'], e['baseX'])
json.dump(C, open('src/data/catalog.json', 'w'), indent=1)
