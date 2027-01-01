'use strict';
const {app,main,side,assert,print,load,fixtures}=require('./common.cjs');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'rv14-')),file=path.join(dir,'state.html');
const source=fs.readFileSync(app,'utf8');
const anchor=" dialog.addEventListener('close',()=>{if(dialog.open)return;invalidate();accepted=frame=scene=bounds=null;});";
assert(source.indexOf(anchor)>0&&source.indexOf(anchor)===source.lastIndexOf(anchor));
// Test-only observer returns booleans, never the actual image or scene.
const slots='accepted,frame,scene,bounds,encoded'+(side==='B'?',ready':'');
fs.writeFileSync(file,source.replace(anchor,anchor+'\n window.owned=()=>['+slots+'].map(x=>x!==null);'));
main(async p=>{
 await load(p,'High Pass');
 const state=await p.evaluate(async({small,trial})=>{
  const node=k=>el('png-'+k),press=k=>node(k).click(),c=node('preview'),dialog=node('dialog'),save=node('save');
  const records=[],check=(x,m)=>{if(!x)throw Error(m+' / '+node('status').textContent)};
  const original=c.toBlob;
  let held=null,calls=0;
  const intercept=()=>{c.toBlob=cb=>{calls++;held=cb}};
  const wait=async()=>{for(let i=0;i<240;i++){if(!save.disabled&&!c.hidden)return;await frames()}throw Error('not ready '+node('status').textContent)};
  const blank=()=>save.disabled&&c.hidden&&c.width===1&&c.height===1;
  const input=(key,value)=>{node(key).value=value;node(key).dispatchEvent(new Event('input',{bubbles:true}));check(blank(),'input did not release')};
  const close=async label=>{
   const t=performance.now();
   await new Promise(done=>{dialog.addEventListener('close',done,{once:true});press('close')});
   const ms=performance.now()-t;
   check(blank()&&!owned().some(Boolean),'ownership on '+label);
   records.push({label,ms,slots:owned(),pixels:c.width*c.height});
  };
  intercept();press('open');check(held&&save.disabled,'pending');
  await close('pending close');
  held(new Blob(['old'],{type:'image/png'}));held=null;
  check(blank()&&!owned().some(Boolean)&&!node('open').disabled,'late result');
  press('open');check(held,'second pending');
  input('width',800);held(new Blob(['old'],{type:'image/png'}));held=null;
  check(blank()&&!node('render').disabled,'late resize');
  for(const [w,h] of [[63,64],[4097,64],[4096,4096],[640.5,480]]){
   input('width',w);input('height',h);press('render');check(blank()&&!held,'invalid dimensions');
  }
  input('width',64);input('height',64);
  for(const blob of [null,new Blob([],{type:'image/png'}),new Blob(['x'],{type:'text/plain'})]){
   press('render');check(held,'encoder was not called');held(blob);held=null;
   check(save.disabled&&!node('render').disabled&&/Could not encode/.test(node('status').textContent),'blob refusal');
   if(trial)check(blank(),'failed to release on error');
  }
  c.toBlob=()=>{throw Error('encoder exception')};press('render');
  check(blank()&&!node('render').disabled,'throw cleanup');
  c.toBlob=original;
  press('render');await wait();check(c.width===64&&c.height===64,'minimum size');
  if(trial){
   c.dispatchEvent(new Event('contextlost'));check(blank(),'context lost');press('render');await wait();
   node('extent').value='view';press('save');check(blank(),'crop mismatch');
   press('render');await wait();node('height').value=70;press('render');await wait();check(c.height===70,'size mismatch');
  }
  input('extent','city');input('width',500);input('height',320);
  for(let i=0;i<10;i++){
   if(i)press('open');else press('render');
   await wait();check(owned().every(Boolean),'missing live resource');
   await close('completed '+i);
  }
  press('open');await wait();const old=Mappo.edit.vertexReference();
  Mappo.world.importArchive({text:small,replace:true});press('save');
  check(blank()&&!owned()[4]&&Mappo.edit.vertexReference().session!==old.session,'map replacement');
  await close('map replacement');
  press('open');await wait();await close('fresh map');
  check(document.querySelectorAll('#nw-png-preview').length===1,'duplicate canvases');
  return {records,calls,canvases:document.querySelectorAll('#nw-png-preview').length};
 },{small:fixtures('Small').toString(),trial:side==='B'});
 print(state);
},file).catch(e=>{console.error(e.stack);process.exitCode=1}).finally(()=>fs.rmSync(dir,{recursive:true,force:true}));
