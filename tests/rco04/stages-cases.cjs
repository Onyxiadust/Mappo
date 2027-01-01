const assert=require('node:assert/strict');

function property(seed,label,angle,size=18) {
 const point=(x,y)=>({x:21+x*Math.cos(angle)-y*Math.sin(angle),y:-17+x*Math.sin(angle)+y*Math.cos(angle)});
 const area=(kind,n,l,b,r,t)=>({id:'entity:test:'+n,kind,polygons:[{outer:[point(l,b),point(r,b),point(r,t),point(l,t)],holes:[]}]});
 const parcel=area('parcel',seed,-size,-size,size,size),home=area('building',seed+1000,-4,-4,4,3);
 const path={points:[point(0,-4),point(0,-size-3)],width:1.5,id:'access'};
 const plan={areas:[parcel,home],roads:[],paths:[path],bounds:{minX:-80,minY:-80,maxX:80,maxY:80}};
 if(label==='Fishery')plan.areas.push(area('waterBody',3000,-size,size+1,size,size+6));
 const entities=plan.areas.map(({id,kind})=>({
  id,kind,origin:'generated',payload:kind==='building'?{label}:{}
 }));
 const relations=[{kind:'access-binding',sourceId:home.id,targetId:path.id}];
 const project={world:{id:'world:test:11223344',entities,relations}};
 return {plan,project,parcel,home,path};
}

function publicSquare(seed,split=false) {
 const box={outer:[{x:-90,y:-30},{x:90,y:-30},{x:90,y:30},{x:-90,y:30}],holes:[]};
 const town={id:'entity:test:'+seed,kind:'settlement',polygons:[box]};
 const road={id:'entity:test:'+(1000+seed),width:4,points:([-80,...(split?[0]:[]),80]).map(x=>({x,y:0}))};
 const plan={areas:[town],roads:[road],paths:[],bounds:{minX:-90,minY:-30,maxX:90,maxY:30}};
 return {plan,project:{world:{id:'world:test:11223344',entities:[town],relations:[]}}};
}

// Exercise actual label assignment for fixed, already fitted building footprints.
// Substitute site selection and archive admission only in this test scope.
function labelResult(api, district, identity, labels=true) {
 const dependencies={
   nwDiversityWord:api.nwDiversityWord, nwAutomaticTown:()=>false,
   nwStartGeneration:()=>({admit:()=>({view:{}})}),
   generatedTerraces:()=>[], nwWorldDistricts:()=>({}),
   nwHouseSite:(_r,_s,_side,_mid,_draw,lot)=>lot,
   nwWorldLot:(s,lot,parcelId)=>({...s,parcelId}),
   nwWorldProperty:s=>({shape:{height:4,wings:[]},...s.designRules}),
   terraceFit:(s,shape)=>({pose:s.transform,shape}),
   nwCreateStructureMeter:()=>({}),
   nwWorldCapacity:()=>({entities:4000,relations:4000}),
   nwPropertyDocument:()=>({})
 };
 const build=new Function(...Object.keys(dependencies),"'use strict';return ("+api.nwWorldBuildings.toString()+");")(...Object.values(dependencies));
 const count=600;
 const world={entities:[],relations:[],allocation:{namespaces:[{namespace:'qa',highWater:2*count}]}};
 const city={bytes:Buffer.from(JSON.stringify({project:{world}})),refill:true,
   summary:{parcels:{counts:[count]},regionPlan:{centers:[{identity}]}}};
 const recipe={regionPlan:{architecture:{labels},buildingSeed:1389}};
 const selected=Array.from({length:count},(_,i)=>({
   index:i+1,lot:{owner:'settlement',center:1,local:{name:district},road:{id:'test'},transform:{},
     designRules:[{}, {civic:true}, {record:{trade:'test'}}, {label:'Existing'}][i%4]}
 }));
 const result=build(city,recipe,selected,count);
 const entries=[...result.propertyLabels];
 if(entries.length!==result.summary.buildings.signs)throw Error('Label count changed');
 return entries;
}

// Generated tower and gate records belong to the wall, not separate rows.
function features(rows) {
 return rows.flatMap(r=>[r.kind,...(r.towers??[]).map(t=>t.kind),
   ...(r.gates??[]).map(()=>r.keep?'gatehouse':'portcullis')]);
}

function generatedLabels(api,district,active) {
 const outcomes=labelResult(api,district,'Mountain fortress');
 const labels=district==='Workshop'?['Carpenter','Weaver','Potter','Stonemason','Blacksmith']:
  ['Barracks','Watchtower','Archery range','Military camp','Fort','Outpost'];
 const existing=labelResult(api,district,'Mountain fortress',false);
 assert.equal(existing.length,150);
 assert(existing.every(([,name])=>name==='Existing'));
 if(district==='Highland')assert.deepEqual(labelResult(api,district,'Lowlands'),existing);
 if(!active)assert.deepEqual(outcomes,existing);
 else {
  const seen=new Set();
  for(const [id,name] of outcomes){
   const offset=(Number(id.split(':').at(-1))-1201)/5;
   assert(Number.isInteger(offset));
   if(offset%4===3)assert.equal(name,'Existing');
   else {
    assert.equal(offset%4,0,'A civic or trade label was replaced');
    seen.add(name);
   }
  }
  assert.deepEqual(seen,new Set(labels));
  assert.deepEqual(outcomes.filter(([,name])=>name==='Existing'),existing);
 }
 return outcomes;
}

// Express the actual generated footprint in the rotated parcel's local axes.
// Test each rectangle against the full entrance strip and the house. The
// placement engine itself uses spatial bins and overlapping discs.
function checkBounds(api,label,rows,angle,size) {
 const c=Math.cos(angle),s=Math.sin(angle);
 for(const r of rows) {
  const rule=api.placementTags[r.kind];
  if(!['workshop','sacred','estate','military'].includes(rule.mode))continue;
  let [width,height]=api.lifeSizes[r.kind],turn=r.turn*Math.PI/180-angle;
  if(r.kind==='curtain'||r.kind==='stockade'){
   const [a,b]=r.points;
   turn+=Math.atan2(b.y-a.y,b.x-a.x);
   const tower=r.towers?.[0]?.kind;
   width=r.size+(tower?api.lifeSizes[tower][0]:0);
   height=Math.max(height,tower?api.lifeSizes[tower][1]:0,
    r.gates?api.lifeSizes[r.keep?'gatehouse':'portcullis'][1]:0);
  }else if(r.closed===false)width+=r.size;
  const x=c*r.x+s*r.y,y=-s*r.x+c*r.y;
  const extent=a=>r.scale*(Math.abs(Math.cos(turn-a))*width+Math.abs(Math.sin(turn-a))*height)/2;
  const clear=(cy,w,h)=>[0,Math.PI/2,turn,turn+Math.PI/2].some(a=>{
   const dx=Math.cos(a),dy=Math.sin(a);
   return Math.abs(dx*x+dy*(y-cy))>extent(a)+Math.abs(dx)*w/2+Math.abs(dy)*h/2;
  });
  const key=label+' '+r.kind;
  assert(Math.abs(x)+extent(0)<size&&Math.abs(y)+extent(Math.PI/2)<size,key+' extends off parcel');
  assert(clear(-.5,8,7),key+' crosses building');
  assert(clear(-(size+7)/2,1.5,size-1),key+' blocks path');
 }
}

function exercise(api,stage) {
 const result={};
 const model=({plan,project},appearance={decorationDensity:100})=>api.yardModel(plan,project,null,[],appearance);
 const free=data=>data.lots.get(api.freeYard).rows;
 function keep(label,rows){
  assert(!(label in result));
  api.validateDecorations(rows);
  result[label]=rows;
 }
 function role(label,purpose,keys,seed=1,exterior=false,size=18) {
  const data=property(seed,label,Math.PI*seed/17,size);
  const app={decorationDensity:100};
  assert.equal(api.decorationContext(data.project,app).role(data.home.id),purpose,label);
  const output=model(data,app),rows=exterior?free(output):output.lots.get(data.parcel.id).rows;
  const placed=features(rows);
  for(const key of keys.split(' '))assert(placed.includes(key),label+' needs '+key+' in '+placed);
  if(!exterior)checkBounds(api,label,rows,Math.PI*seed/17,size);
  keep(label,rows);
  return rows;
 }
 function square(seed,keys) {
  const rows=free(model(publicSquare(seed)));
  for(const key of keys.split(' '))assert(rows.some(r=>r.kind===key),'Missing '+key);
  keep('Square '+seed,rows);
  return rows;
 }

 switch(stage) {
  case 'RDA-12B': {
   // Distinguish an empty generated lot from an authored empty yard.
   const data=property(4,'Cottage',0);
   data.plan.areas.pop();data.project.world.entities.pop();
   data.plan.paths=[];data.project.world.relations=[];
   const id=data.parcel.id;
   const own=app=>model(data,app).lots.get(id).rows;
   const generated=own({decorationDensity:100});
   assert.deepEqual(features(generated),['potager','oak']);
   keep('Unoccupied generated parcel',generated);
   const cleared=own({decorationDensity:100,objects:[{targetId:id,settings:{yard:[]}}]});
   assert.deepEqual(cleared,[]);
   keep('Cleared parcel',cleared);
   const article=api.styledDecoration('lantern',0,0,33,1);
   const saved={objects:[{targetId:id,settings:{yard:[article]}}],decorations:[{...article,x:-52}]};
   const dark=model(data,{decorationDensity:0,...saved});
   assert.deepEqual(free(dark),saved.decorations);
   assert.deepEqual(dark.lots.get(id).rows,[article]);
   assert.equal(dark.items.length,2);
   assert.equal(model(data,{decorationDensity:0}).items.length,0);
   keep('Density zero with saved rows',dark.items.map(item=>item.r));
   const plaza=publicSquare(3);
   assert(free(model(plaza)).length>0);
   const view={document:{canvas:{objects:[],decorationDensity:100}}};
   const erased=api.yardUpdate(view,api.freeYard,[]);
   assert.equal(erased.landscapeEdited,true);
   assert(!('decorations' in erased));
   assert.deepEqual(free(model(plaza,erased)),[]);
   assert.deepEqual(free(model(plaza,{...erased,decorations:[article]})),[article]);
   keep('Cleared landscape',free(model(plaza,erased)));
   break;
  }
  case 'RDA-12C': {
   square(4,'townwell notice trough hitch');
   square(2,'inlay');
   // Narrow enough to exclude a public square, wide enough for street lamps.
   function street(seed,split=false,slots=null) {
    const data=publicSquare(seed,split);
    for(const p of data.plan.areas[0].polygons[0].outer)p.y/=3;
    data.plan.bounds.minY=-10;data.plan.bounds.maxY=10;
    const app={decorationDensity:100};
    let count=0;
    if(slots!==null){
     count=api.NW_CANVAS_SCHEMA.properties.decorations.maxItems-slots;
     const manual=api.styledDecoration('stool',155,155,0,0);
     app.decorations=Array.from({length:count},()=>({...manual}));
    }
    const rows=free(model(data,app));
    if(slots!==null)assert(rows.length<=count+slots);
    return rows.slice(count);
   }
   const line=street(3);
   assert.deepEqual(line,street(3,true),'Splitting a straight road moved street furniture');
   assert(line.some(r=>r.kind==='lantern'));
   for(const r of line){
    const radius=(r.kind==='lantern'?1.38:Math.hypot(...api.lifeSizes[r.kind])/2)*r.scale;
    assert(Math.abs(r.y)>2+radius+.45,'Corner intrudes into the roadway');
    assert(Math.abs(r.y)+radius<10);
   }
   keep('Road lamps and clearance',line);
   const pair=street(1,false,2);
   assert.deepEqual(features(pair),['trough','hitch']);
   assert(Math.abs(Math.hypot(pair[0].x-pair[1].x,pair[0].y-pair[1].y)-3.65)<1e-9);
   const last=street(1,false,1);
   assert.equal(last.length,1);
   assert(!['trough','hitch'].includes(last[0].kind),'Partial roadside pair at capacity');
   keep('Final two slots',pair);
   keep('Final slot',last);
   break;
  }
  case 'RDA-12D': {
   const rows=square(3,'stall merchant bunting');
   const flags=rows.find(r=>r.kind==='bunting');
   assert.equal(flags.closed,false);
   assert.equal(flags.points.length,2);
   assert.equal(flags.size,6.6);
   role('Merchant','merchant','merchant crate cask',101);
   role('Fishery','fisher','fishrack fishnet',1,false,13);
   const bakery=role('Bakery','bakery','oven stall',102);
   assert.equal(bakery.find(r=>r.kind==='stall').variant,2);
   const warehouse=role('Warehouse','warehouse','crate cask',103);
   assert(warehouse.some(r=>['crate','cask'].includes(r.kind)&&r.closed===false));
   break;
  }
  case 'RDA-12E':
   role('Dairy','farm','cow feeder',106,true);
   role('Shepherd','farm','sheep feeder',107,true);
   role('Granary','farm','haystack plough',105,true);
   role('Orchard','farm','orchardrow hive',108,true);
   role('Vineyard','farm','vineyard plough',109,true);
   role('Greenhouse','farm','glasshouse compost',110,true);
   break;
  case 'RDA-12F':
   role('Smith','smith','hearthforge bellows anvil hammer tongs quench oreheap ingots',111);
   role('Carpenter','timber','sawbench logstack lumber',112);
   role('Mason','masonry','cutstone grindstone',113);
   role('Weaver','textile','loom dyevat clothrack yarn',114);
   role('Potter','pottery','kiln potwheel potshelf',115);
   break;
  case 'RDA-12G':
   role('Cemetery','temple','irongate gravestone',116);
   role('Crypt','temple','cryptstairs sarcophagus cypress',117);
   role('Shrine','temple','sanctuary pew',118);
   role('Cloister','temple','memorial cypress',119);
   break;
  case 'RDA-12H':
   role('Palace','palace','dais throne runner colonnade brazier',120);
   role('Koi Garden','manor','lilypond pads koi',121);
   role('Knot Garden','manor','sundial knothedge',122);
   role('Royal Court','palace','archway royalsteps lionstone royalflag');
   role('Reflecting Garden','manor','mirrorpool');
   role('Formal Garden','manor','parterre');
   role('Fountain Garden','manor','royalbasin');
   break;
  case 'RDA-12I':
   role('Military Camp','castle','pavilion ridgecamp supplycart pennant',123);
   role('Barracks','castle','sparring shields spears drillshade',124);
   role('Watchtower','castle','lookout beacon',125);
   role('Fortress','castle','curtain turret portcullis',126);
   role('Archery Range','castle','bullseye drillshade',127);
   role('Stockade','castle','stockade lookout portcullis');
   role('Citadel','castle','curtain bastion portcullis');
   role('Guard Post','castle','barricade');
   role('Gatehouse','castle','gatehouse');
   role('Encampment','castle','firepit logseat');
   break;
  case 'RDA-12J': {
   square(5,'eagle');
   square(8,'obelisk');
   const plan={areas:[],roads:[],paths:[],bounds:{minX:-640,minY:-640,maxX:640,maxY:640}};
   const rows=free(model({plan,project:{world:{id:'world:test:12345678',entities:[],relations:[]}}}));
   const count=k=>rows.filter(r=>r.kind===k).length;
   for(const key of ['antlers','bedbundle','ruins','grit'])assert(count(key)>0);
   assert.equal(count('antlers'),count('ribs'));
   assert.equal(count('bedbundle'),count('lostpack'));
   for(const [i,r] of rows.entries()){
    if(r.kind==='ruins'){
     assert(r.deterioration>=27&&r.deterioration<=70);
     assert.equal(rows[i+1].kind,'rubble');
    }
    if(r.kind==='bedbundle')assert.equal(rows[i-1].kind,'firepit');
    if(r.kind==='antlers')assert.equal(rows[i+1].kind,'ribs');
   }
   keep('Open terrain',rows);
   break;
  }
  default:throw Error('Unknown decoration stage '+stage);
 }
 return result;
}
module.exports={exercise,features,generatedLabels};
