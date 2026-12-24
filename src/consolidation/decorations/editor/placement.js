// editor · placement · nwMountPreview
import {
  NW_LIMITS, nwScreenToWorld, nwWorldToScreen,
} from "mappo:native";
import {
  camera, canvas, clearHover, commitReview, ctx, dimensions, doc, el, gesture, host, insertionDraft,
  inspect, landDraft, layers, local, paint, pendingWork, previewEditorRequest, queuePaint, reportError,
  review, roadDraft, selectedIds, stampDraft, status, surveyMode, warn, win, yardUI,
} from "mappo:context";
import {
  decorBook, decorPick,
} from "../catalog/choices.js";
import {
  decorDraw,
} from "../art/thumbnail.js";
import {
  decorHandles, paintDecorHandles,
} from "../editing/handles.js";
import {
  decorParcel,
} from "../editing/parcel.js";
import {
  farmDepth,
} from "../catalog/farms.js";
import {
  flagKind,
} from "../art/festival.js";
import {
  fortFit,
} from "../geometry/fortifications.js";
import {
  fortTower,
} from "../catalog/fortifications.js";
import {
  freeYard, yardScope,
} from "../persistence/ownership.js";
import {
  joinedRows,
} from "../editing/join.js";
import {
  lampBounds,
} from "../art/lamps.js";
import {
  lineDistance, lineEdges, lineLimit, lineParcel, linearDecor, makeLine,
} from "../geometry/lines.js";
import {
  paintDecorLine,
} from "../art/borders.js";
import {
  streetSizes,
} from "../catalog/street.js";
import {
  styledDecoration,
} from "../model/styles.js";
import {
  yardNames,
} from "../persistence/yard-schema.js";
import {
  yardObject,
} from "../model/records.js";
import {
  yardUpdate,
} from "../editing/commit.js";

export function mountDecorPlacement(){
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
  const pointHelp=note.innerHTML;
  function drawingHelp(){
   note.innerHTML=tool.path?'Click to extend &nbsp; · &nbsp; Double-click or Enter to finish &nbsp; · &nbsp; Backspace to undo &nbsp; · &nbsp; Esc to cancel':pointHelp;
  }
  function linePreview(p){
   const {width,height}=dimensions(),raw=nwScreenToWorld(p,camera,width,height),points=tool.path;
   const closing=points.length>2&&lineDistance(raw,points[0])*camera.zoom<=10;
   const snap=closing?null:yardUI.snap(raw),point=closing?points[0]:snap?.point??raw;
   if(Math.max(Math.abs(point.x),Math.abs(point.y))>NW_LIMITS.coordinate)return {error:'Outside map limits'};
   const end=points.at(-1),near=end&&lineDistance(point,end)*camera.zoom<=5;
   const loop=points.length>2&&!near&&lineDistance(point,points[0])*camera.zoom<=10;
   const path=loop||near?points:[...points,point];
   const area=lineParcel(tool.base.plan,path,loop);
   const error=area&&layers.locked.has('parcel')?'Unlock this parcel first':area&&layers.hidden.has('parcel')?'Show parcels first':null;
   return {area,error,loop,path,near,snap};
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
   paintDecorLine(ctx,tool.kind,path,s.loop,view,1,[],tool.style);
   ctx.beginPath();
   for(const p of lineEdges(path,s.loop)){
    const q=nwWorldToScreen(p,camera,view.width,view.height);ctx.lineTo(q.x,q.y);
   }
   ctx.strokeStyle='#00786c';ctx.lineWidth=1.6;ctx.stroke();ctx.globalAlpha=1;
   paintDecorHandles(ctx,decorHandles(path,s.loop,view),s.loop?0:s.snap?path.length-1:-1,false);
   ctx.restore();
   tip.hidden=!at;if(!at)return;
   const rect=canvas.getBoundingClientRect();
   ownerText.textContent=s.error||(s.loop?'Click to close loop':s.snap?'Snapped · '+(s.area?'Parcel':'Independent'):s.area?'Attached to parcel':'Independent decoration');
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
   const r=makeLine(tool.kind,pts,loop,lot.anchor,{variant:tool.style});
   if(!r){status('Move the points farther apart or shorten this line.');return;}
   const rows=joinedRows(lot,id,lot.rows.slice(),lot.rows.length,r);
   if(!rows){status('Move the join farther from the corner.');return;}
   commitDecoration({id,r,rows},false);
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

  function start(kind,choice=1,draw=false){
   if(layers.solo||el('nw-display-mode').value==='physical'||!el('nw-scatter-detail').checked){
    warn('Show decorations in the artistic map view and leave layer isolation first.');return;
   }
   if(selectedIds.length)inspect(null);
   yardUI.dismiss();clearHover();
   tool={kind,choice,style:decorPick(kind,choice),turn:0,base:host.view()};
   if(draw&&linearDecor.has(kind))tool.path=[];
   drawingHelp();
   at=null;last=null;note.hidden=false;tip.hidden=true;
   label.textContent=yardNames[kind];canvas.focus({preventScroll:true});paint();
  }
  function resolve(p){
   const {width,height}=dimensions(),point=nwScreenToWorld(p,camera,width,height);
   if(Math.max(Math.abs(point.x),Math.abs(point.y))>NW_LIMITS.coordinate)return {error:'Outside map limits'};
   const link=fortTower(tool.kind)&&yardUI.fortSnap(point);
   if(link){
    const {item:wall,edge,t,turn,point:p}=link,id=wall.parcelId,rows=yardUI.lot(id).rows;
    const tower={edge,t,kind:tool.kind,variant:tool.style};
    const next={...wall.r,towers:[...(wall.r.towers??[]),tower]};
    if(next.towers.length>lineLimit||!fortFit(next,wall.points))return {error:'Leave space between towers and gates.'};
    const r=styledDecoration(tool.kind,p.x-wall.anchor.x,p.y-wall.anchor.y,turn,tool.style);
    r.scale=wall.r.scale;
    return {id,rows,r,item:yardObject(id,wall.anchor,r,rows.length),next,wallIndex:wall.index};
   }
   const area=decorParcel(tool.base.plan,point);
   if(area&&layers.locked.has('parcel'))return {error:'Unlock this parcel first',area};
   if(area&&layers.hidden.has('parcel'))return {error:'Show parcels first'};
   const id=area?.id??freeYard;
   const lot=yardUI.lot(id);
   if(!lot)return {error:'Choose a visible parcel'};
   const r=styledDecoration(tool.kind,point.x-lot.anchor.x,point.y-lot.anchor.y,tool.turn,tool.style);
   if(last?.id===id&&last.r.x===r.x&&last.r.y===r.y&&last.r.turn===r.turn)return last;
   last={area,id,r,rows:lot.rows,item:yardObject(id,lot.anchor,r,lot.rows.length)};
   return last;
  }
  function paintGhost(){
   if(!tool)return;
   if(tool.base!==host.view()||review||roadDraft||landDraft||insertionDraft||stampDraft||surveyMode!=='off'||layers.solo||
      el('nw-display-mode').value==='physical'||!el('nw-scatter-detail').checked){stop();return;}
   if(tool.path&&!gesture){paintPath();return;}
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
    const pos=sample.next?nwWorldToScreen(item,camera,width,height):at;ctx.translate(pos.x,pos.y);ctx.rotate(-r.turn*Math.PI/180);
    const w=Math.max(9,camera.zoom*r.scale*r.size*(item.plant?1:item.line?.85:.5))+4;
    const h=item.life?farmDepth(r)*r.scale*camera.zoom/2+4:item.line?w:item.points.length ? .98*camera.zoom+4:w;
    ctx.beginPath();
    if(flagKind(r.kind)){
     const u=camera.zoom*r.scale;ctx.roundRect(-.12*u-3,-.32*u-3,2.26*u+6,streetSizes[r.kind][1]*u+6,6);
    }else if(r.kind==='lantern'){
     const {x0,x1,half}=lampBounds(r.variant),u=camera.zoom*r.scale;
     ctx.roundRect(x0*u-4,-half*u-4,(x1-x0)*u+8,2*half*u+8,6);
    }else ctx.roundRect(-w,-h,w*2,h*2,6);
    ctx.lineWidth=1.6;ctx.strokeStyle='#117968';ctx.stroke();
   }
   ctx.restore();
   ownerText.textContent=sample.error||(sample.next?'Attach to wall':sample.area?'Attached to parcel':'Independent decoration');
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
   if(tool.path)return addPoint(p);
   const sample=resolve(p);
   if(sample.error){status(sample.error);paint();return true;}
   return commitDecoration(sample,e.shiftKey);
  }
  function commitDecoration(sample,repeat){
   const {id,r,rows}=sample,before=tool.base,prev=tool;
   const state=yardUpdate(before,id,sample.next?rows.map((row,i)=>i===sample.wallIndex?sample.next:row):[...rows,r]);
   stop();
   try{
    previewEditorRequest({operation:'canvas-appearance-edit',expectedRevision:before.revision,text:JSON.stringify(state)});
    const scopes=review?.appearance?.changedScopes;
    if(!review||scopes?.length!==1||scopes[0]!==yardScope(id)||review.effects.length||!host.isReviewCurrent(review))return true;
    commitReview([]);
    if(host.view()===before)return true;
    paint();
    if(repeat){
     tool={...prev,style:decorPick(prev.kind,prev.choice,prev.style),base:host.view()};note.hidden=false;canvas.focus({preventScroll:true});
    }else yardUI.reveal(id,sample.wallIndex??rows.length);
    decorBook(doc).placed(r.kind);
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
  canvas.addEventListener('dblclick',e=>{
   if(!tool)return;
   e.stopImmediatePropagation();
   if(tool.path)finishPath();
  },true);
  win.addEventListener('keydown',e=>{
   if(!tool||e.ctrlKey||e.altKey||e.metaKey)return;
   if(tool.path){
    const key=e.key.toLowerCase();
    if(!['escape','enter','e','backspace','delete','r'].includes(key))return;
    e.preventDefault();e.stopImmediatePropagation();
    if(key==='escape')stop();
    else if(key==='enter'||key==='e')finishPath();
    else if(key!=='r')tool.path.pop();
    queuePaint();return;
   }
   if(e.key==='Escape'||e.key.toLowerCase()==='r'){
    e.preventDefault();e.stopImmediatePropagation();
    if(e.key==='Escape')stop();else{tool.turn=(tool.turn+15)%360;last=null;}
    queuePaint();
   }
  },true);
  doc.addEventListener('pointerdown',e=>{if(tool&&e.target!==canvas){stop();queuePaint();}},true);
  return {start,place,paintGhost,active:()=>!!tool};
 }

export const decorations=mountDecorPlacement();
