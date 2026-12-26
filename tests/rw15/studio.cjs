// node --expose-internals tests/rw15/studio.cjs HTML REPORT.json
'use strict';
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {opened,sha,writeNew}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const ref=require('../../scripts/development/current-preview.cjs').currentPreview().reference;
const input=opened(process.argv[2]);
assert.equal(input.size,ref.bytes);
assert.equal(input.sha256,ref.sha256);
const fixture=opened(join(__dirname,'../rrs/browser/wildmere.json'));
assert.equal(fixture.sha256,'deeb0598e9a8ac1189415c8cde59348eedf0076f03c11d3323441538e71aa3de');
const {createCanvas,Path2D,DOMMatrix,ImageData,Canvas}=require('@napi-rs/canvas');
Object.assign(globalThis,{Path2D,DOMMatrix,ImageData,OffscreenCanvas:Canvas,document:{createElement:()=>createCanvas(1,1)}});
const {prefix,suffix}=select(input).cuts;
const api=new Function(prefix+'return {nwWorldPreset,nwTunedWorld,nwTuningBase,nwCommitForests,nwDrawStudioScene,decorationPreview,nwForestTree,decoratedWorld,nwCreateEditorHost,nwScatterPresentation,nwWoodSets,nwPaintYardItems,yardModel,freeYard,nwPngScene,nwRenderPresentation,nwComposePresentation};'+suffix)();
const preset=api.nwWorldPreset(JSON.parse(fixture.bytes));
const scene=api.nwTunedWorld(api.nwTuningBase(preset),preset.adjustments);
const rawDigest=sha(scene.bytes),trees=scene.wilderness.instances.filter(api.nwForestTree);
const shrub=i=>i.appearance.kind==='builtin'&&i.appearance.key==='shrub';
const shrubs=scene.wilderness.instances.filter(shrub),plants=[...trees,...shrubs];
assert.equal(trees.length,2231);
assert.equal(shrubs.length,652);
console.log('raw',trees.length);
const poses=[{name:'overview',x:0,y:0,zoom:1.1},{name:'oak',zoom:16},{name:'pine',zoom:16},{name:'shrub',zoom:16}];
for(const cam of poses.slice(1)){
 const t=plants.find(t=>t.appearance.key===cam.name&&t.radius>(shrub(t)?.5:1.2));
 cam.x=t.x;cam.y=t.y;
}
const width=960,height=640,density=70;
function draw(camera,editor=null){
 const c=createCanvas(width,height);c.ownerDocument=document;
 const ctx=c.getContext('2d');
 if(editor)api.nwRenderPresentation(ctx,api.nwComposePresentation(editor,{width,height,camera}));
 else api.nwDrawStudioScene(scene,ctx,camera,width,height,'relief',density);
 const pixels=ctx.getImageData(0,0,width,height).data;
 assert(pixels.some(v=>v));
 let set=new Set();for(let i=0;i<pixels.length;i+=268)set.add(pixels[i]+256*pixels[i+1]+65536*pixels[i+2]);
 assert(set.size>200);
 const digest=sha(pixels);
 c.width=c.height=1;
 return digest;
}
const shots=poses.map(p=>({pose:p,studio:draw(p)}));
assert.equal(new Set(shots.map(s=>s.studio)).size,poses.length);
const cache=api.decorationPreview.get(scene);
assert.equal(draw(poses[0]),shots[0].studio);
assert.equal(api.decorationPreview.get(scene),cache);
assert.equal(sha(scene.bytes),rawDigest);
const site=r=>r.x+','+r.y;
const rows=cache.appearance.decorations;
const records=new Map(rows.slice(0,plants.length).map(r=>[site(r),r]));
assert.equal(records.size,plants.length);
assert.equal(new Set(rows.map(site)).size,rows.length);
const companions={oak:0,spruce:0,shrub:0};
for(const row of rows.slice(plants.length)){
 assert(Object.hasOwn(companions,row.kind));
 companions[row.kind]++;
}
assert(companions.oak>0&&companions.shrub>0,'missing companion plants');
assert(!cache.instances.some(i=>api.nwForestTree(i)||shrub(i)));
assert(cache.instances.some(i=>i.appearance.key==='rock'));
for(const t of plants){
 const r=records.get(site(t));
 assert.equal(r?.kind,t.appearance.key==='pine'?'spruce':t.appearance.key);
 assert.equal(r.turn,t.rotationDegrees);
}
const preview=api.yardModel(scene.plan,cache.project,cache.source,cache.instances,cache.appearance);
console.log('studio',preview.items.length,cache.appearance.decorations.length);
const host=api.nwCreateEditorHost();host.open(api.decoratedWorld(api.nwCommitForests(scene).bytes,density));
const editor=api.nwPngScene(host.view());
assert.deepEqual(editor.appearance.decorations,cache.appearance.decorations);
const {instances}=api.nwScatterPresentation(editor.scatter,editor.project,editor.palette,editor.appearance.decorations);
assert(!instances.some(i=>api.nwForestTree(i)||shrub(i)));
assert.deepEqual(instances,cache.instances);
const model=api.yardModel(editor.plan,editor.project,editor.scatter,instances,editor.appearance);
const previewFree=preview.lots.get(api.freeYard).rows;
const editorFree=model.lots.get(api.freeYard).rows;
console.log('after Use world',model.items.length,editorFree.length,'preview free',previewFree.length);
assert.deepEqual(editorFree,previewFree);
assert(!editorFree.slice(rows.length).some(r=>Object.hasOwn(companions,r.kind)),'live companion plants');
function plantLayer(data,camera,shrubsOnly,extra=false){
 const c=createCanvas(width,height);c.ownerDocument=document;
 const items=data.items.filter(i=>i.parcelId===api.freeYard&&i.index<rows.length&&
  (i.index>=plants.length)===extra&&(i.r.kind==='shrub')===shrubsOnly);
 const count=extra?(shrubsOnly?companions.shrub:companions.oak+companions.spruce):(shrubsOnly?shrubs.length:trees.length);
 assert.equal(items.length,count);
 api.nwPaintYardItems(c.getContext('2d'),items,cache.project,{camera,width,height});
 const pixels=c.getContext('2d').getImageData(0,0,width,height).data;
 const covered=pixels.reduce((n,a,i)=>n+(i%4===3&&a>0?1:0),0);
 if(camera.name==='overview'||(!extra&&(camera.name==='shrub')===shrubsOnly))assert(covered>100);
 const digest=sha(pixels);c.width=c.height=1;
 return {covered,digest};
}
for(const shot of shots){
 shot.trees=plantLayer(preview,shot.pose,false);
 shot.shrubs=plantLayer(preview,shot.pose,true);
 shot.companionTrees=plantLayer(preview,shot.pose,false,true);
 shot.companionShrubs=plantLayer(preview,shot.pose,true,true);
 assert.deepEqual(shot.trees,plantLayer(model,shot.pose,false));
 assert.deepEqual(shot.shrubs,plantLayer(model,shot.pose,true));
 assert.deepEqual(shot.companionTrees,plantLayer(model,shot.pose,false,true));
 assert.deepEqual(shot.companionShrubs,plantLayer(model,shot.pose,true,true));
 shot.sameShrubPixels=true;
 shot.sameTreePixels=true;
 shot.accepted=draw(shot.pose,editor);
 shot.samePixels=shot.accepted===shot.studio;
 console.log(shot.pose.name,shot.studio.slice(0,12),shot.accepted.slice(0,12),shot.samePixels);
}
const result={passed:true,sha256:input.sha256,fixture:fixture.sha256,
 method:'nwDrawStudioScene with raw Wildmere layout on Node canvas. Compared seeded and companion trees and shrubs on separate transparent surfaces with nwPaintYardItems after Use world. Full-frame equality is diagnostic only.',
 width,height,density,seededTrees:trees.length,seededShrubs:shrubs.length,companions,
 independentTrees:trees.length+companions.oak+companions.spruce,independentShrubs:shrubs.length+companions.shrub,
 treeInstances:0,shrubInstances:0,rockInstances:instances.filter(i=>i.appearance.key==='rock').length,
 freeRows:editorFree.length,sameFreeRows:true,cacheRepeatEqual:true,sourceUnchanged:true,shots};
writeNew(process.argv[3],result);
