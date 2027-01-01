// Exercise the exact editor guards that shipped. Do not depend on a browser's
// willingness to produce a deliberately malformed accepted state.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {opened}=require('../rco01/common.cjs');
const file=opened(process.argv[2]);
assert.equal(file.sha256,require('./reference.json').sha256);
const code=file.bytes.toString();
const source=fs.readFileSync(require.resolve('../../src/consolidation/elevation/editor/mount.js'),'utf8');
function extract(start,end){
 const a=source.indexOf(start),b=source.indexOf(end,a);
 assert(a>=0&&b>a);
 const part=source.slice(a,b).trim();
 assert(code.includes(part));return part;
}
const carry=extract('const committedDecorCounts=', 'function show(view,keep=');
const replay=extract('  function sameExcept(', '  try{\n   const before=host.view(),result=host[direction]();');
const house={id:'a',kind:'building',geometry:{},payload:{height:5,label:'Birch 39'}},other={...house,id:'b'};
const world={entities:[house,other],allocation:{},relations:[]};
const before={plan:{},session:'s',revision:3,document:{project:{world},canvas:{},palette:{},scatter:{},matching:{},artwork:{}}};
function target(){
 const next={...house,payload:{...house.payload,label:'Birch 40'}};
 return {...before,revision:4,plan:{},document:{...before.document,project:{world:{...world,entities:[next,other]}}}};
}
let current,eligible;
const test=Function('host','selectionCard',carry+'\n'+replay+'\nreturn {carryLabelCount,labelOnly,committedDecorCounts}')(
 {view:()=>current},{sameLabelScenery:(a,b,id)=>eligible&&id==='a'});
const cases={
 unchanged(){},zero(){},missing(){},stale(){current=target()},role(){eligible=false},
 session(v){v.session='other'},revision(v){v.revision++},filtered(v){v.plan.decorPlan={}},
 oldFiltered(){before.plan.decorPlan={}},
 allocation(v,w){w.allocation={}},relations(v,w){w.relations=[]},order(v,w){w.entities.reverse()},
 multiple(v,w){w.entities[1]={...other}},removed(v,w){w.entities.pop()},geometry(v,w,e){e.geometry={}},
 extra(v,w,e){e.payload.height++},sameName(v,w,e){e.payload.label=house.payload.label},
 otherKind(v,w,e){e.kind='parcel'},id(v,w,e){e.id='x'},identical(v){v.document.project=before.document.project},
 ...Object.fromEntries(['canvas','palette','scatter','matching','artwork'].map(k=>[k,v=>v.document[k]={}]))
};
for(const [key,change]of Object.entries(cases)){
 const after=current=target(),w=after.document.project.world;
 eligible=true;delete before.plan.decorPlan;
 test.committedDecorCounts.delete(before);
 if(key!=='missing')test.committedDecorCounts.set(before,key==='zero'?0:1602);
 change(after,w,w.entities[0]);
 if(test.labelOnly(before,after))test.carryLabelCount(before,after);
 assert.equal(test.committedDecorCounts.get(after),key==='zero'?0:key==='unchanged'?1602:undefined,key);
}
console.log('PASS',Object.keys(cases).length,'committed count and replay cases');
