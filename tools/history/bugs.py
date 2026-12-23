"""Pests, Butters and the spray gun. Two frames each in one sheet: public/art/bugs/*.png (frame size in bugs.json)."""
import io, json, os
import cairosvg
from PIL import Image
OUT = 'public/art/bugs/'; os.makedirs(OUT, exist_ok=True)
S = 'assets/pests/'
def svg(body, w, h, vb): return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{body}</svg>'.encode(), output_width=w, output_height=h))).convert('RGBA')
def fit(im, w, h): return im.convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA')
meta = {}
def sheet(name, frames, size):
    w, h = frames[0].size; k = size / max(w, h); W, H = round(w * k), round(h * k)
    o = Image.new('RGBA', (W * 2, H))
    for i, f in enumerate(frames): o.paste(fit(f, W, H), (i * W, 0))
    o.save(OUT + name + '.png'); meta[name] = [W, H]
P = 'stroke="#000" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"'
# locust: one pair of wings, up and down
loc = Image.open(S + 'locust.png').convert('RGBA')
def wing(rot, back):
    c = '#dff3fb' if back else '#f4fbff'; d = '#bfe3f2' if back else '#d5edf7'
    return f'''<g transform="translate(300 318) rotate({rot})"><path d="M0 0 C-58 -62 -70 -190 -6 -248 C44 -262 84 -196 70 -118 C62 -66 34 -20 0 0Z" fill="{c}" {P}/><path d="M6 -40 C-10 -100 -14 -160 8 -205" stroke="{d}" stroke-width="13" stroke-linecap="round" fill="none"/></g>'''
fr = []
for a, b in ((8, 48), (72, 112)):
    base = Image.new('RGBA', (640, 680)); base.alpha_composite(svg(wing(a, True), 640, 680, '0 0 640 680')); base.alpha_composite(loc, (20, 150)); base.alpha_composite(svg(wing(b, False), 640, 680, '0 0 640 680')); fr.append(base)
sheet('locust', fr, 200)
# termite: legs swing by leaning the body, so it scurries
t = Image.open(S + 'termite.png').convert('RGBA'); big = Image.new('RGBA', (600, 600)); big.paste(t, (44, 44))
sheet('termite', [big, big.rotate(-7, Image.BICUBIC)], 180)
# aphid: turned upright (head up), second frame leans the other way
a = Image.open(S + 'aphid.png').convert('RGBA'); big = Image.new('RGBA', (640, 640)); big.paste(a, (64, 64))
sheet('aphid', [big.rotate(20, Image.BICUBIC), big.rotate(34, Image.BICUBIC)], 170)
# Butters: turned upright; wings fold on the second frame
b = Image.open('assets/friends/butters.png').convert('RGBA'); big = Image.new('RGBA', (760, 760)); big.paste(b, (124, 124)); up = big.rotate(38, Image.BICUBIC); up = up.crop(up.getbbox())
w, h = up.size; nar = up.convert('RGBa').resize((round(w * .62), h), Image.LANCZOS).convert('RGBA'); f2 = Image.new('RGBA', (w, h)); f2.paste(nar, ((w - nar.width) // 2, 0))
sheet('butters', [up, f2], 304); up.convert('RGBa').resize((round(w * 304 / max(w, h)), round(h * 304 / max(w, h))), Image.LANCZOS).convert('RGBA').save('public/art/friends/butters.png')
json.dump(meta, open(OUT + 'bugs.json', 'w'))
# spray gun: toolbar picture and cursor (nozzle to the top left)
g = Image.open('assets/tools/spraygun.png').convert('RGBA'); g.save('public/art/tools/spraygun.png')
c = g.transpose(Image.FLIP_LEFT_RIGHT); c = c.crop(c.getbbox())
fit(c, 152, round(152 * c.height / c.width)).save('public/art/cursors/spraygun-2x.png')
print(meta, c.size)

# single pictures for the lexicon and tips, second wing pose for Butters
for n in ('locust', 'termite', 'aphid'): im = Image.open(OUT + n + '.png'); w = meta[n][0]; im.crop((0, 0, w, meta[n][1])).save(OUT + n + '-icon.png')
im = Image.open(OUT + 'butters.png'); im.crop((meta['butters'][0], 0, meta['butters'][0] * 2, meta['butters'][1])).save('public/art/friends/butters-2.png'); os.remove(OUT + 'butters.png')
