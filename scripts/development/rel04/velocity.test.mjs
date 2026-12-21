import {test} from 'node:test';
import assert from 'node:assert/strict';
import {session,indexedMesh} from './velocity.mjs';
import {terrain} from '../rel03/bands.mjs';
import {prepare} from '../rel02/ground.mjs';
const rect=(x,y,w)=>[[x,y],[x+w,y],[x+w,y+w],[x,y+w]];
const ring=(...args)=>rect(...args).map(([x,y])=>({x,y}));
const rows=[['a',null,3000,ring(0,0,8)],['b','a',-2000,ring(2,2,2)],['c',null,500,ring(10,0,2)]];
test('height edits reuse outlines, invalidate descendants, rims and keep distant answers',()=>{
 const edit=session(),m=edit(rows);
 const pts=[{x:3,y:3},{x:2,y:3},{x:0,y:1},{x:11,y:1},{x:20,y:20}];
 pts.forEach(p=>m.surface(p));
 const next=structuredClone(rows);next[0][2]+=300;
 const n=edit(next);
 assert.deepEqual(n.stats(),{hits:0,misses:0,carried:2,entries:2,built:0,reused:3});
 next[0][3][0].x=100;
 assert.equal(n.surface(pts[0]).heightMm,1300);
 assert.equal(n.surface(pts[1]).parentHeightMm,3300);
 assert.equal(m.surface(pts[0]).heightMm,1000);
 assert.throws(()=>{n.surface(pts[0]).heightMm=9;},TypeError);
 assert.throws(()=>edit([rows[1]]),/missing/);
 assert.equal(edit(rows).surface(pts[0]).heightMm,1000);
});
test('moving, deleting, renaming and adding bands invalidates both old and new extents',()=>{
 const edit=session(),moved=structuredClone(rows);
 moved[2][3]=ring(20,0,2);
 const rename=structuredClone(moved);rename[2][0]='d';
 for(const input of [rows,moved,rename,[],rows]){
  const ref=terrain(input),m=edit(input);
  if(input===moved)assert.equal(m.stats().built,1);
  for(let x=0;x<24;x+=0.5)for(let y=0;y<9;y++)assert.deepEqual(m.surface({x,y}),ref.surface({x,y}));
 }
});
test('bounded eviction and disabled caching preserve answers',()=>{
 for(const size of [0,1,4]){
  const m=session(size)(rows),ref=terrain(rows);
  for(let i=0;i<64;i++){
   const p={x:i%14,y:3};
   assert.deepEqual(m.surface(p),ref.surface(p));
   assert(m.stats().entries<=size);
  }
 }
});
test('inclined planes keep point, footprint and swept bend results in canonical order',()=>{
 const faces=[];
 for(let x=0;x<8;x++)for(let y=0;y<8;y++){
  const [a,b,c,d]=rect(x,y,1).map(([u,v])=>[u,v,(u*v)%5+u/7+(u===4&&x===4?2:0)]);
  for(const vertices of [[a,b,c],[a,c,d]])faces.push({vertices,support:'hill'});
 }
 const old=prepare(faces),fast=indexedMesh(faces.toReversed());
 for(let i=0;i<80;i++){
  const p=[i/10,((i*19)%80)/10];
  assert.deepEqual(fast.point(p),old.point(p));
 }
 for(const x of [1,3,4,5.3]){
  const p=rect(x,1.5,1);
  assert.deepEqual(fast.footprint(p),old.footprint(p));
 }
 const line=[[1,1],[6,3],[5,7]];
 assert.deepEqual(fast.route(line,0.6),old.route(line,0.6));
 assert.throws(()=>indexedMesh([...faces,faces[0]]),/overlap/);
 assert.throws(()=>fast.footprint(rect(-1,1,2)),/incomplete/);
});
test('thin shapes retain epsilon-sensitive edge contacts',()=>{
 const faces=[{support:'s',vertices:[[0,0,0],[0.001,0,0],[0,0.001,0]]}];
 const m=indexedMesh(faces),ref=prepare(faces);
 for(const x of [-1e-7,-1e-6,-1.1e-6])assert.deepEqual(m.point([x,0]),ref.point([x,0]));
});
