import {nwStudioHelp} from './studio-help.js';
// World owns the only Studio draft. Keep file reads scoped to its open session.
export function nwStudioShell({root,make,row,button,close,readPreset,canRead,archiveLimit,terrainLimit}){
 const shell=row(root,'frame'),top=row(shell,'top');
 make(top,'h2',null,'Generation Studio');
 let ticket=0;
 const files=row(top),picker=make(files,'input','earth-file');
 picker.type='file';picker.hidden=true;picker.accept='.json,application/json';
 const toggle=button(files,'studio-toggle','Hide settings',()=>{
  const hidden=frame.classList.toggle('studio-wide');
  toggle.setAttribute('aria-expanded',String(!hidden));
  toggle.textContent=hidden?'Show settings':'Hide settings';
 });
 const closeHelp=nwStudioHelp({root,shell,files,make,button});
 const browse=button(files,'earth-load','Load preset',()=>picker.click());
 button(files,'earth-close','Close',close);
 const note=make(shell,'div','studio-feedback');
 note.setAttribute('role','alert');note.hidden=true;
 const frame=make(shell,'section','studio-earth','','studio-page'),actions=row(top);
 frame.setAttribute('aria-label','World');
 toggle.setAttribute('aria-controls',frame.id);
 let pending=null;
 function unlock(){
  if(!pending)return;
  const {buttons}=pending;pending=null;
  frame.inert=actions.inert=false;
  for(const button of buttons)button.disabled=false;
 }
 function reset(){
  closeHelp();unlock();
  ticket++;note.hidden=true;note.textContent='';browse.disabled=false;
 }
 function error(e){
  note.textContent=e.message;note.hidden=false;
 }
 root.addEventListener('input',event=>{if(event.target!==picker)reset();},true);
 picker.onchange=async()=>{
  const file=picker.files[0];picker.value='';if(!file)return;
  reset();const job=ticket;browse.disabled=true;
  // A previous preview must not be accepted while the file is in flight.
  const buttons=[...frame.querySelectorAll('button:enabled')].filter(b=>/(^|-)(use|save)$/.test(b.id));
  pending={buttons};
  frame.inert=actions.inert=true;
  for(const button of buttons)button.disabled=true;
  try{
   if(file.size>archiveLimit)throw Error('File exceeds the archive limit.');
   const buffer=await file.arrayBuffer();
   if(job!==ticket)return;
   if(!canRead())throw Error('The open map changed. Reopen Generation Studio.');
   const next=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buffer));
   if(next?.format==='mappo-mountain-preset'&&next.regionPlan?.town?.formatVersion!==58&&buffer.byteLength>terrainLimit)throw Error('Terrain preset exceeds 144 KiB.');
   unlock();readPreset(next);
  }catch(e){if(job===ticket)error(e);}
  finally{if(job===ticket){unlock();browse.disabled=false;}}
 };
 function activate(){
  reset();frame.hidden=false;frame.classList.remove('studio-wide');
  toggle.setAttribute('aria-expanded','true');toggle.textContent='Hide settings';
 }
 function savePreset(parent,id,getRecipe){
  return button(parent,id,'Save preset',()=>{
   const recipe=getRecipe();if(!recipe)return;
   const blob=new Blob([JSON.stringify(recipe)],{type:'application/json'});
   if(blob.size>(recipe.regionPlan?.town?.formatVersion===58?archiveLimit:terrainLimit))return error(Error('Preset exceeds its file size limit.'));
   const link=make(root,'a');
   const title=recipe.regionPlan?'Region-'+recipe.regionPlan.seed:recipe.founding?'Settlement-'+recipe.founding.seed:recipe.name||'Terrain-'+recipe.seed;
   link.download=title.replace(/[^a-z0-9_-]+/gi,'-')+'.mountain.json';
   const url=link.href=URL.createObjectURL(blob);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  });
 }
 return {frame,actions,activate,reset,savePreset};
}
