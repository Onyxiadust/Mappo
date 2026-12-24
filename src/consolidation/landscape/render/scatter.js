// render · scatter
import {
  countryCoverage,
} from "../ground/coverage.js";
import {
  drawLitCrown, leafSprite,
} from "../../decorations/art/crowns.js";
import {
  nwCreateStructureMeter, nwDrawImageFacade, nwGeometryWorldPolygons, nwImagePlacement, nwResolveImagery,
  nwScatterDrawRotation,
} from "mappo:native";
import {
  nwScatterDisplay,
} from "../forest/picking.js";

export function nwDrawScatterInstances(ctx,instances,project,view,amount=view.groundDetail===false?0:countryCoverage){
 const {camera,width,height}=view,meter=nwCreateStructureMeter(),zoom=camera.zoom,display=nwScatterDisplay(project,meter,amount);
 for(const i of instances){const {radius,def,entities,mesh}=display(i),x=width/2+(i.x-camera.x)*zoom,y=height/2-(i.y-camera.y)*zoom,r=radius*zoom;if(x+r<0||x-r>width||y+r<0||y-r>height)continue;
  if(i.appearance.kind==='stamp'){
   const local=def.geometry.polygons.map(p=>({outer:p.outer.map(v=>({x:v.x*i.scale,y:v.y*i.scale})),holes:p.holes.map(ring=>ring.map(v=>({x:v.x*i.scale,y:v.y*i.scale})))})),pose={x:i.x,y:i.y,z:0,rotation:i.rotationDegrees*Math.PI/180},visual={geometry:{kind:'localArea',polygons:local,transform:pose}},polygons=nwGeometryWorldPolygons(visual,meter),image=nwResolveImagery(def,entities,meter);
   if(image){const original=nwImagePlacement(def,meter,image),placement={...original,...Object.fromEntries(['x','y','ux','uy','vx','vy'].map(k=>[k,original[k]*i.scale]))};nwDrawImageFacade(ctx,{polygons,imagery:image,imagePlacement:placement,imageWarpMesh:mesh,imageAngle:pose.rotation,imagePose:pose},camera,width,height);}else{ctx.save();ctx.beginPath();for(const p of polygons)for(const ring of [p.outer,...p.holes]){ring.forEach((v,k)=>{const px=width/2+(v.x-camera.x)*zoom,py=height/2-(v.y-camera.y)*zoom;k?ctx.lineTo(px,py):ctx.moveTo(px,py);});ctx.closePath();}ctx.fillStyle='#7f8263';ctx.fill('evenodd');ctx.restore();}continue;
  }
  const key=i.appearance.key;
  if(key==='oak'||key==='pine'||key==='shrub'){
   const sprite=leafSprite(i,key);
   drawLitCrown(ctx,sprite,i,x,y,r);
   continue;
  }
  ctx.save();ctx.translate(x,y);ctx.rotate(nwScatterDrawRotation(i));ctx.scale(r,r);
  ctx.fillStyle='rgba(43,51,35,.14)';ctx.beginPath();ctx.arc(.1,.1,.8,0,2*Math.PI);ctx.fill();
  {ctx.beginPath();for(let n=0;n<6;n++){const a=n*Math.PI/3,rad=n%2?.72:.88;n?ctx.lineTo(Math.cos(a)*rad,Math.sin(a)*rad):ctx.moveTo(Math.cos(a)*rad,Math.sin(a)*rad);}ctx.closePath();ctx.fillStyle='#8a8e88';ctx.fill();ctx.beginPath();ctx.moveTo(-.7,-.25);ctx.lineTo(-.45,-.75);ctx.lineTo(.55,-.3);ctx.lineTo(.1,.1);ctx.closePath();ctx.fillStyle='#afb3a4';ctx.fill();}ctx.restore();
 }

}
