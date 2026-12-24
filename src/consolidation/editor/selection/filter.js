// selection · filter · nwMountPreview
import {
  camera, dimensions, handlePlan, host, inspectorRoots, lookupForView, selectedIds,
} from "mappo:context";
import {
  nwBridgeDecks, nwWorldToScreen,
} from "mappo:native";

export function selectionMask(mask){
  const view=host.view(),ids=new Set(selectedIds),{width,height}=dimensions();
  if(!view||!ids.size)return;
  const plan=ids.size===1?handlePlan(view.plan,selectedIds[0]):view.plan,xy=p=>nwWorldToScreen(p,camera,width,height);
  function trace(points,closed){
   for(const [i,p] of points.entries()){
    const q=xy(p);
    if(i===0)mask.moveTo(q.x,q.y);else mask.lineTo(q.x,q.y);
   }
   if(closed)mask.closePath();
  }
  // When the entire viewport is inside an area, keep its editable outline accessible.
  mask.lineJoin=mask.lineCap='round';mask.lineWidth=88; // Include the offset rotation and scale grips.
  mask.fillStyle='rgba(0,0,0,.18)';
  for(const a of plan.areas)if(ids.has(a.id))for(const polygon of a.polygons){
   mask.beginPath();trace(polygon.outer,true);
   for(const hole of polygon.holes??[])trace(hole,true);
   mask.fill('evenodd');mask.stroke();
  }
  function corridor(row){
   mask.beginPath();trace(row.points,false);
   mask.lineWidth=44+(row.width??0)*camera.zoom;mask.stroke();
  }
  for(const rows of [plan.paths,plan.roads])for(const row of rows)if(ids.has(row.id))corridor(row);
  mask.fillStyle='black';
  for(const j of plan.junctions)if(ids.has(j.id)){
   const q=xy(j.position);mask.beginPath();mask.arc(q.x,q.y,28,0,2*Math.PI);mask.fill();
  }
  const entities=inspectorRoots;
  let lookup;
  for(const e of entities)if(ids.has(e.id)&&e.kind==='bridgeSpan'){
   lookup??=lookupForView(view).byId;
   for(const deck of nwBridgeDecks(e,lookup)??[])corridor(deck);
  }
 }
