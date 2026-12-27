'use strict';
const {api,drain,doc,sha,assert,load,request}=require('./common.cjs'),{req}=require('./cases.cjs');
const [A,B,mode='base']=process.argv.slice(2);
const Clock=Date;globalThis.Date=class extends Clock{constructor(...args){super(...(args.length?args:['2026-12-26T12:00:00.000Z']))}};
const a=api(A,'A'),b=api(B,'B');
function run(e,r){
 const copy=structuredClone(r);
 let answer;
 try{answer={city:drain(e.nwLocalStudioSteps(copy)).result.city}}
 catch(err){answer={error:err.message}}
 assert.deepStrictEqual(copy,r,'source mutated');
 return answer;
}
const index=w=>new Map([...w.entities,...w.relations].map(r=>[r.id,r]));
function compare(label,r,refusal=false){
 const x=run(a,r),y=run(b,r);
 assert.equal(x.error,y.error,label);
 if(x.error){console.log(JSON.stringify({label,error:x.error}));assert(refusal,label+' rejected');return x}
 assert(refusal!==true,label+' should fail');
 assert.equal(sha(x.city.bytes),sha(y.city.bytes),label);
 assert.deepStrictEqual(y,x,label);
 const city=y.city,d=doc(city),world=d.project.world,w=doc(r.source).project.world;
 const before=index(w),after=index(world);
 const changes=[...new Set([...before.keys(),...after.keys()])].filter(id=>JSON.stringify(before.get(id))!==JSON.stringify(after.get(id)));
 const effects=changes.map(id=>(before.get(id)??after.get(id)).kind);
 for(const id of changes)if(id!==r.entity){
  const record=before.get(id)??after.get(id);
  if(r.kind==='town-outline')assert.equal(record.kind,'admin-owner');
  else if(r.kind==='river'||r.kind==='lake-outline')assert.equal(record.kind,'bridgeSpan');
  else assert.fail('unexpected edit '+id);
 }
 if(r.kind.startsWith('forest')){
  assert.deepEqual(w,world);
  const outside=city=>city.wilderness.instances.filter(inst=>inst.sourceKey!==r.entity);
  assert.deepEqual(outside(city),outside(r.source));
 }
 const host=b.nwCreateEditorHost();host.open(city.bytes,{studioDraft:true});
 assert.deepEqual(host.view().document.project.world,world);
 const counts=[...b.nwSettlementHomes(world,b.nwCreateStructureMeter()).values()];
 assert(counts.every(n=>n>0));
 const water=world.entities.filter(e=>e.kind==='waterBody').length;
 const decks=world.entities.filter(e=>e.kind==='bridgeSpan').length;
 console.log(JSON.stringify({label,hash:sha(city.bytes),changes,effects,transfers:city.transfers,counts,water,decks,roads:world.entities.filter(e=>e.kind==='road').length,trees:city.wilderness.instances.length}));
 return y;
}
if(mode==='base'){
 for(const args of [['lake-outline','hill'],['river','world'],['forest','hill'],['forest-outline','world'],['town-outline','world',.99],['forest','dense',73,0]]){
  compare(args.join('/'),req(...args));
 }
 const r=req('town-outline','world',.9),next=compare('detach',r);
 assert.equal(next.city.transfers.left,3);
 const back=compare('restore district',{...r,source:next.city,polygons:r.source.plan.areas.find(a=>a.id===r.entity).polygons});
 assert.equal(back.city.transfers.joined,3);
 assert.deepEqual([...back.city.ownership.members].sort(),[...r.source.ownership.members].sort());
}
if(mode==='water'){
 for(const name of ['bridge','mouth','spanning','tributary']){
  const s=load(name),channels=[...s.channels.values()];
  assert(channels.some(c=>channels.some(d=>d!==c&&d.path.some(p=>Math.hypot(p.x-c.path.at(-1).x,p.y-c.path.at(-1).y)<1e-6))));
  let accepted=0,refit=0;
  for(let i=0;i<channels.length;i++){
   const r=req('river',name,98,i),out=compare(name+'/'+i,r,'either');
   if(name==='bridge')assert.match(out.error,/work exhausted/);
   if(out.city){
    accepted++;
    const bridge=c=>doc(c).project.world.entities.filter(e=>e.kind==='bridgeSpan');
    assert.equal(bridge(out.city).length,bridge(s).length);
    if(JSON.stringify(bridge(out.city))!==JSON.stringify(bridge(s)))refit++;
   }
  }
  console.log(JSON.stringify({name,accepted,refit}));
  if(name==='bridge')assert.equal(accepted,0);
  if(name==='spanning'){assert.equal(accepted,3);assert.equal(refit,1)}
  if(name==='tributary')assert(accepted);
 }
}
if(mode==='fail'){
 const last=req('town-outline','hill',.03);
 const refusal=compare('last home',last,true);assert.match(refusal.error,/home|functional|building/i);
 const wet=req('lake-outline','hill');
 const area=wet.source.plan.areas.find(a=>a.kind==='building');
 wet.polygons=area.polygons.map(poly=>({outer:poly.outer.map(({x,y})=>({x,y})),holes:[]}));
 compare('water over building',wet,true);
 const stale=req('forest','hill');stale.entity='missing';compare('stale source',stale,true);
 const invalid=req('river','world',151);compare('invalid width',invalid,true);
 const lock=req('town-outline','world',.9),d=doc(lock.source);
 d.project.world.policies.locks.push({targetId:lock.entity,aspect:'geometry'});
 lock.source.bytes=new TextEncoder().encode(JSON.stringify(d));compare('locked geometry',lock,true);
 const forest=req('forest','hill'),city=doc(forest.source);
 city.project.world.relations[0].targetId='missing';
 forest.source.bytes=new TextEncoder().encode(JSON.stringify(city));
 compare('failed admission',forest,true);
 for(const kind of ['lake-outline','river','town-outline','forest']){
  const r=req(kind),old=structuredClone(r),steps=b.nwLocalStudioSteps(r);
  assert(!steps.next().done);
  if(kind!=='town-outline')assert(!steps.next().done);
  steps.return();assert.deepEqual(old,r);
 }
 console.log(JSON.stringify({cancelled:4}));
}
if(mode==='union'){
 const grid={size:10,cols:20,rows:20,sites:Array.from({length:400},()=>({patch:1}))};
 const plot=(x,patch)=>({x,y:0,r:14,kind:'wood',patch,source:{key:String(x)}});
 for(const [label,patch,n] of [['joined',1,1],['split',2,2]]){
  const results=[];
  for(const e of [a,b]){
   const plots=[plot(-15,1),plot(15,patch)],t=performance.now(),rows=e.nwJoinWoodlands(plots,grid);
   console.log(JSON.stringify({label,ms:performance.now()-t,n:rows.length}));
   assert.equal(rows.length,n);results.push(rows);
  }
  assert.deepEqual(...results);
 }
 const r=req('forest-outline','hill');
 const disk=x=>({outer:Array.from({length:40},(_,i)=>({x:x+30*Math.cos(i*Math.PI/20),y:30*Math.sin(i*Math.PI/20)})),holes:[]});
 const split=compare('two islands',{...r,polygons:[disk(-60),disk(60)]});
 compare('rejoin',{...r,source:split.city,polygons:r.source.wilderness.sources.find(s=>s.key===r.entity).operations[0].shape.polygons});
}
if(mode==='crossing'){
 const r=req('lake-outline','hill'),road=r.source.plan.roads.find(r=>r.id.endsWith(':22'));
 const [u,v]=road.points;
 let changed=false;
 for(const f of [.5,.35,.65,.45,.55]){
  const x=u.x+f*(v.x-u.x),y=u.y+f*(v.y-u.y);
  const outer=[[-8,-8],[8,-8],[8,8],[-8,8]].map(([a,b])=>({x:x+a,y:y+b}));
  const out=compare('new bridge '+f,{...r,polygons:[{outer,holes:[]}]},'either');
  if(out.city){
   const spans=doc(out.city).project.world.entities.filter(e=>e.kind==='bridgeSpan');
   assert(spans.some(e=>e.geometry.intervals.some(k=>k.carrierId===road.id)));
   changed=true;break;
  }
 }
 assert(changed);
}
