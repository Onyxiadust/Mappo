import {html as previous} from '../rda04/build.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
let html=previous;
function patch(a,b){
 assert.equal(html.split(a).length,2,a);
 html=html.replace(a,()=>b);
}
const src=k=>readFileSync(new URL('./'+k+'.js',import.meta.url),'utf8');
patch('const dailyDefs={',src('defs')+src('festival')+'\nconst dailyDefs={...civicDefs,');
patch(" if(Object.hasOwn(dailyDefs,k)){",src('draw')+" if(Object.hasOwn(dailyDefs,k)){");
patch(" if(Object.hasOwn(streetSizes,kind))return streetPaint",` if(flagKind(kind))return drawBanner(c,x,y,turn,z,o.r);
 if(Object.hasOwn(streetSizes,kind))return streetPaint`);
patch(' variant:yardNumber(0,360),size:'," fabric:{type:'array',maxItems:3,items:{type:'string',maxLength:7}},variant:yardNumber(0,360),size:");
patch("  if(!gateOK(o))",`  if(o.fabric&&(!festivalKind(o.kind)||o.fabric.length!==(flagKind(o.kind)?2:3)||o.fabric.some(a=>!/^#[0-9a-fA-F]{6}$/.test(a))))nwCanvasFail('Invalid flag colors.');
  if(o.kind==='bunting'&&!Object.hasOwn(o,'closed'))nwCanvasFail('Bunting needs two or more points.');
  if(!gateOK(o))`);
patch('const linearDecor=new Set([...blooms,',"const linearDecor=new Set(['bunting','bollard',...blooms,");
patch("const isBorder=k=>k==='lantern'", "const isBorder=k=>k==='bunting'||k==='bollard'||k==='lantern'");
patch("function walkLanterns(pts,loop,scale,visit){","function walkLanterns(pts,loop,scale,visit,spacing=5){");
patch('Math.round(length/(5*scale))','Math.round(length/(spacing*scale))');
patch("variant=kind==='lantern'?0:1){","variant=kind==='lantern'?0:1,fabric){");
patch(" if(!points.length||z<.65)return;",` if(!points.length||z<.65)return;
 if(kind==='bunting')return drawGarland(ctx,points,loop,view,scale,variant,fabric);
 if(kind==='bollard'){
  walkLanterns(points,loop,scale,p=>{
   const q=nwWorldToScreen(p,camera,width,height),pad=z*scale;
   if(q.x>=-pad&&q.x<=width+pad&&q.y>=-pad&&q.y<=height+pad)
    streetPaint(ctx,kind,variant,q.x,q.y,pad,0);
  },1.85);
  return;
 }`);
patch(" if(kind==='lantern'&&prior.variant!==undefined)r.variant=prior.variant;",` if(kind==='bunting'||kind==='bollard'){
  r.variant=prior.variant??1;if(prior.fabric)r.fabric=prior.fabric;
 }
 if(kind==='lantern'&&prior.variant!==undefined)r.variant=prior.variant;`);
patch('i.r.scale,i.r.gates,i.r.variant);','i.r.scale,i.r.gates,i.r.variant,i.r.fabric);');
patch('item.r.scale,item.r.gates,item.r.variant);','item.r.scale,item.r.gates,item.r.variant,item.r.fabric);');
patch(' const r=decorRecord(kind,x,y,turn);',` const r=decorRecord(kind,x,y,turn);
 if(kind==='bunting')return {...r,variant:style,closed:false,points:[{x:-2.5,y:0},{x:2.5,y:0}]};`);
patch(' const span=Object.hasOwn(streetSizes,kind)?',` if(flagKind(kind)){
  drawBanner(c.getContext('2d'),width*.16,height*.41,0,78,r);return c;
 }
 if(kind==='bunting'){
  decorDraw(c.getContext('2d'),item,{width,height,camera:{x:0,y:-.45,zoom:40}});
  return c;
 }
 const span=Object.hasOwn(streetSizes,kind)?`);
patch("const decorAliases={",`const decorAliases={eagle:'monument square bird',obelisk:'monument square',memorial:'monument square plaque',royalflag:'festival street flags banner',pennant:'festival street flags',bunting:'festival street string flags',merchant:'market green fruit cloth carts',townwell:'market green village',inlay:'street details decorative paving mosaic',grate:'street details drain cover',bollard:'street details posts bollards',`);
patch("kind==='lantern'?'Draw lantern row':linear?", "kind==='bollard'?'Draw bollard row':kind==='lantern'?'Draw lantern row':linear?");
patch("if(linear&&(kind==='lantern'||!decorStyles", "if(linear&&(kind==='lantern'||kind==='bollard'||kind==='bunting'||!decorStyles");
patch("button(kind==='lantern'?'Place one lantern':blooms","button(kind==='bollard'?'Place one bollard':kind==='lantern'?'Place one lantern':blooms");
patch("  if(kind==='lantern')controls.append",`  if(kind==='bunting'||kind==='bollard')controls.append(button(kind==='bunting'?'Draw bunting':'Draw bollard row',()=>{state.choices[kind]=choice;save();place(detail,choice,true);}));
  if(kind==='lantern')controls.append`);
patch("||selected.r.kind==='lantern'&&!selected.line","||['lantern','bollard'].includes(selected.r.kind)&&!selected.line");
patch("(selected.r.kind!=='lantern'||selected.line)","(!['lantern','bollard'].includes(selected.r.kind)||selected.line)");
patch("   if(r.kind==='lantern'&&!i.line)",`   if(flagKind(r.kind)){
    const a=r.turn*Math.PI/180,u=dx*Math.cos(a)+dy*Math.sin(a),b=dx*Math.sin(a)-dy*Math.cos(a);
    return u>=-.12*r.scale-tol&&u<=2.12*r.scale+tol&&b>=-.32*r.scale-tol&&b<=(r.kind==='pennant'?.42:.72)*r.scale+tol;
   }
   if(i.line&&r.kind==='bollard'){
    let found=false;
    walkLanterns(i.points,r.closed,r.scale,q=>{if(lineDistance(q,p)<=.25*r.scale+tol)found=true},1.85);
    return found;
   }
   if(r.kind==='lantern'&&!i.line)`);
patch('i.fence ? .2:.48*r.scale',"i.fence ? .2:(r.kind==='bunting'?1:.48)*r.scale");
patch("    if(r.kind==='lantern'&&!item.line){",`    if(flagKind(r.kind)){
     const u=z*r.scale;ctx.rotate(-r.turn*Math.PI/180);ctx.rect(-.12*u-3,-.32*u-3,2.26*u+6,streetSizes[r.kind][1]*u+6);
    }else if(r.kind==='lantern'&&!item.line){`);
patch("    if(r.kind==='lantern'){\n     const {x0,x1,half}=lampBounds(r.variant),u=camera",`    if(flagKind(r.kind)){
     const u=camera.zoom*r.scale;ctx.roundRect(-.12*u-3,-.32*u-3,2.26*u+6,streetSizes[r.kind][1]*u+6,6);
    }else if(r.kind==='lantern'){
     const {x0,x1,half}=lampBounds(r.variant),u=camera`);
patch('  <div data-line-tools hidden',`  <div data-fabric style="display:none;align-items:center;gap:5px;margin:8px 14px">Colors
   <input type="color" aria-label="Main color" style="width:42px">
   <input type="color" aria-label="Trim or second color" style="width:42px">
   <input type="color" aria-label="Third color" style="width:42px">
  </div>
  <div data-line-tools hidden`);
patch("  const dailyPicker=",`  const swatches=panel.querySelectorAll('[data-fabric] input');
  swatches.forEach((control,j)=>{
   control.addEventListener('input',()=>{
    if(!selected||drag||!festivalKind(selected.r.kind))return;
    const fabric=festivalColors(selected.r).slice();fabric[j]=control.value;
    draft={...selected.r,fabric};queuePaint();
   });
   control.addEventListener('change',()=>{if(draft)save('edit')});
  });
  const dailyPicker=`);
patch('   draft={...selected.r,variant:+dailyPicker.value};save(\'edit\');',`   draft={...selected.r,variant:+dailyPicker.value};
   if(draft.kind==='bunting')delete draft.fabric;
   save('edit');`);
patch("   const daily=Object.hasOwn(dailyDefs,r.kind);",`   panel.querySelector('[data-fabric]').style.display=festivalKind(r.kind)?'flex':'none';
   if(festivalKind(r.kind)){
    const colors=festivalColors(r);
    swatches.forEach((input,j)=>{input.hidden=j>=colors.length;if(colors[j])input.value=colors[j]});
   }
   const daily=Object.hasOwn(dailyDefs,r.kind);`);
// Finish junction surfaces and terrain shading before drawing decorations,
// then cover them with both procedural and image-backed roofs.
const roofStart=html.indexOf(' // A tiny procedural roof can use');
const roofEnd=html.indexOf(' nwPaintImagery(ctx,plan,camera,width,height);',roofStart);
assert(roofStart>0&&roofEnd>roofStart);
const roofs=html.slice(roofStart,html.indexOf('\n',roofEnd)+1);
const details=' if(scatter){ctx.save();try{scatter(ctx);}finally{ctx.restore();}}\n';
patch(roofs,'');
patch(details,details+roofs);
export {html};
if(import.meta.url===pathToFileURL(process.argv[1]).href)writeFileSync(process.argv[2],html);
