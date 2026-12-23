"""Round 14, run once: every picture and id gets the name of the plant it shows (map in src/data/renamed.json).
Works on the files only, code and data were changed by hand. usage: python3 tools/history/rename.py"""
import json, os
M = json.load(open('src/data/renamed.json')); n = 0
# split in two for the game, and pictures without a species that the game does not use
S = {'cypress_7160172': 'italian-cypress', 'pine_5415075': 'autumn-pines', 'tree_1662726': 'tree-with-swing', 'tree_1662743': 'pink-winter-tree', 'tree_2204385': 'leaf-tree-autumn', 'tree_2204397': 'leaf-tree-winter', 'tree_2880702': 'leaf-tree-tire-swing', 'tree_4051426': 'leaf-tree-snow', 'tree_7803795': 'three-crown-tree', 'weeping-fig_6609039': 'weeping-fig'}
for d in ('assets/trees', 'assets/icons', 'assets/svg', 'assets/unused', 'public/art/bodies', 'public/art/idle', 'public/art/norm', 'public/art/alt', 'public/art/icons', 'public/art/faces-original'):
    if not os.path.isdir(d): continue
    todo = []
    for f in sorted(os.listdir(d)):
        stem, ext = os.path.splitext(f); base, _, tail = stem.partition('__')
        new = M.get(base) or S.get(base)
        if base == 'sun' and d.endswith(('bodies', 'idle')): new = 'heat'
        if new: todo.append((f, new + ('__' + tail if tail else '') + ext))
    for a, b in todo: os.rename(f'{d}/{a}', f'{d}/{a}.tmp')
    for a, b in todo:
        assert not os.path.exists(f'{d}/{b}'), (d, a, b); os.rename(f'{d}/{a}.tmp', f'{d}/{b}'); n += 1
print(n, 'files renamed')
