// Royal Topography RT-02. Geometry depends only on the portable recipe.
// Fresh editor identities and timestamps are deliberately outside the seed.
import {nwDrawNative,nwFitCamera} from './engine/preview-renderer.js';
import {nwEmptyProject,nwCreateStructureMeter} from './engine/world-structure.js';
import {nwCreateEditorHost,nwSecureNamespace,nwAppearanceDocumentCapabilities} from './engine/preview-host.js';
import {nwEncodeNativeDocument} from './engine/world-archive.js';
import {nwSurveyTerrain} from './topography.js';
import {NW_APP_VERSION} from './version.js';

export const NW_MOUNTAIN_DEFAULTS=Object.freeze({format:'mappo-mountain-preset',formatVersion:1,name:'Highwatch',seed:42,
 form:'range',span:960,levels:5,rise:20,peaks:3,roughness:55,bearing:15});

export function nwMountainRecipe(p){
 const integer=(k,min,max)=>Number.isSafeInteger(p[k])&&p[k]>=min&&p[k]<=max&&!Object.is(p[k],-0);
 const keys=Object.keys(NW_MOUNTAIN_DEFAULTS);
 if(!p||typeof p!=='object'||Object.keys(p).length!==keys.length||!keys.every(k=>Object.hasOwn(p,k))||
    p.format!==NW_MOUNTAIN_DEFAULTS.format||p.formatVersion!==1||typeof p.name!=='string'||!p.name.trim()||
    p.name.length>80||/[\u0000-\u001f\ud800-\udfff]/u.test(p.name)||!['ridge','range','plateau'].includes(p.form)||
    !integer('seed',0,4294967295)||!integer('levels',3,6)||!integer('rise',1,100)||!integer('span',240,2400)||
    !integer('peaks',2,4)||!integer('roughness',0,100)||!integer('bearing',0,359))
  throw Error('Check the mountain recipe and enter whole numbers within the displayed limits.');
 return Object.freeze(Object.fromEntries(keys.map(k=>[k,p[k]])));
}

export function nwMountainBands(recipe){
 const p=nwMountainRecipe(recipe),plateau=p.form==='plateau',range=p.form==='range';
 let state=p.seed;
 const random=()=>{
  state=(state+0x6d2b79f5)>>>0;
  let a=Math.imul(state^(state>>>15),state|1);
  a^=a+Math.imul(a^(a>>>7),a|61);
  return ((a^(a>>>14))>>>0)/4294967296;
 };
 const noise=()=>2*random()-1,rough=p.roughness/100;
 const angle=p.bearing*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle);
 const point=(t,v)=>{
  const u=(t/24-.5)*p.span;
  // Native world coordinates forbid negative zero after millimetre rounding.
  const mm=value=>Math.round(value*1000)/1000||0;
  return {x:mm(u*cos-v*sin),y:mm(u*sin+v*cos)};
 };
 // A sampled spine with two independent flanks. Smooth bends and smaller
 // local changes both survive in the stepped contours above the foothills.
 const phase=random()*Math.PI*2,bend=.07*noise();
 const base=Array.from({length:25},(_,t)=>{
  const f=t/24;
  const center=p.span*(bend*Math.sin(Math.PI*f)+rough*(.045*Math.sin(phase+f*8)+.012*noise()));
  const radius=p.span*(plateau?.36:range?.215:.135)*Math.pow(4*f*(1-f),plateau?.32:.54);
  return {t,lo:center-radius*(1+rough*.24*noise()),hi:center+radius*(1+rough*.24*noise())};
 });
 // Keep the underside of each shoulder irregular without turning fine
 // ridges into a row of teeth.
 const spine=base.map((k,i)=>{
  if(!i||i===24)return k;
  const smooth=key=>.6*k[key]+.2*(base[i-1][key]+base[i+1][key]);
  return {t:i,lo:smooth('lo'),hi:smooth('hi')};
 });
 const bands=[];
 function emit(strip,parent,level,name){
  const upper=strip.slice(1,-1).reverse().map(k=>point(k.t,k.hi));
  const outer=strip.map(k=>point(k.t,k.lo)).concat(upper);
  const index=bands.length;
  bands.push({parent,level,name,deltaMm:p.rise*1000,outer});
  return index;
 }
 // Retain every parent knot within a child interval. Linear interpolation
 // then preserves strict separation along entire edges, even on tight bends.
 function inset(strip,left,right,ratio){
  for(const k of strip){
   if(Math.abs(k.t-left)<.01)left=k.t;
   if(Math.abs(k.t-right)<.01)right=k.t;
  }
  const knots=[left,...strip.map(k=>k.t).filter(t=>t>left&&t<right),right];
  for(let i=1;i<5;i++){
   const t=left+(right-left)*i/5;
   if(knots.every(k=>Math.abs(k-t)>.12))knots.push(t);
  }
  return knots.sort((a,b)=>a-b).map((t,i)=>{
   const j=strip.findIndex(k=>k.t>=t),a=strip[j-1],b=strip[j],f=(t-a.t)/(b.t-a.t);
   const lo=a.lo+(b.lo-a.lo)*f,hi=a.hi+(b.hi-a.hi)*f;
   const center=(hi+lo)/2+(hi-lo)*.035*noise();
   const edge=Math.min(t-left,right-t)/(right-left);
   const width=(hi-lo)/2*ratio*Math.min(1,Math.sqrt(edge*9));
   return {t,lo:center-width*(1+.07*rough*noise()),hi:center+width*(1+.07*rough*noise())};
  });
 }
 const root=emit(spine,null,1,'Foothills');
 function climb(strip,parent,level,peak){
  const start=strip[0].t,end=strip.at(-1).t,span=end-start;
  const split=range&&level===3,count=split?p.peaks:1;
  const cuts=[start];
  for(let k=1;k<count;k++)cuts.push(start+span*(k+.18*noise())/count);
  cuts.push(end);
  for(let k=0;k<count;k++){
   const id=split?k+1:peak,portion=cuts[k+1]-cuts[k];
   const margin=portion*(split?.065:plateau?.042:.09);
   const land=inset(strip,cuts[k]+margin*(1+.2*noise()),cuts[k+1]-margin*(1+.2*noise()),plateau?.84:range&&level>2?.68:.71);
   const name=level===p.levels?(plateau?'High plateau':range?'Summit':'Crest'):level===2?'Lower shelf':'Terrace '+level;
   const index=emit(land,parent,level,name+(id?' · '+id:''));
   if(level<p.levels)climb(land,index,level+1,id);
  }
 }
 climb(spine,root,2,0);
 return bands;
}

export function nwMountainWorld(recipe){
 const p=nwMountainRecipe(recipe),bands=nwMountainBands(p);
 const ns=nwSecureNamespace(),project=nwEmptyProject(nwSecureNamespace(),ns,p.name);
 const id=i=>'e:'+ns+':'+(i+1);
 project.world.entities=bands.map(({name,outer,parent,deltaMm},i)=>({
  id:id(i),kind:'terrainBand',origin:'generated',geometry:{kind:'area',z:0,polygons:[{outer,holes:[]}]},
  payload:{name,deltaMm,parentId:parent===null?null:id(parent)}
 }));
 project.world.allocation.namespaces[0].highWater=bands.length;
 const time=new Date().toISOString();
 const doc=nwAppearanceDocumentCapabilities({format:'mappo-project',formatVersion:1,appVersion:NW_APP_VERSION,
  createdAt:time,savedAt:time,documentId:'d:'+nwSecureNamespace(),project},nwCreateStructureMeter());
 const bytes=nwEncodeNativeDocument(doc),host=nwCreateEditorHost();
 host.open(bytes);
 const {plan,document}=host.view(),b=plan.bounds;
 const size=Math.ceil(Math.max(b.maxX-b.minX,b.maxY-b.minY)/20);
 const survey=nwSurveyTerrain(document.project,{x:Math.floor((b.maxX+b.minX)/2)-10*size,
  y:Math.floor((b.maxY+b.minY)/2)-10*size,size,cols:20,rows:20});
 return {bytes,plan,survey,bands,recipe:p};
}

export function nwMountMountainMakers({root,make,button,select,row,enter,leave,accept,close}){
 const frame=row(root,'frame'),top=row(frame,'top'),title=row(top,'title');
 frame.hidden=true;
 make(title,'small',null,'ROYAL TOPOGRAPHY   /   RT–02');
 make(title,'h2',null,'The Mountain Makers');
 const actions=row(top);
 button(actions,'mountain-back','Town generator',()=>{stop();leave();});
 button(actions,'mountain-close','Close',close);
 const body=row(frame,'main'),side=row(body,'side'),view=row(body,'view');
 const tools=row(view,'tools'),stage=row(view,'stage'),canvas=make(stage,'canvas','mountain-map');
 canvas.style.cursor='default';canvas.setAttribute('aria-label','Preview of the new mountain landscape');
 const stats=make(stage,'div','mountain-stats','','stats');
 const legend=make(view,'div','mountain-survey','','legend');
 const bottom=row(frame,'bottom'),message=make(bottom,'div','mountain-message','','summary');
 message.setAttribute('role','status');
 button(bottom,'mountain-cancel','Cancel',close);
 const use=button(bottom,'mountain-use','Use this terrain',()=>{
  if(candidate&&!accept(candidate.bytes))report('The open map changed. Reopen Generation Studio.',true);
 },'primary');
 make(side,'p',null,'Start a new map with editable elevation bands. This creates terrain only. Your town draft stays available.','hint');
 const fields={};
 function input(parent,k,label,min,max){
  const item=make(make(parent,'label',null,label),'input','mountain-'+k);
  if(k==='name'){item.type='text';item.maxLength=80;}
  else{item.type='number';item.min=min;item.max=max;item.step=1;}
  fields[k]=item;
 }
 input(side,'name','Map name');
 const seedRow=row(side);
 input(seedRow,'seed','Seed',0,4294967295);
 button(seedRow,'mountain-roll','Reroll seed',()=>{
  fields.seed.value=globalThis.crypto.getRandomValues(new Uint32Array(1))[0];schedule(0);
 });
 fields.form=select(side,'mountain-form','Formation',[['range','Mountain range'],['ridge','Continuous ridge'],['plateau','Broad plateau']]);
 const dimensions=row(side,'grid');
 input(dimensions,'span','Length · 240–2400 m',240,2400);
 input(dimensions,'bearing','Angle · 0–359°',0,359);
 input(dimensions,'levels','Levels · 3–6',3,6);
 input(dimensions,'rise','Rise · 1–100 m',1,100);
 input(dimensions,'roughness','Roughness · 0–100',0,100);
 input(dimensions,'peaks','Summits · 2–4',2,4);
 make(side,'p',null,'Each level adds the selected rise. Angle runs counterclockwise from east.','hint');
 const recipes=row(side),picker=make(side,'input','mountain-file');
 picker.type='file';picker.hidden=true;picker.accept='.json,application/json';
 const save=button(recipes,'mountain-save','Save terrain preset',()=>{
  if(!candidate)return;
  const a=make(root,'a'),url=URL.createObjectURL(new Blob([JSON.stringify(candidate.recipe)],{type:'application/json'}));
  a.download=candidate.recipe.name.replace(/[^a-z0-9_-]+/gi,'-')+'.mountain.json';
  a.href=url;a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 });
 button(recipes,'mountain-load','Load terrain preset',()=>picker.click());
 const mode=select(tools,'mountain-view','Preview',[['relief','Relief'],['elevation','Elevation'],['cartographic','Cartographic']]);
 mode.onchange=paint;
 button(tools,'mountain-reset','Restore defaults',()=>load(NW_MOUNTAIN_DEFAULTS));
 let timer,candidate=null,epoch=0;
 function report(text,error=false){message.textContent=text;message.classList.toggle('error',error);}
 function paint(){
  if(!candidate||frame.hidden||!canvas.clientWidth||!canvas.clientHeight)return;
  const w=canvas.width=canvas.clientWidth*2,h=canvas.height=canvas.clientHeight*2;
  const {plan}=candidate;
  nwDrawNative(canvas.getContext('2d'),plan,nwFitCamera(plan.bounds,w,h),w,h,null,null,null,null,null,[],null,null,null,null,null,false,mode.value);
 }
 function invalidate(){
  clearTimeout(timer);epoch++;candidate=null;use.disabled=save.disabled=true;
  stats.textContent=legend.textContent='';canvas.width=1;
 }
 function schedule(delay=160){
  invalidate();fields.peaks.parentNode.hidden=fields.form.value!=='range';
  report('Surveying terrain…');
  timer=setTimeout(()=>{
   try{
    const p={...NW_MOUNTAIN_DEFAULTS};
    for(const [key,f] of Object.entries(fields))p[key]=f.type==='number'?f.valueAsNumber:f.value;
    if(p.form!=='range')p.peaks=NW_MOUNTAIN_DEFAULTS.peaks;
    const next=nwMountainWorld(p),{survey,bands}=next;
    candidate=next;paint();
    stats.textContent=bands.length+' bands · '+p.levels+' levels · '+p.rise*p.levels+' m high';
    const above=survey.cells.filter(c=>c.kind==='clear'&&c.heightMm>0).length;
    legend.textContent='Survey · '+above+' whole '+survey.size+' m squares above ground on a 20 × 20 grid. Use Terrain after opening for a finer survey.';
    report('Using this terrain replaces the open map. No roads or buildings are added.');
    use.disabled=save.disabled=false;
   }catch(error){invalidate();report(error.message,true);}
  },delay);
 }
 function load(p){
  for(const [key,f] of Object.entries(fields))f.value=p[key];
  schedule(0);
 }
 for(const f of Object.values(fields))f.oninput=()=>schedule();
 picker.onchange=async()=>{
  const file=picker.files[0];picker.value='';if(!file)return;
  invalidate();const ticket=epoch;
  try{
   if(file.size>4096)throw Error('Terrain preset exceeds 4 KiB.');
   const text=await file.text();
   if(ticket===epoch)load(nwMountainRecipe(JSON.parse(text)));
  }catch(error){if(ticket===epoch)report('Cannot load preset. '+error.message,true);}
 };
 const observer=new ResizeObserver(paint);
 function stop(){observer.disconnect();invalidate();frame.hidden=true;}
 for(const [key,f] of Object.entries(fields))f.value=NW_MOUNTAIN_DEFAULTS[key];
 return {stop,open(){
  enter();frame.hidden=false;observer.observe(canvas);schedule(0);fields.form.focus();side.scrollTop=0;
 }};
}
