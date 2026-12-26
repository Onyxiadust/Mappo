// node --expose-internals tests/batch13/world.cjs HTML SHA256
'use strict';
const assert=require('node:assert/strict');
const {opened}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const [file,pin]=process.argv.slice(2),input=opened(file);
assert.equal(input.sha256,pin);
const {prefix,suffix}=select(input).cuts;
const names='nwCreateEditorHost,nwThemeRows,nwThemeDefaultSelection,nwPlanTheme,nwThemeUpdateRows,nwThemeUpdateDefaultSelection,nwPlanThemeUpdate,nwPaletteInstall,nwPaletteLibraryRecipes,nwPlanArtworkUpdate,nwStageArtworkUpdate,nwMatchingImpact,nwCreateStructureMeter';
const e=new Function(prefix+'return {'+names+'};'+suffix)();
const examples=require('../../src/native/preview-gallery-examples.js').NW_GALLERY_EXAMPLES;
const h=e.nwCreateEditorHost(),doc=h.generate({name:'Styles',preset:'small',seed:42}).document;
const theme=examples['theme-1'],pack=theme.materials.libraries[0].pack;
const themeUpdate=structuredClone(examples['updates-1']);
themeUpdate.materials=structuredClone(theme.materials.libraries);
themeUpdate.artwork=themeUpdate.appearance=null;
const incoming=themeUpdate.materials[0].pack;
incoming.revision=2;incoming.recipes[0].material.color='#ff0000ff';
const snapshot=d=>e.nwPlanTheme(d,theme,e.nwThemeDefaultSelection(e.nwThemeRows(theme,d))).candidate;
const tracked={...doc,palette:e.nwPaletteInstall(null,[pack],['local'],doc.project)};
const eligible=d=>e.nwThemeUpdateRows(d,themeUpdate).materials[0].targets.map(r=>r.libraryKey);
assert.deepEqual(eligible(snapshot(doc)),[]);
assert.deepEqual(eligible(snapshot(tracked)),['local']);
const request=(d,decision,bundle=themeUpdate,key='local')=>{
 const selection=e.nwThemeUpdateDefaultSelection(bundle);
 selection.materials[0]={...selection.materials[0],mode:'update',libraryKey:key,
  choices:pack.recipes.map(r=>({key:r.key,decision:r.key==='ground'?decision:'incoming'}))};
 return e.nwPlanThemeUpdate(d,bundle,selection).candidate.palette.libraries[0];
};
const snap=snapshot(doc);
assert.throws(()=>request(snap,'incoming',themeUpdate,snap.palette.libraries[0].key),/eligible/);
const removed=structuredClone(themeUpdate);removed.materials[0].pack.recipes.shift();
for(const modified of [false,true]){
 const d=structuredClone(tracked);
 d.palette.city=[{...theme.materials.city[0],libraryKey:'local'}];
 const local=structuredClone(pack.recipes[0]);
 if(modified){local.material.color='#004488ff';d.palette.libraries[0].overrides=[local]}
 const before=JSON.stringify(d);
 for(const update of [themeUpdate,removed]){
  const result=request(d,'keep',update);
  assert.equal(result.pack.revision,2);
  assert.deepEqual(e.nwPaletteLibraryRecipes(result).find(r=>r.key==='ground'),local);
 }
 assert.throws(()=>request(d,'incoming',removed),/binding/);
 assert.deepEqual(e.nwPaletteLibraryRecipes(request(d,'incoming')).find(r=>r.key==='ground'),incoming.recipes[0]);
 assert.equal(JSON.stringify(d),before);
}
console.log('PASS snapshot, tracked family, unchanged and customized Keep, referenced deletion and incoming');
const choices=[{sourceEntryKey:'tower',decision:'use-incoming'}];
const install=e.nwStageArtworkUpdate(doc,examples['artwork-2'],'install',choices,[]);
const before={...doc,artwork:structuredClone(install.artwork),artworkUpdates:install.artworkUpdates};
const entry=before.artwork.entries[0],resource=entry.resourceKey,update=examples['updates-1'].artwork;
before.artwork.entries.push({...entry,key:'shared'});
const stage=cleanup=>e.nwStageArtworkUpdate(before,update,'update',choices,cleanup);
assert.deepEqual(stage([]).impact.cleanupEligible,[]);
assert.throws(()=>stage([resource]),/Referenced/);
before.artwork.entries.pop();
assert.deepEqual(stage([]).impact.cleanupEligible,[resource]);
const ids=doc.project.world.entities.filter(x=>x.kind==='building').map(x=>x.id).sort();
assert.equal(ids.length,8);
before.artwork.objects=ids.map(targetId=>({targetId,entryKey:entry.key,quarterTurn:0}));
const impact=art=>e.nwMatchingImpact(null,null,doc.project,art,e.nwCreateStructureMeter(),doc.project,before.artwork).affectedBuildingIds;
assert.deepEqual(impact(structuredClone(before.artwork)),[]);
const pixels=structuredClone(before.artwork);pixels.resources[0].imagery.rgba=['AAD//w=='];
assert.deepEqual(impact(pixels),ids);
assert.deepEqual(impact(stage([resource]).artwork),ids);
assert.equal(opened(file).sha256,pin);
console.log('PASS shared references protected, unchanged bindings, resource-only replacement, mapped artwork');
