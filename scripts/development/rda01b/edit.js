  let editing=false,vertex=-1;
  const lineButtons=panel.querySelector('[data-line-tools]');
  function syncLine(){
   lineButtons.hidden=!selected||!linearDecor.has(selected.r.kind);
   if(lineButtons.hidden)return;
   const count=lineControls(selected).length;
   const toggle=panel.querySelector('[data-action=vertices]');
   toggle.textContent=editing?'Done · V':'Vertices · V';toggle.setAttribute('aria-pressed',String(editing));
   const loop=panel.querySelector('[data-action=loop]');
   loop.textContent=selected.r.closed?'Open loop':'Close loop';loop.disabled=count<3;
   const remove=panel.querySelector('[data-action=removePoint]');
   remove.hidden=!editing;remove.disabled=vertex<0||count<=(selected.r.closed?3:2);
  }
  function toggleEdit(){
   if(drag)return;
   editing=!editing;vertex=-1;syncLine();paint();
  }
  function reshape(pts,loop){
   const record=makeLine(selected.r.kind,pts,loop,selected.anchor,selected.r);
   if(!record){status('Leave some space between points.');return;}
   draft=record;save('edit');
  }
  function removePoint(){
   if(!editing||vertex<0||drag)return;
   const pts=lineControls(selected).slice();
   if(pts.length<=(selected.r.closed?3:2)){status('Open the loop or delete the entire decoration.');return;}
   pts.splice(vertex,1);vertex=-1;reshape(pts,!!selected.r.closed);
  }
  function grabVertex(e,start){
   if(!editing||!selected)return false;
   const pts=lineControls(selected).slice(),loop=!!selected.r.closed;
   const mark=decorHandles(pts,loop,{camera,...dimensions()}).find(p=>lineDistance(start,p)<11);
   if(!mark)return false;
   if(mark.plus){
    if(pts.length>=lineLimit){status('This line has reached its point limit.');return true;}
    pts.splice(mark.i,0,lineLerp(pts[mark.i-1],pts[mark.i%pts.length],.5));
    draft=makeLine(selected.r.kind,pts,loop,selected.anchor,selected.r);
    if(!draft)return true;
   }
   vertex=mark.i;
   drag={start,id:e.pointerId,zoom:camera.zoom,pts,loop,point:vertex};
   canvas.setPointerCapture(e.pointerId);syncLine();paint();return true;
  }
