// A V8 function hit is an observation, never a claim of semantic or branch coverage.
// Match by both offsets in the exact instrumented reference, never by name alone.
const fs=require('node:fs'),{join}=require('node:path');
const {reference,requireCheck:check,opened,writeNew}=require('../common.cjs');
const index=require('./index.cjs');
const [editor,inventory,comparison,profile,out]=process.argv.slice(2);
check(process.argv.length===7,'USAGE','observed.cjs reference.html inventory.json comparison.json v8Dir new-evidence.json');
const file=opened(editor);
const ledger=JSON.parse(fs.readFileSync(inventory)),receipt=JSON.parse(fs.readFileSync(comparison));
check(file.sha256===reference && ledger.reference===reference && receipt.passed&&receipt.maps.length===22&&
  receipt.reference.sha256===reference && receipt.candidate.sha256===reference,'EXPECTED_CONTROL_PAIR');
const definitions=index(file.bytes.toString('utf8'));
const changed=new Set(ledger.stages.flatMap(s=>s.changes.filter(r=>r.kind==='function'&&r.final).map(r=>r.key)));
const owner=new Map(),called=new Set(),seen=new Set(),scripts=[];
for(const [key,v] of definitions)if(v.position)owner.set(v.position.join('/'),key);
const anchor='nwCreateEditorHost';
for(const path of fs.readdirSync(profile).filter(p=>p.endsWith('.json'))){
 const profileData=JSON.parse(fs.readFileSync(join(profile,path)));
 for(const section of profileData.result){
  if(section.url)continue;
  const host=section.functions.find(f=>f.functionName===anchor);
  if(!host)continue;
  const offset=host.ranges[0].startOffset-definitions.get(anchor).position[0];
  let matches=0;
  for(const fn of section.functions){
   const {startOffset,endOffset,count}=fn.ranges[0];
   const key=owner.get([startOffset-offset,endOffset-offset].join('/'));
   if(!key)continue;
   matches++;
   seen.add(key);
   if(count>0)called.add(key);
  }
  check(matches>=1000,'UNRECOGNIZED_FUNCTION_LAYOUT',{matches});
  scripts.push({matches,offset});
 }
}
check(scripts.length>=1 && called.has(anchor)&&called.has('yardModel'),'NO_EDITOR_PROFILE');
const observations=[...changed].sort().map(key=>{
 const def=definitions.get(key);
 check(def?.position,'MISSING_FUNCTION',{key});
 return {key,line:def.line,observed:called.has(key),rangePresent:seen.has(key)};
});
const observed=observations.filter(o=>o.observed).length;
check(observed>0 && observed<observations.length,'UNEXPECTED_OBSERVATIONS');
writeNew(out,{version:1,reference,probe:'22-map Node control comparison only',scripts,observed,
  notObserved:observations.length-observed,observations});
console.log('Functions observed by Node control comparison',observed,'of',observations.length);
