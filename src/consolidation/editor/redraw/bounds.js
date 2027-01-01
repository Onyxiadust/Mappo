// redraw · bounds · nwMountPreview
import {
  NW_TERRAIN_ADMISSION, nwDiagnosticRecordBounds, nwLocalScreenPoint, nwWorldToScreen,
} from "mappo:native";
import {
  adminAllowed, camera, cardDraft, decorations, diagnosticError, disconnectedIds, doc, el, frontageGuide,
  guidesVisible, handlePlan, host, lastSize, layerPlan, layoutFitPending, moveKey, navigatorUI,
  pendingWork, prepareBuildingLabels, roadSizing, scatterEditor, selectedIds, settlementPicking,
  shownStubFollowers, surveyMode, vertexMode, visibleAreaHandles, workbench, yardUI,
} from "mappo:context";
import {
  nwPaletteRenderIndex,
} from "../../landscape/ground/meadow.js";

export let stillArt=null;

export let lastInk=null;

export const inkBounds=new WeakMap();

export function editorInk(ctx,image,scene,options,navigating){
  if(navigating||options.restoring||doc.hidden||!NW_TERRAIN_ADMISSION||
     pendingWork()||diagnosticError||surveyMode!=='off'||vertexMode()!=='off'||
     workbench.active()!=='select'||workbench.fullControls||moveKey||cardDraft||roadSizing||
     scatterEditor?.open||decorations.active()||yardUI.busy()||layoutFitPending||
     shownStubFollowers.length||disconnectedIds.length||navigatorUI?.inMotion||el('nw-frontage-pick').checked||
     selectedIds.length>1||!ctx.getTransform)return null;
  const transform=ctx.getTransform(),{a,b,c,d,e,f}=transform;
  if(!(a>0&&d>0)||b||c||e||f)return null;
  const view=host.view(),plan=view.plan,{width,height}=lastSize;
  const {selected,hover}=options,boxes=[];
  const xy=p=>nwWorldToScreen(p,camera,width,height);
  function extent(points,pad){
   let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
   for(const p of points){
    x0=Math.min(x0,p.x);y0=Math.min(y0,p.y);
    x1=Math.max(x1,p.x);y1=Math.max(y1,p.y);
   }
   boxes.push({x0:x0-pad,y0:y0-pad,x1:x1+pad,y1:y1+pad});
  }
  // All sections of a hillside run participate, even when only one
  // junction was clicked. Unrecognized carriers require a full repaint.
  const ids=new Set(selected);
  if(hover)ids.add(hover);
  for(const id of ids){
   const item=handlePlan(plan,id);
   if(item===plan)return null;
   for(const key of ['areas','roads','paths','junctions'])for(const row of item[key]){
    const kind=key==='areas'?'area':key==='junctions'?'point':'line';
    if(kind==='area'&&!['building','parcel'].includes(row.kind)||row.kind==='bridgeSpan')return null;
    let box=inkBounds.get(row);
    if(!box){
     box=nwDiagnosticRecordBounds({row,kind});
     inkBounds.set(row,box);
    }
    let pad=row.incline?64:kind==='area'?10:18;
    if(kind==='line'&&scene.palette){
     const styles=nwPaletteRenderIndex(scene.palette);
     for(const slot of ['road.edge','path.edge']){
      function edgePadding(style){
       const edge=style?.recipe.edge;
       if(edge&&edge.side!=='inside')pad=Math.max(pad,4+camera.zoom*edge.width);
      }
      edgePadding(styles.objects.get(id)?.get(slot));
      edgePadding(styles.city.get(slot));
      for(const mask of styles.regions.get(slot)??[])edgePadding(mask.style);
     }
    }
    extent([xy({x:box.minX,y:box.minY}),xy({x:box.maxX,y:box.maxY})],pad);
    if(boxes.length>32)return null;
   }
  }
  const guides=guidesVisible(),grips=guides?visibleAreaHandles(view,width,height):null;
  if(grips){
   const frame=grips.localFrame,b=frame?.bounds??grips.bounds,points=[];
   for(const x of [b.left,b.right])for(const y of [b.top,b.bottom])
    points.push(frame?nwLocalScreenPoint({x,y},frame):{x,y});
   for(const h of grips.handles){
    points.push(h);
    if(h.boundaryKey)points.push({x:h.anchorX,y:h.anchorY});
   }
   extent(points,15);
  }
  const edge=frontageGuide?.current;
  if(edge)extent([edge.a,edge.b,frontageGuide.entrance||edge.mid].map(xy),32);
  const signs=prepareBuildingLabels(ctx,view,layerPlan(plan),null,width,height);
  if(!signs)return null;
  return {image,view,transform,boxes,grips,signs,
   borders:settlementPicking()?adminAllowed(view):null};
 }
