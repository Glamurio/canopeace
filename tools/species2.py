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
