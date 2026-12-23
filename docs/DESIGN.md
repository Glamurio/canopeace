# Canopeace: design notes (draft 3)

**Pitch:** a cosy Insaniquarium-style garden where every crisis is a real problem trees face, and every fix is the real-world fix, made simple. Each event ends with a one-line lesson card.

Design rule: **one new verb per event at most.** All events are built from a handful of tools:

| Tool | Verb | Real counterpart |
|---|---|---|
| Watering can | click tree | irrigating young trees |
| Axe | click tree | felling: thinning, fire breaks, sanitation felling |
| Hands | click weed / log / snow | weeding, debarking, shaking off snow |
| Mulch (made from wood chips) | click tree base | mulching to keep soil moist |
| Placeables (cost wood) | drop on ground | pheromone trap, fence, bee hive, frost fleece |

Wood is the second resource. It comes from chopping, so chopping is both a tool and a way to **cash out** a tree that is doomed (infested, burning nearby, dying of thirst).

---

## Core loop (now implemented in the mock)

1. **Buy a seed** (cheap). It lands as a *Mystery Sprout*; nobody knows what it will be.
2. It grows into a species picked by **chance + ecology** (see Discovery).
3. A new species unlocks a **lexicon** card with a real fact and *why* it sprouted where it did.
4. Discovered species can be **bred** (bought directly as a root-ball sapling), at a higher price than a random seed.
5. Trees **grow over time**: they start small, step up in size, and drop more sap as they mature.
6. Crises interrupt (below). Solve them the real way, read the lesson, keep growing.

### Discovery = real ecology

Each species has an ecology tag. Where you plant decides what can sprout.

| Tag | Rule in game | Real idea it teaches |
|---|---|---|
| `pioneer` | ×2.5 chance on open ground (no tree nearby), ×0.4 under trees | Birch, alder, larch and willow colonise open, sunny ground first. |
| `shade` | ×2.5 under a big tree, ×0.4 in the open | Beech, hornbeam and hazel grow up under an existing canopy (succession). |
| `near:X` | ×6 next to species X, otherwise very rare | Golden Apple near Apple (pollination); Sakura near Cherry; Giant Baobab near Baobab. |
| `host` | needs a big tree right next to it | Strangler figs and wisteria climb a host. |
| `alone` | needs lots of room | Walnut releases juglone and dislikes close neighbours. |
| `age:X` | not from seed: an X that lives long enough *becomes* it | English Oak → Ancient Oak. |
| `rare` / `common` | base weight | |

Desert later: **saguaro only survives as a seedling under a nurse tree** (palo verde, mesquite, ironwood). That rule exists in real life, see Desert below.

The lexicon shows locked species as black silhouettes with a hint ("Grows near Apple trees"), so collecting is a puzzle, not a lottery.

---

## Crises (research-based)

### 1. Drought (any biome; constant pressure in Desert)
**Real:**
- Young trees are the most at risk.
- Remove vegetation that competes with their roots.
- Firm cracked soil back around roots.
- Mulch to cut evaporation.
- Prefer thinning to clear-felling.

**Game:**
- A warning turns the sky orange and cracks the soil. Water drains ×2, and the watering can has a **limited tank** that refills slowly. That forces triage.
- **Weeds** pop up and each one drains its nearest tree. Pulling weeds (Hands) is the cheapest fix.
- **Mulch** a tree's base (costs wood chips) to halve its water loss for the rest of the drought.
- **Small trees drain fastest.** Saving them first is the intended play.
- **Chopping during a drought exposes soil**: neighbours of the gap drain faster. The lesson is not to clear-fell in a drought.

**Lesson card:** *"In a drought, protect the young trees first: pull weeds that steal water, mulch the soil, and don't cut."*

### 2. Forest Fire (icon: Fire Aura Tree; Forest, Savannah, Alpine)
**Real:**
- Two methods: *direct attack* (water on the flames, for small fires) and *indirect attack* (separate the fuel from the fire's path with a fire line or fuel break).
- Lines start from a safe **anchor point**.
- **Backburning** removes fuel ahead of the front.
- Embers can still jump a break.

**Game:**
- One tree ignites at an edge, and a wind arrow shows the spread direction. Every few seconds fire jumps to trees within reach.
- **Axe a break:** fell trees in the fire's path. Once the gap is wider than the jump distance, the front stops. Felled trees still give wood, so cutting a break is also cashing out.
- **Water** puts out a burning tree in 3 splashes. That works for one or two trees, not for a front.
- **Embers** sometimes land beyond the break as small spot fires, which need a quick splash.
- Burnt trees become **Charred Stumps**. Clear them, and the open ground favours pioneer species (real post-fire succession).

**Lesson card:** *"Firefighters stop big fires by removing fuel in front of them (a fire break), then put out what they can reach."*

### 3. Bark Beetle outbreak (Alpine and Forest conifers)
**Real:**
- Outbreaks follow drought or windstorms. Beetles breed in weakened and wind-felled trees.
- Signs are reddish-brown boring dust at the base and resin "pitch tubes".
- **Sanitation felling** (removing infested trees) is the most effective control.
- Felled logs must be **debarked or removed** before the brood flies out, or they become breeding sites themselves.
- Pheromone traps are useful for **monitoring**, but cannot stop an outbreak alone.
- Healthy trees push beetles out with resin.

**Game:**
- **Pheromone trap** (placeable, costs wood) counts beetles. It is an early-warning meter, and it doesn't kill much.
- Infested trees show small **brown dust at the base** (hover to inspect). A brood timer runs; when it ends, beetles fly to the nearest *thirsty* conifers.
- **Fell** the infested tree (Axe). It leaves a **log with bark**: click it twice to debark (Hands) before the timer ends, or it releases beetles too.
- **Well-watered trees resist**: an attack on a healthy tree "pitches out" (a resin splash) and fails. So drought sets up beetles, as it does in reality.

**Lesson card:** *"Beetles go for weak trees. Find infested ones early (look for brown dust), fell them and strip the bark before the beetles fly."*

### 4. Frost and snow (Alpine)
**Real:**
- Late spring frost kills fresh shoots, especially on young trees in low frost pockets.
- Heavy snow bends and breaks branches. Multi-stem evergreens (yew, arborvitae, juniper) are especially at risk.
- In winter, conifers can dry out while the ground is frozen and they can't take up water.

**Game:**
- **Late frost warning** at dusk: small trees in the front (lowest) rows get *frost-bitten* (they lose a growth step) unless you drop **frost fleece** on them overnight.
- **Snow load:** in winter snow piles up on evergreens in visible stages. **Shake it off** (Hands) before the third stage snaps a branch (lose size).
- A watering in autumn before the freeze prevents winter browning.

**Lesson card:** *"Cover young trees on frosty spring nights, and knock heavy snow off branches before they snap."*

### 5. Tropics: too much water
**Real:**
- Waterlogged soil causes root rot.
- Humid, crowded canopies breed fungus. Fixes are pruning for airflow, weed control and drainage.
- Storms topple trees with decayed roots.

**Game:**
- It **rains often**, so you hardly water. **Over-watering** causes root rot (sad face, then decline).
- **Crowded trees** (too close together) grow fungus spots. **Prune** them, or thin by felling one; spacing matters.
- **Storms** can snap the biggest tree. Clear the debris quickly, or it starts fungus.

**Lesson card:** *"In the rainforest, trees need air more than water: give them space and prune for airflow."*

### 6. Orchard: fruit
**Real:**
- Apple, pear and sweet cherry need **cross-pollination** from a *different* variety planted nearby, carried by bees. Cold weather at bloom cuts fruit set.
- Growers **thin** surplus fruit for better size and quality.

**Game:**
- In spring the orchard blooms. A fruit tree only sets fruit if a **compatible partner is nearby**; a **bee hive** (wood) boosts it.
- Fruit hangs on the tree. **Thin it** (flick off a few) so the rest ripens bigger and is worth more.
- Ripe fruit drops as currency.

**Lesson card:** *"Most apples need a different apple tree nearby, plus bees to carry the pollen."*

### 7. Zen Garden: harmony
"Feng shui" is Chinese; Japanese gardens follow their own principles:
- asymmetry
- odd-numbered groupings
- open space (*ma*)
- layered heights
- carefully pruned "cloud" trees (*niwaki*)

**Game:** a **Harmony** meter multiplies sap. It rises for:
- groups of 3 or 5
- mixed heights
- leaving open space
- clipping trees with **shears**

**Lesson card:** *"Japanese gardens use odd numbers, empty space and careful pruning to feel natural."*

### 8. Savannah: fire and browsers
**Real:**
- Savanna fires burn the grass and are hottest near the ground, so short trees suffer most.
- Small browsers keep saplings short; elephants and giraffes target tall trees. Saplings can stay stuck in this "fire trap / browsing trap".

**Game:**
- **Grass fires** sweep the ground. Big trees survive; saplings get burnt back a growth step.
- **Antelope** nibble saplings. A **thorn fence** (wood) protects one until it grows tall enough to escape the trap.
- Occasionally a **giraffe** browses a tall tree. That is harmless: a fun visitor, not a threat.

**Lesson card:** *"Savanna trees must grow tall fast to escape fire and hungry animals."*

### 9. Desert: water is the currency
**Real:**
- Saguaro seedlings almost always survive only in the shade of a **nurse tree** (palo verde, mesquite, ironwood). The nurse gives shade, moister soil and protection from animals.
- Saguaro roots stay in the top ~15 cm of soil and grab rain quickly.

**Game:**
- No free watering. Water comes from **rain events**: catch the rain by having cacti (they store it).
- Seeds planted **under a nurse tree** survive. In the open, most seedlings die.
- **Saguaro is only discoverable under a nurse tree**: a perfect lexicon hint.

**Lesson card:** *"Baby cacti grow up in the shade of a nurse tree."*

---

## Shrubs and ground cover
- **Weeds** (dandelion, nettle, bramble) are the drought antagonist: they steal water. Pull them.
- **Ferns and moss** are the opposite: ground cover that keeps soil moist and cool. Planting them near trees slows water loss (a living mulch).
- Shrubs are cheap seeds with short growth. They fill the front rows and soften the look.

## Clicking in a crowded 2.5D garden
Implemented in the mock:
1. **Pixel-accurate picking:** a click hits the frontmost tree whose *painted pixels* are under the pointer, not its transparent box.
2. **Hover outline** on the tree that will receive the click.
3. **Click again to cycle:** clicking the same spot within half a second picks the next tree behind.

Options for later:
- **Area tools:** the watering can splashes a small radius, so tools need less precision.
- **Fade the front:** trees in front of the pointer go half-transparent when it reaches their trunk.
- **Base targets:** a small ring at each trunk base is a big, never-overlapping click target.

## Growth and size
- Trees start at **~30 % of full size** and step up through 6 growth stages over a few minutes (bigger species take longer). Steps are instant jumps, never tweened.
- Drops start at stage 3, and their value scales with size.
- Fully grown English Oaks become **Ancient Oaks** after a while (a discovery).

## Music sync
Blippy Trance (Kevin MacLeod, CC BY 4.0) runs at 100 BPM, with its first beat at 0.035 s.
- Trees bop in **two alternating groups**: when one is down the other is up. In the shop, cards alternate left to right.
- In the garden, a new tree takes the **opposite** phase of its nearest neighbour, so neighbours always counter-bop.
- For other tracks, store `{bpm, offset}` per track.

## Open questions
- Hunger vs. health: water is the only need so far. Does fertiliser come in, or does mulch and soil quality cover it?
- What does night do beyond visuals? Candidates: beetle flights happen at dusk, frost checks at night, and moon sap.
- Upgrade paths: "age" transformations (Oak → Ancient Oak) could replace buying upgrades entirely.

---

## Round 5 systems (implemented)

### Health and status
- Health runs from 0 to 100 and drives the face: **Happy** (75+) > **Neutral** (50+) > **Sad** (25+) > **Dizzy** > **Dead**. New plants start at 60.
- **Blush** is a short reaction to being cared for (watering, mulching, pruning).
- Statuses sit in one slot at the top right of the tree: **Thirsty**, **Too cold**, **Too hot**, and **Sleeping** (Zz). A tree only sleeps at night when nothing is wrong; a stressed tree shows its problem instead.
- Health drains while a stress is active: thirst 1.4/s, wrong temperature 0.9/s, sandstorm 0.5/s (double for young trees), mistletoe 0.35/s. With no stress and some water it heals 0.8/s.

### Temperature
Each species has a comfort range in deg C (shown in the lexicon as two chips, plus a tag such as Frost proof, Frost tender, Heat lover or Heat shy).
- Air temperature = the biome's season value, minus a night drop, plus the weather.
- Young trees feel cold 3 degrees earlier.
- Heat hurts half as much when the tree is well watered or mulched. Real trees cool their leaves by transpiring, and lose that cooling in drought.
- Research basis: tropical species get chilling injury even above freezing (coconut palms are damaged by prolonged temperatures in the low 30s F); dormant temperate trees are very frost hardy; leaf heat damage starts around 35 to 48 deg C, earlier in cool-climate trees such as beech, spruce and rowan. Sources: UF/IFAS "Cold Damage on Palms" (MG318), FAO frost protection guide, Kunert et al. 2022 (J. For. Res.) on leaf thermal tolerance, Leuschner and Bat-Enerel 2024 on beech and hot days.

### Weather
Rolled per biome every 45 to 80 s, and again when the season turns.
- **Rain** waters every tree (and counts as the first watering). Cools by 3.
- **Storm** is rain plus lightning that hits one of the tallest trees (-35 health). Fire from lightning is the planned Forest Fire event.
- **Snow** only when the base temperature is 4 or lower. Cools by 7.
- **Heat wave** (sun icon) warms by 9 and dries soil faster. More likely in summer.
- **Sandstorm** (desert) damages everything a little, young trees twice as much.

### Sprouts and the morph
- A bought seed drops from the sky onto a free spot. The trowel can move it afterwards.
- It needs one watering to start. It stays a sprout for two steps (22 s, then 20 s), then turns into its species in a 1.3 s Pokemon-style morph: black sprout flickers into the black tree faster and faster, a white flash, then colour and sparkles.
- The species is rolled at the moment of the morph, from where the sprout stands then.
- Sap drops start 12 s after the morph, so about a minute after planting.

### Balance
Start with 100 sap. A Mystery Seed costs 50 in the Forest (other biomes cost more). Every sap drop is worth 10.

### Leaves and mulch
Deciduous trees drop leaves, mostly in autumn. Leaf mulch (tool 5, 3 leaves) halves water loss and heat damage for two days.

### Weeds
Dandelion, Spear Thistle, White Clover, Mugwort and Stinging Nettle turn up every 30 to 50 s (up to 5), often next to young plants. Any young plant (a sprout or a tree in its first three steps) within reach of a weed stops growing. Pull weeds with the trowel.
- **Four-leaf Clover** is a 1 in 12 clover. Pulling it gives 50 sap and makes rare and legendary finds three times likelier for the next 3 seeds.
- **Mistletoe** appears on a grown tree now and then and slowly drains it. Prune it off with the axe (that click prunes instead of chopping). It hangs at a precomputed spot inside each crown, away from the face; on leafless winter art it hangs at the first twig fork.

### Winter
Deciduous trees in seasonal biomes switch to leafless art in winter: the trunk is kept, foliage removed, a fresh outline drawn, and bare twigs added in the same style. The face moves down onto the trunk. Six species whose cut did not come out clean (Ancient Oak, Linden, Lombardy Poplar, Copper Beech, Wisteria, Larch) keep the frosted tint for now.

---

## Round 6 (implemented)

### Runs and metaprogression
- The game opens on a **main menu**: Play, Unlocks, Lexicon, Glossary, Options.
- **Play** leads to biome selection. Every run starts with 100 sap and an empty plot; discoveries stay in the lexicon.
- **Wood** is the metaprogression currency. It is kept between runs and spent in the **unlock menu**:
  - biomes (Orchard 20, Swamp 30, Desert 40, Savannah 50, Zen Garden 60, Alpine 75, Tropical 90)
  - Chainsaw, an upgrade of the axe (40)
  - Leaf mulch (25), which makes deciduous trees drop leaves and adds the mulch tool
- Options in a run has a Main menu button that ends the run.

### Tools
1 Watering can, 2 Axe (or Chainsaw once upgraded), 3 Glove (plucks weeds, pulls mistletoe), 4 Trowel (moves young trees and weeds; meant for redecorating and the planned sandbox mode), 5 Leaf mulch (if unlocked).

### Discovery is gated, not lucky
A species only sprouts where its need is met (Pioneer, Shade, Loner, Climber, Companion, Water). There is no lucky fallback any more. Every biome has at least one species that grows anywhere. A sprout where nothing can grow dies.

### Prices and drops by rarity
| Rarity | Sapling price | Sap drop roughly every |
|---|---|---|
| Common | 100 | 14 s |
| Uncommon | 200 | 11 s |
| Rare | 300 | 8.5 s |
| Legendary | 500 | 6.5 s |

Mystery Seeds cost 50 everywhere. Deciduous trees drop leaves (with leaf mulch unlocked), conifers drop pine cones.

### Weeds
Weeds start tiny and grow to full size in about 15 s. A full-grown weed spreads a copy of itself nearby every 24 to 36 s (14 at most). Wild weeds only appear once the first tree of the run has been found.

### Fruit (art still needed)
Apple, Crabapple, Lemon, Orange, Peach, Cherry, Olive, Walnut, Chestnut, Mango, Coconut, Banana, Cacao pod, Date, Persimmon, Prickly pear, Baobab fruit, Sausage fruit, Pine nut.

---

## Round 7 (implemented)
- **Saved run:** plants, weeds, drops, weather, clock and resources are written every 4 seconds and when the tab closes. The main menu shows Continue. Starting a new run replaces the saved one.
- **Mulch charges:** leaves fly into the mulch tool. Three leaves fill it once, and a number shows the uses left.
- **Header:** 200 px tall, never scrolls. Cards use one row while there is room, then compact rows.
- **Palette tab:** sprites are cut into flat colour regions, remapped, traced to SVG and saved into the game. Results live in `public/art/norm`, vectors in `assets/svg`, settings in `src/data/normalized.json`. Files in `assets` and `public/art/idle` stay untouched, and deleting an entry restores the original.
- **Pets:** see PETS.md (proposal).

---

## Round 8 (implemented)
- **Friends:** see FRIENDS.md.
- **Tips:** one short sentence the first time something matters (`src/tips.js`). Each shows once ever. Options has Show tips again.
- **Sprites** are drawn at their exact screen size (`src/engine/raster.js`), so the browser never has to shrink them.
- **The tool cursor** is drawn by the game so it can bop.
- **Analysis and open decisions:** see ANALYSIS.md.

---

## Round 9 (implemented)
- **Plagues:** see PLAGUES.md.
- **Goal:** collect a set amount of sap in one run. Spending it does not set you back. Finishing a place opens the next stop on the world map and pays wood.
- **Route:** Temperate (Central Europe) 3,000, Orchard (Spain) 4,000, Savannah (East Africa) 5,000, Tropical (Indonesia) 6,000, Zen Garden (Japan) 7,000, Alpine (Rocky Mountains) 8,000, Desert (Sonora) 9,000, Swamp (Everglades) 10,000.
- **Temperature is gone.** Heat dries the soil 1.8 times as fast. Succulents need half the water. Sandstorms only hurt plants that are not next to a grown tree and not mulched. In the Alpine biome snow piles up on trees, breaks a branch if ignored, and waters the roots when shaken off with the glove.
- **Music:** one song per biome, menu and plague, set in the sound editor (`src/data/music.json`). Songs come from `/music` and are copied to `public/music` when Vite starts.
- **Friends:** Butters makes grown trees drop double sap for 45 seconds. Arachne guards her tree.
- **Asset lab:** sort by certainty, filter to doubtful names.
- **Wood** now buys Chainsaw, Leaf mulch and Spray gun.

---

## Round 10 (implemented)
- **Plagues:** slugs, rats, desert rats and moths added, pests tied to biomes, tools locked, plague ends early when all pests are gone. See PLAGUES.md.
- **Friends:** pick one of three for every grown tree, no names, 13 animals, unlocked with wood. See FRIENDS.md.
- **Route:** Temperate (Eastern Europe), Orchard (Spain), Savannah (East Africa), Tropical (Indonesia), Zen Garden (Japan), Taiga (Siberia, was Alpine), Desert (Sonora), Swamp (Everglades). The start sap is 100 plus 50 for every further stop.
- **Sleep** heals 2.5 times as fast. Any plant without a problem sleeps at night.
- **Ivy** (Temperate, Orchard, Swamp, Zen Garden) climbs the bark. It stops trees below stage 5 from growing, bigger ones do not mind.
- **Discovery:** weeds, ivy and mistletoe are discovered when the player removes them, pests after their first plague.
- **Status icons** live in a layer above all sprites and never cover their own tree's eyes.
- **Credits** are on the main menu.
- **Shop cards** show only the picture and the price.

---

## Round 11 (implemented)
This replaces what older rounds say about the axe, wood, unlocks, prices and the Orchard.
- **Pioneers first:** until 3 plants stand, only pioneers sprout, a shrub first where there is one. Buying other species is locked until then. If the garden dies back below 3, it starts over with pioneers.
- **Sap:** a drop is worth a tenth of the tree's price. Common 100, uncommon 300, rare 600, legendary 1,000.
- **Wood** is spent during a run in the Workshop (click the wood). Leaf mulch 6, Wide spout 8, Chainsaw 10, Thick glove 14, Spray gun 25. Only dead trees give wood.
- **No axe tool:** the glove turns into an axe over a dead tree. Living trees can not be cut.
- **Experience** unlocks friends for the next run. See `FRIENDS.md`.
- **Pine cones** fill the mulch tool like leaves.
- **Leaves:** every deciduous tree is green by default. Trees drawn in autumn keep those colours for autumn, trees drawn in bloom bloom in spring. Without real seasons (Savannah, Tropical) they still bloom and turn, but never stand bare.
- **Thirst:** seeds ask for water below 55 percent, damage still starts at 25.
- **Tips** make the plant they talk about blink.
- **Orchard** is called Mediterranean.
- **Bot check (one run each):** Temperate goal after 8.4 minutes with seeds only, 7.0 when breeding the priciest tree. Mediterranean 5.2, Swamp 9.9. Mediterranean is too quick now.

---

## Round 12 (implemented)
This replaces what older rounds say about seasons, winter art, backgrounds and leaf mulch.
- **Seasons are gone.** No autumn colours, no bare trees, no season setting. Snow only falls in the Taiga. Trees known for their flowers wear them all year, all other deciduous trees are green. The old code and winter art are in git, last in commit `5a67bd5`.
- **Leaf mulch** arrives in the workshop together with the Woodlouse (level 5).
- **Waterside:** new need, for plants that only sprout on the wet ground around a pool. Red Mangrove in the water, Black Mangrove beside it, White Mangrove on dry land, as on a real coast.
- **Zen Garden** has one pond, for the lotus.
- **Tumbleweed** rolls in from the side and plops down, in Desert and Savannah.
- **Backgrounds** are drawn by `src/engine/backdrop.js` as SVG at screen size. Mountains, houses, water and ground are drawn by the script, all plants are our own sprites without faces. A haze tints them, so only plants in the garden have black outlines. One landmark per place has a small face. Drawn after photos: Bieszczady, Alhama de Granada, Everglades, Picacho Peak, Ryoan-ji, Ergaki, Taman Negara. Kilimanjaro and Fuji are from memory.
- **Tropical** is a Malayan rainforest with a tea-coloured river, and its stop on the map is Malaysia. The first version, a beach with a volcano island, is kept in the script as `beach` for a later coast biome.
- **Decided:** the spray gun stays without a tank, friend picks stay one per grown tree, no resin.

## Round 13 (implemented)
- **New:** Camphor Bush and River Bushwillow (Savannah), Cinnamon and Rainbow Eucalyptus (Tropical).
- **Renamed:** Southern Magnolia is Sweetbay Magnolia, Bitternut Hickory is Water Hickory.
- **Art:** Frangipani is green, Thatching Grass has its face on the ground patch, Soaptree Yucca has a new drawing. No houses in the backgrounds.
- **Suggested swaps** per biome are at the end of `SPECIES.md`.
- **Name ideas**, checked 23 December 2026 against Steam search and the .com register, not against trademarks. Free on both: Canopeace, Canopals, Arbormony, Treequarium. Barkestra is not on Steam, but barkestra.com was registered in November 2025. Ruled out by the user: Treemble, Sap Happy, Rootine.

---

## Round 14 (implemented)
- **Name:** Canopals at first, replaced by Canopeace in round 16.
- **File names:** every plant file and id is the plant's name (`english-oak`, `red-maple`). `src/data/renamed.json` maps the old ids, and the game uses it to read old saves.
- **One plant list:** `src/data/catalog.json` is edited by hand. `ASSETS.md` has the steps for a new plant.
- **Pictures:** all plant sources are 512 x 512 and carry no metadata.
- **Red Maple and Japanese Maple** are red again. All other deciduous trees stay green.
- **Shop, lexicon and cards:** every plant fills the same square, tall or wide.
- **Header:** Lexicon, Glossary and Options are icons with a tooltip. The weather icon sits below the header at the top right, and is gone in clear weather.
- **Sun and moon** are icons that bop. The heat wave keeps its own sun (`icons/heat.png`).
- **Map:** `box` in `biomes.js` says where the drawing sits inside its icon, so each one is centred and fits its circle.
- **Backgrounds:** plants cast a soft shadow, the tall Mediterranean trees stand behind the near ridge, the Swamp treeline is lower so the sun and moon show. Rocks and grass (`assets/decor`) are traced to `src/data/decor.json` and coloured per biome.
- **Biome icons:** new ones for Mediterranean and Tropical. The old ones are kept as `grove` and `beach`.
- **Credits** name Magnific for the art.
- **Aphids** double about every 2.3 seconds (was 1.3) and the swarm stops growing at a smaller size. Simulated beginner, first plague, 6 trees: about 2 lost, was 3 to 4. Skilled player, sixth plague, 16 trees: about 3 lost, was 5 to 6.

---

## Round 15 (implemented)
- **Species and biomes stay as they are.** The lexicon says where each plant comes from.
- **Decoration** is only your art now: `grass1`, `rocks1`, `rocks2` and `fern` (cut out of its pot), in pale colours per biome. Drawn grass tufts, stones, flowers, mushrooms, fallen leaves, lily pads and ferns are gone.
- **Layers:** decoration stands between the plants, sorted by where it touches the ground. A rock in front of a tree is drawn in front of it.
- **Watering** counts at once: at least 80 percent water, the icon goes, a splash is seen and heard. Kept under the can, a plant splashes again about every second. A heat wave does nothing for 25 seconds after watering.
- **Experience** is counted when a run ends, with a summary. A run ends with Travel on, End run in the options, or when a new run replaces the saved one. Save and leave keeps it.
- **First plague:** waits for the first friend. In the Tropics it can come without one.
- **Fruit tag** just says Bears fruit.
- **Header:** the boxes for sap and wood keep their size, long numbers get a smaller font.
- **Screen sizes:** checked at 1920 x 1080, 1366 x 650, 1280 x 720, 1024 x 768, 2560 x 1440, 844 x 390, 768 x 1024 and 390 x 844. `measure()` in `play.js` sets three lengths: `Z` for the garden, `UI` for header and tools, `PZ` for windows. Tall screens get a header with two rows.
- **Release:** `docs/itch.md`. The build holds the game only, without asset lab and sound editor.

---

## Round 16 (implemented)
- **Name:** Canopeace. Saves made under the older names move over once, when the game starts. The project folder keeps its old name.
- **Music:** Zanzibar in the Savannah and Sauropod Spotting in the Tropics, both by Kevin MacLeod. They replace Arid Foothills and Space Jazz, which stay in your `music` folder.
