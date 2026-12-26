 const yardUI=(()=>{
  const panel=doc.createElement('section');
  panel.id='nw-yard-card';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-labelledby','yard-title');
  panel.innerHTML=`<style>
  #nw-yard-card{position:fixed;z-index:52;width:min(254px,94vw);box-sizing:border-box;max-height:85vh;overflow:auto;background:#fffdf6;color:#173f3a;border:1px solid #24494140;border-radius:14px;box-shadow:0 6px 22px #17393436;font:14px system-ui}
  #nw-yard-card[hidden]{display:none}
  #nw-yard-card header{background:#183936;color:#fff9e9;padding:9px 13px;display:flex;align-items:center;justify-content:space-between}
  #nw-yard-card button{border:0;padding:8px 12px;border-radius:8px;font-weight:600;color:white;background:#166859;cursor:pointer}
  #nw-yard-card header button{padding:2px 8px;font-size:18px;background:#ffffff1c}
  #nw-yard-card label{display:grid;grid-template-columns:1fr auto;gap:4px;margin:12px 15px;font-weight:600}
  #nw-yard-card input{grid-column:1/-1;width:100%;margin:0;accent-color:#166859}
  #nw-yard-card output{color:#32695e;font-variant-numeric:tabular-nums}
  #nw-yard-card footer{display:flex;gap:9px;padding:0 14px 14px}
  #nw-yard-card footer button{flex:1}
  #nw-yard-card [data-action=delete]{background:#f7e8df;color:#943b28}
  </style><header><strong id="yard-title"></strong><button aria-label="Close" data-action="close">×</button></header>
  <div style="margin:12px 15px;color:#546861;font-size:13px">Drag on the map to move.</div>
  <label>Rotation<output></output><input aria-label="Rotation" type="range" min="-180" max="180"></label>
  <label>Size<output></output><input aria-label="Size" type="range" min="25" max="300"></label>
  <footer><button data-action="copy">Duplicate</button><button data-action="delete">Delete</button></footer>`;
  doc.body.append(panel);
  const [angle,size]=panel.querySelectorAll('input'),[degrees,percent]=panel.querySelectorAll('output');
  let data=null,selected=null,drag=null,draft=null,base=null,visible=false;
  function close(){
   const d=drag;drag=selected=draft=base=null;panel.hidden=true;
   if(d&&canvas.hasPointerCapture(d.id))canvas.releasePointerCapture(d.id);
  }
  function select(item){
   selected=item;base=host.view();draft=null;
   const r=item.r;
   panel.querySelector('strong').textContent=yardNames[r.kind];
   angle.value=((r.turn+540)%360)-180;size.value=r.scale*100;
   degrees.textContent=angle.value+'°';percent.textContent=size.value+'%';
  }
  function save(action){
   if(!selected||host.view()!==base||gesture||review||appearanceEditor?.draftActive){close();paint();return;}
   const {parcelId:id,index,r}=selected,rows=data.lots.get(id).rows.slice();
   let next=index;
   if(action==='delete'){rows.splice(index,1);next=-1;}
   else if(action==='copy'){
    next=rows.length;
    const offset=Math.min(3,Math.max(1,r.size*r.scale*.6));
    rows.push({...r,x:r.x+(r.x>0?-offset:offset),y:r.y+(r.y>0?-.7:.7)});
   }else{
    if(!draft||JSON.stringify(draft)===JSON.stringify(r)){draft=null;paint();return;}
    rows[index]=draft;
   }
   const before=base,state=yardUpdate(base,id,rows);
   close();
   try{
    previewEditorRequest({operation:'canvas-appearance-edit',expectedRevision:before.revision,text:JSON.stringify(state)});
    const scopes=review?.appearance?.changedScopes;
    if(!review||scopes?.length!==1||scopes[0]!=='object:'+id||review.effects.length||!host.isReviewCurrent(review))return;
    commitReview([]);
    if(host.view()===before)return;
    paint();
    const item=data?.items.find(o=>o.parcelId===id&&o.index===next);
    if(item)select(item);
    status(yardNames[r.kind]+(action==='delete'?' removed':action==='copy'?' duplicated':' updated'));
    paint();
   }catch(err){close();reportError(err);}
  }
  for(const input of [angle,size]){
   input.addEventListener('input',()=>{
    if(!selected)return;
    degrees.textContent=angle.value+'°';percent.textContent=size.value+'%';
    draft={...selected.r,[input===angle?'turn':'scale']:input===angle?+angle.value:+size.value/100};
    queuePaint();
   });
   input.addEventListener('change',()=>save('edit'));
  }
  panel.addEventListener('click',e=>{
   const action=e.target.dataset.action;
   if(action==='close'){close();paint();}else if(action)save(action);
  });
  win.addEventListener('keydown',e=>{
   if(!selected||panel.hidden&&!drag||doc.querySelector('dialog[open]')||!(panel.contains(e.target)||e.target===canvas||e.target===doc.body))return;
   const key=e.key.toLowerCase();
   if(key==='escape'||key==='delete'||key==='d'&&(e.ctrlKey||e.metaKey)){
    e.preventDefault();e.stopImmediatePropagation();
    if(key==='escape'){close();paint();}else if(!drag&&!e.repeat)save(key==='delete'?'delete':'copy');
   }
  },true);
  function hit(i,p){
   const {r,x,y,points}=i,dx=p.x-x,dy=p.y-y,tol=4/camera.zoom;
   if(i.plant)return Math.hypot(dx,dy)<=i.plant.radius+tol;
   if(!points.length){
    const a=r.turn*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    return Math.max(Math.abs(dx*c+dy*s),Math.abs(dy*c-dx*s))<=r.size*r.scale/2+tol;
   }
   for(let j=1;j<(i.fence?2:points.length);j++){
    const a=points[j-1],b=points[j],u=b.x-a.x,v=b.y-a.y;
    const t=Math.max(0,Math.min(1,((p.x-a.x)*u+(p.y-a.y)*v)/(u*u+v*v||1)));
    if(Math.hypot(p.x-a.x-t*u,p.y-a.y-t*v)<=(i.fence ? .2:.48*r.scale)+tol)return true;
   }
   return i.fence&&points.slice(2).some(q=>Math.hypot(q.x-p.x,q.y-p.y)<.33+tol);
  }
  function sample(e){
   const p=local(e),dx=p.x-drag.start.x,dy=p.y-drag.start.y;
   if(!draft&&Math.hypot(dx,dy)<4)return;
   const r=selected.r;
   draft={...r,x:r.x+dx/drag.zoom,y:r.y-dy/drag.zoom};queuePaint();
  }
  for(const type of ['pointermove','pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{
   if(!drag||drag.id!==e.pointerId)return;
   e.stopImmediatePropagation();
   if(type==='pointermove'){sample(e);return;}
   if(type==='pointerup')sample(e);else draft=null;
   drag=null;
   if(draft)save('edit');else paint();
  },true);
  canvas.addEventListener('pointerdown',e=>{
   if(selected&&!drag&&(e.button===2||e.ctrlKey||e.altKey||e.shiftKey||e.metaKey)){close();queuePaint();}
  },true);
  canvas.addEventListener('dblclick',e=>{if(selected)e.stopImmediatePropagation();},true);
  return {
   begin(view){
    visible=false;
    if(selected&&(view!==base||review||roadDraft||landDraft||stampDraft||insertionDraft||bridgePick||surveyMode!=='off'||selectedId||vertexMode()!=='off'))close();
   },
   frame(model){
    visible=true;data=model;
    if(!selected)return model.items;
    const at=model.items.findIndex(o=>o.index===selected.index&&o.parcelId===selected.parcelId);
    if(at<0){close();return model.items;}
    selected=model.items[at];
    if(!draft)return model.items;
    const items=model.items.slice();items[at]=yardObject(selected.parcelId,selected.anchor,draft,selected.index);
    return items;
   },
   down(e,start){
    if(!visible||e.button!==0||review||bridgePick||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||vertexMode()!=='off'||el('nw-kind').value!=='auto'||layers.locked.has('parcel')||camera.zoom<.65)return false;
    const {width,height}=dimensions(),p=nwScreenToWorld(start,camera,width,height);
    const item=data.items.findLast(i=>hit(i,p));
    if(!item){close();return false;}
    if(selectedId||selectedIds.length)inspect(null);
    select(item);drag={start,id:e.pointerId,zoom:camera.zoom};canvas.setPointerCapture(e.pointerId);
    paint();return true;
   },
   finish(){
    if(!visible){close();return;}
    if(!selected)return;
    const {width,height}=dimensions(),rect=canvas.getBoundingClientRect(),z=camera.zoom;
    const item=draft?yardObject(selected.parcelId,selected.anchor,draft,selected.index):selected;
    const x=width/2+(item.x-camera.x)*z,y=height/2-(item.y-camera.y)*z;
    const r=item.r,rad=Math.max(7,z*r.size*r.scale*(item.plant?1:.5));
    ctx.save();ctx.translate(x,y);ctx.lineCap='round';ctx.lineJoin='round';
    ctx.beginPath();
    if(item.plant)ctx.arc(0,0,rad+3,0,Math.PI*2);
    else if(item.points.length){
     for(const p of item.points.slice(0,item.fence?2:undefined))ctx.lineTo((p.x-item.x)*z,(item.y-p.y)*z);
    }else{ctx.rotate(-r.turn*Math.PI/180);ctx.rect(-rad-3,-rad-3,2*rad+6,2*rad+6);}
    ctx.strokeStyle='#fff9e8';ctx.lineWidth=4;ctx.stroke();ctx.strokeStyle='#107772';ctx.lineWidth=2;ctx.stroke();ctx.restore();
    panel.hidden=!!draft&&!!drag||x<0||x>width||y<0||y>height;
    if(panel.hidden||draft)return;
    const w=panel.offsetWidth,h=panel.offsetHeight,right=rect.left+x+rad+18;
    panel.style.left=Math.max(6,Math.min(win.innerWidth-w-6,right+w<win.innerWidth?right:rect.left+x-rad-w-18))+'px';
    panel.style.top=Math.max(6,Math.min(win.innerHeight-h-6,rect.top+y-h/2))+'px';
   }
  };
 })();
