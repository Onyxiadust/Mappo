// labels · trade


export function nwDrawTradeSigns(ctx,rows,width,height,roofs=[],metrics=null,warm=false,memo=null,fitOnly=false,ink=null){
  ctx.save();
  // RV4-11B. A font assignment to a connected canvas can synchronously
  // flush the CSS transforms just written by the camera. Fit moving signs
  // against a fixed offscreen font and keep their faces across gestures.
  const font='bold 15px Georgia, serif';
  const detached=!!(metrics&&ctx.canvas?.ownerDocument&&typeof OffscreenCanvas==='function');
  if(detached&&(!metrics.ruler||metrics.ruler.isContextLost?.())){
   try{
    metrics.ruler=null;
    const pen=new OffscreenCanvas(1,1).getContext('2d');
    if(pen){pen.font=font;metrics.ruler=pen}
   }catch{}
  }
  const ruler=metrics?.ruler??ctx;
  function setFont(){ctx.font=font;ctx.textBaseline='middle';ctx.textAlign='center'}
  if(warm||ruler===ctx)setFont();
  const measure=warm?ctx:ruler;
  ctx.lineWidth=1.5;ctx.setLineDash([]);
  const placed=memo?.placed??[],faces=memo?.fresh??[],limit=Math.min(320,width-32);
  const boxes=[];
  const anchors=[],reuse=!!memo?.placed;
  function leader(point,x,y){
   ctx.strokeStyle='#4c3b23';ctx.beginPath();ctx.moveTo(point.x,point.y);ctx.lineTo(x,y);ctx.stroke();
   ctx.fillStyle='#ffedbb';ctx.beginPath();ctx.arc(point.x,point.y,3.5,0,2*Math.PI);ctx.fill();ctx.stroke();
  }
  if(reuse){
   for(let i=0;i<placed.length;i++)if(!ink||ink[i])leader(memo.anchors[i],placed[i].x,placed[i].y);
  }else for(const row of rows){
   // Text fitting is independent of camera position. Always repeat
   // collision tests and placement in current screen coordinates.
   let fitted=metrics?.get(row.text),glyph;
   if(warm||!fitted||fitted.limit!==limit){
    let title=row.text,measured=(glyph=measure.measureText(title)).width;
    if(measured>limit){
     const chars=Array.from(title);
     while(chars.length&&measure.measureText(chars.join('')+'…').width>limit)chars.pop();
     title=chars.join('')+'…';measured=(glyph=measure.measureText(title)).width;
    }
    if(!fitted||fitted.title!==title||fitted.w!==measured+20||fitted.limit!==limit)
     fitted={title,w:measured+20,limit};
    if(metrics){
     if(metrics.size>=256&&!metrics.has(row.text))metrics.delete(metrics.keys().next().value);
     metrics.set(row.text,fitted);
    }
   }
   const {title,w}=fitted,x=Math.max(w/2+4,Math.min(width-w/2-4,row.point.x));
   const y=[-row.rise,row.rise,-row.rise-34,row.rise+34].map(d=>row.point.y+d)
    .find(y=>y>=17&&y<=height-17&&!roofs.some(r=>Math.abs(r.x-x)<w/2+r.dx+2&&Math.abs(r.y-y)<15+r.dy)&&!placed.some(r=>Math.abs(r.x-x)<(w+r.w)/2+5&&Math.abs(r.y-y)<33));
   if(y===undefined)continue;
   placed.push({id:row.id,x,y,w,title,selected:row.selected});faces.push(fitted);
   if(!fitOnly)leader(row.point,x,y);
   if(memo){
    anchors.push(row.point);
    // Include the pin, leader, rounded border and actual glyph ink. A
    // combining mark or italic overhang can extend beyond the sign face.
    boxes.push({
     x0:Math.min(row.point.x,x-w/2,x-(glyph?.actualBoundingBoxLeft??w/2))-6,
     x1:Math.max(row.point.x,x+w/2,x+(glyph?.actualBoundingBoxRight??w/2))+6,
     y0:Math.min(row.point.y,y-13,y+1-(glyph?.actualBoundingBoxAscent??13))-6,
     y1:Math.max(row.point.y,y+13,y+1+(glyph?.actualBoundingBoxDescent??13))+6
    });
   }
  }
  if(memo&&!reuse){
   memo.placed=placed;memo.anchors=anchors;memo.boxes=boxes;
   if(fitOnly){memo.fresh=faces;ctx.restore();return memo;}
  }
  // Prepare the same first 48 moving faces as an ordinary settled paint.
  const doc=(!reuse||memo.fresh)&&metrics&&placed.length&&ctx.canvas?.ownerDocument;
  if(memo?.fresh)memo.fresh=null;
  const matrix=doc&&ctx.getTransform();
  const ratio=matrix&&matrix.a===matrix.d&&!matrix.b&&!matrix.c&&!matrix.e&&!matrix.f?matrix.a:0;
  let faceIndex=0;
  for(const {x,y,w,title,selected} of placed){
   const fit=faces[faceIndex++];
   if(ratio>0&&ratio<=3&&(!warm||faceIndex<=48)){
    if(fit&&fit.w===w&&fit.title===title){
     let face=fit.face;
     const bw=Math.ceil((w+6)*ratio),bh=Math.ceil(32*ratio);
     if(!face||face.ratio!==ratio||face.selected!==selected||face.pen.isContextLost?.()){
      const tile=ruler!==ctx?new OffscreenCanvas(bw,bh):doc.createElement('canvas');
      if(ruler===ctx){tile.width=bw;tile.height=bh}
      const pen=tile.getContext('2d');
      if(pen){
       pen.setTransform(ratio,0,0,ratio,bw/2,bh/2);
       pen.font=font;pen.textBaseline='middle';pen.textAlign='center';
       pen.lineWidth=1.5;pen.fillStyle=selected?'#8b4b20':'#263f35';pen.strokeStyle='#f5d596';
       pen.beginPath();pen.roundRect(-w/2,-13,w,26,6);pen.fill();pen.stroke();
       pen.fillStyle='#fff5da';pen.fillText(title,0,1);
       // Bound the live raster cache independently of the text widths.
       const cache=metrics.tiles??=new Set();
       cache.delete(fit);
       if(cache.size>=48){
        const old=cache.values().next().value;
        old.face=null;cache.delete(old);
       }
       cache.add(fit);
       face=fit.face={tile,ratio,selected,pen};
      }else face=null;
     }
     if(!warm&&face&&!face.pen.isContextLost?.()){
      ctx.save();ctx.resetTransform();ctx.drawImage(face.tile,Math.round(x*ratio-bw/2),Math.round(y*ratio-bh/2));ctx.restore();
      continue;
     }
    }
   }
   if(ink&&!ink[faceIndex-1])continue;
   if(!warm&&ruler!==ctx)setFont();
   ctx.fillStyle=selected?'#8b4b20':'#263f35';ctx.strokeStyle='#f5d596';
   ctx.beginPath();ctx.roundRect(x-w/2,y-13,w,26,6);ctx.fill();ctx.stroke();
   ctx.fillStyle='#fff5da';ctx.fillText(title,x,y+1);
  }
  ctx.restore();
  return placed;
}
