import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {functionalAssets2kInput} from './royal-functional-assets-2k.mjs';
import {waters2kInputs,WATERS_2K_ACTIONS} from './royal-waters-2k-browser.mjs';
import {rs05Illustrated} from './royal-stewardship-rs05-city.mjs';
import {buildUnitedCityDocument} from './royal-connected-fixture.mjs';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';
import {NW_WATERS_DOMAIN} from '../../src/native/waters/water-document.js';

export const hash=x=>createHash('sha256').update(typeof x==='string'||Buffer.isBuffer(x)?x:JSON.stringify(x)).digest('hex');
export const lake=k=>{
 const x=90000+20*k,y=90000;
 return [{x,y},{x:x+10,y},{x:x+10,y:y+10},{x,y:y+10}];
};
export function distant(document,n){
 const d=structuredClone(document),w=d.project.world,a=w.allocation.namespaces[0];
 if(n){d.formatVersion=2;d.requiredDomains=[NW_WATERS_DOMAIN];}
 for(let k=0;k<n;k++)w.entities.push({id:'e:'+a.namespace+':'+(++a.highWater),kind:'waterBody',origin:'authored',
  geometry:{kind:'area',z:0,polygons:[{outer:lake(k),holes:[]}]},payload:{waterKind:'lake',name:'Lake'}});
 return d;
}
export function loadScene(dir,name){
 const record=JSON.parse(readFileSync(resolve(dir,'fixtures.json')))[name];
 const bytes=readFileSync(resolve(dir,name+'.json'));
 assert.equal(hash(bytes),record.sha256);assert.equal(hash(record.actions),record.actionSha256);
 return {record,bytes};
}
export function freeze(dir){
 mkdirSync(dir,{recursive:true});
 const records={};
 function add(name,doc,actions){
  const bytes=Buffer.from(JSON.stringify(doc)),w=doc.project.world;
  const counts=Object.fromEntries(['building','road','waterBody','bridgeSpan','imageResource'].map(k=>[k,w.entities.filter(e=>e.kind===k).length]));
  const h=nwCreateEditorHost();h.open(bytes);
  assert.equal(counts.building,2048);
  const record={sha256:hash(bytes),bytes:bytes.length,counts:{...counts,entities:w.entities.length,relations:w.relations.length,
   served:w.entities.filter(e=>e.kind==='building'&&e.payload.functionalClass==='access-required').length},
   camera:doc.workspace.view.camera,actions,actionSha256:hash(actions)};
  records[name]=record;writeFileSync(resolve(dir,name+'.json'),bytes);
 }
 const sparse=functionalAssets2kInput('sparse'),s=sparse.document.project.world;
 const {requests}=buildUnitedCityDocument(256,{columns:16,capacityAudit:true});
 add('sparse',sparse.document,[
  ['previewCoordinated',{...requests.move,allowReconstruction:false}],
  ['previewReplication',requests.copy],['previewRoad',requests.split],
  ['previewRotation',{operation:'rotate',targetIds:[s.entities.find(e=>e.kind==='parcel').id],angleDegrees:90}]]);
 const f=waters2kInputs(),d=f.document;
 const target=d.project.world.entities.filter(x=>x.kind==='building').at(-1);
 add('connected',d,[{targetId:target.id,dx:0,dy:1,allowClearance:false,allowReconstruction:false},
  {targetId:f.buildingId,dx:.1,dy:0,allowClearance:false,allowReconstruction:false},...WATERS_2K_ACTIONS]);
 const art=rs05Illustrated(),a=JSON.parse(art.bytes);
 a.workspace.view.camera={x:13,y:12,zoom:4};
 const journey=[art.roofId,'fit','wheel','local','hit','save','reopen'];
 add('citywide',a,journey);
 // Isolate regional art from citywide overrides. Preserve all resources,
 // bindings on the region, ground paint, geometry, imagery and scatter.
 a.palette.city=[];
 add('illustrated',a,journey);
 const roof=a.project.world.entities.find(e=>e.id===art.roofId);
 delete roof.payload.imagePlacement.warp;
 a.requiredDomains=a.requiredDomains.filter(k=>k!=='mappo.image-warp/1');
 add('flat',a,journey);
 writeFileSync(resolve(dir,'fixtures.json'),JSON.stringify(records,null,2)+'\n');
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)freeze(process.argv[2]);
