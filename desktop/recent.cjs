'use strict';
const fs=require('node:fs/promises'),path=require('node:path');
const {randomUUID}=require('node:crypto');
const {digest,downloadName}=require('./policy.cjs');
const {refuse}=require('./storage.cjs');

// Paths belong to the main process. A remembered path is never a save authority.
function library(profile){
 const index=path.join(profile,'recent-maps.json'),folder=path.join(profile,'Previous maps');
 const key=file=>process.platform==='win32'?file.toLowerCase():file;
 const backup=file=>path.join(folder,digest(key(file))+'.mappo.json');
 let rows=[],pending=load();
 async function load(){
  try{
   const s=await fs.lstat(index);
   if(!s.isFile()||s.size>1024*1024)return;
   const paths=JSON.parse(await fs.readFile(index,'utf8'));
   if(!Array.isArray(paths))return;
   for(const file of paths.slice(0,10)){
    if(typeof file!=='string'||!path.isAbsolute(file)||path.normalize(file)!==file||
       !downloadName(path.basename(file))||!file.toLowerCase().endsWith('.json')||
       rows.some(r=>key(r.file)===key(file)))continue;
    rows.push({id:randomUUID(),file});
   }
  }catch{ /* A missing or unreadable list must never block startup. */ }
 }
 function update(change){
  const result=pending.then(async()=>{
   const next=change(rows);
   if(next===rows)return;
   const temp=index+'.'+randomUUID()+'.tmp';
   try{
    await fs.writeFile(temp,JSON.stringify(next.map(r=>r.file)),{mode:0o600,flag:'wx'});
    await fs.rename(temp,index);
   }finally{await fs.unlink(temp).catch(()=>{})}
   rows=next;
  });
  pending=result.catch(()=>{});
  return result;
 }
 async function readyFolder(create=false){
  if(create)await fs.mkdir(folder,{mode:0o700,recursive:true});
  const st=await fs.lstat(folder);
  if(!st.isDirectory()||st.isSymbolicLink())refuse('target');
 }
 async function list(){
  await pending;
  return Promise.all(rows.map(async({id,file})=>{
   let previous=false;
   try{await readyFolder();previous=(await fs.lstat(backup(file))).isFile()}catch{}
   return {id,name:path.basename(file),previous};
  }));
 }
 // Keep folder names inside the main process, including on collisions.
 async function confirmLocation(id,ask){
  await pending;
  const row=rows.find(r=>r.id===id);
  if(!row)refuse('missing');
  const label=file=>path.basename(file).normalize('NFC').toLowerCase();
  if(rows.some(other=>other!==row&&label(other.file)===label(row.file))&&!await ask(row.file))
   refuse('cancelled');
 }
 async function resolve(id,previous){
  await pending;
  const row=rows.find(r=>r.id===id);
  if(!row)refuse('missing');
  if(!previous)return row.file;
  await readyFolder();
  return backup(row.file);
 }
 return {list,resolve,confirmLocation,
  async backupPath(file){await readyFolder(true);return backup(file)},
  remember(file){return update(old=>old[0]?.file===file?old:[{file,id:randomUUID()},...old.filter(r=>key(r.file)!==key(file))].slice(0,10))},
  forget(id){return update(old=>id===null?[]:old.filter(r=>r.id!==id))}
 };
}
module.exports={library};
