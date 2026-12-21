# Insanigrove

An Insaniquarium-style tree game for the browser, built with plain Vite and vanilla JS.

```bash
npm install
npm run dev      # opens the playable mock (play.html); the asset lab is at /
```

- **Play mock** (`play.html`): full-screen garden with a top shop, sapling drops, growth, sap collecting, watering and petting, day and night, seasons, 6 biomes, educational unlock cards, and a menu with music and sound sliders (Esc).
- **Asset lab** (`index.html`): every sprite at its in-game size, filterable by biome, role, season and night. Click a tree to cycle its face; the idle bops to the music beat.

## Layout

| Path | |
|---|---|
| `assets/` | Source art (untouched). `assets/mine/` holds your own sprout, sapling and willow (postponed). |
| `public/art/` | Generated: face-free bodies, 2-frame idle sheets, original face stamps, expressions, Zz frames, UI SVGs. |
| `public/sfx/`, `public/music/` | Draft SFX picks; Blippy Trance. |
| `src/engine/` | Shared: tree sprite, beat clock, seasons, biomes/backdrops, audio. |
| `src/data/catalog.json` | One record per sprite: role, names, Latin name, native range, fact, biome, size, price, face anchors, idle metadata. |
| `docs/` | `ASSETS.md`, `DESIGN.md`, `SFX.md`. |
| `tools/` | Python art pipeline (`pipeline.sh`). |

The `music/` folder with your full Kevin MacLeod collection is git-ignored; only the track in use is copied to `public/music/`.

## Credits

- Music: "Blippy Trance" Kevin MacLeod (incompetech.com). Licensed under Creative Commons: By Attribution 4.0 License, http://creativecommons.org/licenses/by/4.0/
- Tree art: "100 Happy Trees" icon pack by innerchildstudio (itch.io). See the note on provenance in `docs/ASSETS.md` before a commercial release.
- Sound effects: 2000 Game SFX Collection.
