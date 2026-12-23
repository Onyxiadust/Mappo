import {html as previous} from '../rda05/build.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
let html=previous;
function patch(a,b){
 assert.equal(html.split(a).length,2,a);
 html=html.replace(a,()=>b);
}
const src=k=>readFileSync(new URL('./'+k+'.js',import.meta.url),'utf8');
patch('const dailyDefs={...civicDefs,',src('defs')+src('rows')+'\nconst dailyDefs={...civicDefs,...farmDefs,');
patch(" if(Object.hasOwn(civicDefs,k)){",src('paint')+" if(Object.hasOwn(civicDefs,k)){");
patch('function streetPaint(c,k,v,x,y,z,turn){','function streetPaint(c,k,v,x,y,z,turn,record){');
patch('streetPaint(c,kind,o.r.variant,x,y,z,turn);','streetPaint(c,kind,o.r.variant,x,y,z,turn,o.r);');
patch("const margin=(kind==='lantern'?2:w)*z;", "const margin=(kind==='cropbed'?Math.max(o.r.size,o.r.depth):kind==='lantern'?2:w)*z;");
patch("if(w*z<3&&kind!=='lantern'", "if(margin<3&&kind!=='lantern'");
patch(" fabric:{type:'array',"," depth:yardNumber(1,10),fabric:{type:'array',");
patch("  if(o.fabric&&",`  if(o.kind==='cropbed'?(o.size<1||o.size>10||!(o.depth>=1&&o.depth<=10)||n!==0):Object.hasOwn(o,'depth'))nwCanvasFail('Invalid bed dimensions.');
  if(farmLine(o.kind)&&!Object.hasOwn(o,'closed'))nwCanvasFail('Draw at least two points.');
  if(o.fabric&&`);
patch('n!==0||o.size!==lifeSizes[o.kind][0]',"n!==0||o.kind!=='cropbed'&&o.size!==lifeSizes[o.kind][0]");
patch('const linearDecor=new Set([',"const linearDecor=new Set(['orchardrow','ditch','vineyard',");
patch("const isBorder=k=>k==='bunting'","const isBorder=k=>farmLine(k)||k==='bunting'");
patch(" if(kind==='bunting')return drawGarland"," if(farmLine(kind))return farmRow(ctx,kind,chain,view,scale,variant);\n if(kind==='bunting')return drawGarland");
patch(" if(kind==='bunting'||kind==='bollard'){"," if(farmLine(kind)||kind==='bunting'||kind==='bollard'){");
patch(" if(kind==='bunting')return {...r",` if(kind==='cropbed')r.depth=2;
 if(farmLine(kind))return {...r,variant:style,closed:false,points:[{x:-r.size/2,y:0},{x:r.size/2,y:0}]};
 if(kind==='bunting')return {...r`);
patch(" if(kind==='bunting'){\n  decorDraw", " if(farmLine(kind)){decorDraw(c.getContext('2d'),item,{width,height,camera:{x:0,y:0,zoom:kind==='orchardrow'?18:36}});return c;}\n if(kind==='bunting'){\n  decorDraw");
patch("  ['oak','Tree',","  ...farmPlants.map(k=>[k,farmDefs[k][0],farmDefs[k][4]]),\n  ['oak','Tree',");
patch("...Object.entries(dailyDefs).map", "...Object.entries(dailyDefs).filter(([k])=>!farmPlants.includes(k)).map");
patch("const decorAliases={",`const decorAliases={...Object.fromEntries(Object.keys(farmDefs).map(k=>[k,'farm farming agriculture '+farmDefs[k][3].join(' ')])),cow:'farm livestock cattle cows',sheep:'farm livestock lamb',feeder:'farm livestock trough food',plough:'farm plow',ditch:'farm irrigation water canal',vineyard:'farm grapes vines trellis',plankwalk:'farm bridge irrigation',`);
patch("if(linear&&(kind==='lantern'", "if(linear&&(farmLine(kind)||kind==='lantern'");
patch("  if(kind==='bunting'||kind==='bollard')controls",`  if(farmLine(kind))controls.append(button('Draw '+farmDefs[kind][0].toLowerCase(),()=>{state.choices[kind]=choice;save();place(detail,choice,true);}));
  if(kind==='bunting'||kind==='bollard')controls`);
patch("r.kind==='bunting'?1:.48","r.kind==='orchardrow'?1.54:r.kind==='bunting'?1:.48");
html=html.replaceAll('lifeSizes[r.kind][1]','farmDepth(r)').replace("const farmDepth=r=>r.kind==='cropbed'?r.depth:farmDepth(r)","const farmDepth=r=>r.kind==='cropbed'?r.depth:lifeSizes[r.kind][1]");
patch("  <div data-fabric",`  <div data-bed hidden style="padding:0 14px">
  <label>Width <span data-metres></span><input type="range" min="1" max="10" step=".25"></label>
  <label>Depth <span data-metres></span><input type="range" min="1" max="10" step=".25"></label></div>
  <div data-fabric`);
patch('  const swatches=panel.querySelectorAll',`  const beds=panel.querySelectorAll('[data-bed] input'),units=panel.querySelectorAll('[data-metres]');
  beds.forEach((input,j)=>{
   input.addEventListener('input',()=>{
    if(selected?.r.kind!=='cropbed'||drag)return;
    draft={...selected.r,[j?'depth':'size']:+input.value};
    units[j].textContent=input.value+' m';queuePaint();
   });
   input.addEventListener('change',()=>{if(draft)save('edit')});
  });
  const swatches=panel.querySelectorAll`);
patch("   panel.querySelector('[data-fabric]')",`   panel.querySelector('[data-bed]').hidden=r.kind!=='cropbed';
   if(r.kind==='cropbed')beds.forEach((input,j)=>{input.value=j?r.depth:r.size;units[j].textContent=input.value+' m'});
   panel.querySelector('[data-fabric]')`);
export {html};
if(import.meta.url===pathToFileURL(process.argv[1]).href)writeFileSync(process.argv[2],html);
