import {html as previous} from '../rda03/build.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
let html=previous;
function patch(a,b){
 assert.equal(html.split(a).length,2,a);
 html=html.replace(a,()=>b);
}
patch('const streetSizes=',readFileSync(new URL('./lamp.js',import.meta.url),'utf8')+'\nconst streetSizes=');
patch('function streetPaint(c,k,v,x,y,z,turn){',`function streetPaint(c,k,v,x,y,z,turn){
 if(k==='lantern')return paintLamp(c,v,x,y,z,turn);`);
patch("if(k==='lantern')circle(0,0,.245,shadow,null);\n  else if(k==='signpost')","if(k==='signpost')");
patch("if(k==='lantern'||k==='signpost'){","if(k==='signpost'){");
const old=html.slice(html.indexOf(" if(k==='lantern'){\n  circle("),html.indexOf(" }else if(k==='signpost'){\n  plane(.09,"));
assert(old.length>100&&old.length<900);
patch(old+" }else if(k==='signpost'){"," if(k==='signpost'){");
patch("if(Object.hasOwn(streetSizes,o.kind)){",`if(o.kind==='lantern'){
   if(Object.hasOwn(o,'variant')&&(!Number.isInteger(o.variant)||o.variant<0||o.variant>=lampStyles.length))nwCanvasFail('Invalid lantern style.');
  }else if(Object.hasOwn(streetSizes,o.kind)){`);
patch(" if(blooms.includes(kind))r.variant=prior.variant??1;",` if(kind==='lantern'&&prior.variant!==undefined)r.variant=prior.variant;
 if(blooms.includes(kind))r.variant=prior.variant??1;`);
patch("if(kind==='bench'||kind==='stall')r.variant=style;","if(kind==='bench'||kind==='stall'||kind==='lantern')r.variant=style;");
patch("const decorStyles={bench:","const decorStyles={lantern:lampStyles,bench:");
patch('i<options.length?i:1;', "i<options.length?i:k==='lantern'?0:1;");
patch("if(linear&&(!decorStyles[kind]||blooms.includes(kind)))","if(linear&&(kind==='lantern'||!decorStyles[kind]||blooms.includes(kind)))");
patch("  controls.append(row,button('Place '+name.toLowerCase(),()=>{state.choices[kind]=choice;save();place(detail,choice);}));",`  controls.append(row,button(kind==='lantern'?'Place one lantern':'Place '+name.toLowerCase(),()=>{state.choices[kind]=choice;save();place(detail,choice);}));
  if(kind==='lantern')controls.append(button('Draw lantern row',()=>{state.choices[kind]=choice;save();place(detail,choice,true);}));`);
patch(" const span=Object.hasOwn(streetSizes,kind)",` if(kind==='lantern'){
  const {x0,x1}=lampBounds(style);
  paintLamp(c.getContext('2d'),style,width/2-(x0+x1)*48,height/2,96,0);
  return c;
 }
 const span=Object.hasOwn(streetSizes,kind)`);
patch('if(!length){visit(pts[0]);return;}','if(!length){visit(pts[0],0);return;}');
patch('  visit(lineLerp(chain[edge],chain[edge+1],(d-start)/(lengths[edge]||1)));',`  const a=chain[edge],b=chain[edge+1];
  const turn=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI+90;
  visit(lineLerp(a,b,(d-start)/(lengths[edge]||1)),turn);`);
patch('scale=1,gates=[],variant=1){',"scale=1,gates=[],variant=kind==='lantern'?0:1){");
patch('walkLanterns(points,loop,scale,p=>{','walkLanterns(points,loop,scale,(p,turn)=>{');
patch('pad=z*scale;\n   if(q.x>=-pad','pad=2*z*scale;\n   if(q.x>=-pad');
patch('streetPaint(ctx,kind,0,q.x,q.y,pad,0);','paintLamp(ctx,variant,q.x,q.y,z*scale,turn);');
patch(' if(w*z<3||x<-w*z||x>width+w*z||y<-w*z||y>height+w*z)return;',` const margin=(kind==='lantern'?2:w)*z;
 if(w*z<3&&kind!=='lantern'||x<-margin||x>width+margin||y<-margin||y>height+margin)return;`);
patch("   if(i.line&&r.kind==='lantern'){",`   if(r.kind==='lantern'&&!i.line)return lampHit(p,i,r.turn,r.scale,r.variant,tol);
   if(i.line&&r.kind==='lantern'){`);
patch('walkLanterns(i.points,r.closed,r.scale,q=>{if(lineDistance(q,p)<=.47*r.scale+tol)found=true});','walkLanterns(i.points,r.closed,r.scale,(q,t)=>{if(!found&&lampHit(p,q,t,r.scale,r.variant,tol))found=true});');
patch('    if(item.plant)ctx.arc(0,0,rad+3,0,Math.PI*2);',`    if(r.kind==='lantern'&&!item.line){
     const {x0,x1,half}=lampBounds(r.variant),u=z*r.scale;
     ctx.rotate(-r.turn*Math.PI/180);ctx.rect(x0*u-4,-half*u-4,(x1-x0)*u+8,2*half*u+8);
    }else if(item.plant)ctx.arc(0,0,rad+3,0,Math.PI*2);`);
patch('    ctx.beginPath();ctx.roundRect(-w,-h,w*2,h*2,6);',`    ctx.beginPath();
    if(r.kind==='lantern'){
     const {x0,x1,half}=lampBounds(r.variant),u=camera.zoom*r.scale;
     ctx.roundRect(x0*u-4,-half*u-4,(x1-x0)*u+8,2*half*u+8,6);
    }else ctx.roundRect(-w,-h,w*2,h*2,6);`);
patch('  <label>Rotation<output>',`  <div data-lamp hidden style="margin:8px 14px">
   <select aria-label="Lantern style" style="padding:7px;border-radius:7px;color:#164940;border:1px solid #99b9ad;background:white;font:inherit">
    \${lampStyles.map((label,i)=>'<option value="'+i+'">'+label+'</option>').join('')}
   </select> <button data-action="flipLamp" hidden>Flip side</button>
  </div>
  <label>Rotation<output>`);
patch("  let editing=false,vertex=-1,",`  const lampPicker=panel.querySelector('[data-lamp] select');
  lampPicker.addEventListener('change',()=>{
   if(!selected||selected.r.kind!=='lantern'||drag)return;
   draft={...selected.r,variant:+lampPicker.value};save('edit');
  });
  let editing=false,vertex=-1,`);
patch("   angle.value=((r.turn+540)%360)-180;",`   panel.querySelector('[data-lamp]').hidden=r.kind!=='lantern';
   if(r.kind==='lantern'){
    lampPicker.value=String(r.variant??0);
    panel.querySelector('[data-action=flipLamp]').hidden=!item.line||r.variant===1;
   }
   angle.value=((r.turn+540)%360)-180;`);
patch("   if(action==='vertices')return toggleEdit();",`   if(action==='flipLamp'&&selected?.line&&selected.r.kind==='lantern'){
    vertex=-1;
    const pts=selected.points.slice().reverse();
    if(selected.r.closed)pts.unshift(pts.pop());
    reshape(pts,selected.r.closed);return;
   }
   if(action==='vertices')return toggleEdit();`);
export {html};
if(import.meta.url===pathToFileURL(process.argv[1]).href)writeFileSync(process.argv[2],html);
