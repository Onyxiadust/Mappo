const fs=require('node:fs'),assert=require('node:assert/strict');
const {createCanvas,Path2D,DOMMatrix,ImageData,Canvas}=require('@napi-rs/canvas');
Object.assign(globalThis,{Path2D,DOMMatrix,ImageData,OffscreenCanvas:Canvas,document:{createElement:()=>createCanvas(1,1)}});
const history=require('../../scripts/development/rrs/history.json');
function check(row) {
  const source=fs.readFileSync('MappoStudio-'+row.stage+'.html','utf8').split('<script>(function(){')[1].split('nwMountPreview();\n})();')[0];
  const {decorTabs,checkPlacementTags,placementTags}=new Function(source+';return {decorTabs,checkPlacementTags,placementTags}')();
  checkPlacementTags(decorTabs,placementTags);
  assert.equal(decorTabs.length,3);
  assert.equal(Object.keys(placementTags).length,row.catalog);
  assert.equal(Object.values(placementTags).filter(t=>t.mode!=='manual').length,row.autoModes);
  assert.throws(()=>checkPlacementTags([...decorTabs,['Test',[['missingTag']]]],placementTags),/missingTag/);
}
for(const row of [...history,{stage:'RRS-05',catalog:168,autoModes:168}]){
  check(row);
  global.gc?.();
}
console.log('PASS Add menu and catalog, modes and missing-tag failures on 52 historical stages and final 168 types');
