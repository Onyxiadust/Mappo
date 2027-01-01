import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyLand} from './earth.mjs';
import {prepare} from '../rel02/ground.mjs';
const rect=(x,y,w,h)=>({x,y,w,h});
const bounds=rect(-2,-2,12,10),area=rect(0,0,6,6);
const make=()=>emptyLand({bounds,entities:[]});
const run=(m,q)=>m.apply(m.preview(q));
const h=(v,x,y)=>v.point([x,y]).sides[0].heightMm;
const hill={op:'raise',area,amountMm:4000};
test('preview is detached, cancel discards it, superseded and foreign drafts fail',()=>{
 const m=make(),initial=m.current(),other=make();
 const p=m.preview(hill);
 assert.equal(h(p.view,3,3),4000);
 assert.equal(m.current(),initial);
 assert.throws(()=>other.apply(p),/stale/);
 assert.throws(()=>{p.operation.area.x=20;},TypeError);
 assert.throws(()=>{p.view.faces[5].vertices[0][2]=99;},TypeError);
 m.cancel(p);assert.throws(()=>m.apply(p),/stale/);
 assert.deepEqual(m.history(),{undo:0,redo:0,preview:false});
 const a=m.preview(hill),b=m.preview({...hill,op:'lower'});
 assert.throws(()=>m.apply(a),/stale/);
 assert.throws(()=>m.undo(),/cannot/);
 assert.deepEqual(m.apply(b).faces,b.view.faces);
 assert.equal(h(m.current(),3,3),-4000);
 assert.throws(()=>m.apply(b),/stale/);
});
test('additive hills and depressions, no leakage beyond the closed selection',()=>{
 const m=make(),first=run(m,hill),result=run(m,{...hill,op:'lower',amountMm:1250});
 assert.equal(h(first,3,3),4000);assert.equal(h(result,3,3),2750);
 for(let x=-2;x<=10;x+=0.5)for(let y=-2;y<=8;y+=0.5)
  if(x<=0||x>=6||y<=0||y>=6)assert.equal(h(result,x,y),0);
 const old=JSON.stringify(first.faces);
 assert.equal(JSON.stringify(m.undo().faces),old);
 assert.deepEqual(m.redo().faces,result.faces);
});
test('narrow valley, flat floor, adjacent plateau, slope and full-width route',()=>{
 const m=make();
 const valley=run(m,{op:'ridge',area:rect(-1,0,2,6),deltaMm:-2000});
 assert.equal(h(valley,0,3),-2000);
 assert.equal(h(valley,-0.5,3),-1000);
 assert.equal(h(valley,1,3),0);
 const v=run(m,{op:'flatten',area:rect(1,0,6,6),heightMm:3000});
 const platform=v.footprint([[2,1],[6,1],[6,5],[2,5]]);
 assert.equal(platform.minMm,3000);assert.equal(platform.maxMm,3000);
 assert.equal(h(v,1.5,3),1500);assert.equal(h(v,0,3),-2000);
 const road=v.route([[-1,3],[7,3]],0.5);
 assert.equal(Math.abs(road.grade.rise),3);
 assert.equal(road.cliff,false);
});
test('synchronous smoothing lowers a peak and lifts adjacent low ground',()=>{
 const m=make(),peak=run(m,{op:'raise',area:rect(2,2,2,2),amountMm:4000});
 const v=run(m,{op:'blend',area,strength:50});
 assert.equal(h(v,3,3),2000);
 for(const p of [[3,2],[3,4],[2,3],[4,3]])assert.equal(h(v,...p),500);
 assert.equal(h(peak,3,3),4000);
 assert.equal(h(v,0,3),0);
});
test('cliff offsets, nested signed rims and absolute flatten on raised land',()=>{
 const m=make();
 run(m,hill);
 const before=m.current();
 const v=run(m,{op:'cliff',area,deltaMm:5000});
 assert.equal(h(v,3,3),9000);
 const rim=v.point([0,3]);
 assert.equal(rim.kind,'cliff');
 assert.deepEqual([...new Set(rim.sides.map(s=>s.heightMm))].sort(),[0,5000]);
 assert.equal(v.route([[-1,3],[3,3]],1).cliff,true);
 assert.equal(h(before,3,3),4000);
 const level=run(m,{op:'flatten',area:rect(1,1,4,4),heightMm:6100});
 assert.equal(h(level,3,3),6100);
 const nested=run(m,{op:'cliff',area:rect(2,2,2,2),deltaMm:-7100});
 assert.equal(h(nested,3,3),-1000);
 assert.equal(nested.point([2,3]).kind,'cliff');
 assert.deepEqual(m.undo().faces,level.faces);
 assert.deepEqual(m.redo().faces,nested.faces);
});
test('overlap refusal is atomic, including cancel after undo and branch replacement',()=>{
 const m=make();
 const v=run(m,{op:'cliff',area,deltaMm:2000});
 run(m,{op:'ridge',area:rect(1,1,4,4),deltaMm:1200});m.undo();
 const history=m.history();
 for(const q of [hill,{op:'blend',area:rect(-1,0,4,4),strength:50},{op:'cliff',area:rect(3,0,5,5),deltaMm:1000}]){
  assert.throws(()=>m.preview(q),/rim/);assert.deepEqual(m.history(),history);
  assert.deepEqual(m.current().faces,v.faces);
 }
 const p=m.preview({...hill,area:rect(1,1,4,4)});m.cancel(p);
 assert.deepEqual(m.history(),history);
 run(m,{op:'lower',area:rect(1,1,4,4),amountMm:500});
 assert.throws(()=>m.redo(),/cannot/);
});
test('fail closed on occupancy, save, no-op, malformed input and out-of-range heights',()=>{
 assert.throws(()=>emptyLand({bounds,entities:[{kind:'road'}]}),/empty terrain/);
 const m=make(),initial=m.current();
 for(const q of [{...hill,amountMm:1.5},{...hill,area:rect(0,0,1,6)},{...hill,area:rect(-3,0,4,4)},
  {...hill,area:rect(0.2,0,3,4)},{op:'blend',area,strength:100},{op:'cliff',area:bounds,deltaMm:1},
  {...hill,entities:[]},{op:'carve',area},{...hill,amountMm:NaN}]){
  assert.throws(()=>m.preview(q));assert.equal(m.current(),initial);
 }
 const max=run(m,{...hill,amountMm:100000000});
 assert.throws(()=>m.preview(hill),/height outside/);
 assert.equal(m.current(),max);
 assert.throws(()=>m.save(),/cannot be saved/);
});
test('all operations survive full undo and redo, matching an independent mesh scan',()=>{
 const m=make(),saved=[m.current().faces];
 for(const q of [hill,{op:'lower',area:rect(2,1,6,4),amountMm:800},
  {op:'ridge',area:rect(-1,2,10,2),deltaMm:2000},{op:'flatten',area:rect(1,0,4,4),heightMm:4500},
  {op:'blend',area,strength:75},{op:'cliff',area:rect(5,2,2,2),deltaMm:1100}]){
  const p=m.preview(q),v=m.apply(p);
  assert.deepEqual(v.faces,p.view.faces);saved.push(v.faces);
 }
 const reference=prepare(saved.at(-1));
 for(let x=-2;x<=10;x+=0.5)for(let y=-2;y<=8;y+=0.5)
  assert.deepEqual(m.current().point([x,y]),reference.point([x,y]));
 for(let i=5;i>=0;i--)assert.deepEqual(m.undo().faces,saved[i]);
 for(let i=1;i<=6;i++)assert.deepEqual(m.redo().faces,saved[i]);
});
test('odd spans reach the requested height, and a cliff cannot be softened from outside',()=>{
 const m=make();
 const v=run(m,{...hill,area:rect(1,1,5,3),amountMm:1729});
 assert.equal(h(v,3,2),1729);assert.equal(h(v,4,3),1729);
 const p=run(m,{op:'cliff',area:rect(2,2,1,1),deltaMm:-400});
 assert.throws(()=>m.preview({op:'blend',area,strength:25}),/rim/);
 assert.equal(m.current(),p);
});
