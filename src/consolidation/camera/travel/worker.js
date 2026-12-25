// The offline editor and its workers share the same statically linked renderer.
// A worker owns a single immutable scene. Only one tile can be in flight.
import {nwMountPreview} from '../../elevation/editor/mount.js';
import {rel10dContours} from '../../elevation/terrain/contours.js';
import {countryCoverage} from '../../landscape/ground/coverage.js';
import {vergeDensity} from '../../landscape/ground/settings.js';
import {nwTravelRaster} from './raster.js';

nwMountPreview.mapWorker=function(){
 let job;
 const target=new OffscreenCanvas(1,1);
 self.onmessage=({data})=>{
  if(data.stop){self.close();return}
  try{
   if(data.job){
    job=data.job;
    countryCoverage=job.coverage;
    vergeDensity=job.verge;
    rel10dContours=job.contours;
   }
   nwTravelRaster(target,job,data.part);
   const bitmap=target.transferToImageBitmap();
   self.postMessage({bitmap},[bitmap]);
  }catch(error){self.postMessage({error:String(error)})}
 };
};
