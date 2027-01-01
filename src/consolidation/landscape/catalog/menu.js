// The first item in each group is its thumbnail. Keep related items together
// and choose one browsing location per kind. Search can match other uses.
import {
  dailyDefs,
} from "./roadside.js";

export const decorTabs=(()=>{
 const items=(...keys)=>keys.map(key=>[key,dailyDefs[key][0],dailyDefs[key][4]]);
 return [
  ['Trees',[
   ['oak','Tree','A leafy shade tree with a broad crown.'],
   ['birch','Silver birch','A light green deciduous tree.'],
   ['spruce','Blue spruce','An evergreen tree with tiers of blue-green needles.'],
   ...items('cypress'),
   ['apple','Apple tree','Round foliage with small red apples.'],
   ['pear','Pear tree','Golden fruit among olive leaves.'],
   ['cherry','Cherry blossom','Pink spring blossoms on a broad crown.'],
   ['shrub','Shrub','A low bush for a border or small gap.'],
   ['hazel','Hazel bush','A compact woodland shrub.'],
   ['hedge','Hedge','A gently curved row of trimmed bushes.'],
   ...items('knothedge')
  ]],
  ['Gardens',[
   ['rose','Climbing roses','Coral flowers for fence and gate borders.'],
   ['flowers','Flowers','A curved strip of wildflowers.'],
   ...items('wildflowers'),
   ['daisy','White daisies','Small white flowers with gold centres.'],
   ['lavender','Lavender','Purple flower spikes for edging paths.'],
   ['urn','Flower urn','A terracotta planter with flowers.'],
   ...items('parterre'),
   ['herb','Herb planter','Fresh herbs in a terracotta pot.'],
   ['potager','Kitchen garden','Four timber beds with vegetables.'],
   ['raised','Raised bed','A timber vegetable bed with rows of crops.'],
   ...items('cropbed','glasshouse','compost','barrow')
  ]],
  ['Wild',items('outcrop','bedrock','rockfall','scree','grit','pebbles',
    'windfall','stump','leaflitter','mushrooms','fern','tuft','denhole','antlers','ribs')],
  ['Water',items('lilypond','pads','koi','rushes','cattails','dunegrass',
    'shorestones','riverstone','shells','flotsam','fishnet','fishrack','ditch','plankwalk')],
  ['Farms',[
   ...items('cow','sheep','coop','feeder','trough'),
   ['hitch','Hitching rail','A timber rail with iron rings for horses.'],
   ...items('hive','orchardrow','vineyard','scarecrow','plough','farmwagon','haystack','bale','grainbag')
  ]],
  ['Home',[
   ...items('dining','chair','stool','picnic'),
   ['bench','Bench','Wood or stone seating for streets and squares.'],
   ...items('rug','oven'),
   ['firewood','Firewood','Stacked logs and a chopping block.'],
   ['laundry','Clothesline','Drying linens and a woven basket.'],
   ['well','Garden well','A stone well with a bucket and stepping stones.'],
   ['rain','Rain barrel','An oak barrel for collecting water.'],
   ...items('kennel','privy')
  ]],
  ['Streets',[
   ['stall','Market stall','A striped awning with produce, cloth or bread.'],
   ...items('merchant','crate','cask'),
   ['lantern','Street lantern','Place one lamp or draw an evenly spaced row.'],
   ['signpost','Signpost','A wooden direction marker for a junction.'],
   ...items('forksign'),
   ['notice','Noticeboard','A roofed board with pinned notices.'],
   ...items('townwell'),
   ['fountain','Stone fountain','A round stone basin with a central water jet.'],
   ...items('bollard','grate','inlay','bunting','pennant')
  ]],
  ['Workshops',[
   ...items('anvil','hearthforge','bellows','hammer','tongs','quench','oreheap','ingots','toolrack'),
   ['cart','Work yard','A handcart, crates and a barrel.'],
   ...items('sawbench','logstack','lumber','cutstone','grindstone','loom','dyevat','clothrack',
    'yarn','hideframe','potwheel','kiln','potshelf')
  ]],
  ['Fences',[
   ...items('gatehouse'),
   ['picket','Picket fence','Close pale pickets with timber posts.'],
   ['rail','Split rail','An open timber fence with spaced posts.'],
   ['stone','Stone wall','A low wall of aged fieldstone.'],
   ['corner','Garden corner','A short timber border with stones and shrubs.'],
   ...items('irongate','curtain','stockade','portcullis','turret','bastion','lookout','barricade','ruins','rubble')
  ]],
  ['Camps',items('ridgecamp','pavilion','firepit','logseat','bedbundle','lostpack','supplycart',
    'beacon','drillshade','bullseye','sparring','shields','spears')],
  ['Court',items('throne','dais','runner','royalflag','brazier','colonnade','royalsteps','archway',
    'lionstone','royalbasin','mirrorpool','sundial')],
  ['Faith',items('sanctuary','pew','gravestone','sarcophagus','cryptstairs','memorial','obelisk','eagle')]
 ];
})();
