// picking · hits · nwMountPreview
import {
  adminAllowed, camera, dimensions, el, host, layerPlan, lookupForView, moveKey, pickIds, pickView,
  review, settlementPicking, visibleSigns, workbench,
} from "mappo:context";
import {
  nwPickNativeCandidates, nwScreenToWorld, nwSettlementEdgeHits,
} from "mappo:native";
import {
  nwPickWindow,
} from "./window.js";

export function selectionHits(point){
  const view=host.view();if(!view||!camera||!point)return [];
  if(pickView!==view){pickView=view;pickIds=lookupForView(view).byId;}
  const {width,height}=dimensions(),p=nwScreenToWorld(point,camera,width,height);
  // Match visible review geometry, but never select preview-only creations.
  const allowed=adminAllowed(view);
  const shown=layerPlan(review?.plan||view.plan);
  const plan=review?shown:nwPickWindow(shown,p,camera.zoom);
  const hits=nwPickNativeCandidates(plan,p,camera,el('nw-kind').value).filter(h=>pickIds.has(h.id)&&allowed.has(h.id));
  const ordered=(settlementPicking()||workbench.active()==='select'&&el('nw-kind').value==='building'&&!moveKey)?nwSettlementEdgeHits(plan,p,camera,allowed,hits):hits;
  if(workbench.active()==='select'&&!moveKey&&['auto','building'].includes(el('nw-kind').value)){
   const sign=visibleSigns.find(s=>Math.abs(point.x-s.x)<=s.w/2&&Math.abs(point.y-s.y)<=13);
   if(sign&&allowed.has(sign.id)&&pickIds.has(sign.id))return [{id:sign.id,kind:'building'},...ordered.filter(h=>h.id!==sign.id)];
  }
  return ordered;
 }
