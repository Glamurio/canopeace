# Assets

Every plant is one entry in `src/data/catalog.json`. Its `id` is the name of the plant, and all its files use the same name.

| File | What it is |
|---|---|
| `assets/trees/<id>.png` | Your picture, 512 x 512 |
| `public/art/bodies/<id>.png` | The same picture without its face |
| `public/art/idle/<id>.png` | The two idle frames |
| `public/art/norm/<id>.png`, `assets/svg/<id>.svg` | Cleaned colours and the vector version, from the Palette tab |
| `public/art/alt/<id>.png` | Bloom art, for trees known for their flowers |
| `assets/unused/` | Pictures the game does not use |
| `assets/decor/` | Rocks and grass for the backgrounds |

## A new or changed plant

1. Save the picture as `assets/trees/<id>.png`, and the version without a face as `public/art/bodies/<id>.png`.
2. Add or edit the entry in `catalog.json`. `faces` holds the point between the eyes (`cx`, `cy`) and the distance between them (`eyeSpan`).
3. `python3 tools/measure.py <id>`, then `python3 tools/perches.py`, then `python3 tools/clean_png.py`.
4. Save it once in the Palette tab of the asset lab.

Renaming a plant later needs a line in `src/data/renamed.json` (old id, new id), or saved games lose it.

The scripts that made the first rounds are in `tools/history/`.
