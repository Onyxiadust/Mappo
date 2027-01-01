  const pointHelp=note.innerHTML;
  function drawingHelp(){
   note.innerHTML=tool.path?'Click to extend &nbsp; · &nbsp; Double-click or Enter to finish &nbsp; · &nbsp; Backspace to undo &nbsp; · &nbsp; Esc to cancel':pointHelp;
  }
  function linePreview(p){
   const {width,height}=dimensions(),point=nwScreenToWorld(p,camera,width,height),points=tool.path;
   if(Math.max(Math.abs(point.x),Math.abs(point.y))>NW_LIMITS.coordinate)return {error:'Outside map limits'};
   const end=points.at(-1),near=end&&lineDistance(point,end)*camera.zoom<=5;
   const loop=points.length>2&&!near&&lineDistance(point,points[0])*camera.zoom<=10;
   const path=loop||near?points:[...points,point];
   const area=lineParcel(tool.base.plan,path,loop);
   const error=area&&layers.locked.has('parcel')?'Unlock this parcel first':area&&layers.hidden.has('parcel')?'Show parcels first':null;
   return {area,error,loop,path,near};
  }
  function paintPath(){
   const view={camera,...dimensions()},s=at?linePreview(at):{path:tool.path};
   const path=s.path??tool.path;
   ctx.save();
   if(s.area){
    ctx.beginPath();
    for(const poly of s.area.polygons)for(const ring of [poly.outer,...poly.holes]){
     ring.forEach((p,i)=>{const q=nwWorldToScreen(p,camera,view.width,view.height);if(i)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y);});ctx.closePath();
    }
    ctx.lineWidth=1.5;ctx.strokeStyle='#168572';ctx.stroke();
   }
   ctx.globalAlpha=.85;
   paintDecorLine(ctx,tool.kind,path,s.loop,view);
   ctx.beginPath();
   for(const p of lineEdges(path,s.loop)){
    const q=nwWorldToScreen(p,camera,view.width,view.height);ctx.lineTo(q.x,q.y);
   }
   ctx.strokeStyle='#00786c';ctx.lineWidth=1.6;ctx.stroke();ctx.globalAlpha=1;
   paintDecorHandles(ctx,decorHandles(path,s.loop,view),s.loop?0:-1,false);
   ctx.restore();
   tip.hidden=!at;if(!at)return;
   const rect=canvas.getBoundingClientRect();
   ownerText.textContent=s.error||(s.loop?'Click to close loop':s.area?'Attached to parcel':'Independent decoration');
   ownerText.style.color=s.error?'#ffc6aa':'#abe9c8';
   tip.style.left=Math.max(4,Math.min(win.innerWidth-tip.offsetWidth-4,rect.left+at.x+18))+'px';
   tip.style.top=Math.max(4,Math.min(win.innerHeight-tip.offsetHeight-4,rect.top+at.y+18))+'px';
  }
  function finishPath(loop=false){
   if(!tool?.path||tool.base!==host.view()||pendingWork())return;
   const pts=tool.path;
   if(pts.length<(loop?3:2)){status('Choose another point first.');return;}
   const area=lineParcel(tool.base.plan,pts,loop);
   if(area&&(layers.locked.has('parcel')||layers.hidden.has('parcel'))){status('Show and unlock this parcel first.');return;}
   const id=area?.id??freeYard,lot=yardUI.lot(id);
   if(!lot){status('Show decorations to finish drawing.');return;}
   const r=makeLine(tool.kind,pts,loop,lot.anchor);
   if(!r){status('Move the points farther apart or shorten this line.');return;}
   commitDecoration({id,r,rows:lot.rows},false);
  }
  function addPoint(p){
   const s=linePreview(p);
   if(s.error){status(s.error);return true;}
   if(s.loop){finishPath(true);return true;}
   if(!s.near){
    if(s.path.length>lineLimit){status('Finish this line before adding more points.');return true;}
    tool.path=s.path;queuePaint();
   }
   return true;
  }
