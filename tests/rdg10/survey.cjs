// node --expose-internals tests/rdg10/survey.cjs HTML SHA256
// Fixed Studio generation from the RDG-09 audit. Its exact world, placement
// order and saved tree coordinates matter to this single-oak regression.
'use strict';
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {opened,sha}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const [file,pin]=process.argv.slice(2);
assert.equal(process.argv.length,4);
const input=opened(file);
assert.equal(input.sha256,pin);
const {prefix,suffix}=select(input).cuts;
const api=new Function(prefix+`return {
 nwCreateEditorHost,nwScatterPresentation,yardModel,yardTransaction,freeYard,
 nwValidateCanvas,nwWorldCapacity,nwEncodeNativeDocument,autoDecorationSources,
 styledDecoration,decorParcel,itemGroundDetail,markAutoDecoration,projectDecorationEdits,
 raw:()=>lastYardSurvey.wild
};`+suffix)();
const fixture=opened(join(__dirname,'dense.mappo.json'));
assert.equal(fixture.sha256,'4751cdf1fa4a2f76769375556fb0071c2d81484ec15e3e72de86e197a818b896');
const document=JSON.parse(fixture.bytes);
const cap=api.nwWorldCapacity(document.project.world).entities;
function open(bytes){
 const host=api.nwCreateEditorHost({now:()=>document.savedAt});
 host.open(bytes);
 return host;
}
function read(host){
 const view=host.view(),{canvas,project,palette,scatter}=view.document;
 const {instances}=api.nwScatterPresentation(scatter,project,palette,canvas.decorations);
 const frame=api.yardModel(view.plan,project,scatter,instances,canvas);
 const lot=frame.lots.get(api.freeYard);
 const raw=api.raw(),sources=raw.map(r=>api.autoDecorationSources.get(r));
 assert(sources.every(Boolean));
 assert.equal(new Set(sources).size,sources.length,'Duplicate source');
 const digest=sha(JSON.stringify(raw.map((r,i)=>[sources[i],r])));
 const manual=canvas.decorations.length;
 assert.deepEqual(lot.rows.slice(0,manual),canvas.decorations);
 const rows=lot.rows.slice(manual),origins=lot.origins.slice(manual);
 const shades=[];
 for(const o of frame.items)if(o.parcelId===api.freeYard&&o.index>=manual)
  shades[o.index-manual]=api.itemGroundDetail(o);
 assert.equal(shades.length,rows.length);
 const {combinedRecords}=api.nwValidateCanvas(canvas,project,undefined,palette,scatter).summary;
 return {view,canvas,lot,raw,digest,manual,rows,origins,shades,spare:cap-combinedRecords};
}
function transaction(h,before,action,index,row){
 const {view,lot}=before,rows=lot.rows.slice();
 assert.equal(view,h.view());
 if(action==='delete')rows.splice(index,1);
 else if(action==='edit')rows[index]=row;
 else rows.push(row);
 const tx=api.yardTransaction(view,api.freeYard,lot,rows,action,index);
 assert(!tx.error,tx.error);
 const review=h.previewCanvasAppearance({expectedRevision:view.revision,text:JSON.stringify(tx.state)});
 assert.deepEqual(review.appearance.changedScopes,['decorations']);
 assert.equal(h.view(),view);
 h.applyMove(review,[]);
 return read(h);
}
const host=open(fixture.bytes),base=read(host);
assert.equal(base.manual,5937);
assert.equal(base.spare,2644);
assert.deepEqual(base.canvas,document.canvas);
// The new geometry grid is stable at 2,410 sites. RDG-08's 2,300 sites
// included a summit rock 33 cm from the site the new grid generates.
assert.equal(base.raw.length,2410);
assert.equal(base.digest,'dd5b54206048d53a60235875634782405e98ad07bfb89a5afc2425acf9fd6e4e');
assert.deepEqual(base.rows,base.raw);
assert(base.origins.every(Boolean));

// Use the actual pre-change source, site signature and shifted candidate.
// A replacement stays on its saved site. A deletion keeps its clearing.
// Never retarget an edit to another world or an ambiguous or remote slot.
const slot='v1:summit:e:a6246d3add4c0d0635c39c5880fa5c76:5:0:0:0:bedrock';
const hidden={source:slot,origin:'1f91a8c0bb0e0255583ad70251c5f1f1'};
const rockSite=base.raw.find(r=>api.autoDecorationSources.get(r)===slot);
assert(rockSite&&Math.abs(rockSite.x-217.47307156223968)<.001);
const replacement={...rockSite,x:217.80183091318116+.125};
const displaced={...hidden,replacement};
const world=document.project.world.id;
function project(rows,edit,id=world){
 const lot={};
 api.projectDecorationEdits(lot,[],rows,[edit],id);
 return lot;
}
const overlap=project([rockSite],displaced);
assert.deepEqual(overlap.rows,[replacement]);
assert.deepEqual(overlap.origins,[hidden]);
assert.deepEqual(project([rockSite],hidden).rows,[]);
assert.deepEqual(project([rockSite],hidden,'w:'+'2'.repeat(32)).rows,[rockSite]);
const other=api.markAutoDecoration({...rockSite,x:rockSite.x+100},...slot.split(':').slice(1,-1));
assert.equal(api.autoDecorationSources.get(other),slot);
assert.deepEqual(project([other],displaced).rows,[other,replacement]);
assert.deepEqual(project([rockSite,other],hidden).rows,[rockSite,other]);

function unchanged(snapshot){
 assert.equal(snapshot.digest,base.digest,'Sampling changed outside the footprint');
 assert.equal(snapshot.rows.length,base.raw.length,'Display lost scenery under storage pressure');
 assert.deepEqual(snapshot.origins,base.origins);
 assert.deepEqual(snapshot.rows,base.rows);
 assert.deepEqual(snapshot.shades,base.shades);
}
function pressure(room){
 // Valid suppressions outside the active stamp mask change only record use.
 const doc=structuredClone(document);
 const stamp=doc.scatter.sources.find(s=>s.variants[0].appearance.kind==='stamp');
 for(let i=0;i<base.spare-room;i++)stamp.suppressed.push(stamp.key+':'+stamp.seed+':'+(25000+i)+':30000');
 const h=open(api.nwEncodeNativeDocument(doc)),current=read(h);
 assert.equal(current.spare,room);
 unchanged(current);
 return h;
}
const {maxX,maxY}=base.view.plan.bounds,x=maxX-3,y=maxY-3;
assert(!api.decorParcel(base.view.plan,{x,y}));
const oak=api.styledDecoration('oak',x,y,0,0);
const bench=api.styledDecoration('bench',x,y,0,0);
function add(h,row){
 const a=read(h),b=transaction(h,a,'add',a.lot.rows.length,row);
 assert.deepEqual(b.canvas.decorations.slice(0,-1),a.canvas.decorations);
 assert.deepEqual(b.canvas.decorations.at(-1),row===bench?{...row,independent:true}:row);
 assert.equal(b.spare,a.spare-1);
 return b;
}
// One additional oak shifted 12 base, rim and plateau props up to 1,073 m
// from this site. A bench at the same spot was already a stable control.
unchanged(add(host,oak));
const planted=host.save();
unchanged(read(open(planted)));
host.undo();
assert.deepEqual(host.view().document.canvas,base.canvas);
host.redo();
assert.equal(sha(host.save()),sha(planted));
const restored=transaction(host,read(host),'delete',base.manual);
unchanged(restored);
assert.deepEqual(restored.canvas.decorations,base.canvas.decorations);
unchanged(add(host,bench));

unchanged(add(pressure(2301),oak));
unchanged(add(pressure(1),oak));
const full=pressure(0),prior=full.view(),history=full.history(),bytes=full.save();
assert.throws(()=>add(full,oak),e=>e.diagnostic?.code==='RESOURCE_EXHAUSTED'&&/combined appearance/.test(e.message));
assert.equal(full.view(),prior);
assert.deepEqual(full.history(),history);
assert.equal(sha(full.save()),sha(bytes));
unchanged(read(full));

// Move and hide two rockfalls in the highland area the oak used to disturb.
// Repeat the oak addition after reopening the sparse edits. Every remaining
// source must still project once and at the exact same coordinates.
const near=pressure(4);
const rock=slot=>base.origins.findIndex(({source})=>source.startsWith('v1:base:')&&source.endsWith(':3:0:'+slot+':rockfall'));
const movedIndex=rock(0),hiddenIndex=rock(2);
assert(movedIndex>=0&&hiddenIndex>movedIndex);
const moved={...base.rows[movedIndex],x:base.rows[movedIndex].x+.125};
assert.equal(moved.kind,'rockfall');
assert.equal(base.rows[hiddenIndex].kind,'rockfall');
const a=transaction(near,read(near),'edit',base.manual+movedIndex,moved);
assert.equal(a.spare,3);
assert.deepEqual(a.rows,base.rows.with(movedIndex,moved));
const b=transaction(near,a,'delete',base.manual+hiddenIndex);
const expectedRows=a.rows.toSpliced(hiddenIndex,1);
const expectedOrigins=base.origins.toSpliced(hiddenIndex,1);
const expectedEdits=[{...base.origins[movedIndex],replacement:moved},base.origins[hiddenIndex]];
function sparse(state,room){
 assert.equal(state.spare,room);
 assert.equal(state.digest,base.digest);
 assert.deepEqual(state.canvas.decorationEdits,expectedEdits);
 assert.deepEqual(state.origins,expectedOrigins);
 assert.deepEqual(state.rows,expectedRows);
 assert.deepEqual(state.shades,base.shades.toSpliced(hiddenIndex,1));
}
sparse(b,2);
const resumed=open(near.save());
const c=add(resumed,oak);
sparse(c,1);
const copied={...c.rows[0],x:c.rows[0].x+2};
const d=transaction(resumed,c,'copy',c.manual,copied);
assert.deepEqual(d.canvas.decorations.at(-1),{...copied,independent:true});
sparse(d,0);
sparse(read(open(resumed.save())),0);
// Probe the adaptive roadside grid on a long rural road that exercises
// the length-dependent branch. Reserve unrelated space outside the verge.
function verge(count){
 const road={id:'entity:test:33',width:2,points:[{x:-20000,y:0},{x:20000,y:0}]};
 const plan={areas:[],paths:[],roads:[road],bounds:{minX:-21000,minY:-200,maxX:21000,maxY:200}};
 const project={world:{id:'world:11111111',entities:[],relations:[]}};
 const decorations=Array.from({length:count},(_,i)=>api.styledDecoration('oak',-18000+i*7,155,0,0));
 const canvas={decorationDensity:48,objects:[],decorations};
 const lot=api.yardModel(plan,project,{},[],canvas).lots.get(api.freeYard);
 assert(lot.rows.length<=9216);
 assert.deepEqual(lot.rows.slice(0,count),decorations);
 return lot.rows.slice(count).filter(r=>api.autoDecorationSources.get(r).startsWith('v1:verge:'));
}
const rural=verge(0);
assert(rural.length>1000);
assert.deepEqual(verge(50),rural);
console.log('PASS: 2410 exact source placements at 2301, 4, 1 and 0 free slots. Oak, bench, sparse edits, copy, Undo, Redo and reopen preserved unrelated scenery.');
