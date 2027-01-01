import {nwSurveyDraft} from './generation-foundation.js';
import {nwCreateStructureMeter} from './engine/world-structure.js';
import {nwDiagnosticCodeIs} from './engine/world-diagnostic.js';
import {nwWorldToScreen,nwScreenToWorld} from './engine/preview-renderer.js';

// Use whole footprints. A shore is reachable only by walking through
// clear cells to a wet neighbour on the very same elevation surface.
export function nwRankDraft(grid,m=nwCreateStructureMeter()){
 const {cells,patches,cols,rows,size}=grid;
 const shore=[],distance=[],kind=[],clearance=[],queue=[];
 function around(i,diagonal,visit){
  const x=i%cols,y=Math.floor(i/cols);
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   if(!dx&&!dy||!diagonal&&dx&&dy||x+dx<0||x+dx>=cols||y+dy<0||y+dy>=rows)continue;
   m.spend();visit(i+dy*cols+dx);
  }
 }
 for(const [i,c] of cells.entries()){
  m.spend();
  if(c.kind!=='clear'){clearance[i]=0;queue.push(i);}
  if(c.kind==='water'){distance[i]=0;kind[i]=c.waterKind;shore.push(i);}
 }
 for(let k=0;k<shore.length;k++){
  const i=shore[k];
  around(i,false,j=>{
   if(distance[j]!==undefined||cells[j].kind!=='clear'||cells[j].bandId!==cells[i].bandId)return;
   distance[j]=distance[i]+1;kind[j]=kind[i];shore.push(j);
  });
 }
 // Eight-neighbour distance gives the largest centered square free
 // of water and rims. The survey boundary limits it in the same way.
 for(let k=0;k<queue.length;k++){
  const i=queue[k];
  around(i,true,j=>{
   if(clearance[j]===undefined){clearance[j]=clearance[i]+1;queue.push(j);}
  });
 }
 const sites=cells.map((c,i)=>{
  if(c.kind!=='clear')return null;
  m.spend();
  const u=i%cols,v=Math.floor(i/cols),radius=Math.min(u,cols-1-u,v,rows-1-v,(clearance[i]??Infinity)-1);
  const span=(2*radius+1)*size,area=patches[c.patch].sites*size*size;
  const walk=distance[i]??null;
  // Preference weights only. Neither water nor altitude is required.
  const room=Math.log2(1+span/size),growth=Math.log2(1+patches[c.patch].sites);
  const access=walk===null?0:1/(1+walk*size/100);
  const score=room+growth/2+access*3-(c.pass?1:0);
  return {i,patch:c.patch,x:c.x+size/2,y:c.y+size/2,height:c.heightMm/1000,
   span,area,walk,shore:kind[i]??null,pass:c.pass,score};
 });
 return {...grid,sites};
}

// Each planning identity is bound to one admitted, immutable editor view.
// Keep only its latest extent. Rerolls with new terrain get a fresh identity.
const nwDraftSurveys=new WeakMap();
export function nwGreatSurvey(candidate){
 const {width,height}=candidate.recipe,plan=candidate.planning;
 const prior=nwDraftSurveys.get(plan);
 if(prior&&plan.mode==='landscape'&&prior.width===width&&prior.height===height)return prior.grid;
 // A 12 m neighborhood sample is useful at town scale. Wider worlds
 // start near one square per ten preview pixels. If geometry work runs
 // out, retry at a coarser resolution and publish the actual spacing.
 let size=Math.max(12,Math.ceil(Math.max(width,height)/96));
 for(;;){
  const m=nwCreateStructureMeter();
  try{
   const grid=nwRankDraft(nwSurveyDraft(plan,width,height,size,m),m);
   // The scan freezes cells, patches, ramps and counts. Freeze the derived
   // rankings too before sharing with settlement, road and preview callers.
   grid.sites.forEach(Object.freeze);
   Object.freeze(grid.sites);Object.freeze(grid);
   nwDraftSurveys.set(plan,{width,height,grid});
   return grid;
  }
  catch(e){
   if(!nwDiagnosticCodeIs(e,'RESOURCE_EXHAUSTED')||size>=Math.min(width,height))throw e;
   size=Math.min(Math.min(width,height),size*2);
  }
 }
}

export function nwSurveyChoices(grid,mode,minimum=0){
 const best=new Map();
 const compare=(a,b)=>{
  const tie=b.score-a.score||Math.hypot(a.x,a.y)-Math.hypot(b.x,b.y)||a.i-b.i;
  if(mode==='shore')return a.walk-b.walk||tie;
  if(mode==='high')return b.height-a.height||tie;
  if(mode==='space')return b.span-a.span||b.area-a.area||tie;
  return tie;
 };
 for(const s of grid.sites){
  if(!s||s.span<minimum||mode==='shore'&&s.walk===null||mode==='high'&&s.height<=0)continue;
  const old=best.get(s.patch);
  if(!old||compare(s,old)<0)best.set(s.patch,s);
 }
 return [...best.values()].sort(compare);
}

export function nwMountGreatSurvey({tools,footer,canvas,make,row,select,button,paint,found}){
 const mode=select(tools,'earth-survey','Settlement survey',[['off','Off'],['balanced','Balanced'],['shore','Waterfront'],['high','High ground'],['space','Open space']]);
 const width=make(tools,'label',null,'Min. clear width (m)'),minimum=make(width,'input','earth-minimum');
 minimum.type='number';minimum.min=0;minimum.value=0;minimum.step='any';minimum.style.width='100%';
 const bar=make(footer,'div','earth-survey-bar');
 bar.style.cssText='background:#fcfaf2;border-top:1px solid #cbd5c7;padding:10px 14px;font-size:13px;line-height:1.5';
 const nav=row(bar),status=make(nav,'strong','earth-survey-status');
 status.style.flex='1 1 200px';
 const back=button(nav,'earth-prev','Previous',()=>move(-1)),next=button(nav,'earth-next','Next',()=>move(1));
 const settle=button(nav,'earth-found','Settle here',()=>found(grid.sites[active]),'primary');
 const start=button(tools,'earth-find','Find a settlement site',()=>{mode.value='balanced';changed();});
 const info=make(bar,'div','earth-site');info.setAttribute('role','status');
 const key=make(bar,'div','earth-survey-key');key.style.cssText='font-size:12px;color:#456158';
 let grid=null,choices=[],active=-1,index=0,dirty=true,camera=null;
 function reset(){
  grid=null;choices=[];active=-1;dirty=true;camera=null;
  status.textContent=info.textContent=key.textContent='';
  settle.disabled=back.disabled=next.disabled=true;
 }
 function changed(){
  dirty=true;bar.hidden=width.hidden=mode.value==='off';
  start.hidden=!bar.hidden;
  canvas.style.cursor=bar.hidden?'default':'crosshair';paint();
 }
 mode.onchange=minimum.oninput=changed;
 width.hidden=bar.hidden=true;
 function move(delta){
  if(!choices.length)return;
  index=(index+delta+choices.length)%choices.length;
  active=choices[index].i;paint();
 }
 canvas.onclick=e=>{
  if(!grid||!camera||bar.hidden)return;
  const r=canvas.getBoundingClientRect();
  const p=nwScreenToWorld({x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height},camera,canvas.width,canvas.height);
  const col=Math.floor((p.x-grid.x)/grid.size),line=Math.floor((p.y-grid.y)/grid.size);
  if(col<0||line<0||col>=grid.cols||line>=grid.rows)return;
  active=line*grid.cols+col;
  const match=choices.findIndex(s=>s.patch===grid.cells[active].patch);
  if(match>=0)index=match;
  paint();
 };
 function describe(){
  const s=grid.sites[active],c=grid.cells[active],n=choices.length;
  settle.disabled=!s;
  const current=choices[index]?.i===active;
  status.textContent=(n?(current?'Area '+(index+1)+' of '+n:'Inspecting · '+n+' matching areas'):'No matching areas')+
   ' · '+(grid.clearArea/10000).toLocaleString('en-US',{maximumFractionDigits:2})+' ha clear overall';
  next.disabled=back.disabled=n===0||n===1&&current;
  key.textContent=grid.size+' m grid · Green highlights matching areas. The dashed square shows clear width. Click anywhere to inspect.';
  if(!c){
   info.textContent=!minimum.checkValidity()?'Enter a nonnegative width.':
    !grid.counts.clear?'No clear squares at this resolution.':
    mode.value==='shore'&&!grid.sites.some(s=>s?.walk!=null)?'No reachable shore at this resolution. Try Balanced.':
    mode.value==='high'&&!grid.sites.some(s=>s?.height>0)?'No clear ground above 0 m at this resolution. Try Open space.':
    'Try a smaller width or another survey preference.';
   return;
  }
  if(!s){
   info.textContent=c.rim?(c.water?'Water crosses an elevation edge here.':'An elevation edge crosses this square.'):
    c.water?'This square intersects '+({river:'a river',lake:'a lake',ocean:'the coast'}[c.waterKind]??'water')+'.':'Occupied square.';
   return;
  }
  const water=s.walk!==null?({ocean:'coast',river:'river',lake:'lake'}[s.shore]??'water')+' ~'+s.walk*grid.size+' m by level ground':
   c.waterSteps===null?'no water':'no level route to water on this grid';
  info.textContent='('+s.x+', '+s.y+') m · elevation '+s.height+' m · '+s.span+' m clear width · '+s.area.toLocaleString('en-US')+
   ' m² connected · '+water+(s.pass?' · narrow pass':'');
 }
 function draw(ctx,candidate,cam){
  if(bar.hidden)return;
  camera=cam;
  if(dirty){
   try{grid??=nwGreatSurvey(candidate);}
   catch(e){
    if(!nwDiagnosticCodeIs(e,'RESOURCE_EXHAUSTED'))throw e;
    status.textContent='Survey exceeded the native work budget.';return;
   }
   choices=minimum.checkValidity()?nwSurveyChoices(grid,mode.value,Number(minimum.value)):[];
   index=0;active=choices[0]?.i??-1;dirty=false;
  }
  describe();
  const eligible=new Set(choices.map(s=>s.patch)),focus=grid.sites[active];
  const project=p=>nwWorldToScreen(p,cam,canvas.width,canvas.height),side=grid.size*cam.zoom;
  ctx.save();
  for(const s of grid.sites){
   if(!s||!eligible.has(s.patch))continue;
   const p=project(s);
   ctx.fillStyle=focus?.patch===s.patch?'rgba(10,135,92,.36)':'rgba(76,141,77,.19)';
   ctx.fillRect(p.x-side/2,p.y-side/2,side,side);
  }
  if(active>=0){
   const c=grid.cells[active],p=project({x:c.x+grid.size/2,y:c.y+grid.size/2});
   const span=(focus?.span??grid.size)*cam.zoom;
   ctx.lineWidth=4;ctx.strokeStyle='#fffdf0';ctx.strokeRect(p.x-span/2,p.y-span/2,span,span);
   ctx.setLineDash([10,6]);ctx.strokeStyle='#183f36';ctx.strokeRect(p.x-span/2,p.y-span/2,span,span);ctx.setLineDash([]);
   ctx.beginPath();ctx.arc(p.x,p.y,10,0,2*Math.PI);ctx.fillStyle=focus?'#ffbd49':'#dc6548';ctx.fill();ctx.stroke();
  }
  ctx.restore();
 }
 function preview(on){
  mode.parentNode.hidden=on;bar.hidden=width.hidden=on||mode.value==='off';
  start.hidden=on||mode.value!=='off';canvas.style.cursor=bar.hidden?'default':'crosshair';
 }
 function restore(candidate,point){
  mode.value='balanced';minimum.value=0;preview(false);
  grid=nwGreatSurvey(candidate);choices=nwSurveyChoices(grid,mode.value);
  const site=grid.sites.find(s=>s&&s.x===point.x&&s.y===point.y);
  if(!site)throw Error('Saved settlement site is no longer clear.');
  active=site.i;index=choices.findIndex(s=>s.patch===site.patch);dirty=false;
  return site;
 }
 return {reset,draw,preview,restore,selected:()=>bar.hidden?null:grid?.sites[active]};

}
