# Insanigrove

An Insaniquarium-style tree game for the browser, built with plain Vite and vanilla JS.

```bash
npm install
npm run dev      # opens the playable mock (play.html); the asset lab is at /
```

- **Play mock** (`play.html`): buy Mystery Seeds; what sprouts depends on chance and real ecology. The Lexicon shows silhouettes until a species is discovered, and discovered trees can be bred. Also: step growth, watering can and axe (wood), pixel-accurate picking, neighbours bopping in opposite phases on the beat, day and night, seasons, 7 biomes, and a menu with music and sound sliders (Esc).
- **Asset lab** (`index.html`): every sprite at its in-game size with its ID certainty, filterable by biome, role, season and night. The "wanted" role lists the real trees that still need art.
- **Sound editor** (`sfx.html`, dev server only): search all 2000 sounds, preview them, and assign them to game events with a per-event volume. Saving writes `src/data/sfx.json` and copies the chosen files into `public/sfx/`. It expects the SFX collection next to this folder (`../2000_Game_SFX_Collection`); otherwise set `INSANIGROVE_SFX` to the OGG folder.

## Layout

| Path | |
|---|---|
| `assets/` | Source art (untouched). `assets/mine/` holds your own sprout, sapling and willow (postponed). |
| `public/art/` | Generated: face-free bodies, 2-frame idle sheets, original face stamps, expressions, Zz frames, UI SVGs. |
| `public/sfx/`, `public/music/` | Draft SFX picks; Blippy Trance. |
| `src/engine/` | Shared: tree sprite, beat clock, seasons, biomes/backdrops, audio. |
| `src/data/catalog.json` | One record per sprite: role, names, Latin name, native range, fact, biome, size, price, face anchors, idle metadata. |
| `docs/` | `SPECIES.md` (certainty review + 10-per-biome list), `DESIGN.md` (research-based mechanics), `ASSETS.md`, `SFX.md`. |
| `tools/` | Python art pipeline (`pipeline.sh`). |

The `music/` folder with your full Kevin MacLeod collection is git-ignored; only the track in use is copied to `public/music/`.

## Credits

- Music

  "Blippy Trance" Kevin MacLeod (incompetech.com)  
  Licensed under Creative Commons: By Attribution 4.0 License  
  http://creativecommons.org/licenses/by/4.0/
- Tree art: "100 Happy Trees" icon pack by innerchildstudio (itch.io). See the note on provenance in `docs/ASSETS.md` before a commercial release.
- Sound effects: 2000 Game SFX Collection.
