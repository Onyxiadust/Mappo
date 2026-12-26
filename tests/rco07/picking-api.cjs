// Local test seam for trusted, digest-checked editor files. The application
// factory keeps its own initialization order, dependencies and lexical scope.
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {opened,parseJS,reference,script}=require('../rco01/common.cjs');

function load(input){
 const {source}=script(input.bytes.toString());
 const tree=parseJS(source);
 assert.equal(tree.body.length,1);
 const outer=tree.body[0].expression.callee.body.body;
 assert.equal(outer[0].directive,'use strict');
 function one(body,name){
  const found=body.filter(n=>(n.id||n.declarations?.[0]?.id)?.name===name);
  assert.equal(found.length,1,'Expected exactly one '+name);
  return found[0];
 }
 let body=outer,end=body.at(-1),tail='';
 if(input.sha256===reference){
  assert.equal(end.expression.callee.name,'nwMountPreview');
 }else{
  const unit=one(outer,'__unit0');
  body=unit.declarations[0].init.callee.body.body;
  end=body.at(-1);
  assert.equal(end.type,'ReturnStatement');
  assert(end.argument.properties.some(p=>p.key.name==='nwMountPreview'));
  tail=source.slice(end.end,unit.end)+'\nreturn __unit0;';
 }
 const mount=one(body,'nwMountPreview').body.body;
 function locals(...names){
  return names.map(name=>{
   const n=one(mount,name);
   return source.slice(n.start,n.end);
  }).join('\n');
 }
 const lookups=locals('selectionLookups','lookupForView','editorAuthority','editorInspection','gripLookups','handlePlan');
 const actions=locals('layerPlan','adminAllowed','settlementPicking','selectionHits','queueHover','clearHover','updateHover');
 const template=opened(join(__dirname,'picking-panel.js')).bytes.toString();
 assert.equal(template.split('/* editor actions */').length,2);
 const panel=template.replace('/* editor actions */',()=>actions);
 const expose=lookups+'\n'+panel+'\nreturn {'+[
  'nwCreateEditorHost','decoratedWorld','window:nwPickWindow','pick:nwPickNativeCandidates',
  'edge:nwSettlementEdgeHits','nwPickExtents','nwNextOverlap','nwContextSelection',
  'nwCreateStructureMeter','nwCreateAuthority','nwInspectEntity','nwBoundaryHandleLayout',
  'editorInspection','editorAuthority','lookupForView','handlePlan','selectionPanel',
  'nwPngScene','nwScatterPresentation','nwScatterDisplay','nwScatterPick','nwWoodSets','r20CrownRadius'
 ].join(',')+'};\n';
 return new Function(source.slice(outer[0].start,end.start)+expose+tail)();
}
module.exports={load};
