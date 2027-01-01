// RD-03C. Keep the accepted backing and at most two small proposal patches.
// No proposal handles, drawing plans or editor operations are reused.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {rdRegionBuild} from './royal-dispatch-region.mjs';

export function rdPatchCache(equal,limit=8388608){
 let entries=[],used=0,backing=0;
 function reserve(bytes){
  while(entries.length&&(entries.length>2||backing+used+bytes>limit))
   used-=entries.pop().pixels.data.byteLength;
 }
 return {
  reset(){entries=[];backing=used=0;},
  resize(bytes){backing=bytes;reserve(0);},
  bytes(){return backing+used;},
  find(base,key,delta){
   const i=entries.findIndex(x=>x.base===base&&equal(x.key,key)&&equal(x.delta,delta));
   if(i<0)return null;
   const [hit]=entries.splice(i,1);entries.unshift(hit);return hit;
  },
  store(base,key,delta,region,ctx){
   const {l,t,width,height}=region,size=width*height*4;
   if(!size||size+backing>limit)return;
   reserve(size);
   const pixels=ctx.getImageData(l,t,width,height);
   if(pixels.data.byteLength!==size)return;
   entries.unshift({base,key,delta,l,t,pixels});used+=size;reserve(0);
  }
 };
}
export function rdCombinedBuild(source){
 let html=rdRegionBuild(source);
 function patch(from,to,count=1){
  assert.equal(html.split(from).length,count+1,from);
  html=html.replaceAll(from,()=>to);
 }
 patch(' let rdDelta=null,rdBacking=',rdPatchCache.toString()+'\n const rdCache=rdPatchCache(rdEqual);\n let rdDelta=null,rdBacking=');
 patch('const rdStats={partial:0','const rdStats={hits:0,partial:0');
 patch('rdBytes=pixels.data.byteLength;rdStats.captures++;','rdBytes=pixels.data.byteLength;rdCache.resize(rdBytes);rdStats.captures++;');
 patch('display:{...rdStats,bytes:rdBytes}', 'display:{...rdStats,bytes:rdCache.bytes()}');
 patch('const draw=()=>nwRenderPresentation(ctx,packet,options);',
  'const draw=()=>{if(rdResult)rdStats.fullDraw++;return nwRenderPresentation(ctx,packet,options);};');
 patch('{rdStats.fullDraw++;return draw();}','{return draw();}',2);
 patch('rdBacking=null;rdBytes=0;', 'rdCache.reset();rdBacking=null;rdBytes=0;',3);
 patch('const region=rdResult?rdRegion(',`// A hit also requires the current accepted backing and all eligibility
  // checks above. Restore both layers before drawing live editor overlays.
  const hit=rdResult&&rdCache.find(base,key,rdDelta);
  if(hit){
   try{
    ctx.putImageData(rdBacking.pixels,0,0);
    ctx.putImageData(hit.pixels,hit.l,hit.t);
    ctx.lineCap=rdBacking.lineCap;ctx.lineJoin=rdBacking.lineJoin;
    rdStats.hits++;return rdBacking.stats;
   }catch{rdCache.reset();rdBacking=null;rdBytes=0;return draw();}
  }
  const region=rdResult?rdRegion(`);
 patch('rdStats.partial++;',`try{rdCache.store(base,key,rdDelta,region,ctx);}catch{/* Readback is optional. */}
    rdStats.partial++;`);
 return html;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)
 writeFileSync(process.argv[3],rdCombinedBuild(readFileSync(process.argv[2],'utf8')));
