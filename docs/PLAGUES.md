# Plagues

**Order of events:** the music fades, the alarm rings three times, the choir sings with "Ye who stands in defiance of God...", and the swarm breaks out on its last note. New pests arrive for 30 seconds. The plague ends as soon as no pest is left, even if more were on their way. Then the song fades back and a new pest gets its discovery card.

| Plague | Where | Hits | What they do | Song |
|---|---|---|---|---|
| Locusts | everywhere | 3 | fly to a tree in droves and nibble its crown | Killers |
| Termites | Desert, Savannah, Tropical | 3 | crawl to a trunk and bite | Burn the World Waltz |
| Aphids | Temperate, Mediterranean | 3 | hop on and double about every 2.3 seconds, up to a limit that grows with the garden | Rhinoceros |
| Slugs | Temperate, Mediterranean | 6 | slow, eat every tree, seedling and weed they touch | Nano Hoedown |
| Rats | everywhere else | 3 | four waves, spread over many trees, eat seedlings in one bite | Ready Aim Fire |
| Desert rats | Desert, Savannah | 3 | the same, also called Plague of Rats | Ready Aim Fire |
| Moths | everywhere, only at night | 3 | land, lay eggs, fly on. Eggs (1 hit) hatch after 3 seconds into three grubs (2 hits) | Reformat |

- **First plague:** needs 5 living trees, 3 of them big, and 250 sap collected. The very first one ever also stops the game and explains itself.
- **After that:** needs 4 trees, 2 of them big. The pause is 75 to 195 seconds, plus 20 seconds for every tree lost, so a wounded garden can recover.
- **Tools:** only the glove and the spray gun work. The spray gun needs one puff, two for slugs. The Thick glove (14 wood) counts every swat double.

Numbers live at the top of `src/pests.js`.

## Bot results
Average trees lost per plague, no friends, glove only. The bot sees everything and never panics, so people will lose more.

| Garden | Locusts | Termites | Aphids | Slugs | Rats | Moths |
|---|---|---|---|---|---|---|
| 6 trees, first plague, fair player | 0 | 0.5 | 0.5 | 0.3 | 0.5 | 0 |
| 10 trees, third plague, fair player | 4.5 | 2.8 | 3.8 | 3.8 | 6.3 | 5.8 |
| 10 trees, third plague, good player | 1 | 1.3 | 1.8 | 0 | 0 | 0 |
| 10 trees, third plague, near perfect | 0 | 0 | 0 | 0 | 0 | 0 |
| 16 trees, sixth plague, good player | 5.5 | 3.3 | 4 | 4.5 | 1.3 | 2.5 |

With the spray gun the same bot lost nothing. The aphid column is from before they were slowed down in round 14, they are milder now.

## More pests, by biome (ideas)
| Biome | Pest | How it could play |
|---|---|---|
| Swamp | Mosquitoes | leave trees alone but steal sap drops |
| Swamp | Beaver | one big animal with lots of health, fells a tree if nobody stops it |
| Taiga | Bark beetles | hide inside conifers, only hittable when they come out |
| Taiga | Moose | walks through and eats young trees |
| Zen Garden | Deer | bow first, then eat blossoms. Leave when swatted once |
| Zen Garden | Japanese beetles | drop from the sky onto one tree and strip it |
| Tropical | Leafcutter ants | walk in one long line and carry leaves away. Break the line to stop them |
| Tropical | Monkeys | steal fruit and throw it at the glove |
| Savannah | Elephant | a boss. Pushes over a tree unless hit very often |
| Desert | Scorpions | sting the glove, it stops working for a second |
| Mediterranean | Crows | steal seeds and sap from the ground |
| Everywhere | Caterpillar | slow, eats one crown, turns into a butterfly if left alone |

## What wood could still be for (ideas)
Since round 11 wood buys tool upgrades during a run (Leaf mulch, Wide spout, Chainsaw, Thick glove, Spray gun). Still open: duck pond, frog log, nets against locusts, sticky bands against crawlers, sprinkler.
