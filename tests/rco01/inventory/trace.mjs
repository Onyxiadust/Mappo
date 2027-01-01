// Test-only provenance extraction. Never emit a generated editor or executable patch.
import fs from 'node:fs';
import {resolve,dirname,basename,join,relative} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildHistoricalBase,historicalEngine} from '../../../scripts/development/rda12b/frozen-engine.mjs';
import index from './index.cjs';
import common from '../common.cjs';
const {base,sha,history,reference,requireCheck:check,writeNew}=common;
const [dir,out]=process.argv.slice(2);
check(process.argv.length===4,'USAGE','node --expose-internals inventory/trace.mjs historyDir newTrace.json');
const dev=join(base,'scripts/development'),read=f=>fs.readFileSync(f,'utf8');
const rel=f=>relative(base,f).replaceAll('\\','/');
const native=join(base,'src/native'), html=await buildHistoricalBase();
const sources=await historicalEngine();
const seen=new Set(),order=new Map();
function visit(file){
  // Match buildHistoricalBase. Frozen views retain their native paths.
  const selected=join(native,'engine',basename(file));
  if(dirname(file)===native&&sources.has(selected))file=selected;
  if(seen.has(file))return;
  seen.add(file);
  const code=sources.get(file)??read(file),imports=/^\s*import\s+[^;]+?\s+from\s+['"]([^'"]+)['"];?\s*$/gm;
  for(const m of code.matchAll(imports))visit(resolve(dirname(file),m[1]));
  order.set(rel(file),code.replace(imports,'').replace(/^export\s+(?=(?:function|class|const|let)\b)/gm,'').replaceAll('</script','<\\/script'));
}
visit(join(native,'preview-app.js'));
const bundle=[...order.values()].join('\n'),start=html.indexOf(bundle);
check(start>=0 && html.indexOf(bundle,start+1)<0,'NATIVE_GRAPH');
const owners=Array(html.slice(0,start).split('\n').length).fill('template');
for(const [file,code] of order)owners.push(...Array(code.split('\n').length).fill(file));
const patch=read(join(dev,'rda12b/elevation.patch')),hunks=[];
for(const hunk of patch.split(/^@@ /gm).slice(1)){
  const [header,...lines]=hunk.split('\n');
  let at=Number(header.match(/^-(\d+)/)[1]);
  const owner=new Set(),changed=[];
  for(const l of lines){
    if(!l)continue;
    if(l.startsWith('+')||l.startsWith('-')){owner.add(owners[at]);changed.push(at);}
    if(!l.startsWith('+'))at++;
  }
  check(owner.size===1&&owners[changed[0]],'PATCH_OWNER',{header});
  const file=[...owner][0];
  hunks.push({hunk:hunks.length+1,header,file,first:changed[0],last:changed.at(-1),pinned:file.includes('/engine/')});
}
check(hunks.length===287 && new Set(hunks.map(h=>h.file)).size===45,'PATCH_COUNT');
const manifest=history(),nested=[];
let entry=join(dev,'rda12b/build.mjs');
while(basename(entry)==='build.mjs'){
  const folder=basename(dirname(entry));
  nested.unshift({id:folder==='rda12b'?'RDA-12B':folder,entry});
  entry=resolve(dirname(entry),read(entry).match(/import \{html as previous\} from '([^']+)'/)[1]);
}
check(nested.length===25&&entry===join(dev,'rda12b/elevation.mjs'),'NESTED_CHAIN');
const parts=[{id:'REL-16E',entry},...nested,...manifest.slice(1).map(r=>({
 id:r.stage,entry:join(dev,'rrs',r.module||'stages/'+r.builder),inputs:r.inputs?.map(p=>'scripts/development/rrs/stages/'+p)
})),{id:'RRS-04',entry:join(dev,'rrs/shoreline.mjs')}];
const frozen=new Map(manifest.map(r=>[r.stage,r.sha256]));
frozen.set('RRS-04',reference);
async function snapshot(part){
  const id=part.id;
  if(id==='REL-16E'||id==='RDA-12B'||!frozen.has(id)){
    const {html:value}=await import(pathToFileURL(part.entry));
    if(id==='RDA-12B')check(read(join(dir,'MappoStudio-RDA-12B.html'))===value,'BASE_MISMATCH');
    return value;
  }
  return read(join(dir,'MappoStudio-'+(id==='RRS-04'?'RRS-05':id)+'.html'));
}
let prev=index(html);
const stages=[], byKey=new Map();
for(const part of parts){
 const {id,entry}=part;
 const content=await snapshot(part),digest=sha(content);
 if(frozen.has(id))check(digest===frozen.get(id),'STAGE_BYTES',{id});
 const next=index(content);
 const changes=[];
 for(const key of new Set([...prev.keys(),...next.keys()])){
  const old=prev.get(key),now=next.get(key);
  if(old?.hash===now?.hash)continue;
  const version=now||old;
  const row=JSON.parse(JSON.stringify({key,action:!old?'add':!now?'remove':'edit',before:old?.hash||null,
    after:now?.hash||null,priorLine:old?.line,kind:version.kind,line:now?.line,end:now?.end,
    args:version.args,assignments:version.assignments,calls:version.calls}));
  if(id==='REL-16E'){
   const start=old?.line, end=old?.end;
   if(start && key!=='@order'&&key!=='@html')row.originalSource=owners[start];
   if(start&&key!=='@order'&&key!=='@html')row.hunks=hunks.filter(h=>h.first<=end&&h.last>=start).map(h=>h.hunk);
  }
  changes.push(row);
  if(!byKey.has(row.key))byKey.set(row.key,[]);
  byKey.get(row.key).push({id,row});
 }
 check(changes.length>0,'EMPTY_STAGE',{id});
 const folder=dirname(entry);
 const files=part.inputs||[rel(entry),...(!frozen.has(id)||id==='RDA-12B'
   ?fs.readdirSync(folder).filter(f=>f.endsWith('.js')&&read(entry).includes(basename(f,'.js'))).sort().map(f=>rel(join(folder,f))):[])];
 if(id==='REL-16E')files.push('scripts/development/rda12b/elevation.patch');
 stages.push({id,owner:rel(entry),inputs:files,sha256:digest,changes});
 console.log(stages.length,id,changes.length);
 prev=next;
}
for(const [key,list] of byKey){
 const final=prev.get(key);
 for(let i=0;i<list.length;i++){
  const {row}=list[i];
  row.later=list.slice(i+1).map(e=>e.id);
  row.final=final?{line:final.line,hash:final.hash,owner:list.at(-1).id}:null;
  row.status=(final?.hash??null)===row.after?'retained':'superseded';
 }
}
check(stages.length===78&&new Set(stages.map(s=>s.id)).size===78,'TRACE_LENGTH');
writeNew(out,{version:1,source:'09bf4802d06791925ef13eab1246653d3fbb6b73',nativeModules:order.size,
  reference,nativeSha256:sha(html),hunks,stages});
