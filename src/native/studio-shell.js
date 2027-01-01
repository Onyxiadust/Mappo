import {nwLedgerMeasure} from './engine/world-ledger.js';
import {nwStudioHelp} from './studio-help.js';
// World owns the only Studio draft. Keep file reads scoped to its open session.
export function nwStudioShell({root,make,row,button,close,readPreset,canRead,archiveLimit,terrainLimit}){
 const shell=row(root,'frame'),top=row(shell,'top');
 make(top,'h2',null,'Generation Studio');
 let ticket=0;
 const files=row(top),picker=make(files,'input','earth-file');
 picker.type='file';picker.hidden=true;picker.accept='.json,application/json';
 const closeHelp=nwStudioHelp({root,shell,files,make,button});
 const browse=button(files,'earth-load','Load preset',()=>picker.click());
 const note=make(shell,'div','studio-feedback');
 note.setAttribute('role','alert');note.hidden=true;
 const frame=make(shell,'section','studio-earth','','studio-page'),commands=row(top),actions=row(commands);
 const dismiss=button(commands,'earth-close','×',close);
 dismiss.setAttribute('aria-label','Close Generation Studio');
 frame.setAttribute('aria-label','World');
 let pending=null;
 function unlock(){
  if(!pending)return;
  const {buttons}=pending;pending=null;
  frame.inert=actions.inert=false;
  frame.removeAttribute('aria-busy');
  browse.textContent='Load preset';
  for(const button of buttons)button.disabled=false;
 }
 function reset(){
  closeHelp();unlock();
  ticket++;note.hidden=true;note.textContent='';browse.disabled=false;
 }
 function error(e){
  nwLedgerMeasure.watch?.failure?.('preset',e?.code??'INVALID_INPUT');
  const reason=e?.message||'';
  note.textContent=/file size limit/.test(reason)?'This preset is too large to save. Try a smaller world.':
   /archive limit|144 KiB/.test(reason)?'This preset is too large to open. Choose a smaller preset.':
   /open map changed/i.test(reason)?'The open map changed. Reopen Generation Studio.':
   /NotReadableError|NotFoundError/.test(e?.name)?'Could not read the file. Check that it is available and try again.':
   'Could not open this preset. Choose a World preset or settlement profile. Open saved maps from the File menu.';
  note.hidden=false;
 }
 root.addEventListener('input',event=>{if(event.target!==picker)reset();},true);
 picker.onchange=async()=>{
  const file=picker.files[0];picker.value='';if(!file)return;
  reset();const job=ticket;browse.disabled=true;
  // A previous preview must not be accepted while the file is in flight.
  const buttons=[...frame.querySelectorAll('button:enabled')].filter(b=>/(^|-)(use|save)$/.test(b.id));
  pending={buttons};
  browse.textContent='Reading preset…';frame.setAttribute('aria-busy','true');
  frame.inert=actions.inert=true;
  for(const button of buttons)button.disabled=true;
  try{
   if(file.size>archiveLimit)throw Error('File exceeds the archive limit.');
   const buffer=await file.arrayBuffer();
   if(job!==ticket)return;
   if(!canRead())throw Error('The open map changed. Reopen Generation Studio.');
   browse.textContent='Checking preset…';
   const next=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buffer));
   if(next?.format==='mappo-mountain-preset'&&next.regionPlan?.town?.formatVersion!==58&&buffer.byteLength>terrainLimit)throw Error('Terrain preset exceeds 144 KiB.');
   unlock();readPreset(next);
  }catch(e){if(job===ticket)error(e);}
  finally{if(job===ticket){unlock();browse.disabled=false;}}
 };
 function activate(){
  reset();frame.hidden=false;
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
