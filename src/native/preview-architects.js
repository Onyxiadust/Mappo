import {nwStudioSlider} from './studio-controls.js';
import {NW_MASON_NAMES,NW_ESTATE_GUILDS,NW_DISTRICTS} from './engine/town-generator.js';
import {nwDefaultCharter,nwValidateCharter,nwReadGenerationPack,NW_ARCHITECT_DEFAULTS} from './architecture-rules.js';
import {nwDrawArchitecture,nwRoofOptions} from './preview-architecture.js';

export function nwEstateSurface(canvas){
 const colors=new Map();
 for(const o of canvas?.objects??[]){
  const color=o.settings.surfaces?.['ground.parcel']?.color;
  if(color)colors.set(o.targetId,color);
 }
 if(!colors.size)return null;
 const paint=()=>false;
 paint.parcelFill=(ctx,a)=>colors.get(a.id);
 return paint;
}
export function nwTerrainRoofs(canvas,view,worldId){
 const styles=new Map();
 for(const o of canvas?.objects??[]){
  const r=o.settings.roof;
  if(r)styles.set(o.targetId,nwRoofOptions({roofProfile:r.profile,roofMaterial:r.material,roofHeight:r.visualHeightMetres}));
 }
 return (ctx,areas,phase)=>{
  const style=areas.length===1&&styles.get(areas[0].id);
  return nwDrawArchitecture(ctx,areas,style?{...view,architecture:style}:view,worldId,phase);
 };
}
export function nwArchitectureReport(a){
 return a.families.length+' ordinary designs · '+a.compounds+' of '+a.requested+' compound attempts · '+a.wings+' outbuildings overall · '+a.simplified+' simplified';
}
export function nwArchitectureLabel(a,i){
 const r=a.properties[i];
 return 'Property '+(i+1)+' of '+a.properties.length+' · '+(NW_MASON_NAMES[r.family]??r.family)+
  (r.simplified?' (simplified)':'')+(r.trade?' · '+NW_ESTATE_GUILDS[r.trade].title:'')+
  ' · '+r.auxiliaries.length+' outbuildings · '+r.material+' '+r.profile;
}
export function nwArchitecturePanel(side,make,button,select,prefix,change){
 const id=k=>prefix+'-arch-'+k,choices=Object.entries(NW_MASON_NAMES);
 const mode=select(side,id('mode'),'Architecture',[['off','Existing architecture'],['custom','Design properties'],['charter','District charter']]);
 const box=make(side,'div',id('controls'));
 const pretty=k=>k[0].toUpperCase()+k.slice(1);
 const tabs=make(box,'div'),groups=make(box,'div'),tools=make(box,'div','',null,'row');
 const precedence=make(box,'p',id('rules'),'','hint');
 const notice=make(box,'p',id('notice'),'','hint');
 let pack=null,rules=null,keys=NW_DISTRICTS,ticket=0;
 const group=select(tabs,id('district'),'District character',keys.map(k=>[k,pretty(k)]));
 const inputs={},sync=[];
 function add(key,title,values){
  const e=values?select(groups,id(key),title,values):make(make(groups,'label',null,title+' · 0–100'),'input',id(key));
  if(!values){e.type='number';e.step=1;e.min=0;e.max=100;sync.push(nwStudioSlider(make,e,title));}
  inputs[key]=e;
  const update=()=>{
   const k=group.value;
   if(mode.value==='charter'&&Object.hasOwn(rules[k],key))rules[k][key]=values?e.value:e.valueAsNumber;
   read();change(false);
  };
  if(values)e.onchange=update;else e.oninput=update;
  return e;
 }
 const family=add('family','Footprint family',[['auto','Automatic'],...choices]);
 add('weight','Preferred family chance');add('complexity','Complexity');add('variety','Variation');
 add('wealth','Wealth');add('share','Compound chance');
 const trades=[['auto','District mix'],...Object.entries(NW_ESTATE_GUILDS).map(([k,v])=>[k,v.title])];
 const trade=add('trade','Trade',trades);
 add('layout','Compound layout',[['auto','Trade preference'],['ell','L · side yard'],['yard','Open yard'],['enclosed','Enclosed court']]);
 add('stage','Growth stage',[['1','I · first wing'],['2','II · service yard'],['3','III · mature property']]);
 add('material','Roof material',['auto','tile','slate','stone','thatch'].map(k=>[k,pretty(k)]));
 add('profile','Pitched roof',['auto','gabled','hipped'].map(k=>[k,pretty(k)]));
 const label=make(groups,'label',null,null,'check'),labels=make(label,'input',id('labels'));
 labels.type='checkbox';label.append('Label eligible main trade buildings');labels.onchange=()=>{global.labels=labels.checked;change(false);};
 make(box,'p',null,'Small sites may simplify. Only the main building requires access. Use spacious lots for courts. Pack imports provide forms and district styles. Existing terrain, roads and civic sites stay in place.','hint');
 function options(e,items,value){
  e.replaceChildren();for(const [k,title] of items)e.add(new Option(title,k));e.value=value;
 }
 function display(q){
  const charter=mode.value==='charter';
  tabs.hidden=!charter;box.hidden=mode.value==='off';
  const style=charter?rules[group.value]:q;
  const extra=[...(pack?.forms??[]).map(f=>['pack:'+f.id,'Pack · '+f.title]),...(pack?.districts??[]).map(d=>['district:'+d.id,'District · '+d.title])];
  options(family,charter?choices:[['auto','Automatic'],...choices,...extra],style.family);
  const regional=prefix==='earth'?[['keep','Hill keep'],['abbey','Cloister']]:[];
  options(trade,charter?[['inherit','Global trade'],...trades]:[...trades,...regional],style.trade);
  for(const k of ['weight','wealth'])inputs[k].closest('label').hidden=!charter;
  for(const [k,e] of Object.entries(inputs))if(k in style)e.value=style[k];
  for(const k of ['layout','stage','variety'])inputs[k].value=q[k];
  for(const refresh of sync)refresh();
  labels.checked=q.labels;
  save.hidden=copy.hidden=!charter;
  precedence.textContent=(charter?'District roof rules override global choices. Automatic uses local defaults. Layout, stage and variation remain global.':
   'Roof material and pitch style ordinary properties. Great Estates use their own roofs.')+
   ' Loading a pack replaces the current charter. Load a matching charter after the pack. Imported district outlines take priority where they fit.';
  notice.textContent=pack?'Loaded '+pack.name:'';
 }
 let global={...NW_ARCHITECT_DEFAULTS};
 function read(){
  if(mode.value==='off')return {};
  for(const [k,e] of Object.entries(inputs)){
   if(!Object.hasOwn(global,k)||mode.value==='charter'&&Object.hasOwn(rules[group.value],k))continue;
   global[k]=e.type==='number'?e.valueAsNumber:k==='stage'?Number(e.value):e.value;
  }
  return {architecture:{...global,labels:labels.checked,pack,charter:mode.value==='charter'?rules:null}};
 }
 function load(q){
  ticket++;global={...(q??NW_ARCHITECT_DEFAULTS)};pack=global.pack;
  keys=pack?nwReadGenerationPack(pack).engine.NW_DISTRICTS:NW_DISTRICTS;
  rules=structuredClone(global.charter??nwDefaultCharter(keys));
  options(group,keys.map(k=>[k,pretty(k)]),keys[0]);
  mode.value=q?q.charter?'charter':'custom':'off';display(global);
 }
 mode.onchange=()=>{ticket++;display(global);change(mode.value!=='off');};
 group.onchange=()=>display({...global,labels:labels.checked});
 const copy=button(tools,id('copy'),'Copy to all districts',()=>{
  for(const k of keys)rules[k]={...rules[group.value]};change(false);
 });
 const save=button(tools,id('save'),'Save charter',()=>{
  try{
   nwValidateCharter(rules,keys);
   const a=make(box,'a'),data={format:'mappo-architecture-charter',formatVersion:1,districts:rules};
   const url=a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
   a.download='Kingdom.charter.json';a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  }catch(e){notice.textContent=e.message;}
 });
 function importer(key,title,apply){
  const input=make(box,'input',id(key+'-file'));input.type='file';input.accept='.json,application/json';input.hidden=true;
  button(tools,id(key),title,()=>input.click());
  input.onchange=async()=>{
   const file=input.files[0];input.value='';if(!file)return;
   const now=++ticket;
   try{
    if(file.size>131072)throw Error('Choose a file up to 128 KiB.');
    const data=JSON.parse(await file.text());
    if(ticket!==now)return;
    apply(data);change(true);
   }catch(error){if(ticket===now)notice.textContent=error.message;}
  };
 }
 importer('load','Load charter',data=>{
  if(data?.format!=='mappo-architecture-charter'||data.formatVersion!==1||Object.keys(data).length!==3)throw Error('Choose an architecture charter.');
  nwValidateCharter(data.districts,keys);rules=data.districts;mode.value='charter';display(global);
 });
 importer('pack','Load generation pack',data=>{
  nwReadGenerationPack(data);
  const family=data.forms?.length?'pack:'+data.forms[0].id:data.districts?.length?'district:'+data.districts[0].id:null;
  if(!family)throw Error('This pack has no building forms or districts.');
  load({...global,pack:data,family,charter:null});
 });
 button(tools,id('clear'),'Reset designs',()=>{load(NW_ARCHITECT_DEFAULTS);change(true);});
 load();
 return {load,read};
}

export function nwDrawTradeSigns(ctx,rows,width,height,roofs=[]){
  ctx.save();
  ctx.font='bold 15px Georgia, serif';ctx.textBaseline='middle';ctx.textAlign='center';
  ctx.lineWidth=1.5;ctx.setLineDash([]);
  const placed=[],limit=Math.min(320,width-32);
  for(const row of rows){
   let title=row.text;
   if(ctx.measureText(title).width>limit){
    const chars=Array.from(title);
    while(chars.length&&ctx.measureText(chars.join('')+'…').width>limit)chars.pop();
    title=chars.join('')+'…';
   }
   const w=ctx.measureText(title).width+20,x=Math.max(w/2+4,Math.min(width-w/2-4,row.point.x));
   const y=[-row.rise,row.rise,-row.rise-34,row.rise+34].map(d=>row.point.y+d)
    .find(y=>y>=17&&y<=height-17&&!roofs.some(r=>Math.abs(r.x-x)<w/2+r.dx+2&&Math.abs(r.y-y)<15+r.dy)&&!placed.some(r=>Math.abs(r.x-x)<(w+r.w)/2+5&&Math.abs(r.y-y)<33));
   if(y===undefined)continue;
   placed.push({id:row.id,x,y,w,title,selected:row.selected});
   ctx.strokeStyle='#4c3b23';ctx.beginPath();ctx.moveTo(row.point.x,row.point.y);ctx.lineTo(x,y);ctx.stroke();
   ctx.fillStyle='#ffedbb';ctx.beginPath();ctx.arc(row.point.x,row.point.y,3.5,0,2*Math.PI);ctx.fill();ctx.stroke();
  }
  for(const {x,y,w,title,selected} of placed){
   ctx.fillStyle=selected?'#8b4b20':'#263f35';ctx.strokeStyle='#f5d596';
   ctx.beginPath();ctx.roundRect(x-w/2,y-13,w,26,6);ctx.fill();ctx.stroke();
   ctx.fillStyle='#fff5da';ctx.fillText(title,x,y+1);
  }
  ctx.restore();
  return placed;
}
