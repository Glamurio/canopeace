# Insanigrove: design notes (draft 1)

An Insaniquarium-style idle/clicker about trees, set in a glass terrarium.

## Core loop (yours, annotated)

1. **Seed & sprout**: drop a seed (`sprout` → `sapling` → species art). Each stage swaps the sprite. The face anchor already exists for all three.
2. **Drop & sweep**: mature trees pop currency (sap droplet, golden acorn, resin coin; all three are drawn in `public/art/ui`). Click, or drag-sweep, to collect. Missed drops rot after ~6 s, or a critter eats them.
3. **Invest & unlock**: new species, soil tiers, automation, critter helpers.
4. **Survive the threat**: pests and weather break the zen. Bonk, spray, or sacrifice.
5. **Prestige / biome shift**: fill the Canopy Meter to unlock the next plot. The seed index is permanent.

## The face is the UI

Every tree's mood is readable at a glance, so no HP bars are needed:

| Stimulus | Face | Notes |
|---|---|---|
| Healthy, idle | `neutral` | Default. |
| Just watered | `happy` | ~2 s, then back to neutral. |
| Fertilised / petted / helper nearby | `blush` | Petting = hover-hold. A small yield buff while blushing. |
| Water < 35 % | `thirsty` | Sweat drop. First warning. |
| Water < 10 % or pest biting | `sad` / `wilted` | Yield stops. |
| Night / winter dormancy | `sleepy` | No drops, but no water drain either. |
| Pest wave announced | `shocked` | Every tree reacts at once: a great telegraph. |
| Bonked by mistake (you hit the tree, not the pest) | `dizzy` | Short yield penalty. Teaches aim. |
| Grumpwood nearby / over-watered | `angry` | |
| Dead | `dead` (x_x) | Leaves a **Withered Tree** (`dry-tree`), which can be cleared or revived. |

## Species roles (mapped onto the Insaniquarium cast)

- **Guppy → Sapling producers**: cheap meadow trees (Laurel Bush, Aspen, Linden) with a small, steady sap drip.
- **Carnivore → Fruit trees**: Apple, Plum and Olive drop fruit that **critters eat**. Feed a critter fruit and it drops coins.
- **Star Potion → Blossoms**: Cherry Blossom, Peach and Magnolia periodically shower petals that multiply the next drops.
- **Stinky (auto-collector) → Willow**: its hanging fronds sweep up any drops beneath it.
- **Niko (pearl) → Ancient Oak**: an occasional big golden acorn that must be clicked fast.
- **Itchy (pest fighter) → Cactus / Devil's Hand**: damages pests that land on adjacent trees.
- **Zorf (feeder) → Banyan**: auto-waters neighbours via its aerial roots.

## Upgrade lines (same plot slot, buy to evolve)

- Apple → **Golden Apple** → Crabapple *(sideways, wild variant)*
- Oak → **Ancient Oak** → Treehouse Oak *(overlay `tree-house_*`, unlocks a helper home)*
- Cherry Blossom → **Sakura**
- Baobab → **Giant Baobab**, plus Boab as the savannah alternative
- Swing Elm / Tire-swing Oak = "happy" trees: a constant small blush aura for neighbours
- Spruce → Snowy Pine → Festive Fir *(winter event only)*
- Sprout → Sapling → **Aspen** (`tree_2036009` reads as an "almost grown" stage, a nice optional 3rd step)

## Biomes (each with locked species, a hazard and an icon)

| Biome | Icon | Locked species | Signature hazard |
|---|---|---|---|
| Meadow (start) | `trees_6418637` / `forest_789442` | Oak, Linden, Cherry, Maples, Topiaries | Caterpillars |
| Orchard | `forest_11145567` | Apple line, Plum, Olive, Persimmon, Walnut | Birds steal fruit |
| Savannah | `savannah` (salvaged) | Baobabs, Boab, Bottle Tree, Acacia, Stone Pine, Mimosa | **Wildfire** (`burning-tree` → `deforestation` stumps) |
| Desert | `desertification` | Saguaro, Date Palm | **Drought**: water drains 2× (Bottle Tree is immune) |
| Bog | – (needs icon) | Willow, Cypress pair, Lombardy Poplar | Over-watering = rot (`angry`) |
| Alpine / Taiga | `forest_3105535` | All firs and snowy variants | **Frost**: trees swap to their snow sprite and go `sleepy` |
| Tropical | – (needs icon) | Banyan, Mango, Banana, Palms, Sausage Tree, Rainbow Eucalyptus | Monkeys / storms (`tree_9113311` snapped trunk) |
| Neon Grove (endgame) | – | Toadstool Tree, Cloud Tree, Jacaranda, Wisteria | Grumpwood invasion |

The snow and autumn variants in the pack (`tree_4051426`, `tree_2204397`, `tree_2204385`, `winter_*`, `autumn_*`) also support a **season clock** inside a biome: deciduous species swap sprite per season instead of being separate species.

## Threats

- **Caterpillar** (drawn, `ui/caterpillar.svg`): crawls up a trunk and drains yield. Bonk it.
- **Aphid swarm**: many tiny targets. Spray works better than the mallet.
- **Woodpecker**: can't be bonked. Scare it off by clicking near it, not on it.
- **Wildfire**: spreads to neighbours unless you water, or sacrifice (fell) a tree as a firebreak.
- **Grumpwood** (`tree_1662758`): spawns where a dead tree was left too long. A mini-boss that angers adjacent trees.

## Ideas worth prototyping

- **Grafting**: drag a mature tree onto another to make a hybrid entry in the index (Apple + Cherry = "Blossom Apple"). This makes "100/100 species" achievable without drawing 100 new trees.
- **Sweep combos**: one drag that collects 5+ drops multiplies them (`drop.sweepCombo` sfx).
- **Mood chain**: a happy tree slowly raises the mood of its neighbours, which rewards planting layouts.
- **Pet to blush**: hovering on a tree for 1 s gives `blush` plus a tiny buff. Very cheap, very charming.
- **Index trophies**: the seed index uses the original face-baked art. The in-game trees use the dynamic faces.
