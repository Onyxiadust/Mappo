import assert from 'node:assert/strict';
import test from 'node:test';
import {nwCreateAppearanceAdmission,nwEncodeNativeDocument,nwDecodeNativeDocument} from '../../src/native/engine/world-archive.js';
import {nwEmptyProject,nwCreateStructureMeter} from '../../src/native/engine/world-structure.js';
import {nwEmptyCanvas,NW_CANVAS_DOMAIN} from '../../src/native/engine/world-canvas.js';

function fixture(){
 const ns='b'.repeat(32),project=nwEmptyProject('a'.repeat(32),ns,'Rock "castle" 🏰 王国 \\');
 project.world.entities=[2,1].map(x=>({id:'e:'+ns+':'+x,kind:'junction',origin:'authored',geometry:{kind:'point',position:{x,y:1.5,z:0}},payload:{}}));
 project.world.allocation.namespaces[0].highWater=2;
 return {format:'mappo-project',formatVersion:4,documentId:'d:'+'c'.repeat(32),appVersion:'0.4.0-dev',
  createdAt:'2026-12-25T00:00:00.000Z',savedAt:'2026-12-25T00:01:00.000Z',requiredDomains:[NW_CANVAS_DOMAIN],
  project,canvas:{...nwEmptyCanvas(),defaults:{lighting:{shadows:false,intensity:0.25}}}};
}
function frozen(value){
 if(value&&typeof value==='object'){for(const v of Object.values(value))frozen(v);Object.freeze(value);}
 return value;
}
function compare(admit,document){
 const meter=nwCreateStructureMeter(),result=admit(document,meter);
 const bytes=nwEncodeNativeDocument(document),parsed=JSON.parse(new TextDecoder().decode(bytes));
 let nodes=0,maxDepth=0;
 function visit(value,depth){
  nodes++;maxDepth=Math.max(maxDepth,depth);
  if(value&&typeof value==='object')for(const v of Object.values(value))visit(v,depth+1);
 }
 visit(parsed,0);
 assert.equal(result.byteLength,bytes.byteLength);
 assert.equal(result.nodes,nodes);
 assert.equal(result.maxDepth,maxDepth);
 assert.deepEqual(result.checkedCanvas.state,parsed.canvas);
 assert.deepEqual(nwEncodeNativeDocument(nwDecodeNativeDocument(bytes).document),bytes);
 return meter.snapshot().spent;
}
test('cold and reused bounds match the writer for unordered records, UTF-8, escaping and separate sections',()=>{
 const d=fixture(),admit=nwCreateAppearanceAdmission();
 frozen(d.project);
 const cold=compare(admit,d),warm=compare(admit,d);
 assert.ok(warm<cold);
 assert.equal(compare(nwCreateAppearanceAdmission(),d),cold);
 assert.equal(compare(admit,{...d,project:frozen(structuredClone(d.project))}),cold);
 d.canvas.defaults.lighting={intensity:1,shadows:true,directionDegrees:17.123456789};
 d.workspace={schemaVersion:2,view:{camera:{x:12.25,y:1.2345678901234567,zoom:2},fitOnLoad:false}};
 compare(admit,d);
 const project=structuredClone(d.project);
 project.world.allocation.namespaces[0].highWater=123456;
 compare(admit,{...d,project:frozen(project)});
});
test('a shallow freeze cannot entitle a changed child to the old measurement',()=>{
 const d=fixture(),admit=nwCreateAppearanceAdmission();
 Object.freeze(d.project);
 const first=compare(admit,d);
 assert.equal(compare(admit,d),first);
 d.project.world.name='A bigger city 海 🏰 🏰 🏰';
 compare(admit,d);
 d.project.world.entities[0].id=d.project.world.entities[1].id;
 assert.throws(()=>admit(d,nwCreateStructureMeter()),/duplicate/i);
});
test('a hit still validates the envelope, domains, canvas and work before admission',()=>{
 const d=fixture(),admit=nwCreateAppearanceAdmission();
 frozen(d.project);
 const cold=compare(admit,d),warm=compare(admit,d);
 for(const bad of [{byteLength:0},{requiredDomains:[]},{canvas:nwEmptyCanvas()},{canvas:{...d.canvas,defaults:{lighting:{intensity:9}}}}]){
  assert.throws(()=>admit({...d,...bad},nwCreateStructureMeter()));
 }
 const bad=structuredClone(d);
 bad.project.world.allocation.namespaces[0].highWater=0;
 assert.throws(()=>admit(frozen(bad),nwCreateStructureMeter()));
 assert.throws(()=>admit(d,nwCreateStructureMeter(warm-1)),/work exhausted/);
 assert.equal(compare(admit,d),warm);
 const retry=nwCreateAppearanceAdmission();
 assert.throws(()=>retry(d,nwCreateStructureMeter(cold-1)),/work exhausted/);
 assert.equal(compare(retry,d),cold);
});
