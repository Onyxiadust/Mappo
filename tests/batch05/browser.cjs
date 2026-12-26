// node --expose-internals tests/batch05/browser.cjs HTML SHA256 firefox|chromium
'use strict';
const assert=require('node:assert/strict');
const {opened}=require('../rco01/common.cjs');
const {pathToFileURL}=require('node:url');
const [file,pin,engine]=process.argv.slice(2),input=opened(file);
assert.equal(input.sha256,pin);
assert(['firefox','chromium'].includes(engine));
(async()=>{
 const config=engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{};
 const browser=await require('playwright')[engine].launch(config),errors=[];
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1100,height:740}});
  p.on('pageerror',err=>errors.push(err.message));
  p.on('console',m=>{if(m.text().startsWith('PASS '))console.log(m.text())});
  await p.goto(pathToFileURL(input.path).href);
  await p.waitForFunction(()=>window.Mappo&&document.querySelector('#nw-map').dataset.rwPrimed==='true');
  console.log(engine,browser.version(),pin);
  await p.evaluate(()=>{
   const {world:w,edit:e}=window.Mappo;
   const eq=(a,b,label)=>{if(a!==b)throw Error(label+' expected '+b+' got '+a)};
   const reset=()=>w.generate({preset:'small',name:'Audition',seed:17,replace:true});
   const all=k=>w.getEntities(k),last=k=>all(k).at(-1).id;
   const box=(minX,minY,a,b)=>({minX,minY,maxX:minX+a,maxY:minY+b});
   const settle=(x,y)=>({operation:'container-create',containerKind:'settlement',...box(x,y,40,30)});
   const move=(targetId,dx,dy)=>({operation:'translate',targetId,dx,dy});
   const reshape=(...args)=>({operation:'container-reshape',targetId:last('settlement'),...box(...args)});
   const review=q=>e.preview(q,e.vertexReference());
   const put=q=>{const r=review(q);e.apply(r.reviewId,r.effects.map(f=>f.id))};
   const archive=()=>{const {savedAt,...rest}=JSON.parse(w.exportArchive());return JSON.stringify(rest)};
   const refuse=(q,why=/functional building/)=>{
    const before=archive(),history=JSON.stringify(e.history());
    let message;
    try{review(q)}catch(err){message=err.message}
    if(!message||!why.test(message))throw Error(JSON.stringify(q)+' unexpected '+message);
    eq(archive()===before,true,'unchanged archive');
    eq(JSON.stringify(e.history()),history,'unchanged history');
    console.log('PASS refused '+q.operation+' '+message);
   };
   const reopen=()=>w.importArchive({text:w.exportArchive(),replace:true});
   const occupied=()=>w.getLandCensus(last('settlement')).counts.occupied;
   reset();
   const id=last('settlement');
   eq(occupied(),8,'original town');
   refuse(reshape(-10,78,116,44));
   refuse(move(id,0,100));
   refuse({operation:'scale',mode:'resize',targetIds:[id],factor:.1});
   refuse({operation:'rotate',targetIds:[id],angleDegrees:180,pivot:{x:48,y:50}});
   reopen();eq(occupied(),8,'reopen');
   const first=all('building').find(b=>b.geometry.transform.x===9).id;
   put(reshape(8,9,10,10));eq(occupied(),1,'seven external buildings');
   refuse(move(first,0,20));
   refuse({operation:'retire',targetId:first});
   const rel=JSON.parse(w.exportArchive()).project.world.relations.find(r=>r.kind==='admin-owner'&&r.sourceId===first);
   refuse({operation:'admin-detach',relationId:rel.id});
   e.undo();eq(occupied(),8,'undo');e.redo();eq(occupied(),1,'redo');
   reopen();eq(occupied(),1,'last occupant after reopen');
   put({operation:'group-retire',targetIds:all('building').filter(b=>b.id!==first).map(b=>b.id)});
   refuse({operation:'retire',targetId:first});
   refuse(move(first,0,20));
   put({operation:'group-translate',targetIds:[first,last('settlement')],dx:0,dy:20});
   eq(occupied(),1,'joint relocation');e.undo();eq(occupied(),1,'undo group');
   e.redo();reopen();eq(occupied(),1,'reopen group');
   console.log('PASS group move, Undo, Redo, reopen');
   reset();refuse(settle(0,10),/overlap/);
   put(settle(0,40));refuse(reshape(0,10,40,30),/overlap/);
   refuse(move(last('settlement'),0,-30),/overlap/);
   put(move(last('settlement'),0,-18));reopen();
   eq(all('settlement').length,2,'shared edge');
   eq(occupied(),0,'unpopulated outline');
   console.log('PASS separate settlements and touching edges');
  });
  assert.deepEqual(errors,[]);
  console.log('PASS',engine);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
