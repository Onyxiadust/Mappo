import assert from 'node:assert/strict';
import {rdBox,rdRegion} from './royal-dispatch-region.mjs';
const view={camera:{x:0,y:0,zoom:.25},width:1000,height:800,mode:'artistic',dpr:1};
const house=x=>({kind:'building',polygons:[{outer:[{x,y:0},{x:x+10,y:0},{x,y:10}]}]});
const path=x=>({width:4,points:[{x,y:0},{x:x+15,y:10}]});
const before={areas:[house(-180)],paths:[path(-230)]};
const plan={areas:[house(180),house(200),house(1500),{kind:'parcel'}],paths:[path(210),path(1900)],roads:[{}]};
const changes=['areas','paths'].map(group=>({group,index:0,row:plan[group][0]}));
const region=(v=view,c=changes)=>rdRegion(before,plan,{changes:c},v,1000,800);
const result=region();
assert(result.l<440&&result.l+result.width>555);
assert.deepEqual(result.plan.areas,[plan.areas[0],plan.areas[1],plan.areas[3]]);
assert.deepEqual(result.plan.paths,[plan.paths[0]]);
assert.equal(result.plan.roads,plan.roads);
assert.equal(plan.areas.length,4);
assert.equal(rdBox({kind:'bridgeSpan'},view),null);
assert.equal(rdBox({...house(10),imagery:{}},view),null);
for(const override of [{mode:'physical'},{dpr:2},{camera:{x:0,y:0,zoom:4}},{camera:{x:5000,y:0,zoom:.4}}])
 assert.equal(region({...view,...override}),null);
for(const rows of [[],[{group:'roads'}],[{group:'areas',index:0,row:house(NaN)}],
 [{group:'areas',index:0,row:{kind:'building',polygons:[{outer:[{x:4000,y:4000},{x:-4000,y:-4000}]}]}}]])
 assert.equal(region(view,rows),null);
console.log('PASS: old and new extents, nearby overlap, retained order, distant culling and conservative fallback');
