// Independent structural comparison of two trusted editors. The history
// reader, compiler, profile resolver and build receipts are not loaded.
const assert=require('node:assert/strict');
const {join}=require('node:path');
const acorn=require('internal/deps/acorn/acorn/dist/acorn');
const walk=require('internal/deps/acorn/acorn-walk/dist/walk');
const {base,opened,script,parseJS,reference,sha,writeNew}=require('../rco01/common.cjs');
const [file,preview,expected,out]=process.argv.slice(2);
assert.equal(process.argv.length,6,'structure.cjs RRS-05.html private.html expected-sha256 new.json');
const original=opened(file),direct=opened(preview);
assert.equal(original.sha256,reference);
assert.equal(direct.sha256,expected);
assert.notEqual(expected,reference);
const digest=value=>sha(JSON.stringify(value));
function ast(node){
  return sha(JSON.stringify(node,(k,v)=>['start','end','raw'].includes(k)?undefined:
    typeof v==='bigint'?v.toString()+'n':v));
}
function get(input){
  const {source,shell}=script(input.bytes.toString('utf8'));
  const program=parseJS(source);
  assert.equal(program.body.length,1);
  const run=program.body[0].expression;
  assert.equal(run.type,'CallExpression');
  assert.equal(run.arguments.length,0);
  const body=run.callee.body.body;
  assert.equal(body[0].directive,'use strict');
  return {source,shell:sha(shell),body};
}
const before=get(original),after=get(direct);
assert.equal(before.shell,after.shell);
assert(!after.source.includes('__rco02'));
assert.equal(after.body.length,3);
function unit(n){
  const statement=after.body[n+1];
  assert.equal(statement.kind,'const');
  assert.equal(statement.declarations.length,1);
  const {id,init}=statement.declarations[0];
  assert.equal(id.name,'__unit'+n);
  assert.equal(init.type,'CallExpression');
  assert.equal(init.callee.type,'FunctionExpression');
  const list=init.callee.body.body;
  assert.equal(list.at(-1).type,'ReturnStatement');
  return {list,params:init.callee.params,args:init.arguments};
}
const app=unit(0),entry=unit(1);
assert.deepEqual([app.params.length,app.args.length],[0,0]);
assert.equal(entry.list.length,2);
assert.equal(entry.params.length,1);
assert.deepEqual(entry.params[0].properties.map(p=>[p.key.name,p.value.name]),[['nwMountPreview','nwMountPreview']]);
assert.deepEqual(entry.args.map(a=>a.name),['__unit0']);
assert.equal(ast(entry.list[0]),ast(before.body.at(-1)));
assert.equal(entry.list[0].expression.callee.name,'nwMountPreview');
assert.equal(entry.list[1].argument.properties.length,0);
assert(app.list.at(-1).argument.properties.every(p=>p.shorthand));
assert.equal(app.list.at(-1).argument.properties.filter(p=>p.key.name==='nwMountPreview').length,1);
const earlier=before.body.slice(1,-1),current=app.list.slice(0,-1);
function name(n){
  if(n.type==='ForOfStatement'){
    const names=p=>p?.elements?p.elements.flatMap(names):[p?.name];
    return '@each:'+names(n.left.declarations?.[0]?.id).join(',');
  }
  const e=n.expression;
  if(e?.callee?.name==='localRange'&&e.arguments[0].value!=='weathering')return '@localRange:'+e.arguments[0].value;
  if(e?.callee?.name)return '@'+e.callee.name;
  if(e?.left){
    if(e.left.object?.name)return '@'+e.left.object.name+'.'+e.left.property.name;
    return '@'+(e.left.name??e.left.property?.name);
  }
  return n.id?.name??n.declarations?.[0]?.id.name??n.type;
}
function find(list,key){
  const hits=list.filter(n=>name(n)===key);
  assert.equal(hits.length,1,key);
  return hits[0];
}
const body=(list,key)=>find(list,key).body.body;
function scope(list,owner){
  if(!owner)return list;
  const nodes=[];
  function visit(n){
    nodes.push(n);
    if(['BlockStatement','TryStatement','IfStatement','CatchClause'].includes(n.type)){
      if(Array.isArray(n.body))n.body.forEach(visit);
      else for(const k of ['body','block','handler','finalizer','consequent','alternate'])if(n[k])visit(n[k]);
    }
  }
  body(list,owner).forEach(visit);
  return nodes;
}

const root=join(base,'src/consolidation/landscape');
const profile=opened(join(root,'profile.json'));
assert.equal(profile.sha256,'a6ffc6a82c6c691a9e2de05b99476c307554864d6464981eca95b96eb11fc042');
const owners=JSON.parse(profile.bytes),sources=[],records=[];
for(const owner of owners){
  const slots=[...owner.provide,...owner.declare.flatMap(d=>d.add)];
  const given=new Set();
  for(const path of owner.modules){
    const input=opened(join(root,path));
    sources.push(input);
    const text=input.bytes.toString('utf8');
    const module=acorn.parse(text,{ecmaVersion:'latest',sourceType:'module'});
    for(const declaration of module.body){
      if(declaration.type==='ImportDeclaration')continue;
      const n=declaration.declaration??declaration;
      const key=name(n);
      const id=slots.find(s=>s.split('/').at(-1)===key);
      assert(id&&!given.has(id),path+' '+key);
      given.add(id);
      const parent=id.includes('/')?id.split('/')[0]:null;
      const live=find(scope(current,parent),key);
      const sourceText=text.slice(n.start,n.end);
      assert.equal(sha(sourceText),sha(after.source.slice(live.start,live.end)),id+' emitted source');
      assert.equal(ast(n),ast(live),id+' emitted AST');
      const prior=scope(earlier,parent).filter(r=>name(r)===key);
      assert(prior.length<=1,id+' ambiguous reference');
      const was=prior.length?ast(prior[0]):null;
      records.push({id,path,owner:owner.native,source:input.sha256,at:live.start,ast:ast(live),reference:was});
    }
  }
  assert.deepEqual([...given].sort(),slots.sort());
  for(const group of owner.declare){
    const [parent,key]=group.before.includes('/')?group.before.split('/'):[null,group.before];
    const list=scope(current,parent);
    const target=find(list,key);
    const at=list.indexOf(target);
    assert.deepEqual(list.slice(at-group.add.length,at).map(name),group.add.map(id=>id.split('/').at(-1)),group.before);
  }
}
records.sort((a,b)=>a.at-b.at);
const promoted=records.filter(r=>r.reference===r.ast);
const other=records.filter(r=>r.reference!==r.ast);
const order=digest(records.map(r=>r.id));
assert.equal(order,'ba7c3f7b2ad5833d8209ea986a9a696498565ba6a6301d33d167e34e9813b91d','landscape declaration order');
assert.equal(new Set(records.map(r=>r.id)).size,176);
assert.equal(new Set(sources.map(r=>r.path)).size,91);
assert.equal(promoted.length,142);
assert.equal(owners.length,16);
function same(a,b,why){assert.equal(ast(a),ast(b),why)}
function calls(key,names){
  const found=[];
  walk.simple(find(current,key),{CallExpression(n){
    if(names.includes(n.callee.name))found.push(n);
  }});
  const order=found.sort((a,b)=>a.start-b.start).map(n=>n.callee.name);
  assert.deepEqual(order,names,key+' lexical order');
  return order;
}
const survey=body(earlier,'surveyParcelYards');
const outside=body(survey,'outside');
const free=body(current,'placeFreeDecorations');
same(body(current,'yardClearance'),body(survey,'clear'),'clearance');
same(body(current,'placeHousehold'),body(survey,'fitGroup'),'household');
same(free.slice(0,11),outside.slice(0,11),'occupancy, order, queue and limit');
same(free.slice(11,13),outside.slice(18,20),'settlements and open ground');
same(free.slice(-5,-2),outside.slice(-5,-2),'locked and denied geometry');
same(free.at(-2).test,outside.at(-2).test,'understory gate');
for(const [key,source] of [
  ['placeFarmPlots',outside.slice(12,13)],['placeWoodlandEdges',outside.slice(13,14)],
  ['placePublicAreas',outside.slice(14,15)],['placeStreetFurniture',body(outside,'streetFurniture')],
  ['placeRoadside',body(outside,'ruralRoads')],['placeHighlands',body(outside,'growHighlands')],
  ['placeWilderness',outside.slice(22,27)],['placeUndergrowth',outside.slice(-2,-1)],
  ['placeShoreCompanions',outside.slice(-1)]
])same(body(current,key),source,key);
const placement=calls('surveyParcelYards',['reserveSavedRows','placeYards','placeFreeDecorations']);
const passes=calls('placeFreeDecorations',['placeFarmPlots','placeWoodlandEdges','placePublicAreas',
  'placeStreetFurniture','placeRoadside','placeHighlands','placeWilderness','placeUndergrowth','placeShoreCompanions']);
assert.equal(name(free.at(-1)),'@placeShoreCompanions');
const paint={
  terrain:calls('nwDrawNative',['countryPaint','rel10dDraw','r20Paint','r19Paint','nwDrawPaintLayers',
    'r19Entries','architecture','scatter','architecture']),
  editor:calls('nwRenderPresentation',['nwDrawGroundSurface','nwDrawWaterScene','r17Carrier','r19Frame','nwStillBase',
    'nwDrawNative','nwDrawScatterInstances','drawParcelYards']),
  studio:calls('nwDrawStudioScene',['r20CrownSurvey','r19Frame','nwDrawScatterInstances','drawParcelYards',
    'r17StudioProject','r17Carrier','nwDrawNative','nwDrawWaterScene']),
  yards:calls('drawParcelYards',['r17Dust','drawVerge','drawLife','drawParcelFences','paintDecorLine',
    'drawParcelGarden','drawParcelGarden','drawLife','nwDrawScatterInstances'])
};
const painters=[],joined=structuredClone(find(current,'streetPaint'));
for(const n of joined.body.body){
  const call=n.consequent?.argument;
  if(!call?.callee?.name?.match(/^paint\w+Decoration$/))continue;
  const helper=find(current,call.callee.name);
  assert.deepEqual(helper.params.map(p=>p.name),call.arguments.map(p=>p.name));
  assert(call.arguments.every(p=>p.type==='Identifier'));
  n.consequent=helper.body;
  painters.push(name(helper));
}
assert.deepEqual(painters,['paintRoadsideDecoration','paintWildDecoration','paintFortDecoration',
  'paintRoyalDecoration','paintTradeDecoration','paintFarmDecoration','paintCivicDecoration','paintDailyDecoration']);
calls('streetPaint',painters);
same(joined,find(earlier,'streetPaint'),'rejoined decoration painters');
const studio=structuredClone(body(current,'nwMountEarth'));
for(const key of ['decorationControls','groundControls']){
  const control=find(studio,key);
  const init=control.declarations[0].init;
  assert.equal(init.arguments.length,0);
  const local=init.callee.body.body;
  assert.equal(local.at(-1).type,'ReturnStatement');
  studio.splice(studio.indexOf(control),1,...local.slice(0,-1));
}
same(studio,body(earlier,'nwMountEarth'),'Studio controls and declarations');
// Ground inherits its arithmetic and override semantics from RCO-02. Check
// each consumer by substituting just the original expression in an AST copy.
const calculation=records.filter(r=>r.path==='ground-detail.js');
assert.deepEqual(calculation.map(r=>r.id),['automaticGround','resolveGroundDetail']);
assert(calculation.every(r=>r.source==='5886d78c9eb26d0096e0f65d97dc82993cbca37bd437db01469ac6f0b67e3f8b'));
const statement=code=>parseJS(code).body[0];
same(find(current,'itemGroundDetail'),statement(
  'function itemGroundDetail(item,record=item.r){return resolveGroundDetail(item.parcelId,item.index,item.r.kind,vergeDensity,record.groundDetail)}'),
  'saved detail, explicit zero and live draft');
const consumers=[];
for(const [key,expression,old] of [
  ['r19Activity','itemGroundDetail(o)','r.groundDetail??automaticGround(o)'],
  ['drawVerge','itemGroundDetail(o)','o.r.groundDetail??automaticGround(o)'],
  ['yardUI','itemGroundDetail(selected,r)','r.groundDetail??automaticGround(selected)']
]){
  const owner=key==='yardUI'?'nwMountPreview':null;
  const copy=structuredClone(find(scope(current,owner),key));
  const calls=[];
  walk.simple(copy,{CallExpression(n){if(n.callee.name==='itemGroundDetail')calls.push(n)}});
  assert.equal(calls.length,1);
  same(calls[0],statement(expression).expression,key+' detail call');
  for(const k of Object.keys(calls[0]))delete calls[0][k];
  Object.assign(calls[0],statement(old).expression);
  const prior=find(scope(earlier,owner),key);
  if(key==='yardUI'){
    const label=fn=>body(fn.declarations[0].init.callee.body.body,'detailLabel');
    same(label(copy),label(prior),'detail label and controls');
  }else same(copy,prior,key+' brush');
  consumers.push(key);
}

// The still base predates cliff stamp caching. Exclude only that later
// bookkeeping and verify all size limits, cache inputs and capture logic.
const baseline=structuredClone(find(earlier,'nwStillBase'));
const stored=baseline.body.body.find(n=>n.type==='IfStatement'&&
  n.consequent.body?.some(child=>child.type==='IfStatement'));
const hit=stored.consequent.body.find(n=>n.type==='IfStatement').consequent.body;
assert.equal(name(hit[0]),'store');
assert.equal(hit[0].declarations[0].init.callee.object.name,'nwCliffStores');
assert.equal(hit[1].test.expression.object.name,'store');
hit.splice(0,2);
same(baseline,find(current,'nwStillBase'),'still base');
same(find(body(current,'nwRenderPresentation'),'base'),statement(
  'const base=baseOwner&&!village?.draft&&!roadFinishDraft&&!mountainDraft?nwStillBase(baseOwner,scene,view,detailSpan,contrastOutlines,vergeDensity):null;'),
  'base draft guard and live map detail');

// Preserve the historical declaration sequence even where later cursor and
// performance features are still pending. Keep the full ledger of differences.
const exceptions={
  painting:['paintWildDecoration','paintRoyalDecoration','paintRoadsideDecoration','streetPaint'],
  placement:['placeStreetFurniture','placePublicAreas','placeWilderness','placeFreeDecorations',
    'placeRoadside','placeHighlands','placeUndergrowth','placeShoreCompanions'],
  settings:['automaticGround','resolveGroundDetail','itemGroundDetail','drawVerge','r19Activity',
    'nwMountPreview/yardUI','nwMountEarth/groundControls'],
  viewport:['nwStillBase','landscapePoses','drawSettledLandscape','nwRenderPresentation','nwDrawStudioScene',
    'nwMountPreview/paintScene'],
  editor:['nwMountPreview/warmRoadTiles','nwMountPreview/@warmRoadTiles','nwEditorCard','nwMountPreview/selectionCard'],
  laterRenderer:['rel10dDraw','countryPaint','nwDrawNative','drawParcelYards','nwDrawWaterScene']
};
assert.deepEqual(Object.values(exceptions).flat().sort(),other.map(r=>r.id).sort());
const names=list=>new Set(list.map(name));
const was=names(earlier),now=names(current);
const missing=earlier.filter(n=>!now.has(name(n))).map(name);
const added=current.filter(n=>!was.has(name(n))).map(name);
const a=earlier.filter(n=>now.has(name(n))),b=current.filter(n=>was.has(name(n)));
const moved=['nwStillBases','nwStillBase'];
const stable=list=>list.map(name).filter(key=>!moved.includes(key));
assert.deepEqual(stable(a),stable(b),'reordered declarations or initializers');
const restoredOrder=b.filter(n=>!moved.includes(name(n)));
restoredOrder.splice(a.indexOf(find(a,moved[0])),0,...moved.map(key=>find(b,key)));
assert.deepEqual(a.map(name),restoredOrder.map(name));
const changes=[];
for(const [i,row] of restoredOrder.entries()){
  const before=ast(a[i]),after=ast(row);
  if(before!==after)changes.push({id:name(row),before,after});
}
const inventory=digest(current.map(ast));
// Pin the full ordered AST, including retained RCO-04 declarations, all
// initializers, the example literal and the unpromoted renderer/editor paths.
assert.equal(inventory,'846b5818892385c1d74d52849a11a98574550412d5f0400978511ec8ff9cdb1d');
assert.deepEqual([earlier.length,current.length,a.length,missing.length,added.length,changes.length],
  [2603,2602,2574,29,28,26]);
const top={reference:earlier.length,candidate:current.length,ordered:a.length,identical:a.length-changes.length,
  missing,added,moved,changes,inventory};
const ground={source:calculation[0].source,consumers,pilot:false};
const normalized={placement,passes,paint,painters,studioControls:['decorationControls','groundControls'],
  reusesDailyHelper:true};
const landscape={profile:profile.sha256,owners:owners.length,modules:sources.length,providers:records.length,
  scoped:records.filter(r=>r.id.includes('/')).length,exact:promoted.length,order,exceptions,records};
for(const f of [original,direct,profile,...sources])assert.equal(opened(f.path).sha256,f.sha256,f.path);
writeNew(out,{passed:true,reference:original.sha256,candidate:direct.sha256,shell:before.shell,
  mount:'nwMountPreview',top,landscape,normalized,ground});
console.log('PASS',landscape.providers,'source declarations across',landscape.modules,'modules,',
  landscape.exact,'unchanged landscape statements,',top.identical,'unchanged top-level statements,',
  passes.length,'placement passes,',painters.length,'rejoined painters, Studio controls, ground and editor boot');
