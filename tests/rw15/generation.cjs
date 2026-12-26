// node --expose-internals tests/rw15/generation.cjs HTML REPORT.json
// Exercise the pinned editor's real generators, native admission and editor save path.
'use strict';
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {opened,sha,writeNew}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const ref=require('../../scripts/development/current-preview.cjs').currentPreview().reference;
const [file,out]=process.argv.slice(2);
assert(file&&out&&process.argv.length===4);
const input=opened(file);
assert.equal(input.sha256,ref.sha256);
assert.equal(input.size,ref.bytes);
const fixture=opened(join(__dirname,'../rrs/browser/wildmere.json'));
assert.equal(fixture.sha256,'deeb0598e9a8ac1189415c8cde59348eedf0076f03c11d3323441538e71aa3de');
const {prefix,suffix}=select(input).cuts;
const api=new Function(prefix+`return {
 nwMountainWorld,nwWorldPreset,nwTunedWorld,nwTuningBase,nwCommitForests,
 nwPlantTrees,nwForestTree,decoratedWorld,nwCreateEditorHost,nwScatterPresentation,
 nwDecodeNativeDocument,nwEncodeNativeDocument,nwEvaluateScatter,nwCreateStructureMeter,
 nwWoodSets,yardModel,freeYard,yardUpdate,yardTransaction,nwValidateCanvas,nwWorldCapacity
};`+suffix)();
const decode=bytes=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
const tree=i=>i.appearance?.kind==='builtin'&&['oak','pine'].includes(i.appearance.key);
const shrub=i=>i.appearance?.kind==='builtin'&&i.appearance.key==='shrub';
const vegetation=i=>tree(i)||shrub(i);
const site=i=>i.x+','+i.y;
const kindOf=i=>i.appearance.key==='pine'?'spruce':i.appearance.key;
const woody=r=>['oak','spruce','shrub'].includes(r.kind);
// Position and rotation from the raw wilderness layouts in RW-14. A change
// affecting both generation and conversion must not escape the site check.
function verifyLayout(instances,dense){
 const expected=dense?{
  oak:'a82b509c9544498a73e491b3293bbc3a4b4641665b0484492d8840b915fc09da',
  pine:'d8ac1a43a15f27a7e06e628ce293f342b4ba384e66e8460a8b3b288281d887d8',
  shrub:'cf7146b3f0cfe30e4bcb6954bec03a01949ca336ea6f0b86b45afd916984f3e8'
 }:{
  oak:'1f5d65bfe30f82d6dde33a90e3b1d8ea84e8a4ed9d9ab8f6a265f4836578a85b',
  pine:'f8059c4db9dddbb35882b988dc2a165fdd14ad726dcca22d4012936de7218f2e',
  shrub:'57a9ce5d84cc12284ec708f152ccf3f7a12c9457833b260109e878ec3e5df631'
 };
 for(const [kind,digest] of Object.entries(expected)){
  const points=instances.filter(i=>i.appearance.key===kind).map(i=>[i.x,i.y,i.rotationDegrees]).sort();
  assert.equal(sha(JSON.stringify(points)),digest,kind+' layout changed');
 }
}
function noPlantSources(doc,expected=null){
 // Legacy conversions still remove the original plant variants. New mixed
 // sources retain their weighting, but every eligible plant cell is inert.
 if(expected&&doc.scatter){
  const cells=new Map();
  const {instances}=api.nwEvaluateScatter(doc.scatter,doc.project,api.nwCreateStructureMeter(),doc.palette,cells);
  assert.deepEqual(instances,expected.filter(i=>!vegetation(i)),'original live prop IDs and transforms');
  for(const source of doc.scatter.sources)if(source.variants.some(vegetation)){
   const masked=new Set(source.suppressed),sites=cells.get(source.key);
   assert(source.variants.some(v=>!vegetation(v))&&sites?.size,'unexpected active plant source');
   assert([...sites].every(id=>masked.has(id)),source.key+' can regrow');
  }
 }else for(const source of doc.scatter?.sources??[])assert(!source.variants.some(vegetation),source.key);
 assert.equal(api.nwPlantTrees(doc),doc,'already planted map must be a no-op');
}
function verifyPlanting(bytes,instances,requireCompanions=false,newWorld=false){
 const doc=decode(bytes),plants=instances.filter(vegetation),rows=doc.canvas.decorations;
 noPlantSources(doc,newWorld?instances:null);
 assert(plants.length>1000);
 const bySite=new Map(rows.slice(0,plants.length).map(r=>[site(r),r]));
 assert.equal(bySite.size,plants.length,'missing or duplicate seeded site');
 assert.equal(new Set(rows.map(site)).size,rows.length,'duplicate planting site');
 const counts={oak:0,spruce:0,shrub:0};
 for(const t of plants){
  const r=bySite.get(site(t)),kind=kindOf(t);
  assert.equal(api.nwForestTree(t),tree(t));
  assert.equal(r?.kind,kind,site(t));
  assert.equal(r.turn,t.rotationDegrees);
  assert(r.scale>0&&r.size>0);
  counts[kind]++;
 }
 assert(counts.oak>0&&counts.spruce>0&&counts.shrub>0);
 const companions={oak:0,spruce:0,shrub:0};
 for(const r of rows.slice(plants.length)){
  assert(woody(r)&&r.scale>0&&r.size>0,'invalid companion plant');
  companions[r.kind]++;
 }
 if(requireCompanions)assert(companions.oak>0&&companions.shrub>0,'missing saved companions');
 return {counts,companions};
}
function archive(){
 const old=opened(join(__dirname,'../rrs/fixtures/Wildmere-RDA-20.mappo.json'));
 assert.equal(old.sha256,'e377ad34cb7d20cbdc120578eb78ac3fe626611b171e0802da25ae3fc7d59a11');
 const original=api.nwDecodeNativeDocument(old.bytes).document;
 function evaluate(d){return api.nwEvaluateScatter(d.scatter,d.project,api.nwCreateStructureMeter(),d.palette).instances;}
 const raw=evaluate(original),host=api.nwCreateEditorHost();
 verifyLayout(raw,false);
 host.open(new Uint8Array(old.bytes));
 const {counts,companions}=verifyPlanting(host.save(),raw,true);
 assert.deepEqual(counts,{oak:1450,spruce:781,shrub:652});
 // Reproduce the RW-14 native save format. The saved trees are independent
 // while the reduced variants still evaluate a distinct set of shrub sites.
 const admitted=host.view().document;
 const trees=admitted.canvas.decorations.slice(0,raw.filter(vegetation).length).filter(r=>r.kind!=='shrub');
 const occupied=new Set(trees.map(site));
 const weight=rows=>rows.reduce((n,v)=>n+v.weight,0);
 const sources=original.scatter.sources.flatMap(s=>{
  const variants=s.variants.filter(v=>!tree(v));
  if(!variants.length)return [];
  if(variants.length===s.variants.length)return [s];
  return [{...s,variants,density:s.density*(weight(variants)/weight(s.variants))}];
 });
 const legacy={...admitted,canvas:{...admitted.canvas,decorations:trees},scatter:{...original.scatter,sources}};
 const prior=evaluate(legacy).filter(shrub);
 const distinct=prior.filter(i=>!occupied.has(site(i)));
 assert.equal(prior.length,658);
 assert.equal(distinct.length,303);
 const migrated=api.nwCreateEditorHost();
 migrated.open(api.nwEncodeNativeDocument(legacy));
 const saved=migrated.save();
 const {counts:retained,companions:legacyCompanions}=verifyPlanting(saved,[...raw.filter(tree),...distinct]);
 assert.deepEqual(retained,{oak:1450,spruce:781,shrub:303});
 const rows=migrated.view().document.canvas.decorations;
 assert.deepEqual(rows.slice(0,trees.length),trees,'existing trees changed');
 const again=api.nwCreateEditorHost();again.open(saved);
 assert.deepEqual(again.view().document.canvas.decorations,rows);
 noPlantSources(again.view().document);
 console.log('PASS archived Wildmere, raw',counts,'RW-14',retained,'overlap',prior.length-distinct.length);
 // Delete a tree at a former overlap, a seeded shrub and companions.
 // The first added shrub comes from the highlands pass, the last from
 // undergrowth. Neither pass may refill the cleared sites.
 const savedRows=admitted.canvas.decorations;
 const extras=savedRows.slice(raw.filter(vegetation).length);
 const overlap=prior.find(i=>occupied.has(site(i)));
 // Check nearby growth too. Replacements can land centimetres away.
 const removed=[savedRows.find(r=>site(r)===site(overlap)),savedRows.find(r=>r.kind==='shrub'),
  extras.find(r=>r.kind==='oak'),extras.find(r=>r.kind==='shrub'),extras.findLast(r=>r.kind==='shrub')];
 assert.equal(removed[1]?.kind,'shrub');
 assert.equal(new Set(removed.map(site)).size,removed.length);
 const keep=savedRows.filter(r=>!removed.includes(r));
 const view=host.view(),text=JSON.stringify(api.yardUpdate(view,api.freeYard,keep,true));
 const edit=host.previewCanvasAppearance({expectedRevision:view.revision,text});
 host.applyMove(edit,[]);
 const edited=api.nwCreateEditorHost();edited.open(host.save());
 for(const h of [host,edited]){
  const visible=inspect(h).rows.filter(woody);
  assert.deepEqual(visible,keep,'deleting a plant regenerated woodland');
  for(const gone of removed)assert(!visible.some(r=>Math.hypot(r.x-gone.x,r.y-gone.y)<.1));
 }
 return {fixture:old.sha256,counts,companions,retained,legacyCompanions,overlap:prior.length-distinct.length,
  prior:prior.length,removedWithoutRegrowth:removed.length};
}
function inspect(host,live){
 const view=host.view(),{project,scatter,palette,canvas}=view.document;
 noPlantSources(view.document,live);
 const {instances}=api.nwScatterPresentation(scatter,project,palette,canvas.decorations);
 assert(!instances.some(vegetation),'vegetation still drawn through scatter');
 assert(instances.some(i=>i.appearance.key==='rock'));
 const woods=api.nwWoodSets.get(instances);
 assert(woods&&[...woods.plots.values()].some(p=>p.trees.some(tree)),'lost woodland floor');
 const model=api.yardModel(view.plan,project,scatter,instances,canvas);
 const rows=model.lots.get(api.freeYard).rows;
 assert(!rows.slice(canvas.decorations.length).some(woody),'live companion growth after acceptance');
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
 return {rows,lot:model.lots.get(api.freeYard),combined:summary.combinedRecords,capacity,liveInstances:instances.length};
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
 verifyLayout(live,dense);
 if(dense)assert(decode(world.bytes).scatter.sources.some(s=>s.variants.some(tree)));
 else verifyPlanting(world.bytes,live,false,true);
 const bytes=api.decoratedWorld(world.bytes,density);
 const {counts,companions}=verifyPlanting(bytes,live,true,true);
 assert.deepEqual(counts,dense?{oak:1537,spruce:633,shrub:639}:{oak:1450,spruce:781,shrub:652},
  'forest placement changed relative to RW-14');
 const host=api.nwCreateEditorHost();
 host.open(bytes);
 const view=host.view(),before=inspect(host,live);
 const planted=view.document.canvas.decorations,rows=planted.slice();
 assert.deepEqual(before.rows.slice(0,planted.length),planted);
 assert(before.rows.length>planted.length,'missing automatic surroundings');
 assert.equal(view.document.canvas.decorationDensity,density);
 const oak=planted.findIndex(r=>r.kind==='oak'),spruce=planted.findIndex(r=>r.kind==='spruce');
 const shrubs=planted.flatMap((r,i)=>r.kind==='shrub'?[i]:[]);
 assert(shrubs.length>1);
 const seeded=live.filter(vegetation).length;
 const companionOak=rows.findIndex((r,i)=>i>=seeded&&r.kind==='oak');
 const companionShrub=rows.findLastIndex((r,i)=>i>=seeded&&r.kind==='shrub');
 assert(companionOak>=seeded&&companionShrub>=seeded&&shrubs[1]<seeded);
 const indices=[spruce,shrubs[1],companionOak,companionShrub];
 const removed=indices.map(i=>rows[i]);
 rows[shrubs[0]]={...rows[shrubs[0]],y:rows[shrubs[0]].y+.125};
 rows[oak]={...rows[oak],x:rows[oak].x+.125};
 for(const i of indices.sort((a,b)=>b-a))rows.splice(i,1);
 const text=JSON.stringify(api.yardUpdate(view,api.freeYard,rows,true));
 console.log(name,counts,'free rows',before.rows.length,'combined before',before.combined,'capacity',before.capacity);
 const review=host.previewCanvasAppearance({expectedRevision:view.revision,text});
 assert(host.isReviewCurrent(review));
 host.applyMove(review,[]);
 const saved=host.save(),reopened=api.nwCreateEditorHost();
 reopened.open(saved);
 const after=inspect(reopened,live);
 const reopenedDoc=reopened.view().document;
 assert.deepEqual(reopenedDoc.canvas.decorations,rows,'moved or removed tree changed on reopen');
 assert(!reopenedDoc.canvas.landscapeEdited,'independent tree edit froze the automatic landscape');
 assert.deepEqual(after.rows.slice(0,rows.length),rows);
 assert(after.rows.length>rows.length,'missing automatic surroundings after the edit');
 for(const gone of removed)assert(!after.rows.some(r=>woody(r)&&site(r)===site(gone)));
 assert.deepEqual(reopenedDoc.project.world,view.document.project.world);
 console.log('PASS',name,'independent edit and reopen, stored',rows.length,'of',after.rows.length,'visible free rows');
 // Compare the same move in the live editor and in a legacy full-list
 // snapshot. Only the latter should convert all scenery to stored rows.
 const all=after.rows.slice(),at=all.findIndex((r,i)=>i>=rows.length&&r.kind!=='oak'&&r.kind!=='spruce'&&r.kind!=='shrub');
 assert(at>=0);
 all[at]={...all[at],x:all[at].x+.125};
 const next=reopened.view();
 const keys=after.lot.origins.slice(rows.length);
 assert(keys.every(key=>key&&key.source&&/^[a-f0-9]{32}$/.test(key.origin)));
 assert.equal(new Set(keys.map(k=>k.source)).size,keys.length);
 const transaction=api.yardTransaction(next,api.freeYard,after.lot,all,'edit',at);
 assert(!transaction.error,transaction.error);
 const sparseReview=reopened.previewCanvasAppearance({expectedRevision:next.revision,text:JSON.stringify(transaction.state)});
 reopened.applyMove(sparseReview,[]);
 const sparseBytes=reopened.save(),active=api.nwCreateEditorHost();
 active.open(sparseBytes);
 const sparse=inspect(active,live),canvas=active.view().document.canvas;
 assert.equal(sparse.combined,after.combined+1);
 assert.deepEqual(sparse.rows,all,'moving one item displaced its neighbors');
 assert.deepEqual(canvas.decorations,rows);
 assert(!canvas.landscapeEdited);
 assert.deepEqual(canvas.decorationEdits,[{...after.lot.origins[at],replacement:all[at]}]);
 const sparseHistory=reopened.history().bytes;
 reopened.undo();
 assert.deepEqual(reopened.view().document.canvas,next.document.canvas);
 reopened.redo();
 assert.deepEqual(reopened.view().document.canvas,canvas);
 reopened.open(saved);
 const fullText=JSON.stringify(api.yardUpdate(next,api.freeYard,all));
 const fullReview=reopened.previewCanvasAppearance({expectedRevision:reopened.view().revision,text:fullText});
 reopened.applyMove(fullReview,[]);
 const final=reopened.view().document;
 assert.deepEqual(final.canvas.decorations,all);
 const fullCombined=api.nwValidateCanvas(final.canvas,final.project,undefined,final.palette,final.scatter).summary.combinedRecords;
 assert(fullCombined<=after.capacity);
 assert.equal(fullCombined-after.combined,keys.length);
 const comparison={kind:all[at].kind,automatic:keys.length,records:sparse.combined,
  growth:sparseBytes.length-saved.length,legacyGrowth:reopened.save().length-saved.length,
  history:sparseHistory,legacyHistory:reopened.history().bytes};
 assert(comparison.growth<comparison.legacyGrowth&&comparison.history<comparison.legacyHistory);
 console.log('PASS',name,'same prop, one saved edit vs legacy snapshot',comparison);
 return {density,counts,companions,removedWithoutRegrowth:removed.length,treeInstances:0,shrubInstances:0,
  otherInstances:before.liveInstances,freeRows:before.rows.length,
  combinedBefore:before.combined,combinedAfter:after.combined,comparison,fullCombined,capacity:after.capacity,
  savedBytes:saved.length,rowsDigest:sha(JSON.stringify(after.rows))};
}
const archived=archive();
const standard=exercise('public Wildmere',false);
const dense=exercise('Studio dense Wildmere',true);
writeNew(out,{passed:true,sha256:input.sha256,fixture:fixture.sha256,archived,standard,dense});
