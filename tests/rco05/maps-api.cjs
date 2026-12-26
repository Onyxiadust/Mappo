// Test adapter for two trusted project builds. Expose the live lexical
// bindings in memory. Leave the artifact, saved rows and all callers intact.
const assert=require('node:assert/strict');
const {createCanvas,Canvas,Path2D,DOMMatrix,ImageData}=require('@napi-rs/canvas');
const {script,parseJS}=require('../rco01/common.cjs');
const survey=require('../rco04/compare-cache.cjs');
const catalog=require('../rco04/compare-catalog.cjs');

function inspect(input,profile){
  const {source}=script(input.bytes.toString('utf8'));
  const tree=parseJS(source);
  assert.equal(tree.body.length,1);
  const wrapper=tree.body[0].expression.callee.body.body;
  assert.equal(wrapper[0].directive,'use strict');
  const names=[...new Set([...survey.names,...catalog.names,'nwCreateEditorHost','nwPngScene',
    'decorCategoryLabels','decorCategoryHelp','decorAliases',
    'nwScatterPresentation','yardUpdate','yardSurveyKey','nwWoodSets','r20CrownRadius',
    'nwStillBase','vergeSizes','drawVerge','r19Activity','r19Kinds'])];
  const ground=profile?
    'automaticGround(o){return automaticGround(o.parcelId,o.index,o.r.kind,vergeDensity)},itemGroundDetail':
    'automaticGround,itemGroundDetail(o,r=o.r){return r.groundDetail??automaticGround(o)}';
  const expose='return {'+names.join(',')+','+ground+',setDetail(n){vergeDensity=n},setCoverage(n){countryCoverage=n}};';
  let run;
  if(profile){
    // Keep imports and startup initializers of the source graph. Stop at the
    // actual app factory return, before its public endpoint or editor mount.
    const unit=wrapper.find(n=>n.declarations?.[0]?.id.name==='__unit0');
    const factory=unit.declarations[0].init;
    const end=factory.callee.body.body.at(-1);
    assert.equal(end.type,'ReturnStatement');
    assert(end.argument.properties.some(p=>p.key.name==='nwMountPreview'));
    run=source.slice(wrapper[0].start,end.start)+expose+source.slice(end.end,unit.end)+'\nreturn __unit0;';
  } else {
    const last=wrapper.at(-1);
    assert.equal(last.expression.callee.name,'nwMountPreview');
    run=source.slice(wrapper[0].start,last.start)+expose;
  }
  const evaluate=new Function('document','Path2D','DOMMatrix','ImageData','OffscreenCanvas',run);
  return evaluate({createElement:()=>createCanvas(1,1)},Path2D,DOMMatrix,ImageData,Canvas);
}
module.exports={inspect};
