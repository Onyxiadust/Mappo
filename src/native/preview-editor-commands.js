// Shared presentation commands. Availability is guidance, never Apply authority.
export function nwCreateEditorCommands({context,definitions,onRefused=()=>{}}){
 const entries=new Map();
 for(const d of definitions){if(!d.id||entries.has(d.id)||typeof d.run!=='function')throw Error('Invalid editor command');entries.set(d.id,d);}
 const stamp=c=>JSON.stringify([c.session,c.revision,c.ids]);
 function describe(id,c=context()){
  const d=entries.get(id);if(!d)return null;
  const visible=d.visible?!!d.visible(c):true;
  const reason=c.gesture?'Finish the current gesture':c.review&&!(typeof d.reviewSafe==='function'?d.reviewSafe(c):d.reviewSafe)?'Apply or cancel this edit first':d.reason?.(c)||'';
  return Object.freeze({id,label:d.label,visible,enabled:visible&&!reason,reason});
 }
 return Object.freeze({ids:Object.freeze([...entries.keys()]),describe,token:()=>stamp(context()),
  run(id,expected=null,origin=null){
   const c=context();if(expected!==null&&expected!==stamp(c)){onRefused('Selection or world changed; reopen commands');return false;}
   const action=describe(id,c);if(!action||!action.enabled){onRefused(action?.reason||'Command unavailable');return false;}
   entries.get(id).run(c,origin);return true;
  }
 });
}

// Keep these commands available to the object card and keyboard shortcuts.
const excludedContextCommands=new Set(['groups','land','workspace','api-playground','related','retire','road-shape','protections']);

// Point-based creation belongs on compatible map surfaces. Other commands
// already check object capabilities in their shared definitions.
function fitsContext(id,kind){
 if(!kind)return true;
 if(id==='road-create')return kind==='background';
 if(id==='start-road')return ['background','road','junction','region','settlement'].includes(kind);
 if(id.startsWith('insert-')||id==='paste'||id==='stamp'){
  if(kind==='parcel')return !id.startsWith('insert-')||id.startsWith('insert-building');
  if(kind==='settlement')return id!=='insert-settlement';
  return kind==='background'||kind==='region';
 }
 return true;
}

export function nwCreateCommandButtons(doc,parent,prefix,commands,run){
 const buttons=[];
 for(const id of commands.ids){
  if(prefix==='nw-context-'&&excludedContextCommands.has(id))continue;
  if((id.startsWith('insert-')||['edit-settlement-boundary','select-overlap','add-overlap','vertex-insert-context','add-hole-context','add-part-context','split-road-context'].includes(id))&&prefix!=='nw-context-')continue;
  let button=doc.getElementById(prefix+id);
  if(!button){button=doc.createElement('button');button.id=prefix+id;}
  parent.append(button);
  button.dataset.command=id;button.addEventListener('click',()=>run(id));buttons.push(button);
 }
 const reasons=doc.createElement('p');reasons.id=prefix+'reasons';reasons.className='nw-command-reasons';parent.append(reasons);
 return Object.freeze({buttons,
  refresh(kind){
   const unavailable=[];
   for(const button of buttons){
    if(!fitsContext(button.dataset.command,kind)){button.hidden=true;button.disabled=true;continue;}
    const a=commands.describe(button.dataset.command);button.hidden=!a.visible;button.disabled=!a.enabled;button.textContent=a.label;button.title=a.reason||a.label;
    button.setAttribute('aria-describedby',reasons.id);
    if(a.visible&&!a.enabled)unavailable.push(a.label+': '+a.reason);
   }
   const text=unavailable.join(' · ');if(reasons.textContent!==text)reasons.textContent=text;reasons.hidden=!text;
  }
 });
}

export function nwCreateCommandMenu(doc,win){
 const menu=doc.getElementById('nw-context-menu'),canvas=doc.getElementById('nw-map');let commands=null,surface=null,token=null,insertToggle=null,insertGroup=null;
 let anchorX=0,anchorY=0,origin=null;
 function position(){
  menu.style.boxSizing='border-box';
  menu.style.maxHeight=Math.max(1,win.innerHeight-8)+'px';menu.style.overflowY='auto';
  const r=menu.getBoundingClientRect();
  menu.style.left=Math.max(4,Math.min(anchorX,win.innerWidth-r.width-4))+'px';
  menu.style.top=Math.max(4,Math.min(anchorY,win.innerHeight-r.height-4))+'px';
 }
 const close=()=>{menu.hidden=true;token=null;origin=null;if(insertGroup){insertGroup.hidden=true;insertToggle.setAttribute('aria-expanded','false');}};
 const enabledButtons=()=>[...(insertToggle&&!insertToggle.hidden&&!insertToggle.disabled?[insertToggle]:[]),...surface.buttons.filter(b=>!b.hidden&&!b.disabled&&(!b.dataset.command.startsWith('insert-')||!insertGroup?.hidden))];
 function focus(index){const enabled=enabledButtons();if(!enabled.length)return;for(const b of [...surface.buttons,insertToggle].filter(Boolean))b.tabIndex=-1;const b=enabled[(index+enabled.length)%enabled.length];b.tabIndex=0;b.focus({preventScroll:true});
  // Keep keyboard navigation inside the menu's own scrollport. Moving focus
  // must reveal the command without scrolling the document or city canvas.
  const item=b.getBoundingClientRect(),frame=menu.getBoundingClientRect(),top=frame.top+menu.clientTop,bottom=top+menu.clientHeight;
  if(item.top<top)menu.scrollTop-=Math.ceil(top-item.top);
  else if(item.bottom>bottom)menu.scrollTop+=Math.ceil(item.bottom-bottom);
 }
 menu.setAttribute('role','menu');
 menu.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();canvas.focus({preventScroll:true});return;}
  if(e.key==='ArrowRight'&&doc.activeElement===insertToggle&&!insertToggle.disabled){e.preventDefault();insertToggle.click();return;}
  if(e.key==='ArrowLeft'&&insertGroup?.contains(doc.activeElement)){e.preventDefault();insertGroup.hidden=true;insertToggle.setAttribute('aria-expanded','false');position();focus(0);return;}
  if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
  e.preventDefault();e.stopPropagation();const enabled=enabledButtons(),i=enabled.indexOf(doc.activeElement);
  focus(e.key==='Home'?0:e.key==='End'?enabled.length-1:i+(e.key==='ArrowDown'?1:-1));
 });
 return Object.freeze({close,
  connect(registry){commands=registry;surface=nwCreateCommandButtons(doc,menu,'nw-context-',commands,id=>{const expected=token,point=origin;close();canvas.focus({preventScroll:true});commands.run(id,expected,point);});for(const b of surface.buttons)b.setAttribute('role','menuitem');
    insertToggle=doc.createElement('button');insertToggle.id='nw-context-insert';insertToggle.textContent='Insert ▸';insertToggle.setAttribute('role','menuitem');insertToggle.setAttribute('aria-haspopup','menu');insertToggle.setAttribute('aria-expanded','false');
    insertGroup=doc.createElement('div');insertGroup.id='nw-context-insert-submenu';insertGroup.setAttribute('role','menu');insertGroup.setAttribute('aria-label','Insert');insertGroup.hidden=true;insertGroup.style.paddingLeft='12px';
    for(const b of surface.buttons.filter(b=>b.dataset.command.startsWith('insert-')))insertGroup.append(b);
    menu.prepend(insertToggle,insertGroup);insertToggle.addEventListener('click',()=>{if(insertToggle.disabled)return;insertGroup.hidden=!insertGroup.hidden;insertToggle.setAttribute('aria-expanded',String(!insertGroup.hidden));position();
     const item=enabledButtons().findIndex(b=>insertGroup.contains(b));
     focus(item<0?0:item);});
   },
  open(x,y,kind,point=null){if(!commands)return;origin=point;token=commands.token();surface.refresh(kind);insertGroup.hidden=true;insertToggle.setAttribute('aria-expanded','false');const items=surface.buttons.filter(b=>b.dataset.command.startsWith('insert-'));insertToggle.hidden=!items.some(b=>!b.hidden);insertToggle.disabled=!items.some(b=>!b.hidden&&!b.disabled);anchorX=x;anchorY=y;menu.hidden=false;position();focus(0);}
 });
}

// The adapter owns the dialog, file reads and downloads. A request borrows one
// immutable view and can dispatch once. Only the host can admit a replacement.
export function nwCreateReplacementCoordinator({view,pending,blocked,matchesProject,checkArchive,
 present,dismiss,saveCopy,stale,reportError}){
 let original=null,serial=0;
 function invalidate(){serial++;}
 function supersede(){invalidate();dismiss();}
 function accepted(result,reason,starting,restoring){
  if(reason==='open'||reason==='generate'){
   original=starting||reason==='open'&&!restoring?{session:result.session,document:result.document}:null;
  }
  supersede();
 }
 function protectedWork(owner,hasDraft,quick=false){
  if(!owner)return false;
  if(hasDraft||!original||original.session!==owner.session)return true;
  const current=owner.document,prior=original.document;
  if(current===prior)return false;
  // Arming a navigation guard should never serialize the project. Only a
  // replacement, leave or verified checkpoint needs the exact comparison.
  if(quick)return true;
  // Replay can reorder records. Use the same indexed validation as Open.
  if(!matchesProject(prior.project))return true;
  return [...new Set([...Object.keys(current),...Object.keys(prior)])].some(key=>
   !['project','workspace','savedAt'].includes(key)&&current[key]!==prior[key]&&JSON.stringify(current[key])!==JSON.stringify(prior[key]));
 }
 function begin(){
  supersede();
  const ticket=serial,owner=view(),hasDraft=pending();
  const current=()=>ticket===serial&&view()===owner&&!blocked()&&pending()===hasDraft;
  let offered=false;
  function offer(action,commit,bytes=null,fail=reportError){
   if(offered||!current())return;
   offered=true;
   let settled=false;
   function choose(choice){
    if(settled)return;
    settled=true;
    if(choice==='cancel')return;
    if(!current()){stale();return;}
    invalidate();
    if(choice==='save')return saveCopy();
    if(choice==='discard')try{commit();}catch(error){fail(error);}
   }
   if(!protectedWork(owner,hasDraft))return choose('discard');
   if(bytes)checkArchive(bytes);
   present(action+' and replace “'+owner.document.project.world.name+'”?',choose);
  }
  return Object.freeze({current,offer});
 }
 // A verified desktop commit acknowledges only its immutable snapshot. An
 // intervening edit must stay dirty and a replaced session must not be touched.
 function saved(snapshot){
  if(!snapshot||snapshot.session!==view()?.session)return false;
  original={session:snapshot.session,document:snapshot.document};
  return true;
 }
 // Opening a file establishes a clean reference. A requested download
 // and automatic checkpoints cannot confirm persistence to the user's disk.
 function needsProtection(quick=false){return protectedWork(view(),pending(),quick);}
 // Uncommitted forms must guard a close but cannot be in a checkpoint.
 function hasUnsavedMap(){return protectedWork(view(),false);}
 return Object.freeze({begin,accepted,supersede,invalidate,needsProtection,hasUnsavedMap,saved});
}
