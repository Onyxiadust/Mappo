import {SUPPORTED_BROWSERS} from './native-browser-policy.mjs';
// Detached matched-browser measurement. The two production files are untouched.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {cpus} from 'node:os';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {hash,loadScene} from './royal-stewardship-rs08-fixtures.mjs';
import {buildPlayable} from './native-playable.mjs';

const [engine,dir,base,candidate,out,scene='illustrated']=process.argv.slice(2);
assert(SUPPORTED_BROWSERS.includes(engine));
const input=loadScene(dir,scene).bytes,viewport={width:1600,height:1000};
const source=hash(readFileSync(base)),target=hash(readFileSync(candidate));
assert.equal(source,'41cad1ca12d761db7a72496bcfdce305a48b82e2cb0d8e7e8ad00cb84670af78');
assert.equal(target,hash(await buildPlayable()));
const browser=await (await import('playwright')).chromium.launch();
const report={engine,version:browser.version(),cpu:cpus()[0].model,source,target,scene,input:hash(input),viewport,dpr:1,rows:[],checks:[]};
const problems=[];
try{
 const pages=[];
 for(const file of [base,candidate]){
  const p=await browser.newPage({viewport,deviceScaleFactor:1,offline:true});
  p.on('pageerror',e=>problems.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))problems.push(r.url());});
  await p.goto(pathToFileURL(resolve(file)).href);
  await p.evaluate(text=>{Mappo.world.importArchive({text,replace:true});},input.toString());
  pages.push(p);
 }
 async function fingerprint(p){
  return hash(await p.evaluate(()=>{
   const d=JSON.parse(Mappo.world.exportArchive());delete d.savedAt;
   return [d,Mappo.edit.history()];
  }));
 }
 async function pixels(p,quality,mode){
  return hash(await p.evaluate(({quality,mode})=>{
   const el=k=>document.getElementById('nw-'+k),q=el('render-quality');
   if(q)q.value=quality;
   el('roof-detail').checked=true;el('display-mode').value=mode;
   el('display-mode').dispatchEvent(new Event('change'));
   return el('map').toDataURL();
  },{quality,mode}));
 }
 for(const view of ['local','fit']){
  if(view==='fit')for(const p of pages)await p.evaluate(()=>document.getElementById('nw-fit').click());
  const before=await Promise.all(pages.map(fingerprint));
  const dimensions=await Promise.all(pages.map(p=>p.evaluate(()=>{const c=document.getElementById('nw-map');return [c.width,c.height];})));
  assert.deepEqual(dimensions[0],dimensions[1]);
  const baseline=await pixels(pages[0],'maximum','artistic');
  assert.equal(await pixels(pages[1],'maximum','artistic'),baseline,'Maximum redraw');
  const physical=await pixels(pages[0],'maximum','physical');
  for(const q of ['balanced','performance']){
   assert.equal(await pixels(pages[1],q,'physical'),physical);
   if(view==='local')assert.equal(await pixels(pages[1],q,'artistic'),baseline,'Close zoom');
  }
  report.checks.push({view,size:dimensions[0],baseline,physical});
  const cases=[[0,'original'],[0,'off'],[1,'balanced'],[1,'maximum']];
  // Reverse order on alternate rounds. Exclude the first two rounds.
  for(let i=-2;i<24;i++)for(const [index,quality] of i%2?[...cases].reverse():cases){
   const sample=await pages[index].evaluate(async quality=>{
    const el=k=>document.getElementById('nw-'+k),q=el('render-quality');
    if(q)q.value=quality;
    el('display-mode').value='artistic';el('roof-detail').checked=quality!=='off';
    const tick=()=>new Promise(ok=>requestAnimationFrame(ok));
    await tick();const t=performance.now();
    el('display-mode').dispatchEvent(new Event('change'));
    const active=performance.now()-t;
    await tick();await tick();
    return {active,wall:performance.now()-t};
   },quality);
   report.rows.push({view,i,quality,...sample});
  }
  assert.deepEqual(await Promise.all(pages.map(fingerprint)),before);
  assert.deepEqual(problems,[]);
  writeFileSync(out,JSON.stringify(report,null,2)+'\n');
  for(const [,quality] of cases){
   const rows=report.rows.filter(r=>r.i>=0&&r.view===view&&r.quality===quality);
   console.log(engine,view,quality,...['active','wall'].flatMap(k=>[.5,.95].map(q=>
    rows.map(r=>r[k]).sort((a,b)=>a-b)[Math.ceil(q*rows.length)-1].toFixed(1))));
  }
 }
}finally{await browser.close();}
