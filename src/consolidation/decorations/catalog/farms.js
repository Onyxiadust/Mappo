// catalog · farms
import {
  adjustableBed,
} from "./estates.js";
import {
  lifeSizes,
} from "./sizes.js";

export const farmDefs={
 haystack:['Haystack',2.8,2.8,['Wheat','Fresh','Straw'],'A round mound of cut hay.'],
 bale:['Hay bale',1.24,.77,['Wheat','Fresh','Straw'],'A tight bundle bound with twine.'],
 grainbag:['Grain sack',.82,.74,['Wheat','Barley','Tied'],'An open or tied sack of grain.'],
 farmwagon:['Farm cart',3.96,1.82,['Empty','Hay','Grain','Produce'],'A two-wheel wagon with changeable cargo.'],
 plough:['Plough',2.56,1.13,['Oak','Pine'],'A pair of handles and an iron blade.'],
 hive:['Beehive',1.12,1.12,['Straw','Willow','Honey'],'A coiled wicker hive on a timber stand.'],
 compost:['Compost bin',1.65,1.36,['Leaves','Scraps','Soil'],'A timber bin filled with garden waste.'],
 scarecrow:['Scarecrow',1.86,1.16,['Blue','Rust','Moss'],'Straw hat and outstretched patched sleeves.'],
 cropbed:['Vegetable bed',3,2,['Cabbage','Carrot','Radish','Mixed'],'Adjust width and depth to grow more rows.'],
 sheep:['Sheep',1.48,.84,['Cream','Grey','Black'],'An individual woolly sheep.'],
 cow:['Cow',2.55,1.22,['Chestnut','Piebald','Jersey'],'An individual cow with curved horns.'],
 feeder:['Feed trough',2.3,.83,['Grain','Hay','Water'],'A long timber trough for livestock.'],
 vineyard:['Vineyard row',5,1,['Purple','Green','Red'],'Draw grapevines on a trellis.'],
 ditch:['Irrigation channel',5,1,['Stone','Earth','Brick'],'Draw a narrow decorative watercourse.'],
 plankwalk:['Plank crossing',1.94,1.32,['Oak','Pine','Grey'],'A small timber footway over an irrigation channel.'],
 glasshouse:['Greenhouse',4.32,2.94,['Oak','White','Iron'],'A glazed roof above rows of seedlings.'],
 orchardrow:['Orchard row',8,3.2,['Apple','Pear','Cherry'],'Draw evenly spaced fruit trees.']
};

export const farmLine=k=>['orchardrow','vineyard','ditch'].includes(k);

export const royalPlants=['knothedge','parterre','lilypond','pads','cypress'];

export const farmPlants=['windfall','stump','mushrooms','fern','leaflitter','rushes','cattails','shorestones','flotsam','outcrop','scree','grit','denhole',...royalPlants,'vineyard','cropbed','orchardrow','glasshouse','compost'];

export const farmDepth=r=>adjustableBed(r.kind)?r.depth:lifeSizes[r.kind][1];
