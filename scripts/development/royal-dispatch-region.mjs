// RD-03B. Detached experiment; no changes to the standard renderer.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {rdDisplayBuild} from './royal-dispatch-display.mjs';

// Conservative screen bounds for ordinary buildings, shadows, selection,
// warning glyphs and access paths. Only used at low zoom and unit DPR.
export function rdBox(row,view){
 const {camera,width,height}=view,z=camera.zoom;
 let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
 function add(p){
  const x=width/2+(p.x-camera.x)*z,y=height/2-(p.y-camera.y)*z;
  l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
 }
 if(row.kind==='building'&&!row.imagery){
  for(const p of row.polygons)for(const v of p.outer)add(v);
 }else if(!row.kind&&row.points&&Number.isFinite(row.width)){
  for(const p of row.points)add(p);
 }else return null;
 const pad=24+Math.ceil(z*(row.width??30));
 if(![l,r,t,b,pad].every(Number.isFinite))return null;
 return [Math.floor(l)-pad,Math.floor(t)-pad,Math.ceil(r)+pad,Math.ceil(b)+pad];
}
export function rdRegion(base,plan,delta,view,w,h){
 if(view.camera.zoom>.5||view.dpr!==1||view.mode!=='artistic'||!delta.changes.length)return null;
 let l=w,t=h,r=0,b=0;
 for(const {group,index,row,id} of delta.changes){
  if(group!=='areas'&&group!=='paths')return null;
  const touched=delta.structural?[id===null?null:base[group][index],row].filter(Boolean):[base[group][index],row];
  for(const item of touched){
   const box=rdBox(item,view);
   if(!box)return null;
   l=Math.min(l,box[0]);t=Math.min(t,box[1]);r=Math.max(r,box[2]);b=Math.max(b,box[3]);
  }
 }
 l=Math.max(0,l);t=Math.max(0,t);r=Math.min(w,r);b=Math.min(h,b);
 if(l>=r||t>=b||(r-l)*(b-t)>w*h/4)return null;
 function touches(row){
  const box=rdBox(row,view);
  return !box||box[0]<=r&&box[1]<=b&&box[2]>=l&&box[3]>=t;
 }
 // Preserve road incidence, paint order and all non-building layers.
 const areas=plan.areas.filter(a=>a.kind!=='building'||touches(a));
 const paths=plan.paths.filter(touches);
 return {l,t,width:r-l,height:b-t,plan:{...plan,areas,paths}};
}
const hooks=`
 let rdDelta=null,rdBacking=null,rdBytes=0;
 const rdStats={partial:0,fullDraw:0,captures:0,compact:0,full:0};
 function rdForget(){rdBacking=null;rdBytes=0;rdDelta=null;}
 function rdDraw(ctx,packet,options){
  const {scene,view}=packet,base=host.view(),w=canvas.width,h=canvas.height;
  const draw=()=>nwRenderPresentation(ctx,packet,options);
  const matrix=ctx.getTransform();
  if(hiddenLayers.size||gesture||options.hover||options.overview||options.live||options.marquee||
     scene.project!==base.document.project||scene.appearance||scene.artwork||scene.palette||
     scene.scatter||scene.matching||scene.plan.images.length||el('nw-render-diagnostics').checked||
     !matrix.isIdentity||!w||!h||w*h*4>8388608||view.camera.zoom>.5||view.dpr!==1||
     view.mode!=='artistic'||options.selected?.length!==1)return draw();
  const key={view,w,h,options:{...options,selected:[...options.selected]}};
  const match=rdBacking?.base===base&&rdEqual(rdBacking.key,key);
  if(!rdResult){
   if(scene.plan!==base.plan||scene.draft)return draw();
   if(!match){
    const stats=draw();
    try{
     const pixels=ctx.getImageData(0,0,w,h);
     rdBacking={base,key,pixels,stats,lineJoin:ctx.lineJoin,lineCap:ctx.lineCap};
     rdBytes=pixels.data.byteLength;rdStats.captures++;
    }catch{rdBacking=null;rdBytes=0;}
    return stats;
   }
  }else if(!match||!rdDelta||scene.plan!==rdResult.plan){rdStats.fullDraw++;return draw();}
  const region=rdResult?rdRegion(base.plan,scene.plan,rdDelta,view,w,h):null;
  if(rdResult&&!region){rdStats.fullDraw++;return draw();}
  if(!region)try{ctx.putImageData(rdBacking.pixels,0,0);}catch{rdBacking=null;rdBytes=0;return draw();}
  if(region){
   ctx.save();
   try{
    // A tight canvas clip changes antialiasing at the edge in Chromium.
    // Draw the culled scene in the original coordinate system, then restore
    // the unchanged strips from the pre-overlay backing without blending.
    nwRenderPresentation(ctx,{scene:{...scene,plan:region.plan},view},options);
    const {l,t,width,height}=region;
    const restore=(x,y,dx,dy)=>{if(dx&&dy)ctx.putImageData(rdBacking.pixels,0,0,x,y,dx,dy);};
    restore(0,0,w,t);restore(0,t+height,w,h-t-height);
    restore(0,t,l,height);restore(l+width,t,w-l-width,height);
    rdStats.partial++;rdStats.pixels=region.width*region.height;rdStats.canvas=w*h;
   }finally{ctx.restore();}
  }
  ctx.lineCap=rdBacking.lineCap;ctx.lineJoin=rdBacking.lineJoin;
  return rdBacking.stats;
 }
`;
export function rdRegionBuild(source){
 const html=rdDisplayBuild(source);
 const start=html.indexOf(' let rdDelta=null,rdRecent='),end=html.indexOf(' const rdEnabled=',start);
 assert(start>0&&end>start&&html.slice(start,end).includes('function rdDraw('));
 return html.slice(0,start)+rdBox.toString()+'\n'+rdRegion.toString()+'\n'+hooks+html.slice(end);
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)
 writeFileSync(process.argv[3],rdRegionBuild(readFileSync(process.argv[2],'utf8')));
