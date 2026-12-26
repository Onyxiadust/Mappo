import {nwCharacterPresets,nwRandomCharacter,nwCharacterMatches,nwCharacterLibrary} from './preview-character-presets.js';
import {nwInfluenceCount} from './engine/world-canvas.js';
import {nwCreateContextualInspector} from './preview-contextual-inspector.js';
import {nwCreateCommandMenu} from './preview-editor-commands.js';
import {nwCreateTransformControls} from './preview-transform-controls.js';
import {nwCreateRoadControls} from './preview-road-controls.js';
import {nwCreateGroupControls} from './preview-group-controls.js';
import {nwCreateWorkspaceControls} from './preview-workspace-controls.js';
import {NW_LIMITS} from './world-structure.js';
import {nwCreateWorkbenchTools} from './preview-tools.js';
// First Renaissance shell. Relocate existing nodes instead of duplicating
// IDs, event handlers, geometry, state, or transaction authority.
export function nwCreateWorkbench(doc,win,{busy,onBlocked,onLayout,onToolChange=()=>{}}){
 const get=id=>doc.getElementById(id),tools=nwCreateWorkbenchTools();let commandSet=null;
 const make=(tag,id,text)=>{const node=doc.createElement(tag);if(id)node.id=id;if(text)node.textContent=text;return node;};
 const take=(id,to)=>{const node=get(id);to.append(node.closest('label')||node);};
 const header=doc.querySelector('header'),aside=doc.querySelector('aside'),map=get('nw-map').parentElement;
 const style=make('style');style.textContent=`
 body{grid-template-rows:auto minmax(0,1fr) auto;overflow:hidden}
 header{display:block;padding:8px max(16px,calc((100vw - 1888px)/2));border-bottom:1px solid #b8c0ac}
 .nw-document,.nw-tools,.nw-options{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
 .nw-document h1{font-size:16px;margin-right:auto}.nw-tools{margin-top:7px}.nw-options{margin-top:6px;font-size:12px}
 .nw-options label{display:flex;gap:5px;margin:0}.nw-options input{width:76px}.nw-options input[type=checkbox]{width:auto} #nw-next-disconnected[data-count]:not([data-count='0']){background:#fff0d9;color:#873b17;border-color:#b85a21} #nw-connectivity-review{font-weight:600;overflow-wrap:anywhere;max-height:8em;overflow:auto} #nw-connectivity-review[data-loss=true]{color:#873b17;background:#fff0d9;border-left:3px solid #b85a21;padding:5px 8px}.nw-options select{max-width:150px}
 .nw-options button,.nw-options input,.nw-options select{padding:4px 6px}
 body.nw-show-all #nw-generation{display:contents}body.nw-show-all #nw-generation>summary{display:none}body.nw-show-all #nw-generation>div{position:static;display:flex;gap:8px;width:auto;padding:0;border:0;box-shadow:none}body.nw-show-all #nw-generation label{display:flex;margin:0}body.nw-show-all #nw-generation input{width:110px}
 header button{padding:5px 9px}.nw-tools button[aria-pressed=true]{background:#285e4e;color:white}
 #nw-generation{position:relative}#nw-generation>div{position:absolute;z-index:30;right:0;top:28px;background:#faf9f3;padding:12px;border:1px solid #9aa68f;width:280px;box-shadow:0 4px 18px #303b3230}
 #nw-generation label{display:grid;margin-bottom:8px}#nw-generation input,#nw-generation select{min-width:0;max-width:100%}
 body.nw-show-all main{display:grid;grid-template-columns:minmax(0,1fr) 320px}
 body.nw-show-all aside{position:static;width:320px;min-width:0;max-width:none;resize:none;border-radius:0}
 body.nw-show-all .map-wrap{display:grid;grid-template-rows:minmax(0,1fr) 148px}
 body.nw-show-all #nw-review-strip{position:static;margin:6px 8px;overflow:auto;min-height:0}
 body.nw-show-all.nw-inspector-hidden main{grid-template-columns:minmax(0,1fr)}
 main{display:block;min-height:0}.map-wrap{height:100%;width:100%}#nw-map{height:100%;width:100%}
 #nw-map:focus-visible{outline:2px solid #087b83;outline-offset:-3px}
 aside{position:absolute;z-index:5;right:max(16px,calc((100vw - 1888px)/2));top:12px;bottom:12px;width:320px;box-sizing:border-box;resize:horizontal;min-width:280px;max-width:420px;padding:14px;border:1px solid #b8c0ac;border-radius:8px;box-shadow:0 2px 12px #303b3215}
 aside h2{margin-bottom:8px}aside p{margin:7px 0}aside button{padding:5px 7px}aside summary{cursor:pointer;font-weight:600;padding:7px 0}
 #nw-details{font-size:12px}#nw-selected-id{max-height:30px;overflow:auto}#nw-advanced{margin-top:10px;border-top:1px solid #b8c0ac}
 #nw-advanced>div>section{border-top:1px solid #d5dccd;padding-top:8px}#nw-advanced h3{font-size:14px;margin:8px 0}
 #nw-review-strip{position:absolute;z-index:6;bottom:14px;left:max(16px,calc((100vw - 1888px)/2));right:calc(max(16px,calc((100vw - 1888px)/2)) + var(--nw-inspector-reserve,352px));background:#fafdf8;border:1px solid #91ad91;border-radius:8px;padding:9px 12px;box-shadow:0 2px 10px #303b3215}
 #nw-review-main{display:flex;align-items:center;gap:8px;flex-wrap:wrap}#nw-review-state{font-weight:700;margin-right:auto;font-size:13px}
 #nw-review-strip p{margin:5px 0;font-size:12px}#nw-review-strip details{max-height:30vh;overflow:auto}#nw-effects{font-size:11px;margin:6px 0}
 #nw-preview-label,#nw-live-feedback{font-size:12px}#nw-preview-label{margin:4px 0}#nw-diagnostic{max-height:24vh;overflow:auto;margin:6px 0!important;padding:6px!important}
 #nw-review-strip[data-state=live]{border-color:#c58d2c}#nw-review-strip[data-state=refused]{border-color:#ac3f35}#nw-review-strip[data-state=review]{border-color:#087b83}
 footer{padding:5px max(16px,calc((100vw - 1888px)/2));font-size:11px;gap:9px}#nw-status{max-width:min(750px,55vw);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#nw-identity{display:none}
 #nw-map-quality{position:absolute;z-index:4;left:16px;top:32px;max-width:45%;pointer-events:none;background:#fff4cd;color:#5b4013;border:1px solid #b58e45;border-radius:4px;padding:4px 8px;font-size:12px}
 #nw-hover{position:absolute;left:16px;top:2px;pointer-events:none;background:#faf9f3dd;border-radius:4px;padding:3px 6px}
 #nw-inspector-collapse{float:right}body.nw-inspector-hidden aside{display:none}body.nw-inspector-hidden #nw-review-strip{right:max(16px,calc((100vw - 1888px)/2))}
 #nw-tool-hint{font-size:12px;color:#566255}.nw-document label{font-size:12px}#nw-history{font-size:11px}
 @media(max-height:760px){header{padding-top:5px;padding-bottom:5px}.nw-tools{margin-top:4px}.nw-options{margin-top:4px}aside{top:8px;bottom:8px}#nw-review-strip{bottom:8px}}
 @media(max-width:1100px){aside{width:280px;right:8px}#nw-review-strip{left:8px;right:var(--nw-inspector-reserve,304px)}.nw-document h1{font-size:14px}.nw-options label{font-size:11px}#nw-tool-hint{flex-basis:100%}}
 `;doc.head.append(style);
 const documentRow=make('div');documentRow.className='nw-document';
 documentRow.append(header.querySelector('h1'));
 for(const id of ['nw-save','nw-open','nw-undo','nw-redo','nw-history'])take(id,documentRow);
 const generation=make('details','nw-generation');generation.append(make('summary',null,'Generation settings'));
 const settings=make('div');for(const id of ['nw-name','nw-seed','nw-preset'])take(id,settings);generation.append(settings);documentRow.append(generation);
 for(const id of ['nw-playground','nw-generate'])take(id,documentRow);
 const inspectorToggle=make('button','nw-inspector-toggle','Tools');inspectorToggle.setAttribute('aria-expanded','true');documentRow.append(inspectorToggle);
 const advancedButton=make('button','nw-all-controls','Advanced tools');advancedButton.setAttribute('aria-expanded','false');documentRow.append(advancedButton);
 const apiButton=make('button','nw-open-api-playground','API Playground');apiButton.addEventListener('click',()=>commandSet?.run('api-playground'));documentRow.append(apiButton);
 const toolbar=make('div');toolbar.className='nw-tools';toolbar.setAttribute('role','toolbar');toolbar.setAttribute('aria-label','Editing tools');
 const hint=make('span','nw-tool-hint');
 const toolIds=['select','road-create','road-shape','road-topology','groups','vertices','frontage','land','measure','protections','workspace'];
 for(const [id,label] of [['select','Edit'],['road-create','Create road'],['road-shape','Road shape'],['road-topology','Topology'],['groups','Groups'],['vertices','Vertices'],['frontage','Frontage'],['land','Land'],['measure','Measure'],['protections','Protections'],['workspace','Workspace']]){
  const button=make('button','nw-tool-'+id,label);button.setAttribute('aria-pressed',String(id==='select'));
  button.addEventListener('click',()=>commandSet?commandSet.run(id):activate(id));toolbar.append(button);
 }
 for(const id of ['nw-fit','nw-zoom-out','nw-zoom-in','nw-zoom'])take(id,toolbar);toolbar.append(hint);
 const options=make('div','nw-move-options');options.className='nw-options';
 for(const id of ['nw-dx','nw-dy','nw-nudge-step','nw-drag-axis','nw-preview','nw-allow-access-loss','nw-next-disconnected'])take(id,options);
 const weldNodes=['nw-junction-weld','nw-weld-hint'].map(get);
 header.replaceChildren(documentRow,toolbar,options);
 // Keep the old sections intact and reachable until their own migration.
 const advanced=make('details','nw-advanced');advanced.append(make('summary',null,'Advanced tools and workspace'));
 const legacy=make('div','nw-advanced-content');advanced.append(legacy);
 let group=null;
 for(const node of [...aside.childNodes]){
  if(node.nodeName==='H3'){group=make('section');legacy.append(group);}
  (group||legacy).append(node);
 }
 aside.append(advanced);
 aside.prepend(make('h2',null,'Inspector'));
 for(const id of ['nw-kind','nw-entity','nw-clear','nw-selection-count','nw-selection-summary','nw-selected-id'])take(id,aside);
 const selectedKind=get('nw-selected-kind').parentElement;aside.insertBefore(selectedKind,aside.children[1]);
 const entityDetails=get('nw-details').closest('details');entityDetails.open=true;aside.append(entityDetails);
 aside.append(advanced);
 // These are the actual existing nodes, including the full exact effects.
 const strip=make('section','nw-review-strip');strip.setAttribute('aria-label','Current edit');
 const row=make('div','nw-review-main'),state=make('span','nw-review-state','Accepted city');state.setAttribute('role','status');row.append(state);
 const routineLabel=make('label',null),routine=make('input','nw-auto-commit-gesture');routine.type='checkbox';routine.checked=true;routineLabel.append(routine,doc.createTextNode(' Commit routine drags'));routineLabel.title='Apply a validated selected-area-only transform on release; collateral changes still require explicit Apply.';row.append(routineLabel);
 for(const id of ['nw-cancel','nw-apply'])take(id,row);strip.append(row);
 for(const id of ['nw-preview-label','nw-live-feedback','nw-connectivity-review'])take(id,strip);
 const effects=make('details','nw-review-details');effects.append(make('summary',null,'Affected records and exact effects'));take('nw-effects',effects);strip.append(effects);take('nw-diagnostic',strip);map.append(strip);take('nw-hover',map);
 const technical=make('details');technical.append(make('summary',null,'Runtime diagnostics'));for(const id of ['nw-facts','nw-pref-help','nw-pref-nudge-help','nw-pref-axis-help'])take(id,technical);legacy.prepend(technical);
 legacy.append(...weldNodes);
 const contextual=nwCreateContextualInspector(doc,{aside,details:entityDetails}),commandMenu=nwCreateCommandMenu(doc,win);
 const controls=nwCreateTransformControls(doc,{header,toolbar,moveOptions:options,onLayout});
 const roadControls=nwCreateRoadControls(doc,aside,advanced);
 const groupControls=nwCreateGroupControls(doc,aside,advanced);
 const workspaceControls=nwCreateWorkspaceControls(doc,aside,advanced);
 // Direct links can open the complete tool layout for workflows outside the compact rail.
 const fullControls=win.location?.search==='?layout=full-controls';
 let card=null,priorSelection='',priorAdvanced=false;
 let workspaceContext={count:0,frontage:false};
 let groupContext={count:0,areaCount:0,movable:false};
 const roadContext=()=>({kind:get('nw-selected-kind').textContent,count:Number.parseInt(get('nw-selection-count').textContent,10)||0});
 function activate(id){const previous=tools.current();if(!tools.choose(id,busy())){onBlocked();return false;}if(fullControls){
   if((id.startsWith('road-')||['groups','vertices','frontage','land','measure','protections','workspace'].includes(id))&&doc.body.classList.contains('nw-inspector-hidden')){
    doc.body.classList.remove('nw-inspector-hidden');inspectorToggle.setAttribute('aria-expanded','true');onLayout(['vertices','road-shape'].includes(id));
   }
  }else{if(advanced.open)panel(false);card?.tool(id);}if(previous!==id){controls.close();onToolChange(id);}syncTools();return true;}
 function syncTools(){
  for(const id of toolIds)get('nw-tool-'+id).setAttribute('aria-pressed',String(tools.current()===id));
  const key=get('nw-pref-move').value.toUpperCase()||'Q';hint.textContent=tools.current()==='road-create'?'Use the tool panel to create junctions and connect them':tools.current()==='road-shape'?'Use the tool panel for width, bends and fixed-endpoint control points':tools.current()==='road-topology'?'Split or cross a road · merge or weld a junction':tools.current()==='groups'?'Shift + click toggles · Shift + drag selects · use the tool panel for group tools':tools.current()==='vertices'?'Choose points or edges · click + on an edge to add a vertex':tools.current()==='frontage'?'Choose entrance face on map or by index':tools.current()==='land'?'Draw land on the map, or use exact numeric coordinates':tools.current()==='measure'?'Click two points to measure distance · Esc to exit':tools.current()==='protections'?'Review entity or relationship rules and locks':tools.current()==='workspace'?'Choose layers, preferences or diagnostics':key+' + drag moves · handles rotate/resize · '+get('nw-pref-pivot').value.toUpperCase()+' resets pivot · '+get('nw-pref-vertices').value.toUpperCase()+' edits vertices';
 }
 function panel(open){
  advanced.open=open;doc.body.classList.toggle('nw-show-all',open);generation.open=open;advancedButton.setAttribute('aria-expanded',String(open));
  if(open){doc.body.classList.remove('nw-inspector-hidden');inspectorToggle.setAttribute('aria-expanded','true');}
  // Relocate controls in the action itself, before queued canvas rendering.
  controls.close();controls.render(tools.current(),{advanced:open,busy:busy()});roadControls.render(tools.current(),{advanced:open,busy:busy(),...roadContext()});groupControls.render(tools.current(),{advanced:open,busy:busy(),...groupContext});workspaceControls.render(tools.current(),{advanced:open,busy:busy(),...workspaceContext});onLayout();
 }
 advancedButton.addEventListener('click',()=>panel(!advanced.open));
 advanced.addEventListener('toggle',()=>{if(doc.body.classList.contains('nw-show-all')!==advanced.open)panel(advanced.open);else advancedButton.setAttribute('aria-expanded',String(advanced.open));});
 if(fullControls)inspectorToggle.addEventListener('click',()=>{const hidden=doc.body.classList.toggle('nw-inspector-hidden');inspectorToggle.setAttribute('aria-expanded',String(!hidden));onLayout();});
 function syncInspectorReserve(){const width=aside.getBoundingClientRect().width;if(width>0){const reserve=Math.ceil(width)+32+'px';if(doc.body.style.getPropertyValue('--nw-inspector-reserve')!==reserve)doc.body.style.setProperty('--nw-inspector-reserve',reserve);}}
 const ro=fullControls&&typeof win.ResizeObserver==='function'?new win.ResizeObserver(()=>{syncInspectorReserve();onLayout(true);}):null;ro?.observe(aside,{box:'border-box'});
 syncTools();
 return Object.freeze({
  fullControls,
  mountCard(selectionMask,roadWidth,selectionCard){card=nwEditorCard(doc,aside,get('nw-map'),inspectorToggle,strip,selectionMask,roadWidth,selectionCard);},
  reposition:()=>card?.place(),
  pick:point=>card?.pick(point),dismiss:()=>card?.dismiss(),clearObject:()=>card?.clearObject(),
  activate,active:()=>tools.current(),
  setCommands(registry){commandSet=registry;commandMenu.connect(registry);contextual.connect(registry);},
  // The full workbench exposes the complete creation menu. Command
  // availability and physical validation still come from the registry.
  openContext:(x,y,kind,point)=>commandMenu.open(x,y,fullControls?undefined:kind,point),closeContext:()=>commandMenu.close(),
  canTranslate:()=>tools.current()==='select',
  canModifierTranslate:()=>tools.current()==='select',
  handleMode:()=>'all',
  render({review,gesture,buildingEdit=false,placement=false,roadDraft=false,error,inspection=null,roots=[],world=null}){
   workspaceContext={count:roots.length,frontage:!get('nw-frontage-pick').disabled};
   if(!review&&!gesture&&(!controls.allowed(tools.current())||!roadControls.allowed(tools.current(),inspection?.kind,roots.length)||!workspaceControls.allowed(tools.current(),workspaceContext)))tools.choose('select');
   controls.render(tools.current(),{advanced:doc.body.classList.contains('nw-show-all'),busy:!!review||!!gesture||roadDraft});
   roadControls.render(tools.current(),{advanced:doc.body.classList.contains('nw-show-all'),busy:!!review||!!gesture||roadDraft,kind:inspection?.kind,count:roots.length});
   groupContext={count:roots.length,areaCount:roots.filter(e=>['parcel','building'].includes(e.kind)).length,replicationCount:roots.filter(e=>['parcel','building','region','settlement'].includes(e.kind)).length,movable:roots.length>0&&roots.every(e=>['parcel','building','road','junction'].includes(e.kind))};
   groupControls.render(tools.current(),{advanced:doc.body.classList.contains('nw-show-all'),busy:!!review||!!gesture||roadDraft,...groupContext});
   workspaceControls.render(tools.current(),{advanced:doc.body.classList.contains('nw-show-all'),busy:!!review||!!gesture||roadDraft,...workspaceContext});
   const live=!!(roadDraft||gesture?.edit||gesture?.vertex),kind=live?'live':review?'review':error?'refused':'accepted';strip.dataset.state=kind;
   const label=placement?'Live placement':buildingEdit?'Editing building':live?'Unvalidated preview':review?(review.intent.operation==='city-palette'?'Ready to apply · Palette':'Ready to apply · '+review.effects.length+' affected record(s)'):error?'Edit refused · accepted city preserved':'Accepted city';
   let caption=label;
   if(!fullControls){
    const phase=error?'refused':review?'review':live||placement||buildingEdit?'live':'accepted';
    strip.dataset.state=phase;
    strip.hidden=phase==='accepted';
    if(phase!=='review')effects.open=false;
    // Keep risk warnings in view. Routine review metadata belongs with the diff.
    const preview=get('nw-preview-label'),access=get('nw-connectivity-review');
    if(phase==='review'){
     if(preview.parentElement!==effects)effects.insertBefore(preview,get('nw-effects'));
     if(access.dataset.loss==='false'&&access.textContent.endsWith('Access paths: no changes')){
      if(access.parentElement!==effects)effects.insertBefore(access,get('nw-effects'));
     }else if(access.parentElement===effects)effects.before(access);
    }else{
     if(preview.parentElement===effects)row.after(preview);
     if(access.parentElement===effects)effects.before(access);
    }
    const count=review?.effects.length;
    caption=error?'Edit blocked':review?'Review '+count+(count===1?' change':' changes'):placement?'Place on map':buildingEdit?'Edit building':live?'Preview':'';
    const cancel=get('nw-cancel'),action=error&&!review&&!live?'Dismiss':'Cancel';
    if(cancel.textContent!==action)cancel.textContent=action;
    const copy=get('nw-copy-error');
    if(copy)copy.hidden=!error||!get('nw-failed-request').value;
   }
   if(state.textContent!==caption)state.textContent=caption;
   // Keep relevant facts visible; IDs and the API remain the authority.
   const expanded=doc.body.classList.contains('nw-show-all');
   contextual.render(inspection,roots,world,expanded);
   const selection=roots.length===1?roots[0].id:String(roots.length),precision=get('nw-precision');
   if(precision&&(selection!==priorSelection||expanded!==priorAdvanced)){
    precision.open=expanded;
    if(!expanded&&tools.current()==='select'&&!aside.contains(doc.activeElement))aside.scrollTop=0;
    priorSelection=selection;priorAdvanced=expanded;
   }
   if(commandSet)for(const id of toolIds){const b=get('nw-tool-'+id),a=commandSet.describe(id);b.disabled=!a.enabled;b.title=a.reason||a.label;}
   if(commandSet){const a=commandSet.describe('api-playground');apiButton.disabled=!a.enabled;apiButton.title=a.reason||a.label;}
   if(fullControls)syncInspectorReserve();
   card?.update(inspection,roots,tools.current(),review);syncTools();
  },
  // Reserve unobscured screen space only. This cannot alter world geometry.
  safeRect(){
   const c=get('nw-map').getBoundingClientRect(),rail=Math.max(16,(c.width-1888)/2);
   const right=fullControls&&!doc.body.classList.contains('nw-inspector-hidden')?aside.getBoundingClientRect().left-c.left-16:c.width-rail;
   // Preserve the fit framing when the action bar appears or disappears.
   const b=fullControls?strip.getBoundingClientRect():{top:c.bottom-80};
   return {x:rail,y:12,width:Math.max(100,right-rail),height:Math.max(100,b.top-c.top-24)};
  },
  fit(bounds,fitCamera){
   return nwWorkbenchFit(bounds,this.safeRect(),get('nw-map').getBoundingClientRect(),fitCamera);
  }
 });
}

export function nwWorkbenchFit(bounds,safe,viewport,fitCamera){
 const next=fitCamera(bounds,safe.width,safe.height),limit=NW_LIMITS.coordinate;
 next.x=Math.max(-limit,Math.min(limit,next.x-(safe.x+safe.width/2-viewport.width/2)/next.zoom));
 next.y=Math.max(-limit,Math.min(limit,next.y+(safe.y+safe.height/2-viewport.height/2)/next.zoom));
 return next;
}

// Per mounted editor. Only camera draws participate in the pressure estimate.
// Keep eight durations, not device identifiers, image references or map snapshots.
export function nwCreateNavigationBudget(){
 const recent=[];
 let scope=null,fullMs=null,level=0,changed=-Infinity;
 function reset(){recent.length=0;scope=null;fullMs=null;level=0;changed=-Infinity;}
 function configure(key){
  if(scope!==key){reset();scope=key;}
 }
 function sample(ms,full){
  if(!Number.isFinite(ms)||ms<0||scope===null)return;
  if(recent.length===8)recent.shift();
  recent.push(ms);
  if(full)rememberFull(ms);
 }
 function rememberFull(ms){
  if(scope!==null&&Number.isFinite(ms)&&ms>=0)fullMs=fullMs===null?ms:fullMs*.75+ms*.25;
 }
 function delay(held=false){
  if(recent.length<8||fullMs===null)return 160;
  // Leave room for a gap between drag events. Release submits its own
  // camera frame, which can use the shorter settling interval.
  if(held)return Math.min(240,Math.round(80+.7*fullMs));
  return Math.min(110,Math.round(80+.15*fullMs));
 }
 function read(){
  const ready=recent.length===8;
  return {samples:recent.length,ready,fullMs:ready?fullMs:null,
   slow:ready&&recent.slice(-5).filter(ms=>ms>33).length>=3,
   fast:ready&&recent.every(ms=>ms<22)};
 }
 function detail(now){
  const {slow,fast}=read();
  if(now-changed>=250){
   const next=slow?Math.min(2,level+1):fast?Math.max(0,level-1):level;
   if(level!==next){level=next;changed=now;}
  }
  return level;
 }
 return {configure,reset,sample,read,detail,rememberFull,delay};
}

// Camera changes are synchronous. Only the drawing is deferred. A full draw
// (selection, edit, replacement) supersedes both pending navigation callbacks.
export function nwCreateMapFrames(win,draw,delay=()=>160){
 let frame=null,idle=null,moving=false;
 function stopIdle(){
  if(idle!==null)win.clearTimeout(idle);
  idle=null;
 }
 function cancel(){
  if(frame!==null)win.cancelAnimationFrame(frame);
  frame=null;moving=false;stopIdle();
 }
 function queue(navigate=false,restoring=false){
  if(navigate){moving=true;stopIdle();}
  if(frame!==null)return;
  const ticket=win.requestAnimationFrame(()=>{
   if(frame!==ticket)return;
   frame=null;
   const active=moving;moving=false;stopIdle();
   if(draw(active,restoring&&!active)){
    // Start the quiet interval after submission, even on a slow overview.
    const restore=win.setTimeout(()=>{
     if(idle!==restore)return;
     idle=null;queue(false,true);
    },delay());
    idle=restore;
   }
  });
  frame=ticket;
 }
 return {queue,cancel,pending:()=>frame!==null||idle!==null};
}

export function nwMapBacking(w,h,ratio){
 const pixels=8388608,edge=8192;
 const dpr=Math.min(ratio,edge/Math.max(w,h),Math.sqrt(pixels/(w*h)));
 const limited=dpr<ratio||Math.round(w*ratio)*Math.round(h*ratio)>pixels;
 const size=limited?Math.floor:Math.round;
 return {width:Math.max(1,size(w*dpr)),height:Math.max(1,size(h*dpr)),dpr,limited};
}

// RI-01. Reuse the mounted editor controls so shortcuts, drafts and review
// all continue to operate on the same nodes. No scene or history state here.
export function nwArrangeEditor(doc){
 const get=id=>doc.getElementById('nw-'+id),make=(tag,cls,text)=>{
  const el=doc.createElement(tag);el.className=cls;if(text)el.textContent=text;return el;
 };
 const bar=doc.querySelector('header .nw-document'),rail=doc.querySelector('header .nw-tools');
 const aside=doc.querySelector('main aside'),map=get('map').parentElement;
 const heading=bar.querySelector('h1'),open=get('open').closest('label');
 const style=make('style','ri-style');
 style.textContent=`
 body.ri{--ink:#142e30;--jade:#126b5c;--line:#d8e1dc;--paper:#fcfcf8;grid-template-columns:minmax(0,1fr);color:var(--ink)}
 .ri>header{display:contents}
 .ri>main{grid-column:1;grid-row:2;min-width:0;position:relative}
 .ri>footer{grid-row:3;grid-column:1/-1;position:relative;display:flex;align-items:center;flex-wrap:nowrap;gap:12px;height:28px;box-sizing:border-box;padding:0 16px;background:#f7f9f5;border-top:1px solid var(--line);min-width:0;color:#34534d;font-size:12px}
 .ri footer #nw-feedback{min-width:0;flex:1;padding-left:18px;position:relative;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 .ri #nw-feedback:before{content:'✓';position:absolute;left:0;top:50%;transform:translateY(-50%);font:bold 12px/14px system-ui;color:#126b5c}
 .ri footer [data-level=warning]{color:#82500a;font-weight:600}
 .ri footer [data-level=error]{color:#a6372a;font-weight:600}
 .ri #nw-feedback[data-level=warning]:before{content:'!';color:#704200;background:#ffdf98;text-align:center;width:14px;border-radius:50%}
 .ri #nw-feedback[data-level=error]:before{content:'×';background:#ac392b;color:white;text-align:center;width:14px;border-radius:50%}
 .ri #nw-map-info{display:flex;align-items:center;gap:12px;border:0;background:none;padding:0;color:inherit;font:inherit;white-space:nowrap;cursor:pointer}
 .ri #nw-map-info:before{content:'';position:absolute;inset:0}
 .ri #nw-map-info:after{content:'';width:6px;height:6px;border:solid var(--jade);border-width:1.5px 1.5px 0 0;transform:translateY(2px) rotate(-45deg)}
 .ri #nw-map-info[aria-expanded=true]:after{transform:translateY(-2px) rotate(135deg)}
 .ri>footer:has(#nw-map-info:is(:hover,[aria-expanded=true])){background:#e9f2ea}
 .ri #nw-map-info:focus-visible{outline:2px solid var(--jade);outline-offset:2px}
 .ri .ri-info-label{display:none;font-weight:600}
 .ri #nw-map-info-panel{inset:auto 8px 35px auto;max-height:calc(100dvh - 50px);overflow-wrap:anywhere}
 .ri #nw-map-info-panel>*:not([hidden]){display:block}
 .ri #nw-map-info-panel strong{font-size:15px;margin-bottom:4px}
 .ri #nw-map-info-panel #nw-history{font-size:12px;color:#536b63}
 .ri .ri-full-status{margin:12px 0 0;padding-top:10px;border-top:1px solid var(--line);white-space:pre-wrap;user-select:text}
 @media(max-width:680px){
  .ri>footer{padding:0 10px;height:34px;gap:8px}
  .ri .ri-info-label{display:block}
  .ri .ri-map-totals{display:none}
  .ri #nw-map-info-panel{bottom:40px}
 }
 .ri .nw-document{grid-column:1/-1;grid-row:1;display:flex;gap:5px;background:#132f31;color:#f4f6ed;padding:10px 15px;box-sizing:border-box;box-shadow:0 2px 8px #142b2720}
 .ri .nw-document h1{display:flex;align-items:center;gap:10px;font-size:18px;letter-spacing:-.6px;margin:0 auto 0 0;white-space:nowrap}
 .ri .nw-document h1 svg{width:31px;height:31px;color:#dfbb77}
 .ri :where(header,aside,#nw-review-strip) button,.ri .nw-tool-popup>summary{border-radius:7px;border:1px solid var(--line);background:#f1f5ef;color:#203c37;font-size:12px;font-weight:550;padding:7px 10px;cursor:pointer;transition:background-color .12s,color .12s}
 .ri :where(header,aside,#nw-review-strip) button:disabled{cursor:default;opacity:.48}
 .ri :where(header,aside,#nw-review-strip) button:enabled:hover,.ri .nw-tool-popup>summary:hover{background:#dcebe3;color:#124b40}
 .ri :where(header,aside,#nw-review-strip) :focus-visible{outline:2px solid #c6953b;outline-offset:2px}
 .ri .nw-document>button{display:inline-flex;align-items:center;gap:7px;min-height:34px;border-color:transparent;background:transparent;color:#f1f5ef;box-sizing:border-box}
 .ri .nw-document>button:enabled:hover,.ri #nw-inspector-toggle[aria-expanded=true]{background:#325451;color:white}
 .ri .nw-document #nw-generation-studio{background:#eed29b;color:#24352e;margin-left:8px;border:0;padding:9px 15px}
 .ri header svg{width:17px;height:17px;flex:none;pointer-events:none}
 .ri .nw-tools{display:none}
 .ri #nw-apply:enabled{background:var(--jade);color:white}
 .ri #nw-generation>div,.ri.nw-show-all #nw-generation>div{position:static;display:grid;gap:4px;padding:4px;width:auto;border:0;box-shadow:none}
 .ri #nw-generation label{padding:0;margin:0;min-width:0}
 .ri #nw-generation>div>*{min-width:0}
 .ri .ri-camera{position:absolute;top:14px;left:16px;z-index:5;display:flex;align-items:center;gap:3px;padding:4px 6px;background:var(--paper);border:1px solid #25423824;box-shadow:0 3px 13px #22332e18;border-radius:10px}
 .ri .ri-camera button{background:none;border:none;cursor:pointer;padding:5px 9px;font-weight:600;border-radius:6px;color:var(--ink)}
 .ri .ri-camera button:hover{background:#e2ede6}
 .ri #nw-zoom{font-size:11px;font-variant-numeric:tabular-nums;min-width:64px;text-align:center}
 .ri #nw-fit{border-right:1px solid var(--line);border-radius:4px;font-size:12px}
 .ri #nw-hover{display:none}
 .ri #nw-map-quality{top:92px}
 .ri main aside{border:1px solid #183f3526;background:var(--paper);border-radius:14px;box-shadow:0 6px 26px #152e2821;padding:16px;scrollbar-width:thin;overscroll-behavior:contain}
 .ri aside h2{font-size:17px;letter-spacing:-.4px;margin:0 0 14px;padding-bottom:12px;border-bottom:1px solid var(--line)}
 .ri aside :is(input:not([type=checkbox],[type=radio]),select){border:1px solid #cbd8d2;border-radius:6px;padding:6px;box-sizing:border-box;max-width:100%;min-width:0}
 .ri aside summary{font-size:12px;padding:9px 2px}
 .ri aside details[open]>summary{color:var(--jade)}
 .ri aside .nw-options{display:grid;gap:7px;margin:10px 0;padding:12px;background:#edf3ef;border-radius:9px}
 .ri aside .nw-options label{display:flex;align-items:center;justify-content:space-between;gap:6px}
 .ri aside .nw-options label:has(input[type=checkbox]){justify-content:flex-start}
 .ri aside .nw-options select{max-width:54%}
 .ri .nw-tool-popup>div{position:static;box-sizing:border-box;width:100%;max-height:none;padding:8px;box-shadow:none}
 .ri .nw-transform-extras{display:flex;flex-wrap:wrap;margin:10px 0}
 .ri .nw-tool-popup[open]{flex-basis:100%}
 .ri #nw-tool-hint,.ri #nw-tool-availability{display:block;line-height:1.5;font-size:11px;color:#516961;margin:7px 0}
 .ri #nw-review-strip{border-radius:11px;box-shadow:0 3px 14px #28392c14;background:#fcfdf9f7;padding:9px 12px}
 .ri .ri-transform details.ri-precise{border-top:1px solid var(--line);margin:10px 0}
 .ri aside .ri-precise>summary{padding:12px 0}
 .ri .ri-transform .nw-options[hidden]{display:none!important}
 .ri .ri-transform .nw-options:before{font-size:12px;font-weight:700}
 .ri #nw-move-options:before{content:'Move'}
 .ri #nw-rotate-options:before{content:'Rotate'}
 .ri #nw-scale-options:before{content:'Scale'}
 .ri .nw-document #nw-generation-studio:hover{background:#ffe2ad}
 .ri .ri-camera button:focus-visible{outline:2px solid var(--jade)}
 .ri .nw-document>button{font-size:13px}
 .ri #nw-map-quality{max-width:38%}
 .ri .ri-precise>summary{cursor:pointer}
 .ri.nw-show-all .ri-precise{display:block}
 .ri .ri-camera #nw-zoom-out,.ri .ri-camera #nw-zoom-in{font-size:16px}
 .ri .nw-document #nw-generation-studio{white-space:nowrap}
 .ri :is(#nw-tool-hint,#nw-tool-availability):empty{display:none}
 .ri .nw-document>button:disabled{opacity:.45;color:white;background:none}
 .ri .nw-document>button[hidden]{display:none}
 .ri .ri-transform:has(#nw-move-options[hidden]) .ri-precise{display:none}
 .ri .ri-more>section{display:flex;gap:5px;flex-wrap:wrap;margin:0 0 12px}
 .ri .ri-more h3{width:100%;margin:5px 0;font-size:12px;color:#516961}
 .ri .ri-more button[aria-pressed=true]{background:var(--jade);color:white}
 .ri .ri-more #nw-generation{width:100%}
 .ri .ri-more #nw-generation>div{grid-template-columns:minmax(0,1fr)}
 .ri .ri-more #nw-generation:not([open])>div{display:none}
 .ri >header #nw-recovery-warning:not([hidden]){position:fixed;z-index:65;top:60px;left:20%;max-width:60%;background:#fff6d4;padding:12px}
 .ri #nw-review-state:before{content:'';display:inline-block;background:#2c9070;width:7px;height:7px;border-radius:50%;margin-right:8px}
 .ri #nw-review-strip[data-state=refused] #nw-review-state:before{background:#bc5137}
 .ri #nw-review-strip:is([data-state=live],[data-state=review]) #nw-review-state:before{background:#c69132}
 .ri .nw-document{flex-wrap:nowrap;height:55px;gap:4px}
 .ri .nw-document h1{margin:0 9px 0 0;padding-right:16px;border-right:1px solid #ffffff30}
 .ri .nw-document>button{white-space:nowrap;justify-content:center;min-width:34px}
 .ri .nw-document>button[aria-expanded=true]{background:#325451}
 .ri .nw-document :is(#nw-save,#nw-undo,#nw-redo,#nw-settings){font-size:0;gap:0;padding:7px}
 .ri #nw-file:after{content:'';width:5px;height:5px;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:translateY(-2px) rotate(45deg)}
 .ri .ri-map-name{flex:1;min-width:0;text-overflow:ellipsis;white-space:nowrap;overflow:hidden;text-align:center;font-size:13px;color:#cee1d9}
 .ri .ri-dropdown{position:fixed;inset:60px 10px auto auto;margin:0;box-sizing:border-box;width:min(340px,100vw - 20px);max-height:calc(100dvh - 76px);overflow:auto;background:var(--paper);color:var(--ink);border:1px solid var(--line);border-radius:12px;box-shadow:0 10px 32px #11292436;padding:16px;font:13px/1.5 system-ui}
 .ri #nw-file-panel{right:auto;width:186px;padding:6px}
 .ri #nw-file-panel button{display:flex;align-items:center;gap:11px;width:100%;padding:10px;background:transparent;border:0;text-align:left}
 .ri #nw-file-panel button:enabled:hover{background:#e1eee6}
 .ri #nw-file-panel svg{color:var(--jade)}
 .ri #nw-settings-panel label{display:flex;align-items:center;gap:8px;margin:10px 0}
 .ri #nw-settings-panel input{accent-color:var(--jade)}
 .ri #nw-preferences{border-top:1px solid var(--line);padding-top:10px}
 .ri #nw-preferences summary{cursor:pointer;font-weight:600}
 .ri #nw-preferences label{justify-content:space-between}
 .ri #nw-preferences input{width:82px;min-width:0;padding:5px;border:1px solid #baccc3;border-radius:5px}
 .ri #nw-pref-save{background:var(--jade);color:white}
 @media(max-width:940px){
  .ri .nw-document{padding:7px;gap:3px;height:49px}
  .ri .nw-document h1{font-size:15px}
  .ri .nw-document :is(#nw-png-open,#nw-inspector-toggle){font-size:0;gap:0;padding:7px}
  .ri .ri-dropdown{top:54px}
 }
 @media(max-width:700px){
  .ri .nw-document h1{font-size:0;gap:0;padding-right:6px;margin:0}
  .ri .nw-document #nw-generation-studio{font-size:11px;padding:7px;margin:0}
  .ri .ri-camera{left:6px;top:6px}.ri main aside{max-width:calc(100% - 12px);min-width:0;right:6px}
 }
 @media(max-width:540px){
  .ri .nw-document :is(#nw-save,#nw-png-open){display:none}
  .ri .ri-map-name{visibility:hidden;width:0}
 }
 @media(max-width:420px){
  .ri .nw-document #nw-generation-studio{font-size:0;gap:0}
  .ri .nw-document{gap:2px;padding-inline:4px}
 }
 `;
 doc.head.append(style);
 const paths={
  settings:'M10 2h4l.6 2.6 2 .9 2.4-1.3 2.8 3-1.4 2.2.8 2.1 2.3.6-.4 3.6-2.6.3-1.2 2 1 2.2-3.4 2-1.8-1.9-2.2.3-1.1 2.2-3.6-1 .1-2.5-1.9-1.3-2.3.8-1.8-3.4 2-1.7-.2-2.3-2.4-1 .9-3.6 2.6.1L7 5.5 9.4 4.6zM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  save:'M4 3h13l4 4v14H3V3zM8 3v6h8V3M7 21v-8h10v8',
  open:'M3 18V5h7l2 3h9v3M2 20l4-9h16l-4 9z',
  'png-open':'M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6',
  undo:'M9 5l-6 6 6 6M3 11h11q7 0 7 8',redo:'M15 5l6 6-6 6M21 11H10q-7 0-7 8',
  'inspector-toggle':'M3 6h18M3 17h18M8 3v6m8 5v6',
  'generation-studio':'M2 19l7-13 4 7 3-4 6 10zM6 12l3 2 3-2',
  add:'M12 4v16M4 12h16',
 };
 function icon(node,key){
  const ns='http://www.w3.org/2000/svg',svg=doc.createElementNS(ns,'svg'),path=doc.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  for(const [k,v] of Object.entries({fill:'none',stroke:'currentColor','stroke-width':'1.7','stroke-linecap':'round','stroke-linejoin':'round',d:paths[key]}))path.setAttribute(k,v);
  svg.append(path);node.prepend(svg);
 }
 // Keep the existing command targets mounted for shortcuts and Add actions.
 rail.hidden=true;
 heading.title=heading.textContent;heading.textContent='MappoStudio';icon(heading,'generation-studio');
 const navButton=(key,name)=>{
  const el=make('button','',name);el.type='button';el.id='nw-'+key;el.title=name;el.setAttribute('aria-label',name);
  return el;
 };
 function disclosure(key,name,parent=bar){
  const trigger=navButton(key,name),panel=make('section','ri-dropdown');
  panel.id=trigger.id+'-panel';panel.popover='auto';panel.setAttribute('aria-label',name);
  trigger.popoverTargetElement=panel;trigger.setAttribute('aria-controls',panel.id);
  trigger.setAttribute('aria-expanded','false');
  panel.addEventListener('beforetoggle',event=>{
   const shown=event.newState==='open';
   trigger.setAttribute('aria-expanded',String(shown));
   if(shown&&key==='file')panel.style.left=Math.max(6,trigger.getBoundingClientRect().left)+'px';
  });
  // Keep the editor's map shortcuts out of the open disclosure.
  panel.addEventListener('keydown',event=>event.stopPropagation());
  trigger.addEventListener('keydown',event=>{
   if(panel.matches(':popover-open'))event.stopPropagation();
  });
  doc.addEventListener('focusin',event=>{
   if(panel.matches(':popover-open')&&event.target!==trigger&&!panel.contains(event.target))panel.hidePopover();
  });
  parent.append(trigger,panel);
  return panel;
 }
 bar.prepend(heading);
 const files=disclosure('file','File');
 rail.append(open);
 for(const [key,name] of [['open','Open map…'],['save','Save map'],['png-open','Export PNG…']]){
  const target=get(key),item=navButton('file-'+key,name);
  icon(item,key);files.append(item);
  const sync=()=>{item.disabled=target.disabled;};
  new doc.defaultView.MutationObserver(sync).observe(target,{attributes:true,attributeFilter:['disabled']});sync();
  item.addEventListener('click',()=>{files.hidePopover();get('file').focus();target.click();});
 }
 const mapName=make('span','ri-map-name');mapName.id='nw-map-name';
 for(const [key,name] of [['save','Save map'],['undo','Undo'],['redo','Redo'],['png-open','Export'],['generation-studio','Generation Studio'],['inspector-toggle','Tools']]){
  const el=get(key);
  if(key==='png-open')bar.append(mapName);
  if(key==='generation-studio')el.removeAttribute('style');
  el.textContent=name;el.title=key==='png-open'?'Export PNG':name;el.setAttribute('aria-label',el.title);
  icon(el,key);bar.append(el);
 }
 const settings=disclosure('settings','Settings');
 icon(get('settings'),'settings');
 const prefs=get('preferences');
 prefs.querySelector('summary').textContent='Keyboard shortcuts';
 settings.append(make('strong','','Editor settings'),get('auto-commit-gesture').closest('label'));
 const actions=get('review-strip'),diagnostic=get('diagnostic'),technical=get('diagnostic-technical');
 actions.hidden=true;
 const copy=make('button','','Copy error report'),notice=make('div','ri-copy-notice');
 copy.id='nw-copy-error';copy.type='button';copy.hidden=true;
 notice.setAttribute('role','status');
 get('cancel').before(copy);get('review-main').after(notice);
 const field=get('failed-request');
 let attempt=0;
 function resetCopy(){
  attempt++;notice.textContent='';
 }
 new doc.defaultView.MutationObserver(resetCopy).observe(get('blocked-banner'),{attributes:true,attributeFilter:['hidden'],childList:true,subtree:true,characterData:true});
 copy.addEventListener('click',async()=>{
  const text=field.value,id=++attempt;
  if(!text)return;
  try{
   await doc.defaultView.navigator.clipboard.writeText(text);
   if(id===attempt&&field.value===text)notice.textContent='Error report copied';
  }catch{
   if(id!==attempt||field.value!==text||actions.hidden)return;
   technical.querySelector('summary').after(get('failed-request-panel'));
   technical.open=true;
   get('failed-request-panel').querySelector('details').open=true;
   notice.textContent='Report selected. Press Ctrl+C or ⌘C to copy.';
   field.focus();field.select();
   doc.defaultView.requestAnimationFrame(()=>field.scrollIntoView({block:'nearest'}));
  }
 });
 get('review-details').querySelector('summary').textContent='Affected records';
 // Keep the reason and focus action visible, with the full evidence one click away.
 const banner=get('blocked-banner');
 banner.removeAttribute('style');
 diagnostic.before(banner);
 technical.querySelector('summary').textContent='Technical details';
 for(const child of [...diagnostic.children]){
  if(child!==technical)technical.append(child);
 }
 actions.addEventListener('toggle',event=>{
  if(event.target===technical||event.target===get('review-details'))actions.scrollTop=0;
 },true);
 // The workbench relocates these fields on its first render and mode changes.
 settings.addEventListener('beforetoggle',event=>{
  if(event.newState!=='open')return;
  if(prefs.parentElement!==settings)prefs.open=false;
  settings.append(get('transform-guides').closest('label'),prefs);
 });
 // Keep the live region outside the disclosure button so assistive technology
 // can announce messages even when the details are closed.
 const footer=doc.querySelector('footer'),source=get('status'),counts=get('counts');
 source.hidden=true;source.removeAttribute('role');
 const message=make('span','',source.textContent);
 message.id='nw-feedback';message.setAttribute('role','status');message.setAttribute('aria-atomic','true');
 const revision=get('revision').parentElement;
 const info=disclosure('map-info','Map details',footer),toggle=get('map-info');
 const summary=make('span','ri-map-totals'),full=make('p','ri-full-status');
 const infoLabel=make('span','ri-info-label','Map details');
 toggle.replaceChildren(summary,infoLabel);
 info.append(get('title'),counts,revision,get('history'),full);
 footer.replaceChildren(source,message,toggle,info,get('identity'));
 const syncTotals=()=>{summary.textContent=counts.textContent;};
 new doc.defaultView.MutationObserver(syncTotals).observe(counts,{childList:true});
 syncTotals();
 const syncMessage=()=>{
  full.textContent=message.textContent;
  full.dataset.level=message.dataset.level;
  full.hidden=message.scrollWidth<=message.clientWidth;
 };
 const watchMessage=new doc.defaultView.MutationObserver(syncMessage);
 const watchSize=new doc.defaultView.ResizeObserver(syncMessage);
 info.addEventListener('beforetoggle',event=>{
  watchMessage.disconnect();watchSize.disconnect();
  if(event.newState==='open'){
   syncMessage();watchSize.observe(message);
   watchMessage.observe(message,{childList:true,attributes:true,attributeFilter:['data-level']});
  }
 });
 const camera=make('div','ri-camera');camera.setAttribute('role','group');camera.setAttribute('aria-label','Map view');
 for(const key of ['fit','zoom-out','zoom','zoom-in'])camera.append(get(key));
 const add=make('button','');add.id='nw-add';add.type='button';add.title='Add to map';
 add.setAttribute('aria-label','Add to map');icon(add,'add');
 map.append(add,camera);
 const transform=make('section','ri-transform');
 const precise=make('details','ri-precise');precise.id='nw-precision';
 precise.append(make('summary','','Precision controls'),get('move-options'),get('rotate-options'),get('scale-options'));
 transform.append(get('tool-hint'),get('transform-extras'),get('tool-availability'),precise);
 const label=get('preview-label');
 const syncLabel=()=>label.classList.toggle('ri-duplicate',label.textContent==='Accepted city'||label.textContent===get('review-state').textContent);
 new doc.defaultView.MutationObserver(syncLabel).observe(label,{childList:true,subtree:true,characterData:true});
 syncLabel();
 get('selection-actions').after(transform);
 // Keep secondary commands mounted for existing shortcuts and inspector workflows.
 const more=make('details','ri-more');
 more.append(make('summary','','More tools'));
 get('advanced').before(more);
 function moveControl(key,target){
  const el=get(key),item=key==='paint-open'?el.parentElement:el.closest('label')||el;
  target.append(item);
  return item;
 }
 for(const [name,...keys] of [
  ['Selection','tool-groups','tool-vertices'],
  ['Networks','draw-path','tool-road-create','tool-road-shape','tool-road-topology','tool-frontage','bridge-toggle'],
  ['Appearance','paint-open','scatter-toggle','stamps-toggle','palette-open','style-open'],
  ['Workspace','tool-workspace','tool-protections','all-controls','open-api-playground'],
  ['Quick start','generation','playground','generate']
 ]){
  const section=make('section','');
  section.append(make('h3','',name));more.append(section);
  for(const key of keys)moveControl(key,section);
 }
 for(const key of ['tool-select','tool-measure','tool-land','terrain-toggle','water-toggle','draw-road'])moveControl(key,rail);
 function revealTool(event){
  const button=event.target.closest('button');if(!button)return;
  if(button.id.startsWith('nw-tool-')||button===get('all-controls')){
   doc.defaultView.requestAnimationFrame(()=>{
    if(button===get('tool-select'))aside.scrollTop=0;
    else if(button===get('all-controls')&&get('advanced').open)get('advanced').scrollIntoView({block:'start'});
    else if(button.getAttribute('aria-pressed')==='true'){
     const panel=aside.querySelector('.nw-road-panel:not([hidden])');
     if(panel)panel.scrollIntoView({block:'nearest'});
    }
   });
  }
 }
 rail.addEventListener('click',revealTool);
 more.addEventListener('click',revealTool);
 doc.body.classList.add('ri');
}

// Quick edits are bound to one accepted selection. Previews never mutate the world.
// Allocate integer percentages by largest remainder. Keep the dragged value
// fixed and retain the other colors' proportions, even on a long drag.
export function nwPaletteShares(weights,index=-1,value=0){
 const total=weights.reduce((sum,w,i)=>i===index?sum:sum+w,0);
 const raw=weights.map((w,i)=>i===index?value:(100-value)*(total?w/total:1/(weights.length-1)));
 const result=raw.map(Math.floor),order=raw.map((_,i)=>i).filter(i=>i!==index);
 order.sort((a,b)=>(raw[b]-result[b])-(raw[a]-result[a]));
 let rest=100-result.reduce((a,b)=>a+b,0);
 for(const i of order){if(rest<=0)break;result[i]++;rest--;}
 return result;
}
const nwCardNames={building:'Building',parcel:'Parcel',settlement:'Settlement',region:'Region',junction:'Junction',accessPath:'Access path',bridgeSpan:'Bridge',terrainBand:'Terrain',waterBody:'Water'};
function nwElementLabel(kind,payload){
 if(kind==='waterBody')return ({river:'River',lake:'Lake',ocean:'Ocean'})[payload?.waterKind]||'Water';
 return kind==='road'?'Road':nwCardNames[kind];
}

// Use the existing hover result only after the pointer settles. The hint
// never performs another hit test or participates in map pointer events.
export function nwCursorTooltip(doc,win,canvas,target){
 const tip=doc.createElement('div');
 tip.id='nw-cursor-tip';tip.hidden=true;tip.setAttribute('role','tooltip');
 tip.style.cssText='position:fixed;pointer-events:none;user-select:none;z-index:20;max-width:min(260px,calc(100vw - 48px));overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:#153b37;color:#fffdf6;border:1px solid #ffffff36;border-radius:7px;padding:6px 10px;font:600 12px/1.35 system-ui;box-shadow:0 3px 12px #142d2a30';
 doc.body.append(tip);
 let timer=null;
 function hide(){
  if(timer!==null)win.clearTimeout(timer);
  timer=null;tip.hidden=true;
 }
 canvas.addEventListener('pointermove',e=>{
  hide();
  if(e.buttons||e.pointerType==='touch')return;
  const x=e.clientX,y=e.clientY;
  timer=win.setTimeout(()=>{
   timer=null;
   if(doc.hidden||doc.elementFromPoint(x,y)!==canvas)return;
   const entity=target();
   if(!entity)return;
   const type=typeof entity==='string'?entity:nwElementLabel(entity.kind,entity.payload);
   if(!type)return;
   const name=entity.payload?.label||entity.payload?.name;
   const title=doc.createElement('div');
   title.style.cssText='overflow:hidden;text-overflow:ellipsis';
   title.textContent=typeof name==='string'&&name.trim()?type+' · '+name.trim():type;
   tip.replaceChildren(title);
   if(entity.overlapHint){
    const hint=doc.createElement('div');hint.style.cssText='color:#f3d498;font-weight:500;margin-top:2px;white-space:normal';
    hint.textContent=entity.overlapHint;tip.append(hint);
   }
   tip.hidden=false;
   const rect=canvas.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight;
   const left=x+16+w<=rect.right-5?x+16:x-w-12;
   const top=y+20+h<=rect.bottom-5?y+20:y-h-12;
   tip.style.left=Math.max(rect.left+5,left)+'px';
   tip.style.top=Math.max(rect.top+5,top)+'px';
  },450);
 });
 for(const event of ['pointerleave','pointercancel','contextmenu','wheel'])canvas.addEventListener(event,hide);
 for(const event of ['pointerdown','keydown','visibilitychange'])doc.addEventListener(event,hide,true);
 win.addEventListener('blur',hide);
 return hide;
}
function nwCompactSelection(doc,aside,api,close){
 const get=id=>doc.getElementById('nw-'+id);
 function node(tag,cls,text){
  const n=doc.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;
 }
 const box=node('section','ri-quick ri-object'),metrics=node('div','q-metrics'),body=node('div','q-body');
 const primary=node('div','q-actions'),foot=node('div','q-foot'),extra=node('div','q-actions q-extra'),message=node('div','q-note');
 message.setAttribute('role','status');box.append(metrics,body,primary,message,foot,extra);
 aside.querySelector('h2').after(box);
 let last=null,blocked=false,heading='',details=false;
 function button(parent,text,fn,cls=''){
  const b=node('button',cls,text);b.type='button';b.onclick=fn;parent.append(b);return b;
 }
 function expand(open){
  extra.hidden=!open;more.textContent=open?'Less  ⌃':'More  ⌄';more.setAttribute('aria-expanded',String(open));
 }
 const more=button(foot,'More',()=>expand(extra.hidden));
 button(foot,'Focus',()=>api.run('focus'),'q-link');
 function detailed(open){
  details=open;aside.classList.toggle('ri-detail',open);
  box.hidden=open;aside.scrollTop=0;
 }
 const back=button(aside,'‹ Back to selection',()=>detailed(false),'q-back ri-object');
 box.after(back);
 function reset(){leaveCharacter();expand(false);detailed(false);}
 function action(parent,text,id,cls=''){
  const command=api.describe(id);
  if(!command?.visible)return;
  const b=button(parent,text,()=>api.run(id),cls);
  b.disabled=!command.enabled;b.title=command.reason||text;
 }
 function mapButton(parent,text,id){
  const b=button(parent,text,()=>{get(id).click();if(!get('apply').disabled||['junction-weld','water-island','water-reshape'].includes(id))close();});
  if(id==='junction-weld')b.className='q-main';
  b.disabled=blocked||get(id).disabled;
 }
 function fact(label,value){
  const item=node('div');item.append(node('small','',label),node('strong','',value));metrics.append(item);
 }
 function note(text,error=false){message.textContent=text;message.hidden=!text;message.dataset.error=String(error);}
 function field(label,control,parent=body){
  const row=node('label','q-field');row.append(node('span','',label),control);parent.append(row);
 }
 function edit(request){
  const error=api.apply(request);
  if(error){
   // The action bar owns review instructions and reported failures.
   if(blocked||!get('blocked-banner').hidden)note('');
   else note(error,true);
  }
  return !error;
 }
 function roofControls(id,roof){
  const setting=(key,value)=>({operation:'roof-setting',targetId:id,key,value});
  function group(title){
   const section=node('div','q-roof'),choices=node('div','q-choices');
   choices.setAttribute('role','group');choices.setAttribute('aria-label',title);
   section.append(node('strong','',title),choices);body.append(section);return choices;
  }
  function option(parent,key,title,value,active){
   const request=setting(key,value);
   const b=button(parent,title,()=>{api.cancel();if(!active)edit(request);});
   b.disabled=blocked;b.setAttribute('aria-pressed',String(active));
   b.onpointerenter=e=>{if(!blocked&&!active&&e.pointerType==='mouse'&&!e.buttons)api.preview(request);};
   b.onpointerleave=()=>api.cancel();
   return b;
  }
  for(const [key,label,values] of [['profile','Roof style',['auto','gabled','hipped','flat']],['material','Material',['auto','tile','slate','thatch','stone']]]){
   const choices=group(label);
   for(const value of values)option(choices,key,value[0].toUpperCase()+value.slice(1),value,roof[key]===value);
  }
  const colors=group('Roof color');colors.classList.add('q-colors');
  const swatches=[['Clay','#ad543a'],['Ochre','#bd8941'],['Moss','#557765'],['Blue slate','#526980'],['Plum','#79576b'],['Charcoal','#43454b']];
  for(const [name,hex] of swatches){
   const b=option(colors,'color',name,hex+'ff',roof.color===hex);
   b.title=name;b.setAttribute('aria-label',name);b.className='q-swatch';b.style.backgroundColor=hex;
   b.textContent=roof.color===hex?'✓':'';
  }
  const picker=node('input');picker.type='color';picker.value=roof.color;picker.disabled=blocked;
  picker.title='Custom roof color';picker.setAttribute('aria-label',picker.title);
  picker.oninput=()=>api.preview(setting('color',picker.value+'ff'));
  picker.onchange=()=>{
   api.cancel();
   if(picker.value!==roof.color&&!edit(setting('color',picker.value+'ff')))picker.value=roof.color;
  };
  picker.onblur=()=>{api.cancel();picker.value=roof.color;};
  colors.append(picker);
  const reset=button(colors,'Reset',()=>edit(setting('color',null)));
  reset.title='Use the inherited roof color or material default';reset.disabled=blocked||!roof.custom;
 }
 const characterIcons={
  color:'M12 2C10 6 5 10 5 14a7 7 0 0 0 14 0C19 10 14 6 12 2ZM9 14a3 3 0 0 0 3 3',
  profile:'M2 13 12 4l10 9M5 11v9h14v-9',
  material:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  visualHeightMetres:'M12 3v18m-5-13 5-5 5 5M7 16l5 5 5-5'
 };
 function characterIcon(key){
  const ns='http://www.w3.org/2000/svg',svg=doc.createElementNS(ns,'svg'),path=doc.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  path.setAttribute('d',characterIcons[key]);svg.append(path);return svg;
 }
 const characterPage=node('div','q-body q-palette');
 characterPage.hidden=true;box.append(characterPage);
 let paletteTarget=null,paletteKey=null;
 function leaveCharacter(){
  paletteTarget=paletteKey=null;characterPage.hidden=true;box.classList.remove('q-painting');
 }
 const library=nwCharacterLibrary(()=>doc.defaultView.localStorage);
 let personal=false,lastPresetClick=null;
 function presetMenu(section,id,kind,count,settings,local,hint){
  const enter=button(section,'Presets ›',()=>{personal=false;paletteTarget=id;paletteKey='presets';open();aside.scrollTop=0;},'q-link q-presets');
  enter.disabled=blocked;enter.title='Preview roof and height combinations or save your own.';
  if(paletteTarget===id&&paletteKey==='presets'&&!blocked)open();
  function open(){
   box.classList.add('q-painting');characterPage.hidden=false;characterPage.replaceChildren();
   const head=node('div','q-line q-character-head'),tabs=node('div','q-choices q-modes'),list=node('div','q-presets-list');
   const back=button(head,'‹ Back',()=>{api.cancel();leaveCharacter();note(hint);enter.focus();},'q-link');
   back.setAttribute('aria-label','Back to '+kind);back.title='Back to appearance · Esc';
   head.append(node('strong','','Presets'),node('small','',count+' building'+(count===1?'':'s')));
   const feedback=node('small');feedback.setAttribute('role','status');
   const help=personal?'Saved in this browser. Inherited fields stay inherited in the preset.':'Hover to preview. Click to apply. Individual edits stay in place.';
   feedback.textContent=settings.influence===0?'Regional influence is 0%. Increase it to see changes.':help;
   for(const label of ['Built-in','My presets']){
    const own=label==='My presets';
    const b=button(tabs,label,()=>{api.cancel();personal=own;open();});
    b.setAttribute('aria-pressed',String(personal===own));
   }
   characterPage.append(head,tabs);
   function choice(parent,name,getSettings,cls){
    const b=button(parent,name,()=>{},cls);
    b.setAttribute('aria-label',name);
    const request=()=>({operation:'character-setting',targetId:id,key:'preset',value:getSettings()});
    const preview=()=>{
     try{api.preview(request());}
     catch{api.cancel();feedback.textContent='This preset cannot be previewed.';}
    };
    // Rebuilding the menu after Apply can fire pointerenter without movement.
    b.onpointerenter=e=>{
     if(lastPresetClick&&lastPresetClick.x===e.clientX&&lastPresetClick.y===e.clientY)return;
     lastPresetClick=null;
     if(e.pointerType==='mouse'&&!e.buttons)preview();
    };
    b.onpointerleave=()=>{lastPresetClick=null;api.cancel();};
    b.onfocus=()=>{if(b.matches(':focus-visible'))preview();};
    b.onblur=()=>api.cancel();
    b.onclick=e=>{
     lastPresetClick=e.detail?{x:e.clientX,y:e.clientY}:null;
     api.cancel();
     try{
      const q=request();
      if(nwCharacterMatches(settings,q.value)){feedback.textContent='Already applied.';return;}
      const error=api.apply(q);
      const message=characterPage.querySelector('[role=status]');
      if(message)message.textContent=error||(settings.influence===0?'Applied at 0% influence.':name==='Randomize'?'New combination applied. Undo restores the previous look.':name+' applied.');
     }catch{feedback.textContent='This preset could not be applied.';}
    };
    return b;
   }
   function add(row){
    const line=node('div','q-preset-line');
    let resolved;
    const read=()=>resolved??=personal?api.checkedPreset(id,row.settings):row.settings;
    const b=choice(line,row.name,read,'q-preset');
    const selected=nwCharacterMatches(settings,row.settings);
    b.setAttribute('aria-pressed',String(selected));
    const dots=node('span','q-samples');
    const colors=row.settings.color;
    if(Array.isArray(colors))for(const entry of colors.filter(c=>c?.weight!==0).slice(0,4)){
     if(!/^#[a-f0-9]{6}ff$/.test(entry?.value))continue;
     const dot=node('i');dot.style.background=entry.value.slice(0,7);dots.append(dot);
    }
    const parts=[];
    for(const k of ['profile','material']){
     const mix=row.settings[k];
     if(Array.isArray(mix)&&mix.length&&mix.every(r=>typeof r?.value==='string')){
      const top=mix.reduce((a,c)=>(a.weight??1)>=(c.weight??1)?a:c).value;
      parts.push(top.charAt(0).toUpperCase()+top.slice(1));
     }
    }
    const height=row.settings.visualHeightMetres;
    if(Number.isFinite(height?.value))parts.push(height.value+(height.variation?' ± '+height.variation:'')+' m');
    const title=node('strong','',row.name);
    b.replaceChildren(title,dots,node('small','',parts.join(' · ')||'Roof colors'));
    if(personal){
     const remove=button(line,'×',()=>{
      if(remove.textContent==='×'){remove.textContent='Delete';return;}
      try{library.remove(row);open();}catch{feedback.textContent='Browser storage is unavailable.';}
     },'q-link');
     remove.setAttribute('aria-label','Delete '+row.name);
     remove.onblur=()=>{remove.textContent='×';};
    }
    list.append(line);
   }
   if(personal){
    const saveLine=node('div','q-preset-line'),input=node('input');
    input.type='text';input.placeholder='Name this look';input.setAttribute('aria-label','Preset name');
    input.disabled=!local;saveLine.append(input);
    const save=button(saveLine,'Save current',()=>{
     try{
      if(!library.save(input.value,settings)){feedback.textContent='Choose a unique preset name.';return;}
      open();characterPage.querySelector('.q-presets-list').lastElementChild?.scrollIntoView({block:'nearest'});
     }catch{feedback.textContent='Cannot save presets in this browser.';}
    },'q-main');
    save.disabled=!local;
    input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();save.click();}};
    characterPage.append(saveLine);
    if(!local)feedback.textContent='Choose an appearance setting before saving a preset.';
    try{library.read().forEach(add);}catch{feedback.textContent='Could not read this browser’s presets.';}
    if(!list.children.length)list.append(node('small','','No saved presets yet.'));
   }else{
    nwCharacterPresets().forEach(add);
    let random;
    const roll=choice(characterPage,'Randomize',()=>random??=nwRandomCharacter(),'q-main');
    roll.title='Mix roof colors, styles, materials and visual height. Keep regional influence.';
   }
   characterPage.append(list,feedback);
  }
 }
 function characterMenu(id,count,kind,hint){
  const settings=api.character(id);
  const local=Object.keys(characterIcons).some(k=>settings[k]);
  const section=node('div','q-foot q-appearance'),rows=node('div','q-character-rows');
  section.append(node('strong','','Appearance'));
  presetMenu(section,id,kind,count,settings,local,hint);
  const reset=button(section,'Inherit all',()=>edit({operation:'character-setting',targetId:id,key:'all'}),'q-link');
  reset.disabled=blocked||!local;
  reset.title='Clear all four appearance settings here. Individual building edits stay in place.';
  rows.setAttribute('role','group');rows.setAttribute('aria-label','Appearance');
  body.append(section,rows);
  for(const [key,title,presets] of [
   ['color','Roof color',['#ad543aff','#bd8941ff','#557765ff','#526980ff','#79576bff','#43454bff']],
   ['profile','Roof style',['gabled','hipped','flat']],
   ['material','Material',['tile','slate','thatch','stone']],
   ['visualHeightMetres','Visual height']
  ])characterRow(rows,id,count,kind,hint,key,title,presets,settings[key]);
  if(kind==='region'&&local)regionInfluence(id,count,settings.influence??100);
 }
 function regionInfluence(id,count,saved){
  const control=node('div','q-influence'),line=node('div','q-foot'),label=node('label','','Regional influence');
  const range=node('input'),readout=node('output'),total=node('small');
  range.type='range';range.id='nw-region-influence';range.min=0;range.max=100;range.step=1;
  range.disabled=blocked;label.htmlFor=range.id;
  control.title='How many buildings use this region’s settings. The rest inherit their appearance. Individual overrides always win.';
  line.append(label,total,readout);control.append(line,range);body.append(control);
  const request=value=>({operation:'character-setting',targetId:id,key:'influence',value});
  let draft=saved;
  function display(value){
   const n=nwInfluenceCount(count,value);
   draft=value;range.value=value;
   total.textContent=n+' of '+count;
   readout.textContent=value+'%';
   range.setAttribute('aria-valuetext',value+'%, '+n+' of '+count+' buildings');
  }
  function cancel(){api.cancel();display(saved);}
  display(saved);
  range.oninput=()=>{
   display(Math.round(range.valueAsNumber));
   api.preview(request(draft));
  };
  range.onchange=()=>{
   const focus=doc.activeElement===range;
   if(draft===saved||!edit(request(draft)))cancel();
   if(focus)get('region-influence')?.focus({preventScroll:true});
  };
  range.onpointercancel=cancel;
  range.onkeydown=e=>{
   if(e.key==='Escape'&&draft!==saved){e.preventDefault();e.stopPropagation();cancel();}
  };
 }
 function heightControls(tabs,controls,feedback,kind,saved,mode,request,commit){
  const varied=mode==='Varied';
  const limit=h=>Math.min(h,30-h);
  for(const label of ['Inherit','Uniform','Varied']){
   const b=button(tabs,label,()=>{
    if(label===mode)return;
    const value=saved?.value??6;
    if(label==='Inherit')commit(undefined);
    else if(label==='Uniform')commit({value});
    else commit({value,variation:Math.min(2,limit(value))});
   });
   b.setAttribute('aria-pressed',String(label===mode));
  }
  if(!saved){
   feedback.textContent=kind==='region'?'Uses the settlement height when available.':'Keeps the existing visual heights.';
   return;
  }
  const fields=[];
  function field(label,id,max){
   const line=node('div','q-foot'),slider=node('input'),out=node('output');
   const caption=node('label','',label);caption.htmlFor=id;
   slider.id=id;slider.type='range';slider.min=0;slider.max=max;slider.step=.5;
   slider.setAttribute('aria-label',label+' in metres');
   line.append(caption,out);controls.append(line,slider);
   fields.push({slider,out});
   return slider;
  }
  const height=field(varied?'Average height':'Height','nw-character-height',30);
  const spread=varied?field('Variation','nw-character-variation',limit(saved.value)):null;
  const bounds=node('div','q-note');
  if(varied)controls.append(bounds);
  feedback.textContent=api.roofHint()||'Changes shadows only. Individual height overrides stay in place.';
  let draft=saved;
  function display(next){
   fields.forEach(({slider,out},i)=>{
    const value=i?next.variation:next.value;
    if(i){slider.max=limit(next.value);slider.disabled=!limit(next.value);}
    slider.value=value;
    out.textContent=(i?'± ':'')+value+' m';
    slider.setAttribute('aria-valuetext',out.textContent);
   });
   if(varied){
    const lo=Number((next.value-next.variation).toFixed(4)),hi=Number((next.value+next.variation).toFixed(4));
    bounds.textContent=lo===hi?'All eligible buildings · '+lo+' m':'Visual height range · '+lo+'–'+hi+' m';
   }
  }
  function cancel(){api.cancel();draft=saved;display(saved);}
  for(const {slider} of fields){
   slider.oninput=()=>{
    const value=slider===height?height.valueAsNumber:saved.value;
    draft={value};
    if(varied)draft.variation=slider===spread?spread.valueAsNumber:Math.min(saved.variation,limit(value));
    display(draft);api.preview(request(draft));
   };
   slider.onchange=()=>{
    const focused=doc.activeElement===slider;
    commit(draft);
    if(focused)doc.getElementById(slider.id)?.focus({preventScroll:true});
   };
   slider.onpointercancel=cancel;
   slider.onkeydown=e=>{if(e.key==='Escape'&&draft!==saved){e.preventDefault();e.stopPropagation();cancel();}};
  }
  display(saved);
 }
 function characterRow(rows,id,count,kind,hint,key,title,presets,saved){
  const isColor=key==='color',name=value=>value[0].toUpperCase()+value.slice(1);
  const isHeight=key==='visualHeightMetres';
  const mode=!saved?'Inherit':isHeight?(saved.variation===undefined?'Uniform':'Varied'):saved.length===1?'Uniform':'Weighted';
  // Show missing options at zero without rewriting a saved partial mix.
  const choices=mode==='Weighted'&&!isColor?
   presets.map(value=>saved.find(c=>c.value===value)??{value,weight:0}):saved;
  const row=button(rows,title,()=>{paletteTarget=id;paletteKey=key;open();aside.scrollTop=0;characterPage.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});},'q-line q-palette-row');
  row.dataset.character=key;
  row.prepend(characterIcon(key));
  row.dataset.inherited=String(!saved);
  row.disabled=blocked;
  const badge=node('span','q-samples');
  if(isColor)for(const c of (choices??[]).filter(c=>c.weight!==0).slice(0,5)){
   const dot=node('i');dot.style.background=c.value.slice(0,7);badge.append(dot);
  }
  let summary=mode;
  if(isHeight&&saved)summary=saved.value+(saved.variation?' ± '+saved.variation:'')+' m';
  else if(!isColor&&mode==='Uniform')summary=name(choices[0].value);
  const arrow=node('span','q-chevron','›');arrow.setAttribute('aria-hidden','true');
  badge.append(node('span','',summary),arrow);row.append(badge);
  if(mode==='Weighted'){
   const shares=nwPaletteShares(choices.map(c=>c.weight??1));
   row.title=choices.map((c,i)=>(isColor?c.value.slice(0,7):name(c.value))+' '+shares[i]+'%').join(' · ');
  }else row.title=title+' · '+summary;
  if(paletteTarget===id&&paletteKey===key&&!blocked)open();
  function open(){
   box.classList.add('q-painting');characterPage.hidden=false;characterPage.replaceChildren();
   const head=node('div','q-line q-character-head'),tabs=node('div','q-choices q-modes'),controls=node('div','q-body');
   const feedback=node('small');
   feedback.setAttribute('role','status');
   characterPage.append(head,tabs,controls,feedback);
   tabs.setAttribute('role','group');tabs.setAttribute('aria-label',title+' mode');
   const back=button(head,'‹ Back',()=>{api.cancel();leaveCharacter();note(hint);row.focus();},'q-link');
   back.setAttribute('aria-label','Back to '+kind);back.title='Back to appearance · Esc';
   head.append(node('strong','',title),node('small','',count+' building'+(count===1?'':'s')));
   const request=value=>({operation:'character-setting',targetId:id,key,value});
   function commit(value){
    api.cancel();
    if(JSON.stringify(value)===JSON.stringify(choices))return;
    const scroll=characterPage.querySelector('.q-mix')?.scrollTop;
    const active=doc.activeElement;
    const label=characterPage.contains(active)?active.getAttribute('aria-label'):null;
    const focusMode=tabs.contains(active);
    const error=api.apply(request(value));
    if(error){open();characterPage.querySelector('[role=status]').textContent=error;return;}
    const list=characterPage.querySelector('.q-mix');
    if(list&&scroll)list.scrollTop=scroll;
    const next=focusMode?characterPage.querySelector('.q-modes [aria-pressed=true]'):
     label?[...characterPage.querySelectorAll('[aria-label]')].find(n=>n.getAttribute('aria-label')===label):null;
    next?.focus({preventScroll:true});
   }
   if(isHeight)return heightControls(tabs,controls,feedback,kind,saved,mode,request,commit);
   const first=choices?.find(c=>(c.weight??1)>0)?.value??presets[0];
   for(const label of ['Inherit','Uniform','Weighted']){
    const b=button(tabs,label,()=>{
     if(label===mode)return;
     if(label==='Inherit')commit(undefined);
     else if(label==='Uniform')commit([{value:first}]);
     else if(!isColor)commit(presets.map(value=>({value})));
     else commit([first,...presets.filter(c=>c!==first)].slice(0,5).map((value,i)=>({value,weight:[50,30,20,0,0][i]})));
    });
    b.setAttribute('aria-pressed',String(label===mode));
   }
   feedback.textContent=mode==='Inherit'?(kind==='region'?'Uses the settlement setting when available.':'Uses existing building settings.'):'Individual building overrides stay in place.';
   if(!choices)return;
   const colorNames=['Clay','Ochre','Moss','Blue slate','Plum','Charcoal'];
   function picker(parent,i){
    const input=node('input');input.type='color';input.value=choices[i].value.slice(0,7);
    input.title=mode==='Uniform'?'Custom roof color':'Palette color '+(i+1);
    input.setAttribute('aria-label',input.title);
    const next=()=>choices.map((c,j)=>j===i?{...c,value:input.value+'ff'}:c);
    const duplicate=()=>choices.some((c,j)=>j!==i&&c.value===input.value+'ff');
    input.oninput=()=>duplicate()?api.cancel():api.preview(request(next()));
    input.onchange=()=>{
     if(duplicate()){api.cancel();input.value=choices[i].value.slice(0,7);feedback.textContent='That color is already in the mix.';return;}
     commit(next());
    };
    input.onblur=()=>{api.cancel();input.value=choices[i].value.slice(0,7);};
    parent.append(input);
   }
   if(mode==='Uniform'){
    const strip=node('div',isColor?'q-choices q-colors':'q-choices');controls.append(strip);
    presets.forEach((value,i)=>{
     const b=button(strip,isColor?(first===value?'✓':''):name(value),()=>commit([{value}]),isColor?'q-swatch':'');
     if(isColor)b.style.background=value.slice(0,7);
     b.title=isColor?colorNames[i]:name(value);
     b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(first===value));
     b.onpointerenter=e=>{if(e.pointerType==='mouse'&&!e.buttons)api.preview(request([{value}]));};
     b.onpointerleave=()=>api.cancel();
    });
    if(isColor)picker(strip,0);
    return;
   }
   const mix=node('div','q-foot'),list=node('div','q-body q-mix');
   mix.append(node('strong','','Mix'));
   button(mix,'Equal weights',()=>commit(choices.map(({value})=>({value}))),'q-link');
   controls.append(mix,list);
   const weights=choices.map(c=>c.weight??1),ranges=[],outputs=[];
   let draft=choices;
   function display(values){
    values.forEach((w,i)=>{ranges[i].value=w;outputs[i].textContent=w+'%';});
   }
   const initial=nwPaletteShares(weights);
   function cancel(){api.cancel();draft=choices;display(initial);}
   choices.forEach((c,i)=>{
    const line=node('div','q-weight'),range=node('input'),out=node('output');
    range.type='range';range.min=0;range.max=100;range.step=1;
    range.setAttribute('aria-label',(isColor?'Color '+(i+1):name(c.value))+' weight');ranges.push(range);outputs.push(out);
    if(isColor){
     picker(line,i);
     const label=node('span','q-ink',colorNames[presets.indexOf(c.value)]??c.value.slice(0,7));
     label.title=c.value.slice(0,7);line.append(label);
    }
    else{line.classList.add('q-named');line.append(node('span','',name(c.value)));}
    line.append(range,out);
    if(isColor){
     const remove=button(line,'×',()=>{
      const rest=choices.filter((_,j)=>i!==j);
      commit(rest.length===1||rest.every(r=>r.weight===0)?rest.map(({value})=>({value})):rest);
     },'q-link');
     remove.setAttribute('aria-label','Remove color '+(i+1));
    }
    range.oninput=()=>{
     const values=nwPaletteShares(weights,i,Number(range.value));
     display(values);
     draft=choices.map(({value},j)=>({value,weight:values[j]}));
     api.preview(request(draft));
    };
    range.onchange=()=>commit(draft);
    range.onpointercancel=cancel;
    range.onkeydown=e=>{if(e.key==='Escape'&&draft!==choices){e.preventDefault();e.stopPropagation();cancel();}};
    list.append(line);
   });
   display(initial);
   if(!isColor)return;
   const add=button(controls,'+ Add color',()=>{
    const used=new Set(choices.map(c=>c.value));
    let value=presets.find(c=>!used.has(c));
    for(let k=0;!value;k++){
     const hex='#'+((0x887766+k*0x193753)%0x1000000).toString(16).padStart(6,'0')+'ff';
     if(!used.has(hex))value=hex;
    }
    commit([...choices,{value,weight:weights.reduce((a,b)=>a+b,0)/weights.length}]);
    const last=characterPage.querySelector('.q-weight:last-child input[type=color]');
    last?.scrollIntoView({block:'nearest'});
   });
   add.disabled=choices.length>=32;
  }
 }
 function numeric(label,value,min,max,step,unit,request,id,readout=()=>{},parent=body){
  const line=node('div','q-line'),slider=node('input'),number=node('input'),entry=node('span','q-number');
  slider.type='range';slider.min=min;slider.max=max;slider.step=step;slider.value=value;
  if(id)slider.id=id;
  slider.setAttribute('aria-label',label+' in '+(unit==='%'?'percent':'metres'));
  number.type='number';number.step='any';number.value=value;number.setAttribute('aria-label',label);
  const down=button(line,'−',()=>bump(-1)),up=button(line,'+',()=>bump(1));
  down.setAttribute('aria-label','Decrease '+label);up.setAttribute('aria-label','Increase '+label);
  entry.append(number,' '+unit);line.insertBefore(entry,up);field(label,line,parent);parent.append(slider);
  for(const control of [slider,number,down,up])control.disabled=blocked;
  function resetField(){api.cancel();slider.value=number.value=value;readout(value);}
  function change(){
   const next=number.valueAsNumber;
   if(next===value){resetField();return;}
   if(!Number.isFinite(next)||next<min||next>max){resetField();note('Enter a value between '+min+' and '+max+' '+unit+'.',true);return;}
   if(!edit(request(next)))resetField();
  }
  function bump(sign){number.value=Math.min(max,Math.max(min,Number((value+step*sign).toFixed(4))));change();}
  slider.oninput=()=>{number.value=slider.value;readout(+slider.value);api.preview(request(+slider.value));};
  number.oninput=()=>{slider.value=number.value;};
  number.onchange=slider.onchange=change;
  slider.onpointercancel=resetField;
  number.onkeydown=slider.onkeydown=e=>{
   if(e.key==='Escape'){e.preventDefault();e.stopPropagation();resetField();}
   if(e.key==='Enter'&&e.target===number){e.preventDefault();number.blur();}
  };
 }
 function render(info,roots,review){
  const kind=info?.kind,group=roots.length>1;
  const active=group||!!nwCardNames[kind];
  aside.classList.toggle('ri-simple',active);
  if(!active){leaveCharacter();box.hidden=true;last=null;return '';}
  box.hidden=details;
  if(last===roots&&blocked===!!review)return heading;
  last=roots;blocked=!!review;
  for(const item of [metrics,body,primary,extra])item.replaceChildren();
  const p=info?.payload,g=info?.geometry,id=info?.id;
  if(group||paletteTarget!==id)leaveCharacter();
  else if(blocked){characterPage.hidden=true;box.classList.remove('q-painting');}
  const {area,length,perimeter,roads,level,buildings}=group?{}:api.summary();
  const fmt=n=>Number(n.toFixed(2)).toLocaleString('en-US');
  const areaText=n=>n>=1000000?fmt(n/1000000)+' km²':n>=10000?fmt(n/10000)+' ha':fmt(n)+' m²';
  heading=group?roots.length+' selected':nwElementLabel(kind,p);
  let hint='';
  const shape=text=>{const b=button(primary,text,api.vertices,'q-main');b.disabled=blocked||!api.describe('vertices')?.enabled;};
  metrics.classList.toggle('q-census',buildings!==undefined);
  if(group){
   const kinds=new Set(roots.map(e=>e.kind));fact('Objects',roots.length+'');fact('Types',String(kinds.size));
   action(primary,'Copy selection','copy','q-main');action(primary,'Clear selection','clear');
   hint='Shift-click to add or remove an object.';
  }else if(kind==='junction'){
   fact('Connected roads',String(roads));fact('Position',fmt(g.position.x)+', '+fmt(g.position.y)+' m');
   mapButton(primary,'Join junctions','junction-weld');
   if(roads===2)mapButton(primary,'Merge roads','road-merge');
   hint='Pick a second junction on the map to join them.';
  }else if(kind==='bridgeSpan'){
   const w=get('bridge-simple-width'),l=get('bridge-length'),style=node('select');
   for(const key of ['wood','stone','iron']){const o=node('option','',key[0].toUpperCase()+key.slice(1));o.value=key;style.append(o);}
   style.value=p.appearance||'wood';style.disabled=blocked;
   style.onchange=()=>{if(!edit({operation:'bridge-customize',targetId:id,appearance:style.value}))style.value=p.appearance||'wood';};
   field('Material',style);
   const bridge=(key,n)=>({operation:'bridge-customize',targetId:id,[key]:n});
   numeric('Deck width',p.deckWidth,+w.min,Math.max(24,Math.ceil(p.deckWidth*2)),.25,'m',n=>bridge('deckWidth',n));
   if(!l.disabled)numeric('Length',+l.value,.01,Math.max(+l.max,+l.value),.25,'m',n=>bridge('length',n));
   else fact('Length',fmt(+l.value)+' m');
   hint='Drag round ends for length or square handles for width.';
  }else if(kind==='accessPath'){
   fact('Length',fmt(length)+' m');fact('Width',fmt(p.width)+' m');
   shape('Edit path');hint='In vertex mode, click + along the path to add a bend.';
  }else if(kind==='building'){
   const name=node('input');name.type='text';name.maxLength=80;name.placeholder='Add a map label';name.value=p.label||'';name.disabled=blocked;
   name.onchange=()=>{if(name.value.trim()!==(p.label||'')&&!edit({operation:'building-label',targetId:id,label:name.value.trim()}))name.value=p.label||'';};
   name.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();name.blur();}if(e.key==='Escape'){e.stopPropagation();name.value=p.label||'';}};
   field('Label',name);
   const snap=node('input');snap.type='checkbox';snap.id='nw-smart-snap';snap.checked=api.smartSnap();
   snap.onchange=()=>api.setSmartSnap(snap.checked);
   field('Smart snap',snap);
   snap.parentElement.title='Align buildings while moving or rotating. Hold Alt to bypass for this drag.';
   hint=api.roofHint();
   const roof=api.roofSettings();
   roofControls(id,roof);
   numeric('Visual height',roof.height,0,30,.5,'m',value=>({operation:'roof-setting',targetId:id,key:'visualHeightMetres',value}),'nw-building-height-range');
   if(p.assetDefinitionId){
    action(primary,'Detach to edit','detach-stamp','q-main');
    const locked=node('div','q-physical');
    locked.append(node('strong','','Physical height · '+fmt(p.height)+' m'),node('div','','Detach the stamp to edit physical height.'));
    extra.append(locked);
    hint=hint||'Linked to a stamp. Visual height applies to this building only.';
   }else{
    const physical=node('div','q-body q-physical');extra.append(physical);
    numeric('Physical height',p.height,Math.min(.5,p.height),Math.max(30,Math.ceil(p.height)),.5,'m',height=>({operation:'building-height',targetId:id,height}),'nw-physical-height-range',undefined,physical);
    physical.append(node('small','','Stored in building data. Does not change the roof or shadow.'));
    shape('Edit footprint');
   }
   action(primary,'Survey property','property');action(extra,'Save as stamp','create-stamp');
   if(p.functionalClass==='access-required')action(extra,'Edit entrance','frontage');
  }else if(kind==='terrainBand'){
   fact('Name',p.name||'Terrain band');fact('Area',areaText(area));
   const base=level-p.deltaMm/1000;
   numeric('Elevation',level,Math.max(-100000,Math.floor(level-50)),Math.min(100000,Math.ceil(level+50)),1,'m',n=>({operation:'terrain-height',targetId:id,deltaMm:Math.round((n-base)*1000)}));
   shape('Edit contour');mapButton(extra,'Review deletion','terrain-retire');
   hint='Elevation is measured from sea level.';
  }else{
   const water=kind==='waterBody';
   if(buildings!==undefined)fact('Buildings',String(buildings));
   if(water&&p.name)fact('Name',p.name);
   fact('Area',areaText(area));if(!water||!p.name)fact('Perimeter',fmt(perimeter)+' m');
   if(water){
    shape(p.waterKind==='river'?'Edit banks':'Edit shoreline');
    mapButton(primary,'Add island','water-island');mapButton(extra,'Redraw outline','water-reshape');
   }else{
    shape('Edit boundary');if(kind==='parcel')action(primary,'Survey property','property');
   }
   hint='In vertex mode, click + on an edge to add a vertex.';
   if(buildings!==undefined){
    primary.querySelector('button').title=hint;
    hint='';
    characterMenu(id,buildings,kind,hint);
   }
  }
  action(extra,'Copy','copy');action(extra,'Duplicate','duplicate');
  button(extra,'All controls',()=>detailed(true));
  if(kind!=='terrainBand')action(extra,'Review deletion','retire','q-danger');
  note(blocked?'':hint);
  return heading;
 }
 return {render,reset,back(){
  if(characterPage.hidden)return false;
  characterPage.querySelector('.q-character-head button').click();return true;
 }};
}

// The editor owns selection and review. This card only controls their presentation.
function nwEditorCard(doc,aside,canvas,button,strip,selectionMask,roadWidth,selectionCard){
 const win=doc.defaultView,by=id=>doc.getElementById('nw-'+id);
 const make=(tag,text)=>{const e=doc.createElement(tag);if(text)e.textContent=text;return e;};
 const title=aside.querySelector('h2'),caption=make('span'),close=make('button','×');
 title.replaceChildren(caption,close);aside.prepend(title);
 caption.id='nw-card-title';close.type='button';close.id='nw-card-close';
 close.setAttribute('aria-label','Close pop-up');close.title='Close · Esc';
 aside.id='nw-editor-card';aside.setAttribute('role','dialog');aside.setAttribute('aria-labelledby',caption.id);
 button.setAttribute('aria-controls',aside.id);button.setAttribute('aria-haspopup','dialog');
 const facts=make('details');facts.className='ri-facts';
 facts.append(make('summary','Object properties'),by('selection-properties'));
 const actions=by('selection-actions');
 actions.after(facts);
 const filter=by('kind').closest('label'),picker=by('selection-picker');
 picker.querySelector('summary').after(filter);
 const details=by('details').closest('details');
 const transform=aside.querySelector('.ri-transform');
 const adjust=make('details');adjust.className='ri-adjust';
 adjust.append(make('summary','Transform & snapping'),by('tool-hint'),by('transform-extras'),by('tool-availability'));
 transform.prepend(adjust);
 const road=make('div');road.className='ri-width';
 const row=name=>{const node=make('div');node.className=name;return node;};
 const line=row('rline'),stepper=row('rstep'),scale=row('rscale'),tip=row('rtip'),foot=row('rfoot'),extra=row('rextra');
 const widthLabel=make('label','Width'),number=make('input'),range=make('input'),unit=make('span'),maxLabel=make('span');
 number.id=widthLabel.htmlFor='nw-width-metres';number.type='number';number.min='0.5';number.step='0.25';
 number.setAttribute('aria-label','Width in metres');
 range.type='range';range.min='0.5';range.step='0.25';range.setAttribute('aria-label','Road width in metres');
 const down=make('button','−'),up=make('button','+'),moreWidth=make('button'),note=make('span');
 down.setAttribute('aria-label','Narrow by half a metre');up.setAttribute('aria-label','Widen by half a metre');
 note.setAttribute('role','status');
 const focusRoad=make('button','Focus road'),retireRoad=make('button','Review deletion');
 unit.append(number,' m');stepper.append(down,unit,up);line.append(widthLabel,stepper);
 scale.append(make('span','0.5 m'),maxLabel);tip.textContent='In vertex mode, click + on the road to add a vertex.';
 foot.append(moreWidth,note);extra.append(focusRoad,retireRoad);
 road.append(line,range,scale,tip,foot,extra);actions.before(road);
 function expandRoad(open){
  extra.hidden=!open;moreWidth.setAttribute('aria-expanded',String(open));moreWidth.textContent=open?'Less  ⌃':'More  ⌄';
 }
 moreWidth.onclick=()=>expandRoad(extra.hidden);
 focusRoad.onclick=()=>by('focus-selection').click();
 retireRoad.onclick=()=>{by('road-retire').click();if(!by('apply').disabled)hide();};
 function widthNote(message=''){
  note.textContent=message||'Drag to resize · Undo anytime';note.dataset.error=String(!!message);
 }
 function syncWidth(){
  const value=by('road-edit-width').value;
  number.max=range.max=String(Math.max(24,Math.ceil(Number(value))));
  number.value=range.value=value;maxLabel.textContent=range.max+' m';
 }
 function previewWidth(){
  widthNote();range.value=number.value;
  roadWidth.preview(number.valueAsNumber);
 }
 function finishWidth(){
  const message=roadWidth.finish();
  syncWidth();widthNote(message);
 }
 function cancelWidth(){roadWidth.cancel();syncWidth();widthNote();}
 range.oninput=()=>{number.value=range.value;previewWidth();};
 number.oninput=previewWidth;
 range.onchange=number.onchange=finishWidth;
 range.onpointercancel=cancelWidth;
 number.onkeydown=range.onkeydown=e=>{
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cancelWidth();}
  else if(e.key==='Enter'&&e.target===number){e.preventDefault();number.blur();}
 };
 function nudgeWidth(delta){
  number.value=Math.max(.5,Math.min(+range.max,+number.value+delta));previewWidth();finishWidth();
 }
 down.onclick=()=>nudgeWidth(-.5);up.onclick=()=>nudgeWidth(.5);
 const recovery=by('move-recovery');
 facts.append(details,recovery);

 const more=aside.querySelector('.ri-more');
 const reopen=make('button','Show selection');reopen.type='button';reopen.id='nw-show-selection';
 picker.before(reopen);reopen.onclick=()=>{if(count)show('object');};
 const compact=nwCompactSelection(doc,aside,selectionCard,dismiss);
 let compactTitle='';
 const selected=by('selected-kind').parentElement;
 const selectionNodes=[selected,by('selection-count'),by('selection-summary'),by('bridge-inspector'),
  by('stamp-instance'),road,actions,facts,transform];
 for(const node of selectionNodes)node.classList.add('ri-object');
 selected.classList.add('ri-kind');
 const style=make('style');
 style.textContent=`
 .ri #nw-editor-card>.ri-quick,.ri #nw-editor-card>.q-back{display:none}
 .ri main #nw-editor-card.ri-simple[data-mode=object]:not(.ri-detail){width:348px;background:#fffefa;padding:0 18px 16px}
 .ri #nw-editor-card.ri-simple[data-mode=object]:not(.ri-detail)>h2{margin:0 -18px 17px;padding:14px 16px;font-size:18px}
 .ri #nw-editor-card.ri-simple[data-mode=object]:not(.ri-detail)>:not(h2,.ri-quick){display:none!important}
 .ri #nw-editor-card.ri-simple.ri-detail[data-mode=object]>.q-back{display:block;margin-bottom:10px}
 .ri #nw-editor-card.ri-simple[data-mode=object]:not(.ri-detail)>.ri-quick{display:grid;gap:14px;color:#203e39;font:14px system-ui}
 #nw-editor-card .ri-quick :is([hidden],.q-metrics:empty,.q-body:empty,.q-actions:empty){display:none!important}
 #nw-editor-card .ri-quick :is(.q-line,.q-foot,.q-actions,.q-field,.q-number){display:flex;align-items:center;justify-content:space-between;gap:7px;margin:0}
 #nw-editor-card .ri-quick :is(.q-field,.q-number){flex-direction:row;font-weight:650}
 #nw-editor-card #nw-smart-snap{appearance:auto;width:18px;height:18px;accent-color:#075b50;cursor:pointer}
 #nw-editor-card .ri-quick .q-actions{flex-wrap:wrap}
 #nw-editor-card .ri-quick .q-actions button{flex:1 1 42%}
 #nw-editor-card .ri-quick .q-body{display:grid;gap:10px}
 #nw-editor-card .ri-quick .q-roof strong{display:block;font-size:13px;margin-bottom:5px}
 #nw-editor-card .ri-quick .q-choices{display:flex;align-items:center;gap:4px}
 #nw-editor-card .ri-quick .q-choices button{flex:1;padding:7px 1px;min-width:0;font-size:12px}
 #nw-editor-card .ri-quick .q-choices:not(.q-colors) button[aria-pressed=true]{color:white;background:#116957;border-color:#116957}
 #nw-editor-card .ri-quick .q-colors{gap:8px;flex-wrap:wrap}
 #nw-editor-card .ri-quick .q-colors .q-swatch{border:0;border-radius:50%;flex:0 0 25px;height:25px;padding:0;color:white;font-size:15px}
 #nw-editor-card .ri-quick .q-swatch:is(:hover,[aria-pressed=true]){outline:2px solid #164f47;outline-offset:2px}
 #nw-editor-card .ri-quick .q-colors input{width:35px;min-width:0;height:29px;padding:2px;border:1px solid #adbbb4;border-radius:6px;cursor:pointer}
 #nw-editor-card .ri-quick .q-colors button:last-child{min-width:44px;background:transparent;border:none;color:#116957}
 #nw-editor-card .ri-quick .q-physical{width:100%;padding:12px 0;border-top:1px solid #d4dfd8}
 #nw-editor-card .ri-quick .q-physical small{color:#506f62;line-height:1.4}
 #nw-editor-card .ri-quick .q-field>span:first-child{font-size:15px}
 #nw-editor-card .ri-quick .q-metrics{display:grid;grid-template-columns:1fr 1fr;gap:12px}
 #nw-editor-card .ri-quick .q-metrics.q-census{grid-template-columns:1fr 1fr auto;gap:7px}
 #nw-editor-card .ri-quick .q-metrics>div{min-width:0;overflow-wrap:anywhere}
 #nw-editor-card .ri-quick .q-metrics small{display:block;color:#5b7069;margin-bottom:3px}
 #nw-editor-card .ri-quick .q-metrics strong{font-size:15px;font-weight:650}
 #nw-editor-card .ri-quick button{cursor:pointer;background:#f7f9f5;color:#26473e;border:1px solid #d4dfd8;padding:10px;border-radius:8px;font:600 13px system-ui}
 #nw-editor-card .ri-quick button:hover{background:#e0efe8}
 #nw-editor-card .ri-quick button:disabled{opacity:.52;cursor:default}
 #nw-editor-card .ri-quick button.q-main{background:#116957;color:white;border-color:transparent}
 #nw-editor-card .ri-quick button.q-main:hover{background:#084e42}
 #nw-editor-card .ri-quick .q-link{border-color:transparent;background:transparent;color:#116957}
 #nw-editor-card .ri-quick .q-danger{color:#994436}
 #nw-editor-card .ri-quick .q-line button{min-width:32px;height:32px;padding:0;font-size:18px}
 #nw-editor-card .ri-quick :is(input[type=text],select,.q-number){box-sizing:border-box;border:1px solid #cad7ce;background:white;border-radius:7px;padding:6px 8px;color:#274940;font:14px system-ui}
 #nw-editor-card .ri-quick :is(input[type=text],select){width:68%;min-width:0}
 #nw-editor-card .ri-quick input[type=range]{width:100%;cursor:pointer;accent-color:#126957;padding:0;margin:0}
 #nw-editor-card .ri-quick input[type=number]{appearance:textfield;padding:0;background:transparent;color:#183a32;font:650 15px system-ui;text-align:right;width:65px;min-width:0;border:none}
 #nw-editor-card .ri-quick.q-painting>:not(.q-palette){display:none!important}
 #nw-editor-card .ri-quick .q-samples{display:flex;align-items:center;gap:0;font-weight:500}
 #nw-editor-card .ri-quick .q-samples i{width:15px;height:15px;border-radius:50%;border:1px solid white;margin-left:-4px}
 #nw-editor-card .ri-quick .q-samples span{margin-left:7px}
 #nw-editor-card .ri-quick .q-influence{display:grid;gap:5px}
 #nw-editor-card .ri-quick .q-influence label{margin:0;font:600 13px system-ui}
 #nw-editor-card .ri-quick .q-influence small{margin-left:auto;color:#536c64;font-size:12px}
 #nw-editor-card .ri-quick .q-influence output{min-width:40px;text-align:right;font:650 13px system-ui;color:#116957}
 #nw-editor-card .ri-quick:has(.q-influence) button.q-palette-row{padding-block:8px}
 .ri #nw-editor-card.ri-simple[data-mode=object]:not(.ri-detail)>.ri-quick:has(.q-influence){gap:11px}
 #nw-editor-card .ri-quick .q-appearance .q-presets{margin-right:auto;padding:5px 9px;background:#e7f1eb}
 #nw-editor-card .ri-quick .q-presets-list{display:grid;max-height:253px;overflow:auto;gap:4px;overscroll-behavior:contain}
 #nw-editor-card .ri-quick .q-preset-line{display:flex;align-items:center;gap:5px;min-width:0}
 #nw-editor-card .ri-quick .q-preset-line input{flex:1;min-width:0;width:0}
 #nw-editor-card .ri-quick button.q-preset{flex:1;min-width:0;display:grid;grid-template-columns:minmax(0,1fr) auto;text-align:left;align-items:center;gap:2px 8px;padding:7px 10px;background:#fff}
 #nw-editor-card .ri-quick button.q-preset:hover{background:#eff7f1;border-color:#80aa9c}
 #nw-editor-card .ri-quick button.q-preset[aria-pressed=true]{background:#e5f3eb;border-color:#116957;color:#116957}
 #nw-editor-card .ri-quick .q-preset small{grid-column:1/-1}
 #nw-editor-card .ri-quick .q-preset :is(strong,small){overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 #nw-editor-card .ri-quick .q-character-rows{border-block:1px solid #dfe7df}
 #nw-editor-card .ri-quick .q-appearance{padding-top:5px;border-top:1px solid #dfe7df;margin-bottom:-6px}
 #nw-editor-card .ri-quick .q-appearance strong{color:#527065;font-size:12px}
 #nw-editor-card .ri-quick .q-appearance button{padding:5px 0;font-size:12px}
 #nw-editor-card .ri-quick .q-appearance button:disabled{visibility:hidden}
 #nw-editor-card .ri-quick .q-character-rows svg{width:18px;height:18px;stroke:#19735e;stroke-width:1.8;fill:none;stroke-linecap:round;stroke-linejoin:round;flex:none}
 #nw-editor-card .ri-quick .q-character-rows .q-samples{margin-left:auto;font-size:13px;color:#126953;font-weight:600}
 #nw-editor-card .ri-quick .q-character-rows [data-inherited=true] .q-samples{color:#60746d;font-weight:500}
 #nw-editor-card .ri-quick .q-samples .q-chevron{font-size:19px;line-height:1;color:#618278}
 #nw-editor-card .ri-quick .q-character-head button{padding:2px 4px;font-size:13px}
 #nw-editor-card .ri-quick .q-character-head strong{font-size:15px}
 #nw-editor-card .ri-quick .q-modes{padding:3px;border-radius:10px;background:#eaf0eb}
 #nw-editor-card .ri-quick .q-modes button{border-color:transparent;background:transparent}
 #nw-editor-card .ri-quick .q-choices.q-modes button[aria-pressed=true]{color:#106752;background:white;border-color:#d9e4db;box-shadow:0 1px 3px #23392e19}
 #nw-editor-card .ri-quick .q-modes button:hover{background:#dbe9df}
 #nw-editor-card .ri-quick :is(.q-palette,.q-character-rows) :focus-visible{outline:2px solid #167561;outline-offset:-2px}
 #nw-editor-card .ri-quick button.q-palette-row{padding:11px 4px;height:auto;font-size:14px;width:100%;border:0;border-radius:0;background:white;justify-content:flex-start;gap:9px}
 #nw-editor-card .ri-quick button.q-palette-row:hover{background:#eef6f0}
 #nw-editor-card .ri-quick button.q-palette-row+button{border-top:1px solid #d4dfd8}
 #nw-editor-card .ri-quick .q-palette .q-weight.q-named{grid-template-columns:58px minmax(0,1fr) 38px;min-height:32px;font-size:13px;font-weight:600}
 #nw-editor-card .ri-quick .q-palette .q-foot label{font:600 14px system-ui;margin:0}
 #nw-editor-card .ri-quick .q-palette .q-foot output{font:650 14px system-ui;font-variant-numeric:tabular-nums;color:#116957}
 #nw-editor-card .ri-quick .q-palette small{font:12px/1.45 system-ui;color:#52685e}
 #nw-editor-card .ri-quick .q-palette .q-weight{display:grid;align-items:center;grid-template-columns:30px 60px minmax(0,1fr) 38px 24px;gap:6px}
 #nw-editor-card .ri-quick .q-ink{font:500 12px system-ui;white-space:nowrap}
 #nw-editor-card .ri-quick .q-weight button{padding:2px;font-size:17px}
 #nw-editor-card .ri-quick .q-weight output{text-align:right;font:600 13px system-ui;font-variant-numeric:tabular-nums}
 #nw-editor-card .ri-quick .q-weight input[type=color]{width:30px;min-width:0;height:30px;padding:1px;cursor:pointer;background:white;border:1px solid #ccd9d0;border-radius:6px}
 #nw-editor-card .ri-quick .q-palette .q-mix{max-height:190px;overflow:auto;gap:6px}
 #nw-editor-card .ri-quick .q-note{border-radius:8px;background:#edf5ee;color:#30564f;font:12px/1.45 system-ui;padding:10px 12px;overflow-wrap:anywhere}
 #nw-editor-card .ri-quick .q-note[data-error=true]{background:#fff1e2;color:#843d1e}
 .ri main,.ri.nw-show-all main{display:block}
 .ri.nw-show-all .map-wrap{display:block}
 .ri #nw-review-strip,.ri.nw-show-all #nw-review-strip{position:absolute;left:50%;right:auto!important;transform:translateX(-50%);bottom:12px;margin:0;width:max-content;max-width:min(570px,100% - 20px);max-height:45%;overflow:auto;box-sizing:border-box;overflow-wrap:anywhere;border:1px solid #b9cec4;box-shadow:0 4px 18px #19372b26;padding:8px 10px;border-radius:13px;background:var(--paper)}
 .ri #nw-review-strip[hidden],.ri #nw-review-strip #nw-apply:disabled,.ri #nw-review-strip:not([data-state=review]) #nw-review-details,.ri #nw-preview-label.ri-duplicate,.ri #nw-live-feedback:empty{display:none}
 .ri #nw-review-strip #nw-copy-error:not([hidden]){background:var(--jade);color:white}
 .ri .ri-copy-notice:not(:empty){color:var(--jade);font-size:12px;margin:5px 0}
 @media(max-width:420px){.ri #nw-review-strip[data-state=refused] #nw-review-state{flex-basis:100%}}
 .ri #nw-review-main{gap:6px;position:sticky;top:-8px;background:var(--paper);z-index:1}
 .ri #nw-review-state{font-size:13px;padding:0 7px 0 3px}
 .ri #nw-review-strip #nw-review-details{font-size:12px;color:#426256;margin-top:5px}
 .ri #nw-review-strip summary{cursor:pointer;font-weight:600;padding:3px}
 .ri #nw-review-strip #nw-effects{white-space:pre-wrap;overflow-wrap:anywhere}
 .ri #nw-review-strip #nw-preview-label,.ri #nw-live-feedback{color:#47605b;font-size:12px}
 .ri #nw-review-strip[data-state=refused]{border-color:#ca7966}
 .ri #nw-review-strip[data-state=refused] #nw-review-state{color:#9a3327}
 .ri #nw-review-strip #nw-blocked-banner{font-size:13px;line-height:1.5;padding:5px 2px}
 .ri #nw-blocked-banner button:disabled{display:none}
 .ri #nw-review-strip #nw-diagnostic{font-size:12px;border:0!important;padding:0!important;margin:0!important;max-height:none}
 .ri #nw-diagnostic-technical{color:#405752}

 .ri main #nw-editor-card{position:absolute;z-index:9;bottom:auto;right:auto;min-width:0;width:332px;max-width:calc(100% - 16px);height:auto;max-height:var(--card-height,70%);resize:none;padding:0 15px 14px;border:1px solid #193d3630;border-radius:14px;box-shadow:0 12px 36px #162e2933,0 2px 6px #162e2915;overflow-y:auto;overflow-x:hidden}
 .ri #nw-editor-card>h2{position:sticky;top:0;z-index:4;display:flex;align-items:center;justify-content:space-between;background:#163938;color:#fffaf0;margin:0 -15px 12px;padding:10px 12px 10px 16px;cursor:grab;touch-action:none;user-select:none;border:0;font-size:16px}
 .ri #nw-editor-card>h2:active{cursor:grabbing}
 .ri #nw-card-title{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
 .ri #nw-card-title:before{content:'⠿';color:#dfc389;margin-right:9px}
 .ri #nw-card-close{font-size:21px;line-height:24px;padding:0 6px;color:white;background:#ffffff17;border:none}
 .ri #nw-card-close:hover{background:#ffffff35}
 .ri #nw-editor-card .ri-kind,.ri #nw-editor-card #nw-selection-count{display:none}
 .ri #nw-editor-card:not([data-mode=object])>.ri-object,
 .ri #nw-editor-card:not([data-mode=tools])>:is(.ri-more,#nw-selection-picker,#nw-advanced,#nw-show-selection),
 .ri #nw-editor-card:not([data-mode=terrain])>#nw-terrain-tools,
 .ri #nw-editor-card:not([data-mode=water])>#nw-water-tools,
 .ri #nw-editor-card:not([data-mode=bridge])>#nw-bridge-tools,
 .ri #nw-editor-card:not([data-mode=panel])>.nw-road-panel{display:none}
 .ri #nw-editor-card :is(.ri-facts,.ri-transform,#nw-selection-picker){border-top:1px solid var(--line);margin-top:8px}
 .ri #nw-editor-card #nw-stamp-instance:not([hidden]){display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;gap:9px}
 .ri #nw-editor-card #nw-stamp-instance label{margin:0;gap:4px;font-size:12px}
 .ri #nw-editor-card #nw-stamp-link{font-size:12px;color:#526e64;margin:4px 0}
 .ri #nw-editor-card #nw-stamp-link:has(+button[hidden]){grid-column:1/-1}
 .ri main #nw-editor-card[data-mode=object]:has(.ri-width:not([hidden])){width:348px;background:#fffefa;padding:0 18px 16px}
 .ri #nw-editor-card[data-mode=object]:has(.ri-width:not([hidden]))>h2{margin:0 -18px 17px;padding:14px 16px;font-size:18px}
 .ri #nw-editor-card[data-mode=object]:has(.ri-width:not([hidden]))>:not(h2,.ri-width){display:none!important}
 .ri #nw-editor-card[data-mode=object] .ri-width:not([hidden]){display:block;font:14px system-ui;color:#203e39}
 .ri #nw-editor-card .ri-width :is(.rline,.rfoot,.rscale,.rstep,.rextra,.rtip){display:flex;align-items:center;justify-content:space-between;gap:8px}
 .ri #nw-editor-card .ri-width .rline label{font-size:15px;font-weight:650}
 .ri #nw-editor-card .ri-width button:enabled{cursor:pointer;border:1px solid #d4dfd8;background:#f7f9f5;color:#26473e;border-radius:8px;padding:10px 12px;font:600 13px system-ui}
 .ri #nw-editor-card .ri-width button:enabled:hover{background:#e0efe8}
 .ri #nw-editor-card .ri-width .rstep button{padding:0;width:32px;height:32px;font-size:19px}
 .ri #nw-editor-card .ri-width .rstep span{display:flex;align-items:center;gap:3px;border:1px solid #cad7ce;background:white;border-radius:7px;padding:4px 8px;color:#597069}
 .ri #nw-editor-card .ri-width input[type=number]{appearance:textfield;-moz-appearance:textfield;min-width:0;width:43px;text-align:right;font:650 15px system-ui;border:0;padding:0;color:#183a32}
 .ri #nw-editor-card .ri-width input::-webkit-inner-spin-button{display:none!important}
 .ri #nw-editor-card .ri-width input[type=range]{margin:13px 0 0;cursor:pointer}
 .ri #nw-editor-card .ri-width .rscale{font-size:11px;color:#5b7069}
 .ri #nw-editor-card .ri-width .rtip{justify-content:flex-start;margin:15px 0 18px;background:#edf5ee;border-radius:8px;font-size:12px;padding:11px 9px;color:#30564f}
 .ri #nw-editor-card .ri-width .rtip b{background:#126956;color:white;border-radius:50%;width:19px;text-align:center;font:600 16px/19px system-ui}
 .ri #nw-editor-card .ri-width .rextra[hidden]{display:none}
 .ri #nw-editor-card .ri-width .rextra:not([hidden]){margin-top:10px}
 .ri #nw-editor-card .ri-width .rextra button{flex:auto}
 .ri #nw-editor-card .ri-width .rextra button:last-child{color:#994436}
 .ri #nw-editor-card .ri-width .rfoot span{font:12px system-ui;color:#506f62}
 .ri #nw-editor-card .ri-width .rfoot span[data-error=true]{color:#9c4025}
 .ri #nw-editor-card .ri-width label{margin:0;font-size:12px;gap:4px}
 .ri #nw-editor-card .ri-width input[type=range],.ri #nw-editor-card #nw-advanced-height-range{width:100%;accent-color:#176a5c;padding:0;grid-column:1/-1}
 .ri #nw-editor-card #nw-primary-commands{margin-top:6px;gap:6px}
 .ri #nw-editor-card #nw-primary-commands button{flex:auto}
 .ri #nw-editor-card .nw-road-panel{min-width:0;max-width:100%;box-sizing:border-box}
 .ri #nw-editor-card .ri-transform{padding-top:0;margin-top:0}
 .ri #nw-editor-card .ri-transform details.ri-precise{margin:0}
 .ri #nw-editor-card .ri-transform .ri-precise>summary{padding:9px 2px}
 .ri #nw-editor-card :is(#nw-building-height-review,#nw-building-label-review):enabled{color:white;background:#126b5c}
 .ri #nw-editor-card :is(#nw-building-height-review,#nw-building-label-review):enabled:hover{background:#105447}
 .ri.nw-show-all #nw-editor-card[data-mode=tools]>.ri-transform{display:block}
 .ri #nw-editor-card #nw-move-recovery{min-width:0}
 .ri #nw-editor-card #nw-selected-id{overflow-wrap:anywhere}
 .ri #nw-editor-card #nw-selection-properties{overflow-wrap:anywhere}
 .ri #nw-editor-card[data-mode=object] .ri-width[hidden]{display:none}
 .ri #nw-editor-card #nw-selection-actions{margin-bottom:4px}
 .ri #nw-editor-card .ri-precise{margin:6px 0}
 .ri #nw-editor-card #nw-selection-properties{margin-top:4px}
 .ri #nw-editor-card[data-mode=tools] .ri-more{margin:5px 0}
 `;
 doc.head.append(style);
 let anchor=null,manual=null,drag=null,kind='',count=0,tool='select',last='',mode='';
 const label=s=>s.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,c=>c.toUpperCase());
 // A summed-area table makes each trial rectangle a constant-time lookup,
 // including for concave outlines, holes and disconnected selections.
 function automatic(box,floor,width,height){
  const step=Math.max(5,Math.ceil(Math.max(box.width,floor)/400));
  const layer=doc.createElement('canvas');
  const cols=layer.width=Math.ceil(box.width/step),rows=layer.height=Math.ceil(floor/step);
  const mask=layer.getContext('2d',{willReadFrequently:true});
  mask.scale(1/step,1/step);selectionMask(mask);
  const reserved=[...doc.querySelectorAll('#nw-add,.ri-camera,#nw-overview:not([hidden])')].map(el=>{
   const r=el.getBoundingClientRect();
   return {x:r.left-box.left-6,y:r.top-box.top-6,right:r.right-box.left+6,bottom:r.bottom-box.top+6};
  });
  const pixels=mask.getImageData(0,0,cols,rows).data,stride=cols+1;
  const sum=new Uint32Array(stride*(rows+1));
  for(let j=1;j<=rows;j++){
   let line=0;
   for(let i=1;i<=cols;i++){
    line+=pixels[4*((j-1)*cols+i)-1];
    sum[j*stride+i]=sum[(j-1)*stride+i]+line;
   }
  }
  const w=Math.ceil(width/step),h=Math.ceil(height/step),margin=Math.ceil(8/step);
  const left=Math.min(margin,Math.max(0,Math.floor((cols-w)/2)));
  const top=Math.min(margin,Math.max(0,Math.floor((rows-h)/2)));
  let best={x:8,y:8},score=Infinity;
  for(let j=top;j<=rows-h-top;j++)for(let i=left;i<=cols-w-left;i++){
   const start=j*stride+i,end=start+h*stride;
   const overlap=sum[end+w]-sum[end]-sum[start+w]+sum[start];
   const x=i*step,y=j*step;
   const dx=Math.max(x-anchor.x,anchor.x-x-width,0),dy=Math.max(y-anchor.y,anchor.y-y-height,0);
   // Protect the click even on a full-screen selection. Prefer a nearby header on ties.
   const blocked=reserved.some(r=>x<r.right&&x+width>r.x&&y<r.bottom&&y+height>r.y);
   const cost=(blocked?1e8:0)+(dx<36&&dy<36?1e9:0)+overlap+
    (dx*dx+dy*dy+0.05*(x+width/2-anchor.x)**2+0.2*(y+48-anchor.y)**2)/(box.width**2+box.height**2);
   if(cost<score){best={x,y};score=cost;}
  }
  return best;
 }
 function place(){
  if(!mode)return;
  const box=canvas.getBoundingClientRect(),floor=strip.hidden?box.height:Math.min(box.height,strip.getBoundingClientRect().top-box.top);
  const bar=doc.querySelector('.ri-camera')?.getBoundingClientRect();
  const top=bar?bar.bottom-box.top+8:8;
  const limit=Math.max(90,Math.min(540,floor-top-10));
  aside.style.setProperty('--card-height',limit+'px');
  const width=aside.offsetWidth,height=aside.offsetHeight;
  let x=box.width-width-14,y=14;
  if(manual)({x,y}=manual);
  else if(anchor&&floor>0&&box.width>0)({x,y}=automatic(box,floor,width,height));
  else if(mode!=='tools'){x=14;y=62;}
  const overview=by('overview');
  if(!manual&&overview&&!overview.hidden){
   const r=overview.getBoundingClientRect();
   if(x+width>r.left-box.left-6&&y<r.bottom-box.top+6){
    if(r.left-box.left>width+20)x=r.left-box.left-width-10;
    else if(r.bottom-box.top+height+16<floor)y=r.bottom-box.top+8;
   }
  }
  const px=(v,max)=>Math.max(8,Math.min(Math.round(v),max))+'px';
  if(!manual&&bar&&x<bar.right-box.left+6)y=Math.max(top,y);
  aside.style.left=px(x,box.width-width-8);aside.style.top=px(y,floor-height-8);
 }
 function hide(){
  selectionCard.cancel();roadWidth.cancel();mode='';anchor=manual=drag=null;
  doc.body.classList.add('nw-inspector-hidden');button.setAttribute('aria-expanded','false');
 }
 function show(next,point=null){
  mode=next;anchor=point;manual=null;
  aside.dataset.mode=mode;doc.body.classList.remove('nw-inspector-hidden');
  button.setAttribute('aria-expanded',String(mode==='tools'));
  compact.reset();
  caption.textContent=mode==='object'?(compactTitle||label(kind||'Selection')):
   mode==='panel'?by('tool-'+tool).textContent:mode==='tools'?'Map tools':label(mode);
  expandRoad(false);widthNote();aside.scrollTop=0;place();
 }
 function endSurvey(){
  const field=by('survey-mode');
  if(tool==='measure'&&field.value!=='off'){
   field.value='off';field.dispatchEvent(new win.Event('change'));
  }
 }
 function dismiss(){
  if(!mode)return false;
  if(by('advanced').open)by('all-controls').click();
  if(mode==='panel')endSurvey();
  hide();canvas.focus({preventScroll:true});return true;
 }
 close.onclick=dismiss;
 button.onclick=()=>{
  if(mode==='tools'){dismiss();return;}
  endSurvey();more.open=true;show('tools');
 };
 title.addEventListener('pointerdown',e=>{
  if(e.button!==0||close.contains(e.target))return;
  e.preventDefault();title.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX-aside.offsetLeft,y:e.clientY-aside.offsetTop};
 });
 title.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return;
  manual={x:e.clientX-drag.x,y:e.clientY-drag.y};place();
 });
 title.addEventListener('lostpointercapture',()=>{drag=null;});
 for(const name of ['terrain','water','bridge']){
  by(name+'-toggle').addEventListener('click',()=>{endSurvey();show(name);});
 }
 by('tool-select').addEventListener('click',()=>{if(tool==='select')hide();});
 by('draw-road').addEventListener('click',hide);
 by('fit').addEventListener('click',()=>{if(mode==='object')hide();});
 by('entity').addEventListener('change',()=>{if(count&&tool==='select'&&mode==='tools'&&!by('advanced').open)show('object');});
 if(win.ResizeObserver){
  // Changing the card height in the observer itself can trigger another
  // resize delivery in the same frame, especially on compact windows.
  let frame=null;
  const observer=new win.ResizeObserver(()=>{
   if(frame===null)frame=win.requestAnimationFrame(()=>{frame=null;place();});
  });
  for(const el of [canvas,aside,strip])observer.observe(el);
 }
 hide();
 return {
  place,
  dismiss:()=>mode==='object'&&compact.back()?true:dismiss(),
  clearObject(){if(mode==='object')hide();},
  tool(id){
   if(id!=='measure')endSurvey();
   tool=id;if(id==='select'||id==='measure')hide();else show('panel');
  },
  pick(point){
   if(!count){if(mode!=='panel')dismiss();return;}
   if(tool==='select'){
    if(by('advanced').open)by('all-controls').click();
    syncWidth();show('object',point);
   }
  },
  update(info,roots,current,review){
   kind=info?.kind||'';count=roots.length;reopen.hidden=!count;
   compactTitle=compact.render(info,roots,review);
   if(mode==='object'&&compactTitle&&caption.textContent!==compactTitle)caption.textContent=compactTitle;
   road.hidden=kind!=='road'||count!==1;
   if(!road.hidden){
    if(!roadWidth.active()&&number.value!==by('road-edit-width').value)syncWidth();
    range.disabled=number.disabled=down.disabled=up.disabled=!!review||by('road-width-preview').disabled;
    retireRoad.disabled=!!review||by('road-retire').disabled;
   }
   const key=count===1?roots[0].id:String(count);
   if(tool!==current){tool=current;if(mode==='panel')hide();}
   if(key!==last){
    last=key;facts.open=false;adjust.open=false;
    if(kind==='road')syncWidth();
    if(!count&&mode==='object')hide();
    else if(count&&tool==='select'&&mode==='object')show('object',anchor);
   }
  }
 };
}
