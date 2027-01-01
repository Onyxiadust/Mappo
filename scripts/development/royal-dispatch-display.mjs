// RD-03A. Build a detached read-only experiment on top of the frozen RD-03 pilot.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {rdBuild} from './royal-dispatch.mjs';

// Only engine-produced, acyclic plan data enters the comparator. Neither
// effect IDs nor a hash establish equality. Keep real row order and signed zero.
export function rdEqual(a,b){
 if(Object.is(a,b))return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 const keys=Object.keys(a),other=Object.keys(b);
 if(keys.length!==other.length)return false;
 for(let i=0;i<keys.length;i++){
  const key=keys[i];
  if(key!==other[i]||!rdEqual(a[key],b[key]))return false;
 }
 return true;
}
export function rdDiff(before,after){
 if(!rdEqual(Object.keys(before),['areas','roads','paths','junctions','bounds','images'])||
    !rdEqual(Object.keys(before),Object.keys(after))||before.images.length||after.images.length)return null;
 const changes=[];
 for(const group of ['areas','roads','paths','junctions']){
  const a=before[group],b=after[group];
  if(a.length!==b.length)return null;
  for(let i=0;i<a.length;i++){
   if(a[i].id!==b[i].id)return null;
   if(!rdEqual(a[i],b[i])){
    if(changes.length>=32)return null;
    changes.push({group,index:i,row:b[i]});
   }
  }
 }
 return {bounds:after.bounds,changes};
}
export function rdExpand(base,delta){
 if(!delta?.bounds||!Array.isArray(delta.changes)||delta.changes.length>32||
   !['minX','minY','maxX','maxY'].every(k=>Number.isFinite(delta.bounds[k])))throw Error('Bad display delta');
 const next={...base,bounds:delta.bounds};
 for(const {group,index,row} of delta.changes){
  if(!['areas','roads','paths','junctions'].includes(group)||!Number.isSafeInteger(index)||
    !base[group][index]||row?.id!==base[group][index].id||next[group][index]!==base[group][index])throw Error('Stale display row');
  if(next[group]===base[group])next[group]=base[group].slice();
  next[group][index]=row;
 }
 return next;
}
function rdPacket(base,review){
 // Domain-bearing documents and larger changes retain the full transport.
 const d=base.document;
 if(d.requiredDomains?.length||d.palette||d.canvas||d.matching||d.artwork||d.scatter||
    review.artworkProject||review.scatterProject||review.matchingState)return {result:review};
 const delta=rdDiff(base.plan,review.plan);
 return delta?{result:{...review,plan:delta},compact:true}:{result:review};
}

// Cache at most two exact, opaque presentation rasters (8 MiB in total).
// All editor overlays and consent UI still run. No host results are cached.
const displayHooks=`
 let rdDelta=null,rdRecent=[],rdFrames=[],rdBytes=0;
 const rdStats={hits:0,misses:0,compact:0,full:0};
 function rdForget(){rdRecent=[];rdFrames=[];rdBytes=0;rdDelta=null;}
 function rdDraw(ctx,packet,options){
  const {scene,view}=packet,base=host.view(),w=canvas.width,h=canvas.height,size=w*h*4;
  const draw=()=>nwRenderPresentation(ctx,packet,options);
  if(!rdResult||!rdDelta||scene.plan!==rdResult.plan||hiddenLayers.size||gesture||options.hover||
     options.overview||options.live||options.marquee||scene.project!==base.document.project||
     scene.appearance||scene.artwork||scene.palette||scene.scatter||scene.matching||
     el('nw-render-diagnostics').checked||!size||size>8388608)return draw();
  const t=ctx.getTransform();
  const key={delta:rdDelta,view,options:{...options,selected:[...(options.selected??[])]},
   w,h,transform:[t.a,t.b,t.c,t.d,t.e,t.f]};
  const hit=rdFrames.find(x=>x.base===base&&rdEqual(x.key,key));
  if(hit){
   try{ctx.putImageData(hit.pixels,0,0);
    // Handles inherit the renderer's stroke geometry even on a cache hit.
    ctx.lineCap=hit.lineCap;ctx.lineJoin=hit.lineJoin;
    rdStats.hits++;return hit.stats;}
   catch{rdFrames=[];rdBytes=0;}
  }
  rdStats.misses++;
  const stats=draw();
  // A first visit needs no readback. Admit only repeated views.
  if(!rdRecent.some(x=>x.base===base&&rdEqual(x.key,key))){
   rdRecent.push({base,key});if(rdRecent.length>2)rdRecent.shift();
   return stats;
  }
  try{
   while(rdFrames.length>=2||rdBytes+size>8388608)rdBytes-=rdFrames.shift().pixels.data.byteLength;
   const pixels=ctx.getImageData(0,0,w,h);
   if(pixels.data.byteLength===size){rdFrames.push({base,key,pixels,stats,lineCap:ctx.lineCap,lineJoin:ctx.lineJoin});rdBytes+=size;}
  }catch{/* Unreadable surfaces still display the original full drawing. */}
  return stats;
 }
`;
export function rdDisplayBuild(original){
 let html=rdBuild(original);
 function patch(from,to){
  assert.equal(html.split(from).length,2,from);
  html=html.replace(from,()=>to);
 }
 patch('function rdWorker(){',[rdEqual,rdDiff,rdExpand,rdPacket].map(f=>f.toString()).join('\n')+'\nfunction rdWorker(){');
 patch("send('review',{result:held,spent:", "send('review',{...rdPacket(host.view(),held),spent:");
 patch(' const rdEnabled=',displayHooks+'\n const rdEnabled=');
 patch('   rdResult=data.result;',`   rdDelta=data.compact?data.result.plan:null;
   if(rdDelta){
    rdResult={...data.result,plan:rdExpand(base.plan,rdDelta)};
    rdStats.compact++;rdStats.rows=rdDelta.changes.length;
   }else{rdResult=data.result;rdStats.full++;}
 `);
 patch(' function rdClear(){rdResult=null;', ' function rdClear(){rdDelta=null;rdResult=null;');
 patch('nextSelection=null){rdClear();','nextSelection=null){rdForget();rdClear();');
 patch("read:()=>rd?.read()??{state:'disabled'}","read:()=>rd?{...rd.read(),display:{...rdStats,bytes:rdBytes}}:{state:'disabled'}");
 patch('const roofStats=nwRenderPresentation(ctx,nwComposePresentation(scene,','const roofStats=rdDraw(ctx,nwComposePresentation(scene,');
 return html;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)
 writeFileSync(process.argv[3],rdDisplayBuild(readFileSync(process.argv[2],'utf8')));
