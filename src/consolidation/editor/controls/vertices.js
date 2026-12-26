// controls · vertices · nwMountPreview
import {
  el, gesture, host, review, vertexBase, vertexGuide, vertexKeys, vertexMode,
} from "mappo:context";

export function vertexControls(){
  const mode=vertexMode(),active=!!vertexGuide&&mode!=='off'&&vertexBase===host.view(),ready=active&&!review&&!gesture;
  for(const id of ['nw-entity','nw-kind','nw-clear','nw-select-all','nw-select-invert']){
   const field=el(id);if(field.disabled!==(mode!=='off'))field.disabled=mode!=='off';
  }
  el('nw-vertex-index').disabled=!ready;
  el('nw-vertex-move').disabled=!ready||!vertexKeys.length||mode==='insert'||mode==='edges'&&!vertexGuide.area;
  el('nw-vertex-insert').disabled=!ready||mode!=='insert'||vertexKeys.length!==1;
  el('nw-vertex-delete').disabled=!ready||mode!=='points'||!vertexKeys.length;
  el('nw-vertex-count').textContent=active?(vertexGuide.kind==='settlement'?vertexGuide.points.length+' vertices · ':'')+vertexKeys.length+' control(s) selected'+(review?' · apply or cancel review':''):'Select one parcel, building, region, settlement, road or access path';
 }
