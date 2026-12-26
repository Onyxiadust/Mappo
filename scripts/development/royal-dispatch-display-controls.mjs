import assert from 'node:assert/strict';
import {rdEqual,rdDiff,rdExpand} from './royal-dispatch-display.mjs';

const point={x:0,y:1};
const base={areas:Array.from({length:33},(_,id)=>({id,points:[{...point}]})),
 roads:[],paths:[{id:40,points:[point]}],junctions:[],
 bounds:{minX:0,minY:1,maxX:10,maxY:11},images:[]};
const after=structuredClone(base);
after.areas[1].points[0].x=-2;
after.paths[0].points[0].y=2;
after.bounds.minX=-2;
const delta=structuredClone(rdDiff(base,after));
assert.equal(delta.changes.length,2);
const expanded=rdExpand(base,delta);
assert.deepEqual(expanded,after);
assert.equal(expanded.areas[0],base.areas[0]);
assert.equal(base.areas[1].points[0].x,0);
assert.equal(rdEqual(base,expanded),false);
assert(rdEqual(expanded,after));
assert(!rdEqual(-0,0));
assert(!rdEqual({a:1,b:0},{b:0,a:1}));
assert.equal(rdDiff(base,base).changes.length,0);
for(const mutate of [
 x=>x.areas.reverse(),x=>x.areas.pop(),x=>x.images.push({}),
 x=>x.extra=1,x=>x.areas.forEach(a=>a.points[0].x++)
]){
 const copy=structuredClone(base);mutate(copy);
 assert.equal(rdDiff(base,copy),null);
}
for(const mutate of [
 d=>d.bounds.minY=NaN,d=>d.changes[0].index=-1,d=>d.changes[0].row.id=5,
 d=>d.changes[1].group='constructor',d=>d.changes.push(d.changes[0])
]){
 const copy=structuredClone(delta);mutate(copy);
 assert.throws(()=>rdExpand(base,copy));
}
console.log('PASS: exact ordered reconstruction, base preservation, fallback and malformed deltas');
