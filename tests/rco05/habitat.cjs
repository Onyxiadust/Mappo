// Trusted, local editors only. Resolve their lexical graph in memory before the
// mount, leaving the on-disk application and all example documents untouched.
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {createCanvas,Canvas,Path2D,DOMMatrix,ImageData}=require('@napi-rs/canvas');
const {sha,opened,script,parseJS,writeNew,reference,history:stages}=require('../rco01/common.cjs');
const {shores,roads,highlands}=require('./habitat-placement.cjs');
const {crowns,forests,transitions,properties}=require('./habitat-render.cjs');

const exposed=[
 'nwCreateEditorHost','nwPngScene','nwPngBounds','nwCreateStructureMeter','nwValidateCanvas',
 'nwRenderPresentation','nwComposePresentation','nwCanvasAfterPhysical','nwScatterPresentation',
 'nwDrawWaterScene','nwDrawScatterInstances','nwScatterDisplay','nwScatterPick','nwWoodSets','nwForestRims',
 'yardModel','freeYard','yardUpdate','lifeSizes','livingBanks',
 'r17Carrier','r17Survey','r17WithFinish','r17Default','r17Entrances','roadsideStops','r19Frame',
 'r19Paint','r19Entries','r20Field','r20Paint','r20CrownSurvey','r20CrownRadius'
];
// A native save canonicalizes object keys. Preserve array order, including
// all placement, ownership and drawing indices across a reopened archive.
const digest=value=>sha(JSON.stringify(value,(_,o)=>o&&typeof o==='object'&&!Array.isArray(o)?
 Object.fromEntries(Object.keys(o).sort().map(k=>[k,o[k]])):o));
const manifest=opened(join(__dirname,'../rrs/maps.json'));
assert.equal(manifest.sha256,'799b182cd70c27797c2d335097515912357db7510c5d0c87d8c7c9a32689614c');
const fixtures=JSON.parse(manifest.bytes);
const doc={createElement:()=>Object.assign(createCanvas(1,1),{setAttribute(){}})};

function load(input,profile){
 const {source}=script(input.bytes.toString('utf8'));
 const expose='return {'+exposed.join(',')+',settings(coverage,detail){countryCoverage=coverage;vergeDensity=detail;}};';
 let text;
 if(profile){
  const body=parseJS(source).body;
  assert.equal(body.length,1);
  const outer=body[0].expression.callee.body.body;
  assert.equal(outer[0].directive,'use strict');
  const unit=outer.find(n=>n.declarations?.[0]?.id?.name==='__unit0');
  assert(unit,'Expected the compiled application entry');
  const block=unit.declarations[0].init.callee.body.body;
  assert.equal(block.at(-1).type,'ReturnStatement');
  assert(block.at(-1).argument.properties.some(n=>n.key.name==='nwMountPreview'));
  // Preserve the original imports, startup order and lexical scopes.
  text=source.slice(outer[0].start,block.at(-1).start)+expose+
   source.slice(block.at(-1).end,unit.end)+'\nreturn __unit0;';
 }else{
  assert.equal(input.sha256,reference);
  const prefix='(function(){',end='nwMountPreview();\n})();';
  assert(source.startsWith(prefix)&&source.endsWith(end));
  text=source.slice(prefix.length,-end.length)+'\n'+expose;
 }
 const run=new Function('document','Path2D','DOMMatrix','ImageData','OffscreenCanvas',
  "'use strict';\n"+text);
 return run(doc,Path2D,DOMMatrix,ImageData,Canvas);
}

function run(input,profile,images,{capture,replay}={}){
 const api=load(input,profile);
 const frames={},tests={},files={};
 function open(name){
  const file=name+'.mappo.json',item=fixtures.find(m=>m.file===file);
  const source=opened(join(__dirname,'../rrs/fixtures',file));
  assert.equal(source.sha256,item.sha256);
  files[file]=source.sha256;
  const host=api.nwCreateEditorHost();
  host.open(replay?replay.get(file):new Uint8Array(source.bytes));
  if(capture)capture.set(file,host.save());
  function read(){
   const scene=api.nwPngScene(host.view());
   const {plan,project,appearance,scatter,palette}=scene;
   api.settings(appearance?.groundCoverage??75,appearance?.groundDetail??100);
   const instances=api.nwScatterPresentation(scatter,project,palette,appearance?.decorations).instances;
   const model=api.yardModel(plan,project,scatter,instances,appearance);
   return {scene,plan,project,appearance,instances,model,rows:model.lots.get(api.freeYard).rows};
  }
  const save=()=>{
   const {savedAt,...rest}=JSON.parse(Buffer.from(host.save()).toString());
   assert(Number.isFinite(Date.parse(savedAt)));
   return digest(rest);
  };
  return {host,read,save,...read()};
 }
 function paint(label,width,height,draw,{offscreen=false,blank=false}={}){
  assert(!Object.hasOwn(frames,label),label);
  const canvas=offscreen?new Canvas(width,height):createCanvas(width,height);
  if(!offscreen)canvas.ownerDocument=doc;
  const ctx=canvas.getContext('2d');
  draw(ctx);
  const pixels=ctx.getImageData(0,0,width,height).data;
  const rgba=sha(pixels);
  let colored=0;
  for(let i=3;i<pixels.length;i+=4)if(pixels[i])colored++;
  assert(blank?colored===0:colored>0,'Invalid layer '+label);
  frames[label]={width,height,rgba,colored};
  if(images&&!images[rgba])images[rgba]=canvas.toBuffer('image/png').toString('base64');
  return rgba;
 }
 function frame(scene,label,[x,y,zoom],options={},draft={}){
  const width=396,height=274;
  const data=api.nwComposePresentation(scene,{camera:{x,y,zoom},width,height,...options});
  return paint(label,width,height,ctx=>api.nwRenderPresentation(ctx,data,draft));
 }
 const helpers={api,open,paint,frame,digest,profile};
 for(const probe of [shores,roads,highlands,crowns,forests,transitions,properties]){
  api.settings(75,100);
  tests[probe.name]=probe(helpers);
  console.log('PASS',profile?'candidate':'reference',probe.name);
  global.gc?.();
 }
 for(const [name,hash] of Object.entries(files))
  assert.equal(opened(join(__dirname,'../rrs/fixtures',name)).sha256,hash);
 assert.equal(opened(input.path).sha256,input.sha256);
 assert.equal(opened(manifest.path).sha256,manifest.sha256);
 return {tests,frames,files};
}

function main(){
 const [history,candidate,expected,out,tiles]=process.argv.slice(2);
 assert(out&&[6,7].includes(process.argv.length),'history.html candidate.html candidate-sha256 out.json [frames.json]');
 const left=opened(history),right=opened(candidate);
 assert.equal(left.sha256,reference);
 assert.equal(right.sha256,expected);
 assert.notEqual(left.id,right.id);
 assert(![reference,...stages().map(r=>r.sha256)].includes(expected),'Expected the private source build');
 const oracle=run(left,false);
 global.gc?.();
 const images=tiles?{}:null;
 // RW-14/15 replace scatter crowns with independent decorations. Require
 // exact pixels and placements after a separate open of the converted saves.
 const saves=new Map();
 const actual=run(right,true,images,{capture:saves});
 global.gc?.();
 const reopened=run(right,true,null,{replay:saves});
 assert.deepEqual(reopened,actual,'Habitat changed on save and reopen');
 assert.deepEqual(Object.keys(actual.frames),Object.keys(oracle.frames));
 // RDG-10 shades live rows by their survey ordinal, excluding 416 saved
 // plants. RRS-05 reproduces the approved RDG-10 pixels exactly when its
 // automaticGround uses 99 and 958 for outcrop 112 and scree 1261.
 // Pin both renders. Keep every other field from the original oracle.
 const expectedFrames={...oracle.frames};
 if(expected===require('../../scripts/development/current-preview.cjs').currentPreview().reference.sha256||
    expected===require('../rdg10/reference.json').sha256){
  const label='old-trails-companions',original=oracle.frames[label];
  assert.equal(original.rgba,'ae74cf32e81b18d587e3bf9c44e83554cef3ddbfba18ec2120050dd7f34750d1');
  expectedFrames[label]={...original,rgba:expected===require('../rdg10/reference.json').sha256?
   'ad434e12bd422686507816c259f958b7918fe69eb6e4e94c2d0be8e31a621720':
   '6cef128c0e40c72a1ab91818939e75222960540e663de7cc55fe10912e04c4da'};
 }
 // RFL-01 thins automatic flowers around residential yards. Pin the
 // complete ordered before/after pixel pairs, including the two extra
 // covered pixels at zoom 2.7 in both cached and fresh renders.
 if(expected===require('../../scripts/development/current-preview.cjs').currentPreview().reference.sha256){
  const names=Object.keys(oracle.frames).filter(k=>k==='wayfarers-town'||k.startsWith('fringe-')&&
   !['fringe-bare','fringe-coarse','fringe-pan-1','fringe-fresh-1'].includes(k));
  const pixels=frames=>digest(names.map(k=>[k,frames[k].rgba]));
  assert.equal(pixels(oracle.frames),'bde8f0bb2f2df87f1f16e438b89ba2c67f9d24c4d9a0582d7697d2c08da5aad0');
  assert.equal(pixels(actual.frames),'d1a482333e490bd830f2d723826b04675fa6bfc07ed189eb51393d1a75a0748e');
  for(const k of names){
   const old=oracle.frames[k];
   expectedFrames[k]={...old,rgba:actual.frames[k].rgba,colored:old.colored+(/^(fringe-pan-2|fringe-fresh-2)$/.test(k)?2:0)};
  }
 }
 // Only these views contain changed vegetation or its ground detail.
 const changed=['shores-lake','shores-coast','wayfarers-fork','wayfarers-rest','wayfarers-country',
  'suncrest-rim','suncrest-base','suncrest-summit','suncrest-reopen',
  ...['Fernford','Wildmere'].flatMap(n=>['grove-0','grove-75','grove-100','hidden'].map(label=>n+'-'+label)),
  'hearthwick-market','hearthwick-forge','hearthwick-ground'];
 for(const [k,v] of Object.entries(expectedFrames)){
  if(!changed.includes(k))assert.deepEqual(actual.frames[k],v,'Different rendered frame '+k);
  else{
   const {rgba,...frame}=actual.frames[k];
   assert.notEqual(rgba,v.rgba,k+' still renders historical artwork');
   assert.deepEqual({...frame,rgba:v.rgba},v,k+' coverage changed');
  }
 }
 // Synthetic surveys, physical geometry, clearances, transitions, terrain
 // counts and canopy controls must still match the sealed reference.
 const shared=({shores,roads,highlands,crowns,forests,transitions,properties})=>{
  const {samples,groups,groupDigest,geometry}=shores;
  const {surfaces,weathering,spans,clearances}=roads;
  const {roles,lots,paths,target}=properties;
  return {shores:{samples,groups,groupDigest,geometry},crowns,transitions,
   roads:{samples:roads.samples,surfaces,weathering,spans,clearances,geometry:roads.geometry,roads:roads.roads},
   rocks:highlands.rocks,bounds:[forests.Fernford.bounds,forests.Wildmere.bounds],
   properties:{roles,lots,paths,target,geometry:properties.geometry}};
 };
 assert.deepEqual(shared(actual.tests),shared(oracle.tests));
 assert.deepEqual(actual.files,oracle.files);
 assert.equal(opened(history).sha256,reference);
 if(tiles)writeNew(tiles,images);
 writeNew(out,{passed:true,reference,candidate:expected,fixtures:manifest.sha256,referenceFrames:oracle.frames,changed,reopenedFrames:digest(reopened.frames),...actual});
 console.log('PASS',Object.keys(actual.frames).length,'RGBA frames,',Object.keys(actual.files).length,'verified maps and all habitat comparisons');
}
if(require.main===module)main();
module.exports={run};
