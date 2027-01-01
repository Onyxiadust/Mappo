// picking · yard · nwMountPreview
import {
  NwDiagnosticError, nwPreferenceLabel, nwScreenToWorld, nwWorldToScreen,
} from "mappo:native";
import {
  adjustableBed,
} from "../../decorations/catalog/estates.js";
import {
  appearanceEditor, bridgePick, camera, canvas, commitReview, ctx, dimensions, doc, editorPreferences, el, gesture,
  host, insertionDraft, inspect, landDraft, layers, local, moveKey, paint, previewEditorRequest,
  queuePaint, reportError, review, roadDraft, selectedId, selectedIds, selectionHits, stampDraft,
  status, surveyMode, vertexMode, win, workbench,
} from "mappo:context";
import {
  cargoLine,
} from "../../decorations/catalog/trade.js";
import {
  cargoSteps,
} from "../../decorations/geometry/cargo.js";
import {
  closestEdge, gateSpan, lineSnap,
} from "../../decorations/geometry/gates.js";
import {
  dailyDefs,
} from "../../landscape/catalog/roadside.js";
import {
  decorHandles, paintDecorHandles,
} from "../../decorations/editing/handles.js";
import {
  farmDepth,
} from "../../decorations/catalog/farms.js";
import {
  festivalColors, festivalKind, flagKind,
} from "../../decorations/art/festival.js";
import {
  fortFit, fortSites, fortSnap,
} from "../../decorations/geometry/fortifications.js";
import {
  fortGate, fortWall,
} from "../../decorations/catalog/fortifications.js";
import {
  yardScope,
} from "../../decorations/persistence/ownership.js";
import {
  gardenSizes,
} from "../../decorations/art/garden.js";
import {
  isBorder, lineControls, lineDistance, lineEdges, lineLerp, lineLimit, linearDecor,
} from "../../decorations/geometry/lines.js";
import {
  itemGroundDetail,
} from "../../landscape/ground/item.js";
import {
  joinedRows,
} from "../../decorations/editing/join.js";
import {
  lampBounds, lampHit, lampStyles,
} from "../../decorations/art/lamps.js";
import {
  makeLine,
} from "../../landscape/editing/lines.js";
import {
  paintGate,
} from "../../decorations/art/gates.js";
import {
  streetPaint,
} from "../../landscape/art/street.js";
import {
  streetSizes,
} from "../../decorations/catalog/street.js";
import {
  vergeSizes,
} from "../../landscape/ground/settings.js";
import {
  walkLanterns,
} from "../../decorations/geometry/lanterns.js";
import {
  wildControl,
} from "../../landscape/catalog/highlands.js";
import {
  wildLine,
} from "../../decorations/catalog/wilderness.js";
import {
  yardNames,
} from "../../decorations/persistence/yard-schema.js";
import {
  yardObject,
} from "../../decorations/model/records.js";
import {
  yardTransaction,
} from "../../decorations/editing/commit.js";

export const yardUI=(()=>{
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
  <div style="margin:12px 15px;color:#546861;font-size:13px">Hold <b data-move-key></b> and drag to move.</div>
  <label data-daily style="display:none">Style<select aria-label="Decoration style" style="font:inherit;color:#164940;border:1px solid #99b9ad;border-radius:7px;background:white;padding:6px"></select></label>
  <div data-lamp hidden style="margin:8px 14px">
   <select aria-label="Lantern style" style="padding:7px;border-radius:7px;color:#164940;border:1px solid #99b9ad;background:white;font:inherit">
    ${lampStyles.map((label,i)=>'<option value="'+i+'">'+label+'</option>').join('')}
   </select> <button data-action="flipLamp" hidden>Flip side</button>
  </div>
  <label>Rotation<output></output><input aria-label="Rotation" type="range" min="-180" max="180"></label>
  <label>Size<output></output><input aria-label="Size" type="range" min="25" max="300"></label>
  <div data-verge hidden>
   <label style="margin-bottom:3px">Ground detail<output></output><input aria-label="Item ground detail" type="range" min="0" max="100" step="1"></label>
   <button type="button" data-map-detail style="background:none;color:#166859;font-size:12px;margin:0 12px 4px;padding:4px">Use automatic detail</button>
  </div>
  <label data-fork style="display:none"><span>Fork angle</span><output></output><input type="range" min="40" max="180" step="1" aria-label="Fork angle" title="Changes the angle between the two arrows."></label>
  <label data-wild style="display:none"><span data-wild-name></span><output></output><input type="range" min="0" max="100" step="1"></label>
  <div data-bed hidden style="padding:0 14px">
  <label>Width <span data-metres></span><input type="range" min="1" max="10" step=".25"></label>
  <label>Depth <span data-metres></span><input type="range" min="1" max="10" step=".25"></label></div>
  <div data-fabric style="display:none;align-items:center;gap:5px;margin:8px 14px">Colors
   <input type="color" aria-label="Main color" style="width:42px">
   <input type="color" aria-label="Trim or second color" style="width:42px">
   <input type="color" aria-label="Third color" style="width:42px">
  </div>
  <div data-defense hidden style="margin:8px 14px">
   <button data-action="face">Flip side</button> <button data-action="corners">Corner towers</button>
   <button data-action="keep" style="margin-top:6px">Gate style</button>
   <button data-action="detach" style="margin-top:6px">Remove tower</button>
   <div data-fort-help style="font-size:12px;margin-top:6px"></div>
  </div>
  <div data-line-tools hidden style="margin:10px 14px">
   <button data-action="vertices">Vertices · V</button> <button data-action="loop">Close loop</button>
   <button data-action="gate" style="margin-top:6px">Gate</button>
   <div data-gate-help hidden style="font-size:13px;margin-top:8px;color:#34584e">Click a section to place or move its gate. Click the gate to remove it.</div>
   <button data-action="removePoint" style="margin-top:6px" hidden>Remove vertex</button>
  </div>
  <footer><button data-action="copy">Duplicate</button><button data-action="delete">Delete</button></footer>`;
  doc.body.append(panel);
  const [angle,size]=panel.querySelectorAll('input'),[degrees,percent]=panel.querySelectorAll('output');
  let data=null,selected=null,drag=null,draft=null,base=null,visible=false;
  // A lot owns its decoration coordinates. The Decor layer owns editing
  // for both attached and independent items, including wall attachments.
  function blocked(){
   if(layers.hidden.has('decor'))return layers.solo?'Leave layer isolation to edit decorations.':'Show Decor in Layers first.';
   if(layers.locked.has('decor'))return 'Unlock Decor in Layers first.';
   if(el('nw-display-mode').value==='physical')return 'Choose Artistic or Hybrid to edit decorations.';
   if(layers.solo!=='decor'&&!el('nw-scatter-detail').checked)return 'Enable Vegetation and props in Display first.';
   return null;
  }
  function editable(){return visible&&!blocked();}
  const beds=panel.querySelectorAll('[data-bed] input'),units=panel.querySelectorAll('[data-metres]');
  beds.forEach((input,j)=>{
   input.addEventListener('input',()=>{
    if(!adjustableBed(selected?.r.kind)||drag)return;
    draft={...selected.r,[j?'depth':'size']:+input.value};
    units[j].textContent=input.value+' m';queuePaint();
   });
   input.addEventListener('change',()=>{if(draft)save('edit')});
  });
  const swatches=panel.querySelectorAll('[data-fabric] input');
  swatches.forEach((control,j)=>{
   control.addEventListener('input',()=>{
    if(!selected||drag||!festivalKind(selected.r.kind))return;
    const fabric=festivalColors(selected.r).slice();fabric[j]=control.value;
    draft={...selected.r,fabric};queuePaint();
   });
   control.addEventListener('change',()=>{if(draft)save('edit')});
  });
  const section=panel.querySelector('[data-verge]'),detail=section.querySelector('input'),readout=section.querySelector('output'),inherit=section.querySelector('button');
  function detailLabel(r){
   const n=itemGroundDetail(selected,r);
   detail.value=n;readout.textContent=(r.groundDetail===undefined?'Auto · ':'')+(n?n+'%':'Off');
   inherit.hidden=r.groundDetail===undefined;
   detail.setAttribute('aria-valuetext',readout.textContent);
  }
  detail.oninput=()=>{
   if(!selected||drag)return;
   draft={...selected.r,groundDetail:detail.valueAsNumber};
   detailLabel(draft);queuePaint();
  };
  detail.onchange=()=>{if(draft)save('edit')};
  inherit.onclick=e=>{
   e.stopPropagation();if(!selected||drag)return;
   draft={...selected.r};delete draft.groundDetail;save('edit');
  };
  const forkSlider=panel.querySelector('[data-fork] input'),forkLabel=panel.querySelector('[data-fork] output');
  forkSlider.oninput=()=>{
   if(selected?.r.kind!=='forksign'||drag)return;
   draft={...selected.r,forkAngle:+forkSlider.value};forkLabel.textContent=forkSlider.value+'°';queuePaint();
  };
  forkSlider.onchange=()=>{if(draft&&selected?.r.kind==='forksign')save('edit')};
  const amount=panel.querySelector('[data-wild] input'),amountLabel=panel.querySelector('[data-wild] output');
  amount.addEventListener('input',()=>{
   const key=wildControl(selected?.r.kind);
   if(!key||drag)return;
   draft={...selected.r,[key]:+amount.value};amountLabel.textContent=amount.value+'%';queuePaint();
  });
  amount.addEventListener('change',()=>{if(draft&&wildControl(selected?.r.kind))save('edit')});
  const dailyPicker=panel.querySelector('[data-daily] select');
  dailyPicker.addEventListener('change',()=>{
   if(!selected||!Object.hasOwn(dailyDefs,selected.r.kind)||drag)return;
   draft={...selected.r,variant:+dailyPicker.value};
   if(['dyevat','clothrack','bunting'].includes(draft.kind))delete draft.fabric;
   save('edit');
  });
  const lampPicker=panel.querySelector('[data-lamp] select');
  lampPicker.addEventListener('change',()=>{
   if(!selected||selected.r.kind!=='lantern'||drag)return;
   draft={...selected.r,variant:+lampPicker.value};save('edit');
  });
  let removingTower=false;
  let editing=false,vertex=-1,gating=false,changePoint=null,hoverGate=null;
  function gateTarget(p){
   const pts=lineControls(selected),r=selected.r;
   const q=closestEdge(p,pts,r.closed);
   if(!q||q.d*camera.zoom>Math.max(12,(fortWall(r.kind)?1.1*r.scale:.45)*camera.zoom))return null;
   const a=pts[q.edge],b=pts[(q.edge+1)%pts.length];
   const old=r.gates?.find(g=>g.edge===q.edge);
   const remove=old&&lineDistance(p,gateSpan(a,b,old.t,r.scale*(fortWall(r.kind)?r.keep?3.25:2.26:1)).center)<Math.max(7/camera.zoom,.85*r.scale);
   const gap=gateSpan(a,b,remove?old.t:q.t,r.scale*(fortWall(r.kind)?r.keep?3.25:2.26:1));
   return {gap,remove,edge:q.edge,short:lineDistance(a,b)<(fortWall(r.kind)?r.keep?10.5:5.4:1.4)*r.scale};
  }
  canvas.addEventListener('pointermove',e=>{
   if(!gating||!selected)return;
   const {width,height}=dimensions();
   hoverGate=gateTarget(nwScreenToWorld(local(e),camera,width,height));queuePaint();
  });
  canvas.addEventListener('pointerleave',()=>{if(hoverGate){hoverGate=null;queuePaint();}});
  function placeGate(p){
   const hit=gateTarget(p);
   if(!hit){status('Click directly on the fence or wall.');return;}
   if(hit.short&&!hit.remove){status('Choose a longer section for the gate.');return;}
   const r=selected.r,gates=(r.gates??[]).filter(g=>g.edge!==hit.edge);
   if(!hit.remove)gates.push({edge:hit.edge,t:hit.gap.mid});
   draft=makeLine(r.kind,lineControls(selected),!!r.closed,selected.anchor,r);
   if(!draft)return;
   if(gates.length)draft.gates=gates;else delete draft.gates;
   save('edit');
  }
  const lineButtons=panel.querySelector('[data-line-tools]');
  function syncLine(){
   lineButtons.hidden=!selected||!linearDecor.has(selected.r.kind)||['lantern','bollard','crate','cask','colonnade','gravestone','ridgecamp','bullseye'].includes(selected.r.kind)&&!selected.line;
   const wall=selected&&fortWall(selected.r.kind);
   panel.querySelector('[data-defense]').hidden=!wall;
   if(wall){
    const r=selected.r;
    panel.querySelector('[data-action=corners]').textContent=r.corners?'Corners on':'Corners off';
    panel.querySelector('[data-action=keep]').textContent=r.keep?'Switch to simple gate':'Use gatehouse';
    const remove=panel.querySelector('[data-action=detach]');
    remove.hidden=!r.towers?.length;remove.textContent=removingTower?'Cancel removal':'Remove tower';
    panel.querySelector('[data-fort-help]').textContent=removingTower?'Click an attached tower to remove it.':'Place a tower on the wall to attach it. Turn corners on for a tower at each bend.';
   }
   if(lineButtons.hidden)return;
   const gate=panel.querySelector('[data-action=gate]');
   gate.hidden=isBorder(selected.r.kind);
   gate.textContent=gating?'Cancel gate':selected.r.gates?'Edit gates':'Add gate';
   gate.setAttribute('aria-pressed',String(gating));
   panel.querySelector('[data-gate-help]').hidden=!gating;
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
   gating=false;hoverGate=null;editing=!editing;vertex=-1;syncLine();paint();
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
   drag={start,id:e.pointerId,zoom:camera.zoom,pts,loop,point:vertex,from:mark.plus?null:pts[vertex]};
   canvas.setPointerCapture(e.pointerId);syncLine();paint();return true;
  }

  function close(){
   removingTower=false;gating=false;hoverGate=changePoint=null;editing=false;vertex=-1;const d=drag;drag=selected=draft=base=null;panel.hidden=true;
   if(d&&canvas.hasPointerCapture(d.id))canvas.releasePointerCapture(d.id);
  }
  function select(item){
   selected=item;base=host.view();draft=null;syncLine();
   const r=item.r;
   panel.querySelector('[data-move-key]').textContent=nwPreferenceLabel(editorPreferences.keys.move);
   panel.querySelector('strong').textContent=yardNames[r.kind];
   panel.querySelector('[data-bed]').hidden=!adjustableBed(r.kind);
   if(size.parentElement)size.parentElement.style.display=adjustableBed(r.kind)?'none':'';
   if(adjustableBed(r.kind))beds.forEach((input,j)=>{input.value=j?r.depth:r.size;units[j].textContent=input.value+' m'});
   panel.querySelector('[data-fabric]').style.display=festivalKind(r.kind)?'flex':'none';
   if(festivalKind(r.kind)){
    const colors=festivalColors(r);
    swatches.forEach((input,j)=>{input.hidden=j>=colors.length;if(colors[j])input.value=colors[j]});
   }
   section.hidden=!(item.fence||item.plant||r.kind==='hedge'||r.kind==='ruins'||Object.hasOwn(vergeSizes,r.kind));
   if(!section.hidden)detailLabel(r);
   panel.querySelector('[data-fork]').style.display=r.kind==='forksign'?'grid':'none';
   if(r.kind==='forksign'){forkSlider.value=r.forkAngle??110;forkLabel.textContent=forkSlider.value+'°'}
   const key=wildControl(r.kind);
   panel.querySelector('[data-wild]').style.display=key?'grid':'none';
   if(key){
    panel.querySelector('[data-wild-name]').textContent=key==='density'?'Density':'Deterioration';
    amount.value=r[key]??(key==='density'?55:45);amountLabel.textContent=amount.value+'%';
   }
   const daily=Object.hasOwn(dailyDefs,r.kind);
   panel.querySelector('[data-daily]').style.display=daily?'grid':'none';
   if(daily){
    dailyPicker.innerHTML=dailyDefs[r.kind][3].map((label,i)=>'<option value="'+i+'">'+label+'</option>').join('');
    dailyPicker.value=String(r.variant??0);
   }
   panel.querySelector('[data-lamp]').hidden=r.kind!=='lantern';
   if(r.kind==='lantern'){
    lampPicker.value=String(r.variant??0);
    panel.querySelector('[data-action=flipLamp]').hidden=!item.line||r.variant===1;
   }
   angle.value=((r.turn+540)%360)-180;size.value=r.scale*100;
   degrees.textContent=angle.value+'°';percent.textContent=size.value+'%';
  }
  function findItem(id,index,source){
   // Moving an automatic item may reorder the survey. Never select its old
   // neighbour if the edited source is absent from the new frame.
   if(source!==undefined)index=data?.lots.get(id)?.origins?.findIndex(o=>o?.source===source)??-1;
   if(index>=0)return data?.items.find(o=>o.parcelId===id&&o.index===index);
  }
  function save(action){
   if(!selected||!editable()||host.view()!==base||gesture||review||appearanceEditor?.draftActive){close();paint();return;}
   const {parcelId:id,index,r}=selected;
   const lot=data.lots.get(id),rows=lot.rows.slice();
   if(action==='delete')rows.splice(index,1);
   else if(action==='copy'){
    const offset=Math.min(3,Math.max(1,r.size*r.scale*.6));
    rows.push({...r,x:r.x+(r.x>0?-offset:offset),y:r.y+(r.y>0?-.7:.7)});
   }else{
    if(!draft||JSON.stringify(draft)===JSON.stringify(r)){draft=null;paint();return;}
    rows[index]=draft;
    if(changePoint&&!joinedRows(lot,id,rows,index,draft,changePoint)){
     draft=null;status('Leave space between connected corners.');paint();return;
    }
   }
   const before=base,keep=editing&&action==='edit',point=vertex;
   close();
   try{
    const result=yardTransaction(before,id,lot,rows,action,index);
    if(result.error){status(result.error);paint();return;}
    previewEditorRequest({operation:'canvas-appearance-edit',expectedRevision:before.revision,text:JSON.stringify(result.state)});
    const scopes=review?.appearance?.changedScopes;
    if(!review||scopes?.length!==1||scopes[0]!==yardScope(id)||review.effects.length||!host.isReviewCurrent(review))return;
    commitReview([]);
    if(host.view()===before)return;
    paint();
    const item=findItem(id,result.index,result.source);
    if(item){editing=keep;vertex=keep?point:-1;select(item);}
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
   if(action==='detach'&&selected&&fortWall(selected.r.kind)){
    removingTower=!removingTower;editing=gating=false;syncLine();paint();return;
   }
   removingTower=false;
   if(['face','keep','corners'].includes(action)&&selected&&fortWall(selected.r.kind)){
    const key=action==='face'?'flip':action;
    draft={...selected.r,[key]:!selected.r[key]};
    if(!fortFit(draft,selected.points)){draft=null;status('Choose a longer wall or move the tower away from the gate.');return}
    save('edit');return;
   }
   if(action==='gate'){
    editing=false;vertex=-1;gating=!gating;hoverGate=null;syncLine();paint();return;
   }
   gating=false;hoverGate=null;
   if(action==='flipLamp'&&selected?.line&&selected.r.kind==='lantern'){
    vertex=-1;
    const pts=selected.points.slice().reverse();
    if(selected.r.closed)pts.unshift(pts.pop());
    reshape(pts,selected.r.closed);return;
   }
   if(action==='vertices')return toggleEdit();
   if(action==='removePoint')return removePoint();
   if(action==='loop'){vertex=-1;reshape(lineControls(selected),!selected.r.closed);return;}
   if(action==='close'){close();paint();}else if(action)save(action);
  });
  win.addEventListener('keydown',e=>{
   if(!selected||panel.hidden&&!drag||doc.querySelector('dialog[open]')||!(panel.contains(e.target)||e.target===canvas||e.target===doc.body))return;
   const key=e.key.toLowerCase();
   if(linearDecor.has(selected.r.kind)&&(!['lantern','bollard','crate','cask','colonnade','gravestone','ridgecamp','bullseye'].includes(selected.r.kind)||selected.line)&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&
     (key==='v'||editing&&['delete','backspace','escape'].includes(key))){
    e.preventDefault();e.stopImmediatePropagation();
    if(e.repeat)return;
    if(key==='escape'&&drag){drag=null;draft=null;vertex=-1;syncLine();paint();}
    else if(key==='v'||key==='escape')toggleEdit();else removePoint();
    return;
   }
   if(key==='escape'||key==='delete'||key==='d'&&(e.ctrlKey||e.metaKey)){
    e.preventDefault();e.stopImmediatePropagation();
    if(key==='escape'){close();paint();}else if(!drag&&!e.repeat)save(key==='delete'?'delete':'copy');
   }
  },true);
  function hit(i,p){
   const points=lineEdges(i.points,i.r.closed),{r,x,y}=i,dx=p.x-x,dy=p.y-y,tol=4/camera.zoom;
   if(flagKind(r.kind)){
    const a=r.turn*Math.PI/180,u=dx*Math.cos(a)+dy*Math.sin(a),b=dx*Math.sin(a)-dy*Math.cos(a);
    return u>=-.12*r.scale-tol&&u<=2.12*r.scale+tol&&b>=-.32*r.scale-tol&&b<=(r.kind==='pennant'?.42:.72)*r.scale+tol;
   }
   if(i.line&&wildLine(r.kind))return closestEdge(p,i.points,r.closed).d<=.59*r.scale+tol;
   if(i.line&&fortWall(r.kind)){
    return closestEdge(p,i.points,r.closed).d<=1.1*r.scale+tol||fortSites(r,i.points).some(s=>lineDistance(p,s.p)<=2.5*r.scale+tol)||r.keep&&r.gates?.some(g=>lineDistance(p,fortGate(i.points[g.edge],i.points[(g.edge+1)%i.points.length],g,r).center)<5.3*r.scale+tol);
   }
   if(i.line&&cargoLine(r.kind)){
    let found=false;
    cargoSteps(r.kind,i.points,r.closed,r.scale,(q,t,d)=>{
     const x=p.x-q.x,y=p.y-q.y,a=t*Math.PI/180,u=Math.cos(a),v=Math.sin(a);
     if(r.kind==='cask'?Math.hypot(x,y)<=d*r.scale/2+tol:Math.abs(x*u+y*v)<=d*r.scale/2+tol&&Math.abs(y*u-x*v)<=streetSizes[r.kind][1]*r.scale/2+tol)found=true;
    });
    return found;
   }
   if(i.line&&r.kind==='bollard'){
    let found=false;
    walkLanterns(i.points,r.closed,r.scale,q=>{if(lineDistance(q,p)<=.25*r.scale+tol)found=true},1.85);
    return found;
   }
   if(r.kind==='lantern'&&!i.line)return lampHit(p,i,r.turn,r.scale,r.variant,tol);
   if(i.line&&r.kind==='lantern'){
    let found=false;
    walkLanterns(i.points,r.closed,r.scale,(q,t)=>{if(!found&&lampHit(p,q,t,r.scale,r.variant,tol))found=true});
    return found;
   }
   if(i.plant)return Math.hypot(dx,dy)<=i.plant.radius+tol;
   if(!points.length){
    const a=r.turn*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    return Math.abs(dx*c+dy*s)<=r.size*r.scale/2+tol&&Math.abs(dy*c-dx*s)<=(i.life?farmDepth(r):r.size)*r.scale/2+tol;
   }
   for(let j=1;j<(i.fence?2:points.length);j++){
    const a=points[j-1],b=points[j],u=b.x-a.x,v=b.y-a.y;
    const t=Math.max(0,Math.min(1,((p.x-a.x)*u+(p.y-a.y)*v)/(u*u+v*v||1)));
    if(Math.hypot(p.x-a.x-t*u,p.y-a.y-t*v)<=(i.fence ? .2:(r.kind==='orchardrow'?1.54:r.kind==='bunting'?1:.48)*r.scale)+tol)return true;
   }
   return i.fence&&points.slice(2).some(q=>Math.hypot(q.x-p.x,q.y-p.y)<.33+tol);
  }
  // Releasing Move before the mouse discards the preview. Explicit vertex
  // edits use their own handles and do not require the translation key.
  function cancelTranslation(){
   if(!drag||drag.pts)return;
   const {id}=drag;drag=draft=null;
   if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
   paint();
  }
  win.addEventListener('keyup',e=>{
   if(e.key.toLowerCase()===editorPreferences.keys.move)cancelTranslation();
  });
  win.addEventListener('blur',cancelTranslation);
  function sample(e){
   const p=local(e),dx=p.x-drag.start.x,dy=p.y-drag.start.y;
   if(!draft&&Math.hypot(dx,dy)<4)return;
   const r=selected.r;
   if(drag.pts){
    const pts=drag.pts.slice(),q=pts[drag.point];
    const target={x:q.x+dx/drag.zoom,y:q.y-dy/drag.zoom};
    const snap=lineSnap(data.items,target,camera.zoom,selected);
    pts[drag.point]=snap?.point??target;
    draft=makeLine(r.kind,pts,drag.loop,selected.anchor,r);
   }else draft={...r,x:r.x+dx/drag.zoom,y:r.y-dy/drag.zoom};
   queuePaint();
  }
  for(const type of ['pointermove','pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{
   if(!drag||drag.id!==e.pointerId)return;
   e.stopImmediatePropagation();
   if(!drag.pts&&!moveKey){cancelTranslation();return;}
   if(type==='pointermove'){sample(e);return;}
   if(type==='pointerup')sample(e);else draft=null;
   const pointDrag=!!drag.pts;
   changePoint=drag.pts&&draft?{from:drag.from,index:drag.point}:null;
   drag=null;
   // A plain click already opened the item and drew its outline on press.
   if(draft)save('edit');else if(pointDrag||type!=='pointerup')paint();
   changePoint=null;
  },true);
  canvas.addEventListener('pointerdown',e=>{
   if(selected&&!drag&&(e.button===2||e.ctrlKey||e.altKey||e.shiftKey||e.metaKey)){close();queuePaint();}
  },true);
  canvas.addEventListener('dblclick',e=>{if(selected)e.stopImmediatePropagation();},true);
  return {
   blocked,
   fortSnap:p=>editable()?fortSnap(data.items,p,camera.zoom):null,
   snap:p=>editable()?lineSnap(data.items,p,camera.zoom):null,
   dismiss:close,
   lot:id=>editable()?data.lots.get(id):null,
   reveal(id,index,source){
    if(!editable())return;
    const item=findItem(id,index,source);
    if(item)select(item);
   },
   begin(view){
    visible=false;
    if(selected&&(blocked()||view!==base||review||roadDraft||landDraft||stampDraft||insertionDraft||bridgePick||surveyMode!=='off'||selectedId||vertexMode()!=='off'))close();
   },
   frame(model){
    visible=true;data=model;
    if(!selected)return model.items;
    const at=model.items.findIndex(o=>o.index===selected.index&&o.parcelId===selected.parcelId);
    if(at<0){close();return model.items;}
    selected=model.items[at];
    if(!draft)return model.items;
    const items=model.items.slice();items[at]=yardObject(selected.parcelId,selected.anchor,draft,selected.index);
    if(selected.surveyIndex!==undefined)items[at].surveyIndex=selected.surveyIndex;
    if(drag?.from){
     const target=items[at].points[drag.point];
     for(let j=0;j<items.length;j++){
      const other=items[j];
      if(j!==at&&other.line&&other.parcelId===selected.parcelId&&other.points.some(p=>lineDistance(p,drag.from)<1e-6))
       items[j]={...other,points:other.points.map(p=>lineDistance(p,drag.from)<1e-6?target:p)};
     }
    }
    return items;
   },
   down(e,start){
    if(!editable()||e.button!==0||review||bridgePick||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||vertexMode()!=='off'||el('nw-kind').value!=='auto')return false;
    const {width,height}=dimensions(),p=nwScreenToWorld(start,camera,width,height);
    if(removingTower&&selected){
     const r=selected.r,site=fortSites(r,selected.points).find(s=>!s.auto&&lineDistance(p,s.p)<=2.6*r.scale);
     if(site){draft={...r,towers:r.towers.filter(t=>t.edge!==site.edge||t.t!==site.t)};if(!draft.towers.length)delete draft.towers;save('edit')}
     return true;
    }
    if(gating&&selected){placeGate(p);return true;}
    if(grabVertex(e,start))return true;
    // A visible, selectable roof or nameplate is drawn above its yard.
    // Keep gate/vertex tools first and leave the final choice to release.
    if(data.items.length&&workbench.active()==='select'&&!moveKey){
     try{
      if(selectionHits(start)[0]?.kind==='building'){close();return false;}
     }catch(error){
      if(!(error instanceof NwDiagnosticError))throw error;
      close();return false;
     }
    }
    // At small scales use a tight radius on individual trees. Preserve
    // the original low-zoom behavior for other decorations.
    const eligible=i=>camera.zoom>=.65||['oak','spruce','shrub','apple','pear','birch','cherry','cypress'].includes(i.r.kind);
    let item=data.items.findLast(i=>eligible(i)&&hit(i,p));
    if(item&&(item.plant||Object.hasOwn(gardenSizes,item.r.kind))){
     // Prefer the nearest plant centre where neighbouring crowns overlap.
     let distance=lineDistance(item,p);
     for(const candidate of data.items){
      if(!eligible(candidate)||!candidate.plant&&!Object.hasOwn(gardenSizes,candidate.r.kind))continue;
      const d=lineDistance(candidate,p);
      if(d<distance&&hit(candidate,p)){item=candidate;distance=d;}
     }
    }
    if(!item){close();return false;}
    if(selectedId||selectedIds.length)inspect(null);
    if(selected!==item)editing=false;
    vertex=-1;
    select(item);
    // Select on press. Normal drags pan without picking through the item
    // on release. Only a press with Move held can start a translation.
    if(moveKey)drag={start,id:e.pointerId,zoom:camera.zoom};
    else gesture={id:e.pointerId,start,base,camera:{...camera},panOnly:true,moved:false};
    canvas.setPointerCapture(e.pointerId);
    paint();return true;
   },
   busy:()=>!!(selected||draft||drag),
   // Movement can carry the selected record if no yard edit is active.
   // begin() already discards selection on a host or tool transition.
   motionModel:()=>selected&&!draft&&!drag&&base===host.view()?data:null,
   hasDraft:()=>!!draft,
   model:()=>visible?data:null,
   finish(){
    if(!visible){close();return;}
    if(!selected)return;
    const {width,height}=dimensions(),rect=canvas.getBoundingClientRect(),z=camera.zoom;
    const item=draft?yardObject(selected.parcelId,selected.anchor,draft,selected.index):selected;
    const x=width/2+(item.x-camera.x)*z,y=height/2-(item.y-camera.y)*z;
    const r=item.r,rad=Math.max(7,z*r.size*r.scale*(item.plant?1:.5));
    ctx.save();ctx.translate(x,y);ctx.lineCap='round';ctx.lineJoin='round';
    ctx.beginPath();
    if(flagKind(r.kind)){
     const u=z*r.scale;ctx.rotate(-r.turn*Math.PI/180);ctx.rect(-.12*u-3,-.32*u-3,2.26*u+6,streetSizes[r.kind][1]*u+6);
    }else if(r.kind==='lantern'&&!item.line){
     const {x0,x1,half}=lampBounds(r.variant),u=z*r.scale;
     ctx.rotate(-r.turn*Math.PI/180);ctx.rect(x0*u-4,-half*u-4,(x1-x0)*u+8,2*half*u+8);
    }else if(item.plant)ctx.arc(0,0,rad+3,0,Math.PI*2);
    else if(item.points.length){
     for(const p of lineEdges(item.points.slice(0,item.fence?2:undefined),item.r.closed))ctx.lineTo((p.x-item.x)*z,(item.y-p.y)*z);
    }else{ctx.rotate(-r.turn*Math.PI/180);const half=item.life?rad*farmDepth(r)/r.size:rad;ctx.rect(-rad-3,-half-3,2*rad+6,2*half+6);}
    ctx.strokeStyle='#fff9e8';ctx.lineWidth=4;ctx.stroke();ctx.strokeStyle='#107772';ctx.lineWidth=2;ctx.stroke();ctx.restore();
    if(gating&&hoverGate){
     const {gap,remove,short}=hoverGate;
     ctx.save();ctx.globalAlpha=.9;
     if(fortWall(r.kind)){
      const a=nwWorldToScreen(gap.center,camera,width,height);
      streetPaint(ctx,r.keep?'gatehouse':'portcullis',r.keep?r.variant:r.kind==='stockade'?2:0,a.x,a.y,camera.zoom*r.scale,Math.atan2(gap.b.y-gap.a.y,gap.b.x-gap.a.x)*180/Math.PI);
     }else paintGate(ctx,gap,{width,height,camera},r.kind==='stone');
     const q=nwWorldToScreen(gap.center,camera,width,height);
     ctx.beginPath();ctx.arc(q.x,q.y-16,9,0,Math.PI*2);
     ctx.fillStyle=remove||short?'#9e422d':'#11695f';ctx.fill();
     ctx.fillStyle='#fff';ctx.font='bold 16px sans-serif';ctx.textAlign='center';ctx.fillText(remove?'−':short?'×':'+',q.x,q.y-11);
     ctx.restore();
    }
    if(editing)paintDecorHandles(ctx,decorHandles(lineControls(item),item.r.closed,{camera,width,height}),vertex,true);
    panel.hidden=!editing&&(!!draft&&!!drag||!item.line&&(x<0||x>width||y<0||y>height));
    if(panel.hidden||draft)return;
    const w=panel.offsetWidth,h=panel.offsetHeight,right=rect.left+x+rad+18;
    panel.style.left=Math.max(6,Math.min(win.innerWidth-w-6,right+w<win.innerWidth?right:rect.left+x-rad-w-18))+'px';
    panel.style.top=Math.max(6,Math.min(win.innerHeight-h-6,rect.top+y-h/2))+'px';
   }
  };
 })();
