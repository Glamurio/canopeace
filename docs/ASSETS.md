# Asset catalogue

The per-biome species overview, with certainty scores and the list of missing trees, now lives in **`docs/SPECIES.md`**. Every record (role, names, size, ecology tag, face anchors, idle metadata) is in `src/data/catalog.json`, and the Asset Lab shows all of it.

Roles: `entity` (tree), `shrub`, `wanted` / `wanted-shrub` (real species with no art yet), `seedling` (Mystery Sprout), `sapling` (root-ball, used for bred trees), `event-icon`, `state`, `enemy`, `decor`, `season-icon`, `biome-icon`, `ui-icon`, `unassigned`.

## Pipeline (tools/pipeline.sh)

1. `run.py`: detects each face (eye pair + mouth + brows + blush). Manual fixes are in `overrides.json`.
2. `cut2.py`: removes the faces. The holes are filled with flat colours whose shading-band boundaries are interpolated smoothly across the hole (a harmonic solve per colour region), so bands continue instead of leaving notches. Outline anti-aliasing is re-tinted.
3. `split.py`: splits the Cypress pair (two separate shapes) and the pine pair. The green Yew was partly hidden behind the orange tree, so its lower-left half is rebuilt by mirroring its right half and extending the shading band.
4. `salvage.py`: the Umbrella Thorn Acacia loses its grass block and gets a rounded trunk base. `recolor.py` gives the Mimosa a brown trunk.
5. `strip_all.py`: removes detached effects (falling leaves, snowflakes, birds) from 8 sprites.
6. `idle.py`: 2-frame idle. Frame B is a 2.8 % vertical squash anchored at the base, with no sideways motion. Both frames are resampled identically (2×, premultiplied alpha), so sharpness never flickers and no stray pixels appear.

Faces are anchored by eye midpoint and eye span (`faces[]`). The 6 expressions in `public/art/expressions` (neutral, happy, blush, sad, sleepy, dead) are drawn at a 125 px eye span and scaled per tree. `dizzy` is parked in `expressions/extra`. Blush is pink for every tree now (the white blushes are gone).

`assets/willow.webp` (your weeping willow) and `assets/sprout_1662728.png` (the Mystery Sprout) run through the same pipeline. `assets/mine/` (sprout, sapling) is postponed.

Cut by design: `tree_1662743`, `tree_1662737`, `tree_1662726`, `tree_2880702` (plus its 3 season variants), the second cypress and both yews. Their source PNGs stay in `assets/`; `pipeline.sh` just drops them.
## Provenance note

The file names (`tree_1662766.png` and so on) follow Flaticon's download naming (`<keyword>_<icon id>.png`), and the style matches Freepik's "lineal color" kawaii family on Flaticon. If these were re-sold from Flaticon, the itch.io seller's licence can't grant more rights than they had. That matters for a commercial release, less for a free hobby project. Before selling the game, either confirm the icons on Flaticon by ID and license them there (Premium covers use without attribution), or replace them with your own or generated art. Not legal advice.
