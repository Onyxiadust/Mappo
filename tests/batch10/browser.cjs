// node --expose-internals tests/batch10/browser.cjs HTML SHA256 firefox|chromium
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
  for(const [batch,width,height] of [['sites',1280,800],['roads',1440,900],['water',3440,1440]]){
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
   const jun=(x,y)=>({operation:'junction-create',x,y});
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
   const finish=()=>put(canvas(last('road'),{roadFinish:{surface:'dressed',weathering:62}}));
   const finished=()=>{
    const cs=JSON.parse(w.exportArchive()).canvas?.objects??[];
    return all('road').filter(r=>r.origin==='authored').map(r=>{
     const p=w.getEntity(r.payload.startId).geometry.position,q=w.getEntity(r.payload.endId).geometry.position;
     return {x0:p.x,y0:p.y,x1:q.x,y1:q.y,finish:cs.find(o=>o.targetId===r.id)?.settings.roadFinish??null};
    }).sort((a,b)=>a.x0-b.x0||a.y0-b.y0);
   };
   const eq=(a,b,what)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(what+' '+JSON.stringify({actual:a,expected:b}))};
   const degree=id=>all('road').filter(r=>[r.payload.startId,r.payload.endId].includes(id)).length;
   function refuse(q,code='GEOMETRIC_CONFLICT'){
    const state=()=>[w.getSnapshot().revision,e.history(),all('road'),all('junction'),all('building')];
    const before=state(),r=preview(q);
    eq([r.ok,r.stage,r.code],[false,'preview',code],q.operation+' '+r.message);
    eq(state(),before,'refused edit changed the map or history');
   }
   if(batch==='sites'){
    reset();refuse(jun(70,0),'RELATIONSHIP_CONFLICT');put(jun(70,24));
    const loose=last('junction');
    refuse(move(loose,0,-24),'RELATIONSHIP_CONFLICT');
    const targetId=all('road').find(r=>!r.geometry.interior.length).id;
    put({operation:'road-split',targetId,distance:22});
    const j=last('junction');
    function checkSplit(){
     const {x,y}=w.getEntity(j).geometry.position;
     eq([x,y,degree(j),degree(loose)],[70,0,2,0],'normal split');
    }
    checkSplit();e.undo();eq(degree(j),0,'undo split');e.redo();checkSplit();reopen();checkSplit();
    obs('GEO-09',{degree:degree(j)});
    reset();put(jun(25,40));refuse(jun(25,40));put(jun(25,60));refuse(move(last('junction'),0,-20));
    reset();put(road(10,40,45,40));const sourceId=one('road').payload.endId;
    put(road(55,40,95,40));const dest=one('road').payload.startId;
    put({operation:'junction-weld',sourceId,targetId:dest});
    eq(degree(dest),2,'weld');e.undo();eq(degree(sourceId),1,'undo weld');e.redo();reopen();
    eq([degree(dest),degree(sourceId)],[2,0],'reopen weld');obs('GEO-10',{welded:degree(dest)});
    reset();put(house(20,35,10));refuse(jun(25,40));put(jun(40,40));refuse(move(last('junction'),-15,0));
    reset();put(jun(25,40));const a=last('junction');refuse(house(20,35,10));refuse(house(25,35,10));
    put(house(41,35,10));refuse(move(last('building'),-21,0));put(move(last('building'),-14,0));
    put({operation:'road-draw',width:3,nodes:[{junctionId:a},pt(15,70)]});reopen();
    eq(degree(a),1,'neighboring site');obs('GEO-11',{connected:degree(a)});
   }
   if(batch==='roads'){
    const stone={surface:'dressed',weathering:62},fresh={surface:'dressed',weathering:9};
    function check(n,expected){
     const rows=finished();eq(rows.length,n,'segment count');
     for(const r of rows)eq(r.finish,expected(r),'finish '+JSON.stringify(r));
    }
    reset();put(road(0,60,100,60));finish();put({operation:'road-split',targetId:last('road'),distance:50});
    check(2,()=>stone);e.undo();check(1,()=>stone);
    put(road(50,20,50,100));const crossing=r=>r.y0===r.y1?stone:null;
    check(4,crossing);e.undo();check(1,()=>stone);e.redo();reopen();check(4,crossing);
    reset();put(road(0,70,120,70));finish();put(mountain(40,40,40,60,4000));reopen();check(2,()=>stone);
    // Give an existing tail an independent style, then cut it again in the same session.
    reset();put(road(0,60,100,60));const original=last('road');
    put({operation:'road-split',targetId:original,distance:50});
    const q=canvas(original,{roadFinish:stone}),style=JSON.parse(q.text);
    style.objects.push({targetId:last('road'),settings:{roadFinish:fresh}});
    put({...q,text:JSON.stringify(style)});put(road(75,20,75,100));
    const recut=r=>r.y0!==r.y1?null:r.x0===0?stone:fresh;
    check(5,recut);reopen();check(5,recut);
    obs('GEO-04',{recut:finished()});
   }
   if(batch==='water'){
    const river=x=>auto({...water(x,35,8,50),waterKind:'river'});
    const flow=dx=>put({operation:'water-translate',targetId:last('waterBody'),dx,dy:0});
    const spans=()=>all('bridgeSpan').map(b=>b.geometry.intervals.map(i=>[i.fromDistance,i.toDistance]));
    const retire=()=>put({operation:'container-retire',targetId:last('waterBody')});
    const check=(a,b)=>eq(spans(),[[[a,b]]],'crossing');
    const setup=()=>{reset();put(river(20));put(auto(road(0,60,100,60)));check(17.76,30.24)};
    setup();flow(20);check(37.76,50.24);flow(-20);check(17.76,30.24);put(river(72));check(17.76,82.24);
    retire();check(17.76,30.24);e.undo();eq(all('waterBody').length,2,'restored water');check(17.76,82.24);
    e.redo();reopen();check(17.76,30.24);flow(20);check(37.76,50.24);retire();eq(spans(),[],'last water');
    setup();put(river(72));
    put({operation:'bridge-reshape',targetId:last('bridgeSpan'),intervals:[{carrierId:last('road'),fromDistance:10,toDistance:90}],name:'Walk',deckWidth:4});
    retire();check(10,90);e.undo();check(10,90);e.redo();reopen();check(10,90);
    obs('GEO-16',{manual:spans(),automatic:[64.48,12.48]});
   }
   },batch);
  }
  assert.deepEqual(errors,[]);assert.equal(opened(file).sha256,pin);
  console.log('PASS Batch 10',engine);
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
