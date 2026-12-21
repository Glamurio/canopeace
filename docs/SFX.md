# SFX draft

Picked from `2000 Game SFX Collection (OGG)`. The files are copied into `public/sfx/` under slugged names and mapped in `src/data/sfx.json`. Swap any entry by changing `file`/`source`. You can audition every event on the **SFX draft** tab of the Asset Lab.

| Event | Source file | Note |
|---|---|---|
| `ui.click` | IMPACT Button Press Click 01.ogg | Generic button press |
| `ui.hover` | POP Brust 03.ogg | Very quiet (~0.25 vol) on hover |
| `ui.panelOpen` | SWIPE Slider Zip Movement 03.ogg | Shop tray slides up |
| `ui.panelClose` | SWIPE Slider Zip Movement 05.ogg | Shop tray slides down |
| `ui.buy` | COINS Collect Chime 02.ogg | Purchase confirmed |
| `ui.denied` | NEGATIVE Failure Beeps 02.ogg | Not enough sap |
| `ui.unlock` | SUCCESS CHIME Bells Sparkle Tune Short 03.ogg | New species unlocked |
| `plant.seedDrop` | SHAKER Pieces Drop Scatter 02.ogg | Seed lands in soil |
| `plant.stageUp` | POP Brust 07.ogg | Sprout -> sapling |
| `plant.mature` | SUCCESS CHIME Ascending Sparkle 03.ogg | Sapling -> mature |
| `drop.spawn` | POP Sucker 02.ogg | Currency pops off a tree |
| `drop.collectSap` | SUCCESS PICKUP Collect Chime 04.ogg | Randomise pitch +/-8% |
| `drop.collectCoin` | COINS Collect Chime 01.ogg | Resin coin |
| `drop.collectAcorn` | SUCCESS PICKUP Collect Impact Hit 03.ogg | Golden acorn |
| `drop.sweepCombo` | COINS Collect Treasure Rattle 01.ogg | 5+ items in one sweep |
| `drop.rot` | SPLAT Short 03.ogg | Missed drop rots on the soil |
| `tree.water` | WATER Splash Short 02.ogg | Watering can |
| `tree.drink` | WATER Bubbles Up 01.ogg | Soil absorbs water |
| `tree.happy` | VOCAL CUTE Call Happy 02.ogg | Face -> happy |
| `tree.blush` | VOCAL CUTE Call Affection 03.ogg | Face -> blush (fertiliser / pet) |
| `tree.thirsty` | VOCAL CUTE Call Attention 02.ogg | Needs water |
| `tree.hurt` | VOCAL CUTE Distress Pain Short 04.ogg | Pest bite |
| `tree.die` | NEGATIVE Failure Descending Chime 03.ogg | Face -> x_x |
| `tree.creak` | SQUEAK Creaking 01.ogg | Rare idle ambience / wind |
| `pest.warning` | NEGATIVE Tension Builder Hover 02.ogg | Pest wave incoming |
| `pest.bonk` | SWIPE Whoosh Impact Smack Punch 02.ogg | Mallet hit |
| `pest.boing` | BOUNCE Twang Spring Short 03.ogg | Layer with bonk for comedy |
| `pest.squish` | SPLAT Squelch 05.ogg | Pest defeated |
| `pest.spray` | WATER Bubbles 02.ogg | Spray bottle (no hiss in pack) |
| `helper.hire` | VOCAL CUTE Call Excited YeHa 02.ogg | Critter helper joins |
| `meta.canopyFull` | SUCCESS TUNE Win Complete Happy Flute 01.ogg | Canopy meter full |
| `meta.biomeShift` | SUCCESS CHIME Mystery Magic Mana Swell 02.ogg | Prestige / new plot |
| `meta.milestone` | SUCCESS CHEERS Win Claps Cute Vocal Chime 01.ogg | Species index milestone |

Gaps in the pack: no aerosol hiss for the spray (using bubbles), no leaf rustle (consider `SHAKER Pieces Shuffle` pitched up), and no ambient bird loop. Everything "Retro"/"Tech" was avoided because it clashes with the soft art.

Check `2000 Game Sound FX - License Agreement Terms.pdf` for redistribution terms before shipping the `.ogg` files in a public repo or build.