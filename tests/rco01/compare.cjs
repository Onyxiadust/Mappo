// Compare trusted local artifacts only. The build and history runner are never imported.
const {join}=require('node:path');
const {createCanvas,Path2D,DOMMatrix,ImageData,Canvas}=require('@napi-rs/canvas');
const {opened,base,reference,requireCheck:check,Failure,parseJS,script,sha,writeNew,isDeepStrictEqual:equal}=require('./common.cjs');
const mapsDir=join(base,'tests/rrs');
const trails='Old-Trails-RDA-15A.mappo.json';
const digest=value=>sha(JSON.stringify(value));
const withoutTime=({savedAt,...rest})=>rest;
const bytesOnly=({path,size,sha256})=>({path,size,sha256});

// The extraction boundary is specific to RRS-05. It accepts formatting changes,
// and must fail explicitly if the entry graph changes. Never substitute a reference.
// A future source module adapter must satisfy this same observation contract.
function instrument(input) {
  const {source}=script(input.bytes.toString('utf8'));
  const tree=parseJS(source);
  const statements=tree.body[0]?.expression?.callee?.body?.body;
  const boot=statements?.at(-1);
  check(tree.body.length===1 && boot?.expression?.type==='CallExpression' &&
    boot.expression.callee.name==='nwMountPreview','ADAPTER_REQUIRED',{path:input.path});
  const prelude=source.slice(0,boot.start),suffix=source.slice(boot.end);
  const expose='return {nwCreateEditorHost,nwPngScene,nwScatterPresentation,yardModel,freeYard,'+
    'decorTabs,placementTags,checkPlacementTags,lifeSizes,NW_CANVAS_SCHEMA,yardUpdate};';
  const document={createElement:()=>createCanvas(1,1)};
  const run=new Function('document','Path2D','DOMMatrix','ImageData','OffscreenCanvas',
      'return '+prelude+expose+suffix);
  return run(document,Path2D,DOMMatrix,ImageData,Canvas);
}
function catalog(api){
  const {decorTabs,placementTags,lifeSizes,NW_CANVAS_SCHEMA:schema}=api;
  api.checkPlacementTags(decorTabs,placementTags);
  const types=Object.keys(placementTags);
  check(types.length===168 && equal([...types].sort(),
    [...schema.properties.decorations.items.properties.kind.enum].sort()),'CATALOG_SCHEMA');
  return {decorTabs,placementTags,lifeSizes,schema};
}
function first(a,b,at){
  if(equal(a,b))return null;
  if(a&&b&&typeof a==='object'&&typeof b==='object'){
    for(const k of new Set([...Object.keys(a),...Object.keys(b)])){
      const key=Array.isArray(a)?at+'['+k+']':at+'.'+k;
      if(!Object.hasOwn(a,k)||!Object.hasOwn(b,k))return key;
      const child=first(a[k],b[k],key);if(child)return child;
    }
  }
  return at;
}
function same(a,b,field,context) {
  if(equal(a,b))return;
  const details={...context,field,difference:first(a,b,field)};
  if (field==='free'||field==='scatter'||field==='lots'||field==='items') {
    let i=0;while(i<Math.min(a.length,b.length)&&equal(a[i],b[i]))i++;
    const describe=r=>r==null?null:{kind:r.kind??r.r?.kind??r[0],x:r.x,y:r.y,sha256:digest(r)};
    Object.assign(details,{index:i,expectedCount:a.length,actualCount:b.length,
      expected:describe(a[i]),actual:describe(b[i])});
  }
  throw new Failure('BEHAVIOR_MISMATCH',details);
}
function open(api,bytes){
  const host=api.nwCreateEditorHost();
  host.open(new Uint8Array(bytes));
  return host;
}
function snapshot(api,host) {
  const view=host.view(),s=api.nwPngScene(view);
  const scatter=api.nwScatterPresentation(s.scatter,s.project,s.palette).instances;
  const model=api.yardModel(s.plan,s.project,s.scatter,scatter,s.appearance);
  const lots=[...model.lots].filter(([id])=>id!==api.freeYard).map(([id,o])=>[id,o.rows]);
  const free=model.lots.get(api.freeYard).rows;
  const save=host.save();
  const content={free,lots,scatter,items:model.items,doc:withoutTime(view.document),
    plan:view.plan,saved:withoutTime(JSON.parse(Buffer.from(save).toString('utf8')))};
  return {content,save};
}
function compareState(a,b,map,step) {
  for (const k of Object.keys(a.content))same(a.content[k],b.content[k],k,{map,step});
}
function editProbe(api,other,data,initial) {
  const host=open(api,data);
  const rows=initial.content.free;
  const groups=rows.filter(r=>r.kind==='scree');
  check(groups.length===10,'SHORELINE_COUNT',{actual:groups.length});
  const changed=rows.filter(r=>r!==groups.at(-1)).map(r=>r===groups[0]?{...r,turn:113,density:34}:r);
  const log=[];
  function apply(records){
    const view=host.view(),state=api.yardUpdate(view,api.freeYard,records);
    host.applyMove(host.previewCanvasAppearance({expectedRevision:view.revision,text:JSON.stringify(state)}),[]);
  }
  function observe(step,expected,cross){
    const current=snapshot(api,host);
    same(expected,current.content.free,'free',{map:trails,step});
    if(cross)compareState(current,snapshot(other,open(other,current.save)),trails,'cross '+step);
    log.push({step,revision:host.view().revision,rows:expected.length,
      document:digest(current.content.doc),placements:digest(current.content.free)});
  }
  apply(changed);observe('edit and delete',changed,true);
  host.undo();observe('undo',rows,false);
  host.redo();observe('redo',changed,false);
  apply([]);observe('explicit clear',[],true);
  return log;
}
function compare(left,right,expected,report,focus=false) {
  const a=opened(left), b=opened(right);
  Object.assign(report,{reference:bytesOnly(a),candidate:bytesOnly(b),expectedCandidate:expected,
    mode:focus?'Old Trails':'all fixtures',maps:[]});
  check(a.id!==b.id,'SAME_FILE');
  check(a.sha256===reference,'REFERENCE_IDENTITY',{expected:reference,got:a.sha256});
  check(/^[a-f0-9]{64}$/.test(expected)&&b.sha256===expected,'CANDIDATE_IDENTITY',{expected,got:b.sha256});
  const maps=opened(join(mapsDir,'maps.json'));
  check(maps.sha256==='799b182cd70c27797c2d335097515912357db7510c5d0c87d8c7c9a32689614c','FIXTURE_MANIFEST');
  const rows=JSON.parse(maps.bytes);
  check(rows.length===22 && new Set(rows.map(r=>r.file)).size===22,'FIXTURE_COUNT');
  const leftApi=instrument(a),rightApi=instrument(b);
  const catalogA=catalog(leftApi),catalogB=catalog(rightApi);
  same(catalogA,catalogB,'catalog',{});
  report.catalog={types:Object.keys(catalogA.placementTags).length,sha256:digest(catalogA)};
  for(const row of rows.filter(r=>!focus||r.file===trails)){
    const map=row.file, fixture=opened(join(mapsDir,'fixtures',map));
    check(fixture.sha256===row.sha256,'FIXTURE_IDENTITY',{map});
    const before=snapshot(leftApi,open(leftApi,fixture.bytes));
    const after=snapshot(rightApi,open(rightApi,fixture.bytes));
    compareState(before,after,map,'open');
    compareState(before,snapshot(rightApi,open(rightApi,before.save)),map,'reference save to candidate');
    compareState(after,snapshot(leftApi,open(leftApi,after.save)),map,'candidate save to reference');
    const {free,lots,scatter,items}=before.content;
    report.maps.push({map,fixture:fixture.sha256,free:free.length,scree:free.filter(r=>r.kind==='scree').length,
      owners:lots.length,scatter:scatter.length,items:items.length,
      equalDigests:Object.fromEntries(Object.entries(before.content).map(([k,v])=>[k,digest(v)]))});
    if(map===trails){
      const edits=editProbe(leftApi,rightApi,fixture.bytes,before);
      same(edits,editProbe(rightApi,leftApi,fixture.bytes,after),'edits',{map});
      report.edits=edits;
    }
    console.error('PASS',map,items.length);
    global.gc?.();
  }
  check(report.edits?.length===4 && report.maps.length===(focus?1:22),'INCOMPLETE_RUN');
  for(const input of [a,b])check(opened(input.path).sha256===input.sha256,'INPUT_CHANGED',{path:input.path});
  report.passed=true;
}
if(require.main===module){
  const [left,right,expected,output,mode]=process.argv.slice(2);
  check([6,7].includes(process.argv.length)&&(!mode||mode==='--focus'),'USAGE',
    'node --expose-internals --expose-gc compare.cjs reference.html candidate.html expectedCandidateSha256 new-output.json [--focus]');
  const report={version:1,node:process.version,passed:false};
  try{compare(left,right,expected,report,mode==='--focus');}
  catch(error){
    report.error={code:error.code||'EXCEPTION',details:error.details||error.message};
    console.error(error.message);process.exitCode=1;
  }
  writeNew(output,report);
  if(report.passed)console.log('PASS',report.maps.length,'maps, cross-reader saves, edit history, catalog');
}
module.exports={compare};
