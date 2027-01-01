from pathlib import Path
import hashlib
s=Path('MappoStudio-RV4-07J.html').read_text()
assert hashlib.sha256(s.encode()).hexdigest()==Path('rv407k/base.sha256').read_text().split()[0]
def edit(a,b):
 global s
 assert s.count(a)==1,a
 s=s.replace(a,b)
edit('paintLandDraft(width,height);paintInsertionDraft(width,height);','if(!repeat){paintLandDraft(width,height);paintInsertionDraft(width,height);}')
edit('function nwDrawSettlementBorders(ctx,areas,allowed,selected,hover,camera,width,height){', '''// Keep projected town outlines only for the current fixed-scale gesture.
function nwDrawSettlementBorders(ctx,areas,allowed,selected,hover,camera,width,height,cache=null){''')
edit("""  if(a.kind!=='settlement'||!allowed.has(a.id))continue;
  const active=selected===a.id,lit=active||hover===a.id;""","""  if(a.kind!=='settlement'||!allowed.has(a.id))continue;
  const active=selected===a.id,lit=active||hover===a.id;
  if(cache&&!lit&&typeof Path2D==='function'){
   let entry=cache.get(a);
   if(!entry){
    const path=new Path2D(),boxes=[];
    for(const polygon of a.polygons)for(const ring of [polygon.outer,...polygon.holes]){
     let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
     for(let i=0;i<ring.length;i++){
      const p=nwWorldToScreen(ring[i],camera,width,height);
      l=Math.min(l,p.x);r=Math.max(r,p.x);t=Math.min(t,p.y);b=Math.max(b,p.y);
      if(i)path.lineTo(p.x,p.y);else path.moveTo(p.x,p.y);
     }
     path.closePath();boxes.push({l,r,t,b});
    }
    entry={path,boxes,x:camera.x,y:camera.y};cache.set(a,entry);
   }
   const dx=(entry.x-camera.x)*camera.zoom,dy=(camera.y-entry.y)*camera.zoom;
   if(!entry.boxes.some(q=>q.r+dx>=-3&&q.l+dx<=width+3&&q.b+dy>=-3&&q.t+dy<=height+3))continue;
   ctx.save();ctx.translate(dx,dy);ctx.setLineDash([5,4]);ctx.lineWidth=1.25;
   ctx.strokeStyle='rgba(44,83,69,.72)';ctx.stroke(entry.path);ctx.restore();
   continue;
  }""")
edit(' let labelPlan=null,labelBounds=[];', ' let labelPlan=null,labelBounds=[],panBorders=null;')
edit("""  if(!live&&surveyMode==='off'&&vertexMode()==='off'&&settlementPicking())
   nwDrawSettlementBorders(ctx,layerPlan(review?.plan||view.plan).areas,adminAllowed(view),selectedId,hoverId,camera,width,height);""","""  if(!repeat||!gesture?.cameraPan||panBorders?.zoom!==camera.zoom||
     panBorders.width!==width||panBorders.height!==height)panBorders=null;
  if(!live&&surveyMode==='off'&&vertexMode()==='off'&&settlementPicking()){
   if(adaptive&&navigating&&!restoring&&gesture?.cameraPan&&!review&&!panBorders)
    panBorders={zoom:camera.zoom,width,height,paths:new WeakMap()};
   nwDrawSettlementBorders(ctx,layerPlan(review?.plan||view.plan).areas,adminAllowed(view),selectedId,hoverId,camera,width,height,panBorders?.paths);
  }""")
edit('  for(const {x,y,w,title,selected} of placed){\n   ctx.fillStyle=selected?',"""  // Reuse small sign faces during a pan. Recompute the anchors, leader
  // lines, collisions, edge clamping and click rectangles every frame.
  const doc=metrics&&placed.length&&ctx.canvas?.ownerDocument;
  const matrix=doc&&ctx.getTransform();
  const ratio=matrix&&matrix.a===matrix.d&&!matrix.b&&!matrix.c&&!matrix.e&&!matrix.f?matrix.a:0;
  for(const {x,y,w,title,selected} of placed){
   if(ratio>0&&ratio<=3&&metrics.size<=48){
    const fit=metrics.get(title);
    if(fit&&fit.w===w&&fit.title===title){
     let face=fit.face;
     const bw=Math.ceil((w+6)*ratio),bh=Math.ceil(32*ratio);
     if(!face||face.ratio!==ratio||face.selected!==selected){
      const tile=doc.createElement('canvas');tile.width=bw;tile.height=bh;
      const pen=tile.getContext('2d');
      if(pen){
       pen.setTransform(ratio,0,0,ratio,bw/2,bh/2);
       pen.font=ctx.font;pen.textBaseline='middle';pen.textAlign='center';
       pen.lineWidth=1.5;pen.fillStyle=selected?'#8b4b20':'#263f35';pen.strokeStyle='#f5d596';
       pen.beginPath();pen.roundRect(-w/2,-13,w,26,6);pen.fill();pen.stroke();
       pen.fillStyle='#fff5da';pen.fillText(title,0,1);
       face=fit.face={tile,ratio,selected,pen};
      }else face=null;
     }
     if(face&&!face.pen.isContextLost?.()){
      ctx.save();ctx.resetTransform();ctx.drawImage(face.tile,Math.round(x*ratio-bw/2),Math.round(y*ratio-bh/2));ctx.restore();
      continue;
     }
    }
   }
   ctx.fillStyle=selected?""")
Path('MappoStudio-RV4-07K.html').write_text(s)
