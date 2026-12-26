// readouts · preview-terrain.js
import {
  nwCreateStructureMeter, nwGeometryPointLocation,
} from "mappo:native";
import {
  rel10dPrefix, rel10dState,
} from "../terrain/contours.js";

export function nwTerrainReadouts({doc,view,selection}){
 const el=id=>doc.getElementById(id);
 function make(tag,parent,text){
  const node=doc.createElement(tag);if(text)node.textContent=text;parent.append(node);return node;
 }

 let base=null,lastKey=null,byId=new Map();
 const selectedBase=make('div',el('nw-selected-kind').parentElement);
 selectedBase.id='nw-terrain-base';
 const pendingBase=make('div',el('nw-review-strip'));
 pendingBase.id='nw-terrain-review';el('nw-preview-label').after(pendingBase);
 let lastReview=null;
 const supported=['building','parcel','road','junction','accessPath','waterBody','bridgeSpan'];
 function describeBase(plan,id,m){
  if(!id||!plan||!byId.size)return '';
  const match=row=>{m.spend();return row.id===id;};
  const area=plan.areas.find(match);
  if(area&&!supported.includes(area.kind))return '';
  if(area?.falls?.length){
   const drops=area.falls.map(f=>Math.abs(f.riseMm)/1000);
   return drops.length+(drops.length===1?' waterfall':' waterfalls')+' · '+drops.join(' + ')+' m downhill';
  }
  const nativeRamp=plan.roads.find(match);
  const current=nativeRamp?.incline&&id.startsWith(rel10dPrefix)&&(rel10dState?.drape?.records.get(id)?.profile?.stats??rel10dState?.model.ramp(nativeRamp));
  if(current&&!rel10dState.drape?.records.get(id)?.ramp)return 'Road follows the ground';
  const ramp=current?{...nativeRamp,...current}:nativeRamp;
  if(ramp?.incline)return (ramp.incline==='footRamp'?'Foot ramp':'Road ramp')+' · '+(ramp.riseMm>0?'+':'')+ramp.riseMm/1000+' m · '+ramp.grade.toFixed(1)+(ramp.peak!=null?'% average grade':'% grade');
  const point=area?.polygons[0].outer[0]??ramp?.points[0]??plan.junctions.find(match)?.position??plan.paths.find(match)?.points[0];
  if(!point)return '';
  let support=null;
  for(const row of plan.areas){
   m.spend();
   if(row.kind==='terrainBand'&&row.depth>(support?.depth??0)&&nwGeometryPointLocation(point,row.polygons,m)==='inside')support=row;
  }
  return (support?byId.get(support.id).payload.name:'Ground')+' · '+(support?.heightMm??0)/1000+' m';
 }
 function show(node,title,text){
  node.hidden=!text;node.textContent=text?title+' · '+text:'';
  node.style.fontSize='12px';node.style.overflowWrap='anywhere';
 }
 function sync(review){
  const next=view(),key=selection();if(next===base&&key===lastKey&&lastReview===review)return;

  const changed=next!==base||key!==lastKey;lastKey=key;lastReview=review;
  const m=nwCreateStructureMeter();
  if(next!==base){
   base=next;byId=new Map();
   for(const e of base?.document.project.world.entities??[]){m.spend();if(e.kind==='terrainBand')byId.set(e.id,e);}
  }
  const effect=review?.effects?.find(e=>e.action!=='retire'&&e.kind==='waterBody')??review?.effects?.find(e=>e.action!=='retire'&&supported.includes(e.kind));
  show(pendingBase,'Proposed '+effect?.kind+' base',describeBase(review?.plan,effect?.id,m));
  if(effect&&['terrain-height','terrain-transform'].includes(review?.intent.operation))
   show(pendingBase,'Moving with terrain',review.effects.filter(e=>supported.includes(e.kind)).length+' affected records');
  if(!changed)return;
  show(selectedBase,'Base',describeBase(next?.plan,key,m));

 }
 return {sync};
}
