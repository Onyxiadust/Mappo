import {html as previous} from '../rda01a/build.mjs';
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
patch('const yardNames={',source('lines')+'\nconst yardNames={');
patch("points:{type:'array',maxItems:32,items:yardPoint}","closed:{type:'boolean'},points:{type:'array',maxItems:lineLimit,items:yardPoint}");
patch('  const n=o.points.length;\n  if(Object.hasOwn(lifeSizes,o.kind)',`  const n=o.points.length;
  if(Object.hasOwn(o,'closed')){
   if(!validLine(o))nwCanvasFail('Invalid decoration line.');
   continue;
  }
  if(n>32)nwCanvasFail('Invalid decoration shape.');
  if(Object.hasOwn(lifeSizes,o.kind)`);
patch(' const item={parcelId,anchor,r,index,x,y,points};',' const item={parcelId,anchor,r,index,x,y,points};\n if(Object.hasOwn(r,"closed"))return {...item,line:true};');
patch('  if(i.life)continue;','  if(i.line||i.life)continue;');
patch(' drawParcelFences(ctx,fences,view);\n for(const i of gardens)',` drawParcelFences(ctx,fences,view);
 for(const i of items)if(i.line)paintDecorLine(ctx,i.r.kind,i.points,i.r.closed,view,i.r.scale);
 for(const i of gardens)`);
patch("function place(item,style){\n  panel.close();if(ready())launch('decor:'+item.kind,style);","function place(item,style,draw=false){\n  panel.close();if(ready())launch('decor:'+item.kind,style,draw);");
patch("const use=describe(button('',()=>place(item,index)),tip);",`const linear=linearDecor.has(kind);
  const use=describe(button('',()=>place(item,index,linear)),linear?'Click to add points. Double-click to finish.':tip);`);
patch('use.append(picture(kind,index<0?1:index),make(\'span\',name));',`use.append(picture(kind,index<0?1:index),make('span',linear?'Draw '+name.toLowerCase():name));`);
patch('  box.append(use,star);',`  box.append(use,star);
  if(linear&&!decorStyles[kind]){
   const preset=describe(button('Place one section',()=>place(item,index)),'Place a short, ready-made section.');
   preset.className='decor-variants';box.append(preset);
  }`);
patch('nwMountAddMenu(doc,(kind,choice)=>{','nwMountAddMenu(doc,(kind,choice,draw)=>{');
patch('decorations.start(kind.slice(6),choice);','decorations.start(kind.slice(6),choice,draw);');
patch('  function start(kind,choice=1){',source('drawing')+'\n  function start(kind,choice=1,draw=false){');
patch('tool={kind,choice,style:decorPick(kind,choice),turn:0,base:host.view()};',`tool={kind,choice,style:decorPick(kind,choice),turn:0,base:host.view()};
   if(draw&&linearDecor.has(kind))tool.path=[];
   drawingHelp();`);
patch('   if(!at||gesture){tip.hidden=true;return;}','   if(tool.path&&!gesture){paintPath();return;}\n   if(!at||gesture){tip.hidden=true;return;}');
patch('   at=p;\n   const sample=resolve(p);','   at=p;\n   if(tool.path)return addPoint(p);\n   const sample=resolve(p);');
patch('   const {id,r,rows}=sample,before=tool.base,prev=tool;',`   return commitDecoration(sample,e.shiftKey);
  }
  function commitDecoration(sample,repeat){
   const {id,r,rows}=sample,before=tool.base,prev=tool;`);
patch('    if(e.shiftKey){\n     tool={...prev','    if(repeat){\n     tool={...prev');
patch("canvas.addEventListener('dblclick',e=>{if(tool)e.stopImmediatePropagation();},true);",`canvas.addEventListener('dblclick',e=>{
   if(!tool)return;
   e.stopImmediatePropagation();
   if(tool.path)finishPath();
  },true);`);
patch("   if(e.key==='Escape'||e.key.toLowerCase()==='r'){",`   if(tool.path){
    const key=e.key.toLowerCase();
    if(!['escape','enter','e','backspace','delete','r'].includes(key))return;
    e.preventDefault();e.stopImmediatePropagation();
    if(key==='escape')stop();
    else if(key==='enter'||key==='e')finishPath();
    else if(key!=='r')tool.path.pop();
    queuePaint();return;
   }
   if(e.key==='Escape'||e.key.toLowerCase()==='r'){`);
patch('  <footer><button data-action="copy">',`  <div data-line-tools hidden style="margin:10px 14px">
   <button data-action="vertices">Vertices · V</button> <button data-action="loop">Close loop</button>
   <button data-action="removePoint" style="margin-top:6px" hidden>Remove vertex</button>
  </div>
  <footer><button data-action="copy">`);
patch('  let data=null,selected=null,drag=null,draft=null,base=null,visible=false;', '  let data=null,selected=null,drag=null,draft=null,base=null,visible=false;\n'+source('edit'));
patch('   const d=drag;drag=selected=draft=base=null;','   editing=false;vertex=-1;const d=drag;drag=selected=draft=base=null;');
patch('selected=item;base=host.view();draft=null;', 'selected=item;base=host.view();draft=null;syncLine();');
patch('const before=base,state=yardUpdate(base,id,rows);','const before=base,state=yardUpdate(base,id,rows),keep=editing&&action===\'edit\',point=vertex;');
patch("    if(item)select(item);\n    status(yardNames","    if(item){editing=keep;vertex=keep?point:-1;select(item);}\n    status(yardNames");
patch("   if(action==='close'){close();paint();}else if(action)save(action);",`   if(action==='vertices')return toggleEdit();
   if(action==='removePoint')return removePoint();
   if(action==='loop'){vertex=-1;reshape(lineControls(selected),!selected.r.closed);return;}
   if(action==='close'){close();paint();}else if(action)save(action);`);
patch("   if(key==='escape'||key==='delete'||key==='d'&&(e.ctrlKey||e.metaKey)){",`   if(linearDecor.has(selected.r.kind)&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&
     (key==='v'||editing&&['delete','backspace','escape'].includes(key))){
    e.preventDefault();e.stopImmediatePropagation();
    if(e.repeat)return;
    if(key==='escape'&&drag){drag=null;draft=null;vertex=-1;syncLine();paint();}
    else if(key==='v'||key==='escape')toggleEdit();else removePoint();
    return;
   }
   if(key==='escape'||key==='delete'||key==='d'&&(e.ctrlKey||e.metaKey)){`);
patch('   const {r,x,y,points}=i,dx=', '   const points=lineEdges(i.points,i.r.closed),{r,x,y}=i,dx=');
patch('   draft={...r,x:r.x+dx/drag.zoom,y:r.y-dy/drag.zoom};queuePaint();',`   if(drag.pts){
    const pts=drag.pts.slice(),q=pts[drag.point];
    pts[drag.point]={x:q.x+dx/drag.zoom,y:q.y-dy/drag.zoom};
    draft=makeLine(r.kind,pts,drag.loop,selected.anchor,r);
   }else draft={...r,x:r.x+dx/drag.zoom,y:r.y-dy/drag.zoom};
   queuePaint();`);
patch('    const item=data.items.findLast(i=>','    if(grabVertex(e,start))return true;\n    const item=data.items.findLast(i=>');
patch('    select(item);drag={start,id:e.pointerId,zoom:camera.zoom};',`    if(selected!==item)editing=false;
    vertex=-1;
    select(item);drag={start,id:e.pointerId,zoom:camera.zoom};`);
patch('for(const p of item.points.slice(0,item.fence?2:undefined))','for(const p of lineEdges(item.points.slice(0,item.fence?2:undefined),item.r.closed))');
patch('    panel.hidden=!!draft&&!!drag||x<0||x>width||y<0||y>height;',`    if(editing)paintDecorHandles(ctx,decorHandles(lineControls(item),item.r.closed,{camera,width,height}),vertex,true);
    panel.hidden=!editing&&(!!draft&&!!drag||!item.line&&(x<0||x>width||y<0||y>height));`);
export {html};
if(import.meta.url===pathToFileURL(process.argv[1]).href)writeFileSync(process.argv[2],html);
