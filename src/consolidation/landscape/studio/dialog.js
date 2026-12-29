// studio · dialog
import {
  NW_ARCHIVE_LIMITS, NW_LANDSCAPE_BYTES, nwCurrentTownPreset, nwMountEarth, nwStudioShell, nwWorldPreset,
} from "mappo:native";
import {
  countryCoverage, countryDefault, syncCountry,
} from "../ground/coverage.js";
import {
  syncStudioVerge, vergeDensity,
} from "../ground/settings.js";

export function nwStudioDialog(doc,view,busy,install){
 const dialog=doc.createElement('dialog');dialog.id='nw-studio';dialog.setAttribute('aria-label','Generation Studio');
 dialog.style.cssText='width:min(1920px,98vw);max-width:none;height:97dvh;max-height:none;padding:0;border:0;border-radius:14px;overflow:hidden;box-shadow:0 20px 80px #10261b70;margin:auto';
 const shell=doc.createElement('div');shell.style.height='100%';dialog.append(shell);doc.body.append(dialog);
 const root=shell.attachShadow({mode:'open'}),$=id=>root.getElementById(id);
 const make=(parent,tag,id,text,cls)=>{
  const e=doc.createElement(tag);if(id)e.id=id;if(text)e.textContent=text;if(cls)e.className=cls;
  parent.append(e);return e;
 };
 const row=(parent,cls='row')=>make(parent,'div',null,null,cls);
 const button=(parent,id,title,fn,cls)=>{
  const b=make(parent,'button',id,title,cls);b.type='button';b.onclick=fn;return b;
 };
 const check=(parent,id,title,initial=false)=>{
  const l=make(parent,'label',null,null,'check'),input=make(l,'input',id);input.type='checkbox';input.checked=initial;l.append(title);return input;
 };
 const select=(parent,id,title,values)=>{
  const l=make(parent,'label',null,title),s=make(l,'select',id);
  for(const [value,text] of values)s.add(new Option(text,value));return s;
 };
 make(root,'style',null,`
 :host{display:block;height:100%;font:14px/1.4 system-ui,sans-serif;color:#243d35;background:#faf8f0;--pine:#244b40;--rule:#d4d9c9}
 *{box-sizing:border-box} [hidden]{display:none!important} h2,p{margin:0} h2{font:600 25px Georgia,serif}
 .frame{position:relative;height:100%;display:grid;grid-template-rows:auto auto minmax(0,1fr)}
 #studio-tip,#studio-help{position:absolute;z-index:8;border-radius:8px;box-shadow:0 6px 24px #12342833;font-size:13px;line-height:1.5;overflow-wrap:anywhere}
 #studio-tip{background:#15392f;color:#fffdf1;padding:9px 12px;pointer-events:none;width:max-content;max-width:min(325px,95%)}
 #earth-water{border:0;padding:0;margin:0 0 8px;display:flex;justify-content:space-between;gap:4px;flex-wrap:wrap}
 #earth-water legend{font-size:13px;font-weight:600;padding:0;margin-bottom:4px}
 #earth-water label{border:1px solid var(--rule);border-radius:6px;flex:1;justify-content:center;min-height:33px;background:#fffef9}
 #earth-water label:has(:checked){background:#e6eee1;border-color:#a5b99f}
 #earth-water label:hover{border-color:var(--pine)}
 #studio-options,#studio-meaning{position:absolute;z-index:12;font:13px/1.45 system-ui;border-radius:9px;box-shadow:0 6px 24px #12342836}
 #studio-options{overflow:auto;overscroll-behavior:contain;background:#fffef9;color:#203d33;border:1px solid #9eaf9c;padding:4px;scrollbar-width:thin}
 #studio-options [role=option]{padding:7px 23px 7px 10px;border-radius:5px;cursor:pointer;position:relative;overflow-wrap:anywhere}
 #studio-options [aria-selected=true]{font-weight:650;background:#edf1e6}
 #studio-options [aria-selected=true]::after{content:'✓';position:absolute;right:9px}
 #studio-options [aria-disabled=true]{color:#72776f;cursor:default}
 #studio-options .active[role=option]{background:var(--pine);color:white}
 #studio-meaning{pointer-events:none;z-index:13;color:#fffef9;background:#15392f;padding:10px 13px;width:min(276px,94%);overflow-wrap:anywhere}
 #studio-help{right:14px;top:68px;max-height:calc(100% - 82px);width:min(356px,95%);background:#fffdf5;border:1px solid var(--rule);padding:17px;overflow:auto}
 #studio-help button{float:right;padding:4px 7px}
 #studio-help strong{font:600 18px Georgia,serif;display:block;margin:4px 0 12px}
 #studio-help p{margin:10px 0}
 #studio-help p:last-child{margin-bottom:0;border-top:1px solid var(--rule);padding-top:10px}
 #studio-help-toggle{border-color:#ffffff66;background:#ffffff10;color:#fffdf1}
 #studio-help-toggle:hover{background:#396452}
 .studio-page{grid-row:3;min-height:0;display:grid;grid-template-rows:minmax(0,1fr) auto}
 .top .row:empty{display:none}.top .row:last-child{margin-left:auto}
 #studio-feedback{grid-row:2;background:#ffefd5;color:#842f1a;padding:8px 18px}
 @media(max-width:740px){.top h2{display:none}}
 .row,.top,.bottom,.tools,.legend{display:flex;gap:9px;align-items:center;flex-wrap:wrap}
 .top,.bottom{padding:14px 18px;justify-content:space-between}.top{background:#1e4037;color:#fff6de}
 .top small{font-size:10px;letter-spacing:2px;color:#e8c785;font-weight:700}
 .bottom{border-top:1px solid var(--rule);background:#f5f2e8}
 .main{display:grid;grid-template-columns:clamp(330px,26%,375px) minmax(0,1fr);min-height:0}
 .side{overflow:auto;padding:16px;border-right:1px solid var(--rule);scrollbar-width:thin}
 button,input,select{font:inherit;color:inherit;accent-color:var(--pine)}
 button,input:not([type=checkbox],[type=range]),select{background:#fffef9;border:1px solid #becbbf;border-radius:7px;padding:7px 10px;min-width:0}
 button{cursor:pointer;font-weight:550;font-size:13px}button:hover:not(:disabled){border-color:var(--pine);background:#e2ecdf}button:disabled{opacity:.52;cursor:default}
 button.primary{color:#fffbe9;background:var(--pine);border-color:var(--pine);padding:10px 19px}
 button.primary:hover:not(:disabled){background:#386353} .top button{color:#244b40;background:#f7f4e8}
 button:focus-visible,input:focus-visible,select:focus-visible,summary:focus-visible{outline:3px solid #cf8926;outline-offset:2px}
 .row>label:not(.check){flex:1;min-width:95px}
 label{display:block;font-size:13px;font-weight:600}label>input:not([type=checkbox]),select{display:block;width:100%;margin:4px 0 8px}
 .check{display:flex;align-items:center;gap:4px;cursor:pointer;font-size:13px;font-weight:500}
 input[type=checkbox]{width:16px;height:16px;margin:2px}input[type=range]{margin-inline:0}
 .hint{color:#596c61;font-size:12px;margin:7px 0 10px}output{float:right;color:#955521;font-weight:bold}
 details{border-top:1px solid var(--rule);padding:10px 0}summary{font:600 18px Georgia,serif;cursor:pointer;padding:3px 0}
 summary span{float:right;color:#5a7165;font:12px system-ui}.locks{display:flex;gap:8px;align-items:center;justify-content:space-between;margin:8px 0;background:#e9eee3;padding:6px;border-radius:6px}
 .grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0 12px}
 .view{min-height:0;min-width:0;display:grid;grid-template-rows:auto minmax(0,1fr) auto;background:#eef0e5}
 .tools,.legend{padding:10px 14px;background:#f7f7ef}.legend{gap:6px}.legend button{font-size:12px;padding:4px 7px;border-left:4px solid var(--ink,#9a794a)}
 .tools button:first-of-type{margin-left:auto}.stage{position:relative;overflow:hidden}
 canvas{display:block;width:100%;height:100%;cursor:grab;touch-action:none}
 #earth-progress{position:absolute;z-index:6;bottom:54px;left:50%;transform:translateX(-50%);width:min(510px,calc(100% - 24px));display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:15px;align-items:center;background:#173e34;color:#fffdf1;padding:15px 18px;border:1px solid #ffffff40;border-radius:12px;box-shadow:0 5px 20px #163a3238}
 #earth-progress.local{max-width:430px;padding:12px 14px}
 #earth-progress-stage,#earth-progress-detail,#earth-elapsed{display:block}
 #earth-progress-detail,#earth-elapsed{color:#d4e3d9;font-size:12px}
 #earth-progress-metrics{text-align:right;font-variant-numeric:tabular-nums;min-width:44px}
 #earth-progress-metrics strong{font-size:17px;color:#f5d490}
 #earth-progress-track{height:7px;background:#ffffff30;overflow:hidden;border-radius:5px;margin-top:9px}
 #earth-progress-track div{height:100%;background:#f2cd80;border-radius:5px}
 #earth-cancel{align-self:end;margin-bottom:4px;background:transparent;color:white;border:1px solid #ffffff70}
 #earth-cancel:hover{background:#386357}
 @media(prefers-reduced-motion:no-preference){#earth-progress-track div{transition:width .16s ease-out}}
 @media(max-width:600px){#earth-progress{bottom:44px;padding:10px;gap:7px;font-size:12px}}
 .stats{position:absolute;left:12px;bottom:12px;background:#173e34ed;color:#fff7db;padding:6px 10px;border-radius:7px;font-size:12px;pointer-events:none}
 .summary{font-size:13px;flex:1;min-width:120px}.error{color:#a53519;font-weight:600}
 #earth-generate{background:#f0cc82;color:#183b32;border-color:#f0cc82}#earth-generate:hover:not(:disabled){background:#ffe3a5}
 .seed-row{display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:end;gap:9px;padding:9px 0;border-bottom:1px solid var(--rule)}
 .seed-row>label:first-child{min-width:0}
 .seed-row input[type=number]{margin:4px 0 0;padding:7px;font-variant-numeric:tabular-nums}
 .seed-row button{grid-column:3}
 #studio-earth .side .seed-row .check{margin:0;min-height:33px}
 .seed-row:has(input[type=number]:disabled) input[type=number]{background:#eeeede}
 #studio-earth .tools:not(:has(> :not([hidden]):not(#earth-service:empty))){padding:0}
 #studio-earth #earth-service:empty{display:none}
 #earth-close{display:grid;place-items:center;width:36px;height:36px;padding:0;font:24px/1 system-ui;background:transparent;color:#fff6de;border-color:#ffffff66}
 #earth-close:hover{background:#396452;border-color:#fff6de}
 .side section>details>summary{font-size:16px}
 .side section>details>summary span{max-width:52%;overflow-wrap:anywhere}
 .side section>details>summary:after{display:block;clear:both;content:''}
 .side section>p,.side section>strong+div,.side section>.check{margin-block:9px}
 .side section>strong{display:block}
 .side section .grid>.tune{grid-column:1/-1}
 .side section label.tune{margin:4px 0}
 .side .section-back{box-shadow:0 -10px 0 #faf8f0}
 .studio-pair{display:grid;grid-template-columns:minmax(70px,1fr) 82px;gap:12px;align-items:center}
 .studio-pair input{width:100%;min-width:0}
 input[type=range]{accent-color:var(--pine);cursor:pointer}
 .map-zoom{position:absolute;right:12px;bottom:12px;gap:0;box-shadow:0 2px 8px #18372930}
 .map-zoom button{min-width:36px;border-radius:0;font-size:15px;padding:7px}
 .studio-sections h3{font-size:11px;text-transform:uppercase;letter-spacing:1.5px;color:#626f60;margin:16px 0 6px}
 .studio-sections .section-link{display:grid;grid-template-columns:auto 1fr auto;gap:8px;align-items:center;width:100%;padding:12px 2px;background:none;border:0;border-top:1px solid var(--rule);border-radius:0;text-align:left;font-size:14px}
 .studio-sections .section-link:hover{background:#e9eee3}
 .section-link:after{content:'›';font:20px Georgia;color:var(--pine)}
 .section-link span{font-size:12px;font-weight:400;text-align:right;color:#566d60}
 #studio-earth .side section{padding:8px 0}
 #studio-earth .side .check,#studio-earth .side .row,#studio-earth .side p{margin-block:9px}
 .side .section-back{position:sticky;top:-16px;width:100%;margin:6px 0;background:#e6eddf;z-index:1}
 #studio-earth .stats:empty{display:none}
 #studio-earth .stats{max-width:calc(100% - 160px)}
 .side section strong{display:block;margin:10px 0}
 #studio-earth .side section .check+label:not(.check){margin-top:9px}
 @media(max-height:850px){
  .studio-sections .section-link{padding:7px 2px}
  #studio-earth .side{padding-block:9px}
  .top,.bottom,.tools{padding:8px 14px}
  #earth-setup select,#earth-setup input{margin:2px 0 5px}
 }
 @media(max-height:750px){#earth-sections .section-link{padding-block:5px}}
 .side strong{font:600 19px Georgia,serif}.side strong+label{margin-top:8px}
 .grid{grid-template-columns:repeat(2,minmax(0,1fr))}
 .stats{max-width:calc(100% - 24px)}
 @media(max-width:740px){.main{grid-template-columns:1fr;grid-template-rows:minmax(0,1fr) minmax(0,1.1fr)}.view{grid-row:1}.top,.bottom,.tools{padding:6px 9px;gap:5px}.side{padding:10px}.legend,.top small{display:none}h2{font-size:19px}.top button{padding:5px}.tools{font-size:12px}.stats{font-size:10px;bottom:5px;left:5px}.bottom .row{gap:4px}.bottom .summary{font-size:12px;flex-basis:100%}.bottom{justify-content:flex-end}.top button{font-size:12px}.tools .check{font-size:12px}.bottom button.primary{padding:7px}}
 `);
 function requestClose(){
  if(!earth.hasDraft()||doc.defaultView.confirm('Discard your Generation Studio changes? Your open map will stay unchanged.'))dialog.close();
 }
 dialog.addEventListener('cancel',event=>{event.preventDefault();requestClose()});
 const studio=nwStudioShell({root,make,row,button,close:requestClose,readPreset,
  canRead:()=>dialog.open&&!busy()&&view()===current,archiveLimit:NW_ARCHIVE_LIMITS.bytes,terrainLimit:NW_LANDSCAPE_BYTES});
 let current;
 function installLandscape(bytes,text,selection){
  if(view()!==current||busy())return false;
  // Closing stops the live candidate and its local Undo history. Leave the
  // Studio dialog beneath the replacement prompt until the city is accepted.
  install(bytes,text,true,selection,()=>dialog.close());
  return true;
 }
 // Reuse the Studio reader, including its size checks, draft lock and stale-read guard.
 const win=doc.defaultView,desktop=win.location.protocol==='mappo:';
 let assetTicket=0;
 if(desktop){
  const picker=$('earth-file'),load=$('earth-load');
  const invalidate=()=>{assetTicket++};
  dialog.addEventListener('close',invalidate);
  root.addEventListener('input',invalidate,true);
  load.onclick=async()=>{
   const ticket=++assetTicket;
   try{
    const result=await win.mappoFiles.importAsset('preset');
    if(result?.cancelled||!dialog.open||ticket!==assetTicket)return;
    if(!result?.ok||view()!==current||busy())throw Error();
    const selection=new win.DataTransfer();
    selection.items.add(new win.File([result.bytes],result.name,{type:'application/json'}));
    picker.files=selection.files;
    await picker.onchange();
   }catch{
    if(dialog.open&&ticket===assetTicket){
     $('studio-feedback').textContent='Could not open this preset. Choose a World preset or settlement profile.';
     $('studio-feedback').hidden=false;
    }
   }
  };
 }
 function savePreset(parent,id,getRecipe){
  if(!desktop)return studio.savePreset(parent,id,getRecipe);
  return button(parent,id,'Save preset',async()=>{
   const recipe=getRecipe();if(!recipe)return;
   const note=$('studio-feedback'),ticket=++assetTicket;
   try{
    const bytes=new TextEncoder().encode(JSON.stringify(recipe));
    if(bytes.length>(recipe.regionPlan?.town?.formatVersion===58?NW_ARCHIVE_LIMITS.bytes:NW_LANDSCAPE_BYTES)){
     note.textContent='This preset is too large to save. Try a smaller world.';note.hidden=false;return;
    }
    const name=recipe.regionPlan?'Region-'+recipe.regionPlan.seed:recipe.name||'Terrain-'+recipe.seed;
    const result=await win.mappoFiles.exportAsset('preset',name.replace(/[^a-z0-9_-]+/gi,'-')+'.mountain.json',bytes);
    if(ticket!==assetTicket||!dialog.open)return;
    if(!result?.ok&&!result?.cancelled)throw Error();
    note.textContent=result.ok?'Saved '+result.name:'Save cancelled';note.hidden=false;
   }catch{
    if(ticket===assetTicket&&dialog.open){note.textContent='Could not save this preset. Try a new file name.';note.hidden=false}
   }
  });
 }
 const earth=nwMountEarth({root,make,button,select,row,check,frame:studio.frame,actions:studio.actions,
  savePreset,accept:installLandscape});
 function readPreset(next){
  if(next?.format==='mappo-mountain-preset'){
   loadWorld(nwWorldPreset(next));
   return;
  }
  if(next?.format!=='mappo-generation-preset')throw Error('Choose a World preset or a settlement profile. Open map saves with Open native.');
  // Validate the complete regional recipe before replacing the displayed draft.
  const town=nwCurrentTownPreset(next);
  const world=earth.snapshot();
  if(!world?.regionPlan?.architecture||world.regionPlan.buildingSeed===undefined)
   throw Error('Settlement profiles require a finished World preview with Buildings and rural homes and Design properties enabled.');
  loadWorld(nwWorldPreset({...world,regionPlan:{...world.regionPlan,town}}));
 }
 function loadWorld(next){
  // Loading a preset replaces the draft inside this session. The normal
  // invalidation path cancels unfinished work. Keep the last world image
  // and the idle worker until close so the preview can remain interactive.
  studio.activate();earth.open(next);
 }
 // Studio owns its draft separately from the accepted map. Check the
 // live state so asynchronous previews, cancellations and Undo are covered.
 function warnOnLeave(event){
  if(!dialog.open||!earth.hasDraft())return;
  event.preventDefault();event.returnValue=true;
 }
 dialog.addEventListener('keydown',e=>e.stopPropagation());
 dialog.addEventListener('keyup',e=>e.stopPropagation());
 dialog.addEventListener('close',()=>{
  if(dialog.open)return;
  doc.defaultView.removeEventListener('beforeunload',warnOnLeave);
  studio.reset();earth.stop();
  countryCoverage=view()?.document?.canvas?.groundCoverage??countryDefault;syncCountry();
  const coverageControl=doc.getElementById('nw-display-coverage');
  if(coverageControl){coverageControl.value=countryCoverage;coverageControl.oninput()}
  vergeDensity=view()?.document?.canvas?.groundDetail??100;syncStudioVerge();
  const slider=doc.getElementById('nw-display-verge');
  if(slider){slider.value=vergeDensity;slider.oninput()}
 });
 return {
  open(){
   current=view();earth.beginSession();dialog.showModal();
   doc.defaultView.addEventListener('beforeunload',warnOnLeave);
   studio.activate();earth.open();
  }
 };
}
