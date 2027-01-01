// node --expose-internals tests/batch06/transport.cjs HTML SHA256
'use strict';
const assert=require('node:assert/strict');
const {opened}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const [file,pin]=process.argv.slice(2),input=opened(file);
assert.equal(input.sha256,pin);
const {prefix,suffix}=select(input).cuts;
const {nwCanvasAfterPhysical:change,nwCreateStructureMeter:meter,yardAnchor,yardObject}=new Function(prefix+
 'return {nwCanvasAfterPhysical,nwCreateStructureMeter,yardAnchor,yardObject};'+suffix)();
const parcel=(id,x,right)=>({id,kind:'parcel',geometry:{kind:'area',polygons:[{outer:[
 {x,y:40},{x:right,y:40},{x:right,y:60},{x,y:60}],holes:[]}]}});
const a=parcel('a',20,50),b=parcel('b',50,80),full=parcel('a',20,80);
const row=(targetId,yard,style={})=>({targetId,settings:{yard,...style}});
const oak=x=>({kind:'oak',x,y:0,turn:0,size:2,scale:1,points:[]});
const state=entities=>({world:{entities}});
function edit(objects,before,after,intent,addresses=[]){
 const canvas={objects,regions:[]},prior=JSON.stringify(canvas);
 const effects=[...new Set([...before,...after].map(e=>e.id))].map(id=>({id,kind:'parcel',
  action:!before.some(e=>e.id===id)?'create':!after.some(e=>e.id===id)?'retire':'reshape'}));
 try{
  const output=change(canvas,state(before),state(after),intent,effects,meter(),addresses);
  return Object.fromEntries(output.objects.map(r=>[r.targetId,r.settings]));
 }finally{assert.equal(JSON.stringify(canvas),prior)}
}
const merge=(rows,id='a')=>edit(rows,[a,b],[{...full,id}],{operation:'land-merge',targetId:id,otherId:id==='a'?'b':'a'});
const grass={surfaces:{'ground.parcel':{key:'grass'}}};
const both=[row('a',[oak(0),oak(15),oak(15)]),row('b',[oak(0),oak(-15)],grass)];
assert.deepEqual(merge(both).a,{yard:[-15,0,0,15,0].map(oak),...grass});
assert.deepEqual(merge(both,'b').b,{yard:[15,0,-15,0,0].map(oak),...grass});
assert.deepEqual(merge([both[1]]).a,{yard:[15,0].map(oak),...grass});
assert.throws(()=>merge([row('a',[],{surfaces:{'ground.parcel':{key:'gravel'}}}),both[1]]),/conflicting overrides/);
console.log('PASS distinct and coincident trees, reversed survivor, inherited and conflicting styles');
const many=n=>Array.from({length:n},()=>oak(0));
const boundary=n=>merge([row('a',many(4608)),row('b',many(n))]);
assert.equal(boundary(4608).a.yard.length,9216);
assert.throws(()=>boundary(4609),/9216/);
console.log('PASS isolated yard maximum 9216 and refusal at 9217, input unchanged');
const edge=edit([row('a',[oak(0)]),row('b',[oak(-10),oak(0)])],[a,b],[parcel('a',20,55),parcel('b',55,80)],
 {operation:'land-shared-edge',targetId:'a',otherId:'b',cut:55});
assert.deepEqual(edge.a.yard,[oak(-2.5)]);
assert.deepEqual(edge.b.yard,[oak(-12.5),oak(-2.5)]);
console.log('PASS seam stays with original owner on either side');
const line={kind:'stone',x:4,y:2,size:2,turn:35,scale:1.5,points:[{x:-3,y:1},{x:3,y:-1}]};
const wall={...line,kind:'curtain',variant:0,closed:false,turn:0,points:[{x:-8,y:0},{x:8,y:0}]};
const render=(e,r)=>yardObject(e.id,yardAnchor(e.geometry),r,0);
const original=render(full,line);
function check(e,r,fx,fy){
 const world=render(e,r),anchor=yardAnchor(e.geometry);
 for(const [i,p]of [original,...original.points].entries()){
  const q=[world,...world.points][i];
  assert(Math.abs(q.x-anchor.x-fx*(p.x-50))<1e-9);
  assert(Math.abs(q.y-anchor.y-fy*(p.y-50))<1e-9);
 }
}
for(const [mode,fx,fy]of [['copy',1,1],['copy-mirror-x',-1,1],['copy-mirror-y',1,-1]]){
 const dst=parcel('c',100,160);
 const result=edit([row('a',[line,wall])],[full],[full,dst],{operation:'replicate',targetIds:['a'],mode},[{key:'a',id:'c'}]);
 assert.deepEqual(result.a.yard,[line,wall]);
 check(dst,result.c.yard[0],fx,fy);
 assert.equal(!!result.c.yard[1].flip,mode!=='copy');
}
const wide=parcel('a',-10,110);
const resized=edit([row('a',[line,oak(4)])],[full],[wide],{operation:'scale',targetIds:['a'],mode:'resize',factorX:2,factorY:1});
check(wide,resized.a.yard[0],2,1);
assert.deepEqual(resized.a.yard[1],oak(8));
console.log('PASS copy, both mirrors, defensive wall orientation and uneven scale against renderer endpoints',pin);
