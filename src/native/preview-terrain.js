import {nwSurveyTerrain} from './topography.js';
import {nwGeometryPointLocation} from './world-geometry.js';
import {nwTerrainMetres,nwTerrainRelativeMm} from './engine/world-terrain.js';
import {NwDiagnosticError} from './world-diagnostic.js';
import {NW_LIMITS,nwCreateStructureMeter} from './engine/world-structure.js';

export function nwTerrainTranslation(targetId,dx,dy){
 return {operation:'terrain-transform',targetId,dx,dy,pivotX:0,pivotY:0,scaleX:1,scaleY:1,angleDegrees:0};
}
export function nwMountTerrainPanel({doc,viewport,view,selection,draw,preview,vertices,report,repaint,ready}){
 const el=id=>doc.getElementById(id);
 function make(tag,parent,text){
  const node=doc.createElement(tag);if(text)node.textContent=text;parent.append(node);return node;
 }
 const panel=make('details',doc.querySelector('aside'));panel.id='nw-terrain-tools';
 make('summary',panel,'Terrain · Royal Sculptor');
 make('p',panel,'Build on a single level, clear of cliff edges. Draw new bands on unoccupied surfaces. Negative rises make depressions. E reviews, E applies. Backspace removes a point. Esc cancels.');
 const toggle=make('button',doc.querySelector('header'),'Terrain');toggle.type='button';toggle.id='nw-terrain-toggle';
 toggle.onclick=()=>{
  if(el('nw-inspector-toggle').getAttribute('aria-expanded')!=='true')el('nw-inspector-toggle').click();
  panel.open=true;sync();panel.scrollIntoView({block:'nearest'});
 };
 function field(id,title,value){
  const node=make(Array.isArray(value)?'select':'input',make('label',panel,title));node.id='nw-terrain-'+id;
  if(Array.isArray(value)){for(const [key,label] of value)make('option',node,label).value=key;}
  else node.value=value;
  return node;
 }
 const display=field('display','Terrain view',[['relief','Relief'],['cartographic','Cartographic'],['elevation','Elevation']]);
 const key=make('p',panel);
 key.textContent='Absolute height · teal below 0 m · sand at 0 m · amber to rust above 0 m. Labels show height and rise.';
 key.hidden=true;
 display.onchange=()=>{key.hidden=display.value!=='elevation';repaint();};
 let survey=null;
 const site=field('site','Survey square',[['12','12 m'],['6','6 m'],['24','24 m'],['48','48 m']]);
 const demand=field('demand','Requested sites (optional)','');
 demand.type='number';demand.min='0';
 const findings=make('p',panel);findings.id='nw-terrain-findings';findings.hidden=true;
 findings.setAttribute('aria-live','polite');
 function clearSurvey(){
  survey=null;findings.hidden=true;findings.textContent='';hide.hidden=true;
 }
 site.onchange=demand.oninput=()=>{clearSurvey();repaint();};
 button('survey','Survey visible land',()=>{
  const {camera,width,height,pending}=viewport();
  if(!camera||pending||draft||!ready())fail('Finish the current edit before surveying');
  const size=Number(site.value),target=Number(demand.value);
  if(demand.validity.badInput||!Number.isSafeInteger(target)||target<0)fail('Enter a whole number of sites');
  // Whole, world-aligned squares only. Coarse zoom samples the central window.
  function axis(center,span,limit){
   const radius=span/(2*camera.zoom);
   const first=Math.ceil(Math.max(-NW_LIMITS.coordinate,center-radius)/size);
   const last=Math.floor(Math.min(NW_LIMITS.coordinate,center+radius)/size);
   const count=Math.min(limit,last-first);
   if(count<1)fail('Zoom out or move inside the world to fit one survey square');
   return [size*(first+Math.floor((last-first-count)/2)),count];
  }
  const [x,cols]=axis(camera.x,width,24),[y,rows]=axis(camera.y,height,16);
  const s=nwSurveyTerrain(view().document.project,{x,y,size,cols,rows,target});
  const {clear,rim,water,occupied}=s.counts,levels=s.patches.map(p=>p.heightMm/1000);
  const largest=Math.max(0,...s.patches.map(p=>p.sites));
  const count=key=>s.cells.filter(c=>c[key]).length;
  const road=s.ramps.filter(r=>r.mode==='road').length;
  survey=s;findings.hidden=false;hide.hidden=false;
  findings.textContent=[
   'Center grid '+cols+' × '+rows+' at '+size+' m. Green '+clear+' clear ('+s.clearArea+' m²), rust '+rim+' cliff, blue '+water+' water, gray '+occupied+' occupied.',
   clear?s.patches.length+' patches · elevation '+Math.min(...levels)+' to '+Math.max(...levels)+' m. Largest '+largest+' sites. '+s.served+' with a clear approach to road cells.':'No whole sites fit. Try smaller squares or another area.',
   target?(s.shortfall?'Short by '+s.shortfall+' sites within this grid.':target+' sites fit by area alone.'):'',
   clear?count('commercial')+' near roads, '+count('defensive')+' high edges, '+count('constrained')+' constrained, '+s.passes+' possible passes.':'',
   'Ramp estimates by grade only · '+road+' road, '+(s.ramps.length-road)+' foot only. No access or placement guarantee.'
  ].filter(Boolean).join(' ');
  repaint();
 });
 button('hide-survey','Clear survey',()=>{clearSurvey();repaint();});
 const hide=el('nw-terrain-hide-survey');hide.hidden=true;
 const name=field('name','New band name','Plateau 001'),parent=field('parent','Supporting surface',[]);
 name.maxLength=256;
 const mode=field('mode','Height entry',[['relative','Rise from parent'],['absolute','Absolute elevation']]);
 const height=field('height','Elevation (m)','25'),summary=make('p',panel),estimate=make('output',panel);
 height.inputMode='decimal';
 let lastKey=null,base=null,selected=null,byId=new Map(),descendants=0;
 function fail(message){throw new NwDiagnosticError('INVALID_INPUT',message,{},'editor');}
 function absolute(id,m=nwCreateStructureMeter()){
  let total=0;
  for(let depth=0;id;depth++){
   m.spend();const row=byId.get(id);if(depth>=16||!row)fail('Choose a valid supporting surface');
   total+=row.payload.deltaMm;id=row.payload.parentId;
  }
  return total;
 }
 function delta(parentId){
  const h=nwTerrainMetres(height.value.trim()),support=absolute(parentId);
  const rise=mode.value==='absolute'?nwTerrainRelativeMm(h,support):h;
  if(!rise||Math.abs(support+rise)>100000000)fail('Enter a nonzero rise within the elevation limits');
  return rise;
 }
 function describe(id){
  const rise=delta(id);
  return (absolute(id)+rise)/1000+' m absolute · '+Math.abs(rise)/1000+' m cliff '+(rise<0?'down':'up');
 }
 function update(){
  try{estimate.textContent='New band · '+describe(parent.value)+(selected?' | Height edit · '+describe(selected.payload.parentId):'');}
  catch(error){estimate.textContent=error.message;}
 }
 for(const control of [height,parent,mode])control.oninput=update;
 // These points are witnesses from already validated plans. The engine checks
 // the full polygons and corridors before any preview reaches this panel.
 const selectedBase=make('div',el('nw-selected-kind').parentElement);
 selectedBase.id='nw-terrain-base';
 const pendingBase=make('div',el('nw-review-strip'));
 pendingBase.id='nw-terrain-review';el('nw-preview-label').after(pendingBase);
 let lastReview=null;
 const supported=['building','parcel','road','junction','accessPath','waterBody','bridgeSpan'];
 function describeBase(plan,id,m){
  if(!id||!plan||!byId.size)return '';
  const match=row=>{m.spend();return row.id===id;};
  const area=plan.areas.find(match);
  if(area&&!supported.includes(area.kind))return '';
  if(area?.falls?.length){
   const drops=area.falls.map(f=>Math.abs(f.riseMm)/1000);
   return drops.length+(drops.length===1?' waterfall':' waterfalls')+' · '+drops.join(' + ')+' m downhill';
  }
  const ramp=plan.roads.find(match);
  if(ramp?.incline)return (ramp.incline==='footRamp'?'Foot ramp':'Road ramp')+' · '+(ramp.riseMm>0?'+':'')+ramp.riseMm/1000+' m · '+ramp.grade.toFixed(1)+'% grade';
  const point=area?.polygons[0].outer[0]??ramp?.points[0]??plan.junctions.find(match)?.position??plan.paths.find(match)?.points[0];
  if(!point)return '';
  let support=null;
  for(const row of plan.areas){
   m.spend();
   if(row.kind==='terrainBand'&&row.depth>(support?.depth??0)&&nwGeometryPointLocation(point,row.polygons,m)==='inside')support=row;
  }
  return (support?byId.get(support.id).payload.name:'Ground')+' · '+(support?.heightMm??0)/1000+' m';
 }
 function show(node,title,text){
  node.hidden=!text;node.textContent=text?title+' · '+text:'';
  node.style.fontSize='12px';node.style.overflowWrap='anywhere';
 }
 function sync(review){
  const next=view(),key=selection();if(next===base&&key===lastKey&&lastReview===review)return;
  if(survey&&(next!==base||review))clearSurvey();
  const changed=next!==base||key!==lastKey;lastKey=key;lastReview=review;
  const m=nwCreateStructureMeter();
  if(next!==base){
   const old=parent.value;base=next;byId=new Map();parent.replaceChildren();make('option',parent,'Ground · 0 m').value='';
   for(const e of base?.document.project.world.entities??[]){m.spend();if(e.kind==='terrainBand')byId.set(e.id,e);}
   for(const e of byId.values()){m.spend();make('option',parent,e.payload.name+' · '+absolute(e.id,m)/1000+' m · #'+e.id.split(':').at(-1)).value=e.id;}
   if(byId.has(old))parent.value=old;
   copyParent.replaceChildren();
   for(const option of parent.options){m.spend();copyParent.append(option.cloneNode(true));}
  }
  const effect=review?.effects?.find(e=>e.action!=='retire'&&e.kind==='waterBody')??review?.effects?.find(e=>e.action!=='retire'&&supported.includes(e.kind));
  show(pendingBase,'Proposed '+effect?.kind+' base',describeBase(review?.plan,effect?.id,m));
  if(effect&&['terrain-height','terrain-transform'].includes(review?.intent.operation))
   show(pendingBase,'Moving with terrain',review.effects.filter(e=>supported.includes(e.kind)).length+' affected records');
  if(!changed)return;
  show(selectedBase,'Base',describeBase(next?.plan,key,m));
  selected=byId.get(key);descendants=0;copyParent.value=selected?.payload.parentId??'';
  if(selected)for(const e of byId.values()){
   let id=e.payload.parentId;
   while(id){m.spend();if(id===key){descendants++;break;}id=byId.get(id).payload.parentId;}
  }
  summary.textContent=selected?selected.payload.name+' · on '+(byId.get(selected.payload.parentId)?.payload.name??'ground')+' · '+selected.payload.deltaMm/1000+' m relative · '+absolute(key,m)/1000+' m absolute · '+descendants+' descendants':'Select a terrain band to edit it.';
  update();
 }
 function button(id,title,run){
  const node=make('button',panel,title);node.id='nw-terrain-'+id;node.type='button';
  node.onclick=()=>{try{sync();run();}catch(error){report(error);}};
 }
 function target(){if(!selected)fail('Select one terrain band');return selected.id;}
 button('draw','Draw elevation band',()=>{delta(parent.value);draw('terrainBand');});
 button('support','Use selection as support',()=>{parent.value=target();update();});
 button('adjust','Review height change',()=>preview({operation:'terrain-height',targetId:target(),deltaMm:delta(selected.payload.parentId)}));
 button('vertices','Edit vertices',()=>{target();vertices();});
 const copyParent=field('copy-support','Copy destination',[]);
 const dx=field('dx','Move east (m)','0'),dy=field('dy','Move north (m)','0'),angle=field('angle','Rotation (degrees)','0'),sx=field('sx','Width multiplier','1'),sy=field('sy','Height multiplier','1');
 function num(input){if(!input.value.trim()||!Number.isFinite(Number(input.value)))fail('Enter a finite number');return Number(input.value);}
 button('transform','Review move, rotation or resize',()=>{
  const targetId=target(),points=selected.geometry.polygons[0].outer;
  function center(k){const values=points.map(p=>p[k]);return (Math.min(...values)+Math.max(...values))/2;}
  preview({operation:'terrain-transform',targetId,pivotX:center('x'),pivotY:center('y'),dx:num(dx),dy:num(dy),angleDegrees:num(angle),scaleX:num(sx),scaleY:num(sy)});
 });
 button('copy','Copy leaf at offset',()=>preview({operation:'terrain-copy',targetId:target(),parentId:copyParent.value||null,dx:num(dx),dy:num(dy)}));
 button('retire','Review leaf deletion',()=>preview({operation:'terrain-retire',targetId:target()}));
 make('h4',panel,'Mountain water');
 make('p',panel,'Draw a lake on one level. Cross a cliff once with both river banks to create a waterfall. Keep bridge decks clear of the rim. Use Royal Waters to set width and edit banks.');
 button('lake','Draw elevated lake',()=>{
  if(!ready())fail('Finish the current edit first');
  el('nw-water-kind').value='lake';draw('waterBody');
 });
 button('river','Draw cascading river',()=>{
  if(!ready())fail('Finish the current edit first');
  el('nw-water-kind').value='river';draw('river-route');
 });
 make('p',panel,'Relief uses city and regional ground artwork on terrace tops. Use ground paint for local details.');
 make('h4',panel,'Climb between levels');
 make('p',panel,'Choose existing junctions on adjacent levels. Click between them to add bends. Edit a finished climb with Road interior points.');
 const route=field('route','Route',[['road','Road · 25% maximum'],['foot','Foot · 50% maximum']]);
 const span=field('width','Width (m)','3'),hint=make('p',panel);
 let draft=null,cursor=null;
 function refresh(){
  hint.textContent=!draft?'':draft.start?'Click a bend or the destination junction · '+draft.interior.length+' bends · Esc cancels':'Click the starting junction · Esc cancels';
  repaint();
 }
 function cancel(){draft=null;cursor=null;refresh();}
 function back(){if(!draft)return;if(!draft.interior.length)draft.start=null;else draft.interior.pop();refresh();}
 button('ramp','Draw ramp',()=>{
  if(!ready()||!view()||draft)fail('Finish the current edit first');
  if(num(span)<=0)fail('Enter a positive route width');
  draft={start:null,interior:[]};refresh();
 });
 button('back','Undo bend',back);
 button('cancel','Cancel ramp',cancel);
 function click(p,tolerance){
  try{
   let node=null;
   for(const j of view().plan.junctions){
    const d=Math.hypot(j.position.x-p.x,j.position.y-p.y);
    if(d<=tolerance){node=j;tolerance=d;}
   }
   if(!draft.start){
    if(!node)fail('Start on an existing junction');
    draft.start=node;
   }else if(!node){
    if(draft.interior.length>=NW_LIMITS.path-2)fail('Route point limit reached');
    draft.interior.push({x:p.x,y:p.y});
   }else{
    const request={operation:'terrain-ramp',startId:draft.start.id,endId:node.id,width:num(span),mode:route.value,interior:draft.interior};
    const prior=draft;draft=null;
    try{preview(request);}catch(error){draft=prior;throw error;}
    cursor=null;
   }
   refresh();
  }catch(error){report(error);}
 }
 function overlay(ctx,xy){
  if(survey&&!draft){
   const colors={rim:'#c34e29',clear:'#23865a',water:'#286acd',occupied:'#494e54'};
   ctx.save();ctx.globalAlpha=.38;
   for(const cell of survey.cells){
    const a=xy(cell),b=xy({x:cell.x+survey.size,y:cell.y+survey.size});
    const gap=Math.min(1,(b.x-a.x)/6);
    ctx.fillStyle=colors[cell.kind];ctx.fillRect(a.x+gap,b.y+gap,b.x-a.x-2*gap,a.y-b.y-2*gap);
   }
   ctx.restore();
  }
  if(!draft)return;
  ctx.save();ctx.lineWidth=2;ctx.strokeStyle='#074340';ctx.fillStyle='#fff0ad';
  for(const j of view().plan.junctions){
   const p=xy(j.position);ctx.beginPath();ctx.arc(p.x,p.y,5,0,2*Math.PI);ctx.fill();ctx.stroke();
  }
  if(draft.start){
   const a=xy(draft.start.position);ctx.beginPath();ctx.moveTo(a.x,a.y);
   for(const v of draft.interior){const b=xy(v);ctx.lineTo(b.x,b.y);}
   ctx.stroke();if(cursor){const b=xy(cursor);ctx.setLineDash([5,4]);ctx.lineTo(b.x,b.y);ctx.stroke();}
  }
  ctx.restore();
 }
 return {sync,click,overlay,drawing:()=>!!draft,move:p=>{cursor=p;},back,cancel,display:()=>display.value,create(polygons){
  const parentId=parent.value||null;
  return {operation:'terrain-create',parentId,deltaMm:delta(parentId),name:name.value.trim(),polygons};
 }};
}
