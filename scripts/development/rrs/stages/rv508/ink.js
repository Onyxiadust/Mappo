 // RV5-08. Remember the last completed overlay separately from the clean
 // camera image. A draft or tool can use that image without being safe to
 // patch on the next frame. Never carry a clip across a frame boundary.
 let lastInk=null;
 const inkBounds=new WeakMap();
 function editorInk(ctx,image,scene,options,navigating){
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
 function planInk(previous,current){
  if(!previous||!current||previous.image!==current.image||previous.view!==current.view||
     previous.borders!==current.borders)return null;
  const {a,d}=current.transform;
  if(a!==previous.transform.a||d!==previous.transform.d)return null;
  const {width,height}=current.image.surface,rects=[];
  let area=0;
  function add(box){
   let l=Math.max(0,Math.floor(box.x0*a)),t=Math.max(0,Math.floor(box.y0*d)),
       r=Math.min(width,Math.ceil(box.x1*a)),b=Math.min(height,Math.ceil(box.y1*d));
   if(!Number.isFinite(l+t+r+b))return false;
   if(l>=r||t>=b)return true;
   // Combine repeated and nested footprints. Never fill the entire gap
   // between distant targets merely because the pointer crossed it.
   for(let i=rects.length-1;i>=0;i--){
    const q=rects[i],x=Math.min(l,q.l),y=Math.min(t,q.t),u=Math.max(r,q.r),v=Math.max(b,q.b);
    if((u-x)*(v-y)>(r-l)*(b-t)+q.area+256)continue;
    area-=q.area;rects.splice(i,1);l=x;t=y;r=u;b=v;
   }
   const size=(r-l)*(b-t);
   area+=size;rects.push({l,t,r,b,area:size});
   return area<=width*height*.55&&rects.length<=32;
  }
  for(const box of previous.boxes)if(!add(box))return null;
  for(const box of current.boxes)if(!add(box))return null;
  // Promoting a sign can displace a chain of unrelated signs. Compare
  // both complete layouts, including removed signs and their leaders.
  if(previous.signs!==current.signs){
   const old=previous.signs,next=current.signs;
   const pending=new Map(old.placed.map((p,i)=>[p.id,i]));
   for(let i=0;i<next.placed.length;i++){
    const p=next.placed[i],j=pending.get(p.id);
    if(j!==undefined){
     pending.delete(p.id);
     const q=old.placed[j],s=old.anchors[j],t=next.anchors[i];
     if(p.x===q.x&&p.y===q.y&&p.w===q.w&&p.title===q.title&&p.selected===q.selected&&
        s.x===t.x&&s.y===t.y)continue;
     if(!add(signBoundsAt(old,j)))return null;
    }
    if(!add(signBoundsAt(next,i)))return null;
   }
   for(const j of pending.values())if(!add(signBoundsAt(old,j)))return null;
  }
  // A scissor through a rounded sign can change font and border
  // antialiasing. Restore complete intersecting signs, including any
  // leaders reached by that expansion. Each sign joins at most once.
  const signs=current.signs,marks=new Uint8Array(signs.placed.length);
  let again=!!rects.length;
  while(again){
   again=false;
   for(let i=0;i<marks.length;i++){
    if(marks[i])continue;
    const box=signBoundsAt(signs,i);
    if(!rects.some(q=>q.r>box.x0*a&&q.b>box.y0*d&&q.l<box.x1*a&&q.t<box.y1*d))continue;
    marks[i]=1;again=true;
    if(!add(box))return null;
   }
  }
  if(!rects.length)return null;
  // A clip across a dashed boundary changes edge smoothing in some
  // browsers. Leave the entire stroke untouched or do a normal repaint.
  if(current.borders){
   current.edges=previous.edges??visibleInkEdges(current);
   for(const q of rects){
    const l=q.l/a-4,r=q.r/a+4,t=q.t/d-4,bottom=q.b/d+4;
    for(const edge of current.edges){
     if(edge.x1<l||edge.x0>r||edge.y1<t||edge.y0>bottom)continue;
     // Bounding boxes overlap. Test the segment normal as the remaining
     // separating axis, so a long diagonal does not blank out its town.
     const {dx,dy,x,y}=edge;
     const distance=dx*(t+bottom-2*y)-dy*(l+r-2*x);
     if(Math.abs(distance)<=Math.abs(dx)*(bottom-t)+Math.abs(dy)*(r-l))return null;
    }
   }
  }
  return rects;
 }
 function visibleInkEdges(current){
  const {width,height}=lastSize,edges=[];
  const project=p=>nwWorldToScreen(p,camera,width,height);
  for(const area of layerPlan(current.view.plan).areas){
   if(area.kind!=='settlement'||!current.borders.has(area.id))continue;
   for(const polygon of area.polygons)for(const ring of [polygon.outer,...polygon.holes]){
    if(!ring.length)continue;
    let p=project(ring.at(-1));
    for(const point of ring){
     const q=project(point),x0=Math.min(p.x,q.x),x1=Math.max(p.x,q.x),
      y0=Math.min(p.y,q.y),y1=Math.max(p.y,q.y);
     if(x1>=-4&&x0<=width+4&&y1>=-4&&y0<=height+4)
      edges.push({x0,x1,y0,y1,x:p.x,y:p.y,dx:q.x-p.x,dy:q.y-p.y});
     p=q;
    }
   }
  }
  return edges;
 }
 function restoreInk(ctx,image,ink,rects){
  const {a,d}=ink.current.transform;
  ctx.save();
  try{
   ctx.resetTransform();
   for(const {l,t,r,b} of rects){
    const w=r-l,h=b-t;
    ctx.drawImage(image.surface,l,t,w,h,l,t,w,h);
   }
  }finally{ctx.restore();}
  ink.local=true;
  ink.intersects=(x0,y0,x1,y1)=>rects.some(q=>q.r>x0*a&&q.b>y0*d&&q.l<x1*a&&q.t<y1*d);
 }
