"""World map for the travel screen: Natural Earth coastlines (public domain, npm world-atlas) made chunky and round.
usage: python3 tools/worldmap.py land-110m.json -> src/data/world.json"""
import json, sys, math
from shapely.geometry import shape, Polygon, MultiPolygon, box
from shapely.ops import unary_union
from shapely.validation import make_valid
T = json.load(open(sys.argv[1])); (sx, sy), (tx, ty) = T['transform']['scale'], T['transform']['translate']
arcs = []
for a in T['arcs']:
    x = y = 0; o = []
    for dx, dy in a: x += dx; y += dy; o.append((x * sx + tx, y * sy + ty))
    arcs.append(o)
def ring(ids):
    o = []
    for i in ids: s = arcs[i] if i >= 0 else arcs[~i][::-1]; o += s if not o else s[1:]
    return o
polys = []
for g in T['objects']['land']['geometries']:
    for p in (g['arcs'] if g['type'] == 'MultiPolygon' else [g['arcs']]): polys.append(Polygon(ring(p[0]), [ring(r) for r in p[1:]]))
W, H, LAT1, LAT0 = 1240, 620, 78, -48
LON0 = -141
def xy(lon, lat):
    lon = (lon - LON0 + 360) % 360 + LON0 if lon < LON0 - 29 else lon
    m = lambda d: math.degrees(math.log(math.tan(math.pi / 4 + math.radians(d) / 2))) * .5 + d * .5     # between plate carree and Mercator
    return (lon - LON0) / 304 * W, (m(LAT1) - m(lat)) / (m(LAT1) - m(LAT0)) * H
land = []
for p in polys:
    if p.bounds[3] < -56: continue
    q = make_valid(Polygon([xy(x, max(-80, min(83, y))) for x, y in p.exterior.coords]))
    land += [g for g in getattr(q, 'geoms', [q]) if g.geom_type in ('Polygon', 'MultiPolygon')]
L = unary_union(land)
a, b = xy(-12.5, 72), xy(4, 62.3); L = L.difference(box(a[0], a[1] - 9, b[0], b[1]))     # a stray land bridge between Iceland and Norway
L = L.buffer(5).buffer(-7).buffer(5)                         # swallow fiddly bits, keep Japan, Italy and Britain
L = unary_union([g for g in L.geoms if g.area > 60]).intersection(box(-60, -60, W + 60, H + 60)).simplify(1.6)
def smooth(co):
    p = list(co)[:-1]; n = len(p); d = f'M{(p[0][0]+p[-1][0])/2:.1f} {(p[0][1]+p[-1][1])/2:.1f}'
    for i in range(n): a, b = p[i], p[(i + 1) % n]; d += f'Q{a[0]:.1f} {a[1]:.1f} {(a[0]+b[0])/2:.1f} {(a[1]+b[1])/2:.1f}'
    return d + 'Z'
path = lambda g: ''.join(smooth(q.exterior.coords) + ''.join(smooth(r.coords) for r in q.interiors if Polygon(r).area > 80) for q in (g.geoms if isinstance(g, MultiPolygon) else [g]) if q.area > 40)
PINS = dict(forest=(13, 52), orchard=(-4, 38), savannah=(35, -4), tropical=(113, 0), zen=(138, 36), alpine=(-118, 55), desert=(-111, 28), swamp=(-82, 28))
json.dump(dict(w=W, h=H, land=path(L), pins={k: [round(v) for v in xy(*p)] for k, p in PINS.items()}), open('src/data/world.json', 'w'))
print({k: [round(v) for v in xy(*p)] for k, p in PINS.items()}, len(path(L)))
