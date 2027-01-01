// Test-only access to declarations in a trusted editor. Keep the two whole-
// graph probes inside the original factory, with its imports and initializers.
// Focused probes receive the same named declarations as their historical
// string slices, even when those declarations now live in separate modules.
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {parseJS,opened,script,reference,sha}=require('../rco01/common.cjs');
const suite=join(__dirname,'../rrs/performance');
function inventory(){
 const read=file=>opened(join(suite,file));
 const runner='regression.cjs',fixture='rv4/layer.js';
 const probes=Array.from(read(runner).bytes.toString().matchAll(/'rv4\/([\w-]+)'/g),m=>m[1]);
 assert.equal(new Set(probes).size,13);
 const files=[runner,...probes.map(n=>'rv4/'+n+'.cjs'),fixture];
 const digest=sha(JSON.stringify(files.map(f=>[f,read(f).sha256])));
 assert.equal(digest,'f050d53b587cb99be84063d467b3090cbafdca27eff7163ea70ec44f19403c82','Review changed RV4 tests');
 return {probes,digest};
}

function select(input){
 const {source}=script(input.bytes.toString());
 const tree=parseJS(source);
 assert.equal(tree.body.length,1);
 const outer=tree.body[0].expression.callee.body.body;
 assert.equal(outer[0].directive,'use strict');
 function one(nodes,name){
  const found=nodes.filter(n=>(n.id||n.declarations?.[0]?.id||n.key)?.name===name);
  assert.equal(found.length,1,'Expected exactly one '+name);
  return found[0];
 }
 let app=outer,prefix,suffix='';
 if(input.sha256===reference){
  assert.equal(outer.at(-1).expression.callee.name,'nwMountPreview');
  prefix=source.slice(outer[0].start,outer.at(-1).start);
 }else{
  const unit=one(outer,'__unit0');
  app=unit.declarations[0].init.callee.body.body;
  const end=app.at(-1);
  assert.equal(end.type,'ReturnStatement');
  assert(end.argument.properties.some(p=>p.key.name==='nwMountPreview'));
  prefix=source.slice(outer[0].start,end.start);
  suffix=source.slice(end.end,unit.end)+'\nreturn __unit0;';
 }
 const preview=one(app,'nwMountPreview').body.body;
 const nav=one(app,'nwMountNavigator').body.body;
 const raw=n=>source.slice(n.start,n.end);
 const group=(nodes,...names)=>names.map(name=>raw(one(nodes,name))).join('\n')+'\n';
 const global=(...names)=>group(app,...names);
 const locals=(...names)=>group(preview,...names);
 const signs=global('nwDrawTradeSigns'),crop=global('nwPreviewCrop');
 const travelNames=['nwTravelLand','nwTravelSheets','nwTravelPose','nwTravelCopy','nwTravelMotion','nwTravelPresentation'];
 const travel=global(...travelNames);
 const world=global('nwWorldToScreen');
 // Historical editors have all of these declarations. The document-only
 // editor must have none. Never silently accept an incomplete migration.
 const has=(list,name)=>list.some(n=>(n.id||n.declarations?.[0]?.id)?.name===name);
 const legacy=has(app,'nwWheelCadence');
 for(const key of ['cameraLayer','presentCameraLayer','panInk','movePanInk']){
  assert.equal(has(preview,key),legacy,'Partial retired camera presenter: '+key);
 }
 const layer=legacy?source.slice(one(preview,'cameraLayer').start,one(preview,'presentCameraLayer').end):null;
 // layer.cjs originally ran a file fixture after checking its inclusion in
 // the editor. Compare complete syntax, then run the actual editor fragment.
 const syntax=text=>sha(JSON.stringify(parseJS(text),(k,v)=>['start','end','raw'].includes(k)?undefined:v));
 if(legacy)assert.equal(syntax(layer),syntax(opened(join(suite,'rv4/layer.js')).bytes.toString()),'Camera layer changed');
 const country=global('countryPaint');
 const result={
  'spike-check':{signs,frames:global('nwCreateMapFrames')},
  'boundary-check':legacy?{parts:{
   'function nwWheelCadence(':global('nwWheelCadence'),
   ' let panInk=null,inkShown=false;':locals('panInk','movePanInk')
  }}:null,
  'travel-check':{travel,documentCopy:!legacy,parts:{
   'function nwRenderBuffer(':global('nwRenderBuffer'),
   'function nwFitCamera(':global('nwFitCamera'),
   'function nwPaletteRenderBounds(':global('nwPaletteRenderBounds'),
   'function nwPreviewCrop(':crop
  }},
  'atlas-check':{code:global('nwAtlases','nwAtlasRoofChanges','nwCameraPresentation')},
  'base-check':{code:global('nwStillBases','nwStillBase'),land:!!one(app,'r19LandCache')},
  'pan-check':{code:global('nwPreviewCrop','nwSlowPreviewMiss','nwPanArtwork',...travelNames,
    'nwDrawCameraFrame','nwStillBases','nwStillBase')},
  layer:legacy?{code:layer,crop}:null,
  check:{prefix,suffix,parts:{
   ' let cached=null,scale':group(nav,'cached'),
   ' function move(next':group(nav,'move'),
   ' function schedule(){':group(nav,'schedule','tick'),
   ' function wheel(delta':group(nav,'wheel'),
   '  holdZoomPreview(miss)':raw(one(nav.at(-1).argument.properties,'holdZoomPreview'))
  }},
  labels:{signs,parts:{
   'function nwWorldToScreen(':world,
   ' let labelSource=null,buildingLabels=new Map()':source.slice(
    one(preview,'labelSource').start,one(preview,'layerPlan').start)
  }},
  ground:{country},
  overlay:{parts:{'function nwWorldToScreen(':world,'function nwDrawSettlementBorders(':global('nwDrawSettlementBorders'),
    'function nwDrawTradeSigns(':signs}},
  cuts:{prefix,suffix},
  'worker-check':{country}
 };
 return result;
}
module.exports={inventory,select,suite};
