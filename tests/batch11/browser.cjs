// node --expose-internals tests/batch11/browser.cjs HTML SHA256 firefox|chromium
'use strict';
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {opened}=require('../rco01/common.cjs');
const [file,pin,engine]=process.argv.slice(2);
assert.equal(opened(file).sha256,pin);
assert(['firefox','chromium'].includes(engine));
async function run(){
 const browser=await require('playwright')[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
  console.log(engine,browser.version(),pin);
  const p=await browser.newPage({offline:true}),errors=[];
  p.on('pageerror',err=>errors.push(err.message));
  p.on('console',m=>{if(m.text().startsWith('OBS '))console.log(m.text().slice(4))});
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&document.querySelector('#nw-map').dataset.rwPrimed==='true');
  for(const [batch,width,height] of [['terrain',1280,800],['decks',1440,900],['drive',3440,1440]]){
   await p.setViewportSize({width,height});
   console.log(batch,width,height);
   await p.evaluate(batch=>{
   const {world:w,edit:e}=window.Mappo;
   const obs=(id,detail)=>console.log('OBS '+JSON.stringify({id,...detail}));
   const reset=(city=false)=>w.generate({preset:'small',name:'Audition',seed:17,replace:true,...(city?{}:{mode:'roads-only'})});
   const all=k=>w.getEntities(k),one=k=>all(k).at(-1),last=k=>one(k).id;
   const pt=(x,y)=>({x,y}),box=(x,y,a,b=a)=>({minX:x,minY:y,maxX:x+a,maxY:y+b});
   const mountain=(x,y,a,b,deltaMm)=>({operation:'terrain-create',name:'Hill',parentId:null,deltaMm,
    polygons:[{outer:[pt(x,y),pt(x+a,y),pt(x+a,y+b),pt(x,y+b)],holes:[]}]});
   const road=(x,y,X,Y,width=4)=>({operation:'road-draw',nodes:[pt(x,y),pt(X,Y)],width});
   const water=(x,y,a,b)=>({operation:'container-create',containerKind:'waterBody',waterKind:'lake',name:'Pond',...box(x,y,a,b)});
   const house=(x,y,a)=>({operation:'building-create',...box(x,y,a),height:4});
   const move=(targetId,dx,dy)=>({operation:'translate',targetId,dx,dy});
   const auto=edit=>({operation:'automatic-crossing',edit});
   const canvas=(targetId,settings)=>({operation:'canvas-appearance-edit',expectedRevision:w.getSnapshot().revision,
    text:JSON.stringify({format:'mappo-canvas-state',formatVersion:1,requiredDomains:['mappo.canvas-appearance/1'],defaults:{},regions:[],objects:[{targetId,settings}]})});
   function attempt(q,apply=true){
    let stage='preview';
    try{
     const r=e.preview(q,e.vertexReference());stage='apply';
     if(apply)e.apply(r.reviewId,r.effects.map(f=>f.id));else e.cancel(r.reviewId);
     return {ok:true,stage:apply?'applied':'reviewed',effects:r.effects.map(f=>f.action+' '+f.kind)};
    }catch(err){return {ok:false,stage,code:err.diagnostic?.code,message:err.message}}
   }
   const put=q=>{const result=attempt(q);if(!result.ok)throw Error(q.operation+' setup failed: '+result.message);return result};
   const preview=q=>attempt(q,false);
   const reopen=()=>w.importArchive({text:w.exportArchive(),replace:true});
   const eq=(a,b,label)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(label+' '+JSON.stringify({actual:a,expected:b}))};
   function refuse(q,code='GEOMETRIC_CONFLICT'){
    const state=()=>{const {savedAt,...doc}=JSON.parse(w.exportArchive());return JSON.stringify([doc,e.history(),w.getSnapshot().revision])};
    const before=state(),result=attempt(q);
    eq([result.ok,result.stage,result.code],[false,'preview',code],q.operation+' '+result.message);
    if(state()!==before)throw Error('refusal changed state '+q.operation);
   }
   const slope=slopePercent=>({operation:'terrain-slope',targetId:last('terrainBand'),slopePercent});
   const height=deltaMm=>({operation:'terrain-height',deltaMm,targetId:last('terrainBand')});
   const rise=()=>one('terrainBand').payload.deltaMm;
   if(batch==='terrain'){
    reset();put(mountain(40,40,40,60,-5000));const spot=house(40.1,55,9);
    refuse(spot);put(slope(0));put(spot);refuse(slope(100));
    put(slope(70));refuse(slope(71));reopen();refuse(slope(100));
    put(move(last('building'),1,0));put(slope(100));
    e.undo();eq(one('terrainBand').payload.slopePercent,70,'undo rim');e.redo();reopen();
    refuse(move(last('building'),-1,0));
    eq(one('building').geometry.transform.x,41.1,'legal setback');
    obs('GEO-05',{clearance:1.1,transition:[70,71]});

    reset();put(mountain(20,30,60,60,6000));put(height(-2000));
    eq(rise(),-2000,'bare depression');e.undo();
    const finish={texture:'sandstone',weathering:37};
    put(canvas(last('terrainBand'),{mountain:finish}));put(height(5000));
    e.undo();eq(rise(),6000,'undo height');e.redo();
    refuse(height(-2000),'CONSENT_REQUIRED');reopen();refuse(height(-2000),'CONSENT_REQUIRED');
    eq(rise(),5000,'retained rise');
    const row=JSON.parse(w.exportArchive()).canvas.objects.find(o=>o.targetId===last('terrainBand'));
    eq(row.settings.mountain,finish,'preserved finish');obs('GEO-06',{rise:rise(),finish});

    reset();put(mountain(80,30,50,60,20000));put(auto(water(30,35,22,40)));
    const surface=()=>[20,70,80].map(x=>w.surface(pt(x,60)));
    const request=auto(road(20,60,70,60)),hard=surface();
    eq(hard.map(s=>s.effectiveHeightMm),[0,0,20000],'cliff banks');
    put(request);eq(all('bridgeSpan').length,1,'level bridge');e.undo();put(slope(0));
    const gentle=surface(),raw=s=>s.map(({effectiveHeightMm,...rest})=>rest);
    eq(raw(gentle),raw(hard),'raw contour records');
    eq(gentle.map(s=>s.heightMm??s.bandHeightMm),[0,0,20000],'contour heights');
    if(!(gentle[1].effectiveHeightMm-gentle[0].effectiveHeightMm>12500))throw Error('25 percent approach grade');
    refuse(request);reopen();eq(surface(),gentle,'bank heights after reopen');refuse(request);
    obs('GEO-07',{effectiveMm:gentle.map(s=>Math.round(s.effectiveHeightMm))});
   }
   if(batch==='decks'){
    reset();put(auto(water(42,20,16,55)));put(auto(road(0,50,100,50,2)));
    const bridge=deckWidth=>({operation:'bridge-reshape',targetId:last('bridgeSpan'),
     intervals:[{carrierId:one('bridgeSpan').geometry.intervals[0].carrierId,fromDistance:10,toDistance:90}],name:'Walk',deckWidth});
    put(bridge(20));put({operation:'land-create',...box(14,52,24,7)});reopen();
    const survey=()=>w.getPropertySurvey(last('parcel'));
    const covered=()=>{const q=survey();eq([q.area,q.open,q.clearSpan,q.cells.length],[168,0,0,0],'covered')};
    covered();refuse(house(16,53,4));eq(preview(house(16,61,4)).ok,true,'outside the deck');
    put(bridge(10));const partial=survey();
    if(!partial.open||partial.open>=138||partial.cells.some(c=>c.y<=55+partial.step*Math.SQRT1_2))throw Error('partial coverage');
    refuse(house(16,53,4));eq(preview(house(16,56,4)).ok,true,'clear after narrowing');
    e.undo();covered();e.redo();reopen();eq(survey().cells,partial.cells,'partial reopened');
    put(house(16,56,4));obs('GEO-08',{covered:0,partial:partial.open,span:partial.clearSpan});
   }
   if(batch==='drive'){
    reset(true);
    const doc=JSON.parse(w.exportArchive()),world=doc.project.world;
    const path=world.entities.find(t=>t.kind==='accessPath');
    const door=world.relations.find(r=>r.kind==='access-binding'&&r.targetId===path.id);
    const roadLink=world.relations.find(r=>r.kind==='connection'&&r.sourceId===path.id);
    const sample=()=>{
     const {cells,zones,front,area,open,clearSpan}=w.getPropertySurvey(door.sourceId);
     return {cells,zones,front,area,open,clearSpan};
    };
    const first=sample();eq(first.front,pt(0,-1),'road-facing vector');eq(first.zones.rear,59.5,'rear area');
    path.geometry.points.reverse();
    for(const port of [door.payload.providerPort,roadLink.payload.sourcePort])port.end=port.end==='start'?'end':'start';
    w.importArchive({text:JSON.stringify(doc),replace:true});
    eq(sample(),first,'driveway reversal');reopen();eq(sample(),first,'driveway reopened');
    obs('GEO-21',{zones:first.zones,front:first.front});
   }
   },batch);
  }
  assert.deepEqual(errors,[]);assert.equal(opened(file).sha256,pin);
  console.log('PASS Batch 11',engine);
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
