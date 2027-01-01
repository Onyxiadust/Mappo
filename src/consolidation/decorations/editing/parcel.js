// editing · parcel
import {
  nwCreateStructureMeter, nwGeometryPointLocation,
} from "mappo:native";

export const decorPlots=new WeakMap();

export function decorParcel(plan,p){
 let entries=decorPlots.get(plan);
 if(!entries){
  entries=[];
  for(const a of plan.areas)if(a.kind==='parcel'&&a.polygons.length){
   let l=Infinity,b=Infinity,r=-Infinity,t=-Infinity;
   for(const poly of a.polygons)for(const q of poly.outer){
    l=Math.min(l,q.x);b=Math.min(b,q.y);r=Math.max(r,q.x);t=Math.max(t,q.y);
   }
   entries.push({a,l,r,b,t});
  }
  entries.sort((a,b)=>b.a.id.localeCompare(a.a.id));decorPlots.set(plan,entries);
 }
 for(const {a,l,r,b,t} of entries){
  if(p.x>=l&&p.x<=r&&p.y>=b&&p.y<=t&&nwGeometryPointLocation(p,a.polygons,nwCreateStructureMeter())!=='outside')return a;
 }
 return null;
}
