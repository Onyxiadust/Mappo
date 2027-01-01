'use strict';
const fs=require('node:fs');
const {main,side,engine,assert,print,load,maps,sha}=require('./common.cjs');
const road=require('../rviv05/cases.json').width;
main(async p=>{
 await p.evaluate(()=>{
  const preview=el('png-preview'),ctx=preview.getContext('2d'),native=preview.toBlob;
  const create=URL.createObjectURL,revoke=URL.revokeObjectURL;
  window.encodes=0;window.urls=new Set();
  const text=ctx.fillText;window.labels=[];
  ctx.fillText=function(...args){labels.push([String(args[0]),args[1],args[2]]);return text.apply(this,args)};
  preview.toBlob=function(...args){encodes++;return native.apply(this,args)};
  URL.createObjectURL=function(blob){
   const url=create.call(this,blob);
   if(blob.type==='image/png'){urls.add(url);window.saved=blob}
   return url;
  };
  URL.revokeObjectURL=function(url){urls.delete(url);return revoke.call(this,url)};
  window.digest=async d=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',d)),v=>v.toString(16).padStart(2,'0')).join('');
  window.rgba=async(c,w,h)=>{
   const bytes=c.getImageData(0,0,w,h).data;
   let transparent=0,openEdge=0;
   for(let i=3;i<bytes.length;i+=4)if(bytes[i]!==255){
    transparent++;const j=i>>>2;
    if(j<w||j>=w*(h-1)||j%w===0||j%w===w-1)openEdge++;
   }
   return {hash:await digest(bytes),transparent,openEdge};
  };
  window.inspectPng=async()=>{
   const image=window.saved;window.saved=null;
   const raw=await image.arrayBuffer(),bitmap=await createImageBitmap(image),out=document.createElement('canvas');
   const w=out.width=bitmap.width,h=out.height=bitmap.height;
   try{
    const c=out.getContext('2d');c.drawImage(bitmap,0,0);
    return {w,h,bytes:raw.byteLength,file:await digest(raw),decoded:await rgba(c,w,h),preview:await rgba(ctx,w,h)};
   }finally{bitmap.close();out.width=out.height=1}
  };
  window.resizePng=(width=1920,height=1080,extent='city')=>{
   for(const [k,v] of Object.entries({extent,width,height})){
    const field=el('png-'+k);field.value=v;field.dispatchEvent(new Event('input',{bubbles:true}));
   }
   if(!el('png-save').disabled||preview.width!==1||preview.height!==1)throw Error('stale after input');
  };
 });
 const fire=key=>p.evaluate(k=>el('png-'+k).click(),key);
 const ready=()=>p.waitForFunction(()=>!el('png-save').disabled&&!el('png-preview').hidden,null,{timeout:30000});
 async function close(){
  await p.evaluate(async()=>{
   const d=el('png-dialog');await new Promise(resolve=>{d.addEventListener('close',resolve,{once:true});el('png-close').click()});
   const c=el('png-preview');if(!c.hidden||c.width!==1||c.height!==1||!el('png-save').disabled)throw Error('close retained canvas');
   resizePng();await frames();
  });
 }
 async function exportPng(name,action='open',w=1920,h=1080,area='city'){
  if(action==='render')await p.evaluate(a=>resizePng(...a),[w,h,area]);
  const before=await p.evaluate(()=>{labels=[];return encodes});
  await fire(action);await ready();
  const original=await p.evaluate(async()=>{const c=el('png-preview');return rgba(c.getContext('2d'),c.width,c.height)});
  const labelDigest=await p.evaluate(async()=>{
   const digestLabels=await digest(new TextEncoder().encode(JSON.stringify(labels)));
   const count=labels.length;labels=[];return {count,digestLabels};
  });
  await fire('render');await ready();
  const n=await p.evaluate(()=>encodes);
  if(side==='B')assert.equal(await p.evaluate(()=>labels.length),0);
  assert.equal(n-before,side==='A'?2:1);
  const wait=p.waitForEvent('download',{timeout:15000});
  await fire('save');const download=await wait;
  const row=await p.evaluate(()=>inspectPng());
  const bytes=fs.readFileSync(await download.path());
  assert.equal(download.suggestedFilename(),'MappoStudio-'+area+'.png');
  assert.equal(sha(bytes),row.file);assert.equal(row.w,w);assert.equal(row.h,h);
  assert.equal(bytes.readUInt32BE(16),w);assert.equal(bytes.readUInt32BE(20),h);
  assert.deepEqual(row.decoded,row.preview);assert.deepEqual(original,row.preview);
  assert.equal(row.decoded.openEdge,0);
  await download.delete();print({name,area,encodes:n-before,...labelDigest,...row});
  return row.decoded.hash;
 }
 if(process.argv[5]==='labels'){
  const slope=require('../rviv05/cases.json').slope.doc;
  await p.evaluate(text=>Mappo.world.importArchive({text,replace:true}),JSON.stringify(slope));
  await p.waitForFunction(()=>sharp());await p.evaluate(()=>frames());
  await exportPng('height-label');await close();
  await p.waitForFunction(()=>urls.size===0,null,{timeout:7000});
  print({passed:true,urls:0});return;
 }
 for(const name of maps){
  await load(p,name);
  const snap=await p.evaluate(()=>Mappo.world.getSnapshot().revision);
  await exportPng(name);
  if(name==='Trails'){
   await exportPng('wide','render',3840,2160);
   await exportPng('crop','render',1667,919,'view');
  }
  await close();
  assert.equal(await p.evaluate(()=>Mappo.world.getSnapshot().revision),snap);
 }
 await p.evaluate(text=>Mappo.world.importArchive({text,replace:true}),JSON.stringify(road.doc));
 await p.waitForFunction(()=>sharp());await p.evaluate(()=>frames());
 const original=await exportPng('road');
 await close();
 const info=await p.evaluate(id=>{
  const q=Mappo.edit.preview({operation:'road-width',targetId:id,width:3,wholeRoad:true});
  return {token:q.reviewId,ids:q.effects.map(e=>e.id)};
 },road.id);
 const pending=await exportPng('pending');
 assert.equal(original,pending);
 await close();
 await p.evaluate(q=>Mappo.edit.apply(q.token,q.ids),info);
 const changed=await exportPng('changed');assert.notEqual(original,changed);
 await close();
 await p.evaluate(()=>Mappo.edit.undo());
 assert.equal(await exportPng('undo'),original);await close();
 await p.waitForFunction(()=>urls.size===0,null,{timeout:7000});
 print({passed:true,urls:await p.evaluate(()=>urls.size)});
}).catch(e=>{console.error(e.stack);process.exitCode=1});
