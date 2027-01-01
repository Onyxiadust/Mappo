// Final-editor variant of rda12b/verify.mjs. All 168 catalog entries are now active.
// No private maps or browser packages are needed for the placement fixtures.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const source=readFileSync(process.argv[2],'utf8').split('<script>(function(){')[1].split('nwMountPreview();\n})();')[0];
const api=new Function(source+'\nreturn {residentialKinds,placementTags,yardModel,validateDecorations,nwEstateDistance,lifeSizes,blooms,decorTabs,checkPlacementTags}')();
const {residentialKinds:keys,placementTags:tags,lifeSizes:sizes}=api;
assert.equal(keys.length,24);
assert.equal(Object.values(tags).filter(row=>row.mode!=='manual').length,168);
assert.throws(()=>api.checkPlacementTags([...api.decorTabs,['New',[['untagged']]]],tags),/untagged/);
const count=new Map(keys.map(k=>[k,0]));
function lot(seed,role,angle){
 const point=(x,y)=>({x:x*Math.cos(angle)-y*Math.sin(angle),y:y*Math.cos(angle)+x*Math.sin(angle)});
 const area=(kind,n,l,b,r,t)=>({id:'entity:test:'+n,kind,polygons:[{outer:[point(l,b),point(r,b),point(r,t),point(l,t)],holes:[]}]});
 const parcel=area('parcel',seed,-11,-10,11,10),home=area('building',seed+1000,-4,-4,4,3);
 const path={points:[point(0,-4),point(0,-13)],width:1.5,id:'access'};
 const plan={areas:[parcel,home],roads:[],paths:[path],bounds:{minX:-20,minY:-20,maxX:20,maxY:20}};
 if(role==='Fishery')plan.areas.push(area('waterBody',3000,-10,11,10,15));
 const project={world:{entities:plan.areas.map(({id,kind})=>({id,kind,origin:'generated',payload:kind==='building'?{label:role}:{}})),relations:[{kind:'access-binding',sourceId:home.id,targetId:path.id}]}};
 const view=()=>api.yardModel({...plan},project,null,[],{decorationDensity:100});
 const rows=view().lots.get(parcel.id).rows;
 if(seed%13===0)assert.deepEqual(rows,view().lots.get(parcel.id).rows);
 api.validateDecorations(JSON.parse(JSON.stringify(rows)));
 for(const r of rows){
  if(!count.has(r.kind))continue;
  count.set(r.kind,count.get(r.kind)+1);
  const bloom=api.blooms.includes(r.kind),spread=[.58,.78,.95][r.variant];
  const [w,h]=bloom?[r.size+spread*1.33,spread*1.33]:sizes[r.kind].map(s=>s*r.scale);
  const n=Math.ceil(w/.65),radius=Math.hypot(w/n,h)/2,t=r.turn*Math.PI/180;
  for(let i=0;i<n;i++){
   const d=w*((i+.5)/n-.5),p={x:r.x+Math.cos(t)*d,y:r.y+Math.sin(t)*d};
   assert(api.nwEstateDistance(p,...path.points)>radius+.75,r.kind+' blocks the entrance');
   for(const a of [parcel,home]){
    const ring=a.polygons[0].outer;
    for(let j=0;j<4;j++)assert(api.nwEstateDistance(p,ring[j],ring[(j+1)%4])>radius,r.kind+' crosses an edge');
   }
  }
 }
}
for(let i=1;i<=180;i++)lot(i,['Cottage','Farmhouse','Manor','Cottage','Tannery','Merchant','Fishery','Inn','Cottage','Workshop'][i%10],i*Math.PI/17);
console.log(Object.fromEntries(count));
for(const [k,v] of count)assert(v>0,'Unplaced '+k);
