exec(open('species.py').read())
for k in ['tree_1662743','cypress_7160172_b','pine_5415075_a','pine_5415075_b','tree_1662737','tree_1662726','tree_2880702']: S.pop(k,None)
for k in ['tree_2204385','tree_2204397','tree_4051426']: OTHER.pop(k,None)
E='entity'
S['willow']=(E,'Weeping Willow','Salix babylonica','forest',1.0,'deciduous','Northern China','Its bark contains salicin, the natural compound that inspired aspirin. Willows love wet ground and grow fast along rivers.')
S.pop('willow_7160207')
OTHER['willow_7160207']=('unassigned','Unknown (old "willow")','','-',0.9,'deciduous','','Not a weeping willow. Tiered drooping canopy, grumpy face. Needs an identity or a cut.')
OTHER['sprout_1662728']=('seedling','Mystery Sprout','','any',0.3,'none','','What a bought seed becomes. Nobody knows what it will grow into.')
# --- biome moves: proper Savannah ---
for k in ['baobab_3974443','baobab_7160131','boab-tree_3519698','bottle_2424259','savannah_5855077','flower_2595920','tree_9702660']:
  v=list(S[k]);v[3]='savannah';S[k]=tuple(v)
v=list(S['cypress_7160172_a']);v[1]='Italian Cypress';S['cypress_7160172_a']=tuple(v)
# --- certainty (1-10) that the sprite really shows this species; None = named by the file ---
CERT={'apple-tree_8709776':None,'apple-tree_9466852':6,'apple_7160198':4,'fruit-tree_5892753':3,'olive_7160078':None,'tree_7650988':2,'tree_3974447':6,
'cypress_7160172_a':None,'tree_1662760':7,'pine-tree_5892747':4,
'oak_8340432':None,'oak_7160149':None,'bitternut-hickory_7160227':None,'sassafras_7160239':None,'honey-locust_7160090':None,'tree_2880298':2,'forest_9507676':2,
'tree_7239884':3,'tree_3195842':4,'tree_1662746':6,'tree_7803795':2,'tree_1662738':2,'tree_1662720':3,'tree_1628740':2,'tree_1662764':7,'tree_2036009':1,
'willow':9,'bush_3974451':3,'bush_5892560':3,'bush_7239985':6,
'cactus_7160075':None,'palm-tree_874939':6,
'bottle_2424259':7,'baobab_3974443':None,'baobab_7160131':4,'boab-tree_3519698':None,'savannah_5855077':8,'flower_2595920':4,'tree_9702660':4,
'cherry-blossom_7160065':None,'sakura_14950958':5,'tree_1662742':5,'tree_1662753':6,'tree_2676978':4,'wisteria_7160176':None,'weeping-fig_6609039':8,'tree_877700':2,'tree_5415090':3,
'balsam-fir_7160072':None,'cedar_7160241':5,'christmas-tree_1301856':3,'christmas-tree_2387196':3,'pine-tree_1447903':3,'pine-tree_3632765':3,'pine_2069275':5,'pine_6248093':3,
'tree_1208508':3,'tree_4881633':2,'tree_9113200':3,'tree_9113212':2,'tree_6248040':1,'bush_9113299':3,
'banyan_7160245':None,'mango_7160095':None,'palm-tree_1861749':8,'tree_1662722':9,'jacaranda_7160062':None,'peacock_7160193':6,'tree_3195838':3,'tree_7284239':5,'tree_1662762':3}
WHY={  # what the certainty rests on
'apple-tree_9466852':'apple file name; yellow fruit could also be quince or lemon','apple_7160198':'apple for sure; "crab" is my pick to tell it apart','fruit-tree_5892753':'generic red-fruited tree',
'tree_7650988':'no walnut-specific features','tree_3974447':'flat umbrella crown fits stone pine (or an acacia)','tree_1662760':'clearly a clipped box shape','pine-tree_5892747':'conical clipped conifer; yew is the usual topiary plant',
'tree_2880298':'generic round crown','forest_9507676':'generic broadleaf','tree_7239884':'generic broadleaf with knot-hole','tree_3195842':'multi-stem habit fits hazel','tree_1662746':'patchy, flaking bark is the plane tree hallmark',
'tree_7803795':'generic','tree_1662738':'hand-like branches suggested palmate leaves','tree_1662720':'red-purple crown','tree_1628740':'conical broadleaf','tree_1662764':'narrow column is the Lombardy poplar shape','tree_2036009':'generic young tree',
'willow':'unmistakable weeping willow','bush_3974451':'glossy dark shrub','bush_5892560':'shrub with red berries','bush_7239985':'low clipped hedge',
'palm-tree_874939':'pineapple-like trunk fits Canary Island date palm','bottle_2424259':'file name + swollen trunk','baobab_7160131':'baobab for sure; species is a guess','savannah_5855077':'flat-topped savanna acacia silhouette','flower_2595920':'yellow pom-pom clusters suggest wattle','tree_9702660':'hanging fruit on long stalks',
'sakura_14950958':'sakura for sure; "weeping" is a guess','tree_1662742':'windswept bonsai-style pine','tree_1662753':'small red bonsai-style maple','tree_2676978':'cloud-pad pruning','weeping-fig_6609039':'file says weeping fig; it sits in a bonsai tray','tree_877700':'pom-pom pruning','tree_5415090':'orange crown and fruit',
'cedar_7160241':'cedar for sure; Lebanon is a pick','christmas-tree_1301856':'decorated fir; species unknown','christmas-tree_2387196':'snowy spruce; blue spruce is a pick','pine-tree_1447903':'generic pine','pine-tree_3632765':'generic snowy pine','pine_2069275':'golden conifer = larch in autumn','pine_6248093':'rounded small conifer',
'tree_1208508':'generic spruce shape','tree_4881633':'generic fir shape','tree_9113200':'narrow snowy spire','tree_9113212':'snowy broadleaf','tree_6248040':'pure guess','bush_9113299':'snowy shrub',
'palm-tree_1861749':'brown nuts at the crown','tree_1662722':'bananas are drawn','peacock_7160193':'"peacock flower" is a name used for both Delonix regia and Caesalpinia pulcherrima','tree_3195838':'hanging aerial roots','tree_7284239':'5-petal flowers with yellow centres','tree_1662762':'pagoda-like tiers'}
# --- ecology tags drive seed discovery (see docs/DESIGN.md) ---
ECO={'oak_8340432':'common','tree_7239884':'shade','tree_2880298':'shade','forest_9507676':'shade','tree_7803795':'pioneer','tree_1662738':'common','tree_3195842':'shade','tree_1628740':'pioneer','tree_2036009':'pioneer',
'willow':'pioneer','tree_1662764':'pioneer','tree_1662746':'common','tree_1662720':'rare','bitternut-hickory_7160227':'common','sassafras_7160239':'pioneer','honey-locust_7160090':'pioneer',
'bush_3974451':'shade','bush_5892560':'pioneer','bush_7239985':'common','oak_7160149':'age:oak_8340432',
'apple-tree_8709776':'common','apple-tree_9466852':'near:apple-tree_8709776','apple_7160198':'pioneer','fruit-tree_5892753':'common','olive_7160078':'common','tree_7650988':'alone','tree_3974447':'common','cypress_7160172_a':'common','tree_1662760':'near:pine-tree_5892747','pine-tree_5892747':'common',
'cactus_7160075':'shade','palm-tree_874939':'common',
'savannah_5855077':'common','bottle_2424259':'common','baobab_3974443':'rare','baobab_7160131':'near:baobab_3974443','boab-tree_3519698':'rare','flower_2595920':'pioneer','tree_9702660':'common',
'cherry-blossom_7160065':'common','sakura_14950958':'near:cherry-blossom_7160065','tree_1662753':'shade','tree_1662742':'pioneer','tree_2676978':'near:tree_1662742','wisteria_7160176':'host','weeping-fig_6609039':'rare','tree_877700':'shade','tree_5415090':'common',
'tree_1208508':'common','tree_4881633':'common','tree_9113200':'common','balsam-fir_7160072':'shade','christmas-tree_1301856':'common','christmas-tree_2387196':'rare','pine-tree_3632765':'pioneer','pine-tree_1447903':'pioneer','pine_2069275':'pioneer','pine_6248093':'pioneer','tree_9113212':'pioneer','tree_6248040':'common','cedar_7160241':'rare','bush_9113299':'shade',
'tree_1662722':'pioneer','palm-tree_1861749':'common','mango_7160095':'common','banyan_7160245':'rare','tree_3195838':'host','tree_7284239':'common','jacaranda_7160062':'common','peacock_7160193':'common','tree_1662762':'pioneer'}
SHRUB={'bush_3974451','bush_5892560','bush_7239985','bush_9113299','tree_1662760','pine-tree_5892747'}
# --- wanted: real species we have no (good) art for yet ---
WANT={
'forest':[('Silver Birch','Betula pendula'),('Sycamore Maple','Acer pseudoplatanus'),('English Elm','Ulmus minor'),('Sweetgum','Liquidambar styraciflua')],
'orchard':[('Pear','Pyrus communis'),('Plum','Prunus domestica'),('Peach','Prunus persica'),('Apricot','Prunus armeniaca'),('Lemon','Citrus × limon'),('Fig','Ficus carica'),('Almond','Prunus dulcis')],
'desert':[('Joshua Tree','Yucca brevifolia'),('Foothill Palo Verde','Parkinsonia microphylla'),('Velvet Mesquite','Prosopis velutina'),('Desert Ironwood','Olneya tesota'),('Organ Pipe Cactus','Stenocereus thurberi'),('Quiver Tree','Aloidendron dichotomum'),("Dragon's Blood Tree",'Dracaena cinnabari'),('Boojum Tree','Fouquieria columnaris'),('Desert Willow','Chilopsis linearis')],
'savannah':[('Marula','Sclerocarya birrea'),('Fever Tree','Vachellia xanthophloea'),('Mopane','Colophospermum mopane'),('Whistling Thorn','Vachellia drepanolobium'),('Candelabra Tree','Euphorbia candelabrum'),('Shea Tree','Vitellaria paradoxa'),('Jackalberry','Diospyros mespiliformis')],
'zen':[('Ginkgo','Ginkgo biloba'),('Japanese Cedar (Sugi)','Cryptomeria japonica'),('Moso Bamboo','Phyllostachys edulis'),('Japanese Apricot (Ume)','Prunus mume'),('Camellia','Camellia japonica'),('Hinoki Cypress','Chamaecyparis obtusa')],
'alpine':[('Swiss Stone Pine','Pinus cembra'),('Great Basin Bristlecone Pine','Pinus longaeva')],
'tropical':[('Kapok','Ceiba pentandra'),('Cacao','Theobroma cacao'),('Rainbow Eucalyptus','Eucalyptus deglupta'),('Rubber Tree','Hevea brasiliensis'),('Big-leaf Mahogany','Swietenia macrophylla'),('Brazil Nut','Bertholletia excelsa')],
'shrubs':[('Bracken Fern','Pteridium aquilinum'),('Dandelion (weed)','Taraxacum officinale'),('Stinging Nettle (weed)','Urtica dioica'),('Bramble','Rubus fruticosus'),('Heather','Calluna vulgaris'),('Prickly Pear','Opuntia ficus-indica'),('Barrel Cactus','Ferocactus wislizeni'),('Moss','Bryophyta')],
}
# ---- round 4 ----
S['bamboo']=('entity','Moso Bamboo','Phyllostachys edulis','zen',0.85,'evergreen','China','Bamboo is a giant grass, not a tree. At its peak Moso bamboo can shoot up about a metre in a single day.')
ECO['bamboo']='pioneer'; CERT['bamboo']=9; WHY['bamboo']='clearly bamboo; Moso is the classic giant bamboo'
WANT['zen']=[w for w in WANT['zen'] if w[0]!='Moso Bamboo']
OTHER['savannah']=('biome-icon','Savannah','','savannah',1,'none','','')
OTHER['beach']=('biome-icon','Tropical','','tropical',1,'none','','')
OTHER['water']=('ui-icon','Water','','-',1,'none','','Thirst bubble.')
OTHER['wood']=('ui-icon','Wood','','-',1,'none','','Wood resource.')
# ---- round 5 ----
S['aloe']=(E,'Aloe Vera','Aloe vera','desert',0.35,'none','Arabian Peninsula','A succulent that stores water in its thick leaves. The gel inside has been used to soothe burns for thousands of years.')
ECO['aloe']='common'; CERT['aloe']=9; WHY['aloe']='named and drawn as aloe'
# Swamp: wet-ground trees move in
for k in ['tree_1628740','willow']:
  v=list(S[k]);v[3]='swamp';S[k]=tuple(v)
WANT['swamp']=[('Red Mangrove','Rhizophora mangle'),('Black Mangrove','Avicennia germinans'),('Bald Cypress','Taxodium distichum'),('Water Tupelo','Nyssa aquatica'),('Red Maple','Acer rubrum'),('Sweetbay Magnolia','Magnolia virginiana'),('Pond Cypress','Taxodium ascendens'),('Black Willow','Salix nigra')]
WANT['shrubs']=[w for w in WANT['shrubs'] if '(weed)' not in w[0]]
W='weed'
WEED={
 'dandelion':(W,'Dandelion','Taraxacum officinale','any',0.32,'none','Eurasia','Every fluffy seed head holds up to 200 seeds, each with its own tiny parachute. The wind can carry them for kilometres.'),
 'thistle':(W,'Spear Thistle','Cirsium vulgare','any',0.38,'none','Europe','Its spines protect it from grazing animals, so pastures often end up with thistles where the grass was eaten.'),
 'clover':(W,'White Clover','Trifolium repens','any',0.26,'none','Europe','Clover pulls nitrogen out of the air with the help of bacteria in its roots. Farmers sow it to feed the soil.'),
 'clover4':(W,'Four-leaf Clover','Trifolium repens','any',0.26,'none','Europe','A rare mutation of white clover. Roughly one clover in five thousand has four leaves, which is why it means luck.'),
 'mugwort':(W,'Mugwort','Artemisia vulgaris','any',0.4,'none','Europe and Asia','A tough roadside herb with silvery leaves. Its pollen is one of the big hay fever triggers in late summer.'),
 'nettle':(W,'Stinging Nettle','Urtica dioica','any',0.42,'none','Europe','Tiny glass-like hairs break off when touched and inject an itchy mix. Young nettle leaves are edible once cooked.'),
 'mistletoe':(W,'Mistletoe','Viscum album','any',0.2,'evergreen','Europe','A half parasite that grows on branches and taps the tree for water. Birds spread the sticky seeds from tree to tree.'),
}
WEED['ivy']=(W,'Common Ivy','Hedera helix','any',0.3,'evergreen','Europe and Western Asia','Ivy holds on with tiny sticky rootlets and does not drink from its host. A big tree hardly notices, but a young one gets smothered in shade.')
OTHER.update(WEED)
for k in ['oasis_5808378','fuji_4128307','swamp']: OTHER[k]=('biome-icon',{'oasis_5808378':'Desert','fuji_4128307':'Zen Garden','swamp':'Swamp'}[k],'','-',1,'none','','')
for k,n in [('rain','Rain'),('snow','Snow'),('storm','Storm'),('sun','Heat wave'),('sandstorm','Sandstorm')]: OTHER[k]=('weather-icon',n,'','-',1,'none','','')
for k,n in [('tempcold','Too cold'),('temphot','Too hot')]: OTHER[k]=('status-icon',n,'','-',1,'none','','')
OTHER['water']=('status-icon','Thirsty','','-',1,'none','','')
OTHER['summer']=('season-icon','Summer','','-',1,'none','','')
OTHER['leaves']=('ui-icon','Leaves','','-',1,'none','','Leaves resource, dropped by deciduous trees.')
# ---- temperature comfort (deg C): (coldest, hottest) a tree is happy in ----
# Cold: dormant temperate trees take hard frost; tropical trees get chilling injury above 0.
# Hot: leaf damage starts around 35-48 C, earlier for cool-climate trees (beech, spruce, rowan).
TEMP={
 'oak_8340432':(-30,38),'oak_7160149':(-30,38),'bitternut-hickory_7160227':(-30,37),'sassafras_7160239':(-28,36),'honey-locust_7160090':(-30,40),
 'tree_2880298':(-30,33),'forest_9507676':(-32,34),'tree_7239884':(-28,31),'tree_3195842':(-30,33),'tree_1662746':(-20,40),'tree_7803795':(-30,34),
 'tree_1662738':(-28,32),'tree_1662720':(-28,31),'tree_1628740':(-35,32),'tree_1662764':(-30,35),'tree_2036009':(-35,30),'willow':(-25,36),
 'bush_3974451':(-15,35),'bush_5892560':(-30,36),'bush_7239985':(-20,35),
 'apple-tree_8709776':(-30,35),'apple-tree_9466852':(-30,35),'apple_7160198':(-35,35),'fruit-tree_5892753':(-25,34),'olive_7160078':(-9,42),
 'tree_7650988':(-25,38),'tree_3974447':(-12,40),'cypress_7160172_a':(-15,42),'tree_1662760':(-20,35),'pine-tree_5892747':(-25,32),
 'cactus_7160075':(-7,50),'palm-tree_874939':(-8,48),'aloe':(-2,45),
 'bottle_2424259':(-3,44),'baobab_3974443':(0,46),'baobab_7160131':(2,46),'boab-tree_3519698':(0,46),'savannah_5855077':(-5,48),'flower_2595920':(-7,40),'tree_9702660':(-2,43),
 'cherry-blossom_7160065':(-25,33),'sakura_14950958':(-25,33),'tree_1662742':(-20,38),'tree_1662753':(-25,32),'tree_2676978':(-25,35),'wisteria_7160176':(-25,38),
 'weeping-fig_6609039':(8,38),'tree_877700':(-20,35),'tree_5415090':(-15,38),'bamboo':(-15,38),
 'balsam-fir_7160072':(-40,28),'cedar_7160241':(-25,38),'christmas-tree_1301856':(-30,30),'christmas-tree_2387196':(-40,32),'pine-tree_1447903':(-40,30),
 'pine-tree_3632765':(-40,33),'pine_2069275':(-45,30),'pine_6248093':(-40,34),'tree_1208508':(-40,29),'tree_4881633':(-30,33),'tree_9113200':(-45,27),
 'tree_9113212':(-45,28),'tree_6248040':(-25,33),'bush_9113299':(-35,32),
 'banyan_7160245':(2,42),'mango_7160095':(1,44),'palm-tree_1861749':(8,40),'tree_1662722':(10,38),'jacaranda_7160062':(-3,40),'peacock_7160193':(2,43),
 'tree_3195838':(3,40),'tree_7284239':(5,42),'tree_1662762':(5,42),
}
# leafless winter art that didn't come out clean keeps the summer art (tinted) in winter
WINTER_SKIP={'oak_7160149','forest_9507676','tree_1662764','tree_1662720','wisteria_7160176','pine_2069275'}
NO_MISTLETOE={'cactus_7160075','palm-tree_874939','palm-tree_1861749','aloe','bamboo','tree_1662722'}
# ---- round 6 ----
for k in ['weeping-fig_6609039','tree_1662746']:
  S.pop(k,None); ECO.pop(k,None); CERT.pop(k,None); TEMP.pop(k,None)
v=list(S['apple-tree_9466852']); v[1]='Lemon Tree'; v[2]='Citrus limon'; v[5]='evergreen'; v[6]='South Asia'
v[7]='Lemon trees flower and fruit at the same time, all year round. A single tree can carry blossoms, green fruit and ripe lemons at once.'
S['apple-tree_9466852']=tuple(v); ECO['apple-tree_9466852']='common'; CERT['apple-tree_9466852']=7; WHY['apple-tree_9466852']='yellow fruit on a glossy evergreen crown'
v=list(S['tree_7650988']); v[1]='Sweet Chestnut'; v[2]='Castanea sativa'; v[6]='Southern Europe'
v[7]='Romans planted sweet chestnuts across Europe for their nuts, which were ground into flour. Some trees are over 2000 years old.'
S['tree_7650988']=tuple(v); ECO['tree_7650988']='common'; CERT['tree_7650988']=2; WHY['tree_7650988']='generic broad crown; the new walnut art took the walnut name'
TEMP['tree_7650988']=(-20,36)
NEW={
 'london':(E,'London Plane','Platanus × acerifolia','forest',1.0,'deciduous','Europe (a hybrid)','Its bark flakes off in patches, so the trunk sheds city soot. That is why it lines so many London streets.','common',9,'patchy camouflage bark',(-20,40)),
 'walnut':(E,'Walnut','Juglans regia','orchard',0.95,'deciduous','Central Asia','Walnut roots release juglone, a chemical that stunts many plants nearby. Walnuts like to stand alone.','alone',8,'drawn as a walnut, nuts in the crown',(-25,38)),
 'orange':(E,'Orange Tree','Citrus × sinensis','orchard',0.7,'evergreen','Southeast Asia','The sweet orange is an ancient cross between a pomelo and a mandarin. It never existed in the wild.','common',9,'round orange fruit',(-4,40)),
 'peach':(E,'Peach Tree','Prunus persica','orchard',0.75,'deciduous','China','Despite the name Persica, peaches come from China, where they have been grown for over 4000 years.','pioneer',7,'pink-red fruit on a small tree',(-25,38)),
 'cacao':(E,'Cacao','Theobroma cacao','tropical',0.7,'evergreen','Amazon rainforest','Cacao flowers and pods grow straight out of the trunk. It is an understory tree that needs the shade of taller trees.','shade',9,'pods growing from the trunk',(12,36)),
 'mangrove':(E,'Red Mangrove','Rhizophora mangle','swamp',0.9,'evergreen','Tropical coasts of the Americas','It stands in salt water on stilt roots. Its seeds sprout while still on the tree, then drop and float away.','water',9,'stilt roots, unmistakable',(2,40)),
 'cottonwood':(E,'Eastern Cottonwood','Populus deltoides','swamp',1.0,'deciduous','North America','In early summer it releases seeds wrapped in white fluff that drifts like snow along riverbanks.','pioneer',7,'white cotton tufts in the crown',(-35,40)),
 'joshua':(E,'Joshua Tree','Yucca brevifolia','desert',0.9,'evergreen','Mojave Desert','Not a true tree but a giant yucca. It depends on one tiny moth to pollinate its flowers.','alone',9,'spiky rosettes on forked arms',(-15,48)),
 'candelabra':(E,'Candelabra Tree','Euphorbia candelabrum','savannah',0.95,'none','East Africa','A tree-sized succulent. Its milky sap is toxic and burns the skin, so animals leave it alone.','pioneer',8,'upright cactus-like arms on a trunk',(0,44)),
 'cactus1':(E,'Organ Pipe Cactus','Stenocereus thurberi','desert',0.85,'none','Sonoran Desert','Its flowers open only at night and are pollinated by bats.','pioneer',4,'columns with raised arms; flowers drawn yellow',(-4,50)),
 'cactus2':('shrub','Barrel Cactus','Ferocactus wislizeni','desert',0.4,'none','Chihuahuan Desert','Barrel cacti lean towards the south as they grow, which gave them the nickname compass cactus.','common',7,'round ribbed barrel with flowers on top',(-10,50)),
 'cactus3':('shrub','Prickly Pear','Opuntia ficus-indica','desert',0.55,'none','Mexico','Both the flat pads and the fruit are eaten. The fruit is called tuna in Mexico.','common',9,'flat spiny pads',(-15,48)),
 'cactus4':('shrub','Easter Lily Cactus','Echinopsis oxygona','desert',0.5,'none','South America','Its huge flowers last only a day or two, then it goes back to looking plain.','shade',4,'ribbed column with offsets and a big pink flower',(-5,40)),
}
for k,(role,name,sci,biome,size,leaf,native,blurb,eco,cert,why,temp) in NEW.items():
  S[k]=(role,name,sci,biome,size,leaf,native,blurb); ECO[k]=eco; CERT[k]=cert; WHY[k]=why; TEMP[k]=temp
  if role=='shrub': SHRUB.add(k)
NO_MISTLETOE|={'joshua','candelabra','cactus1','cactus2','cactus3','cactus4','mangrove'}
drop=lambda b,names: [w for w in WANT.get(b,[]) if w[0] not in names]
WANT['orchard']=drop('orchard',{'Peach','Walnut','Orange','Lemon'}); WANT['desert']=drop('desert',{'Joshua Tree','Organ Pipe Cactus'})
WANT['savannah']=drop('savannah',{'Candelabra Tree'}); WANT['tropical']=drop('tropical',{'Cacao'})
WANT['swamp']=drop('swamp',{'Red Mangrove'}); WANT['shrubs']=[w for w in WANT['shrubs'] if w[0] not in ('Prickly Pear','Barrel Cactus')]
OTHER['pinecone']=('ui-icon','Pine cone','','-',1,'none','','Pine cones, dropped by conifers.')
OTHER.pop('leaf_1447904',None)
# conifers drop pine cones; fruit trees drop their fruit (fruit art still to come)
CONIFER_GENERA={'Pinus','Abies','Picea','Cedrus','Larix','Juniperus','Cupressus','Pseudotsuga','Taxodium','Sequoia'}
FRUIT={'apple-tree_8709776':'Apple','apple_7160198':'Crabapple','apple-tree_9466852':'Lemon','orange':'Orange','peach':'Peach',
 'fruit-tree_5892753':'Cherry','olive_7160078':'Olive','walnut':'Walnut','tree_7650988':'Chestnut','mango_7160095':'Mango',
 'palm-tree_1861749':'Coconut','tree_1662722':'Banana','cacao':'Cacao pod','palm-tree_874939':'Date','tree_5415090':'Persimmon',
 'cactus3':'Prickly pear','baobab_3974443':'Baobab fruit','baobab_7160131':'Baobab fruit','tree_9702660':'Sausage fruit',
 'tree_3974447':'Pine nut'}
FACE_TWEAK={'sprout_1662728':dict(dy=-22,scale=0.85)}
# file renamed to lemon.png
for D in (S,ECO,CERT,WHY,TEMP,FRUIT):
  if 'apple-tree_9466852' in D: D['lemon']=D.pop('apple-tree_9466852')
for k,v in list(ECO.items()):
  if v=='near:apple-tree_9466852': ECO[k]='near:lemon'
ECO['tree_1628740']='common'  # swamp needs one species that grows anywhere
# ---- round 7 ----
def ren(k,name,sci,biome=None,leaf=None,native=None,blurb=None,size=None):
  v=list(S[k]); v[1]=name; v[2]=sci
  if biome: v[3]=biome
  if size: v[4]=size
  if leaf: v[5]=leaf
  if native: v[6]=native
  if blurb: v[7]=blurb
  S[k]=tuple(v)
def rate(k,c,why): CERT[k]=c; WHY[k]=why
for k in ['apple_7160198','tree_7803795']:
  for D in (S,ECO,CERT,WHY,TEMP,FRUIT): D.pop(k,None)
NEW7={
 'oak':('English Oak','Quercus robur','forest',1.05,'deciduous','Europe','A single oak can support over 2000 other species, from beetles to birds. No other native tree in Britain feeds so many.','common',8,'named oak; broad crown, stout hollow trunk',(-30,38)),
 'ashtree':('Common Ash','Fraxinus excelsior','forest',1.0,'deciduous','Europe','Ash wood bends without breaking, so it became tool handles, oars and hockey sticks. A fungus called ash dieback is now killing ash trees across Europe.','pioneer',6,'named ash; nothing in the drawing contradicts it',(-28,35)),
 'birch':('Silver Birch','Betula pendula','forest',0.9,'deciduous','Europe and Asia','Birch is one of the first trees to move onto bare land. Its white bark reflects the sun, which keeps the trunk from cracking in winter.','pioneer',9,'named birch, and it has the pale trunk',(-40,32)),
 'poplar':('Black Poplar','Populus nigra','forest',1.0,'deciduous','Europe','One of the fastest growing trees in Europe. Its fluffy seeds only sprout on bare, wet mud, so wild black poplars have become rare.','pioneer',5,'named poplar; the open crown fits black poplar better than the column of a Lombardy poplar',(-30,38)),
 'linden':('Linden','Tilia cordata','forest',1.0,'deciduous','Europe','Bees love linden flowers so much that whole trees hum in early summer. Some lindens are over a thousand years old.','shade',7,'named linden; the tidy dome with fanned branches suits it',(-34,35)),
 'almond':('Almond','Prunus dulcis','orchard',0.75,'deciduous','Middle East','Almonds bloom before their leaves appear, often as early as February. Almost every almond needs a bee visit from a different almond tree.','common',8,'named almond; pink blossom on bare branches',(-15,42)),
 'eucalyptus':('Eucalyptus','Eucalyptus camaldulensis','savannah',1.1,'evergreen','Australia','River red gums can drop whole branches without warning to save water in a drought. Their smooth pale bark peels off in strips.','pioneer',8,'named eucalyptus; pale smooth trunk. The river red gum is my pick of species',(-5,46)),
 'tree_1662746':('Fever Tree','Vachellia xanthophloea','savannah',1.0,'deciduous','Eastern and southern Africa','Its yellow bark can photosynthesise. Settlers blamed the tree for their fevers, but the real cause was the mosquitoes living in the same wet places.','pioneer',7,'yellow trunk; your suggestion, and the bark colour backs it up',(-3,43)),
 'japaneselarch':('Japanese Larch','Larix kaempferi','zen',0.95,'deciduous','Japan','One of the few conifers that drops its needles. They turn golden in autumn, and the cones look like little roses.','pioneer',7,'named Japanese larch; reddish cones fit',(-30,30)),
 'bonsai':('Bonsai','Ulmus parvifolia','zen',0.42,'evergreen','China and Japan','Not a species but an art. Pruning and a small pot keep a normal tree tiny, and some bonsai have been cared for by one family for centuries.','shade',9,'a bonsai for sure; Chinese elm is my pick because it is the most common one',(-8,35)),
 'juniper':('Western Juniper','Juniperus occidentalis','alpine',0.85,'evergreen','Mountains of western North America','Wind and cold twist its trunk on bare high ridges, where some live for over a thousand years. Juniper berries are really tiny soft cones.','alone',7,'named juniper; the twisted trunk points to an old mountain juniper',(-35,33)),
 'pine':('Scots Pine','Pinus sylvestris','alpine',1.0,'evergreen','Europe and Asia','The most widespread pine in the world, growing from Spain to Siberia. The upper bark glows orange.','common',4,'named pine; the warm orange trunk suits Scots pine',(-45,33)),
 'pine2':('Eastern White Pine','Pinus strobus','alpine',1.0,'evergreen','Eastern North America','The soft blue-green needles always come in bundles of five. Tall, straight trunks once became the masts of sailing ships.','shade',3,'named pine; the blue-green colour is the only clue',(-40,31)),
 'pine3':('Bristlecone Pine','Pinus longaeva','alpine',0.8,'evergreen','Great Basin, USA','The longest-lived trees we know of. One in the Great Basin had 4844 rings, so it was already growing when the pyramids were built.','alone',2,'named pine; brown, squat and snow-capped, so I went for the high desert mountain pine',(-40,28)),
 'sequoia':('Giant Sequoia','Sequoiadendron giganteum','alpine',1.3,'evergreen','Sierra Nevada, California','The largest trees on Earth by volume. Their cones stay shut for up to 20 years until the heat of a fire opens them.','rare',8,'named sequoia; massive flared trunk with fire scars',(-20,34)),
 'moneytree':('Money Tree','Pachira aquatica','swamp',0.85,'evergreen','Central and South America','In the wild it grows in freshwater swamps. A tale of a poor man who got rich selling its nuts made it a lucky charm in feng shui.','rare',6,'drawn as a joke tree with coins; Pachira is the real plant called money tree',(5,38)),
 'banana':('Banana Plant','Musa acuminata','tropical',0.75,'evergreen','Southeast Asia','Not a tree but a giant herb. The trunk is made of tightly rolled leaves, and each one fruits once and then dies back.','common',10,'named banana, and bananas are drawn',(10,38)),
}
for k,(name,sci,biome,size,leaf,native,blurb,eco,cert,why,temp) in NEW7.items():
  S[k]=(E,name,sci,biome,size,leaf,native,blurb); ECO[k]=eco; rate(k,cert,why); TEMP[k]=temp
ren('tree_1662722','Plantain','Musa × paradisiaca',blurb='The starchy cousin of the banana. It is cooked rather than eaten raw, and feeds millions of people every day.')
ECO['tree_1662722']='near:banana'; rate('tree_1662722',8,'your call; green stem and big bunch fit')
# replaced sprites, looked at again
ren('oak_8340432','Cork Oak','Quercus suber','orchard',leaf='evergreen',native='Western Mediterranean',blurb='Its bark is peeled off every nine years to make wine corks, and it simply grows back. The freshly peeled trunk is orange red.')
ECO['oak_8340432']='common'; TEMP['oak_8340432']=(-10,42); rate('oak_8340432',5,'the original file says oak; the orange trunk looks like a freshly peeled cork oak')
ECO['oak_7160149']='age:oak'; rate('oak_7160149',8,'the original file says oak; huge hollow trunk')
ren('forest_9507676','Sycamore Maple','Acer pseudoplatanus',native='Central Europe',blurb='Its winged seeds spin down like tiny helicopters. Children in many countries split them and stick them on their noses.')
rate('forest_9507676',2,'was Linden; a generic broad dome with a wide trunk')
ren('pine-tree_3632765','White Fir','Abies concolor',native='Western North America',blurb='The bluish white needles smell of oranges when crushed. It is a popular Christmas tree.')
ECO['pine-tree_3632765']='shade'; TEMP['pine-tree_3632765']=(-35,32); rate('pine-tree_3632765',2,'was Scots Pine; pale blue tips are the only clue')
ren('pine_6248093','Swiss Stone Pine','Pinus cembra',native='Alps and Carpathians',blurb='It grows higher up than almost any other tree in the Alps. A bird called the nutcracker plants most of them by hiding the seeds.')
ECO['pine_6248093']='pioneer'; TEMP['pine_6248093']=(-45,28); rate('pine_6248093',3,'was Common Juniper; dense and rounded like a young stone pine')
# honest second look at everything that was only "named by the file" or changed my mind
for k,c,w in [
 ('bitternut-hickory_7160227',8,'the original file names it; golden autumn crown fits hickory'),
 ('honey-locust_7160090',8,'the original file names it'),('sassafras_7160239',7,'the original file names it; the drawing itself is generic'),
 ('apple-tree_8709776',10,'apples'),('cypress_7160172_a',9,'the original file names it, and the narrow flame shape is right'),
 ('olive_7160078',8,'the original file names it; leaning trunk fits'),('cactus_7160075',9,'classic saguaro with raised arms'),
 ('baobab_3974443',9,'the original file names it'),('boab-tree_3519698',9,'the original file names it; bottle-fat trunk'),
 ('cherry-blossom_7160065',10,'cherry blossom'),('wisteria_7160176',9,'the original file names it; hanging purple flowers'),
 ('balsam-fir_7160072',6,'the original file names it, but the drawing looks more like a cone'),
 ('banyan_7160245',9,'the original file names it; hanging aerial roots'),('jacaranda_7160062',9,'the original file names it; purple crown'),
 ('mango_7160095',10,'mangoes'),('peach',8,'your file name; same drawing as the old crabapple, which I removed'),
 ('palm-tree_874939',5,'a palm with brown fruit; the ringed yellow trunk could also be a coconut palm'),
 ('tree_7650988',2,'generic crown with fanned branches'),('tree_1662762',2,'yellow tiers; the pagoda shape is the only clue'),
 ('tree_9113212',1,'snowy tree with an orange trunk, so birch is unlikely'),('tree_1662742',6,'leaning cloud-shaped crown, typical black pine'),
 ('sakura_14950958',7,'sakura for sure; weeping is a guess'),('tree_3195838',4,'hanging roots and a wrapped trunk'),
 ('savannah_5855077',9,'flat-topped savanna acacia'),('tree_1662753',7,'small red tree, almost certainly a Japanese maple'),
]: rate(k,c,w)
WINTER_SKIP|={'japaneselarch','bonsai','tree_1662746','pine3'}
NO_MISTLETOE|={'banana','bonsai','moneytree'}
FRUIT.update({'banana':'Banana','tree_1662722':'Plantain','almond':'Almond'})
CONIFER_GENERA|={'Sequoiadendron'}
WANT={
 'forest':[('Sugar Maple','Acer saccharum'),('Holly','Ilex aquifolium'),('Magnolia','Magnolia × soulangeana'),('English Elm','Ulmus minor')],
 'orchard':[('Pear','Pyrus communis'),('Plum','Prunus domestica'),('Fig','Ficus carica'),('Pomegranate','Punica granatum'),('Avocado','Persea americana')],
 'swamp':[('Bald Cypress','Taxodium distichum'),('Nipa Palm','Nypa fruticans'),('Cabbage Palm','Sabal palmetto'),('Red Maple','Acer rubrum'),('Cattail','Typha latifolia')],
 'desert':[("Dragon's Blood Tree",'Dracaena cinnabari'),('Palo Verde','Parkinsonia florida'),('Agave','Agave americana'),('Ocotillo','Fouquieria splendens'),('Desert Rose','Adenium obesum')],
 'savannah':[('Marula','Sclerocarya birrea'),('Whistling Thorn','Vachellia drepanolobium'),('African Tulip Tree','Spathodea campanulata')],
 'zen':[('Ginkgo','Ginkgo biloba'),('Japanese Cedar','Cryptomeria japonica'),('Plum Blossom','Prunus mume'),('Camellia','Camellia japonica'),('Azalea','Rhododendron indicum')],
 'alpine':[('Quaking Aspen','Populus tremuloides'),('Monkey Puzzle','Araucaria araucana'),('Alpine Rose','Rhododendron ferrugineum')],
 'tropical':[('Papaya','Carica papaya'),('Kapok','Ceiba pentandra'),('Rubber Tree','Hevea brasiliensis'),('Rainbow Eucalyptus','Eucalyptus deglupta'),("Traveller's Palm",'Ravenala madagascariensis'),('Durian','Durio zibethinus')],
 'shrubs':[('Fern','Pteridium aquilinum'),('Blackberry','Rubus fruticosus'),('Heather','Calluna vulgaris'),('Lavender','Lavandula angustifolia')],
}
WINTER_SKIP|={'oak','ashtree'}
FACE_TWEAK['ashtree']=dict(dy=6,scale=0.72); FACE_TWEAK['poplar']=dict(dy=2,scale=0.8); FACE_TWEAK['oak']=dict(dy=0,scale=0.8)
# ---- round 9: the unnamed trees, by best guess ----
NEW9={
 'tree1':('Chinese Banyan','Ficus microcarpa','tropical',1.05,'evergreen','Tropical Asia','Roots hang from its branches like a beard. When one reaches the ground it thickens into a new trunk.','shade',5,'guess; wide layered crown with strands hanging down on both sides',(3,40)),
 'tree2':('White Poplar','Populus alba','forest',0.95,'deciduous','Europe and Central Asia','The leaves are white and woolly underneath, so the whole tree flickers silver in the wind.','common',2,'guess; the cool silvery green crown is the only clue',(-34,38)),
 'tree3':('English Elm','Ulmus minor','forest',1.0,'deciduous','Europe','Elms once lined roads all over Europe. A fungus spread by beetles killed most of the big ones within a few decades.','common',2,'guess; one big ball with two smaller ones, stout trunk',(-30,38)),
 'tree4':('Strawberry Tree','Arbutus unedo','orchard',0.8,'evergreen','Mediterranean','It carries flowers and ripe fruit at the same time, because the fruit takes a whole year to turn red.','pioneer',3,'guess; the smooth red trunk is the only real clue',(-12,40)),
 'tree5':('Southern Magnolia','Magnolia grandiflora','swamp',0.95,'evergreen','Southeastern United States','Magnolias are older than bees. Their tough flowers were built for beetles to crawl around in.','common',4,'guess; big overlapping glossy leaves and bare side twigs',(-15,40)),
 'tree6':('Camphor Tree','Cinnamomum camphora','zen',1.15,'evergreen','China and Japan','Giant camphor trees stand beside many Japanese shrines, and some are well over a thousand years old. The wood smells so strong that moths stay away.','alone',3,'guess; enormous trunk under a billowing crown, like the shrine trees of Japan',(-6,38)),
 'tree7':('Black Mulberry','Morus nigra','orchard',0.85,'deciduous','Western Asia','The berries stain everything they touch. Its cousin, the white mulberry, feeds the caterpillars that spin silk.','common',1,'pure guess; generic round crown on a reddish trunk',(-20,38)),
}
for k,(name,sci,biome,size,leaf,native,blurb,eco,cert,why,temp) in NEW9.items():
  S[k]=(E,name,sci,biome,size,leaf,native,blurb); ECO[k]=eco; rate(k,cert,why); TEMP[k]=temp
WANT['forest']=[w for w in WANT['forest'] if w[0] not in ('English Elm','Magnolia')]
FRUIT.update({'tree4':'Strawberry tree fruit','tree7':'Mulberry'})
# this drawing has no face of its own, so it gets one on the trunk
FACE_ADD={'tree5':dict(cx=259,cy=415,eyeSpan=78)}
# ---- round 11: names from the user, new cacti, biomes evened out, pioneers first ----
def move(b,*ks):
  for k in ks: v=list(S[k]); v[3]=b; S[k]=tuple(v)
_spruce,_scots=S['tree_1208508'],S['pine']
ren('tree_9113212','Grey Alder','Alnus incana',native='Northern Europe and Siberia',blurb='Tiny helpers in its roots catch nitrogen from the air. That lets it settle on bare gravel and feed the soil for the trees that come later.')
ren('pine3','Tamarack Larch','Larix laricina',leaf='deciduous',native='Northern North America',blurb='A conifer that goes bare in winter. Its needles turn bright gold first and then all drop. It grows as far north as trees can grow.',size=0.85)
ren('tree_1208508','Siberian Fir','Abies sibirica',native='Siberia',blurb='Its slim shape lets heavy snow slide right off. It gets through winters colder than minus 50 degrees.')
ren('pine','Norway Spruce',_spruce[2],native=_spruce[6],blurb=_spruce[7])
ren('tree_1628740','Scots Pine',_scots[2],'alpine','evergreen',_scots[6],_scots[7],0.95)
ren('tree_1662762','Ginkgo','Ginkgo biloba','zen','deciduous','China','A living fossil. Trees almost like it stood around when dinosaurs did. In autumn it turns bright yellow and often drops all its leaves within a day or two.',1.0)
ren('tree_1662720','Sugar Maple','Acer saccharum',native='Eastern North America',blurb='Its spring sap is boiled into maple syrup. It takes about 40 litres of sap to make one litre of syrup.')
ren('sakura_14950958','Japanese Mountain Cherry','Prunus jamasakura',native='Japan and Korea',blurb='The wild cherry of the Japanese hills. Its blossoms open together with young bronze leaves. Many garden cherries descend from wild ones like it.')
ren('cactus1','Golden Tower','Parodia leninghausii',native='Southern Brazil',blurb='It glows because hundreds of soft golden spines cover it. The yellow flowers only appear once it is tall enough.',size=0.75)
ren('cactus3',"Joseph's Coat Cactus",'Opuntia monacantha',native='South America',blurb='Its pads are marbled in green, cream and pink, and no two look the same. The pale parts cannot make food from light, so the green parts feed them.')
for k in ['tree_9113212','pine3','tree_1208508','pine','tree_1628740','tree_1662762','tree_1662720','sakura_14950958','cactus1','cactus3']: rate(k,8,'your call')
rate('tree_2036009',7,'now carries red rowan berries'); rate('tree7',7,'now carries dark mulberries'); rate('tree4',7,'red trunk, and now it carries strawberries')
NEW11={
 'organpipe':(E,'Organ Pipe Cactus','Stenocereus thurberi','desert',0.8,'none','Sonoran Desert','Its flowers open only at night and are pollinated by bats.','pioneer',9),
 'pricklypear':('shrub','Prickly Pear','Opuntia ficus-indica','desert',0.55,'none','Mexico','Both the flat pads and the fruit are eaten. The fruit is called tuna in Mexico.','pioneer',9),
 'opuntia_austrina':('shrub','Florida Prickly Pear','Opuntia austrina','swamp',0.5,'none','Florida','Yes, Florida has cacti. This one lives on the dry, sandy spots between all the wet ones.','pioneer',9),
 'angelswings':('shrub',"Angel's Wings","Opuntia microdasys 'Albata'",'desert',0.5,'none','Mexico','The white form of the polka dot cactus. It looks fluffy, but the fluff is made of tiny hooked hairs that itch for days.','near:polkadotcactus',9),
 'polkadotcactus':('shrub','Polka Dot Cactus','Opuntia microdasys','desert',0.55,'none','Mexico','It has no big spines, only dots of tiny golden hairs. Each dot holds hundreds of them, so do not pet it.','common',9),
 'bonkerhedgehog':('shrub','Bonker Hedgehog Cactus','Echinocereus bonkerae','desert',0.42,'none','Arizona','A small cactus from the hills of Arizona. For a few days in spring it hides under huge magenta flowers.','shade',9),
 'desertgemopuntia':('shrub','Desert Gem Cactus',"Opuntia rufida 'Desert Gem'",'desert',0.42,'none','Texas and Mexico (a garden form)','A dwarf prickly pear that stays below your knee. It is happy in a pot for its whole life.','alone',9),
 'venusflytrap':('shrub','Venus Flytrap','Dionaea muscipula','swamp',0.42,'evergreen','North and South Carolina','It counts. A trap only snaps shut when something touches its hairs twice within about 20 seconds, so raindrops do not fool it.','pioneer',10),
}
for k,(role,name,sci,biome,size,leaf,native,blurb,eco,cert) in NEW11.items():
  S[k]=(role,name,sci,biome,size,leaf,native,blurb); ECO[k]=eco; rate(k,cert,'named by your file')
  if role=='shrub': SHRUB.add(k)
NO_MISTLETOE|=set(NEW11)
# more even biomes
move('swamp','bitternut-hickory_7160227','honey-locust_7160090','poplar')
move('orchard','tree_1662764','tree2','london','bush_7239985','cedar_7160241')
move('forest','apple-tree_8709776','fruit-tree_5892753')
# shrubs that were filed as trees
for k,z in (('tree_3195842',0.62),('tree4',0.68),('pine-tree_1447903',0.6),('aloe',0.35)): SHRUB.add(k); v=list(S[k]); v[4]=z; S[k]=tuple(v)
# pioneers: every biome has common ones, low plants among them where there is art
RARE_OVR={}
def pioneers(common,uncommon):
  for k in common+uncommon: ECO[k]='pioneer'
  for k in common: RARE_OVR[k]='common'
pioneers(['bush_5892560','tree_3195842','birch','tree_2036009'],['ashtree','sassafras_7160239'])
pioneers(['bush_7239985','tree4','tree2'],['tree_1662764','tree_3974447'])
pioneers(['opuntia_austrina','venusflytrap','willow'],['cottonwood','poplar','honey-locust_7160090'])
pioneers(['aloe','cactus2','pricklypear'],['organpipe'])
pioneers(['savannah_5855077','flower_2595920'],['candelabra','eucalyptus','tree_1662746'])
pioneers(['bamboo','tree_1662742'],['japaneselarch'])
pioneers(['pine-tree_1447903','bush_9113299','tree_9113212','tree_1628740'],['pine_2069275','pine3'])
pioneers(['banana','palm-tree_1861749'],['jacaranda_7160062'])
ECO.update({'peach':'common','cactus1':'common','cactus3':'near:pricklypear','tree_1662762':'alone','pine_6248093':'alone','tree_1208508':'shade','pine':'shade'})
FRUIT.pop('tree_3974447',None); FRUIT.pop('cactus3',None); FRUIT.update({'pricklypear':'Prickly pear','tree_2036009':'Rowan berry','tree4':'Strawberry tree fruit','cherry':None}); FRUIT.pop('cherry')
WINTER_SKIP-={'pine3'}; WINTER_SKIP|={'pine3'}
# colours through the year: ALT = the drawn sheet is kept for that season, FALL = how the leaves turn
ALT={**{k:'autumn' for k in ('bitternut-hickory_7160227','honey-locust_7160090','tree_1662720','tree_1662753','tree_5415090','pine_2069275','tree_1662762')},
     **{k:'spring' for k in ('cherry-blossom_7160065','sakura_14950958','jacaranda_7160062','peacock_7160193','tree_7284239','almond','wisteria_7160176')}}
FALL={**{k:'gold' for k in ('birch','poplar','tree_1662764','tree2','linden','tree_2880298','tree_3195842','tree3','ashtree','japaneselarch','pine3','tree_9113212','willow','cottonwood','tree7','london','walnut','tree_1662746','almond','tree_7284239')},
      **{k:'rust' for k in ('oak','oak_7160149','tree_7239884','tree_7650988','tree_1662738','baobab_3974443','baobab_7160131','boab-tree_3519698','savannah_5855077','bottle_2424259','tree_9702660')}}
KIND={'venusflytrap':'Carnivore'}
WANT['forest']=[w for w in WANT['forest'] if w[0]!='Sugar Maple']; WANT['zen']=[w for w in WANT['zen'] if w[0]!='Ginkgo']
# ---- round 12: new plants, every plant in a biome it really fits, seasons removed ----
move('forest','sequoia','christmas-tree_1301856','tree_6248040')      # mountains with mild air, not the far north
move('desert','juniper')                                              # dry, open high desert
move('orchard','flower_2595920','palm-tree_874939')                   # the mimosa of the Riviera, and the palm of the Canary Islands
ren('tree_1662720','Red Maple','Acer rubrum','swamp',native='Eastern North America',blurb='Also called swamp maple, because it does not mind wet feet. Something on it is red all year. First the flowers, then the seeds, the leaf stalks and at last the leaves.')
RARE_OVR['tree_1662720']='common'; ECO['tree_1662720']='common'
S['blackmangrove']=S['mangrove']
ren('blackmangrove','Black Mangrove','Avicennia germinans',native='Coasts of the Americas and West Africa',blurb='It drinks salt water and sweats the salt back out through its leaves. Hundreds of little breathing tubes stick out of the mud around it like straws.',size=1.0)
rate('mangrove',9,'your call; stands in the water on arched roots'); rate('blackmangrove',8,'your call')
NEW12={  # id: role, name, latin, biome, size, leaf, native, blurb, sprouts, rarity, certainty, why, type
 'whitemangrove':(E,'White Mangrove','Laguncularia racemosa','swamp',0.85,'evergreen','Coasts of the Americas and West Africa','Of the three mangroves it lives furthest from the water. Two tiny bumps at the bottom of every leaf ooze sweet nectar.','common','common',9,'named by your file',None),
 'bald-cypress':(E,'Bald Cypress','Taxodium distichum','swamp',1.15,'deciduous','Southeastern United States','A conifer that goes bald every winter. Knobbly wooden knees grow out of the water around it. Some of these trees are over 2,000 years old.','water','uncommon',9,'named by your file',None),
 'spanishmoss':(E,'Spanish Moss','Tillandsia usneoides','swamp',0.95,'evergreen','Southeastern United States to Argentina','Neither Spanish nor a moss. It is a cousin of the pineapple that hangs in trees without any roots and drinks rain and mist.','host','rare',10,'moss hanging from a tree','Air plant'),
 'watercress':('shrub','Watercress','Nasturtium officinale','swamp',0.42,'evergreen','Europe and Asia','It has hollow stems, so it floats. People have picked it for salad since ancient times, and it tastes peppery.','bank','common',8,'your call','Water plant'),
 'cattail':('shrub','Cattail','Typha latifolia','swamp',0.5,'evergreen','Northern Hemisphere','The brown sausage is made of seeds packed tight. One of them can hold more than 200,000, and they fly off as fluff.','bank','common',10,'named by your file','Water plant'),
 'moss':('shrub','Sphagnum Moss','Sphagnum palustre','swamp',0.4,'evergreen','Wetlands around the world','It can hold about 20 times its own weight in water. In the First World War it was used to dress wounds.','common','common',8,'your call','Moss'),
 'lotus':('shrub','Lotus','Nelumbo nucifera','zen',0.42,'none','Asia','Water and dirt roll right off its leaves, so it stays clean in the muddiest pond. Seeds more than 1,000 years old have still sprouted.','water','uncommon',10,'unmistakable flower','Water plant'),
 'windmillpalm':(E,'Windmill Palm','Trachycarpus fortunei','zen',0.85,'evergreen','China','One of the toughest palms there is. It survives frost and snow. In Japan its hairy trunk fibres are made into brooms and ropes.','common','common',9,'named by your file',None),
 'butternuttree':(E,'Butternut','Juglans cinerea','forest',0.95,'deciduous','Eastern North America','Its nuts taste of butter. Like its cousin the walnut, it puts something into the soil that keeps neighbours away.','alone','uncommon',8,'named by your file',None),
 'aspen':(E,'Aspen','Populus tremula','alpine',0.9,'deciduous','Europe and Siberia','Flat leaf stalks make its leaves shiver in the slightest breeze. A whole grove can be one single tree that keeps sending up new trunks.','pioneer','common',8,'named by your file; pale trunk',None),
 'ghostgum':(E,'Ghost Gum','Corymbia aparrerinja','savannah',1.0,'evergreen','Central Australia','Its smooth white bark glows in the moonlight. It can grow right out of a crack in a cliff.','common','common',9,'named by your file; white trunk',None),
 'hyparrhenia':('shrub','Thatching Grass','Hyparrhenia hirta','savannah',0.42,'none','Africa and the Mediterranean','Roofs all over southern Africa are made of grasses like this one. After a fire it comes back from its roots within weeks.','pioneer','common',9,'named by your file','Grass'),
 'raisinbush':('shrub','Raisin Bush','Grewia flava','savannah',0.55,'deciduous','Southern Africa','Its small sweet berries are dried like raisins. In Botswana they are also brewed into a drink.','pioneer','common',8,'your call',None),
 'agave':('shrub','Agave','Agave americana','desert',0.45,'none','Mexico','It waits for ten years or more, sends up one flower stalk as tall as a house, and then dies.','alone','uncommon',9,'named by your file',None),
 'yuccatree':(E,'Soaptree Yucca','Yucca elata','desert',0.8,'evergreen','Deserts of the USA and Mexico','Its roots foam up in water, so people washed their hair with them. A single kind of moth pollinates it.','common','common',7,'your file says yucca tree; this is the tall desert one',None),
 'kapok':(E,'Kapok','Ceiba pentandra','tropical',1.25,'deciduous','Tropical America and West Africa','A giant that looks out over the whole rainforest. The fluff in its pods floats so well that it was used to fill life jackets.','alone','uncommon',9,'named by your file',None),
 'breadfruittree':(E,'Breadfruit','Artocarpus altilis','tropical',0.95,'evergreen','New Guinea and the Pacific','Baked breadfruit smells like fresh bread. One tree can carry 200 fruits in a year.','common','common',9,'named by your file',None),
 'papaya':(E,'Papaya','Carica papaya','tropical',0.8,'evergreen','Central America','Not really a tree but a giant herb. It can bear fruit before its first birthday.','pioneer','common',10,'papayas on the trunk','Herb'),
 'pineappletree':('shrub','Pineapple','Ananas comosus','tropical',0.5,'evergreen','South America','Pineapples grow on the ground, not on trees. Each one is made of many berries that have grown together.','pioneer','common',10,'unmistakable','Herb'),
 'bromeliad':('shrub','Bromeliad','Guzmania lingulata','tropical',0.45,'evergreen','Central and South America','Its leaves form a cup that fills with rain. Tiny frogs raise their tadpoles in there, high up in the trees.','host','uncommon',8,'named by your file; the species is my pick','Air plant'),
 'Ficus_citrifolia':(E,'Shortleaf Fig','Ficus citrifolia','tropical',1.05,'evergreen','Florida, the Caribbean and Central America','Every kind of fig has its own tiny wasp. Without that wasp this tree could never make seeds, and without the fig the wasp has no home.','host','rare',9,'named by your file; hanging roots',None),
}
for k,(role,name,sci,biome,size,leaf,native,blurb,eco,rar,cert,why,kind) in NEW12.items():
  S[k]=(role,name,sci,biome,size,leaf,native,blurb); ECO[k]=eco; RARE_OVR[k]=rar; rate(k,cert,why)
  if role=='shrub': SHRUB.add(k)
  if kind: KIND[k]=kind
RARE_OVR.update({'mangrove':'uncommon','blackmangrove':'uncommon'}); ECO['blackmangrove']='bank'
OTHER['tumbleweed']=(W,'Tumbleweed','Salsola tragus','any',0.42,'none','Russia and Central Asia','When it dries out it snaps off and rolls away with the wind. One plant can drop 200,000 seeds on its trip.')
NO_MISTLETOE|=(set(NEW12)-{'whitemangrove','aspen','butternuttree','ghostgum','kapok','breadfruittree'})
FRUIT.update({'papaya':'Papaya','pineappletree':'Pineapple','breadfruittree':'Breadfruit','butternuttree':'Butternut','raisinbush':'Raisin berry','Ficus_citrifolia':'Fig'})
WANT={b:[w for w in l if w[0] not in ('Bald Cypress','Red Maple','Cattail','Agave','Quaking Aspen','Papaya','Kapok')] for b,l in WANT.items()}
ALT={k:v for k,v in ALT.items() if v=='spring'}   # these wear their blossoms all year
# ---- round 13 ----
ren('tree5','Sweetbay Magnolia','Magnolia virginiana',native='Eastern United States',blurb='Also called swamp magnolia. Its white flowers smell of lemon. Settlers called it beaver tree, because they used its roots as bait for beavers.',size=0.85)
ren('bitternut-hickory_7160227','Water Hickory','Carya aquatica',native='Southeastern United States',blurb='A hickory that does not mind when the river floods its feet. Its nuts are far too bitter for us, but ducks eat them.')
rate('tree5',8,'your call'); rate('bitternut-hickory_7160227',8,'your call'); rate('hyparrhenia',9,'named by your file'); FACE_ADD.pop('tree5',None)
NEW13={
 'camphorbush':('shrub','Camphor Bush','Tarchonanthus camphoratus','savannah',0.65,'evergreen','Africa and Arabia','Crush a leaf and it smells like cough drops. In fruit it looks covered in cotton balls, and birds line their nests with the fluff.','common','common',8,'your call',None),
 'riverbushwillow':(E,'River Bushwillow','Combretum erythrophyllum','savannah',0.9,'deciduous','Southern Africa','Its Latin name means red leaf. It lines the rivers and holds the banks together. Its seeds have four papery wings.','common','uncommon',8,'your call; the red leaves fit the name',None),
 'cinnamon':(E,'Cinnamon','Cinnamomum verum','tropical',0.8,'evergreen','Sri Lanka and India','The spice is the inner bark, which rolls itself into sticks as it dries. Young leaves are bright red and turn green later.','shade','uncommon',8,'your call; the young red leaves are true to life',None),
 'rainbow_eucalyptus':(E,'Rainbow Eucalyptus','Eucalyptus deglupta','tropical',1.2,'evergreen','Indonesia, New Guinea and the Philippines','Its bark peels off in strips. Fresh bark is bright green, then it slowly turns blue, purple, orange and red.','rare','legendary',10,'unmistakable',None),
}
for k,(role,name,sci,biome,size,leaf,native,blurb,eco,rar,cert,why,kind) in NEW13.items():
  S[k]=(role,name,sci,biome,size,leaf,native,blurb); ECO[k]=eco; RARE_OVR[k]=rar; rate(k,cert,why)
  if role=='shrub': SHRUB.add(k)
NO_MISTLETOE|={'camphorbush','cinnamon'}
ALT.pop('tree_7284239',None)      # frangipani is green
WANT={b:[w for w in l if w[0]!='Rainbow Eucalyptus'] for b,l in WANT.items()}
