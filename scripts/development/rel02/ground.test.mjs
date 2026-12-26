import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepare} from './ground.mjs';
import {nwPrepareTerrainBands} from '../../../src/native/engine/world-geometry.js';
import {nwCreateStructureMeter} from '../../../src/native/engine/world-structure.js';
const rect=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]];
function cell(x,y,u,v,h,support='ground'){
 const [a,b,c,d]=rect(x,y,u,v).map(([p,q])=>[p,q,h(p,q)]);
 return [[a,b,c],[a,c,d]].map(vertices=>({vertices,support}));
}
function grid(xs,ys,h){
 return xs.slice(1).flatMap((u,i)=>ys.slice(1).flatMap((v,j)=>cell(xs[i],ys[j],u,v,h)));
}
const reverse=rows=>rows.toReversed().map(t=>({...t,vertices:t.vertices.toReversed()}));
const tent=(x,y)=>Math.max(0,2-2*Math.max(Math.abs(x-5),Math.abs(y-5)));
function peak(cx,cy,r,h){
 const base=rect(cx-r,cy-r,cx+r,cy+r).map(p=>[...p,0]);
 return base.map((p,i)=>({support:'ground',vertices:[p,base[(i+1)%4],[cx,cy,h]]}));
}
test('nested native shelves, negative heights and both rim sides match on 1,089 points',()=>{
 const id=i=>'e:'+'a'.repeat(32)+':'+i;
 function band(i,a,b,parentId,deltaMm){
  return {id:id(i),kind:'terrainBand',origin:'authored',geometry:{kind:'area',z:0,
   polygons:[{outer:rect(a,a,b,b).map(([x,y])=>({x,y})),holes:[]}]},
   payload:{name:'Shelf',deltaMm,parentId}};
 }
 const native=nwPrepareTerrainBands([band(1,2,6,null,12001),band(2,3,5,id(1),-15251)],nwCreateStructureMeter());
 const limits=[0,2,3,5,6,8],patches=[];
 for(const [i,u] of limits.slice(1).entries())for(const [j,v] of limits.slice(1).entries()){
  const level=Math.min(i,j,4-i,4-j);
  patches.push(...cell(limits[i],limits[j],u,v,()=>[0,12.001,-3.25][level],level?id(level):'base'));
 }
 const m=prepare(patches);
 for(let i=0;i<=32;i++)for(let j=0;j<=32;j++){
  const x=i/4,y=j/4,p=native.surface({x,y}),q=m.point([x,y]);
  assert.equal(q.kind,p.kind);
  const expected=p.kind==='surface'?[[p.bandId??'base',p.heightMm]]:
   [[p.parentId??'base',p.parentHeightMm],[p.bandId,p.bandHeightMm]];
  assert.deepEqual(q.sides.map(s=>[s.support,s.heightMm]).sort(),expected.sort());
 }
});
test('one-sided slopes, peak inside footprint, clipped extrema and reversed ordering',()=>{
 const rows=peak(5,5,1,2),m=prepare(rows),b=prepare(reverse(rows));
 const at=m.point([5,5]);
 assert.equal(at.kind,'crease');assert.equal(at.sides.length,4);
 for(let i=0;i<=20;i++)for(let j=0;j<=20;j++){
  const p=[4+i/10,4+j/10],hit=m.point(p);
  assert.deepEqual(hit,b.point(p));
  assert.ok(hit.sides.length);
  for(const s of hit.sides)assert.equal(s.heightMm,Math.round(tent(...p)*1000)||0);
 }
 const box=rect(4.25,4.25,5.75,5.75);
 const f=m.footprint(box);
 assert.deepEqual([f.minMm,f.maxMm],[500,2000]);
 assert.deepEqual(f,b.footprint(box.toReversed()));
 assert.equal(m.footprint(rect(4,4,4.5,6)).maxMm,1000);
});
test('cliff through a corner, touching the rim, and continuous split support',()=>{
 const left=cell(0,0,5,10,()=>4,'left');
 const build=z=>prepare([...left,...cell(5,0,10,10,()=>z,'right')]);
 const m=build(-6),box=[[3,2],[5.1,4],[3,6]];
 assert.deepEqual(m.footprint(box),{minMm:-6000,maxMm:4000,supports:['left','right'],cliff:true});
 const touch=m.footprint(rect(3,2,5,6));
 assert.equal(touch.cliff,true);assert.equal(touch.minMm,4000);
 assert.equal(m.route([[2,2],[8,2]],1).cliff,true);
 assert.deepEqual(build(4).footprint(box),{minMm:4000,maxMm:4000,supports:['left','right'],cliff:false});
});
test('level endpoints conceal 200% longitudinal grade',()=>{
 const m=prepare(grid([0,4,5,6,8],[0,4],x=>Math.max(0,2-2*Math.abs(5-x))));
 const road=m.route([[0,2],[8,2]],2);
 assert.equal(Math.abs(road.grade.rise),2);assert.equal(road.bank.rise,0);
 assert.equal(m.point([0,2]).sides[0].heightMm,m.point([8,2]).sides[0].heightMm);
});
test('one road edge catches a lateral bank, the other misses it',()=>{
 const rows=grid([0,4,8],[0,2.75,4],(_,y)=>Math.max(0,y-2.75)*0.5);
 const m=prepare(rows),line=[[1,2],[7,2]];
 assert.equal(m.route(line,1).bank.rise,0);
 const wide=m.route(line,2);
 assert.equal(wide.bank.rise,0.5);assert.equal(wide.grade.rise,0);
 assert.equal(wide.sections[0].maxMm,125);
 assert.deepEqual(prepare(reverse(rows)).route(line,2),wide);
});
test('bevel outside a bend covers terrain missed by both straight sections',()=>{
 const rows=grid([0,5,5.25,5.5,10],[0,4.5,4.75,5,10],(x,y)=>x===5.25&&y===4.75?1:0);
 const m=prepare(rows);
 const [a,b,c]=[[1,5],[5,5],[5,9]];
 for(const pair of [[a,b],[b,c]])assert.equal(m.route(pair,2).grade.rise,0);
 assert.equal(Math.abs(m.route([a,b,c],2).grade.rise),4);
});
test('oblique plane, two tiles and rebuilds agree across a shared edge',()=>{
 const h=(x,y)=>0.25*x-0.125*y-2;
 const a=cell(0,0,4,8,h),b=cell(4,0,8,8,h);
 const left=prepare(a),right=prepare(b),all=prepare([...a,...b]);
 for(let i=0;i<=80;i++){
  const p=[4,i/10];
  assert.deepEqual(left.point(p),right.point(p));assert.deepEqual(all.point(p),left.point(p));
 }
 const route=[[1,1],[7,7]],r=all.route(route,1);
 assert.ok(Math.abs(r.grade.rise-0.125/Math.sqrt(2))<1e-12);
 assert.ok(Math.abs(r.bank.rise+0.375/Math.sqrt(2))<1e-12);
 const old=all.point([4,4]);
 a[0].vertices[0][2]=999;
 assert.deepEqual(all.point([4,4]),old);
 assert.deepEqual(prepare(cell(0,0,8,8,h)).point([4,4]),old);
});
test('reject unsupported geometry and partial coverage instead of assuming flat',()=>{
 const rows=cell(0,0,1,1,()=>0),m=prepare(rows);
 assert.equal(m.point([2,2]).kind,'outside');
 assert.throws(()=>prepare([...rows,rows[0]]),/overlap/);
 assert.throws(()=>m.footprint(rect(-1,0,1,1)),/incomplete/);
 assert.throws(()=>m.footprint([[0,0],[1,0],[0.5,0.5],[1,1],[0,1]]),/convex/);
 assert.throws(()=>m.route([[0,0],[0,0]],1),/invalid/);
});
test('decimal inclines do not create false creases or disagree at half-mm ties',()=>{
 const h=(x,y)=>0.1*x+0.17*y+2.15;
 const a=cell(0,0,4,8,h),b=cell(4,0,8,8,h);
 const m=prepare([...a,...b]),left=prepare(a),right=prepare(b);
 assert.deepEqual(m.point([2,4]),{kind:'surface',sides:[{support:'ground',heightMm:3030,dx:0.1,dy:0.17}]});
 for(let i=0;i<80;i++){
  const p=[4,(i+0.5)/10];
  assert.deepEqual(left.point(p),right.point(p));
  assert.equal(m.point(p).kind,'surface');
  assert.equal(m.point(p).sides[0].heightMm,2559+17*i);
 }
});
