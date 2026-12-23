 function mountDecorPlacement(){
  let tool=null,at=null,last=null;
  const note=doc.createElement('div'),tip=doc.createElement('div');
  note.id='nw-decor-shortcuts';tip.id='nw-decor-cursor';
  for(const e of [note,tip]){
   e.hidden=true;
   e.style.cssText='position:fixed;z-index:50;pointer-events:none;background:#143937f5;color:#fffaeb;padding:9px 13px;border-radius:10px;box-shadow:0 3px 14px #162f2f38;font:600 13px/1.5 system-ui;max-width:90vw';
   doc.body.append(e);
  }
  Object.assign(note.style,{bottom:'20px',left:'50%',transform:'translateX(-50%)',width:'max-content',textAlign:'center'});
  note.innerHTML='<b>Click</b> Place &nbsp; · &nbsp; <b>R</b> Rotate &nbsp; · &nbsp; <b>Shift + click</b> Repeat &nbsp; · &nbsp; <b>Esc</b> Cancel';
  const label=doc.createElement('strong'),ownerText=doc.createElement('div');
  tip.append(label,ownerText);
  function stop(){
   tool=null;at=null;last=null;note.hidden=tip.hidden=true;
  }
  function start(kind){
   if(layers.solo||el('nw-display-mode').value==='physical'||!el('nw-scatter-detail').checked){
    warn('Show decorations in the artistic map view and leave layer isolation first.');return;
   }
   if(selectedIds.length)inspect(null);
   yardUI.dismiss();clearHover();
   tool={kind,turn:0,base:host.view()};
   at=null;last=null;note.hidden=false;tip.hidden=true;
   label.textContent=yardNames[kind];canvas.focus({preventScroll:true});paint();
  }
  function resolve(p){
   const {width,height}=dimensions(),point=nwScreenToWorld(p,camera,width,height);
   if(Math.max(Math.abs(point.x),Math.abs(point.y))>NW_LIMITS.coordinate)return {error:'Outside map limits'};
   const area=decorParcel(tool.base.plan,point);
   if(area&&layers.locked.has('parcel'))return {error:'Unlock this parcel first',area};
   if(area&&layers.hidden.has('parcel'))return {error:'Show parcels first'};
   const id=area?.id??freeYard;
   const lot=yardUI.lot(id);
   if(!lot)return {error:'Choose a visible parcel'};
   const r=decorRecord(tool.kind,point.x-lot.anchor.x,point.y-lot.anchor.y,tool.turn);
   if(last?.id===id&&last.r.x===r.x&&last.r.y===r.y&&last.r.turn===r.turn)return last;
   last={area,id,r,rows:lot.rows,item:yardObject(id,lot.anchor,r,lot.rows.length)};
   return last;
  }
  function paintGhost(){
   if(!tool)return;
   if(tool.base!==host.view()||review||roadDraft||landDraft||insertionDraft||stampDraft||surveyMode!=='off'||layers.solo||
      el('nw-display-mode').value==='physical'||!el('nw-scatter-detail').checked){stop();return;}
   if(!at||gesture){tip.hidden=true;return;}
   const sample=resolve(at),{width,height}=dimensions(),rect=canvas.getBoundingClientRect();
   ctx.save();
   if(sample.area){
    ctx.beginPath();
    for(const poly of sample.area.polygons)for(const ring of [poly.outer,...(poly.holes??[])]){
     ring.forEach((p,i)=>{const a=nwWorldToScreen(p,camera,width,height);if(i)ctx.lineTo(a.x,a.y);else ctx.moveTo(a.x,a.y);});
     ctx.closePath();
    }
    ctx.fillStyle='#2caa900c';ctx.fill('evenodd');ctx.strokeStyle=sample.error?'#aa483b':'#138676';ctx.lineWidth=2;ctx.stroke();
   }
   if(!sample.error){
    const {item,r}=sample;
    ctx.globalAlpha=.86;decorDraw(ctx,item,{width,height,camera});
    ctx.translate(at.x,at.y);ctx.rotate(-r.turn*Math.PI/180);
    const w=Math.max(9,camera.zoom*r.size*(item.plant?1:.5))+4;
    const h=item.life?lifeSizes[r.kind][1]*camera.zoom/2+4:item.points.length ? .98*camera.zoom+4:w;
    ctx.beginPath();ctx.roundRect(-w,-h,w*2,h*2,6);
    ctx.lineWidth=1.6;ctx.strokeStyle='#117968';ctx.stroke();
   }
   ctx.restore();
   ownerText.textContent=sample.error||(sample.area?'Attached to parcel':'Independent decoration');
   ownerText.style.color=sample.error?'#ffc6aa':'#abe9c8';
   tip.hidden=false;
   const x=rect.left+at.x,y=rect.top+at.y;
   tip.style.left=Math.max(4,x+tip.offsetWidth+24<win.innerWidth?x+18:x-tip.offsetWidth-18)+'px';
   tip.style.top=Math.max(4,y+tip.offsetHeight+24<win.innerHeight?y+18:y-tip.offsetHeight-18)+'px';
  }
  function place(e,p){
   if(!tool)return false;
   if(tool.base!==host.view()||pendingWork()){stop();paint();return true;}
   at=p;
   const sample=resolve(p);
   if(sample.error){status(sample.error);paint();return true;}
   const {id,r,rows}=sample,before=tool.base,prev=tool;
   const state=yardUpdate(before,id,[...rows,r]);
   stop();
   try{
    previewEditorRequest({operation:'canvas-appearance-edit',expectedRevision:before.revision,text:JSON.stringify(state)});
    const scopes=review?.appearance?.changedScopes;
    if(!review||scopes?.length!==1||scopes[0]!==yardScope(id)||review.effects.length||!host.isReviewCurrent(review))return true;
    commitReview([]);
    if(host.view()===before)return true;
    paint();
    if(e.shiftKey){
     tool={...prev,base:host.view()};note.hidden=false;canvas.focus({preventScroll:true});
    }else yardUI.reveal(id,rows.length);
    status(yardNames[r.kind]+' placed');paint();
   }catch(err){stop();reportError(err);}
   return true;
  }
  canvas.addEventListener('pointermove',e=>{
   if(!tool||gesture)return;
   e.stopImmediatePropagation();at=local(e);queuePaint();
  },true);
  canvas.addEventListener('pointerleave',()=>{if(tool){at=null;tip.hidden=true;queuePaint();}});
  canvas.addEventListener('contextmenu',e=>{if(tool){e.preventDefault();e.stopImmediatePropagation();stop();paint();}},true);
  canvas.addEventListener('dblclick',e=>{if(tool)e.stopImmediatePropagation();},true);
  win.addEventListener('keydown',e=>{
   if(!tool||e.ctrlKey||e.altKey||e.metaKey)return;
   if(e.key==='Escape'||e.key.toLowerCase()==='r'){
    e.preventDefault();e.stopImmediatePropagation();
    if(e.key==='Escape')stop();else{tool.turn=(tool.turn+15)%360;last=null;}
    queuePaint();
   }
  },true);
  doc.addEventListener('pointerdown',e=>{if(tool&&e.target!==canvas){stop();queuePaint();}},true);
  return {start,place,paintGhost,active:()=>!!tool};
 }
 const decorations=mountDecorPlacement();
