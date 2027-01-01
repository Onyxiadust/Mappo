// catalog · trade
import {
  fortRow,
} from "./fortifications.js";
import {
  royalRow,
} from "./estates.js";

export const tradeDefs={
 hearthforge:['Forge',2,1.8,['Lit','Cold'],'A charcoal fire beneath iron bars.'],
 bellows:['Bellows',1.42,.82,['Russet','Tan','Black'],'A leather bellows with brass studs.'],
 anvil:['Anvil',1.34,1.04,['Steel','Iron'],'A horned anvil on an oak stump.'],
 hammer:['Hammer',.89,.44,['Smith','Mallet'],'A striking tool with an ash handle.'],
 tongs:['Tongs',.94,.36,['Iron','Steel'],'A pair of hinged blacksmith tongs.'],
 quench:['Quench tub',1.21,1.01,['Water','Oil','Empty'],'An oval cooling bath for hot metal.'],
 oreheap:['Ore pile',1.74,1.34,['Coal','Copper','Iron'],'Loose chunks of mineral ore.'],
 ingots:['Ingots',1.02,.78,['Steel','Copper','Gold'],'Three cast bars of metal.'],
 logstack:['Log bundle',3.44,1.52,['Oak','Birch','Pine'],'Cut logs bound with rope.'],
 lumber:['Lumber stack',3.1,1.38,['Single','Stacked','Crossed'],'Milled boards in different arrangements.'],
 sawbench:['Saw bench',2.9,1.4,['Oak','Pine','Walnut'],'A hand saw on two trestles.'],
 cutstone:['Stone blocks',2.12,1.42,['Limestone','Sandstone','Slate'],'A stack of dressed masonry.'],
 grindstone:['Grindstone',1.28,1.28,['Granite','Sandstone'],'A flat grinding wheel with a hand crank.'],
 loom:['Loom',2.42,2.38,['Diamonds','Stripes','Checks'],'A patterned textile on a timber frame.'],
 dyevat:['Dye vat',1.18,1.18,['Indigo','Madder','Saffron'],'A vat of dye with a stirring stick.'],
 clothrack:['Fabric rack',2.68,1.86,['Bright','Coastal','Earth'],'Three dyed cloths stretched over a frame.'],
 yarn:['Yarn basket',1.02,.95,['Wool','Dyed','Mixed'],'Skeins of yarn in a woven basket.'],
 kiln:['Pottery kiln',2.46,2.46,['Lit','Cold'],'A circular brick kiln with a central vent.'],
 potshelf:['Pottery rack',2.62,1.33,['Terracotta','Glazed','Mixed'],'Two rows of fired pots.'],
 potwheel:['Potter’s wheel',1.47,1.29,['Clay','Bowl','Vase'],'A throwing wheel and clay cup.'],
 crate:['Crate',1.08,1.08,['Pine','Oak','Braced'],'A shipping crate, alone or in a row.'],
 cask:['Barrel',.92,.92,['Oak','Pine','Dark'],'A hooped cask, alone or in a row.'],
 fishrack:['Fish drying rack',2.38,1.28,['Silver','Salmon','Smoked'],'Fish laid flat on a slatted drying frame.']
};

export const cargoLine=k=>fortRow(k)||royalRow(k)||k==='crate'||k==='cask';

export const threadColors=(k,v)=>k==='dyevat'?[['#244776','#9d3037','#d99421'][v]]:
 k==='loom'?['#a34030','#255961','#ffe8ab']:
 k==='clothrack'?[['#244776','#9d3037','#d99421'],['#266e71','#70ada7','#efe5b8'],['#6d4434','#b47145','#a3a352']][v]:null;

export const tradeTint=k=>['dyevat','loom','clothrack'].includes(k);
