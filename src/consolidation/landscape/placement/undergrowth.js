// placement · undergrowth
import {
  decorRecord, styledDecoration,
} from "../../decorations/model/styles.js";
import {markAutoDecoration} from "./identity.js";
import {
  nwForestRims,
} from "../forest/clearance.js";
import {
  nwGroundHash, nwGroundSeed, nwScatterShapeCircle,
} from "mappo:native";
import {
  nwWoodDistance,
} from "../forest/stands.js";
import {
  placementTags,
} from "../../decorations/catalog/tags.js";

export function placeUndergrowth({limit, m, occupy, openGround, plan, publicRadius, rate, rows, woods}){
  if(woods&&rows.length<limit){
   const stands=[],crownClear=nwForestRims(plan.areas,m);
   for(const plot of woods.plots.values()){
    const {source,trees,gaps,step}=plot;
    if(!trees.length||source.density===0)continue;
    const blocked=(source.operations??[]).filter(o=>o.mode==='erase').map(o=>o.shape).concat(source.exclusions?.custom??[]);
    const suppressed=new Set(source.suppressed);
    // Identical planted crowns may deliberately overlap. Count only
    // indistinguishable parents so unrelated edits never shift a slot.
    const parents=[],copies=new Map();
    for(const t of trees)if(t.appearance.key!=='shrub'){
     const source=t.id+':'+t.radius,copy=copies.get(source)??0;
     copies.set(source,copy+1);
     parents.push({t,parent:source+':'+copy});
    }
    const removals=suppressed.size>0;
    function space(p,r){
     if(removals){
      const cell=source.cellMetres;
      if(suppressed.has(source.key+':'+source.seed+':'+Math.floor(p.x/cell)+':'+Math.floor(p.y/cell)))return false;
     }
     for(const g of gaps){
      const u=(p.x-g.x)/g.r,v=(p.y-g.y)/g.r;
      if(Math.hypot(.73*u,v+.24*u)<.94+r/g.r)return false;
     }
     if(nwWoodDistance(p,plot.shape.polygons)<r+.05)return false;
     if(blocked.length){
      for(const shape of blocked)if(nwScatterShapeCircle(shape,p,r,false,m))return false;
     }
     return openGround(p,r,source.exclusions)&&crownClear(p,r);
    }
    function grow({t,parent},pass){
     // Only the initial forest survey may add woody plants. The live
     // ground detail pass keeps fallen timber, ferns and leaf litter.
     if(!woods.planting&&pass!==1&&pass!==2)return;
     if(pass>=8&&!gaps.length)return;
     const salt=nwGroundSeed(t.id),rnd=k=>nwGroundHash(salt,k,pass);
     const a=rnd(1)*Math.PI*2-Math.PI;
     const u=t.radius,conifer=t.appearance.key==='pine';
     function place(radius,build,tries=5,away=.2){
      for(let i=0;i<tries;i++){
       const angle=a+i*2.4;
       const spread=pass===0?step*.46:pass===2?.58:pass>=5?Math.min(step*.65,6):1;
       const d=u+radius+away+.23+rnd(20+i)*spread;
       const p={x:t.x+Math.cos(angle)*d,y:t.y+Math.sin(angle)*d};
       if(!space(p,radius))continue;
       const row=build(p);
       rows.push(markAutoDecoration(row,'woods',parent,pass,'main'));occupy({...p,radius});
       if(rows.length<limit&&pass>=4&&rnd(50)<rate*(gaps.length?1.2:.73)){
        // A side shoot makes a cluster, rather than another isolated dot.
        const r=Math.min(1.23,radius*(.48+rnd(51)*.36)),az=angle+1.28;
        const q={x:p.x+Math.cos(az)*(r+radius+.26),y:p.y+Math.sin(az)*(r+radius+.26)};
        if(space(q,r)){
         const shoot={...decorRecord('shrub',q.x||0,q.y||0,(az*180/Math.PI)%360||0),size:r,variant:Math.floor(360*rnd(52))};
         rows.push(markAutoDecoration(shoot,'woods',parent,pass,'shoot'));
         occupy({...q,radius:r});
        }
       }
       return true;
      }
      return false;
     }
     // A few larger companions, then clumps of younger growth and
     // sparse detail. Species and scale follow the accepted parent.
     if(pass===0||pass>=3){
      const large=pass===0||pass===3,young=!large&&rnd(6)<.51;
      if(pass===3&&!gaps.length&&rnd(44)>.33)return;
      if(rnd(0)>rate*(large?1.16:pass===4?1.23:.94))return;
      const factor=large?(conifer?.46+rnd(3)*.29:1.27+rnd(3)*.89):young?.48+rnd(3)*.39:.19+rnd(3)*.26;
      const size=Math.min(6.8,Math.max(.42,u*factor))*(pass===3?.75:1);
      const kind=!conifer&&(large||young)?'oak':'shrub';
      if(placementTags[kind].mode==='manual')return;
      const turn=a*180/Math.PI;
      function plant(radius){
       const r=decorRecord(kind,0,0,turn);
       r.size=Math.min(5,radius);r.scale=radius/r.size;r.variant=Math.floor(rnd(7)*360);
       return place(radius,p=>({...r,x:p.x||0,y:p.y||0}),large?10:5,.01);
      }
      if(!plant(size)&&large&&!conifer)plant(size*.72);
      return;
     }
     const timber=pass===1;
     if(rnd(0)>rate*(timber?.125:1.18))return;
     const kind=timber?'windfall':rnd(4)<.45?'fern':rnd(4)<.79?'leaflitter':'mushrooms';
     const rule=placementTags[kind];
     if(rule.mode==='manual'||rule.site!=='shade')return;
     const style=timber?1:kind==='leaflitter'?0:kind==='fern'?0:Math.floor(rnd(5)*3);
     const r=styledDecoration(kind,0,0,a*180/Math.PI,style);
     r.scale*=timber?1.36+rnd(2)*.48:.91+rnd(2)*.41;
     if(kind==='leaflitter')r.density=36+Math.floor(27*rnd(9));
     place(publicRadius(kind,r.scale),p=>({...r,x:p.x||0,y:p.y||0}),timber?7:4,.06);
    }
    stands.push({parents,grow});
   }
   // Interleave stands before the existing decoration limit is reached.
   for(const pass of [1,0,2,3,4,5,6,7,8,9,10,11]){
    if(rows.length>=limit)break;
    for(let i=0,more=true;more&&rows.length<limit;i++){
     more=false;
     for(const s of stands)if(i<s.parents.length&&rows.length<limit){
      more=true;s.grow(s.parents[i],pass);
     }
    }
   }
  }
}
