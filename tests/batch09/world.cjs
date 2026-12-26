// node --expose-internals tests/batch09/world.cjs HTML SHA256 [Batch08HTML]
'use strict';
const assert=require('node:assert/strict');
const {join}=require("node:path");
const {opened,sha}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const [file,pin,previous]=process.argv.slice(2);
assert(file&&pin&&process.argv.length<=5);
const input=opened(file);
assert.equal(input.sha256,pin,'Unverified editor');
function apiFor(input){
 const {prefix,suffix}=select(input).cuts;
 return new Function(prefix+'return {nwCreateEditorHost,nwCreatePublicApi,nwCreateScatterSource,nwEvaluateScatter,nwScatterPresentation,yardModel,freeYard,yardTransaction};'+suffix)();
}
const api=apiFor(input);
const {nwCreateEditorHost,nwCreatePublicApi,nwCreateScatterSource}=api;
function create(){
 let n=0;
 const host=nwCreateEditorHost({now:()=> '2026-12-25T00:00:00.000Z',entropy:()=>String(++n).padStart(32,'0')});
 const {api}=nwCreatePublicApi({
  view:()=>host.view(),getHistory:()=>host.history(),getWork:()=>host.attemptWork(),
  requestGenerate:q=>host.generate(q),requestOpen:bytes=>host.open(bytes),requestSave:workspace=>host.save(workspace),
  requestReview:({operation,...request})=>{assert.equal(operation,'scatter-edit');return host.previewScatter(request);},
  isReviewCurrent:r=>host.isReviewCurrent(r),requestApply:(r,ids)=>host.applyMove(r,ids),requestHistory:step=>host[step]()
 });
 api.world.generate({preset:'small',name:'UItest',seed:42,replace:true});
 return {host,...api};
}
function source(radius=35,kind='pine',x=-32,y=45){
 const s=nwCreateScatterSource('grove-1','Grove 1');
 s.variants[1].appearance.key=kind;
 if(radius)s.operations.push({key:'op-1',mode:'paint',shape:{kind:'stroke',points:[{x,y}],radius}});
 return s;
}
function preview(h,...sources){
 const text=JSON.stringify({format:'mappo-scatter-state',formatVersion:1,requiredDomains:['mappo.canvas-scatter/1'],sources});
 return h.edit.previewScatter({text,expectedRevision:h.host.view().revision});
}
function apply(h,...sources){
 const r=preview(h,...sources);
 h.edit.apply(r.reviewId,[]);
 return r.scatter;
}
function spruces(scale){
 const s=source(30);
 s.variants.shift();
 s.variants[0].scale={min:scale,max:scale};
 return s;
}
const h=create();
apply(h,source());
h.edit.undo();
const original=h.world.exportArchive(),baseline=h.edit.history();
assert.equal(baseline.redo,1);
for(const scale of [4,2.701]){
 assert.throws(()=>preview(h,spruces(scale)),e=>e.diagnostic?.code==='INVALID_INPUT'&&/2\.7.*5\.4 m/.test(e.message));
 assert.deepEqual(h.edit.history(),baseline);
 assert.equal(h.world.exportArchive(),original);
}
for(const scale of [.25,1,2.7]){
 const s=spruces(scale);
 const {project}=h.host.view().document;
 const state={format:'mappo-scatter-state',formatVersion:1,requiredDomains:['mappo.canvas-scatter/1'],sources:[s]};
 const {instances}=api.nwEvaluateScatter(state,project);
 const report=apply(h,s);
 const rows=h.host.view().document.canvas.decorations;
 assert.equal(report.planted,instances.length);
 assert.equal(rows.length,instances.length);
 assert(rows.length>1);
 for(const [i,row] of rows.entries()){
  const p=instances[i],radius=row.size*row.scale/2;
  assert.deepEqual([row.kind,row.x,row.y,row.turn],['spruce',p.x,p.y,0]);
  assert.equal(p.rotationDegrees,0);
  assert(Math.abs(radius-2*scale)<1e-10&&Math.abs(radius-p.radius)<1e-10);
  for(const prior of rows.slice(0,i)){
   assert(Math.hypot(row.x-prior.x,row.y-prior.y)>=radius+prior.size*prior.scale/2+s.minSpacingMetres-1e-10);
  }
 }
 const saved=h.world.exportArchive();
 h.edit.undo();assert.equal(h.world.exportArchive(),original);
 h.edit.redo();assert.equal(h.world.exportArchive(),saved);
 h.edit.undo();
 console.log('scale',scale,'radius',2*scale,'verified trees',rows.length);
}
function open(api,bytes){
 const host=api.nwCreateEditorHost();
 host.open(new Uint8Array(bytes));
 return host;
}
function survey(api,host){
 const view=host.view(),{project,canvas,palette,scatter}=view.document;
 const {instances}=api.nwScatterPresentation(scatter,project,palette,canvas.decorations);
 const lot=api.yardModel(view.plan,project,scatter,instances,canvas).lots.get(api.freeYard);
 return {view,lot,canvas,scatter};
}
function change(api,host,index,replacement){
 const {view,lot}=survey(api,host),rows=lot.rows.slice();
 if(replacement)rows[index]=replacement;else rows.splice(index,1);
 const result=api.yardTransaction(view,api.freeYard,lot,rows,replacement?'edit':'delete',index);
 assert(!result.error,result.error);
 const request=host.previewCanvasAppearance({expectedRevision:view.revision,text:JSON.stringify(result.state)});
 host.applyMove(request,[]);
}
const prior=previous?opened(previous):input;
if(previous)assert.equal(prior.sha256,'a3780596177526e9bb746762f37d9a709feb8146642a7d93a2c732eee3e8d7f9');
const old=previous?apiFor(prior):api;
const raw=opened(process.env.MAPPO_AURELIS||join(__dirname,'../rrs/fixtures/Wildmere-RDA-20.mappo.json'));
const host=open(old,raw.bytes),before=survey(old,host);
const live=survey(api,open(api,raw.bytes));
function sites(canvas){
 return canvas.decorations.map(r=>[r.kind,r.x,r.y,r.turn,r.size*r.scale].map(v=>typeof v==='number'?Math.round(v*1000)||0:v));
}
assert.equal(sha(JSON.stringify(sites(before.canvas))),sha(JSON.stringify(sites(live.canvas))));
const savedIndex=before.canvas.decorations.findIndex(r=>r.kind==='spruce');
assert(savedIndex>=0);
change(old,host,savedIndex,{...before.lot.rows[savedIndex],turn:37});
const start=survey(old,host);
const ferns=start.lot.origins.flatMap((o,i)=>o?.source.startsWith('v1:woods:')&&start.lot.rows[i].kind==='fern'?[i]:[]);
assert(ferns.length>=2);
const [i,j]=ferns,moved={...start.lot.rows[i],x:start.lot.rows[i].x+.125};
change(old,host,i,moved);change(old,host,j);
const edited=survey(old,host);
assert.deepEqual(edited.lot.rows,start.lot.rows.with(i,moved).toSpliced(j,1));
const loaded=open(api,host.save());
for(const current of [loaded,open(api,loaded.save())]){
 const result=survey(api,current);
 assert.equal(result.canvas.decorations[savedIndex].turn,37);
 assert.deepEqual(result.canvas,edited.canvas);
 assert.deepEqual(result.scatter,edited.scatter);
 assert.deepEqual(result.lot.origins,edited.lot.origins);
 assert.deepEqual(result.lot.rows,edited.lot.rows);
}
console.log('Plant sites match at 1 mm. Authored turn, moved fern, removal, source keys and suppressions retained',prior.sha256);
console.log('PASS world',pin);
