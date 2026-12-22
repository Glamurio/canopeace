# Game analysis (round 8)

**Since then (round 9):** temperature is removed, every biome has a sap goal that pays wood, plagues threaten the garden, and succulents need half the water. The numbers below describe the game before that.

How it was measured: a bot played the real game code for 24 minutes per run (8 days, one full year), two runs in each of the 8 biomes. The careful bot does one chore per second, the careless one does one every 6 seconds. Both pick up every drop, plant up to 14 trees, clear weeds, and never fell living trees. It is a rough guide, not a playtest with people.

## Temperature
| | Careful bot | Careless bot |
|---|---|---|
| Plants killed by thirst | 0 | 149 |
| Plants killed by temperature | 0 | 7 |
| Plants killed by lightning | 0 | 5 |
| Plants too hot or too cold, worst biome (Swamp) | 3.7 percent of the time | 4.1 percent |
| Plants too hot or too cold, Desert, Savannah, Tropical | 0 | 0.1 percent or less |

**Verdict: redundant in the normal game.** Trees only sprout in their home biome, so they already fit its climate. When it does strike, the player cannot respond. It adds two tags, two statuses, two glossary entries and a thermometer to learn, for almost no effect.

**Proposal for the normal game:** remove the thermometer, the two statuses and the degree tags. Keep the weather itself. A heat wave dries the soil faster, which the player can answer with water. Winter stays a look, plus snow.

**Proposal for later, after a biome is beaten: Botanic Garden mode.** Plant any discovered tree anywhere.
- No degrees. Every tree is one of three kinds: Snowy, Mild or Sunny. So is every biome.
- One rule: a tree away from home needs a glass house. That is all a child has to know.
- Snowy: Alpine. Mild: Temperate, Orchard, Swamp, Zen Garden. Sunny: Desert, Savannah, Tropical.
- Without a glass house it slowly loses health and shows one status, Homesick.
- Glass houses cost wood, so wood gets a use inside a run.
- Today's degree ranges would not work for this. 50 of the 78 foreign species would survive a whole year in Temperate, and 87 of 88 in Tropical, without any help.

**What people do in real life**
- Against cold: cloth covers, trunk wraps, painted trunks, sprinklers that coat buds in ice, wind machines, heaters.
- Tender trees: orangeries. Orange trees stood in tubs, inside in winter and out in the garden in summer.
- Against heat: shade, water and mulch.

## The bigger problems
1. **Nothing to do with sap after about 5 minutes.** A careful player earns about 220 sap by minute 3, 1,600 by minute 6, then around 2,500 every day. The five friends cost 950 together, less than half a day of income. Suggestion: goals, see 2.
2. **There is no way to win, so nothing can be "beaten".** Suggestion: three simple goals per biome, for example grow 5 kinds of tree, grow one rare tree, have 3 friends. All three done means the biome is beaten, gives wood and opens Botanic Garden mode there.
3. **Nothing threatens the garden.** Insaniquarium works because aliens interrupt you. The careful bot never lost a plant. Suggestion: one pest, caterpillars that nibble leaves until clicked. It gives Arachne her job.
4. **Water does all the work.** 149 of the 161 careless deaths were thirst, 62 of them in the Desert. Fine as the core, but the Desert is much harsher than biomes that unlock later (Savannah 20, Tropical 8). Suggestion: cacti lose water at half speed, as they do in real life.
5. **Wood fights with growing.** All unlocks cost 430 wood and a big tree gives 5 or 6, so a player has to fell roughly 80 grown trees. Staggle halves that. Suggestion: goals pay wood too, so nobody has to cut a garden they love.

## What already works
- The first minutes: first sap after about a minute, first grown tree after 3 to 4 minutes, which is exactly when friends open up.
- Where you plant decides what grows. It is the most original idea in the game.
- Friends raise sap income by roughly 15 percent (Wormy and Cady, bot figures). Helpful, not required. Anton is worth more to people than to the bot, which never misses a drop.
