// RCO-02 test adapter for trusted RRS-05 only. No builder imports this file.
// Execute the reference's control, two paint paths, and model in memory.
// DOM nodes and edit commits are doubles. UI integration belongs to RCO-05.
const assert = require('node:assert/strict');
const {join} = require('node:path');
const {createCanvas} = require('@napi-rs/canvas');
const {base, reference, opened, parseJS, script, sha, writeNew} = require('../rco01/common.cjs');
const [input, destination] = process.argv.slice(2);
assert.equal(process.argv.length, 4, 'node --expose-internals reference.cjs RRS-05.html fresh-output.json');
const sourceFile = opened(join(base,'src/consolidation/landscape/ground-detail.js'));
const {automaticGround, resolveGroundDetail} = require(sourceFile.path);
const editor = opened(input);
assert.equal(editor.sha256, reference, 'Expected verified RRS-05');
const map = opened(join(base,'tests/rrs/fixtures/Ground-Detail-RDA-13B.mappo.json'));
assert.equal(map.sha256, 'b99356232bf21cf55fefeb8f56147cb5bf122c326c55f12c43188cf53f9af874');

function adapter() {
  const {source} = script(editor.bytes.toString('utf8'));
  const top = parseJS(source).body[0].expression.callee.body.body;
  const boot = top.at(-1);
  assert.equal(boot.expression.callee.name, 'nwMountPreview');
  const mount = top.find(n=>n.id?.name==='nwMountPreview');
  const yard = mount.body.body.flatMap(n=>n.declarations??[]).find(d=>d.id.name==='yardUI');
  const body = yard.init.callee.body.body;
  const label = body.findIndex(n=>n.id?.name==='detailLabel');
  assert(label >= 0);
  const hooks = body.slice(label, label+4);
  assert.deepEqual(hooks.slice(1).map(n=>[n.expression.left.object.name,n.expression.left.property.name]),
    [['detail','oninput'],['detail','onchange'],['inherit','onclick']]);
  // Run the exact label and input/change/reset handlers in the same lexical
  // environment as the reference painter. Do not reimplement their decisions.
  const expose = `return {
    nwCreateEditorHost, nwPngScene, nwScatterPresentation, yardModel, automaticGround,
    drawVerge, vergeSizes, r19Activity, r19Kinds, freeYard, setMap(n){vergeDensity=n},
    controls(selected, detail, readout, inherit, commit){
      let draft=null,drag=null;
      function queuePaint(){}
      function save(action){ commit(action,draft);selected.r=draft;draft=null }
      ${source.slice(hooks[0].start,hooks.at(-1).end)}
      return ()=>detailLabel(selected.r)
    }
  };`;
  return new Function('return '+source.slice(0,boot.start)+expose+source.slice(boot.end))();
}
const api = adapter();
const host = api.nwCreateEditorHost();
host.open(new Uint8Array(map.bytes));
const scene = api.nwPngScene(host.view());
const scatter = api.nwScatterPresentation(scene.scatter,scene.project,scene.palette).instances;
const {items} = api.yardModel(scene.plan,scene.project,scene.scatter,scatter,scene.appearance);
assert.equal(items.length,214);
assert.equal(scene.appearance.groundDetail,90);
const identity = o=>[o.parcelId,o.index,o.r.kind];
const effective = (o,n)=>resolveGroundDetail(...identity(o),n,o.r.groundDetail);
const fixed = (o,n)=>({...o,r:{...o.r,groundDetail:n}});
const eligible = items.filter(o=>o.fence||o.plant||['hedge','ruins'].includes(o.r.kind)||Object.hasOwn(api.vergeSizes,o.r.kind));
const activity = items.filter(o=>Object.hasOwn(api.r19Kinds,o.r.kind));
assert.equal(eligible.length,126);
assert(activity.length>0);
const matrix = [];
for (let n=0;n<=100;n++) {
  api.setMap(n);
  matrix.push(items.map(o=>{
    const value = api.automaticGround(o);
    assert.equal(automaticGround(...identity(o),n),value,JSON.stringify([...identity(o),n]));
    assert.equal(resolveGroundDetail(...identity(o),n,undefined),value);
    return value;
  }));
}
assert.equal(new Set(matrix[0]).size,1);
assert.equal(matrix[0][0],0);
assert(new Set(matrix[100]).size>20);
// Synthetic edge keys distinguish UTF-16 code units from bytes, code points,
// or accidental normalization. They are never written into a project.
const unicode = ['Ås:小川:🪨','A\u030As:小川:🪨'].map(parcelId=>{
  const o={parcelId,index:0,r:{kind:'stump'}};
  const levels=matrix.map((_,n)=>{
    api.setMap(n);
    const expected=api.automaticGround(o);
    assert.equal(automaticGround(...identity(o),n),expected);
    assert.equal(effective(o,n),expected);
    assert.equal(effective(fixed(o,0),n),0);
    return expected;
  });
  return {key:identity(o),at100:levels[100],digest:sha(JSON.stringify(levels))};
});
assert.notEqual(unicode[0].digest,unicode[1].digest);

// Render the reference as-is, then with the module's answer supplied as
// an explicit detail level. Comparing raw RGBA keeps the full brush path.
const size=96, ctx=createCanvas(size,size).getContext('2d');
const empty=sha(ctx.getImageData(0,0,size,size).data);
function pixels(o) {
  const at=o.fence?.a??o.points?.[0]??o;
  const camera={x:at.x,y:at.y,zoom:12};
  ctx.clearRect(0,0,size,size);
  api.drawVerge(ctx,[o],{camera,width:size,height:size});
  return sha(ctx.getImageData(0,0,size,size).data);
}
// The later RDA-19 activity brush consumes the same automatic percentage.
// Capture its mark and grain arguments without clipping or compositing.
function marks(o) {
  const calls=[];
  const pens={z:12,near:()=>true,mark:(...a)=>calls.push(['mark',...a]),grains:(...a)=>calls.push(['grains',...a])};
  api.r19Activity(ctx,[o],{},pens,{lots:new Map()},1);
  return calls;
}
const actions = [
  ['open',90],['manual zero',90,0],['manual',90,73],['map off',0],
  ['restore Auto',0,'reset'],['map 37',37],['map 100',100],
  ['manual maximum',100,100],['restore Auto',100,'reset']
];
const samples = [], rendered = [];
let controlChecks=0, visible=0, markChecks=0;
for(const item of eligible) {
  const o={...item,r:{...item.r}}, detail={setAttribute(k,v){assert.equal(k,'aria-valuetext');this.aria=v}};
  const readout={}, inherit={}, commits=[];
  const refresh=api.controls(o,detail,readout,inherit,(action,r)=>{
    assert.equal(action,'edit');
    commits.push(r);
  });
  const events=[];
  let override=item.r.groundDetail;
  for(const [step,mapValue,change] of actions) {
    api.setMap(mapValue);
    const before=commits.length;
    if(change==='reset'){
      inherit.onclick({stopPropagation(){}});
      assert(!Object.hasOwn(o.r,'groundDetail'));
      override=undefined;
    } else if(change!==undefined){
      detail.valueAsNumber=change;
      detail.oninput();
      assert.equal(detail.value,change);
      detail.onchange();
      override=change;
    }
    assert.equal(commits.length,before+Number(change!==undefined));
    assert.equal(o.r.groundDetail,override);
    refresh();
    const value=effective(o,mapValue);
    const label=(override===undefined?'Auto · ':'')+(value?value+'%':'Off');
    assert.equal(detail.value,value,JSON.stringify([...identity(o),step]));
    assert.equal(readout.textContent,label);
    assert.equal(detail.aria,label);
    assert.equal(inherit.hidden,override===undefined);
    const rgba=pixels(o);
    assert.equal(rgba,pixels(fixed(o,value)),JSON.stringify([...identity(o),step]));
    if(value===0)assert.equal(rgba,empty);
    if(rgba!==empty)visible++;
    controlChecks++;
    rendered.push(rgba);
    events.push({step,map:mapValue,override:override??null,value,label,rgba});
  }
  if(item.r.kind==='stump'||item.r.kind==='firepit')samples.push({key:identity(item),events});
}
assert(visible>0);
assert(samples.some(s=>s.events[0].override===0));
assert(samples.some(s=>s.key[0]!==api.freeYard));
for(const item of activity) {
  let o=item;
  for(const [,n,change] of actions) {
    api.setMap(n);
    if(change==='reset')o=item;
    else if(change!==undefined)o=fixed(item,change);
    const value=effective(o,n), trace=marks(o);
    assert.deepEqual(trace,marks(fixed(o,value)));
    assert.equal(trace.length>0,value>0);
    markChecks++;
  }
}
// Negative controls protect against a vacuous match with a disabled brush.
api.setMap(90);
const stump=eligible.find(o=>o.parcelId===api.freeYard&&o.r.kind==='stump'&&o.r.groundDetail===0);
assert.equal(pixels(stump),empty);
assert.notEqual(pixels(stump),pixels(fixed(stump,api.automaticGround(stump))));
assert.notDeepEqual(marks(fixed(activity[0],0)),marks(fixed(activity[0],73)));
for(const f of [editor,map,sourceFile])assert.equal(opened(f.path).sha256,f.sha256);
const report={
  version:1,passed:true,reference:editor.sha256,fixture:map.sha256,module:sourceFile.sha256,
  items:items.length,levels:matrix.length,automaticChecks:matrix.flat().length,unicode,
  keys:items.map(identity),matrix,automaticDigest:sha(JSON.stringify(matrix)),controlItems:eligible.length,controlChecks,
  pixelChecks:rendered.length,visible,pixelDigest:sha(JSON.stringify(rendered)),activityItems:activity.length,
  activityChecks:markChecks,samples,negativeControls:['stump zero versus Auto','activity zero versus manual 73'],
  scope:'RRS-05 model, isolated card handlers, verge RGBA and activity brush arguments. No mounted candidate UI.'
};
writeNew(destination,report);
console.log('PASS',report.automaticChecks,'automatic values,',controlChecks,'card and RGBA pairs,',markChecks,'activity brush pairs');
