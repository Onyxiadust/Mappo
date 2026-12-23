// An explicit empty array represents a yard the owner cleared.
const yardNames={oak:'Tree',shrub:'Shrub',potager:'Kitchen garden',hedge:'Hedge',flowers:'Flower bed',stone:'Stone wall',corner:'Garden corner',rail:'Split rail',picket:'Picket fence'};
const yardNumber=(minimum,maximum)=>({type:'number',minimum,maximum});
const yardPoint={type:'object',required:['x','y'],additionalProperties:false,properties:{x:yardNumber(-100000,100000),y:yardNumber(-100000,100000)}};
NW_CANVAS_SCHEMA.$defs.objectSettings.properties.yard={type:'array',maxItems:9216,items:{
 type:'object',additionalProperties:false,required:['kind','x','y','size','turn','scale','points'],
 properties:{kind:{type:'string',enum:Object.keys(yardNames)},...yardPoint.properties,
 variant:yardNumber(0,360),size:yardNumber(.01,512),turn:yardNumber(-360,360),scale:yardNumber(.25,3),
 points:{type:'array',maxItems:32,items:yardPoint}}
}};
function validateYard(e,items){
 if(e?.kind!=='parcel')nwCanvasFail('Yard objects require a parcel.');
 for(const o of items){
  const n=o.points.length;
  if(['oak','shrub','potager'].includes(o.kind)?n||o.size>5:
   ['hedge','flowers'].includes(o.kind)?n<2||o.size>8||o.points.some(p=>Math.hypot(p.x,p.y)>10):
   n<2||n>4||Math.hypot(o.points[0].x-o.points[1].x,o.points[0].y-o.points[1].y)>513)
   nwCanvasFail('Invalid yard shape.');
 }
}
