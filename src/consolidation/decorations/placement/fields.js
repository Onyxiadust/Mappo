// placement · fields
import {
  lineDistance, lineLerp, makeLine,
} from "../geometry/lines.js";
import {
  nwDiversityWord, nwEstateBounds, nwGeometryPointLocation,
} from "mappo:native";
import {
  placementTags,
} from "../catalog/tags.js";
import {
  styledDecoration,
} from "../model/styles.js";

export function placeFarmPlots({bins, context, labels, large, limit, lots, m, markFree=r=>r, occupy, rate, rows, safe, visit}){
  // A farmstead may fill its plot. Try its nearest unoccupied field
  // along a parcel edge, leaving a central aisle facing the farmhouse.
  for(const lot of lots){
   const box=nwEstateBounds(lot.polygons[0].outer,m),near=new Set(large);
   visit(box,key=>{for(const o of bins.get(key)??[])near.add(o)});
   const farms=[...near].filter(o=>o.house&&context.role(o.buildingId)==='farm'&&nwGeometryPointLocation(o.ps[0].outer[0],lot.polygons,m)==='inside');
   if(!farms.length)continue;
   const names=farms.map(o=>labels.get(o.buildingId)).join(' ');
   // Leave former animal enclosures and orchard plots clear.
   if(/shepherd|sheep|dairy|cow|pasture|ranch|stable|paddock|orchard|apiary/i.test(names))continue;
   const seed=Number(lot.id.split(':').at(-1))>>>0;
   if(nwDiversityWord(seed,'parcels','field','eligible')/4294967296>rate*1.6)continue;
   const ring=lot.polygons[0].outer;
   let built=false;
   for(const setback of [7,12,18]){
    if(built)break;
    for(let i=0;i<ring.length;i++){
     const p=ring[i],q=ring[(i+1)%ring.length],len=lineDistance(p,q);
     if(len<4)continue;
     const u=(q.x-p.x)/len,v=(q.y-p.y)/len,a=Math.atan2(v,u);
     const origin=lineLerp(p,q,.5);
     const at=(x,y)=>({x:origin.x+x*u+(setback-y)*v,y:origin.y+x*v-(setback-y)*u});
     if(!safe(at(0,0),6.7))continue;
     // Assemble one complete layout in the cleared disc before reserving it.
     // Every point uses the same edge axes. Only a footbridge spans a channel.
     const roll=key=>nwDiversityWord(seed,'parcels','field',key)/4294967296;
     // Keep the original draw slots for surviving layouts. Retired
     // plots stay empty instead of increasing other decoration rates.
     const type=/vineyard/i.test(names)?'vineyard':/greenhouse/i.test(names)?'glass':
      /granary/i.test(names)?'grain':['garden','grain','glass',null,'vineyard',null][Math.floor(roll('layout')*6)];
     if(!type)break;
     const style=Math.floor(roll('style')*3),rich=rate>.55,full=rate>.34;
     const group=[],used=new Set();
     // Template coordinates identify a member even when lower density
     // removes one of its neighbours or the field fits on another edge.
     function stage(r,x,y){
      const rule=placementTags[r.kind];
      if(rule.mode==='manual'||!rule.tags.some(t=>['rural','agricultural','livestock'].includes(t)))throw Error('Invalid farm detail '+r.kind);
      group.push(markFree(r,'farm',lot.id,type,x,y));used.add(r.kind);
     }
     function item(k,x,y,variant=style,angle=0,scale=1){
      const p=at(x,y),turn=Math.atan2(Math.sin(a+angle),Math.cos(a+angle))*180/Math.PI;
      const r=styledDecoration(k,p.x||0,p.y||0,turn||0,variant);
      r.scale=scale;stage(r,x,y);return r;
     }
     function line(k,xy,variant=style){
      const r=makeLine(k,xy.map(pair=>at(...pair)),false,{x:0,y:0},{variant});
      if(!r)throw Error('Invalid farm row '+k);
      stage(r,...xy[0]);
     }
     function bed(x,y,w,h,crop){
      const r=item('cropbed',x,y,crop);
      r.size=w;r.depth=h;
     }
     const crop=Math.floor(roll('crop')*4);
     if(type==='vineyard'){
      for(const y of full?[-2.8,-1.05,.7,2.45]:[-1.8,.25])line('vineyard',[[-4.5,y],[2.02,y]]);
      item('plough',3.7,-1.9,style%2,Math.PI/2);
      if(full)item('farmwagon',3.69,1.62,3,Math.PI/2,.78);
     }else if(type==='glass'){
      item('glasshouse',-2.3,1.36);
      bed(2.52,1.36,3.85,2.9,crop);
      item('compost',-3.65,-1.71,2);
      if(full)bed(1.74,-1.83,5.35,2.1,(crop+1)%4);
      if(rich)item('grainbag',-1.98,-1.55,0);
     }else if(type==='grain'){
      line('rail',[[-4.6,2.76],[-4.6,-3.36],[3.65,-3.36]]);
      item('haystack',-2.62,-1.36);
      item('farmwagon',1.72,-1.78,2);
      if(full)item('plough',-2.48,1.53,style%2,-.14);
      if(full)item('bale',.64,1.14);
      if(rich)for(const x of [2.13,3.2])item('grainbag',x,1.14,0);
     }else{
      for(const y of full?[-2.42,0,2.42]:[-1.38,1.38])bed(-2.63,y,3.65,1.76,crop);
      line('ditch',[[.28,-4.28],[.28,4.28]]);
      item('plankwalk',.28,0,style);
      item('scarecrow',2.36,2.41,style);
      if(full)bed(2.97,-1.67,2.82,2.9,(crop+1)%4);
      if(rich)item('compost',3.5,.88,1,0,.83);
     }
     if(group.some(({kind})=>{const rule=placementTags[kind];return rule.mode==='field'&&rule.near.length&&!rule.near.some(k=>used.has(k))}))continue;
     if(rows.length+group.length>limit)continue;
     rows.push(...group);
     occupy({...at(0,0),radius:6.46});
     built=true;break;
    }
   }
  }
}
