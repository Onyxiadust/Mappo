import {nwStudioSections,nwStudioSlider} from './studio-controls.js';
import {nwEstateDescription} from './great-estates.js';
import {nwEstateSurface,nwArchitecturePanel,nwArchitectureReport,nwArchitectureLabel,nwTerrainRoofs} from './preview-architects.js';
import {nwPlotLabel,nwPlotPanel,nwPlotReport,nwDrawPlots} from './surveyors.js';
import {nwGrowthPanel,nwDrawGrowth,nwGrowthReport} from './living-kingdom.js';
import {nwKingsPanel,nwKingsReport,nwKingsTrace} from './kings-roads.js';
import {nwHeartPanel,nwHeartReport,nwDrawHearts} from './kingdom.js';
import {nwPlanningPanel} from './generation-foundation.js';
import {nwDomainPlan,nwDomainBox,nwSuggestStreet} from './domain.js';
import {NW_SITING} from './high-ground.js';
import {NW_HILL_LORDS} from './hill-lords.js';
import {nwEncodeNativeDocument} from './engine/world-archive.js';
import {nwDrawNative,nwFitCamera,nwScreenToWorld,nwWorldToScreen} from './engine/preview-renderer.js';
import {nwRoofOptions} from './preview-architecture.js';

export function nwMountDomain({root,make,button,select,row,check,source,frame,accept}){
 const main=row(frame,'main'),side=row(main,'side'),viewer=row(main,'view'),tools=row(viewer,'tools');
 const stage=row(viewer,'stage'),canvas=make(stage,'canvas','domain-map'),badge=make(stage,'div','domain-badge','','stats');
 canvas.setAttribute('aria-label','Current landscape. Drag to pan or draw with the selected tool. Scroll to zoom.');
 const info=make(viewer,'div','domain-report','','legend'),foot=row(frame,'bottom'),status=make(foot,'div','domain-status','','summary');
 status.setAttribute('role','status');
 const setup=make(side,'div','domain-setup');
 make(setup,'strong',null,'Quick setup');
 make(setup,'p',null,'Preview on a copy. Only Open plan replaces your map.','hint');
 const pages=nwStudioSections({side,make,button,prefix:'domain'});
 const surveyPage=pages.section('survey','Land survey','Capacity and sites').panel;
 const capacity=nwPlanningPanel(surveyPage,make,'domain-capacity');
 make(surveyPage,'p',null,'Choose the survey size, then preview the plan to inspect land and capacity.','hint');
 const centersPage=pages.section('centers','Settlement centers','Placement and influence');
 const roadPage=pages.section('roads','Roads','Exits and crossings');
 const growthPage=pages.section('growth','Growth','Density and districts');
 const lotPage=pages.section('lots','Parcels','Lots and setbacks');
 const designPage=pages.section('design','Buildings','Architecture and estates');
 pages.reset();
 const region=select(setup,'domain-region','Build area',[['','Outside existing regions']]);
 const rebuild=check(setup,'domain-rebuild','Replan generated properties in this district',false);
 const warning=make(setup,'p','domain-warning','Replanning removes eligible generated buildings, parcels and their paths in this district, including edits to them.','hint');
 const tool=select(setup,'domain-tool','Map tool',[['pan','Pan'],['site','Choose site · click'],['reserve','Reserve land · drag a box'],['street','Starter street · drag a line']]);
 const edit=row(setup);
 button(edit,'domain-suggest','Suggest street',()=>{
  invalidate();
  try{street=nwSuggestStreet(base,anchor,reserves,region.value);say('Street suggested. Review its location and preview the plan.');}
  catch(e){street=null;say(e.message,true);}
  paint();
 });
 button(edit,'domain-reset','Clear marks',()=>{street=anchor=null;reserves=[];invalidate();paint();});
 const guidance=make(setup,'p',null,null,'hint');
 const siting=select(centersPage.panel,'domain-siting','Settlement preference',NW_SITING.map(k=>[k,k[0].toUpperCase()+k.slice(1)]));
 const hearts=nwHeartPanel(centersPage.panel,make,select,'domain',n=>{if(n===0)roads.load();invalidate();paint();});
 const roads=nwKingsPanel(roadPage.panel,make,select,'domain',enabled=>{
  if(enabled&&!hearts.read().length)hearts.load([{kind:'market',strength:100,position:null}]);
  invalidate();paint();
 });
 make(roadPage.panel,'p',null,'Custom approaches add a market center if no center is selected.','hint');
 const growth=nwGrowthPanel(growthPage.panel,make,select,'domain',()=>{invalidate();paint();});
 const plots=nwPlotPanel(lotPage.panel,make,select,'domain',()=>{invalidate();paint();});
 const architects=nwArchitecturePanel(designPage.panel,make,button,select,'domain',()=>{invalidate();paint();});
 const grid=row(setup,'grid');
 for(const [id,title] of [['hearts','Centers'],['arteries','Road approaches'],['growth','Growth pattern'],['division','Parcel layout'],['arch-mode','Architecture']]){
  const field=root.getElementById('domain-'+id);
  field.parentNode.firstChild.textContent=title;
 }
 const tuning=[];
 for(const id of ['density','compactness','plot-street','plot-contrast','plot-alignment','plot-fill','heart-0-strength','heart-1-strength','heart-2-strength']){
  const field=root.getElementById('domain-'+id);
  tuning.push(nwStudioSlider(make,field,field.parentNode.firstChild.textContent));
 }
 function number(id,label,max,value,min=1){
  const e=make(make(grid,'label',null,label),'input','domain-'+id);
  e.type='number';e.min=min;e.max=max;e.step=1;e.defaultValue=String(value);return e;
 }
 const homes=number('homes','Properties · 1–60',60,12),target=number('target','Squares · 1–200',200,100);
 const seed=number('seed','Seed',4294967295,42,0),estates=number('estates','Estates · 0–6',6,0,0);
 const lots=select(lotPage.panel,'domain-lots','Home lots',[['compact','Compact'],['village','Village'],['spacious','Spacious']]);
 surveyPage.append(target.parentNode);
 designPage.panel.append(estates.parentNode);
 const estate=select(designPage.panel,'domain-estate','Estate type',Object.entries(NW_HILL_LORDS));
 const grounds=select(designPage.panel,'domain-grounds','Estate grounds',[['classic','Classic'],['great','The Great Estates']]);
 const estateHint=make(designPage.panel,'p',null,'Farmsteads favor level land, hill keeps favor drops and cloisters seek quiet approaches. Smithies and trading halls favor access to roads and water. Only the main door needs a path.','hint');
 let visit=-1;
 const estateTour=button(tools,'domain-visit','Inspect estate',()=>{
  const es=result?.terraces?.estates;if(!es?.length)return;
  visit=(visit+1)%es.length;before=false;const e=es[visit];fitPoints(e.plot);paint();
  say(NW_HILL_LORDS[e.kind]+' · '+e.height+' m · '+e.auxiliaries.length+' outbuildings'+nwEstateDescription(e));
 });
 const build=button(tools,'domain-preview','Preview plan',preview,'primary');
 let lotIndex=-1,property=-1;
 const tour=button(tools,'domain-property','Inspect property',()=>{
  const a=result?.terraces?.architecture;if(!a)return;
  property=(property+1)%a.properties.length;before=false;fitPoints(a.properties[property].plot);paint();
  say(nwArchitectureLabel(a,property));
 });
 const inspectPlot=button(tools,'domain-plot','Inspect lot',()=>{
  const list=result?.terraces?.lots;
  if(!list?.length)return;
  lotIndex=(lotIndex+1)%list.length;
  const lot=list[lotIndex];
  before=false;fitPoints([...lot.plot,...lot.path]);paint();
  say(nwPlotLabel(lot,lotIndex,list.length));
 });
 const compare=button(tools,'domain-compare','Show original',()=>{before=!before;paint();});
 const inspect=button(tools,'domain-inspect','Inspect district',()=>{
  const ds=result.settlement.districts;district=(district+1)%ds.length;
  before=false;fitPoints(ds[district].polygon.outer);paint();
 });
 button(tools,'domain-fit','Fit map',()=>{camera=null;paint();});
 const downloads=row(foot);
 button(downloads,'domain-reset-draft','Reset draft',resetDraft);
 button(downloads,'domain-original','Save original',()=>save(nwEncodeNativeDocument(base.document),'original'));
 const copy=button(downloads,'domain-copy','Save plan as copy',()=>{if(result)save(result.bytes,'domain');});
 const agree=check(foot,'domain-agree','Replace the open map and reset history',false);
 const apply=button(foot,'domain-use','Open plan',()=>{
  if(!result||!agree.checked||before)return;
  if(!accept(result.bytes,result.planning))say('The map changed. Reopen Generation Studio.',true);
 },'primary');
 let base,result,camera,drag,street,anchor,reserves=[],before=false,district=-1;
 function save(bytes,tag){
  const a=make(root,'a'),url=URL.createObjectURL(new Blob([bytes],{type:'application/json'}));
  a.href=url;a.download='Mappo-'+tag+'.mappo.json';a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 }
 function say(message,error=false){status.textContent=message;status.classList.toggle('error',error);}
 function controls(){
  for(const sync of tuning)sync();
  guidance.hidden=tool.value==='pan';
  guidance.textContent=({site:'Click to limit the survey to nearby roads.',reserve:'Drag a box to reserve land as a region in the copy.',street:'Draw one separate street on dry, level ground.'})[tool.value]??'';
  const choice=id=>root.getElementById('domain-'+id).selectedOptions[0]?.textContent;
  centersPage.description.textContent=choice('hearts')==='Off'?choice('siting'):choice('hearts');
  roadPage.description.textContent=choice('arteries');
  growthPage.description.textContent=choice('growth');
  lotPage.description.textContent=choice('division');
  designPage.description.textContent=Number(estates.value)?estates.value+(estates.value==='1'?' estate':' estates'):choice('arch-mode');
  rebuild.parentNode.hidden=!region.value;
  estateTour.hidden=!result?.terraces?.estates?.length;estateTour.textContent=visit<0?'Inspect estate':'Next estate';
  tour.hidden=!result?.terraces?.architecture;
  tour.textContent=property<0?'Inspect property':'Next property';
  inspectPlot.hidden=!result?.terraces?.lots?.length;
  inspectPlot.textContent=lotIndex<0?'Inspect lot':'Next lot';
  rebuild.disabled=!region.value;if(!region.value)rebuild.checked=false;
  warning.hidden=!rebuild.checked;grounds.parentNode.hidden=estate.parentNode.hidden=!Number(estates.value);
  estateHint.hidden=grounds.parentNode.hidden||grounds.value!=='great';
  copy.disabled=inspect.disabled=compare.disabled=agree.disabled=!result;
  apply.disabled=!result||!agree.checked||before;
  compare.textContent=before?'Show plan':'Show original';
  canvas.style.cursor=tool.value==='pan'?'grab':'crosshair';
 }
 function invalidate(){
  capacity(null);result=null;visit=property=lotIndex=-1;before=false;district=-1;agree.checked=false;
  info.textContent='Preview first. You can download a separate copy without changing the open map.';
  say('The original is unchanged.');controls();
 }
 function preview(){
  invalidate();
  try{
   const anchors=hearts.read();
   result=nwDomainPlan(base,{...architects.read(),...plots.read(),...growth.read(),...roads.read(),...(anchors.length?{hearts:anchors}:{}),regionId:region.value,rebuild:rebuild.checked,anchor,street,reserves,
    siting:siting.value,homes:homes.valueAsNumber,target:target.valueAsNumber,seed:seed.valueAsNumber,
    lots:lots.value,estates:estates.valueAsNumber,estate:estate.value,grounds:!!estates.valueAsNumber&&grounds.value==='great'});
   capacity(result.planning);
   const {terraces:t,settlement:s,removed}=result;
   info.textContent=t.placed+' of '+homes.value+' properties · '+(t.estates?.length??0)+' of '+estates.value+' estates · '+s.sites+' of '+target.value+' squares · '+s.levels+' elevations';
   if(result.branches)info.textContent+=' · '+nwKingsReport(result.branches);
   if(t.architecture)info.textContent+=' · '+nwArchitectureReport(t.architecture);
   if(t.lots)info.textContent+=' · '+nwPlotReport(t.lots);
   if(t.gaps)info.textContent+=' · '+nwGrowthReport(s,t);
   if(t.hearts)info.textContent+=' · '+nwHeartReport(s,t);
   say(removed.length?'Replacing '+removed.length+' generated records in the selected district. Compare before opening.':'No existing records removed. Save a copy or open this plan.');
   camera=null;controls();
  }catch(e){say(e.message,true);}
  paint();
 }
 function fitPoints(ps){
  const xs=ps.map(v=>v.x),ys=ps.map(v=>v.y);
  camera=nwFitCamera({minX:Math.min(...xs)-18,minY:Math.min(...ys)-18,maxX:Math.max(...xs)+18,maxY:Math.max(...ys)+18},canvas.width,canvas.height);
 }
 function paint(){
  if(frame.hidden||!base||!canvas.clientWidth||!canvas.clientHeight)return;
  const w=canvas.width=canvas.clientWidth*2,h=canvas.height=canvas.clientHeight*2;
  const ctx=canvas.getContext('2d'),plan=result&&!before?result.plan:base.plan;
  camera??=nwFitCamera(result?.plan.bounds??base.plan.bounds,w,h);
  const view={camera,width:w,height:h,architecture:nwRoofOptions()};
  nwDrawNative(ctx,plan,camera,w,h,null,null,null,null,null,[],nwEstateSurface((result&&!before?result:base).document.canvas),null,nwTerrainRoofs((result&&!before?result:base).document.canvas,view,base.document.project.world.id));
  if(result&&!before)nwKingsTrace(ctx,result.branches,camera,w,h);
  if(result&&!before)nwDrawGrowth(ctx,result.settlement,result.terraces,camera,w,h);
  if(result&&!before)nwDrawHearts(ctx,result.settlement,result.terraces,camera,w,h);
  if(result&&!before)nwDrawPlots(ctx,result.terraces.lots,camera,w,h);
  const xy=p=>nwWorldToScreen(p,camera,w,h);
  function draw(points,color,fill=false){
   ctx.beginPath();for(const p of points){const v=xy(p);ctx.lineTo(v.x,v.y);}
   if(fill){ctx.closePath();ctx.fillStyle=color+'24';ctx.fill();}
   ctx.lineWidth=4;ctx.strokeStyle=color;ctx.stroke();
  }
  for(const a of base.plan.areas)if(a.kind==='region')for(const poly of a.polygons)draw(poly.outer,a.id===region.value?'#11765b':'#a64332',true);
  for(const [a,b] of reserves)draw(nwDomainBox(a,b).outer,'#a64332',true);
  if(street&&!result)draw(street,'#11605c');
  if(anchor){const v=xy(anchor);ctx.beginPath();ctx.arc(v.x,v.y,12,0,Math.PI*2);ctx.fillStyle='#ce6614';ctx.fill();}
  if(drag&&drag.end&&drag.tool==='street')draw([drag.start,drag.end],'#11605c');
  if(drag&&drag.end&&drag.tool==='reserve'){
   const a=drag.start,b=drag.end;draw([a,{x:b.x,y:a.y},b,{x:a.x,y:b.y}],'#a64332',true);
  }
  badge.textContent=(result&&!before?'Plan':'Original')+' · '+reserves.length+' new reserves'+(street?' · starter street':'');
  controls();
 }
 for(const e of [siting,homes,target,seed,estates,lots,estate,grounds,rebuild,region])e.oninput=()=>{
  if(e===region){
   rebuild.checked=false;anchor=street=null;
   const r=base.plan.areas.find(a=>a.id===region.value);
   if(r)fitPoints(r.polygons.flatMap(p=>p.outer));else camera=null;
  }
  invalidate();paint();
 };
 agree.onchange=controls;tool.onchange=controls;
 const point=e=>nwScreenToWorld({x:e.offsetX*2,y:e.offsetY*2},camera,canvas.width,canvas.height);
 canvas.onwheel=e=>{
  if(!camera||drag)return;e.preventDefault();const a=point(e);
  camera.zoom=Math.min(130,Math.max(.01,camera.zoom*(e.deltaY>0?.8:1.25)));
  const b=point(e);camera.x+=a.x-b.x;camera.y+=a.y-b.y;paint();
 };
 canvas.onpointerdown=e=>{
  if(!camera||e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);
  drag={tool:tool.value,start:point(e),x:e.clientX,y:e.clientY,c:{...camera}};
  if(tool.value!=='pan')invalidate();
 };
 canvas.onpointermove=e=>{
  if(!drag)return;
  if(drag.tool==='pan'){camera.x=drag.c.x-2*(e.clientX-drag.x)/camera.zoom;camera.y=drag.c.y+2*(e.clientY-drag.y)/camera.zoom;}
  else drag.end=point(e);
  paint();
 };
 canvas.onpointerup=e=>{
  if(!drag)return;
  const {tool:kind,start}=drag,end=point(e);drag=null;
  try{
   if(kind==='site'){anchor=end;street=null;}
   if(kind==='street'){street=[start,end];anchor=null;}
   if(kind==='reserve'){
    if(reserves.length>=12)throw Error('Use up to twelve reserves per plan.');
    nwDomainBox(start,end);reserves.push([start,end]);
   }
  }catch(err){say(err.message,true);}
  tool.value='pan';paint();
 };
 canvas.onpointercancel=canvas.onlostpointercapture=()=>{drag=null;paint();};
 function resetDraft(){
  pages.reset();camera=street=anchor=drag=null;reserves=[];region.value='';
  for(const field of [homes,target,seed,estates])field.value=field.defaultValue;
  lots.selectedIndex=estate.selectedIndex=0;
  hearts.load();roads.load();growth.load();plots.load();architects.load();
  grounds.value='classic';tool.value='pan';siting.value='distributed';rebuild.checked=false;
  invalidate();paint();
 }
 const observer=new ResizeObserver(()=>{camera=null;paint();});
 function stop(){observer.disconnect();frame.hidden=true;drag=result=base=null;}
 return {stop,pause(){observer.disconnect();drag=null;invalidate();},open(){
  if(base&&base===source()){
   frame.hidden=false;rebuild.checked=false;tool.value='pan';invalidate();observer.observe(canvas);paint();build.focus();return;
  }
  base=source();frame.hidden=false;
  region.replaceChildren(new Option('Outside existing regions',''));
  for(const a of base.plan.areas)if(a.kind==='region')region.add(new Option('Region '+a.id.split(':').at(-1),a.id));
  resetDraft();observer.observe(canvas);build.focus();
 }};
}
