import {nwStudioHelp} from './studio-help.js';
// The workspace owns navigation and file lifetime. Individual planners
// retain their own validated units, consent rules and rendering state.
export function nwStudioShell({root,make,row,button,close,choose,readPreset,canRead,archiveLimit,terrainLimit}){
 const shell=row(root,'frame'),top=row(shell,'top');
 make(top,'h2',null,'Generation Studio');
 const nav=make(top,'nav','studio-nav');
 nav.setAttribute('aria-label','Generation workspace');
 const pages=new Map();
 let active,ticket=0;
 const files=row(top),picker=make(files,'input','preset');
 picker.type='file';picker.hidden=true;picker.accept='.json,application/json';
 const toggle=button(files,'studio-toggle','Hide settings',()=>{
  const page=pages.get(active).frame;
  const hidden=page.classList.toggle('studio-wide');
  toggle.setAttribute('aria-expanded',String(!hidden));
  toggle.textContent=hidden?'Show settings':'Hide settings';
 });
 const closeHelp=nwStudioHelp({root,shell,files,make,button});
 const browse=button(files,'preset-browse','Load preset',()=>picker.click());
 const cancel=button(files,'close','Close',close);
 const note=make(shell,'div','studio-feedback');
 note.setAttribute('role','alert');note.hidden=true;
 let pending=null;
 function unlock(){
  if(!pending)return;
  const {frame,actions,buttons}=pending;pending=null;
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
  const {frame,actions}=pages.get(active);
  const buttons=[...frame.querySelectorAll('button:enabled')].filter(b=>/(^|-)(use|save)$/.test(b.id));
  pending={frame,actions,buttons};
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
 function page(key,title,id){
  const tab=button(nav,id,title,()=>{if(key!==active)choose(key);});
  const frame=make(shell,'section','studio-'+key,'','studio-page');
  frame.hidden=true;frame.setAttribute('aria-label',title);
  tab.setAttribute('aria-controls',frame.id);
  const actions=row(top);actions.hidden=true;
  pages.set(key,{frame,actions,tab});
  return {frame,actions};
 }
 function activate(key){
  reset();active=key;
  pages.get(key).frame.classList.remove('studio-wide');
  toggle.setAttribute('aria-controls',pages.get(key).frame.id);
  toggle.setAttribute('aria-expanded','true');toggle.textContent='Hide settings';
  for(const [name,page] of pages){
   page.actions.hidden=page.frame.hidden=name!==key;
   page.tab.setAttribute('aria-pressed',String(name===key));
  }
  // Keep the established automation and keyboard targets for each context.
  const prefix=key;
  pages.get('town').tab.id=key==='town'?'studio-town-tab':prefix+'-back';
  picker.id=key==='town'?'preset':prefix+'-file';
  browse.id=key==='town'?'preset-browse':prefix+'-load';
  cancel.id=key==='town'?'close':prefix+'-close';
 }
 function savePreset(parent,id,getRecipe){
  return button(parent,id,'Save preset',()=>{
   const recipe=getRecipe();if(!recipe)return;
   const town=recipe.format==='mappo-generation-preset';
   const blob=new Blob([JSON.stringify(recipe)],{type:'application/json'});
   if(blob.size>(town||recipe.regionPlan?.town?.formatVersion===58?archiveLimit:terrainLimit))return error(Error('Preset exceeds its file size limit.'));
   const link=make(root,'a');
   const title=recipe.regionPlan?'Region-'+recipe.regionPlan.seed:recipe.founding?'Settlement-'+recipe.founding.seed:recipe.name||'Terrain-'+recipe.seed;
   link.download=title.replace(/[^a-z0-9_-]+/gi,'-')+(town?'.generation.json':'.mountain.json');
   const url=link.href=URL.createObjectURL(blob);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  });
 }
 return {page,activate,reset,savePreset};
}
