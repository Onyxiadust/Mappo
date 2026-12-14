// Test-only copy of the maintained engine. No runtime opt-in or host override.
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {nwDecodeNativeDocument as oldDecode,nwEncodeNativeDocument as oldEncode} from '../../src/native/engine/world-archive.js';

export async function verifyTerrainHost(){
 const source=new URL('../../src/native/engine/',import.meta.url);
 const dir=await mkdtemp(join(tmpdir(),'mappo-terrain-'));
 try{
  const inventory=JSON.parse(await readFile(new URL('manifest.json',source),'utf8'));
  await writeFile(join(dir,'package.json'),'{"type":"module"}');
  for(const {name,sha256} of inventory.modules){
   assert.match(name,/^[a-z0-9-]+\.js$/);
   let body=await readFile(new URL(name,source),'utf8');
   assert.equal(createHash('sha256').update(body).digest('hex'),sha256);
   if(name==='world-structure.js'){
    assert.match(body,/export const NW_TERRAIN_ADMISSION=false;/);
    body=body.replace('NW_TERRAIN_ADMISSION=false','NW_TERRAIN_ADMISSION=true');
   }
   await writeFile(join(dir,name),body);
  }
  const load=name=>import(pathToFileURL(join(dir,name)).href);
  const {nwEmptyProject,nwCreateStructureMeter}=await load('world-structure.js');
  const {nwEncodeNativeDocument:encode,nwDecodeNativeDocument:decode}=await load('world-archive.js');
  const {nwAppearanceDocumentCapabilities:wrap,nwCreateEditorHost}=await load('preview-host.js');
  const {nwValidateGeometry}=await load('world-geometry.js');
  const w='a'.repeat(32),ns='b'.repeat(32),id=n=>'e:'+ns+':'+n;
  const project=nwEmptyProject(w,ns,'Terraces'),entities=project.world.entities;
  const d={format:'mappo-project',formatVersion:1,documentId:'d:'+'c'.repeat(32),appVersion:'0.4.0-dev',createdAt:'2026-11-30T00:00:00.000Z',savedAt:'2026-11-30T00:01:00.000Z',project};
  const flat=oldEncode(d);assert.deepEqual(encode(d),flat);
  for(const [i,deltaMm] of [25000,35000,-20000].entries()){
   const n=i+1,a=i*10,b=100-a;
   entities.push({id:id(n),kind:'terrainBand',origin:'authored',geometry:{kind:'area',z:0,polygons:[{outer:[{x:a,y:a},{x:b,y:a},{x:b,y:b},{x:a,y:b}],holes:[]}]},payload:{name:'Plateau '+n,parentId:i?id(i):null,deltaMm}});
   project.world.allocation.namespaces[0].highWater=n;
  }
  const doc=wrap(d,nwCreateStructureMeter());assert.equal(doc.formatVersion,9);assert.deepEqual(doc.requiredDomains,['mappo.terrain/1']);
  const bytes=encode(doc);assert.deepEqual(encode(decode(bytes).document),bytes);
  assert.throws(()=>oldDecode(bytes),/unsupported portable format/);
  for(const invalid of [d,{...doc,formatVersion:8},{...doc,requiredDomains:[]},{...doc,requiredDomains:['mappo.terrain/2']},{...doc,requiredDomains:['mappo.terrain/1','mappo.terrain/1']},{...doc,requiredDomains:['mappo.terrain/1','mappo.waters/1']}]){
   assert.throws(()=>encode(invalid));assert.throws(()=>decode(new TextEncoder().encode(JSON.stringify(invalid))));
  }
  for(const edit of [p=>p.world.allocation.namespaces[0].highWater=2,p=>p.world.entities[1].payload.parentId=id(3),p=>p.world.entities[2].payload.parentId=null,p=>p.world.entities[0].geometry.z=1,p=>p.world.entities[0].payload.deltaMm=0]){
   const bad=structuredClone(doc);edit(bad.project);assert.throws(()=>encode(bad));
  }
  entities.push({id:id(4),kind:'junction',origin:'authored',geometry:{kind:'point',position:{x:80,y:80,z:0}},payload:{}});
  project.world.allocation.namespaces[0].highWater=4;
  assert.throws(()=>nwValidateGeometry(project),/unoccupied/);assert.throws(()=>encode(doc),/unoccupied/);
  assert.throws(()=>decode(new TextEncoder().encode(JSON.stringify(doc))),/unoccupied/);
  entities[3].geometry.position.x=110;encode(doc);
  entities.splice(0,3);assert.throws(()=>encode(doc));const back=wrap(doc,nwCreateStructureMeter());assert.equal(back.formatVersion,1);assert.deepEqual(encode(back),oldEncode(back));
  const host=nwCreateEditorHost();host.open(flat);
  function edit(i){
   const review=host.previewLand(i);
   const effects=review.effects.map(e=>e.id);
   host.applyMove(review,effects);return effects;
  }
  const bands=decode(bytes).document.project.world.entities;
  for(const b of bands)edit({operation:'terrain-create',...b.payload,polygons:b.geometry.polygons});
  const rows=()=>host.view().document.project.world.entities;
  const height={operation:'terrain-height',targetId:id(1),deltaMm:30000};
  const review=host.previewLand(height);assert.throws(()=>host.applyMove(review,[id(1)]),/consent/i);
  assert.deepEqual(edit(height),[id(1),id(2),id(3)]);
  host.undo();assert.equal(rows()[0].payload.deltaMm,25000);host.redo();assert.equal(rows()[0].payload.deltaMm,30000);
  const move={operation:'terrain-transform',targetId:id(1),pivotX:50,pivotY:50,dx:10,dy:10,angleDegrees:90,scaleX:2,scaleY:1};
  edit(move);host.undo();host.redo();
  assert.throws(()=>edit({operation:'terrain-copy',targetId:id(1),dx:150,dy:0}),/leaf/);
  assert.throws(()=>edit({operation:'terrain-retire',targetId:id(1)}),/leaf/);
  edit({operation:'terrain-retire',targetId:id(3)});host.undo();host.redo();
  const reopened=nwCreateEditorHost();reopened.open(host.save());assert.equal(reopened.view().document.project.world.entities.length,2);
  const second=rows()[1];
  const shape=(x,y,size)=>[{outer:[{x,y},{x:x+size,y},{x:x+size,y:y+size},{x,y:y+size}],holes:[]}];
  edit({operation:'terrain-reshape',targetId:second.id,polygons:shape(35,35,10)});
  const copied=edit({operation:'terrain-copy',targetId:second.id,dx:25,dy:0});
  assert.deepEqual(copied,[id(4)]);host.undo();host.redo();
  const copyReview=host.previewLand({...height,deltaMm:40000});
  assert.throws(()=>host.applyMove({...copyReview},copyReview.effects.map(e=>e.id)),/stale/i);
  assert.throws(()=>host.applyMove(copyReview,copyReview.effects.map(e=>e.id)),/stale/i);
  const locked=decode(host.save()).document;
  locked.project.world.policies.locks.push({targetId:id(2),aspect:'geometry'});
  const guard=nwCreateEditorHost();guard.open(encode(locked));
  const before=guard.view();
  assert.throws(()=>guard.previewLand({...height,deltaMm:10}),e=>e.diagnostic.code==='AUTHORITY_RESTRICTION');
  assert.equal(guard.view(),before);
 }finally{await rm(dir,{recursive:true,force:true});}
}
