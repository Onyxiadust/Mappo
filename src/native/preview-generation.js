// The editor only receives the exact archive admitted for the displayed preview.
import {nwGuildEngine,nwBaseTownEngine} from './engine/town-generator.js';
import {nwCreateEditorHost,nwSecureNamespace,nwAppearanceDocumentCapabilities} from './engine/preview-host.js';
import {nwCreateStructureMeter} from './engine/world-structure.js';
import {nwEncodeNativeDocument,nwDecodeNativeDocument,nwDecodeAssetPackText,nwExportAssetPack,NW_ARCHIVE_LIMITS} from './engine/world-archive.js';
import {nwFitCamera,nwWorldToScreen,nwScreenToWorld} from './engine/preview-renderer.js';
import {nwPngScene} from './preview-export.js';
import {nwComposePresentation,nwRenderPresentation} from './preview-scene.js';
import {NW_APP_VERSION} from './version.js';

// Parse data only. A pack can select existing strategies, never supply code.
export function nwGuildStudio(pack){
 const keys=['format','formatVersion','name','roads','forms','districts','places','presets'];
 const record=(v,allowed)=>!!v&&Object.getPrototypeOf(v)===Object.prototype&&Object.keys(v).every(k=>allowed.includes(k));
 const name=s=>typeof s==='string'&&s.trim()&&s.length<=48&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069\ud800-\udfff]/u.test(s);
 if(!record(pack,keys)||pack.format!=='mappo-generation-pack'||pack.formatVersion!==1||!name(pack.name))
  throw Error('Choose a version 1 Mappo generation pack.');
 if(!Array.isArray(pack.presets)||!pack.presets.length||pack.presets.length>8)
  throw Error('Include one to eight starting presets.');
 const pending=[[pack,0]];
 let count=0;
 while(pending.length){
  const [v,level]=pending.pop();
  if(++count>8192||level>8)throw Error('Generation pack is too complex.');
  if(v&&typeof v==='object'){
   const values=Object.values(v);
   if(values.length>128)throw Error('Too many entries in generation pack.');
   for(const item of values)pending.push([item,level+1]);
  }
 }
 if(new TextEncoder().encode(JSON.stringify(pack)).length>131072)throw Error('Generation packs must fit in 128 KiB.');
 const recipes={};
 for(const [i,r] of pack.presets.entries()){
  if(!record(r,['name','settings','places','labels','seed'])||!name(r.name)||!record(r.settings,Object.keys(nwStudioDefaults().settings))||
     !Array.isArray(r.places)||Object.hasOwn(r,'labels')&&typeof r.labels!=='boolean'||Object.hasOwn(r,'seed')&&!Number.isInteger(r.seed))
   throw Error('Check generation pack preset '+(i+1)+'.');
  recipes['guild'+i]=r;
 }
 const studio=nwCreateStudio(nwGuildEngine(pack),pack,recipes);
 for(const key of Object.keys(recipes))studio.check(studio.start(key));
 return studio;
}
const nwOriginalStudio=nwCreateStudio(nwBaseTownEngine);
function nwStudioFor(p){
 return p?.formatVersion===2?nwGuildStudio(p.pack):nwOriginalStudio;
}
export const nwStudioLayers=nwOriginalStudio.layers;
export const nwStudioDefaults=nwOriginalStudio.defaults;
export const nwStudioContract=nwOriginalStudio.contract;
export function nwCheckStudioPreset(p){return nwStudioFor(p).check(p);}
export function nwStudioTown(p){return nwStudioFor(p).town(p);}
export function nwRandomizeStudio(p,action,layer){return nwStudioFor(p).randomize(p,action,layer);}

export function nwMountGenerationStudio(doc,{classic,view,busy,blocked,install}){
 const launch=doc.createElement('button');
 launch.id='nw-generation-studio';launch.textContent='Generation Studio';launch.type='button';
 launch.style.cssText='background:#234c40;color:#fff8df;border:1px solid #173f33;font-weight:600';
 launch.setAttribute('aria-haspopup','dialog');classic.after(launch);
 let panel,previous;
 function change(studio,draft,recipe,restore){
  const next=studio.dialog(doc,view,busy,install,switchDraft,draft,recipe);
  if(restore)previous=restore;
  panel?.dispose();panel=next;panel.open();
 }
 function switchDraft(studio,draft,recipe,restore){
  if(!studio)change(nwOriginalStudio,previous??nwStudioDefaults(),'custom');
  else change(studio,draft,recipe,restore);
 }
 launch.onclick=()=>{
  if(busy()){blocked();return;}
  if(panel)panel.open();else change(nwOriginalStudio,nwStudioDefaults(),'hearth');
 };
}

function nwCreateStudio(engine,pack=null,recipes=null){
 const {nwGenerateCrownTown,NW_TOWN_REGISTRY,NW_TOWN_CONTROLS,nwTownFieldValid,NW_DISTRICTS,NW_CROWN_BUILDINGS}=engine;
const nwStudioLayers=Object.freeze(Object.keys(NW_TOWN_CONTROLS));
const nwStudioFields=Object.freeze(Object.fromEntries(nwStudioLayers.map(layer=>[
 layer,Object.freeze(Object.fromEntries(Object.entries(NW_TOWN_CONTROLS[layer]).map(([k,d])=>[k,d.values])))
])));
const nwStudioTitles=Object.freeze(Object.fromEntries(Object.entries(NW_TOWN_REGISTRY.places).map(([k,d])=>[k,d.title])));
const nwStudioSites=Object.keys(nwStudioTitles);
const nwStudioRecipes=recipes??{
 hearth:{name:'Hearthvale',settings:{}},
 village:{name:'Orchard village',settings:{target:18,centers:1,pattern:'branching',density:32,openPercent:29},places:['church','green','market']},
 trade:{name:'Market crossroads',settings:{target:96,pattern:'radial',density:86,loops:71,mode:'merchant'},places:['hall','plaza','market','park']},
 court:{name:'Royal capital',settings:{target:160,centers:3,pattern:'concentric',density:90,loops:82}}
};
function nwStudioDefaults(){return nwStudioStart(pack?'guild0':'hearth');}
function nwStudioStart(key){
 const {name,seed=42,labels=false,settings:overrides,places=nwStudioSites}=nwStudioRecipes[key],settings={};
 for(const group of Object.values(NW_TOWN_CONTROLS))for(const [k,d] of Object.entries(group))
  settings[k]=d.values[d.type==='select'?0:2];
 Object.assign(settings,overrides);
 return {format:'mappo-generation-preset',formatVersion:pack?2:1,...(pack?{pack}:{}),generator:2,name,seed,settings,places:[...places],labels,locks:{},stamps:{}};
}
function nwStudioContract(){
 return {format:'mappo-generation-preset',formatVersion:1,generator:2,byteLimit:NW_ARCHIVE_LIMITS.bytes,
  layers:nwStudioLayers,fields:nwStudioFields,places:nwStudioTitles,stampTargets:NW_TOWN_REGISTRY.stampTargets,
  presets:Object.fromEntries(Object.keys(nwStudioRecipes).map(key=>[key,nwStudioStart(key)]))};
}
function nwRandomizeStudio(p,action,layer){
 const random=()=>crypto.getRandomValues(new Uint32Array(1))[0];
 function vary(layer){
  for(const [key,d] of Object.entries(NW_TOWN_CONTROLS[layer])){
   const v=d.values;
   if(d.type==='select')p.settings[key]=v[random()%v.length];
   else{
    const min=d.shuffleMin??v[0],max=d.limitedBy?Math.min(v[1],Math.max(min,p.settings[d.limitedBy])):v[1];
    p.settings[key]=min+random()%(max-min+1);
   }
  }
  if(layer==='landmarks'){
   let remaining=p.settings.target;
   p.places=nwStudioSites.filter(k=>{
    if(random()%2===0)return false;
    if(!NW_CROWN_BUILDINGS.includes(k))return true;
    if(remaining<1)return false;
    remaining--;return true;
   });
  }
 }
 const keys=nwStudioLayers.filter(k=>(layer==='all'||k===layer)&&!Object.hasOwn(p.locks,k));
 if(action==='reroll'){if(keys.length)p.seed=random();}
 else for(const k of keys)vary(k);
 return p;
}
function nwCheckStudioPreset(p){
 const fail=msg=>{throw Error(msg||'Invalid generation preset.');};
 const record=(v,keys,optional=false)=>{
  if(!v||Object.getPrototypeOf(v)!==Object.prototype||Object.keys(v).some(k=>!keys.includes(k))||(!optional&&Object.keys(v).length!==keys.length))fail();
 };
 const uint=n=>Number.isInteger(n)&&n>=0&&n<=4294967295&&!Object.is(n,-0);
 const base=nwStudioDefaults();
 record(p,Object.keys(base));
 if(p.format!==base.format||p.formatVersion!==base.formatVersion||p.generator!==2)fail('Choose a supported Mappo generation preset.');
 if(typeof p.name!=='string'||!p.name.trim()||p.name.length>80||/[\u0000-\u001f]/u.test(p.name))fail('Give your town a name of up to 80 characters.');
 if(!uint(p.seed))fail('Seed must be a whole number from 0 to 4294967295.');
 record(p.settings,Object.keys(base.settings));
 for(const layer of nwStudioLayers)for(const k of Object.keys(NW_TOWN_CONTROLS[layer])){
  if(!nwTownFieldValid(layer,k,p.settings[k]))fail('Check '+NW_TOWN_CONTROLS[layer][k].title+' in the generation settings.');
 }
 if(typeof p.labels!=='boolean'||!Array.isArray(p.places)||p.places.length>nwStudioSites.length||new Set(p.places).size!==p.places.length||p.places.some(k=>!nwStudioSites.includes(k)))fail();
 if(p.settings.centers>p.settings.target)fail('Choose at least one building per center.');
 if(p.places.filter(k=>NW_CROWN_BUILDINGS.includes(k)).length>p.settings.target)fail('Increase Buildings or select fewer civic buildings.');
 record(p.locks,nwStudioLayers,true);
 if(!Object.values(p.locks).every(uint))fail();
 record(p.stamps,NW_TOWN_REGISTRY.stampTargets,true);
 for(const a of Object.values(p.stamps)){
  record(a,['text','percent','choice']);
  if(typeof a.text!=='string'||!uint(a.percent)||a.percent>100)fail();
  const pack=nwDecodeAssetPackText(a.text);
  if(!uint(a.choice)||a.choice>pack.definitions.length)fail('Missing stamp design.');
 }
 return p;
}
function nwStudioStampText(item){
 if(!item.choice)return item.text;
 const pack=JSON.parse(item.text),d=pack.definitions[item.choice-1];
 const requiredDomains=['mappo.assets/1',...(d.ports?['mappo.functional-assets/1']:[])];
 const one={format:pack.format,formatVersion:1,definitions:[d],requiredDomains};
 if(d.imageKey){
  one.resources=pack.resources.filter(r=>r.key===d.imageKey);one.formatVersion=2;
  requiredDomains.push('mappo.imagery/1','mappo.image-placement/1','mappo.shared-imagery/1');
  if(d.imagePlacement.warp)requiredDomains.push('mappo.image-warp/1');
 }
 return JSON.stringify(one);
}
function nwStudioTown(p){
 nwCheckStudioPreset(p);
 const {form,mode}=p.settings;
 const section=layer=>Object.fromEntries(Object.keys(NW_TOWN_CONTROLS[layer]).map(k=>[k,p.settings[k]]));
 const input={seed:p.seed,name:p.name,preset:'large',worldNamespace:nwSecureNamespace(),allocationNamespace:nwSecureNamespace()};
 const packs={},custom={};
 for(const [k,v] of Object.entries(p.stamps)){
  if(NW_DISTRICTS.includes(k)&&(mode==='mixed'||mode===k))packs[k]={text:nwStudioStampText(v),percent:v.percent};
  if(p.places.includes(k))custom[k]=nwStudioStampText(v);
 }
 const town=nwGenerateCrownTown(input,section('settlement'),section('roads'),section('parcels'),form,mode,packs,p.places,custom,nwCreateStructureMeter(),p.locks);
 const {settlement,scatter,canvas}=town,points=settlement.landmarks??[];
 let project=town.project;
 if(p.labels){
  const names=new Map(points.filter(l=>!l.space).map(l=>[l.id,nwStudioTitles[l.kind]]));
  project={...project,world:{...project.world,entities:project.world.entities.map(e=>names.has(e.id)?{...e,payload:{...e.payload,label:names.get(e.id)}}:e)}};
 }
 const time=new Date().toISOString();
 const document=nwAppearanceDocumentCapabilities({format:'mappo-project',formatVersion:1,documentId:'d:'+nwSecureNamespace(),appVersion:NW_APP_VERSION,
  createdAt:time,savedAt:time,project,...(canvas?{canvas}:{}),...(scatter?{scatter}:{})},nwCreateStructureMeter());
 const bytes=nwEncodeNativeDocument(document),host=nwCreateEditorHost();
 host.open(bytes);
 return {bytes,plan:host.view().plan,scene:nwPngScene(host.view()),settlement,points,
  lots:project.world.entities.filter(e=>e.kind==='parcel').map(e=>e.geometry.polygons[0].outer),
  locations:[...settlement.sites,...points.filter(l=>l.space)]};
}

function nwStudioDialog(doc,view,busy,install,switchDraft,draft,recipe){
 const dialog=doc.createElement('dialog');dialog.id='nw-studio';dialog.setAttribute('aria-label','Generation Studio');
 dialog.style.cssText='width:min(1400px,96vw);max-width:none;height:min(910px,95dvh);max-height:none;padding:0;border:0;border-radius:14px;overflow:hidden;box-shadow:0 20px 80px #10261b70;margin:auto';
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
 const pretty=s=>s[0].toUpperCase()+s.slice(1);
 make(root,'style',null,`
 :host{display:block;height:100%;font:14px/1.4 system-ui,sans-serif;color:#243d35;background:#faf8f0;--pine:#244b40;--rule:#d4d9c9}
 *{box-sizing:border-box} [hidden]{display:none!important} h2,p{margin:0} h2{font:600 25px Georgia,serif}
 .frame{height:100%;display:grid;grid-template-rows:auto minmax(0,1fr) auto}
 .row,.top,.bottom,.tools,.legend{display:flex;gap:9px;align-items:center;flex-wrap:wrap}
 .top,.bottom{padding:14px 18px;justify-content:space-between}.top{background:#1e4037;color:#fff6de}
 .top small{font-size:10px;letter-spacing:2px;color:#e8c785;font-weight:700}
 .bottom{border-top:1px solid var(--rule);background:#f5f2e8}
 .main{display:grid;grid-template-columns:clamp(315px,29%,390px) minmax(0,1fr);min-height:0}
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
 .stats{position:absolute;left:12px;bottom:12px;background:#173e34ed;color:#fff7db;padding:6px 10px;border-radius:7px;font-size:12px;pointer-events:none}
 .summary{font-size:13px;flex:1;min-width:120px}.error{color:#a53519;font-weight:600}
 @media(max-width:740px){.main{grid-template-columns:1fr;grid-template-rows:minmax(0,1fr) minmax(0,1.1fr)}.view{grid-row:1}.top,.bottom,.tools{padding:6px 9px;gap:5px}.side{padding:10px}.legend,.top small{display:none}h2{font-size:19px}.top button{padding:5px}.tools{font-size:12px}.stats{font-size:10px;bottom:5px;left:5px}.bottom .row{gap:4px}.bottom .summary{font-size:12px;flex-basis:100%}.bottom{justify-content:flex-end}.top button{font-size:12px}.tools .check{font-size:12px}.bottom button.primary{padding:7px}}
 `);
 const frame=row(root,'frame'),top=row(frame,'top'),heading=row(top,'title');
 make(heading,'small',null,'ROYAL DIVERSITY   /   GENERATOR 2');make(heading,'h2',null,'Generation Studio');
 const actions=row(top),body=row(frame,'main'),side=row(body,'side'),viewer=row(body,'view'),tools=row(viewer,'tools');
 const stage=row(viewer,'stage'),canvas=make(stage,'canvas','map');canvas.setAttribute('aria-label','Town preview. Drag to pan and scroll to zoom.');
 const stats=make(stage,'div','stats',null,'stats'),legend=row(viewer,'legend'),foot=row(frame,'bottom');
 const msg=make(foot,'div','message',null,'summary');msg.setAttribute('role','status');
 const right=row(foot);
 let city=null,camera=null,drag=null,highlight=null,timer,token=0,ready=false,reading=false,p=draft,current;
 const fields={},groups={},locks={},captions={},outputs={};
 const dismiss=()=>dialog.close();
 button(right,'cancel','Cancel',dismiss);
 const use=button(right,'use','Use this town',()=>{
  if(!ready||!city||reading)return;
  if(view()!==current||busy())return report('The open city changed. Close the studio and reopen it first.',true);
  const bytes=city.bytes;
  dismiss();install(bytes,JSON.stringify(p));
 },'primary');
 function report(text,error=false){msg.textContent=text;msg.classList.toggle('error',error);}
 const createInput=(parent,title,id,type,max)=>{
  const l=make(parent,'label',null,title),input=make(l,'input',id);input.type=type;
  if(type==='number'){input.min=0;input.max=max;input.step=1;}else input.maxLength=max;
  input.oninput=()=>{p[id]=type==='number'?input.valueAsNumber:input.value;schedule();};return input;
 };
 const identity=row(side);
 createInput(identity,'Town / preset name','name','text',80);createInput(identity,'Seed','seed','number',4294967295);
 const recipes=select(side,'recipe','Starting point',[['custom','Custom town'],...Object.keys(nwStudioRecipes).map(k=>{
  const r=nwStudioStart(k);return [k,r.name+' · '+r.settings.target+' buildings'];
 })]);
 recipes.value=recipe;
 recipes.onchange=()=>{
  if(recipes.value==='custom')return;
  const base=nwStudioStart(recipes.value);
  adopt(base,recipes.value);
 };
 const roll=button(actions,'roll','Reroll seed',()=>{nwRandomizeStudio(p,'reroll','all');$('seed').value=p.seed;schedule();});
 const shuffle=button(actions,'shuffle','Shuffle settings',()=>{
  nwRandomizeStudio(p,'shuffle','all');
  sync();schedule();
 });
 button(actions,'close','Close',dismiss);
 make(side,'p',null,'Locks keep a section’s settings and seed when you reroll or shuffle. Placement still follows available land.','hint');
 const hint={settlement:'Civic buildings count toward the total. Open sites leave room for later edits.',parcels:'Adjust the usable space along the street and behind each building.',buildings:'Mixed lets neighborhoods favor different shapes. Stamps take priority where they fit.',districts:'Mixed distributes neighborhoods across the town. Choose one to give the entire town that character.',landmarks:'Public spaces reserve extra land. Only buildings can keep a saved map label.'};
 for(const layer of nwStudioLayers){
  const g=groups[layer]=make(side,'details','section-'+layer),summary=make(g,'summary',null,pretty(layer));
  captions[layer]=make(summary,'span');
  g.open=layer==='settlement'||layer==='roads';
  const line=row(g,'locks');
  const lock=locks[layer]=check(line,'lock-'+layer,'Lock');
  make(line,'small','seed-'+layer);
  lock.onchange=()=>{
   if(lock.checked&&Number.isInteger(p.seed)&&p.seed>=0&&p.seed<=4294967295)p.locks[layer]=p.seed;
   else{delete p.locks[layer];lock.checked=false;}
   schedule();
  };
  button(line,'vary-'+layer,'Shuffle',()=>{nwRandomizeStudio(p,'shuffle',layer);sync();schedule();});
  const pair=layer==='settlement'?row(g):null;
  for(const [key,d] of Object.entries(NW_TOWN_CONTROLS[layer])){
   const v=d.values;
   let input;
   if(d.type!=='select'){
    const l=make(d.type==='number'&&pair?pair:g,'label',null,d.title);
    if(d.type==='range')outputs[key]=make(l,'output');
    input=make(l,'input',key);input.type=d.type;input.min=v[0];input.max=v[1];input.step=1;
   }else input=select(g,key,d.title,v.map(x=>[x,d.options?.[x]?.title??pretty(x)]));
   fields[key]=input;
   input.oninput=()=>{p.settings[key]=d.type==='select'?input.value:input.valueAsNumber;schedule();};
  }
  if(layer==='landmarks'){
   const places=row(g,'grid');
   for(const key of nwStudioSites){
    const toggle=check(places,'place-'+key,nwStudioTitles[key]);
    toggle.parentNode.title=NW_TOWN_REGISTRY.places[key].hint;
    toggle.onchange=()=>{
     p.places=nwStudioSites.filter(k=>$('place-'+k).checked);schedule();
    };
   }
   check(g,'labels','Keep civic names as map labels').onchange=()=>{p.labels=$('labels').checked;schedule();};
  }
  make(g,'p','hint-'+layer,hint[layer],'hint');
 }
 const stamps=make(side,'details','stamps');make(stamps,'summary',null,'Custom stamps');
 const which=select(stamps,'which','Assign to',NW_TOWN_REGISTRY.stampTargets.map(k=>[k,nwStudioTitles[k]||NW_TOWN_REGISTRY.districts[k].title+' district']));
 const stampInfo=make(stamps,'p','stamp-info',null,'hint'),stampActions=row(stamps);
 const file=(parent,id,title,callback)=>{
  const input=make(parent,'input',id);input.type='file';input.accept='.json,application/json';input.hidden=true;
  button(parent,id+'-browse',title,()=>input.click());
  input.onchange=async()=>{
   const f=input.files[0];input.value='';if(!f)return;
   const request=++token;reading=true;invalidate();report('Reading '+f.name+'…');
   try{
    if(id==='guild'&&f.size>131072)throw Error('Generation packs must fit in 128 KiB.');
    if(f.size>NW_ARCHIVE_LIMITS.bytes)throw Error('File exceeds the archive limit.');
    const data=new Uint8Array(await f.arrayBuffer());
    if(request!==token)return;
    reading=false;callback(new TextDecoder('utf-8',{fatal:true}).decode(data),data);
   }catch(e){if(request===token){reading=false;report(e.message,true);}}
  };
 };
 function setPack(text){
  const pack=nwDecodeAssetPackText(text);
  if(!pack.definitions.length)throw Error('This pack has no buildings.');
  p.stamps[which.value]={text,percent:65,choice:0};stampSync();schedule();
 }
 function fromMap(project){
  const ids=project.world.entities.filter(e=>e.kind==='assetDefinition').map(e=>e.id);
  if(!ids.length)throw Error('No stamps found. Save a building as a stamp first.');
  setPack(nwExportAssetPack(project,ids));
 }
 file(stampActions,'pack','Load pack or map',(text,bytes)=>{
  if(JSON.parse(text).format==='mappo-project')fromMap(nwDecodeNativeDocument(bytes).document.project);
  else setPack(text);
 });
 button(stampActions,'current','From open map',()=>{try{fromMap(current.document.project);}catch(e){report(e.message,true);}});
 button(stampActions,'clear','Remove',()=>{delete p.stamps[which.value];stampSync();schedule();});
 const designs=select(stamps,'design','Design',[]);
 designs.onchange=()=>{p.stamps[which.value].choice=Number(designs.value);schedule();};
 const chance=make(stamps,'label',null,'Stamp chance'),chanceValue=make(chance,'output'),share=make(chance,'input','share');share.type='range';
 share.oninput=()=>{p.stamps[which.value].percent=share.valueAsNumber;chanceValue.textContent=share.value+'%';schedule();};
 const assignments=make(stamps,'p',null,null,'hint');
 function stampSync(){
  const item=p.stamps[which.value];
  const designsInPack=item?JSON.parse(item.text).definitions:[];
  designs.parentNode.hidden=!item;
  designs.replaceChildren(new Option('All designs','0'),...designsInPack.map((d,i)=>new Option(d.name,String(i+1))));
  designs.value=String(item?.choice??0);
  stampInfo.textContent=item?designsInPack.length+' designs loaded. Unusable designs fall back to a fitted building.':'No pack assigned. Use an asset pack or a map with stored stamps.';
  $('clear').disabled=!item;
  chance.hidden=!item||NW_CROWN_BUILDINGS.includes(which.value);
  share.value=item?.percent??65;chanceValue.textContent=share.value+'%';
  assignments.textContent=Object.keys(p.stamps).map(k=>nwStudioTitles[k]||NW_TOWN_REGISTRY.districts[k].title).join(' · ');
 }
 which.onchange=()=>{stampSync();if(reading)schedule();};
 const presets=row(side);side.insertBefore(presets,recipes.parentNode.nextSibling);
 const jump=select(side,'jump','',[['','Jump to settings…'],...[...nwStudioLayers,'stamps'].map(k=>[k,pretty(k)])]);
 jump.setAttribute('aria-label','Jump to settings');
 side.insertBefore(jump.parentNode,presets.nextSibling);
 jump.onchange=()=>{
  const section=jump.value==='stamps'?stamps:groups[jump.value];
  if(!section)return;
  section.open=true;section.scrollIntoView({block:'start'});section.querySelector('summary').focus({preventScroll:true});jump.value='';
 };
 const save=button(presets,'save','Save preset',()=>{
  if(!ready)return;
  const blob=new Blob([JSON.stringify(p)],{type:'application/json'});
  if(blob.size>NW_ARCHIVE_LIMITS.bytes)return report('Preset too large. Remove a stamp pack.',true);
  const a=make(root,'a');a.download=p.name.replace(/[^a-z0-9_-]+/gi,'-')+'.generation.json';
  const url=a.href=URL.createObjectURL(blob);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 });
 function loadDraft(studio,next,key){
  if(busy()||view()!==current)throw Error('Reopen Generation Studio before loading.');
  studio.check(next);
  studio.town(next); // Fully admit the new town before discarding the existing draft.
  switchDraft(studio,next,key,pack?null:p);
 }
 file(presets,'preset','Load preset',text=>{
  const next=JSON.parse(text);
  if(!pack&&next?.formatVersion!==2)adopt(nwCheckStudioPreset(next));
  else loadDraft(nwStudioFor(next),next,'custom');
 });
 const guild=make(side,'div','guild-panel');
 side.insertBefore(guild,presets.nextSibling);
 guild.style.cssText='background:#ede8d8;border:1px solid #d3ccb7;padding:9px;border-radius:8px;overflow-wrap:anywhere';
 make(guild,'strong',null,pack?pack.name:'Community packs');
 make(guild,'p',null,pack?'Pack active · Saved presets include this pack.':'Try community designs in the preview. Your open city stays unchanged.','hint');
 const buttons=row(guild);
 file(buttons,'guild',pack?'Switch pack':'Import pack',text=>{
  const studio=nwGuildStudio(JSON.parse(text));
  loadDraft(studio,studio.defaults(),'guild0');
 });
 if(pack)button(buttons,'unload','Remove pack',()=>switchDraft(null));

 button(presets,'retry','Refresh',()=>schedule(0));
 make(side,'p',null,'Preset files include seeds, locks and assigned stamp artwork. Loading a preset replaces all settings, including locks.','hint');
 function sync(){
  $('name').value=p.name;$('seed').value=p.seed;
  for(const [k,input] of Object.entries(fields))input.value=p.settings[k];
  for(const k of nwStudioSites)$('place-'+k).checked=p.places.includes(k);
  $('labels').checked=p.labels;stampSync();
 }
 function adopt(next,recipe='custom'){
  p=next;sync();schedule(0);recipes.value=recipe;
 }
 function invalidate(){
  clearTimeout(timer);ready=false;use.disabled=save.disabled=true;
 }
 function schedule(delay=240){
  ++token;reading=false;invalidate();
  if(delay)recipes.value='custom';
  const s=p.settings;
  const summaries={settlement:s.target+' buildings',roads:NW_TOWN_REGISTRY.roads[s.pattern].title,parcels:s.variation+'% variation',buildings:NW_TOWN_REGISTRY.forms[s.form]?.title??'Mixed',districts:NW_TOWN_REGISTRY.districts[s.mode]?.title??'Mixed',landmarks:p.places.length+' selected'};
  for(const key of nwStudioLayers){
   const locked=locks[key].checked=Object.hasOwn(p.locks,key);
   $('seed-'+key).textContent='Seed '+(p.locks[key]??p.seed);
   $('vary-'+key).disabled=locked;captions[key].textContent=(locked?'Locked · ':'')+summaries[key];
  }
  shuffle.disabled=roll.disabled=Object.keys(p.locks).length===nwStudioLayers.length;
  for(const [k,out] of Object.entries(outputs))out.textContent=s[k]+'%';
  const road=NW_TOWN_REGISTRY.roads[s.pattern];
  for(const [layer,group] of Object.entries(NW_TOWN_CONTROLS))for(const [key,d] of Object.entries(group)){
   if(d.options)$('hint-'+layer).textContent=d.options[s[key]]?.hint??hint[layer];
   if(d.requires)fields[key].parentNode.hidden=!road[d.requires];
  }
  report('Updating preview…');
  timer=setTimeout(()=>{
   if(!dialog.open)return;
   try{
    const next=nwStudioTown(p);
    city=next;camera=null;highlight=null;drag=null;paint();directory();
    const t=city.settlement;
    stats.textContent=s.target+' buildings  ·  '+t.roads+' streets  ·  '+t.open.length+' open sites';
    const misses=city.points.filter(x=>x.requested&&!x.custom).map(x=>nwStudioTitles[x.kind]);
    const placed=t.districts.reduce((n,d)=>n+d.placed,0);
    const districtPacks=NW_DISTRICTS.some(k=>p.stamps[k]);
    const custom=city.points.filter(x=>x.custom).length;
    report((p.labels&&city.points.some(a=>!a.space)?'Saved civic labels use format 11. ':'')+(districtPacks?placed+' district stamps placed. ':'')+(custom?custom+' custom landmarks. ':'')+(misses.length?'Default designs used for '+misses.join(', '):'Drag to pan. Scroll to zoom. Your city stays open until you accept.'));
    ready=true;use.disabled=save.disabled=false;
   }catch(e){stats.textContent='Preview out of date';report(e.message,true);}
  },delay);
 }
 const titles=nwStudioTitles;
 for(const [id,text] of [['pins','Landmarks'],['lots','Lots'],['tints','Districts'],['guide','Centers & sites']])check(tools,id,text,id==='pins').onchange=()=>paint();
 const focus=(point,scale)=>{if(!city)return;camera={x:point.x,y:point.y,zoom:Math.min(canvas.width/scale,canvas.height/(scale*.68))};paint();};
 button(tools,'detail','Center',()=>{if(city)focus(city.settlement.centers[0],108);});
 button(tools,'fit','Fit town',()=>{highlight=null;camera=null;paint();});
 function directory(){
  legend.replaceChildren();
  for(const d of city.settlement.districts){
   const profile=NW_TOWN_REGISTRY.districts[d.name];
   const b=button(legend,'visit-'+d.name,profile.title+' · '+d.count,()=>{highlight=null;focus(d,122);});
   b.style.setProperty('--ink',profile.tone);
  }
  const visit=select(legend,'visit','',[['','Find landmark'],...city.points.map(a=>[a.kind,titles[a.kind]])]);
  visit.parentNode.style.flex='0 1 155px';visit.setAttribute('aria-label','Find landmark');visit.hidden=!city.points.length;
  visit.onchange=()=>{highlight=visit.value;if(highlight){$('pins').checked=true;focus(city.points.find(a=>a.kind===highlight),86);}else $('fit').click();};
 }
 function paint(){
  if(!dialog.open||!city||!canvas.clientWidth||!canvas.clientHeight)return;
  const w=canvas.width=canvas.clientWidth*2,h=canvas.height=canvas.clientHeight*2;
  const {plan,settlement:s}=city,c=camera??nwFitCamera(plan.bounds,w,h),g=canvas.getContext('2d');
  nwRenderPresentation(g,nwComposePresentation(city.scene,{camera:c,width:w,height:h,quality:'maximum',architecture:{roofDetail:true,roofShadows:true}}));
  camera=c;
  const xy=p=>nwWorldToScreen(p,c,w,h);
  if($('lots').checked||$('tints').checked)for(const [i,r] of city.lots.entries()){
   g.beginPath();for(const p of r){const v=xy(p);g.lineTo(v.x,v.y)}g.closePath();
   const tone=NW_TOWN_REGISTRY.districts[city.locations[i].district].tone;
   g.fillStyle=tone+'63';if($('tints').checked)g.fill();
   g.strokeStyle=$('tints').checked?tone:'#674d31';g.lineWidth=Math.min(3,c.zoom*.55);if($('lots').checked)g.stroke();
  }
  if($('pins').checked){
   const used=[];
   for(const p of [...city.points].sort((a,b)=>Number(b.kind===highlight)-Number(a.kind===highlight))){
    const v=xy(p);if(v.x<0||v.y<0||v.x>w||v.y>h)continue;
    const title=titles[p.kind];g.font='bold 25px Georgia';g.textBaseline='middle';g.textAlign='center';
    const width=g.measureText(title).width+32,x=Math.max(width/2+6,Math.min(w-width/2-6,v.x));
    const lift=Math.min(145,c.zoom*7+40);
    const y=[-lift,lift,-lift-52,lift+52,-lift-104,lift+104].map(n=>v.y+n)
     .find(y=>y>=24&&y<=h-24&&!used.some(r=>Math.abs(r.x-x)<(width+r.width)/2+6&&Math.abs(r.y-y)<49));
    if(y===undefined)continue;
    used.push({x,y,width});
    g.strokeStyle='#4c3b23';g.lineWidth=2;g.beginPath();g.moveTo(v.x,v.y);g.lineTo(x,y);g.stroke();
    g.fillStyle='#ffedbb';g.beginPath();g.arc(v.x,v.y,6,0,2*Math.PI);g.fill();g.stroke();
    g.fillStyle=highlight===p.kind?'#8b4b20':'#263f35';g.strokeStyle='#f5d596';g.lineWidth=2;
    g.beginPath();g.roundRect(x-width/2,y-21,width,42,10);g.fill();g.stroke();
    g.fillStyle='#fff5da';g.fillText(title,x,y+1);
   }
  }
  if(!$('guide').checked)return;
  g.beginPath();
  for(const p of s.outer){const v=xy(p);g.lineTo(v.x,v.y);}
  g.closePath();g.strokeStyle='#315845';g.lineWidth=2;g.stroke();
  for(const p of s.open){
   const {x,y}=xy(p),a=c.zoom*7;
   g.fillStyle='#54896699';g.fillRect(x-a,y-a,2*a,2*a);
   g.strokeStyle='#356249';g.lineWidth=1;g.strokeRect(x-a,y-a,2*a,2*a);
   g.beginPath();g.moveTo(x-a,y+a);g.lineTo(x+a,y-a);g.stroke();
  }
  for(const p of s.centers){
   const {x,y}=xy(p);
   g.fillStyle='#9a4a21';g.strokeStyle='#fff9e3';g.lineWidth=3;g.beginPath();g.arc(x,y,17,0,2*Math.PI);g.fill();g.stroke();
   g.font='bold 20px system-ui';g.textAlign='center';g.fillStyle='#fff';g.fillText(String(p.center+1),x,y+7);
  }
 }
 const point=e=>nwScreenToWorld({x:2*e.offsetX,y:2*e.offsetY},camera,canvas.width,canvas.height);
 canvas.onwheel=e=>{
  if(!camera)return;e.preventDefault();
  const a=point(e);camera.zoom=Math.min(150,Math.max(.25,camera.zoom*(e.deltaY>0?.8:1.25)));
  const b=point(e);camera.x+=a.x-b.x;camera.y+=a.y-b.y;paint();
 };
 canvas.onpointerdown=e=>{
  if(!camera)return;
  canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,c:{...camera}};
 };
 canvas.onpointermove=e=>{
  if(!drag)return;
  camera.x=drag.c.x-2*(e.clientX-drag.x)/camera.zoom;camera.y=drag.c.y+2*(e.clientY-drag.y)/camera.zoom;paint();
 };
 canvas.onpointercancel=canvas.onpointerup=canvas.onlostpointercapture=()=>{drag=null;};
 const observer=new ResizeObserver(()=>{if(dialog.open){camera=null;paint();}});observer.observe(canvas);
 dialog.addEventListener('keydown',e=>e.stopPropagation());
 dialog.addEventListener('keyup',e=>e.stopPropagation());
 dialog.addEventListener('close',()=>{if(dialog.open)return;++token;reading=false;invalidate();city=null;drag=null;legend.replaceChildren();});
 return {
  open(){current=view();dialog.showModal();sync();side.scrollTop=0;schedule(0);},
  dispose(){++token;invalidate();observer.disconnect();dialog.close();dialog.remove();}
 };
}

 return {layers:nwStudioLayers,defaults:nwStudioDefaults,contract:nwStudioContract,start:nwStudioStart,
  check:nwCheckStudioPreset,town:nwStudioTown,randomize:nwRandomizeStudio,dialog:nwStudioDialog};
}
