import {nwCreatePresentation,nwComposePresentation,nwRenderPresentation} from './preview-scene.js';
import {nwScatterPresentation,nwScatterDisplay} from './preview-scatter.js';
import {nwCreateStructureMeter} from './engine/world-structure.js';

export const NW_PNG_LIMITS=Object.freeze({edge:4096,pixels:8388608,min:64});

export function nwPngFrame(extent,width,height,bounds,viewport){
 const {min,edge,pixels}=NW_PNG_LIMITS;
 if(![width,height].every(n=>Number.isSafeInteger(n)&&n>=min&&n<=edge))
  throw Error('Choose whole pixel dimensions from 64 to 4,096.');
 if(width*height>pixels)throw Error('Over 8,388,608 pixels. Try 3,840 × 2,160 or smaller.');
 if(extent==='view'){
  const {camera,width:w,height:h}=viewport;
  if(!camera||![w,h,camera.zoom].every(v=>Number.isFinite(v)&&v>0)||![camera.x,camera.y].every(Number.isFinite))
   throw Error('Set a map view before exporting.');
  return {width,height,camera:{x:camera.x,y:camera.y,zoom:camera.zoom*Math.min(width/w,height/h)}};
 }
 if(extent!=='city')throw Error('Choose City or Current view.');
 const {minX,maxX,minY,maxY}=bounds;
 if(![minX,maxX,minY,maxY].every(Number.isFinite)||maxX<minX||maxY<minY)throw Error('City bounds unavailable.');
 const zoom=.92*Math.min(width/Math.max(1,maxX-minX),height/Math.max(1,maxY-minY));
 return {width,height,camera:{x:(minX+maxX)/2,y:(minY+maxY)/2,zoom}};
}

export function nwPngScene(view){
 const d=view.document,project=d.project;
 // Remove access warning glyphs and warning tints only on the detached plan.
 const areas=view.plan.areas.map(a=>a.disconnected?{...a,disconnected:false}:a);
 return nwCreatePresentation().scene({plan:{...view.plan,areas},entities:project.world.entities,
  project,worldId:project.world.id,revision:view.revision,appearance:d.canvas??null,
  palette:d.palette??null,scatter:d.scatter??null,matching:d.matching??null,artwork:d.artwork??null});
}
function nwPngBounds(scene){
 const b={...scene.plan.bounds};
 if(scene.scatter){
  const display=nwScatterDisplay(scene.project,nwCreateStructureMeter());
  for(const i of nwScatterPresentation(scene.scatter,scene.project,scene.palette).instances){
   const r=display(i).radius;
   b.minX=Math.min(b.minX,i.x-r);b.maxX=Math.max(b.maxX,i.x+r);
   b.minY=Math.min(b.minY,i.y-r);b.maxY=Math.max(b.maxY,i.y+r);
  }
 }
 return b;
}
export function nwMountPngExport(doc,win,getView,viewport){
 const make=(tag,id,text)=>{
  const node=doc.createElement(tag);
  if(id)node.id='nw-png-'+id;
  if(text)node.textContent=text;
  if(tag==='button')node.type='button';
  return node;
 };
 const launch=make('button','open','Export PNG'),dialog=make('dialog','dialog');
 doc.getElementById('nw-save').after(launch);
 doc.body.append(dialog);
 dialog.setAttribute('aria-labelledby','nw-png-title');
 const style=make('style');
 style.textContent=`
 #nw-png-dialog{width:min(790px,90vw);max-height:90vh;box-sizing:border-box;border:1px solid #a9b5a3;border-radius:12px;padding:20px;background:#fbfaf4;color:#243d37;overflow:auto}
 #nw-png-dialog::backdrop{background:#172f2b80}
 #nw-png-dialog h2{margin:0 0 8px;font-size:21px}
 #nw-png-dialog p{margin:7px 0 12px;line-height:1.4;font-size:13px}
 #nw-png-dialog .png-row{display:flex;align-items:end;gap:10px;flex-wrap:wrap}
 #nw-png-dialog label{display:grid;gap:4px;font-size:13px}
 #nw-png-dialog input{width:90px}
 #nw-png-preview{margin:14px auto 0;max-height:42vh;max-width:100%;box-shadow:0 1px 6px #102b2233}
 #nw-png-preview:not([hidden]){display:block}
 #nw-png-save{background:#176456;color:white;border-color:#176456}
 #nw-png-save:disabled{opacity:.5}
 #nw-png-close{margin-left:auto}`;
 doc.head.append(style);
 const row=()=>{const r=make('div');r.className='png-row';return r;};
 const fields=row(),actions=row(),extent=make('select','extent');
 const field=(name,node)=>{const label=make('label',null,name);label.append(node);fields.append(label);};
 for(const [key,title] of [['city','City and vegetation'],['view','Current view']]){
  const option=make('option',null,title);option.value=key;extent.append(option);
 }
 field('Area',extent);
 function size(key,title,value){
  const node=make('input',key);node.type='number';node.min='64';node.max='4096';node.step='1';node.value=value;
  field(title,node);return node;
 }
 const width=size('width','Width (px)',1920),height=size('height','Height (px)',1080);
 const render=make('button','render','Preview'),save=make('button','save','Download PNG'),close=make('button','close','Close');
 fields.append(render);actions.append(save,close);
 const note=make('p','note'),status=make('p','status'),preview=make('canvas','preview');
 status.setAttribute('role','status');preview.setAttribute('aria-label','Clean PNG preview');
 dialog.append(make('h2','title','Export map'),note,fields,make('p',null,'64–4,096 px per side · 8,388,608 pixels total. Current view keeps the map center and expands the shorter axis to fit.'),preview,status,actions);
 let accepted=null,frame=null,scene=null,bounds=null,encoded=null,ticket=0,busy=false;
 function invalidate(){
  ticket++;encoded=null;save.disabled=true;preview.hidden=true;
  preview.width=preview.height=1;
  status.textContent='Preview the new dimensions before downloading.';
 }
 function current(){
  if(getView()===accepted)return true;
  invalidate();status.textContent='The accepted city changed. Close and reopen Export PNG.';return false;
 }
 function draw(){
  if(busy||!scene||!current())return;
  invalidate();
  try{
   const view=nwPngFrame(extent.value,width.valueAsNumber,height.valueAsNumber,bounds,frame);
   preview.width=view.width;preview.height=view.height;
   const ctx=preview.getContext('2d');
   if(!ctx||ctx.isContextLost?.())throw Error('Canvas unavailable. Try a smaller size.');
   nwRenderPresentation(ctx,nwComposePresentation(scene,{...view,quality:'maximum'}),{contours:true});
   if(ctx.isContextLost?.())throw Error('Canvas interrupted. Try a smaller size.');
   const serial=ticket;
   busy=render.disabled=launch.disabled=true;status.textContent='Encoding PNG…';
   preview.toBlob(blob=>{
    busy=render.disabled=launch.disabled=false;
    if(serial!==ticket||!dialog.open||!current())return;
    if(!blob||blob.type!=='image/png'||!blob.size){status.textContent='Could not encode PNG. Try a smaller size.';return;}
    encoded=blob;preview.hidden=false;save.disabled=false;
    status.textContent=view.width+' × '+view.height+' px · '+(blob.size/1048576).toFixed(2)+' MiB · '+view.camera.zoom.toPrecision(4)+' px/m';
   },'image/png');
  }catch(e){busy=render.disabled=launch.disabled=false;invalidate();status.textContent=e.message;}
 }
 for(const node of [extent,width,height])node.addEventListener('input',invalidate);
 render.addEventListener('click',draw);
 launch.addEventListener('click',()=>{
  if(dialog.open)return;
  accepted=getView();if(!accepted)return;
  invalidate();
  note.textContent='Accepted revision '+accepted.revision+' · All layers, full artistic detail. Pending edits, editor marks and session overrides are excluded.';
  render.disabled=false;dialog.showModal();
  try{
   frame=viewport();scene=nwPngScene(accepted);bounds=nwPngBounds(scene);draw();
  }catch(e){scene=null;render.disabled=true;status.textContent=e.message;}
 });
 save.addEventListener('click',()=>{
  if(!encoded||!current())return;
  const url=win.URL.createObjectURL(encoded),link=make('a');
  link.href=url;link.download='MappoStudio-'+extent.value+'.png';
  try{link.click();}finally{win.setTimeout(()=>win.URL.revokeObjectURL(url),1000);}
 });
 close.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{if(dialog.open)return;invalidate();accepted=frame=scene=bounds=null;});
 return dialog;
}
