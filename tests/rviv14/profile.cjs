'use strict';
const {app,main,assert,print,load,maps}=require('./common.cjs');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'png14-')),file=path.join(dir,'trace.html');
let text=fs.readFileSync(app,'utf8');
const add=(a,t)=>{assert(text.indexOf(a)>0&&text.indexOf(a)===text.lastIndexOf(a),a);text=text.replace(a,t+a)};
const names=['nwPngScene','nwPngBounds','nwPngFrame','nwComposePresentation','nwRenderPresentation','nwScatterPresentation','yardModel','nwDrawNative','nwDrawWorldContours','nwDrawScatterInstances','nwDrawWaterScene','drawParcelYards','r19Frame','nwRoofPass'];
add('function nwMountPngExport(doc,win,getView,viewport){','');
const stamp=k=>'if(window.steps)steps.push(["'+k+'",performance.now()]);';
for(const [anchor,k] of [['frame=viewport();scene=nwPngScene','setup'],['preview.toBlob(blob=>{','encode'],['busy=render.disabled=launch.disabled=false;\n    if(serial','encoded'],['encoded=blob;preview.hidden=false;','enable']])add(anchor,stamp(k));
const hooks=names.map(n=>'if(typeof '+n+'==="function"){let f='+n+';'+n+'=function(...args){if(!window.steps)return f.apply(this,args);const t=performance.now();try{return f.apply(this,args)}finally{steps.push(["'+n+'",t,performance.now()-t])}}}').join('');
text=text.replace('function nwMountPngExport(doc,win,getView,viewport){','function nwMountPngExport(doc,win,getView,viewport){'+hooks);
fs.writeFileSync(file,text);
main(async p=>{
 for(const name of maps){
  await load(p,name);
  for(const k of ['open','render']){
   const result=await p.evaluate(async k=>{
    const start=performance.now();window.steps=[];
    const enabled=new Promise(resolve=>{const observer=new MutationObserver(()=>{if(!el('png-save').disabled){observer.disconnect();resolve(performance.now())}});observer.observe(el('png-save'),{attributes:true})});
    el('png-'+k).click();const stop=el('png-save').disabled?await enabled:performance.now();
    const calls=steps.map(([n,t,ms])=>[n,+(t-start).toFixed(2),ms==null?null:+ms.toFixed(2)]);window.steps=null;
    return {calls,ready:stop-start,status:el('png-status').textContent};
   },k);print({name,k,...result});
  }
  await p.evaluate(async()=>{el('png-close').click();await frames()});
 }
},file).catch(e=>{console.error(e.stack);process.exitCode=1}).finally(()=>fs.rmSync(dir,{recursive:true,force:true}));
