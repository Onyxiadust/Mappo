// node --expose-internals tests/rw14/generation.cjs HTML REPORT.json
// Exercise the pinned editor's real generators, native admission and editor save path.
'use strict';
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {opened,sha,writeNew}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const ref=require('./reference.json');
const [file,out]=process.argv.slice(2);
assert(file&&out&&process.argv.length===4);
const input=opened(file);
assert.equal(ref.milestone,'RW-14');
assert.equal(input.sha256,ref.sha256);
assert.equal(input.size,ref.bytes);
const fixture=opened(join(__dirname,'../rrs/browser/wildmere.json'));
assert.equal(fixture.sha256,'deeb0598e9a8ac1189415c8cde59348eedf0076f03c11d3323441538e71aa3de');
const {prefix,suffix}=select(input).cuts;
const api=new Function(prefix+`return {
 nwMountainWorld,nwWorldPreset,nwTunedWorld,nwTuningBase,nwCommitForests,
 nwPlantTrees,nwForestTree,decoratedWorld,nwCreateEditorHost,nwScatterPresentation,
 nwWoodSets,yardModel,freeYard,yardUpdate,nwValidateCanvas,nwWorldCapacity
};`+suffix)();
const decode=bytes=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
const tree=i=>i.appearance?.kind==='builtin'&&['oak','pine'].includes(i.appearance.key);
function noTreeSources(doc){
 for(const source of doc.scatter?.sources??[])assert(!source.variants.some(tree),source.key);
 assert.equal(api.nwPlantTrees(doc),doc,'already planted map must be a no-op');
}
function verifyPlanting(bytes,instances){
 const doc=decode(bytes),trees=instances.filter(tree),rows=doc.canvas.decorations;
 noTreeSources(doc);
 assert(trees.length>1000&&trees.every(api.nwForestTree));
 assert.equal(rows.length,trees.length);
 const counts={oak:0,spruce:0};
 for(const [i,t] of trees.entries()){
  const r=rows[i],kind=t.appearance.key==='pine'?'spruce':'oak';
  assert.equal(r.kind,kind);
  assert.equal(r.x,t.x);assert.equal(r.y,t.y);
  assert.equal(r.turn,t.rotationDegrees);
  assert(r.scale>0&&r.size>0);
  counts[kind]++;
 }
 assert(counts.oak>0&&counts.spruce>0);
 return counts;
}
function inspect(host){
 const view=host.view(),{project,scatter,palette,canvas}=view.document;
 noTreeSources(view.document);
 const {instances}=api.nwScatterPresentation(scatter,project,palette,canvas.decorations);
 assert(!instances.some(tree),'tree still drawn through scatter');
 assert(instances.some(i=>i.appearance.key==='shrub')&&instances.some(i=>i.appearance.key==='rock'));
 const woods=api.nwWoodSets.get(instances);
 assert(woods&&[...woods.plots.values()].some(p=>p.trees.some(tree)),'lost woodland floor');
 const model=api.yardModel(view.plan,project,scatter,instances,canvas);
 const rows=model.lots.get(api.freeYard).rows;
 const items=new Map(model.items.filter(i=>i.parcelId===api.freeYard).map(i=>[i.index,i]));
 assert.equal(items.size,rows.length);
 for(const [index,row] of rows.entries()){
  const item=items.get(index);
  assert.equal(item.r,row);
  assert.equal(item.x,row.x);assert.equal(item.y,row.y);
 }
 const summary=api.nwValidateCanvas(canvas,project,undefined,palette,scatter).summary;
 const capacity=api.nwWorldCapacity(project.world).entities;
 assert(summary.combinedRecords<=capacity);
 return {rows,combined:summary.combinedRecords,capacity,liveInstances:instances.length};
}
function exercise(name,dense){
 const recipe=JSON.parse(fixture.bytes);
 if(dense){
  recipe.width=1400;recipe.height=1000;
  recipe.adjustments.treeDensity=100;recipe.wild.cover=100;
 }
 const p=api.nwWorldPreset(recipe),density=dense?100:70;
 // The public builder returns final bytes. Studio keeps the grove layout
 // available for editing up to the moment the user accepts the world.
 const world=dense?api.nwCommitForests(api.nwTunedWorld(api.nwTuningBase(p),p.adjustments)):api.nwMountainWorld(p);
 const live=world.wilderness.instances;
 if(dense)assert(decode(world.bytes).scatter.sources.some(s=>s.variants.some(tree)));
 else verifyPlanting(world.bytes,live);
 const bytes=api.decoratedWorld(world.bytes,density);
 const counts=verifyPlanting(bytes,live);
 assert.deepEqual(counts,dense?{oak:1537,spruce:633}:{oak:1450,spruce:781},
  'forest placement changed relative to RW-13');
 const host=api.nwCreateEditorHost();
 host.open(bytes);
 const view=host.view(),before=inspect(host);
 const planted=view.document.canvas.decorations,rows=planted.slice();
 assert.deepEqual(before.rows.slice(0,planted.length),planted);
 assert(before.rows.length>planted.length,'missing automatic surroundings');
 assert.equal(view.document.canvas.decorationDensity,density);
 const oak=planted.findIndex(r=>r.kind==='oak'),spruce=planted.findIndex(r=>r.kind==='spruce');
 const removed=rows[spruce];
 rows[oak]={...rows[oak],x:rows[oak].x+.125};
 rows.splice(spruce,1);
 const text=JSON.stringify(api.yardUpdate(view,api.freeYard,rows,true));
 console.log(name,counts,'free rows',before.rows.length,'combined before',before.combined,'capacity',before.capacity);
 const review=host.previewCanvasAppearance({expectedRevision:view.revision,text});
 assert(host.isReviewCurrent(review));
 host.applyMove(review,[]);
 const saved=host.save(),reopened=api.nwCreateEditorHost();
 reopened.open(saved);
 const after=inspect(reopened);
 const reopenedDoc=reopened.view().document;
 assert.deepEqual(reopenedDoc.canvas.decorations,rows,'moved or removed tree changed on reopen');
 assert(!reopenedDoc.canvas.landscapeEdited,'independent tree edit froze the automatic landscape');
 assert.deepEqual(after.rows.slice(0,rows.length),rows);
 assert(after.rows.length>rows.length,'missing automatic surroundings after the edit');
 assert(!after.rows.some(r=>r.kind===removed.kind&&r.x===removed.x&&r.y===removed.y));
 assert.deepEqual(reopenedDoc.project.world,view.document.project.world);
 console.log('PASS',name,'independent edit and reopen, stored',rows.length,'of',after.rows.length,'visible free rows');
 // An ordinary automatic prop edit stores the entire free list, including
 // the new independent trees. Verify that this path can also be admitted.
 const all=after.rows.slice(),at=all.findIndex((r,i)=>i>=rows.length&&r.kind!=='oak'&&r.kind!=='spruce');
 assert(at>=0);
 all[at]={...all[at],x:all[at].x+.125};
 const next=reopened.view();
 const fullText=JSON.stringify(api.yardUpdate(next,api.freeYard,all));
 const fullReview=reopened.previewCanvasAppearance({expectedRevision:next.revision,text:fullText});
 reopened.applyMove(fullReview,[]);
 const final=reopened.view().document;
 assert.deepEqual(final.canvas.decorations,all);
 const fullCombined=api.nwValidateCanvas(final.canvas,final.project,undefined,final.palette,final.scatter).summary.combinedRecords;
 assert(fullCombined<=after.capacity);
 console.log('PASS',name,'edit and reopen, all rows combined',fullCombined,'of',after.capacity);
 return {density,counts,treeInstances:0,otherInstances:before.liveInstances,freeRows:before.rows.length,
  combinedBefore:before.combined,combinedAfter:after.combined,fullCombined,capacity:after.capacity,
  savedBytes:saved.length,rowsDigest:sha(JSON.stringify(after.rows))};
}
const standard=exercise('public Wildmere',false);
const dense=exercise('Studio dense Wildmere',true);
writeNew(out,{passed:true,sha256:input.sha256,fixture:fixture.sha256,standard,dense});
