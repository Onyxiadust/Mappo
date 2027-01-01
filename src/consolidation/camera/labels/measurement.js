// labels · measurement · nwMountPreview
import {
  buildingLabels, camera, el, labelSource, review, selectedId, visibleSigns,
} from "mappo:context";
import {
  nwDrawTradeSigns,
} from "./trade.js";

export let labelPlan=null,labelBounds=[],panBorders=null;

export function signBounds(areas){
  const bounds=[];
  for(const a of areas){
   if(a.kind!=='building')continue;
   let left=Infinity,right=-Infinity,top=-Infinity,bottom=Infinity;
   for(const p of a.polygons)for(const v of p.outer){
    left=Math.min(left,v.x);right=Math.max(right,v.x);
    bottom=Math.min(bottom,v.y);top=Math.max(top,v.y);
   }
   bounds.push({id:a.id,left,right,top,bottom});
  }
  return bounds;
 }

export const movingSignMetrics=new Map();

export function drawBuildingLabels(ctx,view,plan,live,width,height,moving=false){
  if(labelSource!==view.document.project.world.entities){
   movingSignMetrics.clear();movingSignMetrics.tiles?.clear();
  }
  visibleSigns=[];
  if(!el('nw-building-labels').checked||width<64||height<50)return;
  const entities=view.document.project.world.entities;
  if(labelSource!==entities){
   labelSource=entities;
   buildingLabels=new Map();
   for(const e of entities)if(e.kind==='building'&&e.payload.label)buildingLabels.set(e.id,e.payload.label);
  }
  const change=review?.intent.operation==='building-label'?review.intent:null;
  if(!buildingLabels.size&&!change)return;
  const rows=[],roofs=[];
  function collect(bounds){
   for(const a of bounds){
    const {left,right,top,bottom}=a;
    const text=a.id===change?.targetId?change.label:buildingLabels.get(a.id);
    const x=width/2+((left+right)/2-camera.x)*camera.zoom;
    const y=height/2-((top+bottom)/2-camera.y)*camera.zoom;
    if(x<0||x>width||y<0||y>height)continue;
    const point={x,y};
    roofs.push({x,y,dx:(right-left)*camera.zoom/2,dy:(top-bottom)*camera.zoom/2});
    if(!text)continue;
    const row={id:a.id,point,text,selected:a.id===selectedId,rise:Math.min(90,(top-bottom)*camera.zoom/2+22)};
    if(row.selected)rows.unshift(row);else rows.push(row);
   }
  }
  if(!live&&!review){
   if(labelPlan!==plan){labelBounds=signBounds(plan.areas);labelPlan=plan;}
   collect(labelBounds);
  }else collect(signBounds(plan.areas));
  if(live)collect(signBounds(live.areas));
  // Prepare the visible set while settled, including its first font
  // lookup. Keep selection reviews, tool drafts and exports separate.
  const warm=!moving&&!live&&!review&&!!ctx.canvas?.ownerDocument&&
   el('nw-adaptive-navigation').checked&&el('nw-display-mode').value==='artistic';
  visibleSigns=nwDrawTradeSigns(ctx,rows,width,height,roofs,moving||warm?movingSignMetrics:null,warm);
 }
