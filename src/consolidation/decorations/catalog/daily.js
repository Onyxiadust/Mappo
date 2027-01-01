// catalog · daily
import {
  civicDefs, dailyWood,
} from "./civic.js";
import {
  farmDefs,
} from "./farms.js";
import {
  fortDefs,
} from "./fortifications.js";
import {
  royalDefs,
} from "./estates.js";
import {
  tradeDefs,
} from "./trade.js";
import {
  wildDefs,
} from "./wilderness.js";

export const dailyDefs={...civicDefs,...wildDefs,...fortDefs,...royalDefs,...tradeDefs,...farmDefs,
 dining:['Table & chairs',2.42,2.42,dailyWood,'A square dining table and four matching chairs.'],
 picnic:['Picnic table',2.4,1.68,dailyWood,'A long outdoor table with fixed benches.'],
 chair:['Chair',.61,.65,dailyWood,'One freestanding slatted chair.'],
 stool:['Stool',.51,.51,dailyWood,'A small round wooden seat.'],
 barrow:['Wheelbarrow',1.88,.82,['Empty','Soil','Harvest'],'A garden cart with two handles and a single wheel.'],
 toolrack:['Tool rack',1.86,1.32,dailyWood,'A rake, spade and hoe on a wooden rack.'],
 oven:['Bread oven',1.9,2.05,['Limestone','Clay','Slate'],'A domed outdoor oven with a tiled hearth.'],
 coop:['Chicken coop',3.24,2.18,['Pine','Oak','Red'],'A small henhouse and fenced run with two chickens.'],
 kennel:['Doghouse',1.26,1.55,['Oak','Red','Slate'],'A pitched roof shelter with a feeding bowl and bone.'],
 privy:['Outhouse',1.26,1.56,dailyWood,'A plank roof with a crescent and vent.'],
 rug:['Woven rug',2.38,1.49,['Indigo','Madder','Sage'],'A patterned outdoor rug with woven fringes.'],
 hideframe:['Hide frame',1.91,1.91,['Pale','Tan','Chestnut'],'A hide laced onto a wooden drying frame.'],
 fishnet:['Fishing net',2.66,1.61,['Hemp','Teal','Blue'],'A fishing net with cork floats and coiled rope.']
};

export const dailyField=i=>Object.fromEntries(Object.entries(dailyDefs).map(([k,a])=>[k,i===1?a.slice(1,3):a[i]]));
