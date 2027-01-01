import {SUPPORTED_BROWSERS} from './native-browser-policy.mjs';
// RD-04D. Compare rolling recovery with a continuously running native editor.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync,appendFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {waters2kInputs,waters2kCanonicalProject} from './royal-waters-2k-browser.mjs';
import {buildUnitedCityDocument} from './royal-connected-fixture.mjs';
import {rdAuthorityBuild} from './royal-dispatch-authority.mjs';
const [engine,mode]=process.argv.slice(2),env=process.env,out='artifacts/rd04d';
assert(env.GITHUB_ACTIONS==='true'&&env.GITHUB_REPOSITORY==='Onyxiadust/Mappo'&&
 env.GITHUB_REF==='refs/heads/feature/new-world-native-foundation'&&env.GITHUB_RUN_ID);
assert(SUPPORTED_BROWSERS.includes(engine)&&['history','history-2k'].includes(mode));
const big=mode==='history-2k',doc=big?waters2kInputs().document:buildUnitedCityDocument(4,{columns:4}).document;
doc.project=waters2kCanonicalProject(doc.project);
const buildings=doc.project.world.entities.filter(e=>e.kind==='building'),target=buildings.at(-1);
const {x,y}=target.geometry.transform,dx=x>350?-200:200,id=target.id;
const vacant=buildings.find(e=>e.geometry.transform.x===x+dx&&e.geometry.transform.y===y);
const hash=x=>createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex');
mkdirSync(out,{recursive:true});
const log=x=>appendFileSync(out+'/events.jsonl',JSON.stringify(x)+'\n');
const entry='artifacts/native-preview/mappo-new-world.html',standard=readFileSync(entry,'utf8');
const html=rdAuthorityBuild(standard),candidate=out+'/pilot.html';writeFileSync(candidate,html);
const browser=await (await import('playwright')).chromium.launch({headless:true});
const meta={engine,mode,version:browser.version(),source:env.GITHUB_SHA,run:env.GITHUB_RUN_ID,
 standard:hash(standard),authority:hash(html),fixture:hash(doc),buildings:buildings.length};
const errors=[];
async function pageFor(worker){
 const page=await browser.newPage({offline:true,viewport:{width:1120,height:800}});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{if(!/^(file|blob|data):/.test(r.url()))errors.push(r.url().slice(0,80));});
 await page.addInitScript(()=>{
  window.el=k=>document.getElementById('nw-'+k);
  const create=URL.createObjectURL.bind(URL);
  URL.createObjectURL=b=>{if(b.type==='application/json')window.saved=b;return create(b);};
  HTMLAnchorElement.prototype.click=function(){if(!this.download)throw Error('Unexpected link');};
  window.Worker=class extends Worker{
   postMessage(m,...rest){
    if(window.corrupt&&m.kind==='open'){
     m=structuredClone(m);m.input.checkpoint.state.commands[0].hash='tampered';window.corrupt=false;
    }
    super.postMessage(m,...rest);
   }
  };
 });
 await page.goto(pathToFileURL(resolve(worker?candidate:entry)).href);
 return page;
}
log({phase:'meta',...meta});
try{
 const native=await pageFor(false),pilot=await pageFor(true);
 await native.waitForFunction(()=>el('status').textContent==='Native city generated');
 const text=await native.evaluate(({text,remove})=>{
  Mappo.world.importArchive({text,replace:true});
  if(remove){
   Mappo.edit.preview({operation:'retire',targetId:remove});el('apply').click();
   text=Mappo.world.exportArchive();Mappo.world.importArchive({text,replace:true});
  }
  return text;
 },{text:JSON.stringify(doc),remove:big?null:vacant.id});
 await pilot.setInputFiles('#nw-open',{name:'session.json',mimeType:'application/json',buffer:Buffer.from(text)});
 await pilot.waitForFunction(()=>el('status').dataset.phase==='ready');
 await pilot.evaluate(id=>{
  const list=el('entity');list.value=id;list.dispatchEvent(new Event('change'));el('unified').checked=false;
  window.act=async k=>{
   const s=el('status');
   if(el(k).disabled)throw Error('Disabled '+k+' '+s.textContent);
   el(k).click();
   while(s.dataset.phase!=='ready'){
    if(s.dataset.phase==='failed')throw Error(s.textContent);
    await new Promise(requestAnimationFrame);
   }
   if(s.dataset.error==='true')throw Error(s.textContent);
  };
 },id);
 const digest=async()=>{
  const a=await native.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).project);
  const b=await pilot.evaluate(async()=>{window.saved=null;await act('save');return JSON.parse(await saved.text()).project;});
  assert.equal(hash(a),hash(b));return hash(a);
 };
 const count=big?67:130;
 let restores=0;
 function compare(actual,reference){
  assert(Number.isSafeInteger(actual.bytes)&&actual.bytes>0&&actual.bytes<=reference.byteLimit);
  assert.deepEqual({...actual,bytes:reference.bytes},reference);
 }
 for(let n=1;n<=count;n++){
  const kind=big?(n===1?'move':n%2?'redo':'undo'):
   n<=54?'move':n===55?'copy':n===56?'undo':n===57?'move':(n%2?'redo':'undo');
  const dy=kind==='copy'?0:n%2 ? .25 : -.25;
  const payload={id,kind,dx:kind==='copy'?dx:0,dy};
  const a=await native.evaluate(({id,kind,dx,dy})=>{
   if(kind==='move'||kind==='copy'){
    Mappo.edit.preview(kind==='move'?{operation:'translate-direct',targetId:id,dx,dy}:{operation:'replicate',mode:'copy',targetIds:[id],dx,dy});
    el('apply').click();
   }else el(kind).click();
   return Mappo.edit.history();
  },payload);
  const b=await pilot.evaluate(async({kind,dx,dy})=>{
   if(kind==='move'||kind==='copy'){
    el('operation').value=kind;el('operation').dispatchEvent(new Event('input'));
    el('dx').value=String(dx);el('dy').value=String(dy);
    await act('preview');await act('apply');
   }else await act(kind);
   return {entries:+el('status').dataset.entries,history:JSON.parse(el('history').dataset.value),rev:el('revision').textContent};
  },payload);
  if(n<=64||big)assert.deepEqual(b.history,a);else compare(b.history,a);assert.equal(b.entries,n%64);assert(b.rev.startsWith('Revision '+(n+1)+' '));
  if(!big&&n===54)assert.equal(a.undo,32);
  if(!big&&n===57)assert.equal(a.redo,0);
  log({phase:'command',n,kind,...b});
  if(n===64||n===128||n===count){
   const expected=await digest();
   if(n===64){
    await pilot.evaluate(()=>{window.corrupt=true;el('recover').click();});
    await pilot.waitForFunction(()=>el('status').dataset.phase==='failed');
    assert(await pilot.evaluate(()=>el('status').textContent.includes('Damaged checkpoint')&&el('undo').disabled&&el('save').disabled));
   }
   const start=performance.now();
   await pilot.evaluate(()=>act('recover'));
   const ms=performance.now()-start;
   const restored=await pilot.evaluate(()=>JSON.parse(el('history').dataset.value));
   compare(restored,a);
   if(big)assert.deepEqual(restored,a);
   assert.equal(await digest(),expected);
   log({phase:'restored',n,ms,expected,restored,native:a});restores++;
  }
 }
 if(!big){
  for(const [kind,steps] of [['undo',31],['redo',32]]){
   for(let i=0;i<steps;i++){
    const a=await native.evaluate(k=>{el(k).click();return Mappo.edit.history();},kind);
    const b=await pilot.evaluate(async k=>{await act(k);return JSON.parse(el('history').dataset.value);},kind);
    compare(b,a);
    log({phase:'traverse',kind,i,history:b,expected:await digest()});
   }
  }
 }
 assert.deepEqual(errors,[]);
 writeFileSync(out+'/summary.json',JSON.stringify({...meta,count,restores}));
}catch(e){log({phase:'failure',message:e.stack.slice(0,900),errors});throw e;}
finally{await browser.close();}
