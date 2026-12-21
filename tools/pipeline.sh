set -e
python3 run.py >/dev/null      # detect faces
python3 cut2.py                 # remove faces, harmonic fill
python3 split.py >/dev/null     # cypress + pine pairs
cp out/bodies/savannah_5855077.png out/bodies_pre_salvage.png && python3 salvage.py
python3 strip_all.py            # falling leaves / snow / birds
rm -f out/bodies/cypress_7160172.png out/bodies/pine_5415075.png out/faces/cypress_7160172__*.png out/faces/pine_5415075__*.png
python3 idle.py
