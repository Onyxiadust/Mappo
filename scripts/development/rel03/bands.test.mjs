import test from 'node:test';
import assert from 'node:assert/strict';
import {terrain} from './bands.mjs';
import {nwPrepareTerrainBands} from '../../../src/native/engine/world-geometry.js';
import {nwCreateStructureMeter} from '../../../src/native/engine/world-structure.js';
const id=n=>'e:'+'b'.repeat(32)+':'+n;
const ring=pts=>pts.map(([x,y])=>({x,y}));
const outer=ring([[0,0],[3,0],[7,0],[7,3],[3,3],[3,7],[0,7]]);
const inner=ring([[1,1],[2,1],[2,2],[1,2]]);
const rows=[[id(1),null,11001,outer],[id(2),id(1),-14001,inner]];
function reference(input){
 return nwPrepareTerrainBands(input.map(([id,parentId,deltaMm,outer])=>({id,kind:'terrainBand',origin:'authored',
  payload:{name:'Band',parentId,deltaMm},geometry:{kind:'area',z:0,polygons:[{outer,holes:[]}]}})),nwCreateStructureMeter());
}
test('concave L, collinear edge, nested depression, permuted start, winding and IDs',()=>{
 const native=reference(rows);
 for(const input of [rows,rows.toReversed().map(([id,p,h,r])=>[id,p,h,r.slice(2).concat(r.slice(0,2)).reverse()])]){
  const m=terrain(input);
  for(let x=-1;x<=8;x+=0.25)for(let y=-1;y<=8;y+=0.25)assert.deepEqual(m.surface({x,y}),native.surface({x,y}));
 }
});
test('near a slanted rim, one representable step distinguishes inside and outside',()=>{
 const r=[[id(1),null,1000,ring([[0,0],[4,0],[0,4]])]];
 const m=terrain(r),native=reference(r);
 for(const [y,expected] of [[2-Number.EPSILON,id(1)],[2,null],[2+2*Number.EPSILON,null]]){
  const p={x:2,y},q=m.surface(p);
  assert.deepEqual(q,native.surface(p));
  if(y===2)assert.equal(q.kind,'cliff');
  else assert.equal(q.bandId,expected);
 }
});
test('cache reuse respects ancestor elevation and distinct support identity',()=>{
 const cache=new Map(),p={x:1.5,y:1.5},rim={x:1,y:1};
 const old=terrain(rows,cache),next=structuredClone(rows);
 next[0][2]+=5000;
 const changed=terrain(next,cache);
 assert.equal(old.surface(p).heightMm,-3000);
 assert.equal(changed.surface(p).heightMm,2000);
 assert.deepEqual(changed.surface(rim),reference(next).surface(rim));
 next[1][0]=id(3);
 assert.equal(terrain(next,cache).surface(p).bandId,id(3));
 assert.equal(changed.surface(p).bandId,id(2));
});
test('reject missing or cyclic ancestry',()=>{
 assert.throws(()=>terrain(rows.slice(1)),/missing parent/);
 assert.throws(()=>terrain([[id(1),id(1),10,outer]]),/cycle/);
});
