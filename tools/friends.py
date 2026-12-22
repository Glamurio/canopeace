"""Friend sprites: assets/friends/*.png -> public/art/friends/*.png (cropped, 320 px).
Staggle hangs head down like the others, so the whole beetle is turned and his face is turned back upright."""
import sys, os
import numpy as np
from PIL import Image, ImageFilter
SRC, OUT = 'assets/friends/', 'public/art/friends/'

def staggle(im):
    a = np.array(im).astype(np.float32)
    x0, y0, x1, y1 = 345, 395, 680, 510                     # eyes, mouth and cheeks
    reg = a[y0:y1, x0:x1].copy(); rgb = reg[..., :3]
    lum = rgb.mean(2); sat = rgb.max(2) - rgb.min(2)
    feat = (lum < 70) | ((lum > 170) & (sat < 90))
    feat = np.array(Image.fromarray((feat * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))) > 0
    # skin under the face: repeat each row's nearest clean pixels
    skin = rgb.copy()
    for y in range(reg.shape[0]):
        ok = np.flatnonzero(~feat[y])
        if len(ok) < 5: continue
        for c in range(3): skin[y, :, c] = np.interp(np.arange(reg.shape[1]), ok, rgb[y, ok, c])
    # coverage of the features, so their soft edges survive
    def cover(target, sel):
        d = skin - target; den = (d * d).sum(2) + 1e-3
        return np.clip(((skin - rgb) * d).sum(2) / den, 0, 1) * sel
    near = lambda m: np.array(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7))) > 0
    white = near((lum > 200) & (sat < 60)); black = near(lum < 50)
    aw = cover(np.array([255., 255, 255]), white & ~near(lum < 25)); ab = cover(np.array([0., 0, 0]), black & (lum < 120))
    aw = np.maximum(aw, ((lum > 200) & (sat < 60)).astype(np.float32))
    ys, xs = np.nonzero(feat); cy, cx = (ys.min() + ys.max()) / 2, (xs.min() + xs.max()) / 2
    def turn(m):
        o = np.zeros_like(m); yy, xx = np.nonzero(m > 0.004)
        ty, tx = np.round(2 * cy - yy).astype(int), np.round(2 * cx - xx).astype(int)
        k = (ty >= 0) & (ty < m.shape[0]) & (tx >= 0) & (tx < m.shape[1]); o[ty[k], tx[k]] = m[yy[k], xx[k]]; return o
    out = skin
    for m, col in ((turn(aw), 255.), (turn(ab), 0.)): out = out * (1 - m[..., None]) + col * m[..., None]
    a[y0:y1, x0:x1, :3] = out
    return Image.fromarray(a.astype(np.uint8), 'RGBA').rotate(180)

ONLY = ('anton', 'arachne', 'cady', 'lousel', 'staggle', 'wormy')      # the others are made by bugs.py and critters.py
for f in [n + '.png' for n in ONLY]:
    im = Image.open(SRC + f).convert('RGBA'); n = f[:-4]
    if n == 'staggle': im = staggle(im)
    im = im.crop(im.getbbox()); k = 304 / max(im.size)
    im = im.convert('RGBa').resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).convert('RGBA')
    o = Image.new('RGBA', (im.width + 8, im.height + 8)); o.paste(im, (4, 4)); o.save(OUT + f); print(n, o.size)
