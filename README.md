# Insanigrove

An Insaniquarium-style tree game for the browser: plain Vite and vanilla JS.

```bash
npm install
npm run dev      # opens the Asset Lab
```

The current page is an **Asset Lab**, not the game yet:

- **Asset lab** tab: every source sprite with its faceless body, 2-frame idle, and swappable face. Click a tree to cycle its expression. Toggle *original art* to compare against the source.
- **Style mock** tab: a background, HUD and pickups drawn to match the pack, with live trees.
- **SFX draft** tab: audition the proposed sound for each game event.

## Layout

| Path | |
|---|---|
| `assets/` | Source art (untouched). `assets/mine/` = your sprout and sapling. |
| `public/art/` | Generated: bodies, idle sheets, original face stamps, expression SVGs, UI SVGs. |
| `public/sfx/` | Draft SFX picks (copied from the 2000 SFX collection). |
| `src/data/catalog.json` | One record per sprite: role, name, biome, face anchors, idle metadata. |
| `src/data/sfx.json` | Event → sound file map. |
| `docs/` | `ASSETS.md` (catalogue and name guesses), `DESIGN.md` (concepts), `SFX.md`. |
| `tools/` | Python pipeline that produced `public/art` (OpenCV + Pillow). |

## Art licence

The tree art comes from Flaticon. A free account allows PNG use with attribution ("Icons by Freepik – Flaticon"). A Premium account gives the original SVGs and no attribution requirement.
