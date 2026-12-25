// placement · streets
import {
  lineDistance, lineLerp,
} from "../../decorations/geometry/lines.js";
import {
  nwDiversityWord, nwEstateBounds, nwEstateNear,
} from "mappo:native";
import {
  placementTags,
} from "../../decorations/catalog/tags.js";

export function placeStreetFurniture({clear, limit, m, plan, publicRadius, put, rate, rows, safe, stableRoads}){
   // Measure along the whole street so extra vertices never add more lamps.
   const towns=plan.areas.filter(a=>a.kind==='settlement').flatMap(a=>a.polygons.map(poly=>({id:a.id,poly,box:nwEstateBounds(poly.outer,m)})));
   if(!towns.length)return;
   for(const road of stableRoads){
    const pts=road.points;
    if(!pts||pts.length<2)continue;
    const bounds=nwEstateBounds(pts,m);
    const local=towns.filter(t=>nwEstateNear(bounds,t.box,8));
    if(!local.length)continue;
    const length=pts.slice(1).reduce((s,p,i)=>s+lineDistance(p,pts[i]),0);
    const seed=Number(road.id.split(':').at(-1))>>>0;
    const roll=k=>nwDiversityWord(seed,'parcels','street',String(k))/4294967296;
    const gap=15+roll('spacing')*4;
    let offset=0,next=5+roll('start')*4,index=0;
    for(let j=1;j<pts.length;j++){
     const p=pts[j-1],q=pts[j],len=lineDistance(p,q);
     if(!len)continue;
     for(;next<=offset+len&&next<=length-5;next+=gap,index++){
      if(roll('density'+index)>rate)continue;
      const center=lineLerp(p,q,(next-offset)/len);
      const town=local.find(t=>clear(center,t.poly.outer,0,true,true)&&!t.poly.holes.some(h=>!clear(center,h,0,true)));
      if(!town)continue;
      const junction=Math.min(next,length-next)<10;
      const pick=roll('type'+index);
      const kind=junction&&pick<.48?'signpost':pick<.55?'lantern':pick<.67?'grate':pick<.78?'bench':pick<.88?'notice':pick<.95?'trough':'hitch';
      const rule=placementTags[kind];
      if(rule.mode==='manual'||!rule.tags.some(t=>['public','commercial'].includes(t)))continue;
      const style=kind==='lantern'?(Number(town.id.split(':').at(-1))>>>0)%4:kind==='grate'?seed%3:kind==='bench'?seed%2:0;
      const scale=kind==='lantern'?.86:1,radius=publicRadius(kind,scale);
      const side=seed%2?1:-1;
      for(const sign of [side,-side]){
       const u=sign*(q.x-p.x)/len,v=sign*(q.y-p.y)/len;
       const d=(road.width??1)/2+radius+.68;
       const at={x:center.x-v*d,y:center.y+u*d};
       if(!clear(at,town.poly.outer,radius,true,true)||town.poly.holes.some(h=>!clear(at,h,radius,true)))continue;
       const a=Math.atan2(v,u)+(kind==='lantern'?Math.PI/2:0);
       const turn=Math.atan2(Math.sin(a),Math.cos(a));
       if(kind==='hitch'||kind==='trough'){
        // Reserve both footprints before committing a roadside watering stop.
        const other=kind==='hitch'?'trough':'hitch';
        const r=publicRadius(other,1);
        if(placementTags[other].mode!=='street'||!safe(at,radius))continue;
        let paired=false;
        for(const step of [3.65,-3.65]){
         const mate={x:at.x+u*step,y:at.y+v*step};
         if(!clear(mate,town.poly.outer,r,true,true)||town.poly.holes.some(h=>!clear(mate,h,r,true)))continue;
         if(!safe(mate,r)||rows.length+2>limit)continue;
         put(kind,at,turn,0,1,'street',road.id,index);
         put(other,mate,turn,0,1,'street',road.id,index);
         paired=true;
         break;
        }
        if(paired)break;
       }else if(put(kind,at,turn,style,scale,'street',road.id,index))break;
      }
     }
     offset+=len;
    }
   }
}
