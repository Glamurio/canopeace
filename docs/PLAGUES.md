# Plagues

Trees get scared, needs and the clock stand still, tools turn angry. The music fades, the alarm rings three times, the text appears, then the swarm comes in from every side with its own song. New pests stop after 30 seconds. When the last one is gone the biome's song fades back in.

| Plague | How they move | Damage | Song |
|---|---|---|---|
| Locusts | fly in droves, flutter around crowns, switch trees every few seconds | 0.25 every 0.3 s each | Killers |
| Termites | crawl on the ground, hang on to trunks | 1.55 every 0.95 s each | Burn the World Waltz |
| Aphids | hop in, stick to a tree, jiggle, multiply every 2 to 3 s | 0.45 every 0.8 s each | Rhinoceros |

- **When:** first one once 4 trees are alive and one is nearly grown. The gap shrinks from about 3 minutes to 70 seconds as the garden fills up.
- **How many:** grows with the number and size of trees, plus 14 percent for every plague survived in this run.
- **Glove:** three hits each, and it hits everything under it. **Spray gun** (60 wood): one puff.
- **Arachne** catches whatever comes near her tree. Butters does not fight.
- A destroyed tree makes termites and aphids bounce off to the next one.
- Reloading does not help. The same plague starts again.

Numbers live in `src/pests.js`. Sprites come from `assets/pests` through `tools/bugs.py`, angry tools from `tools/angry.py`.

## Bot results (18 minutes, not a playtest with people)
- The first two or three plagues cost 0 trees. From the fourth on, a careful bot with the glove loses 1 to 7 trees a time, a sloppy one up to a whole garden.
- Goals took 8 to 13 minutes in Temperate, Orchard, Tropical, Alpine and Swamp. Savannah and Zen Garden were not tried. The Desert missed its old goal of 9,000 (5,400 sap after 15 minutes), so the goal is now 6,000. That new number was not re-run.

## More pests, easiest art first
| Pest | How it could play | Art |
|---|---|---|
| Caterpillar | slow, eats a growing hole into one crown, turns into a butterfly if ignored | very easy |
| Snail or slug | slow and tough, eats sprouts only | very easy |
| Mosquito | does nothing to trees, steals sap drops | very easy |
| Bark beetle | burrows into conifers, only shows when it comes out | easy, any beetle |
| Mole | pops up and throws young plants out of the ground | easy |
| Crow | takes seeds and sap drops from the ground | easy |
| Squirrel | steals cones and fruit | easy |
| Goat or deer | one big visitor with lots of health, eats sprouts | easy |
| Stink bug | leaves a cloud that hides trees | medium |
| Spider mite | tiny red dots, only in Heat | hard, too small to read |

## What wood could be for
| Idea | What it does | Real thing |
|---|---|---|
| Duck pond | ducks snap up pests nearby | ducks were proposed against the 2020 locust outbreak |
| Nesting box | a great tit picks off one pest every second | general knowledge |
| Frog log | a frog catches pests in reach with its tongue | general knowledge |
| Sticky band | wrapped around a trunk, stops the next 10 crawlers | general knowledge |
| Net | covers one tree, locusts cannot land | netting gives some protection |
| Sprinkler | waters everything near it | |
| Beehive | more sap from trees in bloom | |
| Bigger glove, longer spray | permanent upgrades | |

Suggested split: permanent upgrades in the main menu, buildings placed during a run. Both paid with wood, so felling a tree becomes a choice.
