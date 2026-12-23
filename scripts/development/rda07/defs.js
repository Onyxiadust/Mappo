const tradeDefs={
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
const cargoLine=k=>k==='crate'||k==='cask';
const threadColors=(k,v)=>k==='dyevat'?[['#244776','#9d3037','#d99421'][v]]:
 k==='loom'?['#a34030','#255961','#ffe8ab']:
 k==='clothrack'?[['#244776','#9d3037','#d99421'],['#266e71','#70ada7','#efe5b8'],['#6d4434','#b47145','#a3a352']][v]:null;
const tradeTint=k=>['dyevat','loom','clothrack'].includes(k);
// Use the same oriented footprints for rendering and picking along a bend.
function cargoSteps(kind,points,loop,scale,visit){
 const d=streetSizes[kind][0],gap=d*scale*1.045,cell=gap*1.5,grid=new Map();
 const square=kind==='crate';
 function overlap(p,a,q,b){
  const dx=p.x-q.x,dy=p.y-q.y;
  if(!square)return Math.hypot(dx,dy)<gap;
  const reach=gap*(1+Math.abs(Math.cos(a-b))+Math.abs(Math.sin(a-b)))/2;
  for(const t of [a,b]){
   const u=Math.cos(t),v=Math.sin(t);
   if(Math.max(Math.abs(dx*u+dy*v),Math.abs(dy*u-dx*v))>=reach)return false;
  }
  return true;
 }
 const chain=lineEdges(points,loop);
 let length=0;
 for(let i=1;i<chain.length;i++)length+=lineDistance(chain[i],chain[i-1]);
 const count=Math.max(1,Math.min(Math.floor(length/gap),Math.round(length/((square?1.32:1.12)*scale))));
 walkLanterns(points,loop,scale,(p,t)=>{
  const angle=(t-90)*Math.PI/180,x=Math.floor(p.x/cell),y=Math.floor(p.y/cell);
  for(let j=x-1;j<=x+1;j++)for(let k=y-1;k<=y+1;k++){
   const near=grid.get(j+','+k);
   if(near&&near.some(([q,a])=>overlap(p,angle,q,a)))return;
  }
  const key=x+','+y;
  if(!grid.has(key))grid.set(key,[]);
  grid.get(key).push([p,angle]);visit(p,t-90,d);
 },length?length/(scale*count):1);
}
