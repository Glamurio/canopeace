# Art pipeline

Run from `tools/` with Python 3 + `opencv-python` + `pillow` (+ `cairosvg` for comp/mock renders). Outputs go to `tools/out/` (git-ignored); copy them into `public/art/`.

1. `python run.py`: detects faces (eye pair + mouth, plus brows and blush) and writes `faces2.json`. Manual fixes live in `overrides.json`.
2. `python cut.py`: removes the faces (fill = nearest surrounding colour; outline anti-aliasing is re-darkened) and writes `out/bodies`, `out/faces`, `out/face-anchors.json`.
3. `python idle.py`: builds the 2-frame idle sheets. Both frames go through the same 2× premultiplied-alpha resample, so they match in sharpness and get no fringes. The sway grows with height (h²) and the squash is anchored at the base.
4. `python ui.py`: writes the expression-free UI and background SVGs.

## Normalised sprites
The Palette tab saves to `public/art/norm`, `assets/svg` and `src/data/normalized.json`. The Python pipeline never writes there, so re-running it cannot undo a saved palette. Re-save a sprite if its source art changed.

- `critters.py`: round 10 animals (rats, slugs without shell, moths, grubs, eggs, birds with feet and drawn wings, cat, hive, bees, ivy strands).
- `perches.py`: run after `build_catalog.py`. Finds trunk and crown of every tree and applies faces placed by hand (Joshua tree, bamboo).
- `round11.py`: cuts the faces of the round 11 cacti, adds berries, turns deciduous trees green. The drawn colours are kept in `public/art/alt`.
- `round12.py`: cuts the faces of the round 12 plants, sets faces on those drawn without one, turns the aspen green.
- `round13.py`: round 13 plants, red young leaves on the cinnamon, new face spots.
