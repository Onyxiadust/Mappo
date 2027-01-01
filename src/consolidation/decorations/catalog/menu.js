// catalog · menu
import {
  dailyDefs,
} from "./daily.js";
import {
  defenses,
} from "./fortifications.js";
import {
  farmPlants,
} from "./farms.js";

export const decorTabs=[
 ['Plants',[
  ...farmPlants.map(k=>[k,dailyDefs[k][0],dailyDefs[k][4]]),
  ['oak','Tree','A leafy shade tree with a broad crown.'],
  ['apple','Apple tree','Round foliage with small red apples.'],
  ['pear','Pear tree','Golden fruit among olive leaves.'],
  ['cherry','Cherry blossom','Pink spring blossoms on a broad crown.'],
  ['spruce','Blue spruce','An evergreen tree with tiers of blue-green needles.'],
  ['birch','Silver birch','A light green deciduous tree.'],
  ['shrub','Shrub','A low bush for a border or small gap.'],
  ['hazel','Hazel bush','A compact woodland shrub.'],
  ['hedge','Hedge','A gently curved row of trimmed bushes.'],
  ['flowers','Flowers','A curved strip of wildflowers.'],
  ['lavender','Lavender','Purple flower spikes for edging paths.'],
  ['daisy','White daisies','Small white flowers with gold centres.'],
  ['rose','Climbing roses','Coral flowers for fence and gate borders.'],
  ['potager','Kitchen garden','Four timber beds with vegetables.'],
  ['raised','Raised bed','A timber vegetable bed with rows of crops.'],
  ['herb','Herb planter','Fresh herbs in a terracotta pot.']]],
 ['Fences',[
  ...defenses.map(k=>[k,dailyDefs[k][0],dailyDefs[k][4]]),
  ['rail','Split rail','An open timber fence with spaced posts.'],
  ['picket','Picket fence','Close pale pickets with timber posts.'],
  ['stone','Stone wall','A low wall of aged fieldstone.'],
  ['corner','Garden corner','A short timber border with stones and shrubs.']]],
 ['Everyday',[
  ['firewood','Firewood','Stacked logs and a chopping block.'],
  ['laundry','Clothesline','Drying linens and a woven basket.'],
  ['well','Garden well','A stone well with a bucket and stepping stones.'],
  ['rain','Rain barrel','An oak barrel for collecting water.'],
  ['cart','Work yard','A handcart, crates and a barrel.'],
  ['bench','Bench','Wood or stone seating for streets and squares.'],
  ['lantern','Street lantern','Place one lamp or draw an evenly spaced row.'],
  ['signpost','Signpost','A wooden direction marker for a junction.'],
  ['fountain','Stone fountain','A round stone basin with a central water jet.'],
  ['urn','Flower urn','A terracotta planter with flowers.'],
  ['stall','Market stall','A striped awning with produce, cloth or bread.'],
  ['hitch','Hitching rail','A timber rail with iron rings for horses.'],
  ['trough','Water trough','A stone drinking trough for animals.'],
  ['notice','Noticeboard','A roofed board with pinned notices.'],
  ...Object.entries(dailyDefs).filter(([k])=>!farmPlants.includes(k)&&!defenses.includes(k)).map(([key,a])=>[key,a[0],a[4]])]]
];
