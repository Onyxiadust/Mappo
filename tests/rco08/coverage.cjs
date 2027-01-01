// Compare the entire final program at declaration boundaries independently
// of the product linker. Track duplicates by occurrence, never just by name.
const assert=require('node:assert/strict');
const path=require('node:path');
const {script,parseJS,opened,sha,writeNew,base,reference,history}=require('../rco01/common.cjs');
const [ref,preview,folder,out]=process.argv.slice(2);
const checkpoint=require('../../docs/development/checkpoints/royal-consolidation-08-v1.json');
const current=require('../../scripts/development/current-preview.cjs').currentPreview().reference;
const forest=require('../rdg06b/reference.json');
assert.equal(sha(opened(path.join(base,'tests/rdg06b/reference.json')).bytes),
 'bbe8481345e1e48a98c65b095d0478ef2d4dfda3c30708a1182a1543f67dc523');
const changed=forest.changed.slice(),extraNames=forest.added.slice();
changed.splice(1,0,'@NW_CANVAS_SCHEMA.properties.decorations','nwCanvasEmpty','nwValidateCanvas','nwCanvasChanges');
changed.splice(changed.indexOf('yardModel'),0,'yardSurveyKey');
extraNames.splice(extraNames.indexOf('nwPlantTrees')+1,0,'@NW_CANVAS_SCHEMA.properties.decorationEdits');
extraNames.splice(extraNames.indexOf('nwForestInputs'),0,'autoDecorationSources','markAutoDecoration','projectDecorationEdits');
extraNames.splice(extraNames.indexOf('nwForestInputs')+1,0,'yardTransaction');
changed.splice(changed.indexOf('decorTabs'),0,'nwPlacementReason');
changed.splice(changed.indexOf('nwMountainWorld'),0,'nwStudioDialog');
changed.splice(changed.indexOf('decoratedWorld'),0,'nwStudioRoadSteps');
changed.splice(1,0,'nwKeepSettlementHomes');
changed.splice(changed.indexOf('nwMountainWorld'),0,'nwWildCountry');
changed.splice(changed.indexOf('layout10d'),0,'nwCanvasAfterPhysical');
changed.splice(changed.indexOf('nwCreateMapFrames'),0,'nwCreateWorkbench');
changed.splice(changed.indexOf('nwWoodland'),0,'nwOccupiedDraft','nwRegenerateSettlementSteps');
changed.splice(changed.indexOf('nwMountainWorld'),0,'nwRegionalSteps');
changed.splice(1,0,'nwForgePlan','nwCrossroadsDelta','nwBuildRoadEdit','nwRiverRefit','nwCompleteAutomaticBridges');
extraNames.splice(extraNames.indexOf('nwPlantTrees')+1,0,'roadSplitSources','nwCheckJunctionSites');
changed.unshift('nwTerrainModel');
changed.splice(changed.indexOf('nwKeepSettlementHomes'),0,'crossingLevels','terraceRule');
extraNames.splice(extraNames.indexOf('nwCheckJunctionSites')+1,0,'crossingGroundMm');
changed.splice(changed.indexOf('nwForgePlan'),0,'nwBuildTranslation');
changed.splice(changed.indexOf('nwMountDisplay'),0,'nwCompactSelection','nwEditorCard');
changed.splice(changed.indexOf('nwCreateScatterDraft'),0,'nwMountNavigator');
// RVIV promoted PNG export to the landscape profile and added a shared grove survey.
extraNames.unshift('nwGroveSurvey');
changed.splice(changed.indexOf('terraceRule'),0,'nwTerrainSupports');
changed.splice(changed.indexOf('@NW_CANVAS_SCHEMA.properties.decorations'),0,'fitLife');
changed.splice(changed.indexOf('nwCreatePreviewHost'),0,'countryPaint');
changed.splice(changed.indexOf('nwOccupiedDraft'),0,'nwStreetLots');
changed.splice(changed.indexOf('nwWoodland'),0,'r17Survey');
changed.splice(changed.indexOf('r20Paint'),0,'r20Stain');
changed.splice(changed.indexOf('r20Field'),0,'nwStillBase');
changed.splice(changed.indexOf('nwStudioDialog'),0,'nwMountPngExport');
changed.splice(changed.indexOf('nwStudioRoadSteps'),0,'nwTerrainSteps');
changed.splice(changed.indexOf('nwPlacementReason'),0,'nwLocalStudioSteps');
changed.splice(changed.indexOf('decorCategoryLabels'),0,'decorPurpose');
changed.splice(changed.indexOf('r17Survey')+1,0,'r17Carrier');
extraNames.splice(extraNames.indexOf('autoDecorationSources'),0,'r17Banks');
changed.splice(1,0,"nwLedgerMeasure");
changed.splice(changed.indexOf('r20Field'),0,'r19Soil');
changed.splice(changed.indexOf('fit')+1,0,'absolute');
changed.splice(changed.indexOf('baseSurface'),0,'rel10dSurface');
changed.splice(changed.indexOf('nwCompactSelection'),0,'nwArrangeEditor');
changed.splice(changed.indexOf('decorTabs'),0,'NW_ADD_GROUPS');
changed.splice(changed.indexOf('r17Survey'),0,'nwOptionMeaning','nwStudioHints','nwStudioHelp','nwStudioShell');
changed.splice(changed.indexOf('nwStudioHelp'),0,'nwStudioHint');
changed.splice(changed.indexOf('layout10d'),0,'nwStudioRunner','nwServeStudio');
changed.splice(changed.indexOf('nwOptionMeaning'),0,'nwStudioCamera');
changed.splice(changed.indexOf('nwPlacementReason'),0,'nwStudioOverview');
changed.splice(changed.indexOf('yardUpdate'),0,'drawParcelYards');
changed.splice(changed.indexOf('nwWildCountry'),0,'nwWildColors','nwWildFields','nwWildLandscape');
changed.splice(changed.indexOf('nwStreetLots'),0,'nwLocalStreets','nwStreetDraft');
changed.splice(changed.indexOf('nwRegenerateSettlementSteps'),0,'trim');
changed.splice(changed.indexOf('nwKeepSettlementHomes'),0,'terraceFit');
changed.splice(changed.indexOf('nwMountainWorld'),0,'fitStreetPlacements');
changed.splice(changed.indexOf('nwTerrainSupports')+1,0,'terraceGuard');
changed.splice(changed.indexOf('nwStreetDraft')+1,0,'nwWorldBuildings');
changed.splice(changed.indexOf('nwWildCountry')+1,0,'nwRegionalHighways');
changed.splice(changed.indexOf('fitStreetPlacements')+1,0,'nwCompleteRegion');
changed.splice(changed.indexOf('decorPurpose')+1,0,'householdRank');
extraNames.splice(extraNames.indexOf('r17Banks'),0,'nwStreetTerrain');
changed.splice(changed.indexOf('nwLocalStreets'),0,'terraceStreets');
changed.splice(changed.indexOf('nwRegionalHighways'),0,'highwayGraph');
changed.splice(changed.indexOf('nwCreatePreviewHost')+1,0,'nwPlanShelves');
changed.unshift('nwOwnedOriginalPayload');
changed.splice(changed.indexOf('decorTabs')+1,0,'decorProfiles');
changed.splice(changed.indexOf('decorPurpose')+1,0,'decorationContext');
assert.deepEqual(current.changed,changed);
extraNames.splice(extraNames.indexOf('@nwMountPreview.mapWorker'),0,'nwSampleWorlds','nwSampleGallery');
assert.deepEqual(current.added,extraNames);
const shrubs=require('../rw15/reference.json');
assert.equal(sha(opened(path.join(base,'tests/rw15/reference.json')).bytes),
 '0ce40c4ed9c8b846614b5a7b8b0f7e9096b26cd6a9e5f736f85139276c9d8cae');
assert.deepEqual(forest.changed,['nwEvaluateScatter',...shrubs.changed]);
assert.deepEqual(forest.added,shrubs.added);
const trees=require('../rw14/reference.json');
assert.equal(sha(opened(path.join(base,'tests/rw14/reference.json')).bytes),
 'fcd1cee242016e681aa713dcf9c49f78f16edbb7b8d62c3d6077a9c3dcba451a');
assert.deepEqual(forest.changed,['nwEvaluateScatter',...trees.changed]);
assert.deepEqual(forest.added,trees.added);
assert.equal(forest.landscapeProfile,trees.landscapeProfile);
assert.equal(forest.landscapeBindings,trees.landscapeBindings);
const previous=require('../rw13/reference.json');
assert.equal(sha(opened(path.join(base,'tests/rw13/reference.json')).bytes),
 '03eb605e49c877aadbe2c9c2c6a429c511450d4a4c403baf4b3541d0011794bf');
const reviewed=['nwEvaluateScatter','nwCreatePreviewHost','nwWoodland','nwScatterPresentation','yardUpdate',
 'nwPngBounds','nwMountainWorld','decoratedWorld','nwDrawStudioScene','nwCreateScatterDraft','nwMountScatterEditor'];
assert.deepEqual(forest.changed.filter(k=>!reviewed.includes(k)),previous.changed);
assert.deepEqual(forest.changed.filter(k=>reviewed.includes(k)),reviewed);
const additions=['nwForestTree','nwPlantTrees',...previous.added];
additions.splice(additions.indexOf('nwTravelRaster'),0,'nwForestInputs');
assert.deepEqual(forest.added,additions);
const verifyShell=require('../rw04/shell.cjs');
const expected=current.sha256;
const snapshot=opened(path.join(folder,'inventory.json'));
assert.equal(snapshot.sha256,'0930b03ea030680cecea81bb1fb4e1f597f060accdb6fad14a29f46b50c8f33f');
const inventory=JSON.parse(snapshot.bytes);
const receipt=JSON.parse(opened(path.join(folder,'A/receipt.json')).bytes);
assert.equal(receipt.sha256,expected);
assert.equal(receipt.milestone,current.milestone);
assert.equal(receipt.bytes,current.bytes);
const landscape=receipt.native.landscape;
const profileName='src/consolidation/landscape/profile.json';
assert.equal(sha(opened(path.join(base,profileName)).bytes),current.landscapeProfile);
assert.equal(receipt.inputs[profileName],current.landscapeProfile);
assert.deepEqual([landscape.owners,landscape.providers,Object.keys(landscape.modules).length],[17,191,98]);
const decor=receipt.native.decorations;
assert.deepEqual([decor.owners,decor.providers,Object.keys(decor.modules).length],[10,207,88]);
assert.equal(sha(JSON.stringify(decor)),current.decorationBindings);
assert.equal(receipt.inputs['src/consolidation/decorations/profile.json'],current.decorationProfile);
for(const [file,digest] of Object.entries(current.sceneryOwners)){
 assert.equal(sha(opened(path.join(base,file)).bytes),digest,file);
 assert.equal(receipt.inputs[file],digest,file);
}
assert.equal(current.sceneryOwners['src/consolidation/landscape/placement/overrides.js'],
 receipt.inputs['src/consolidation/landscape/placement/overrides.js']);
assert.equal(sha(JSON.stringify(landscape)),current.landscapeBindings,'complete landscape provider list');
assert.equal(inventory.reference,reference);
assert.deepEqual(inventory.stages.slice(25,-1).map(x=>x.id),history().map(x=>x.stage));
const ast=n=>sha(JSON.stringify(n,(k,v)=>['start','end','raw'].includes(k)?undefined:typeof v==='bigint'?v.toString()+'n':v));
function key(n){
 const e=n.expression;
 if(n.id?.name)return n.id.name;
 if(n.declarations)return n.declarations[0].id.name;
 if(e?.callee?.name)return '@'+e.callee.name;
 if(e?.left){
  const names=[];
  for(let a=e.left;a;a=a.object)names.unshift(a.name??a.property?.name);
  return '@'+names.join('.');
 }
 return '@'+n.type;
}
function inspect(file,original){
 const data=opened(file);
 assert.equal(data.sha256,original?reference:expected);
 const {source,shell}=script(data.bytes.toString());
 const root=parseJS(source).body[0].expression.callee.body.body;
 const list=original?root.slice(1,-1):root[1].declarations[0].init.callee.body.body.slice(0,-1);
 const index=new Map();
 for(const n of list){
  let label=key(n);
  for(let i=2;index.has(label);i++)label=key(n)+'#'+i;
  index.set(label,{hash:ast(n),at:n.start,end:n.end});
 }
 return {shell,index,source};
}
const before=inspect(ref,true),after=inspect(preview,false);
const shell=verifyShell(before.shell,after.shell);
const added=[...after.index.keys()].filter(k=>!before.index.has(k));
const removed=[...before.index.keys()].filter(k=>!after.index.has(k));
assert.deepEqual(current.removed,['nwWheelCadence']);
assert.deepEqual(removed,current.removed);
assert.equal(after.index.size,before.index.size+added.length-removed.length);
const different=[];
for(const [k,row] of before.index){
 if(removed.includes(k))continue;
 if(after.index.get(k).hash!==row.hash)different.push(k);
}
// Preserve the original ordered inventory. Require an independently reviewed
// name for every additional changed or newly introduced top-level declaration.
assert.equal(before.index.size,checkpoint.declarations.original);
// Native ownership remains separate from the historical consolidation
// providers. Verify each changed declaration and bind the exact inputs.
for(const [file,pin] of Object.entries(current.nativeOwners)){
 assert.equal(sha(opened(path.join(base,file)).bytes),pin,file);
 assert.equal(receipt.inputs[file],pin,file);
}
const native=new Map();
for(const [file,edits] of Object.entries(current.nativeEdits)){
 assert(current.nativeOwners[file]);
 const owner=opened(path.join(base,file)).bytes.toString();
 for(const name of [...edits.changed,...edits.added]){
  assert(!native.has(name),name);
  native.set(name,file);
  const {at,end}=after.index.get(name);
  const emitted=after.source.slice(at,end);
  if(name==='nwCreatePreviewHost'){
   // The host includes scoped providers from the consolidation profiles.
   const provider='src/consolidation/elevation/transactions/validate-review.js';
   assert(current.nativeOwners[provider]);
   const module=opened(path.join(base,provider)).bytes.toString();
   const definition=module.slice(module.indexOf('export const completeReview=')+7).trim();
   assert(definition.startsWith('const completeReview=')&&emitted.includes(definition),provider);
  }else assert(owner.includes(emitted),name+' emitted native source');
 }
}
for(const [actual,old,extra,field] of [
 [different,checkpoint.declarations.different,current.changed,'changed'],
 [added,checkpoint.declarations.added,current.added,'added']
]){
 const edits=Object.values(current.nativeEdits).flatMap(row=>row[field]);
 assert.deepEqual(actual.filter(name=>old.includes(name)),old);
 assert.deepEqual(actual.filter(name=>!old.includes(name)&&!edits.includes(name)),extra.filter(name=>!edits.includes(name)));
 assert.deepEqual(actual.filter(name=>edits.includes(name)).sort(),edits.slice().sort());
 assert.deepEqual(actual.filter(name=>extra.includes(name)),extra);
}
const domains={profile:'elevation',decorations:'decorations',landscape:'landscape',camera:'camera',editor:'editor'};
const bindings=new Map();
for(const [k,domain] of Object.entries(domains)){
 const profile=receipt.native[k];
 for(const [module,keys] of Object.entries(profile.modules)){
  const file='src/consolidation/'+domain+'/'+module;
  assert.equal(sha(opened(path.join(base,file)).bytes),receipt.inputs[file]);
  for(const key of keys)bindings.set(key,file);
 }
}
for(const [name,file] of native){
 assert(!bindings.has(name),name+' already supplied by consolidation');
 bindings.set(name,file);
}
for(const slot of ['decorations','decorationEdits']){
 assert.equal(bindings.get('@'+slot),'src/consolidation/decorations/persistence/yard-schema.js');
 bindings.set('@NW_CANVAS_SCHEMA.properties.'+slot,bindings.get('@'+slot));
}
for(const name of added)assert(bindings.has(name),'Unmapped addition '+name);
// Verify the live owners outside the editor profile. The landscape menu
// supplies the complete catalog, including the later roadside additions.
for(const [name,module,pin] of [
 ...[
  ['nwGroveSurvey','landscape/forest/scatter.js'],
  ['nwTerrainSupports','elevation/validation/terrain-occupancy.js'],
  ['fitLife','decorations/placement/legacy-detail.js'],
  ['countryPaint','camera/ground/sampler.js'],
  ['nwLocalStreets','elevation/generation/local-streets.js'],
  ['nwStreetDraft','elevation/generation/local-streets.js'],
  ['terraceStreets','elevation/generation/local-streets.js'],
  ['nwStreetTerrain','elevation/generation/regenerate.js'],
  ['nwStreetLots','elevation/generation/street-parcels.js'],
  ['terraceGuard','elevation/validation/terrace-homes.js'],
  ['nwWorldBuildings','decorations/generation/building-labels.js'],
  ['placeYards','decorations/placement/parcels.js'],
  ['nwPlanShelves','elevation/generation/shelves.js'],
  ['nwOwnedOriginalPayload','elevation/persistence/record-fields.js'],
  ['decorProfiles','decorations/placement/context.js'],
  ['decorationContext','decorations/placement/context.js'],
  ['highwayGraph','elevation/generation/highways.js'],
  ['nwRegionalHighways','elevation/generation/highways.js'],
  ['nwCompleteRegion','elevation/generation/mountains.js'],
  ['householdRank','decorations/placement/preferences.js'],
  ['terraceFit','elevation/validation/terrace-homes.js'],
  ['fitStreetPlacements','elevation/generation/mountains.js'],
  ['r17Survey','landscape/roads/survey.js'],
  ['r17Banks','landscape/roads/banks.js'],
  ['r17Carrier','landscape/roads/carrier.js'],
  ['r20Stain','landscape/habitat/marks.js'],
  ['nwStillBase','camera/terrain/base.js'],
  ['nwMountPngExport','landscape/render/export.js'],
  ['nwTerrainSteps','elevation/generation/mountains.js'],
  ['nwLocalStudioSteps','landscape/studio/local.js'],
  ['decorPurpose','decorations/placement/context.js'],
 ].map(([name,file])=>[name,file,current.nativeOwners['src/consolidation/'+file]]),
 ...[
  ['nwBuildTranslation','editing/translation.js'],
  ['nwTerrainModel','terrain/preparation.js'],['terraceRule','validation/terrace-homes.js'],
  ['crossingGroundMm','validation/terrain-occupancy.js'],['crossingLevels','validation/terrain-occupancy.js'],
  ['nwCheckJunctionSites','validation/junction-sites.js'],['roadSplitSources','roads/split-merge.js'],
  ['nwCrossroadsDelta','roads/split-merge.js'],['nwForgePlan','roads/crossroads.js'],
  ['nwBuildRoadEdit','roads/reconstruction.js'],['nwRiverRefit','bridges/refit.js'],['nwCompleteAutomaticBridges','bridges/refit.js'],
 ].map(([name,file])=>[name,'elevation/'+file,current.nativeOwners['src/consolidation/elevation/'+file]]),
 ['nwCanvasAfterPhysical','elevation/persistence/mountain-style.js',current.parcelAppearance],
 ['nwCreateWorkbench','editor/controls/workbench.js',current.parcelReview],
 ['nwArrangeEditor','elevation/editor/layout.js',current.editorLayout],
 ['NW_ADD_GROUPS','elevation/editor/add-menu.js',current.addGroups],
 ...['fit','absolute'].map(name=>[name,'elevation/render/road-surface.js',current.surveyGrid]),
 ...['rel10dSurface','baseSurface'].map(name=>[name,'elevation/render/shoulders.js',current.surveySurface]),
 ['terraceTile','elevation/render/terrace-style.js',current.terraceStyle],
 ['rel10dLabels','camera/labels/contours.js',current.terrainLabels],
 ['rel10dDraw','camera/labels/contours.js',current.terrainLabels],
 ['nwCameraPresentation','camera/camera/atlas.js',current.cameraAtlas],
 ['nwDrawCameraFrame','camera/camera/frames.js',current.cameraFrames],
 ['nwPanArtwork','camera/camera/pan.js',current.panArtwork],
 ['nwTravelLand','camera/travel/overview.js',current.travelOverview],
 ['nwTravelMotion','camera/travel/motion.js',current.travelMotion],
 ['nwTravelPresentation','camera/travel/presentation.js',current.travelPresentation],
 ['nwTravelRestore','camera/travel/restore.js',current.travelRestore],
 ['nwTravelRaster','camera/travel/raster.js',current.travelRaster],
 ['@nwMountPreview.mapWorker','camera/travel/worker.js',current.travelWorker],
 ['nwTravelPyramid','camera/travel/pyramid.js',current.travelPyramid],
 ['nwCreateMapFrames','camera/navigation/scheduler.js',current.cameraScheduler],
 ['nwCliffStamp','camera/terrain/cliff-stamps.js',current.cliffStamps],
 ['nwDrawWaterScene','camera/terrain/water.js',current.waterRenderer],
 ['r19Soil','landscape/settlement/soil.js',current.lotSoil],
 ['r20Field','landscape/habitat/field.js',current.habitatField],
 ['r20Paint','landscape/habitat/paint.js',current.habitatPaint],
 ['nwEvaluateScatter','landscape/forest/scatter.js',current.scatterDistribution],
 ['nwForestTree','landscape/forest/trees.js',current.forestTrees],
 ['nwPlantTrees','landscape/forest/trees.js',current.forestTrees],
 ['nwWoodland','landscape/forest/stands.js',current.forestStands],
 ['placeHighlands','landscape/placement/highlands.js',current.highlands],
 ['placeUndergrowth','landscape/placement/undergrowth.js',current.undergrowth],
 ['nwForestInputs','landscape/forest/picking.js',current.forestPicking],
 ['nwScatterPresentation','landscape/forest/picking.js',current.forestPicking],
 ['yardModel','landscape/placement/survey-cache.js',current.surveyCache],
 ['yardTransaction','decorations/editing/commit.js',current.yardCommit],
 ...[['markAutoDecoration','identity'],['projectDecorationEdits','overrides']].map(([fn,unit])=>{
  const file='landscape/placement/'+unit+'.js';
  return [fn,file,current.sceneryOwners['src/consolidation/'+file]];
 }),
 ['nwMountNavigator','camera/editor/navigator.js',current.nativeOwners['src/consolidation/camera/editor/navigator.js']],
 ['nwPngBounds','landscape/render/export.js',current.pngBounds],
 ['nwWildLandscape','landscape/studio/wilderness.js',current.nativeOwners['src/consolidation/landscape/studio/wilderness.js']],
 ['drawParcelYards','camera/yards/paint.js',current.studioYards],
 ['nwStudioOverview','landscape/studio/preview.js',current.studioOverview],
 ['placePublicAreas','landscape/placement/public-areas.js',current.nativeOwners['src/consolidation/landscape/placement/public-areas.js']],
 ['placeFreeDecorations','landscape/placement/public-space.js',current.nativeOwners['src/consolidation/landscape/placement/public-space.js']],
 ['createPlacementSpace','decorations/placement/space.js',current.studioSpace],
 ['nwStudioHints','decorations/studio/help.js',current.studioHints],
 ['nwStudioDialog','landscape/studio/dialog.js',current.nativeOwners['src/consolidation/landscape/studio/dialog.js']],
 ...[['nwRegenerateSettlementSteps','elevation/generation/regenerate.js'],
     ['nwRegionalSteps','elevation/generation/mountains.js'],
     ['trim','decorations/generation/regeneration.js'],
     ['nwOccupiedDraft','decorations/generation/regeneration.js']].map(([name,module])=>
       [name,module,current.nativeOwners['src/consolidation/'+module]]),
 ['nwMountainWorld','landscape/studio/world.js',current.studioWorld],
 ['decoratedWorld','landscape/studio/world.js',current.studioWorld],
 ['yardUpdate','decorations/editing/commit.js',current.yardCommit],
 ['nwMountScatterEditor','landscape/editor/scatter.js',current.scatterEditor],
 ['decorTabs','landscape/catalog/menu.js',current.decorMenu],
 ['decorCategoryLabels','decorations/catalog/choices.js',current.decorChoices],
 ['decorCategoryHelp','decorations/catalog/choices.js',current.decorChoices],
 ['previousGardenTabs','decorations/catalog/choices.js',current.decorChoices],
 ['decorBook','decorations/catalog/choices.js',current.decorChoices],
 ['nwMountAddMenu','decorations/editor/library.js',current.decorLibrary]
]){
 const file='src/consolidation/'+module;
 assert.equal(bindings.get(name),file,name+' module');
 const owner=opened(path.join(base,file));
 assert.equal(owner.sha256,pin,name+' source');
 const {at,end}=after.index.get(name);
 const emitted=after.source.slice(at,end);
 const prefix=name==='@nwMountPreview.mapWorker'?'':'export ';
 assert(owner.bytes.toString().includes(prefix+emitted),name+' emitted source');
}
const assigned={
 'elevation':['structure','maps-extra','interaction','rv4'],
 'decorations':['maps','habitat','capacity','browser'],
 'landscape':['habitat','browser','picking'],
 'camera':['rv4','zoom-key','browser','redraw'],
 'editor':['picking','interaction','redraw','structure']
};
const stages=inventory.stages.map((r,i)=>{
 const domains=i===0?['elevation']:i<=33||r.id==='RV4-02'?['decorations']:
   r.id.startsWith('RV4-')?['camera']:r.id.startsWith('RV5-')?['editor']:['landscape'];
 const files=new Set();
 for(const entry of r.changes){
  const [root,sub]=entry.key.split('/');
  const file=bindings.get(root+'/'+sub)??bindings.get(root);
  if(file)files.add(file);
 }
 const tests=[...new Set(domains.flatMap(k=>assigned[k]))];
 assert(r.changes.length&&tests.length);
 return {stage:r.id,domains,tests,owner:r.owner,changes:r.changes.length,bindings:[...files].sort()};
});
assert.equal(stages.length,78);
assert.equal(stages.reduce((total,row)=>total+row.changes,0),2142);
assert.equal(inventory.summary.unclassifiedChanges,0);
writeNew(out,{passed:true,reference,candidate:expected,shell,original:before.index.size,direct:after.index.size,
 identical:before.index.size-different.length-removed.length,different,added,removed,stages,bindings:Object.fromEntries(bindings),
 inventory:inventory.summary});
console.log('PASS',before.index.size,'original statements,',different.length,'reviewed edits,',added.length,'additions, removed',removed);
