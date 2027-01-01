import {nwCliffStores,nwCliffStamp} from '../terrain/cliff-stamps.js';
// The offline editor and its workers share the same statically linked renderer.
// A worker owns a single immutable scene. Only one tile can be in flight.
import {nwMountPreview} from '../../elevation/editor/mount.js';
import {rel10dContours} from '../../elevation/terrain/contours.js';
import {countryCoverage} from '../../landscape/ground/coverage.js';
import {vergeDensity} from '../../landscape/ground/settings.js';
import {nwRenderPresentation} from '../render/presentation.js';
import {nwTravelRaster} from './raster.js';

nwMountPreview.mapWorker=function(){
 let job,previousShadows;
 // Ground and carrier patterns allocate child canvases through the
 // drawing surface. Give them the same factory contract in the worker.
 const buffers={createElement(kind){
  if(kind!=='canvas')throw Error('Unsupported map buffer');
  const surface=new OffscreenCanvas(1,1);
  surface.ownerDocument=buffers;
  return surface;
 }};
 let target=buffers.createElement('canvas');
 self.onmessage=({data})=>{
  if(data.stop){self.close();return}
  if(data.release){
   job=previousShadows=null;
   target.width=target.height=1;
   target=buffers.createElement('canvas');
   self.postMessage({released:true});
   return;
  }
  try{
   if(data.job){
    job=data.job;
    previousShadows=null;
    // Structured cloning drops the frozen markers used by the scatter cache.
    // Only this worker owns these snapshots. Edits replace the whole job.
    const {scatter,project}=job.scene;
    if(scatter)Object.freeze(scatter);
    if(project)Object.freeze(project);
    countryCoverage=job.coverage;
    vergeDensity=job.verge;
    rel10dContours=job.contours;
    // Installing a scene can overlap a document replacement on the page.
    // Yield before the first expensive overview. The owner can release
    // this scene without ever starting its paint. Finish an authorized
    // tile in one task so translucent surfaces keep their exact pixels.
    if(data.part){self.postMessage({prepared:true});return}
   }
   if(data.restore){
    const {id,view,w,h,a,d,detailSpan,insetX,insetY,separate}=data.restore;
    // Match the settled backing exactly, including a padded camera or a
    // clipped atlas strip. Resizing also resets the previous tile's state.
    if(target.height>h)target.height=h;
    target.width=w;target.height=h;
    const ctx=target.getContext('2d');
    ctx.setTransform(a,0,0,d,0,0);
    const shadows=data.restore.shadows;
    if(shadows){
     // Rebuild the same eligibility list as a fresh restore. A prior bitmap
     // can save a blur, but never make an extra cliff eligible for stamping.
     const store={items:new Map(),pixels:0,active:true,frame:1,refill:Infinity,previous:previousShadows};
     nwCliffStores.set(ctx,store);
     for(const {id,path,alpha,cut,drop,left,top} of shadows){
      ctx.globalAlpha=alpha;
      nwCliffStamp(ctx,id,path,cut?[path]:null,.38*drop,drop,view.camera.zoom,left,top);
     }
     ctx.globalAlpha=1;store.refill=1;
    }
    const overlay=separate?{collect:true}:null;
    const stats=nwRenderPresentation(ctx,{scene:job.scene,view},{
     detailSpan,insetX,insetY,contourOverlay:overlay,selected:[],
     contrastOutlines:job.contrastOutlines,lighting:job.lighting
    });
    if(ctx.isContextLost?.())throw Error('Lost full-detail surface');
    const cap=ctx.lineCap,join=ctx.lineJoin;
    const bitmap=target.transferToImageBitmap();
    previousShadows=nwCliffStores.get(ctx)?.items;
    self.postMessage({id,bitmap,stats,cap,join,labels:overlay?.labels},[bitmap]);
    return;
   }
   nwTravelRaster(target,job,data.part);
   const bitmap=target.transferToImageBitmap();
   self.postMessage({bitmap},[bitmap]);
  }catch(error){previousShadows=null;self.postMessage({id:data.restore?.id,error:String(error)})}
  finally{if(data.restore)nwCliffStores.delete(target.getContext('2d'))}
 };
};
