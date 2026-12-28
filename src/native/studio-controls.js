// Keep one validated numeric input as the source of truth. A range is a
// second way to edit it, never a second value in the recipe.
export function nwStudioSlider(make,field,title){
 const label=field.parentNode;
 label.htmlFor=field.id;
 const pair=make(label,'span',null,null,'studio-pair');
 const slider=make(pair,'input',field.id+'-slider');
 slider.type='range';
 for(const key of ['min','max','step'])slider[key]=field[key];
 slider.setAttribute('aria-label',title);
 pair.append(field);
 const sync=()=>{
  slider.disabled=field.disabled;
  if(field.value!==''&&field.validity.valid)slider.value=field.value;
 };
 sync();
 field.addEventListener('input',sync);
 slider.oninput=()=>{
  field.value=slider.value;
  field.dispatchEvent(new Event('input',{bubbles:true}));
 };
 return sync;
}

export function nwStudioSections({side,make,button,prefix='earth'}){
 const menu=make(side,'div',prefix+'-sections',null,'studio-sections');
 make(menu,'h3',null,'Customize');
 const back=button(side,prefix+'-quick','Back',()=>show(null),'section-back');
 const groups=[];
 let active;
 function show(current){
  menu.hidden=!!current;back.hidden=!current;
  for(const g of groups)g.panel.hidden=g!==current;
  side.scrollTop=0;
  if(current)back.focus({preventScroll:true});
  else active?.link.focus({preventScroll:true});
  active=current;
 }
 function section(key,title,summary){
  const panel=make(side,'section',prefix+'-page-'+key);
  const link=button(menu,prefix+'-open-'+key,title,()=>show(group),'section-link');
  const group={panel,link,key};
  link.setAttribute('aria-controls',panel.id);
  const description=make(link,'span',null,summary);
  make(panel,'strong',null,title);
  groups.push(group);
  return {panel,description};
 }
 return {section,current:()=>active?.key,reset:key=>show(groups.find(g=>g.key===key))};
}

// Apply the same transform to drawing and survey hit testing.
export function nwStudioCamera({canvas,stage,row,button,paint,pan}){
 let factor=1,dx=0,dy=0,drag,frame,settle,worldZoom=1,initial=true;
 const controls=row(stage,'map-zoom');
 function reset(){
  clearTimeout(settle);
  if(frame)cancelAnimationFrame(frame);
  frame=null;initial=true;factor=1;dx=dy=0;drag=null;}
 function zoom(scale,x=0,y=0){
  // Limits are relative to the world and renderer, never to a selected outline.
  const next=Math.min(10000/worldZoom,Math.max(.125,factor*scale));
  if(next===factor)return;
  dx=x+(dx-x)*next/factor;dy=y+(dy-y)*next/factor;
  factor=next;redraw();
 }
 function redraw(){
  clearTimeout(settle);
  if(!frame)frame=requestAnimationFrame(()=>{
   frame=null;paint(true);
   settle=setTimeout(()=>paint('settled'),40);
  });
 }
 button(controls,'earth-out','−',()=>zoom(.8)).setAttribute('aria-label','Zoom out');
 button(controls,'earth-in','+',()=>zoom(1.25)).setAttribute('aria-label','Zoom in');
 button(controls,'earth-fit','Fit',()=>{reset();initial=false;paint();});
 canvas.onwheel=e=>{
  e.preventDefault();
  zoom(e.deltaY<0?1.15:1/1.15,e.offsetX-canvas.clientWidth/2,e.offsetY-canvas.clientHeight/2);
 };
 canvas.onpointerdown=e=>{
  if(e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);
  drag={x:e.clientX,y:e.clientY,dx,dy,moved:false};
 };
 canvas.onpointermove=e=>{
  if(!drag||!canvas.hasPointerCapture(e.pointerId))return;
  const x=e.clientX-drag.x,y=e.clientY-drag.y;
  if(!drag.moved&&Math.hypot(x,y)<4)return;
  pan?.();drag.moved=true;dx=drag.dx+x;dy=drag.dy+y;redraw();
 };
 canvas.addEventListener('click',e=>{if(drag?.moved)e.stopImmediatePropagation();drag=null;},true);
 canvas.onpointercancel=()=>{drag=null;};
 function apply(camera,target){
  worldZoom=camera.zoom;
  // Convert the automatic close-up to the same transform as manual navigation.
  if(initial&&target){
   factor=target.zoom/worldZoom;
   dx=(camera.x-target.x)*target.zoom*canvas.clientWidth/canvas.width;
   dy=(target.y-camera.y)*target.zoom*canvas.clientHeight/canvas.height;
  }
  initial=false;
  camera.zoom*=factor;
  camera.x-=dx*canvas.width/canvas.clientWidth/camera.zoom;
  camera.y+=dy*canvas.height/canvas.clientHeight/camera.zoom;
 }
 return {reset,apply};
}
