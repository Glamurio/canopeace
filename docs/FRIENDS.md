# Friends

**One rule:** whenever a tree is fully grown, you pick one of three friends. It is free.

- The three are drawn at random from all unlocked friends. The same animal can come more than once.
- Ant, earthworm, butterfly and stag beetle are there from the start. The others unlock by playing, one per level, and can show up from the next run on.
- There is one friend per grown tree at most. If you lose trees, you get no new pick until you have more grown trees than friends.
- Friends that live on a tree hop to the next free one if it goes. If there is none they drop to the ground and wiggle until one is free.
- Boosts show as leaves (growth), gold dust (more sap) and blossoms (pollinated), never as text.
- Right click a friend or a tree to read about it.

| Friend | Lives | Level | At most | What it does |
|---|---|---|---|---|
| Red Wood Ant | ground | start | | picks up sap |
| Earthworm | ground | start | | a visited plant grows twice as fast for 45 seconds |
| Butterfly | air | start | | a visited grown tree drops sap twice as often for 45 seconds |
| Stag Beetle | trunk | start | 3 | twice the wood from dead trees |
| Woodlouse | trunk | 5 | 2 | brings Leaf mulch to the workshop. Leaf mulch needs one leaf less |
| Cicada | trunk | 2 | | every tree drops sap every 40 seconds |
| Goose | ground | 1 | | eats weeds |
| Eurasian Jay | ground | 3 | 2 | buries a Mystery Seed about once a minute, up to 28 plants |
| Garden Spider | crown | 4 | | guards its tree, pests stick to the web |
| Beehive | crown | 6 | | three bees, a pollinated tree's next sap drop is doubled |
| Woodpecker | trunk | 8 | | hunts aphids, termites, grubs and eggs |
| Common Starling | ground | 9 | | hunts locusts and moths in the air |
| Cat | ground | 7 | | hunts rats, slugs and termites |

**Experience** is counted when a run ends: 1 for every 10 sap collected, 15 for a new species, 20 for a survived plague, 80 for a finished place. Levels at 80, 200, 360, 560, 800, 1,100, 1,450, 1,850 and 2,300.

Numbers live in `src/friends.js`. Sprites come from `tools/friends.py`, `tools/bugs.py` and `tools/critters.py`. Trunk and crown spots of every tree come from `tools/perches.py`.

## Ideas, not built
| Role | Animal | What it would do | Real reason |
|---|---|---|---|
| Sandstorms | Camel, wanderer | lies down in a storm, plants behind it are safe | camels sit out sandstorms (general knowledge) |
| Weeds | Ground beetle, wanderer | stops weeds from spreading | ground beetles eat large numbers of weed seeds |
| Swamp | Frog, homebody at the water | snaps flying pests near its pool | frogs eat insects |
| Swamp | Duck, wanderer | eats slugs and locusts on the ground | ducks are used against slugs, and one can eat more than 200 locusts a day, according to a Chinese researcher in 2020 |
| Taiga | Owl, homebody in the crown | only awake at night, hunts rats and moths | owls hunt at night |
| Zen Garden | Koi pond, building | heals trees next to it | none, pure mood |
| Tropical | Sloth, homebody | its tree takes half the damage | none, just very relaxed |
| Tropical | Toucan, wanderer | spreads rare seeds | toucans spread seeds of big fruit |
| Savannah | Meerkat, wanderer | stands up and warns ten seconds earlier | meerkats post guards |
| Savannah | Secretary bird, wanderer | stomps ground pests | it kills snakes by stomping |
| Mediterranean | Hedgehog, wanderer | eats slugs at night | hedgehogs eat slugs and beetles |
| Everywhere | Ladybird, wanderer | eats aphids | eats them by the hundred |

## Sources
- Ducks: https://www.pressreader.com/uae/gulf-news/20200228/281526523092363
- Spider silk: https://pmc.ncbi.nlm.nih.gov/articles/PMC3565514
- Geese: https://www.fao.org/3/y4359e/y4359e0e.htm and https://research.fs.usda.gov/treesearch/5400
- Ground beetles: https://pmc.ncbi.nlm.nih.gov/articles/PMC7652833
- Woodpeckers: https://blogs.illinois.edu/view/7447/507927
- Frost protection: https://www.fao.org/4/y7223e/y7223e0c.htm
- Orangeries: https://www.nationaltrust.org.uk/features/a-history-of-glasshouses-orangeries-and-potting-sheds
