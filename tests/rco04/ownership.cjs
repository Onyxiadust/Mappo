// Build an auditable index by original catalog ID. Later additions stay with
// their real maintained owners until the landscape milestone.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {opened,writeNew,sha,base}=require('../rco01/common.cjs');
const {readEditor}=require('./compare-adapter.cjs');
const [file,expected,comparison,out]=process.argv.slice(2);
const input=opened(file),evidence=JSON.parse(fs.readFileSync(comparison));
assert.equal(input.sha256,expected);
assert(evidence.passed&&evidence.candidate===expected);
const {baseline,revisions,additions,changedRules}=evidence.catalog;
const families={wildDefs:'wilderness',fortDefs:'fortifications',royalDefs:'estates',
 tradeDefs:'trade',farmDefs:'farms',civicDefs:'civic',dailyDefs:'daily',streetSizes:'street'};
const api=readEditor(input,[...Object.keys(families),'decorTabs','placementTags'],true);
const direct='src/consolidation/decorations/';
const history='scripts/development/rrs/';
const later={'RDA-16':'stages/rda16/place.js','RDA-17':'stages/rda17/road-placement.js',
 'RDA-18':'stages/rda18/grow.js','RRS-05':'shoreline.mjs'};
const modes={boundary:'parcels',parcel:'households',military:'garrison',estate:'estate',
 street:'streets',square:'public-areas',workshop:'workshops',field:'fields',sacred:'sacred',landscape:'wilderness'};
const entries={},sources={};
function own(file){
 const code=fs.readFileSync(path.join(base,file));
 sources[file]=sha(code);
 return file;
}
for(const [tab,rows] of api.decorTabs)for(const [id] of rows){
 const {mode}=api.placementTags[id];
 const group=Object.keys(families).find(key=>Object.hasOwn(api[key],id));
 const catalog=group?families[group]:'menu';
 const domain=mode==='landscape'&&['rushes','shorestones','cattails','outcrop','scree','flotsam'].includes(id)?
   'public-areas':mode==='landscape'&&['windfall','leaflitter'].includes(id)?'woodland':modes[mode];
 assert(!entries[id]&&baseline.rows[id].mode===mode&&baseline.rows[id].tab===tab);
 entries[id]={tab,mode,catalog:own(direct+'catalog/'+catalog+'.js'),tags:own(direct+'catalog/tags.js'),
   placement:own(direct+'placement/'+domain+'.js'),revisions:[]};
}
assert.equal(Object.keys(entries).length,159);
for(const revision of revisions){
 const owner=own(history+later[revision.stage]);
 for(const [id,edit] of Object.entries(revision.changes)){
  if(!entries[id]){
   assert.deepEqual(edit.fields,['added']);
   const folder=revision.stage.slice(4);
   entries[id]={pending:'RCO-05',tab:edit.value.tab,mode:edit.value.mode,
    catalog:own(history+'stages/rda'+folder+'/build.py'),placement:owner,revisions:[]};
  }
  entries[id].revisions.push({stage:revision.stage,owner,fields:edit.fields});
 }
}
assert.deepEqual(Object.keys(entries).filter(k=>entries[k].pending).sort(),[...additions].sort());
assert.deepEqual(Object.keys(entries).filter(k=>!entries[k].pending&&entries[k].revisions.length).sort(),[...changedRules].sort());
assert.equal(Object.keys(entries).length,168);
const builderOwners={
 rel16f1:'placement/survey model/frame',rel16trees:'art/crowns render/scatter',
 rel16f2:'placement/gardens art/garden-beds',rel16style:'art/garden-beds art/crowns',
 rel16f3:'placement/fences art/fences',rel16f4a:'editor/inspector model/records persistence/yard-schema',
 rel16f4b:'placement/legacy-detail art/objects',rel16f4c:'editor/placement editing/commit',
 rda01a:'catalog/menu editor/library',rda01b:'geometry/lines art/borders editing/handles',
 rda01c:'editing/join geometry/gates art/gates',rda02:'art/garden',rda02a:'catalog/menu',
 rda03:'art/street catalog/street',rda03a:'art/lamps geometry/lanterns',rda04:'catalog/daily art/daily',
 rda05:'catalog/civic art/civic art/festival render/layers',rda06:'catalog/farms art/farm art/planting',
 rda07:'catalog/trade art/trade geometry/cargo',rda08:'catalog/estates art/royal',
 rda09:'catalog/fortifications art/fort geometry/fortifications',rda10:'catalog/wilderness art/wild',
 rda11:'placement/households placement/public-space',rda12a:'catalog/tags placement/context',
 rda12b:'placement/preferences placement/households'
};
let cursor='rda12b';
const builders=[];
while(cursor){
 const file='scripts/development/'+cursor+'/build.mjs';
 builders.unshift({builder:own(file),owners:builderOwners[cursor].split(' ').map(id=>own(direct+id+'.js'))});
 cursor=fs.readFileSync(path.join(base,file),'utf8').match(/import \{html as previous\} from '\.\.\/([^/]+)\/build\.mjs'/)?.[1];
}
assert.equal(builders.length,25);
assert.equal(opened(file).sha256,input.sha256);
writeNew(out,{passed:true,candidate:expected,entries,builders,sources});
console.log('PASS owners for 159 active IDs and 9 landscape additions, 18 changed rules and 25 nested builders');
