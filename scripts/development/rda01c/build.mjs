import {html as previous} from '../rda01b/build.mjs';
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
let html=previous;
function patch(a,b){
 assert.equal(html.split(a).length,2,a);
 html=html.replace(a,()=>b);
}
import {readFileSync} from 'node:fs';
const source=name=>readFileSync(new URL('./'+name+'.js',import.meta.url),'utf8');
patch('const linearDecor=',source('join')+'\nconst linearDecor=');
patch(" closed:{type:'boolean'},points:",` gates:{type:'array',maxItems:lineLimit,items:{type:'object',additionalProperties:false,required:['edge','t'],properties:{edge:yardNumber(0,lineLimit-1),t:yardNumber(0,1)}}},
 closed:{type:'boolean'},points:`);
patch('  const n=o.points.length;\n  if(Object.hasOwn(o,\'closed\'))',`  const n=o.points.length;
  if(!gateOK(o))nwCanvasFail('Invalid gate position.');
  if(Object.hasOwn(o,'closed'))`);
patch(' return validLine(r)?r:null;',` if(prior.gates){
  if(pts.length===prior.points.length){
   const gates=prior.gates.filter(g=>g.edge<pts.length-(closed?0:1));
   if(gates.length)r.gates=gates;
  }else{
   const old=yardObject('',anchor,prior,0).points;
   r.gates=prior.gates.map(g=>{
    const p=gateSpan(old[g.edge],old[(g.edge+1)%old.length],g.t,scale).center;
    const q=closestEdge(p,pts,closed);
    return {edge:q.edge,t:Math.max(.001,Math.min(.999,q.t))};
   });
  }
 }
 return validLine(r)&&gateOK(r)?r:null;`);
patch('i.r.closed,view,i.r.scale);','i.r.closed,view,i.r.scale,i.r.gates);');
patch('function paintDecorLine(ctx,kind,points,loop,view,scale=1){',`function paintDecorLine(ctx,kind,points,loop,view,scale=1,gates=[]){`);
patch('   fences.push({a,b,style:kind,leaves});continue;',`   const gate=gates.find(g=>g.edge===j-1);
   if(gate){
    const gap=gateSpan(a,b,gate.t,scale);
    fences.push({a,b:gap.a,style:kind},{a:gap.b,b,style:kind});
   }else fences.push({a,b,style:kind,leaves});
   continue;`);
patch(' if(fences.length)drawParcelFences(ctx,fences,view);',` if(fences.length)drawParcelFences(ctx,fences,view);
 for(const g of gates)paintGate(ctx,gateSpan(points[g.edge],points[(g.edge+1)%points.length],g.t,scale),view,kind==='stone');`);
patch('   dismiss:close,\n   lot:',`   snap:(p)=>visible?lineSnap(data.items,p,camera.zoom):null,
   dismiss:close,
   lot:`);
patch('point=nwScreenToWorld(p,camera,width,height),points=tool.path;',`raw=nwScreenToWorld(p,camera,width,height),points=tool.path;
   const closing=points.length>2&&lineDistance(raw,points[0])*camera.zoom<=10;
   const snap=closing?null:yardUI.snap(raw),point=closing?points[0]:snap?.point??raw;`);
patch('return {area,error,loop,path,near};','return {area,error,loop,path,near,snap};');
patch('s.loop?0:-1,false);','s.loop?0:s.snap?path.length-1:-1,false);');
patch("s.loop?'Click to close loop':s.area?", "s.loop?'Click to close loop':s.snap?'Snapped · '+(s.area?'Parcel':'Independent'):s.area?");
patch('   commitDecoration({id,r,rows:lot.rows},false);',`   const rows=joinedRows(lot,id,lot.rows.slice(),lot.rows.length,r);
   if(!rows){status('Move the join farther from the corner.');return;}
   commitDecoration({id,r,rows},false);`);
patch('   <button data-action="removePoint"',`   <button data-action="gate" style="margin-top:6px">Gate</button>
   <div data-gate-help hidden style="font-size:13px;margin-top:8px;color:#34584e">Click a section to place or move its gate. Click the gate to remove it.</div>
   <button data-action="removePoint"`);
patch('  let editing=false,vertex=-1;',`  let editing=false,vertex=-1,gating=false,changePoint=null,hoverGate=null;
  function gateTarget(p){
   const pts=lineControls(selected),r=selected.r;
   const q=closestEdge(p,pts,r.closed);
   if(!q||q.d*camera.zoom>Math.max(12,.45*camera.zoom))return null;
   const a=pts[q.edge],b=pts[(q.edge+1)%pts.length];
   const old=r.gates?.find(g=>g.edge===q.edge);
   const remove=old&&lineDistance(p,gateSpan(a,b,old.t,r.scale).center)<Math.max(7/camera.zoom,.85*r.scale);
   const gap=gateSpan(a,b,remove?old.t:q.t,r.scale);
   return {gap,remove,edge:q.edge,short:lineDistance(a,b)<1.4*r.scale};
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
  }`);
patch('   const count=lineControls(selected).length;',`   const gate=panel.querySelector('[data-action=gate]');
   gate.hidden=isBorder(selected.r.kind);
   gate.textContent=gating?'Cancel gate':selected.r.gates?'Edit gates':'Add gate';
   gate.setAttribute('aria-pressed',String(gating));
   panel.querySelector('[data-gate-help]').hidden=!gating;
   const count=lineControls(selected).length;`);
patch("   if(action==='vertices')return toggleEdit();",`   if(action==='gate'){
    editing=false;vertex=-1;gating=!gating;hoverGate=null;syncLine();paint();return;
   }
   gating=false;hoverGate=null;
   if(action==='vertices')return toggleEdit();`);
patch('   editing=false;vertex=-1;const d=drag;', '   gating=false;hoverGate=changePoint=null;editing=false;vertex=-1;const d=drag;');
patch('   editing=!editing;vertex=-1;', '   gating=false;hoverGate=null;editing=!editing;vertex=-1;');
patch('    if(grabVertex(e,start))return true;',`    if(gating&&selected){placeGate(p);return true;}
    if(grabVertex(e,start))return true;`);
patch('    if(editing)paintDecorHandles(ctx,',`    if(gating&&hoverGate){
     const {gap,remove,short}=hoverGate;
     ctx.save();ctx.globalAlpha=.9;
     paintGate(ctx,gap,{width,height,camera},r.kind==='stone');
     const q=nwWorldToScreen(gap.center,camera,width,height);
     ctx.beginPath();ctx.arc(q.x,q.y-16,9,0,Math.PI*2);
     ctx.fillStyle=remove||short?'#9e422d':'#11695f';ctx.fill();
     ctx.fillStyle='#fff';ctx.font='bold 16px sans-serif';ctx.textAlign='center';ctx.fillText(remove?'−':short?'×':'+',q.x,q.y-11);
     ctx.restore();
    }
    if(editing)paintDecorHandles(ctx,`);
patch('drag={start,id:e.pointerId,zoom:camera.zoom,pts,loop,point:vertex};',`drag={start,id:e.pointerId,zoom:camera.zoom,pts,loop,point:vertex,from:mark.plus?null:pts[vertex]};`);
patch('    pts[drag.point]={x:q.x+dx/drag.zoom,y:q.y-dy/drag.zoom};',`    const target={x:q.x+dx/drag.zoom,y:q.y-dy/drag.zoom};
    const snap=lineSnap(data.items,target,camera.zoom,selected);
    pts[drag.point]=snap?.point??target;`);
patch("   drag=null;\n   if(draft)save('edit');else paint();",`   changePoint=drag.pts&&draft?{from:drag.from,index:drag.point}:null;
   drag=null;
   if(draft)save('edit');else paint();
   changePoint=null;`);
patch('    rows[index]=draft;\n   }\n   const before=base,state=yardUpdate',`    rows[index]=draft;
    if(changePoint&&!joinedRows(data.lots.get(id),id,rows,index,draft,changePoint)){
     draft=null;status('Leave space between connected corners.');paint();return;
    }
   }
   const before=base,state=yardUpdate`);
patch('    const items=model.items.slice();items[at]=yardObject(selected.parcelId,selected.anchor,draft,selected.index);',`    const items=model.items.slice();items[at]=yardObject(selected.parcelId,selected.anchor,draft,selected.index);
    if(drag?.from){
     const target=items[at].points[drag.point];
     for(let j=0;j<items.length;j++){
      const other=items[j];
      if(j!==at&&other.line&&other.parcelId===selected.parcelId&&other.points.some(p=>lineDistance(p,drag.from)<1e-6))
       items[j]={...other,points:other.points.map(p=>lineDistance(p,drag.from)<1e-6?target:p)};
     }
    }`);
export {html};
if(import.meta.url===pathToFileURL(process.argv[1]).href)writeFileSync(process.argv[2],html);
