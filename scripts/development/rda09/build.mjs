import {html as previous} from '../rda08/build.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
let html=previous;
function patch(a,b){
 assert.equal(html.split(a).length,2,a);
 html=html.replace(a,()=>b);
}
const src=k=>readFileSync(new URL('./'+k+'.js',import.meta.url),'utf8');
patch('const dailyDefs={...civicDefs,',src('defs')+src('wall')+'\nconst dailyDefs={...civicDefs,...fortDefs,');
patch(' if(Object.hasOwn(royalDefs,k)){',src('paint')+' if(Object.hasOwn(royalDefs,k)){');
patch(" ['Fences',["," ['Fences',[\n  ...defenses.map(k=>[k,dailyDefs[k][0],dailyDefs[k][4]]),");
patch('filter(([k])=>!farmPlants.includes(k))','filter(([k])=>!farmPlants.includes(k)&&!defenses.includes(k))');
patch('const decorAliases={',`const decorAliases={...Object.fromEntries(Object.keys(fortDefs).map((k,i)=>[k,'military fortifications '+(i<9?'castle defense outpost':i<14?'field camp':'training yard')])) ,`);
patch('const festivalKind=k=>','const festivalKind=k=>heraldic(k)||');
patch(" if(r.fabric)return r.fabric;", " if(r.fabric)return r.fabric;\n if(heraldic(r.kind))return ['#982f31','#f5dfaf','#d9a641'];");
patch("const linearDecor=new Set([","const linearDecor=new Set(['curtain','stockade','ridgecamp','bullseye',");
patch("const cargoLine=k=>","const cargoLine=k=>fortRow(k)||");
patch("kind==='colonnade'?2.82","kind==='ridgecamp'?4.65:kind==='bullseye'?2.74:kind==='colonnade'?2.82");
html=html.replaceAll("['lantern','bollard','crate','cask','colonnade','gravestone']","['lantern','bollard','crate','cask','colonnade','gravestone','ridgecamp','bullseye']");
patch(" if(farmLine(kind))return {...r"," if(fortWall(kind)||farmLine(kind))return {...r");
patch(' if(farmLine(kind)){decorDraw',' if(fortWall(kind)||farmLine(kind)){decorDraw');
patch("if(linear&&(cargoLine(kind)", "if(linear&&(fortWall(kind)||cargoLine(kind)");
patch("  if(farmLine(kind))controls", "  if(fortWall(kind)||farmLine(kind))controls");
patch("button('Draw '+farmDefs[kind][0]","button('Draw '+dailyDefs[kind][0]");
patch("variant=kind==='lantern'?0:1,fabric){","variant=kind==='lantern'?0:1,fabric,wall){");
patch(" if(farmLine(kind))return farmRow", " if(fortWall(kind))return paintFort(ctx,points,wall??{kind,scale,closed:loop,variant,gates},view);\n if(farmLine(kind))return farmRow");
patch("i.r.gates,i.r.variant,i.r.fabric);","i.r.gates,i.r.variant,i.r.fabric,i.r);");
patch("item.r.gates,item.r.variant,item.r.fabric);","item.r.gates,item.r.variant,item.r.fabric,item.r);");
patch(' depth:yardNumber(1,10),',` flip:{type:'boolean'},corners:{type:'boolean'},keep:{type:'boolean'},
 towers:{type:'array',maxItems:lineLimit,items:{type:'object',additionalProperties:false,required:['edge','t','variant','kind'],properties:{edge:yardNumber(0,lineLimit-1),t:yardNumber(0,1),variant:yardNumber(0,2),kind:{type:'string',enum:['turret','bastion','lookout']}}}},
 depth:yardNumber(1,10),`);
patch("  if(!gateOK(o))",`  if(fortWall(o.kind)){
   if(!Object.hasOwn(o,'closed')||o.towers?.some(t=>!Number.isInteger(t.edge)||t.edge>=n-(o.closed?0:1)||!Number.isInteger(t.variant)))nwCanvasFail('Check the wall and tower locations.');
  }else if(['flip','corners','keep','towers'].some(key=>Object.hasOwn(o,key)))nwCanvasFail('Only defensive walls support these options.');
  if(!gateOK(o))`);
patch("   if(!validLine(o))nwCanvasFail", "   if(fortWall(o.kind)&&validLine(o)&&!fortFit(o,o.points.map(p=>({x:p.x*o.scale,y:p.y*o.scale}))))nwCanvasFail('Leave more room between towers and gates.');\n   if(!validLine(o))nwCanvasFail");
patch(" if(cargoLine(kind)||farmLine(kind)||kind==='bunting'", " if(fortWall(kind)||cargoLine(kind)||farmLine(kind)||kind==='bunting'");
patch(" return validLine(r)&&gateOK(r)?r:null;",` if(fortWall(kind)){
  for(const key of ['flip','corners','keep'])if(prior[key])r[key]=true;
  if(prior.towers?.length){
   const old=yardObject('',anchor,prior,0).points;
   r.towers=prior.towers.map(t=>{
    if(pts.length===old.length&&t.edge<pts.length-(closed?0:1))return t;
    const hit=closestEdge(lineLerp(old[t.edge],old[(t.edge+1)%old.length],t.t),pts,closed);
    return {...t,edge:hit.edge,t:hit.t};
   });
  }
  if(!fortFit(r,pts))return null;
 }
 return validLine(r)&&gateOK(r)?r:null;`);
patch('gate.t,r.scale);','gate.t,r.scale*(fortWall(r.kind)?r.keep?3.25:2.26:1));');
patch('g.t,scale).center;','g.t,scale*(fortWall(kind)?prior.keep?3.25:2.26:1)).center;');
patch('old.t,r.scale).center','old.t,r.scale*(fortWall(r.kind)?r.keep?3.25:2.26:1)).center');
patch('remove?old.t:q.t,r.scale);','remove?old.t:q.t,r.scale*(fortWall(r.kind)?r.keep?3.25:2.26:1));');
patch("short:lineDistance(a,b)<1.4*r.scale","short:lineDistance(a,b)<(fortWall(r.kind)?r.keep?10.5:5.4:1.4)*r.scale");
patch("if(!q||q.d*camera.zoom>Math.max(12,.45*camera.zoom))","if(!q||q.d*camera.zoom>Math.max(12,(fortWall(r.kind)?1.1*r.scale:.45)*camera.zoom))");
patch("     paintGate(ctx,gap,{width,height,camera},r.kind==='stone');",`     if(fortWall(r.kind)){
      const a=nwWorldToScreen(gap.center,camera,width,height);
      streetPaint(ctx,r.keep?'gatehouse':'portcullis',r.keep?r.variant:r.kind==='stockade'?2:0,a.x,a.y,camera.zoom*r.scale,Math.atan2(gap.b.y-gap.a.y,gap.b.x-gap.a.x)*180/Math.PI);
     }else paintGate(ctx,gap,{width,height,camera},r.kind==='stone');`);
patch('  <div data-line-tools hidden',`  <div data-defense hidden style="margin:8px 14px">
   <button data-action="face">Flip side</button> <button data-action="corners">Corner towers</button>
   <button data-action="keep" style="margin-top:6px">Gate style</button>
   <button data-action="detach" style="margin-top:6px">Remove tower</button>
   <div data-fort-help style="font-size:12px;margin-top:6px"></div>
  </div>
  <div data-line-tools hidden`);
patch("  let editing=false,vertex=-1,gating=false", "  let removingTower=false;\n  let editing=false,vertex=-1,gating=false");
patch("   if(lineButtons.hidden)return;",`   const wall=selected&&fortWall(selected.r.kind);
   panel.querySelector('[data-defense]').hidden=!wall;
   if(wall){
    const r=selected.r;
    panel.querySelector('[data-action=corners]').textContent=r.corners?'Corners on':'Corners off';
    panel.querySelector('[data-action=keep]').textContent=r.keep?'Switch to simple gate':'Use gatehouse';
    const remove=panel.querySelector('[data-action=detach]');
    remove.hidden=!r.towers?.length;remove.textContent=removingTower?'Cancel removal':'Remove tower';
    panel.querySelector('[data-fort-help]').textContent=removingTower?'Click an attached tower to remove it.':'Place a tower on the wall to attach it. Turn corners on for a tower at each bend.';
   }
   if(lineButtons.hidden)return;`);
patch('   gating=false;hoverGate=changePoint=null;', '   removingTower=false;gating=false;hoverGate=changePoint=null;');
patch("   if(action==='gate'){",`   if(action==='detach'&&selected&&fortWall(selected.r.kind)){
    removingTower=!removingTower;editing=gating=false;syncLine();paint();return;
   }
   removingTower=false;
   if(['face','keep','corners'].includes(action)&&selected&&fortWall(selected.r.kind)){
    const key=action==='face'?'flip':action;
    draft={...selected.r,[key]:!selected.r[key]};
    if(!fortFit(draft,selected.points)){draft=null;status('Choose a longer wall or move the tower away from the gate.');return}
    save('edit');return;
   }
   if(action==='gate'){`);
patch("    if(gating&&selected){placeGate(p);return true;}",`    if(removingTower&&selected){
     const r=selected.r,site=fortSites(r,selected.points).find(s=>!s.auto&&lineDistance(p,s.p)<=2.6*r.scale);
     if(site){draft={...r,towers:r.towers.filter(t=>t.edge!==site.edge||t.t!==site.t)};if(!draft.towers.length)delete draft.towers;save('edit')}
     return true;
    }
    if(gating&&selected){placeGate(p);return true;}`);
patch("   if(i.line&&cargoLine(r.kind)){",`   if(i.line&&fortWall(r.kind)){
    return closestEdge(p,i.points,r.closed).d<=1.1*r.scale+tol||fortSites(r,i.points).some(s=>lineDistance(p,s.p)<=2.5*r.scale+tol)||r.keep&&r.gates?.some(g=>lineDistance(p,fortGate(i.points[g.edge],i.points[(g.edge+1)%i.points.length],g,r).center)<5.3*r.scale+tol);
   }
   if(i.line&&cargoLine(r.kind)){`);
patch('   snap:(p)=>visible?',`   fortSnap:p=>visible?fortSnap(data.items.filter(i=>i.parcelId===freeYard||!layers.locked.has('parcel')&&!layers.hidden.has('parcel')),p,camera.zoom):null,
   snap:(p)=>visible?`);
patch("   const area=decorParcel(tool.base.plan,point);",`   const link=fortTower(tool.kind)&&yardUI.fortSnap(point);
   if(link){
    const {item:wall,edge,t,turn,point:p}=link,id=wall.parcelId,rows=yardUI.lot(id).rows;
    const tower={edge,t,kind:tool.kind,variant:tool.style};
    const next={...wall.r,towers:[...(wall.r.towers??[]),tower]};
    if(next.towers.length>lineLimit||!fortFit(next,wall.points))return {error:'Leave space between towers and gates.'};
    const r=styledDecoration(tool.kind,p.x-wall.anchor.x,p.y-wall.anchor.y,turn,tool.style);
    r.scale=wall.r.scale;
    return {id,rows,r,item:yardObject(id,wall.anchor,r,rows.length),next,wallIndex:wall.index};
   }
   const area=decorParcel(tool.base.plan,point);`);
patch("    ctx.translate(at.x,at.y);ctx.rotate(-r.turn", "    const pos=sample.next?nwWorldToScreen(item,camera,width,height):at;ctx.translate(pos.x,pos.y);ctx.rotate(-r.turn");
patch("sample.error||(sample.area?'Attached to parcel':'Independent decoration')","sample.error||(sample.next?'Attach to wall':sample.area?'Attached to parcel':'Independent decoration')");
patch("   const state=yardUpdate(before,id,[...rows,r]);","   const state=yardUpdate(before,id,sample.next?rows.map((row,i)=>i===sample.wallIndex?sample.next:row):[...rows,r]);");
patch("}else yardUI.reveal(id,rows.length);","}else yardUI.reveal(id,sample.wallIndex??rows.length);");
export {html};
if(import.meta.url===pathToFileURL(process.argv[1]).href)writeFileSync(process.argv[2],html);
