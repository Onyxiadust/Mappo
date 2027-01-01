import {SUPPORTED_BROWSERS} from './native-browser-policy.mjs';
// Shared, offline, CI-only browser instrumentation. No probes in the downloads.
import os from 'node:os';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,appendFileSync,mkdirSync,readdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {waters2kInputs} from './royal-waters-2k-browser.mjs';
import {functionalAssets2kInput} from './royal-functional-assets-2k.mjs';
import {buildUnitedCityDocument} from './royal-connected-fixture.mjs';
import {rdEditorBuild} from './royal-dispatch-editor.mjs';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';
const env=process.env;
export const [engine,route]=process.argv.slice(2);
assert(env.GITHUB_ACTIONS==='true'&&env.GITHUB_REPOSITORY==='Onyxiadust/Mappo'&&env.GITHUB_REF==='refs/heads/feature/new-world-native-foundation'&&env.GITHUB_RUN_ID);
assert(SUPPORTED_BROWSERS.includes(engine));
export const hash=x=>createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex');
export const source=readFileSync('artifacts/native-preview/mappo-new-world.html','utf8');
assert.equal(hash(source),'b5163547fcea87ca819833ae144e75cf25da5d9badf26ef2f912c0bf0eb2b756');
export const build=v=>rdEditorBuild(source,false,'combined',{reuse:'rd15',transfer:v==='rd15'?null:v});
export const launch=async()=> (await import('playwright')).chromium.launch({headless:true});
export const worker=b=>!['standard','off'].includes(b);
export const errors=[];
export function fixture(layout,mode){
 const sparse=layout==='s',size=Number(layout);
 let city=sparse?functionalAssets2kInput('sparse').document:size?buildUnitedCityDocument(size/8,{capacityAudit:true}).document:waters2kInputs().document;
 const buildings=city.project.world.entities.filter(e=>e.kind==='building');
 assert.equal(buildings.length,size||2048);
 const copy=mode==='copy'&&sparse?buildUnitedCityDocument(256,{columns:16,capacityAudit:true}).requests.copy:null;
 const target=copy?buildings.find(e=>e.id===copy.targetIds[0]):buildings.at(-1),id=target.id,t=target.geometry.transform;
 const dx=copy?copy.dx:t.x>350?-200:200;
 const other=buildings.filter(e=>e.id!==id&&e.geometry.transform.y===t.y&&!(mode==='copy'&&!sparse&&e.geometry.transform.x===t.x+dx)).sort((a,b)=>Math.abs(a.geometry.transform.x-t.x)-Math.abs(b.geometry.transform.x-t.x))[0];
 let work=null;
 if(mode==='copy'){
  const h=nwCreateEditorHost({now:()=>city.savedAt});
  h.open(Buffer.from(JSON.stringify(city)));
  if(!sparse){
   const vacancy=buildings.find(e=>e.geometry.transform.x===t.x+dx&&e.geometry.transform.y===t.y);
   const r=h.previewClearance({operation:'retire',targetId:vacancy.id});
   h.applyMove(r,r.effects.map(e=>e.id));
   city=JSON.parse(Buffer.from(h.save()).toString());
  }else{
   const r=h.previewReplication(copy);h.applyMove(r,r.effects.map(e=>e.id));
   work=h.attemptWork().apply.spent;assert(work>0&&work<=3000000);
  }
 }
 return {text:JSON.stringify(city),id,second:(other??buildings.find(e=>e.id!==id)).id,dx,mode,work};
}
export function lab(version,f,variants,probe=false){
 const out='artifacts/'+version;mkdirSync(out,{recursive:true});
 const files={},digests={};
 const log=x=>appendFileSync(out+'/events.jsonl',JSON.stringify(x)+'\n');
 for(const [name,html] of Object.entries(variants)){
  digests[name]=hash(html);
  const path=out+'/MappoStudio-'+name.toUpperCase()+'.html';
  writeFileSync(path,html);
  if(probe){
   const a="\n  el('nw-zoom').textContent=camera.zoom.toFixed(2)+' px/m';";
   assert.equal(html.split(a).length,2);
   const code=html.replace(a,a+'window.pose={...camera};window.present?.();');
   writeFileSync(path+'.probe.html',code);digests[name+'Probe']=hash(code);
  }
  files[name]=pathToFileURL(resolve(path+(probe?'.probe.html':''))).href;
 }
 files.off=files[version]??files.rd27;
 writeFileSync(out+'/city.json',f.text);
 const meta={engine,route,cpu:os.cpus()[0]?.model,logical:os.cpus().length,load:os.loadavg(),quota:read('/sys/fs/cgroup/cpu.max'),run:env.GITHUB_RUN_ID,attempt:env.GITHUB_RUN_ATTEMPT,source:env.GITHUB_SHA,digests,fixture:hash(f.text),work:f.work};
 log(meta);
 const finish=extra=>{assert.deepEqual(errors,[]);writeFileSync(out+'/summary.json',JSON.stringify({...meta,...extra}));};
 async function open(browser,name,extra=null){
  const p=await browser.newPage({viewport:{width:1600,height:1000},offline:true});
  p.on('pageerror',e=>errors.push(e.stack?.slice(0,480)||e.message));
  p.on('request',r=>{if(!/^(file|blob|data):/.test(r.url()))errors.push(r.url().slice(0,90));});
  p.on('dialog',d=>d.accept());
  if(extra)await p.addInitScript(extra);
  await p.addInitScript(w=>{
   window.el=k=>document.getElementById(k.startsWith('rd-')?k:'nw-'+k);
   // Register ahead of the editor's exclusive keyboard handler.
   window.addEventListener('keydown',e=>{if(e.key==='Escape')window.escapeProbe?.(e);},true);
   window.phase=()=>el('rd-info')?.dataset.phase;
   window.frames2=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));
   window.problem=()=>[el('rd-info')?.textContent,el('status')?.textContent,el('diagnostic')?.textContent?.slice(0,220)].join(' / ');
   window.select=id=>{el('entity').value=id;el('entity').dispatchEvent(new Event('change',{bubbles:true}));};
   window.fields=(mode,dx)=>{
    el('dx').value='0';el('dy').value='.25';el('unified').checked=mode!=='direct';
    el('angle').value='.25';el('scale-factor').value='.95';
    el('copy-dx').value=String(dx);el('copy-dy').value='0';
   };
   window.act=async(k,required=true)=>{
    const b=el(k);if(!b||b.disabled)throw Error('Disabled '+k+' '+problem());
    const start=performance.now();b.click();
    const sync=performance.now()-start;
    if(w){
     while(!['failed','ready','standard'].includes(phase())){
      if(performance.now()-start>120000)throw Error('Timeout '+k+' '+problem());
      await new Promise(requestAnimationFrame);
     }
     if(required&&phase()!=='ready')throw Error(k+' '+problem());
    }
    await frames2();
    if(required&&['preview','rotate','resize','retire','duplicate'].includes(k)&&el('apply').disabled)throw Error('No review '+k+' '+problem());
    return {ms:performance.now()-start,sync,start:performance.timeOrigin+start,
     native:w?+el('rd-info').dataset.workerMs:null};
   };
   window.state=async()=>{
    const raw=Mappo.world.exportArchive(),d=JSON.parse(raw);
    const sha=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('');
    return {project:await sha(JSON.stringify(d.project)),save:await sha(raw.replace('"savedAt":"'+d.savedAt+'"','"savedAt":"TIME"')),history:Mappo.edit.history()};
   };
  },worker(name));
  const start=Date.now();
  await p.goto(files[name]);
  await p.waitForFunction(()=>el('status')?.textContent==='Native city generated',null,{timeout:15000});
  const generated=Date.now()-start;
  await p.evaluate(async text=>{Mappo.world.importArchive({text,replace:true});await frames2();},f.text);
  const map=Date.now()-start;
  return {p,map,generated};
 }
 async function prepare(p,name){
  const {id,second,mode,dx}=f;
  await p.evaluate(async({id,second,mode})=>{
   if(mode==='group'){
    Mappo.edit.preview({operation:'group-translate',targetIds:[id,second],dx:0,dy:.25});
    el('cancel').click();
   }else select(id);
   await frames2();
  },{id,second,mode});
  const setup=worker(name)?await act(p,'rd-switch'):{ms:0,sync:0};
  await p.evaluate(({mode,dx})=>window.fields(mode,dx),{mode,dx});
  if(mode==='group'&&worker(name)){await act(p,'preview');await act(p,'cancel');}
  return setup;
 }
 return {log,finish,open,prepare,files,meta};
}
export const act=(p,k)=>p.evaluate(k=>window.act(k),k);
export const state=p=>p.evaluate(()=>window.state());
export const rotate=(names,i)=>names.slice(i%names.length).concat(names.slice(0,i%names.length));
const read=path=>{try{return readFileSync(path,'utf8');}catch{return null;}};
export function footprint(){
 const pids=new Map();
 for(const d of readdirSync('/proc').filter(s=>/^\d+$/.test(s))){
  const status=read('/proc/'+d+'/status');
  if(status)pids.set(+d,Number(status.match(/^PPid:\s+(\d+)/m)?.[1]));
 }
 const selected=new Set([process.pid]);
 for(let prev=-1;prev!==selected.size;){
  prev=selected.size;for(const [pid,parent] of pids)if(selected.has(parent))selected.add(pid);
 }
 selected.delete(process.pid);
 let kb=0,n=0;
 for(const id of selected){
  const k=Number(read('/proc/'+id+'/smaps_rollup')?.match(/^Pss:\s+(\d+)/m)?.[1]);
  if(k){kb+=k;n++;}
 }
 return {kb:n?kb:null,n,processes:selected.size};
}
