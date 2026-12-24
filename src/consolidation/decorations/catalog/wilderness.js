// catalog · wilderness


export const wildDefs={
 windfall:['Fallen tree',4.8,1.95,['Oak','Mossy','Birch'],'A broken trunk with splintered ends.'],
 stump:['Stump',1.65,1.65,['Oak','Mossy','Birch'],'Exposed roots and growth rings.'],
 mushrooms:['Mushrooms',1.45,1.24,['Honey','Fly agaric','Porcini'],'Adjust the number of caps.'],
 fern:['Fern',1.65,1.65,['Spring','Bracken','Autumn'],'A rosette of feathered fronds.'],
 leaflitter:['Leaf litter',3.4,2.4,['Gold','Copper','Mixed'],'Scatter leaves at adjustable density.'],
 rushes:['Reeds',4,.95,['Fresh','Green','Dry'],'Draw a strip of bank vegetation.'],
 cattails:['Cattails',4,1.2,['Fresh','Green','Dry'],'Draw a strip of flowering rushes.'],
 shorestones:['Shoreline stones',4,.9,['Slate','River','Ochre'],'Trace the waterline with smooth stones.'],
 flotsam:['Driftwood',2.65,1.36,['Silver','Bleached','Cedar'],'A forked branch washed ashore.'],
 outcrop:['Boulder',2.7,2.21,['Granite','Lichen','Sandstone'],'A large faceted rock.'],
 scree:['Scattered rocks',3.6,2.6,['Granite','Lichen','Sandstone'],'Loose rocks with adjustable density.'],
 grit:['Gravel',3.8,2.6,['Grey','Sand','Clay'],'A feathered patch of gravel.'],
 denhole:['Animal burrow',1.75,1.4,['Sand','Loam','Clay'],'A dark opening with a rim of excavated soil.'],
 antlers:['Skull',1.4,1.54,['Deer','Ram','Plain'],'Weathered animal skull.'],
 ribs:['Bones',1.4,1.16,['Ribs','Scattered','Spine'],'Loose animal bones.'],
 ruins:['Ruined foundation',5,1.06,['Granite','Mossy','Sandstone'],'Draw an old wall and adjust its deterioration.'],
 rubble:['Rubble',2.35,1.75,['Granite','Mossy','Sandstone'],'Broken masonry and stone fragments.'],
 bedbundle:['Bedroll',1.55,.92,['Canvas','Sage','Red'],'A rolled blanket tied with leather.'],
 lostpack:['Abandoned supplies',1.82,1.33,['Canvas','Sage','Red'],'A weathered pack, flask and coil of rope.']
};

export const wildLines=['rushes','cattails','shorestones','ruins'];

export const wildLine=k=>wildLines.includes(k);

export const wildControl=k=>k==='ruins'?'deterioration':['mushrooms','leaflitter','scree','grit','rubble'].includes(k)?'density':null;
