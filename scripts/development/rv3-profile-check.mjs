// Compare captured NDJSON runs. Additional profiles can be subsets of the control.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const [control,...files]=process.argv.slice(2);
assert(control&&files.length);
function load(file,mode){
 const rows=new Map();
 for(const line of readFileSync(file,'utf8').trim().split('\n')){
  const r=JSON.parse(line),id=r.name+'/'+r.label;
  assert.equal(r.mode,mode);
  assert(!rows.has(id),id);
  rows.set(id,r);
 }
 return rows;
}
const base=load(control,'control');
for(const [i,file] of files.entries()){
 const data=load(file,'profile');
 if(!i)assert.deepEqual([...data.keys()].sort(),[...base.keys()].sort());
 for(const [id,r] of data){
  const b=base.get(id);
  for(const key of ['html','digest','bytes','buildings'])assert.equal(r[key],b[key],id+' '+key);
  const {rows,remainder}=r.timing;
  assert(rows.nwValidateGeometry&&rows.admit);
  let sum=remainder;
  for(const v of Object.values(rows)){
   const edges=Object.values(v.parents);
   assert.equal(edges.reduce((n,e)=>n+e.calls,0),v.calls);
   assert(Math.abs(edges.reduce((n,e)=>n+e.ms,0)-v.total)<0.001);
   assert(v.self>=0&&v.self<=v.total&&v.throws<=v.calls);
   sum+=v.self;
  }
  assert(remainder>=0&&Math.abs(sum-r.ms)<0.001);
  const self=k=>rows[k]?.self??0;
  const validation=self('nwValidateGeometry')+self('nwValidateRelationships')+self('nwValidateStructure');
  console.log(JSON.stringify({run:i+1,id,controlMs:b.ms,profileMs:r.ms,validation,search:self('search'),
   archive:self('nwArchiveWrite')+self('nwArchiveParse'),scatter:self('nwEvaluateScatter'),remainder}));
 }
}
