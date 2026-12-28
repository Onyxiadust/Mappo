'use strict';
const fs=require('node:fs/promises'),path=require('node:path');
const {randomUUID}=require('node:crypto');
const {digest,downloadName}=require('./policy.cjs');
const limit=20*1024*1024;
class FileProblem extends Error{}
function refuse(code){throw new FileProblem(code)}
function envelope(text){
 if(typeof text!=='string'||text.length>limit||Buffer.byteLength(text)>limit||/[\uD800-\uDFFF]/u.test(text))refuse('invalid');
 let d;
 try{d=JSON.parse(text)}catch{refuse('invalid')}
 if(d?.format!=='mappo-project'||d.project?.schemaVersion!==12||!Array.isArray(d.project?.world?.entities)||
    !/^d:[0-9a-f]{32}$/.test(d.documentId)||!Number.isSafeInteger(d.formatVersion))refuse('invalid');
 return d.documentId;
}
function utf8(bytes){
 try{return new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes)}catch{refuse('invalid')}
}
function store({io=fs,protectedFolders=[]}={}){
 async function destination(file){
  if(!path.isAbsolute(file))refuse('target');
  const name=path.basename(file);
  if(!/\.json$/i.test(name)||!downloadName(name))refuse('target');
  const parent=await io.realpath(path.dirname(file));
  for(const folder of protectedFolders){
   const rel=path.relative(folder,parent);
   if(!rel||(!path.isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+path.sep)))refuse('target');
  }
  return path.join(parent,name);
 }
 const stamp=st=>[st.dev,st.ino,st.size,st.mtimeNs].join('.');
 async function snapshot(file,optional=false){
  let before;
  try{before=await io.lstat(file,{bigint:true})}
  catch(e){if(optional&&e.code==='ENOENT')return null;throw e}
  if(!before.isFile()||before.isSymbolicLink())refuse('target');
  if(before.size<1n||before.size>BigInt(limit))refuse('limit');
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
 async function write(file,text,expected,current,newOnly=false){
  envelope(text);
  const data=Buffer.from(text,'utf8');
  const prior=await snapshot(file,true);
  if(prior&&newOnly)refuse('conflict');
  if(expected&&(!prior||prior.hash!==expected.hash||prior.stamp!==expected.stamp))refuse('conflict');
  if(prior){
   if(!prior.writable)refuse('target');
   // Save As must never replace arbitrary JSON, settings or diagnostic reports.
   envelope(utf8(prior.bytes));
  }
  const temp=path.join(path.dirname(file),'.mappo-'+randomUUID()+'.tmp');
  let owned=false;
  try{
   const handle=await io.open(temp,'wx',0o600);
   owned=true;
   try{await handle.writeFile(data);await handle.sync()}finally{await handle.close()}
   const staged=await snapshot(temp);
   if(!staged.bytes.equals(data))refuse('write');
   const live=await snapshot(file,true);
   if(prior?.stamp!==live?.stamp||prior?.hash!==live?.hash)refuse('conflict');
   if(!current())refuse('conflict');
   // Rename is the commit point. Never truncate or unlink the existing map.
   // Publishing a new name with link prevents overwriting a file created mid-save.
   if(prior){await io.rename(temp,file);owned=false}
   else await io.link(temp,file);
   // No fallible validation after publication. The link/rename changes ctime.
   return {file,hash:staged.hash,stamp:staged.stamp};
  }finally{if(owned)await io.unlink(temp).catch(()=>{})}
 }
 return {destination,read,write};
}
module.exports={store,envelope,FileProblem,refuse};
