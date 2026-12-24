// labels · collect · nwMountPreview
import {
  buildingLabels, camera, el, labelBounds, labelPlan, labelSource, movingSignMetrics, noSigns,
  review, selectedId, signBounds, stillSigns, visibleSigns,
} from "mappo:context";
import {
  nwDrawTradeSigns,
} from "./trade.js";

export function collectBuildingLabels(ctx,view,plan,live,width,height,moving,prepare){
  if(labelSource!==view.document.project.world.entities){
   movingSignMetrics.clear();movingSignMetrics.tiles?.clear();
  }
  if(!prepare)visibleSigns=[];
  if(!el('nw-building-labels').checked||width<64||height<50)return noSigns;
  const entities=view.document.project.world.entities;
  if(labelSource!==entities){
   labelSource=entities;
   buildingLabels=new Map();
   for(const e of entities)if(e.kind==='building'&&e.payload.label)buildingLabels.set(e.id,e.payload.label);
  }
  const change=review?.intent.operation==='building-label'?review.intent:null;
  if(!buildingLabels.size&&!change)return noSigns;
  // Prepare the visible set while settled, including its first font
  // lookup. Keep selection reviews, tool drafts and exports separate.
  const warm=!moving&&!live&&!review&&!!ctx.canvas?.ownerDocument&&
   el('nw-adaptive-navigation').checked&&el('nw-display-mode').value==='artistic';
  // Labels move only when their view or selected priority changes.
  // Keep at most the ordinary layout and the latest priority layout.
  let memo=null;
  if(warm&&ctx.canvas.ownerDocument.fonts?.status!=='loading'){
   const key=[plan,entities,width,height,ctx.canvas.width,ctx.canvas.height,camera.x,camera.y,camera.zoom];
   if(!stillSigns||!key.every((v,i)=>v===stillSigns.key[i]))stillSigns={key,normal:{}};
   if(buildingLabels.has(selectedId)){
    if(stillSigns.active?.id!==selectedId)stillSigns.active={id:selectedId};
    memo=stillSigns.active;
   }else memo=stillSigns.normal;
   if(memo.placed){
    if(prepare)return memo;
    visibleSigns=nwDrawTradeSigns(ctx,[],width,height,[],movingSignMetrics,true,memo);
    return;
   }
  }else stillSigns=null;
  if(prepare&&!memo)return null;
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
  if(prepare)return nwDrawTradeSigns(ctx,rows,width,height,roofs,movingSignMetrics,true,memo,true);
  visibleSigns=nwDrawTradeSigns(ctx,rows,width,height,roofs,moving||warm?movingSignMetrics:null,warm,memo);
 }
