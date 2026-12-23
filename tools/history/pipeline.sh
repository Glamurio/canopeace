set -e
python3 run.py >/dev/null      # detect faces
python3 cut2.py                 # remove faces, harmonic fill
python3 split.py >/dev/null     # cypress + pine pairs
cp out/bodies/savannah_5855077.png out/bodies_pre_salvage.png && python3 salvage.py
python3 recolor.py              # Mimosa trunk teal -> brown
python3 strip_all.py            # falling leaves / snow / birds
# removed from the game (cut by design review)
for x in cypress_7160172 cypress_7160172_b pine_5415075 pine_5415075_a pine_5415075_b tree_1662743 tree_1662737 tree_1662726 tree_2880702 tree_2204385 tree_2204397 tree_4051426; do rm -f out/bodies/$x.png out/faces/${x}__*.png; done
python3 - <<'PY'
import json;a=json.load(open('out/face-anchors.json'))
for k in ['cypress_7160172','cypress_7160172_b','pine_5415075','pine_5415075_a','pine_5415075_b','tree_1662743','tree_1662737','tree_1662726','tree_2880702','tree_2204385','tree_2204397','tree_4051426']: a.pop(k,None)
json.dump(a,open('out/face-anchors.json','w'),indent=1)
PY
python3 patch7.py
python3 idle.py
