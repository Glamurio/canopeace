# Canopeace

An Insaniquarium-style tree game for the browser, built with plain Vite and vanilla JS.

```bash
npm install
npm run dev      # opens the playable mock (play.html); the asset lab is at /
```

- **Play mock** (`play.html`): buy Mystery Seeds; what sprouts depends on chance and real ecology. The Lexicon shows silhouettes until a species is discovered, and discovered trees can be bred. Also: step growth, watering can and axe (wood), pixel-accurate picking, neighbours bopping in opposite phases on the beat, day and night, 8 biomes, and a menu with music and sound sliders (Esc).
- **Asset lab** (`index.html`): every sprite at its in-game size with its ID certainty, filterable by biome, role and night. The "wanted" role lists the real trees that still need art.
- **Sound editor** (`sfx.html`, dev server only): search all 2000 sounds, preview them, and assign them to game events with a per-event volume. Saving writes `src/data/sfx.json` and copies the chosen files into `public/sfx/`. It expects the SFX collection next to this folder (`../2000_Game_SFX_Collection`); otherwise set `CANOPEACE_SFX` to the OGG folder.

## Layout

| Path | |
|---|---|
| `assets/` | Source art (untouched). `assets/mine/` holds your own sprout, sapling and willow (postponed). |
| `public/art/` | Generated: face-free bodies, 2-frame idle sheets, original face stamps, expressions, Zz frames, UI SVGs. |
| `public/sfx/`, `public/music/` | The sounds and songs the game uses. |
| `src/engine/` | Shared: tree sprite, beat clock, biomes, backgrounds, audio. |
| `src/data/catalog.json` | One record per sprite: role, names, Latin name, native range, fact, biome, size, price, face anchors, idle metadata. |
| `docs/` | `SPECIES.md` (certainty review + 10-per-biome list), `DESIGN.md` (research-based mechanics), `ASSETS.md`, `SFX.md`, `itch.md` (releasing). |
| `tools/` | `measure.py` and `perches.py` for new or changed pictures, `clean_png.py` strips metadata, `history/` keeps old one-off scripts. |

The `music/` folder with your full Kevin MacLeod collection is git-ignored. The songs in use are copied to `public/music/` and committed, because the release is built from git.

## Release

`npm run itch -- --dry` builds and checks, `npm run itch` also uploads. Or push a version tag and GitHub does it. See `docs/itch.md`.

## Credits

- Music

  All songs by Kevin MacLeod (incompetech.com). The titles are listed under Credits in the game  
  Licensed under Creative Commons: By Attribution 4.0 License  
  http://creativecommons.org/licenses/by/4.0/
- Art: sprites and icons from Magnific
- Sound effects: 2000 Game SFX Collection.
