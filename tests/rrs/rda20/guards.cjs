'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const implementation=fs.readFileSync(path.join(__dirname,'../../../scripts/development/rrs/stages/rv508/ink.js'),'utf8');
const source=fs.readFileSync(process.env.RRS_CANDIDATE,'utf8');
assert(source.includes(implementation));
const {planInk,restoreInk}=new Function(`
 const signBoundsAt=(s,i)=>s.boxes[i],layerPlan=p=>p,lastSize={width:1000,height:600};
 const nwWorldToScreen=p=>p,camera={};
 ${implementation}
 return {planInk,restoreInk};
`)();
const box=(x,y,w=20,h=15)=>({x0:x,y0:y,x1:x+w,y1:y+h});
const surface={width:1250,height:750},image={surface},view={plan:{areas:[]}};
const empty={placed:[],anchors:[],boxes:[]};
const basic={image,view,boxes:[],signs:empty,transform:{a:1.25,d:1.25},borders:null};
const make=(boxes,opts)=>({...basic,boxes,...opts});
const a=make([box(10.2,12.4)]),b=make([box(930.2,511.6)]),areas=planInk(a,b);
assert.deepEqual(areas.map(({l,t,r,b})=>[l,t,r,b]),[[12,15,38,35],[1162,639,1188,659]]);
assert.equal(planInk(a,a).length,1);
for(const key of ['image','view','transform','borders']){
 assert.equal(planInk(a,{...b,[key]:{}}),null);
}
assert.equal(planInk(null,a),null);assert.equal(planInk(b,null),null);
assert.equal(planInk(make([box(-130,-90)]),basic),null);
assert.equal(planInk(a,make([box(20,20,977,560)])),null);
assert.equal(planInk(a,make([box(NaN,25)])),null);
assert.equal(planInk(a,make(Array.from({length:36},(_,i)=>box((i%9)*104,Math.floor(i/9)*80)))),null);
const border=new Set(['town']);
view.plan.areas=[{id:'town',kind:'settlement',polygons:[{outer:[{x:0,y:0},{x:540,y:540},{x:0,y:540}],holes:[[{x:50,y:200},{x:100,y:240},{x:50,y:240}]]}]}];
const base=make([],{borders:border});
for(const [x,y,ok] of [[218,220,false],[0,167,false],[50,221,false],[330,470,true],[450,260,true],[901,470,true]]) {
 const current=make([box(x,y)],{borders:border});
 assert.equal(!!planInk(base,current),ok,[x,y].join('/'));
 assert.equal(!!planInk(current,base),ok);
}
function layout(xs,selected=false){
 return {placed:xs.map((x,id)=>({id,x,y:54,w:23,selected:selected&&id===1})),anchors:xs.map(x=>({x,y:90})),boxes:xs.map(x=>box(x-12,41,24,54))};
}
const old=make([],{signs:layout([20,80,169,288])}),active=make([],{signs:layout([20,80,191],true)});
const rects=planInk(old,active);
function includes(rs,x,y){return rs.some(r=>r.l<=1.25*x&&r.r>=1.25*x&&r.t<=1.25*y&&r.b>=1.25*y)}
for(const x of [80,169,288,191])assert(includes(rects,x,90));
assert(!includes(rects,20,90));
const signs=layout([231,209,187,165,143,500]);
const touched=planInk(make([box(126,70)],{signs}),make([],{signs}));
assert(includes(touched,242,94));assert(!includes(touched,500,90));
const ops=[],ink={current:a},ctx={save(){ops.push('save')},restore(){ops.push('restore')},resetTransform(){ops.push('unit')},
 drawImage(s,...bounds){assert.equal(s,surface);assert.deepEqual(bounds.slice(0,4),bounds.slice(4));ops.push('copy')}};
restoreInk(ctx,image,ink,areas);
assert.deepEqual(ops,['save','unit','copy','copy','restore']);
assert(ink.intersects(930,505,932,550));assert(!ink.intersects(200,300,205,310));
ctx.drawImage=()=>{throw Error('lost')};assert.throws(()=>restoreInk(ctx,image,ink,areas),/lost/);
assert.equal(ops.at(-1),'restore');
console.log('PASS fractional scale, distant targets, deduplication, viewport guards, large and fragmented damage, static borders, holes, sign cascades, removal, selected priority and canvas restore');
