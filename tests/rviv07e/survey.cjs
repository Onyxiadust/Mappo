// Observe the same emitted survey functions, with and without their private caches.
// No changes to editor sources, limits, inputs or distribution choices.
'use strict';
const {opened,sha}=require('../rco01/common.cjs'),{select}=require('../rco06/rv4-select.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
const [file,side]=process.argv.slice(2);
const input=opened(file),pin=input.sha256;
assert.equal(pin,require(side==='A'?'../rviv06/reference.json':'./reference.json').sha256);
const {prefix,suffix}=select(input).cuts;
const api=new Function(prefix+`return {nwCreateEditorHost,nwEmptyCanvas,styledDecoration,freeYard,yardObject,yardClearance,
 createPlacementSpace,reserveSavedRows,nwScatterPresentation,decorationContext,yardModel,
 reset(plan,cold){parcelYardCache.delete(plan.decorPlan??plan);if(cold)lastYardSurvey=null;},
 survey(){return lastYardSurvey}
};`+suffix)();
const hash=x=>sha(JSON.stringify(x)),log=d=>console.log(JSON.stringify({pin,side,...d}));
const empty={areas:[],paths:[],roads:[]};
const space=api.createPlacementSpace(empty,[{x:20,y:20,radius:1.5}]);
const r={...api.styledDecoration('bench',0,0,90,1),points:[{x:-4,y:0},{x:4,y:0}],scale:1.5,closed:false};
const item=api.yardObject('a',{x:2,y:4},r,0);
assert(Math.abs(item.points[0].x-2)<1e-8&&Math.abs(item.points[0].y+2)<1e-8);
api.reserveSavedRows({...space,owners:new Map([['a',{anchor:item.anchor,saved:true,rows:[r]}]])});
assert(!api.yardClearance({x:2,y:8},item.points,.1,false));
assert(api.yardClearance({x:6,y:8},item.points,.1,false));
assert(Array.from(space.bins.values()).flat().some(o=>o.line&&o.pad>0));
assert(Array.from(space.bins.values()).flat().some(o=>o.center?.x===20));
log({test:'line, rotation, collision and scatter exclusions',pass:true});
for(const map of ['Small','Aurelis','Crownreach']){
 let i=0;
 const h=api.nwCreateEditorHost({now:()=> '2026-12-25T12:00:00.000Z',entropy:()=>(++i).toString(16).padStart(32,'0')});
 h.open(map==='Small'?Buffer.from(JSON.stringify(require('../rviv05/cases.json').Small.doc)):fs.readFileSync(__dirname+(map==='Aurelis'?'/../rviv05/Aurelis.mappo.json':'/../rviv06/Crownreach.json')));
 const start=h.view(),d=start.document,plan=start.plan,project=d.project;
 const base=d.canvas??api.nwEmptyCanvas();
 const space=api.createPlacementSpace(plan,[]);
 assert(space.pathsById.size>0);
 assert(Array.from(space.bins.values()).flat().some(o=>o.access));
 function get(label,appearance,expected=null,source=project,model=plan){
  const existing=api.nwScatterPresentation(d.scatter??null,source,d.palette??null,appearance.decorations).instances;
  const load=()=>api.yardModel(model,source,d.scatter??null,existing,appearance);
  const prior=api.survey();
  api.reset(model,false);const data=load(),hit=api.survey()===prior;
  if(expected!==null)assert.equal(hit,expected,map+' '+label);
  assert.equal(load(),data);
  const snapshot=data=>hash([data.items,Array.from(data.lots)]);
  const a=snapshot(data);api.reset(model,true);const cold=load();assert.equal(a,snapshot(cold));
  const types={};for(const x of data.items)types[x.r.kind]=(types[x.r.kind]??0)+1;
  const byLot=[...data.lots].filter(([k])=>k!==api.freeYard).map(([k,l])=>[k,hash(l.rows)]);
  const count=byLot.length,stored=data.lots.get(api.freeYard);
  const keyBytes=api.survey().key.reduce((s,v)=>s+(typeof v==='string'?Buffer.byteLength(v):0),0);
  log({map,label,hit,count,items:data.items.length,keyBytes,hash:a,types,paths:space.pathsById.size,pass:true});
  return {byLot:new Map(byLot),stored,data};
 }
 const original=get('original',base,false);
 const addition={...api.styledDecoration('bench',5,5,45,1),independent:true};
 const more={...base,decorations:[...(base.decorations??[]),addition]};
 get('independent',more,!!base.decorations);
 const obstacle={...addition};delete obstacle.independent;
 get('obstacle',{...more,decorations:[...(base.decorations??[]),obstacle]},false);
 if(map!=='Small')continue;
 const organic={...base,decorationDensity:100};
 const active=get('organic',organic,false);
 const lot=active.byLot.keys().next().value;
 const authored={...organic,objects:[{targetId:lot,settings:{yard:[obstacle]}}]};
 const placed=get('authored',authored,false);
 assert.deepEqual(placed.data.lots.get(lot).rows,[obstacle]);
 const changed=get('rotated',{...authored,objects:[{targetId:lot,settings:{yard:[{...obstacle,turn:90}]}}]},false);
 assert.notEqual(changed.byLot.get(lot),placed.byLot.get(lot));
 const target=project.world.entities.find(e=>e.kind==='building'),id=target.id;
 const review=h.previewLand({operation:'building-label',targetId:id,label:'Farm'});
 h.applyMove(review,review.effects.map(e=>e.id));
 const current=h.view();
 assert.equal(api.decorationContext(current.document.project,organic).role(id),'farm');
 assert.equal(api.decorationContext(project,organic).role(id),'cottage');
 get('unchanged',organic,false);
 const renamed=get('farm',organic,false,current.document.project,current.plan);
 const changedLots=[...renamed.byLot.keys()].filter(k=>active.byLot.get(k)!==renamed.byLot.get(k));
 log({map,label:'cottage to farm',changedLots,pass:true});
 assert(changedLots.length);
 h.undo();const old=h.view();
 const back=get('undo',organic,false,old.document.project,old.plan);
 assert.deepEqual(back.byLot,active.byLot);
}
