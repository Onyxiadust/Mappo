import {countryCoverage} from "../ground/coverage.js";
import {vergeDensity} from "../ground/settings.js";
import {nwRenderPresentation} from "./presentation.js";
// Fit and export use the same accepted positions as the artwork pass.
import {nwCreateStructureMeter,nwDiagnosticRecordBounds,nwComposePresentation,nwPngFrame,nwPngScene} from "mappo:native";
import {nwScatterDisplay,nwScatterPresentation} from "../forest/picking.js";
import {yardModel} from "../placement/survey-cache.js";
import {lifeSizes} from "../../decorations/catalog/sizes.js";

export function nwPngBounds(scene,{filtered=false,detail=true}={}){
 const {plan,project,appearance,scatter,palette}=scene;
 const b=filtered?{minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity}:{...plan.bounds};
 function include(x,y,r=0){
  b.minX=Math.min(b.minX,x-r);b.maxX=Math.max(b.maxX,x+r);
  b.minY=Math.min(b.minY,y-r);b.maxY=Math.max(b.maxY,y+r);
 }
 // A layer-filtered plan retains the unfiltered bounds for world-space
 // textures. Measure the remaining records without changing that plan.
 if(filtered){
  for(const [kind,rows] of [['area',plan.areas],['line',plan.roads],['line',plan.paths],['point',plan.junctions]]){
   for(const row of rows){
    const box=nwDiagnosticRecordBounds({kind,row});
    include(box.minX,box.minY);include(box.maxX,box.maxY);
   }
  }
 }
 if(detail&&project){
  const {instances}=nwScatterPresentation(scatter,project,palette,appearance?.decorations);
  if(!plan.decorOnly&&instances.length){
   const display=nwScatterDisplay(project,nwCreateStructureMeter(),0);
   for(const i of instances)include(i.x,i.y,display(i).radius);
  }
  if(!plan.hideDecor){
   // Resolve parcel anchors, independent items and edits to generated
   // decorations before measuring them. Use transformed line vertices.
   for(const item of yardModel(plan,project,scatter,instances,appearance).items){
    const {r,x,y,points,plant}=item;
    const size=lifeSizes[r.kind];
    const radius=plant?.radius??(size?Math.hypot(...size)/2:r.size)*r.scale;
    if(!points.length)include(x,y,radius);
    for(const p of points)include(p.x,p.y,r.scale);
   }
  }
 }
 return Number.isFinite(b.minX)&&Number.isFinite(b.minY)&&Number.isFinite(b.maxX)&&Number.isFinite(b.maxY)?b:{...plan.bounds};
}

export function nwMountPngExport(doc,win,getView,viewport,allowPaint){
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
 #nw-png-status[data-error=true]{color:#8d351b;font-weight:600}
 #nw-png-progress{accent-color:#116957;width:100%;height:8px}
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
 const progress=make('progress','progress');
 progress.hidden=true;progress.setAttribute('aria-labelledby',status.id);
 status.setAttribute('role','status');preview.setAttribute('aria-label','Clean PNG preview');
 dialog.append(make('h2','title','Export map'),note,fields,make('p',null,'64–4,096 px per side · 8,388,608 pixels total. Current view keeps the map center and expands the shorter axis to fit.'),status,progress,preview,actions);
 let accepted=null,frame=null,scene=null,bounds=null,encoded=null,ready=null,ticket=0,busy=false;
 function working(label){
  busy=render.disabled=launch.disabled=!!label;
  progress.hidden=!busy;
  preview.setAttribute('aria-busy',String(busy));
  if(label)status.textContent=label;
 }
 function problem(message){
  status.dataset.error='true';status.textContent=message;
 }
 function invalidate(){
  working('');status.dataset.error='false';
  ticket++;encoded=ready=null;save.disabled=true;preview.hidden=true;
  preview.width=preview.height=1;
  status.textContent='Preview the new dimensions before downloading.';
 }
 function current(){
  if(getView()===accepted)return true;
  invalidate();problem('The map changed. Close and reopen Export PNG.');return false;
 }
 function matches(request){
  return request.area===extent.value&&request.coverage===countryCoverage&&request.density===vergeDensity&&
   request.width===width.valueAsNumber&&request.height===height.valueAsNumber&&
   preview.width===request.width&&preview.height===request.height;
 }
 async function draw(){
  if(busy||!dialog.open||!current())return;
  // This modal owns a single accepted scene and a fixed viewport snapshot.
  // All layers, lighting and maximum quality are fixed for that scene.
  // Reuse only its already visible, successfully encoded canvas. Never
  // consult the editor canvas, a motion bitmap or an earlier dialog.
  if(encoded&&!preview.hidden&&matches(ready)){
   const ctx=preview.getContext('2d');
   if(ctx&&!ctx.isContextLost?.())return;
  }
  invalidate();
  const serial=ticket;
  try{
   working('Drawing the map for your PNG…');
   await allowPaint();
   if(serial!==ticket||!dialog.open||!current())return;
   if(!scene){
    const next=nwPngScene(accepted);
    bounds=nwPngBounds(next);scene=next;
   }
   const view=nwPngFrame(extent.value,width.valueAsNumber,height.valueAsNumber,bounds,frame);
   preview.width=view.width;preview.height=view.height;
   const ctx=preview.getContext('2d');
   if(!ctx||ctx.isContextLost?.())throw Error('Canvas unavailable. Try a smaller size.');
   nwRenderPresentation(ctx,nwComposePresentation(scene,{...view,quality:'maximum'}),{contours:true});
   if(ctx.isContextLost?.())throw Error('Canvas interrupted. Try a smaller size.');
   const request={area:extent.value,width:view.width,height:view.height,coverage:countryCoverage,density:vergeDensity};
   working('Creating the PNG file…');
   await allowPaint();
   if(serial!==ticket||!dialog.open||!current())return;
   preview.toBlob(blob=>{
    if(serial!==ticket||!dialog.open||!current())return;
    working('');
    if(!matches(request)){invalidate();return;}
    if(!blob||blob.type!=='image/png'||!blob.size){invalidate();problem('Could not create the PNG. Try smaller dimensions and choose Preview.');return;}
    ready=request;encoded=blob;preview.hidden=false;save.disabled=false;
    status.textContent='PNG ready · '+view.width+' × '+view.height+' px · '+(blob.size/1048576).toFixed(2)+' MiB · '+view.camera.zoom.toPrecision(4)+' px/m';
   },'image/png');
  }catch(e){
   if(serial!==ticket||!dialog.open)return;
   invalidate();
   problem(/^(Choose whole pixel|Over 8,388,608|Set a map view)/.test(e.message)?e.message:
    'Could not draw the map. Try smaller dimensions and choose Preview.');
  }
 }
 preview.addEventListener('contextlost',()=>{
  invalidate();problem('Preview interrupted. Reduce the image size and choose Preview again.');
 });
 for(const node of [extent,width,height])node.addEventListener('input',invalidate);
 render.addEventListener('click',draw);
 launch.addEventListener('click',()=>{
  if(dialog.open)return;
  accepted=getView();if(!accepted)return;
  invalidate();
  note.textContent='Includes all layers at full detail. Unapplied edits, editing guides and temporary display settings are left out.';
  render.disabled=false;dialog.showModal();
  try{
   frame=viewport();scene=bounds=null;draw();
  }catch{scene=null;render.disabled=true;problem('Map view unavailable. Close the window, use Fit world and reopen Export PNG.');}
 });
 const desktop=win.location.protocol==='mappo:';
 if(desktop)save.textContent='Save PNG…';
 save.addEventListener('click',async()=>{
  if(!encoded||!current())return;
  if(!matches(ready)){invalidate();return;}
  try{
   if(desktop){
    const source=encoded;
    save.disabled=true;
    try{
     const bytes=new Uint8Array(await source.arrayBuffer());
     if(source!==encoded||!current())return;
     const result=await win.mappoFiles.exportAsset('png','MappoStudio-'+extent.value+'.png',bytes);
     if(source!==encoded||!dialog.open)return;
     if(!result?.ok&&!result?.cancelled)throw Error();
     status.dataset.error='false';status.textContent=result.ok?'Saved '+result.name:'Save cancelled';
    }finally{if(source===encoded)save.disabled=false}
    return;
   }
   const url=win.URL.createObjectURL(encoded),link=make('a');
   link.href=url;link.download='MappoStudio-'+extent.value+'.png';
   try{link.click();}finally{win.setTimeout(()=>win.URL.revokeObjectURL(url),1000);}
   status.dataset.error='false';status.textContent='PNG download requested. Check your browser downloads.';
  }catch{problem(desktop?'Could not save this PNG. Try a new file name.':'Could not start the download. Check browser permissions and try again.');}
 });
 close.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{if(dialog.open)return;invalidate();accepted=frame=scene=bounds=null;});
 return dialog;
}
