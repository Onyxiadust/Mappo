// roads · dust
import {
  countryCoverage,
} from "../ground/coverage.js";
import {
  freeYard,
} from "../../decorations/persistence/ownership.js";
import {
  nwGroundHash, xy,
} from "mappo:native";
import {
  roadsideStops,
} from "./stops.js";

export const r17StopCache=new WeakMap();

export function r17Dust(ctx,data,items,view){
 const z=view.camera.zoom;if(z<1.25)return;
 let stops=r17StopCache.get(items);
 if(!stops){
  const rows=items===data.items?data.lots.get(freeYard).rows:
   items.filter(o=>o.parcelId===freeYard).sort((a,b)=>a.index-b.index).map(o=>o.r);
  stops=roadsideStops(rows);r17StopCache.set(items,stops);
 }
 for(const p of stops){
  const {x,y}=xy(p,view);
  if(x< -7*z||x>view.width+7*z||y< -7*z||y>view.height+7*z)continue;
  ctx.save();
  ctx.translate(x,y);ctx.rotate(-p.turn*Math.PI/180);ctx.scale(z,z);
  ctx.globalAlpha*=countryCoverage/100;
  for(let layer=0;layer<14;layer++){
   const scale=1-layer*.023;
   ctx.beginPath();
   ctx.moveTo(-6.4*scale,3.55);
   ctx.bezierCurveTo(-4.64*scale,1.5,-6.88*scale,-1.52*scale,-4.58*scale,-2.54*scale);
   ctx.bezierCurveTo(-2.67*scale,-3.52*scale,2.39*scale,-3.23*scale,4.12*scale,-2.28*scale);
   ctx.bezierCurveTo(6.47*scale,-.86,4.69*scale,.83,6.16*scale,3.53);
   ctx.closePath();ctx.fillStyle='rgba(233,202,149,.125)';ctx.fill();
  }
  if(z>5){
   for(let i=0;i<115;i++){
    const u=nwGroundHash(109,i,1)*10-5,v=nwGroundHash(109,i,2)*5.65-2.42;
    if((u/5.48)**2+(v/4.7)**2>1)continue;
    ctx.fillStyle=i%2?'#81674355':'#fff1be80';
    ctx.beginPath();ctx.arc(u,v,.014+.042*nwGroundHash(109,i,3),0,Math.PI*2);ctx.fill();
   }
  }
  ctx.restore();
 }
}
