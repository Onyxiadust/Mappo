// placement · wilderness
import {
  makeLine,
} from "../editing/lines.js";
import {nwWoodSets} from "../forest/stands.js";
import {markAutoDecoration} from "./identity.js";
import {
  nwDiversityWord,
} from "mappo:native";
import {
  placementTags,
} from "../../decorations/catalog/tags.js";
import {
  styledDecoration,
} from "../../decorations/model/styles.js";

export function placeWilderness({existing, limit, occupy, openGround, plan, project, put, rate, rows}){
  for(const t of existing){
   if(rows.length>=limit)break;
   if(!['oak','pine'].includes(t.appearance?.key)||!t.radius)continue;
   const seed=(Math.round(t.x*113)^Math.imul(Math.round(t.y*97),7937))>>>0;
   if(nwDiversityWord(seed,'parcels','edge','chance')/4294967296>=rate*.13)continue;
   const a=seed%6283/1000-3.141+2.4,d=t.radius+1.8;
   const p={x:t.x+Math.cos(a)*d,y:t.y+Math.sin(a)*d};
   const k=seed%3?'stump':'denhole';
   if(placementTags[k].site==='shade'&&openGround(p,1.48))put(k,p,a,Math.floor(seed/3)%3,.9,'edge',t.id,'remnant');
  }
  const b=plan.bounds;
  // Keep the survey sparse on very large maps and stable between edits.
  const step=Math.max(80,(b.maxX-b.minX)/80,(b.maxY-b.minY)/80);
  const source=project?.world?.id;
  const world=nwWoodSets.get(existing)?.plantingSeed??(parseInt(source?.split(':').at(-1).slice(0,8),16)>>>0);
  for(let x=Math.floor(b.minX/step);x*step<b.maxX&&rows.length<limit;x++)
   for(let y=Math.floor(b.minY/step);y*step<b.maxY&&rows.length<limit;y++){
    const roll=k=>nwDiversityWord(world,'parcels','remnant:'+x+':'+y,k)/4294967296;
    if(roll('chance')>=rate*.78)continue;
    const pick=roll('site'),a=roll('heading')*Math.PI*2-Math.PI,u=Math.cos(a),v=Math.sin(a);
    const style=Math.floor(roll('finish')*3);
    if((pick<.48||pick>=.76)&&roll('rare')>.51)continue;
    const radius=pick<.23?6.6:pick<.48?4.6:pick<.76?4.8:3.45;
    for(let i=0;i<5;i++){
     const center={x:(x+.18+.64*roll('x'+i))*step,y:(y+.18+.64*roll('y'+i))*step};
     if(!openGround(center,radius))continue;
     const mirror=roll('mirror')<.5?-1:1;
     const at=(l,h)=>({x:center.x+l*u-h*mirror*v,y:center.y+l*v+h*mirror*u});
     const group=[];
     function item(k,l,h,angle=0,variant=style){
      const p=at(l,h),r=styledDecoration(k,p.x,p.y,(a+mirror*(angle+.38*(roll('twist'+k)-.5)))*180/Math.PI,variant);
      // The two rubble piles and the two ferns occupy opposite sides.
      group.push(markAutoDecoration(r,'wild',source??world,x,y,Math.sign(l)));return r;
     }
     if(pick<.23){
      const w=3.68+roll('wings')*.46,h=2.79+roll('depth')*.35;
      const pts=[at(-1.5,-h),at(-w,-h),at(-w,h),at(w,h),at(w,-h),at(1.5,-h)];
      const decay=roll('breaks');
      if(decay<.3)pts.splice(4);else if(decay<.62)pts.splice(0,2);
      const wall=makeLine('ruins',pts,false,{x:0,y:0},{variant:style,deterioration:27+Math.floor(roll('wear')*44)});
      if(!wall)continue;
      group.push(markAutoDecoration(wall,'wild',source??world,x,y,0));
      item('rubble',-1.78,1,.16).density=64;
      if(rate>.5)item('rubble',1.94,-.88,-.28).density=39;
      // Both recesses fit within the surveyed disc, clear of wall and rubble.
      if(rate>.38&&placementTags.fern.mode!=='manual'&&placementTags.fern.site==='shade'&&rows.length+group.length<limit){
       const sign=decay<.3?-1:decay<.62?1:roll('shade')<.5?-1:1;
       item('fern',sign*2.37,sign*1.44,roll('fronds')*2,1).scale=.59;
       if(rate>.62&&decay>=.62&&rows.length+group.length<limit)item('fern',-sign*2.34,-sign*1.44,-.45,0).scale=.5;
      }
     }else if(pick<.48){
      item('firepit',-.36,.15,0,1);
      item('bedbundle',-.48-roll('bed')*.95,2.43,.24);
      item('lostpack',1.98,roll('side')>.5?.82:-.73,-.47);
      if(rate>.52&&roll('seat')<.65)item('logseat',-1.18,-1.99,-.31);
     }else if(pick<.76){
      item('outcrop',-1.86,.37);
      item('grit',2.06,-.38,-.19).density=58;
     }else{
      item('antlers',-1.05-roll('skull')*.33,.53,-.32);
      item('ribs',.94,-.32-roll('spread')*.65,.49,Math.floor(roll('bones')*3));
     }
     if(rows.length+group.length>limit||group.some(({kind})=>{
      const rule=placementTags[kind];
      if(kind==='fern')return rule.mode==='manual'||rule.site!=='shade'||!group.some(o=>o.kind==='ruins');
      return rule.mode==='manual'||!rule.tags.some(t=>t==='wilderness'||t==='camp')||
       rule.near.length&&!group.some(o=>rule.near.includes(o.kind));
     }))break;
     rows.push(...group);occupy({...center,radius});break;
    }
   }
}
