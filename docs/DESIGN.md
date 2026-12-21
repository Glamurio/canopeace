# Insanigrove: design notes (draft 2)

An Insaniquarium-style idle/clicker about trees, set in a terrarium. The mechanics are still open (upgrades? hunger vs. health? what seasons and biomes change); this doc records what is decided and what the mock does today.

## Decided

- **Biomes (6):** Forest, Orchard, Desert, Zen Garden, Alpine, Tropical. Each has its own species list, shop and backdrop palette. "Zen Garden" is the working name for the East-Asian biome ("Palearctic" would be wrong: it covers all of Europe and North Africa too). Alternatives: *Far East*, *Bamboo Valley*, *Temple Garden*.
- **Expressions (6):** neutral, happy (closed ^ ^ eyes, same smile as neutral), blush, sad (also used for thirsty), sleepy, dead. Sad replaces the separate thirsty face. Dead freezes the idle bop. Dizzy is parked for later.
- **Zz:** a separate 3-frame icon at the top right of the sprite, advancing one frame per beat. It isn't part of the face.
- **Idle:** 2 frames, hard swap, vertical squash only (no sway).
- **Sapling:** every purchase drops the Sapling Root-ball, which grows into the bought species. The sprout and sapling art in `assets/mine` is postponed.
- **Sizes matter:** each species has a `size` (English Oak = 1.0, Sapling = 0.32, Boxwood Hedge = 0.35, Giant Baobab = 1.2). Trees nearer the bottom of the screen draw up to 20 % larger for depth.
- **Effects stripped:** falling leaves, snow and birds are removed from the sprites for now.
- **Educational cards:** the first time a species grows up, a card shows its name, Latin name, native range and one fact.
- **Event icons:** Forest Fire = `tree_1662766` (Fire Aura Tree); Drought = `desertification`.

## Music sync

Blippy Trance by Kevin MacLeod (CC BY 4.0, credited in the menu and README) was analysed offline: **100 BPM on an exact grid, first beat at 0.035 s**. The 120-second file is exactly 200 beats, so it loops on the beat.

- `engine/beat.js` turns the music element's `currentTime` into a beat position. When the music is muted or paused, it falls back to a free-running 100 BPM clock, so trees never stop moving.
- Each tree has a **groove**. `beat` squashes on the first half of every beat. `off` squashes on the off-beat, so neighbours alternate. `two` squashes every other beat, for heavy trees with `size ≥ 1.05`. All three are 2-frame hard swaps; nothing is tweened.
- **Plan for more tracks:** store `{bpm, offset}` per track in a `tracks.json`, using the same librosa script (`tools/` README). Swapping tracks only swaps that pair. Ideas worth testing:
  - The Zz cycles on the beat (already done).
  - Drops pop on a downbeat.
  - Pests arrive on bar 1.
  - A "perfect sweep" bonus when you collect on the beat.

## The mock (play.html)

- **Full-screen.** The backdrop is generated at the real window size, so line weights stay constant on any aspect ratio.
- **The shop is at the top:** a biome switcher plus the species cards (live mini trees with prices). Buying a tree drops a sapling from above the screen.
- **Placement** samples 40 random spots in the plot band. Each spot scores `min(distance / (r₁ + r₂))` against the trees already planted, with the depth axis weighted ×2.2 because it is visually compressed. The game picks randomly among spots scoring ≥ 1.15 ("mildly apart"). If none qualifies, it takes the best spot available, so planting always succeeds.
- **Growth** takes 5 s + 5 s × size. On maturity the tree turns happy, plays a chime, and shows the codex card if the species is new.
- **Drops:** grown trees pop sap every 7–12 s during the day. Click a drop, or drag across drops, to collect. Drops rot after 9 s and blink first.
- **Mood:**
  - Water drains over ~70 s, half as fast at night. Below 30 % the tree turns `sad`.
  - At 0 % for 20 s the tree dies (`dead`, no movement). Click a dead tree to clear it.
  - Clicking a living tree waters it, which makes it `happy`.
  - Hovering on a tree for 1 s pets it, which makes it `blush` (6 s cooldown).
- **Day and night:** a 3-minute cycle with dawn and dusk colours, sun and moon, stars and a night tint. At night trees are `sleepy` with Zz and stop dropping.
- **Seasons:** in Auto mode the season changes every 2 days. Desert and Tropical stay in summer. The menu can force a season.
- **Menu (Esc):** music and sound sliders (saved locally), season, time of day, clear garden, credits.

## Seasons (colour shift)

`engine/seasons.js` shifts only foliage hues (yellow-green to teal), so trunks, outlines, fruit and flowers keep their drawn colours.

| Season | Deciduous | Evergreen |
|---|---|---|
| Spring | Fresher, lighter, slightly yellower | Same |
| Summer | As drawn | As drawn |
| Autumn | Gold to red, following the original shading | Slightly darker |
| Winter | Frosted pale blue | Cooler and darker |

Each species carries `leaf: deciduous | evergreen | none`; `none` covers cactus, states and icons. The hand-drawn autumn and winter versions of the Sycamore Maple are kept as references for tuning the shift.

## Open questions (to hash out)

- Upgrades vs. none: does Oak → Ancient Oak exist as an upgrade, or are they just separate shop entries?
- Hunger vs. health: today only water exists. Do we add nutrients or fertiliser (blush as the reward), or keep it to one need?
- What should seasons and biomes change mechanically? Some candidates:
  - Winter: no drops from deciduous trees, but evergreens drop double.
  - Desert: fast water drain, but drops are worth ×2.
  - Zen Garden: petting matters more.
  - Tropical: frequent rain that waters trees for free, but also storms.
- Events: Forest Fire (trees ignite in sequence; drench them in time or they become Charred Stumps) and Drought (faster drain). These may overlap with the Desert biome's identity, so Drought could be Desert-only or replace the faster drain there.
- What does night *do* besides look nice? Options: a sap pause plus rarer "moon sap" drops, or the window when pests come.
