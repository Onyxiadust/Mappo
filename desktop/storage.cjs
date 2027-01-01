'use strict';
const fs=require('node:fs/promises'),path=require('node:path');
const {randomUUID}=require('node:crypto');
const {isDeepStrictEqual}=require('node:util');
const {digest,downloadName}=require('./policy.cjs');
const limit=20*1024*1024;
class FileProblem extends Error{}
function refuse(code){throw new FileProblem(code)}
function readEnvelope(text){
 if(typeof text!=='string'||text.length>limit||Buffer.byteLength(text)>limit||/[\uD800-\uDFFF]/u.test(text))refuse('invalid');
 let d;
 try{d=JSON.parse(text)}catch{refuse('invalid')}
 if(d?.format!=='mappo-project'||d.project?.schemaVersion!==12||!Array.isArray(d.project?.world?.entities)||
    !/^d:[0-9a-f]{32}$/.test(d.documentId)||!Number.isSafeInteger(d.formatVersion)||d.formatVersion<1||d.formatVersion>11)refuse('invalid');
 return d;
}
function envelope(text){return readEnvelope(text).documentId}
// Save always stamps the time and can move the camera without an edit.
// Compare parsed, validated envelopes once. Preserve every other field,
// including extensions and appearance outside the physical project.
function mapContent({savedAt,...content}){
 const workspace=content.workspace;
 if(workspace?.schemaVersion===2&&workspace.view&&typeof workspace.view==='object'&&!Array.isArray(workspace.view)){
  const {camera,...view}=workspace.view;
  content.workspace={...workspace,view};
 }
 return content;
}
function utf8(bytes){
 try{return new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes)}catch{refuse('invalid')}
}
function store({io=fs,protectedFolders=[],observe=()=>{}}={}){
 async function destination(file,extension='json'){
  if(!path.isAbsolute(file))refuse('target');
  const name=path.basename(file);
  if(!name.toLowerCase().endsWith('.'+extension)||!downloadName(extension==='txt'?name.slice(0,-4)+'.json':name))refuse('target');
  const parent=await io.realpath(path.dirname(file));
  for(const folder of protectedFolders){
   const rel=path.relative(folder,parent);
   if(!rel||(!path.isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+path.sep)))refuse('target');
  }
  return path.join(parent,name);
 }
 const stamp=st=>[st.dev,st.ino,st.size,st.mtimeNs].join('.');
 async function snapshot(file,optional=false,maximum=limit){
  let before;
  try{before=await io.lstat(file,{bigint:true})}
  catch(e){if(optional&&e.code==='ENOENT')return null;throw e}
  if(!before.isFile()||before.isSymbolicLink())refuse('target');
  if(before.size<1n||before.size>BigInt(maximum))refuse('limit');
  const f=await io.open(file,'r');
  try{
   const now=await f.stat({bigint:true});
   if(stamp(before)!==stamp(now))refuse('conflict');
   const size=Number(now.size),buf=Buffer.alloc(size);let pos=0;
   while(pos<size){
    const {bytesRead}=await f.read(buf,pos,size-pos,pos);
    if(!bytesRead)refuse('conflict');
    pos+=bytesRead;
   }
   if(stamp(now)!==stamp(await f.stat({bigint:true})))refuse('conflict');
   return {file,bytes:buf,hash:digest(buf),stamp:stamp(now),writable:!!(Number(now.mode)&0o222)};
  }finally{await f.close()}
 }
 async function read(file){
  const item=await snapshot(await destination(file));
  return {file:item.file,text:utf8(item.bytes),hash:item.hash,stamp:item.stamp};
 }
 // The caller supplies a fresh snapshot taken before any replacement prompt.
 async function publish(file,data,prior,current,maximum=limit,beforeCommit=null){
  if(prior&&!prior.writable)refuse('target');
  const temp=path.join(path.dirname(file),'.mappo-'+randomUUID()+'.tmp');
  async function unchanged(){
   const live=await snapshot(file,true,maximum);
   if(live&&!live.writable)refuse('target');
   if(prior?.stamp!==live?.stamp||prior?.hash!==live?.hash||!current())refuse('conflict');
  }
  let owned=false;
  try{
   const handle=await io.open(temp,'wx',0o600);
   owned=true;
   try{await handle.writeFile(data);await handle.sync()}finally{await handle.close()}
   const staged=await snapshot(temp,false,maximum);
   if(!staged.bytes.equals(data))refuse('write');
   await unchanged();
   if(beforeCommit){
    await beforeCommit();
    await unchanged();
   }
   // Never truncate the live file. A link cannot clobber a newly created target.
   // A scanner may briefly hold a Windows sharing lock. Retry only the
   // publication, never the prompt, backup or initial write. On every retry
   // recheck both names and the caller's session before touching the target.
   for(let attempt=0;;attempt++){
    try{
     if(prior){await io.rename(temp,file);owned=false}
     else await io.link(temp,file);
     break;
    }catch(error){
     if(attempt>=2||!['EBUSY','EACCES','EPERM'].includes(error.code))throw error;
     await new Promise(resolve=>setTimeout(resolve,attempt===0?40:120));
     const check=await snapshot(temp,false,maximum);
     if(check.stamp!==staged.stamp||check.hash!==staged.hash)refuse('conflict');
     await unchanged();
    }
   }
   return {file,hash:staged.hash,stamp:staged.stamp,writable:staged.writable};
  }finally{if(owned)await io.unlink(temp).catch(()=>{})}
 }
 // Validate the exact immutable string once, before a native picker opens.
 function prepare(text){
  const document=readEnvelope(text),id=document.documentId;
  return {id,write:(file,expected,current,newOnly=false,options={})=>
   commit(file,text,document,expected,current,newOnly,options)};
 }
 async function write(file,text,...args){return prepare(text).write(file,...args)}
 async function commit(file,text,document,expected,current,newOnly,options){
  if(await destination(file)!==file)refuse('target');
  const prior=await snapshot(file,true);
  if(prior&&newOnly)refuse('conflict');
  if(expected&&(!prior||prior.hash!==expected.hash||prior.stamp!==expected.stamp))refuse('conflict');
  let before;
  if(prior){
   if(!prior.writable)refuse('target');
   before=readEnvelope(utf8(prior.bytes));
   if(expected&&document.documentId!==before.documentId)refuse('conflict');
   if(!expected&&options.confirm&&!await options.confirm())refuse('cancelled');
  }
  let undoBackup;
  const preserve=prior&&options.backupPath?async()=>{
   try{
    const started=performance.now();
    const copy=await options.backupPath(file);
    const old=await snapshot(copy,true);
    if(old)envelope(utf8(old.bytes));
    // Still validate the previous slot and publish the new file through
    // the same atomic, conflict-checked path even on a repeat save.
    if(old?.hash!==prior.hash&&(!old||!isDeepStrictEqual(mapContent(before),mapContent(document)))){
     const staged=await publish(copy,prior.bytes,old,current);
     // If the final rename fails, keep the previous *successful* backup.
     // Never roll back over a backup that changed in the meantime.
     if(old)undoBackup=()=>publish(copy,old.bytes,staged,()=>true);
    }
    observe('backup',performance.now()-started);
   }catch{refuse('backup')}
  }:null;
  try{return await publish(file,Buffer.from(text,'utf8'),prior,current,limit,preserve)}
  catch(error){
   if(undoBackup)await undoBackup().catch(()=>refuse('backup'));
   throw error;
  }
 }
 // Export types are disjoint from editable maps. Never write arbitrary paths or
 // replace a different kind of file, even after the OS overwrite prompt.
 const kinds={
  png:{ext:'png',max:36*1024*1024},
  preset:{ext:'json',max:limit,formats:['mappo-generation-preset','mappo-mountain-preset']},
  diagnostics:{ext:'json',max:64*1024*1024,formats:['MappoStudio.RoyalWatch.1','mappo-bug-report']}
 };
 function spec(kind){
  if(typeof kind!=='string'||!Object.hasOwn(kinds,kind))refuse('invalid');
  return kinds[kind];
 }
 function check(kind,bytes){
  const {max,formats}=spec(kind);
  if(!bytes.length||bytes.length>max)refuse('limit');
  if(kind==='png'){
   if(bytes.length<33||bytes.subarray(0,16).toString('hex')!=='89504e470d0a1a0a0000000d49484452')refuse('invalid');
   const w=bytes.readUInt32BE(16),h=bytes.readUInt32BE(20);
   if(!w||!h||w*h>8388608)refuse('limit');
   return;
  }
  let value;
  try{value=JSON.parse(utf8(bytes))}catch{refuse('invalid')}
  if(!formats.includes(value?.format))refuse('invalid');
 }
 async function readExport(kind,file){
  const {ext,max}=spec(kind);
  const item=await snapshot(await destination(file,ext),false,max);
  check(kind,item.bytes);
  return item.bytes;
 }
 async function writeExport(kind,file,bytes,current,confirm){
  const {ext,max}=spec(kind);
  check(kind,bytes);
  const add=!path.extname(file);
  const target=await destination(add?file+'.'+ext:file,ext);
  if(/\.mappo\.json$/i.test(target))refuse('target');
  const prior=await snapshot(target,true,max);
  if(prior){
   if(add)refuse('conflict');
   check(kind,prior.bytes);
   if(!await confirm())refuse('cancelled');
  }
  await publish(target,bytes,prior,current,max);
  return path.basename(target);
 }
 async function report(file,text,current){
  const target=await destination(path.extname(file)?file:file+'.txt','txt');
  if(await snapshot(target,true))refuse('conflict');
  await publish(target,Buffer.from(text,'utf8'),null,current);
 }
 return {report,destination,read,prepare,write,readExport,writeExport,spec,
  async previous(file){const item=await snapshot(file);const text=utf8(item.bytes);envelope(text);return text}
 };
}
module.exports={store,envelope,FileProblem,refuse};
