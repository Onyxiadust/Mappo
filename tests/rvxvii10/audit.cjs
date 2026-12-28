'use strict';
// Read-only breakpoints in the local, verified classic worker. Do not
// include this debugger run in the performance measurements.
const {Session}=require('node:inspector');
const assert=require('node:assert/strict'),fs=require('node:fs');
const {script,sha}=require('../rco01/common.cjs');
const [file,mode='candidate']=process.argv.slice(2);
const src=script(fs.readFileSync(file,'utf8')).source.split('\n');
const s=new Session(),events=[];
s.connect();
s.post('Debugger.enable');
for(const needle of ['const input=nwStudioAdmission&&mode','const view=host.view(),counts=']){
 const lineNumber=src.findIndex(l=>l.includes(needle));
 assert(lineNumber>0,needle);
 s.post('Debugger.setBreakpointByUrl',{urlRegex:'evalmachine',lineNumber});
}
let failure;
s.on('Debugger.paused',({params:{callFrames:f}})=>{
 try{
  const here=src[f[0].location.lineNumber];
  const before=here.includes('const input=');
  const expression=before?
   'JSON.stringify([m.snapshot().spent,host.factStats(),host.view().plan,host.view().document,!!checkEditor,Object.isFrozen(host.view().plan)])':
   'JSON.stringify([host.factStats(),host.view().plan,host.view().document,Object.isFrozen(host.view().document)])';
  s.post('Debugger.evaluateOnCallFrame',{callFrameId:f[0].callFrameId,expression,returnByValue:true},(error,r)=>{
   try{
    assert.ifError(error);
    const values=JSON.parse(r.result.value);
    assert.equal(values.pop(),true);
    const hash=x=>sha(Buffer.from(JSON.stringify(x)));
    if(before){
     const [work,facts,plan,doc,probe]=values;
     events.push({work,facts,plan:hash(plan),doc:hash(doc),probe});
    }else{
     const [after,plan,doc]=values;
     Object.assign(events.at(-1),{after,postPlan:hash(plan),postDocument:hash(doc)});
    }
   }catch(e){failure=e;}
  });
 }finally{s.post('Debugger.resume');}
});
process.env.CONTROLLED='1';
const output=console.log;
try{
 console.log=()=>{};
 require('./timing.cjs');
}finally{console.log=output;s.disconnect();}
if(failure)throw failure;
assert.equal(events.length,35);
assert(events.every(e=>e.after&&e.facts));
assert(events.some(e=>e.probe&&e.plan!==e.postPlan));
const report={admissions:events.length,probes:events.filter(e=>e.probe).length,
 changed:events.filter(e=>e.postDocument!==e.doc).length,
 totalAdoption:events.reduce((n,e)=>n+e.facts.adoptionWork,0),events};
if(mode!=='baseline')assert.deepEqual(report,JSON.parse(fs.readFileSync(process.argv[4],'utf8')));
console.log(JSON.stringify(report));
