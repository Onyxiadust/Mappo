import {html as previous} from '../rel16f1/build.mjs';
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
let html=previous;
function patch(a,b){
 assert.equal(html.split(a).length,2,a);
 html=html.replace(a,()=>b);
}
import {readFileSync} from 'node:fs';
patch('function nwDrawScatterInstances(ctx,instances,project,view){',readFileSync(new URL('./trees.js',import.meta.url),'utf8')+'\nfunction nwDrawScatterInstances(ctx,instances,project,view){');
const start=html.indexOf('  ctx.save();ctx.translate(x,y);ctx.rotate(nwScatterDrawRotation(i));'),end=html.indexOf('  else{ctx.beginPath();for(let n=0;n<6;n++)',start);
assert(start>0&&end>start);
patch(html.slice(start,end+6),`  const key=i.appearance.key;
  if(key==='oak'||key==='pine'||key==='shrub'){
   const sprite=leafSprite(i,key);
   ctx.save();ctx.translate(x,y);ctx.rotate(nwScatterDrawRotation(i));
   ctx.drawImage(sprite,-r,-r,2*r,2*r);ctx.restore();
   continue;
  }
  ctx.save();ctx.translate(x,y);ctx.rotate(nwScatterDrawRotation(i));ctx.scale(r,r);
  ctx.fillStyle='rgba(43,51,35,.14)';ctx.beginPath();ctx.arc(.1,.1,.8,0,2*Math.PI);ctx.fill();
  `);
export {html};
if(import.meta.url===pathToFileURL(process.argv[1]).href)writeFileSync(process.argv[2],html);
