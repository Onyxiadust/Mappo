import {html as previous} from '../rda12b/elevation.mjs';
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
let html=previous;
function patch(a,b){
 assert.equal(html.split(a).length,2,a);
 html=html.replace(a,()=>b);
}
import {readFileSync} from 'node:fs';
patch('function nwDrawScatterInstances(ctx,instances,project,view){',readFileSync(new URL('./yards.js',import.meta.url),'utf8')+'\nfunction nwDrawScatterInstances(ctx,instances,project,view){');
patch('!physical&&view.scatterDetail&&scene.scatter&&scene.project?((target)=>nwDrawScatter(target,scene.scatter,scene.project,scene.palette,view)):null',`!physical&&view.scatterDetail&&scene.project?(target=>{
  const data=nwScatterPresentation(scene.scatter,scene.project,scene.palette);
  if(data.instances.length)nwDrawScatterInstances(target,data.instances,scene.project,view);
  drawParcelYards(target,scene.plan,scene.project,scene.scatter,data.instances,view);
 }):null`);
patch('const scenery=wild?target=>nwDrawScatterInstances(target,wild.instances,wild.project,{camera,width:w,height:h}):null;',`const scenery=target=>{
  const view={camera,width:w,height:h};
  if(wild)nwDrawScatterInstances(target,wild.instances,wild.project,view);
  drawParcelYards(target,scene.plan,wild?.project,scene.forestDrafts??wild,wild?.instances??[],view);
 };`);
export {html};
if(import.meta.url===pathToFileURL(process.argv[1]).href)writeFileSync(process.argv[2],html);
