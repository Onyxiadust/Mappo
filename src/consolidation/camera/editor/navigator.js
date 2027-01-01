// editor · navigator
import {
  nwPanCamera, nwViewHistory, nwZoomCamera,
} from "mappo:native";

export function nwMountNavigator(doc,win,canvas,api){
 const bar=doc.querySelector('.ri-camera'),history=nwViewHistory(),keys=new Set();
 const style=doc.createElement('style');
 style.textContent=`
 .ri .ri-camera{max-width:calc(100% - 22px);box-sizing:border-box;flex-wrap:wrap}
 .ri .ri-camera .nav-icon{display:grid;place-items:center;width:30px;height:30px;padding:0}
 .ri .ri-camera .nav-icon:disabled{opacity:.34;cursor:default;background:none}
 .ri .ri-camera .nav-icon[aria-expanded=true]{background:#126b58;color:white}
 .ri .nav-separator{height:18px;width:1px;background:#cedbd2;margin:0 2px}
 .ri .nav-readouts{position:absolute;top:14px;right:14px;z-index:10;width:calc(100% - 28px);display:flex;flex-direction:column;align-items:flex-end;gap:8px;pointer-events:none}
 .ri .nav-overview{pointer-events:auto;width:min(204px,36%);background:var(--paper);padding:5px;border-radius:11px;box-shadow:0 4px 14px #16352830;border:1px solid #21493b2b}
 .ri .nav-overview canvas{display:block;width:100%;height:auto;position:static;border-radius:7px;cursor:crosshair;touch-action:none}
 .ri .nav-overview small{display:block;font-size:11px;color:#486357;padding:6px 4px 2px;text-align:center}
 .ri #nw-map.nav-space{cursor:grab!important}
 .ri #nw-map.nav-drag{cursor:grabbing!important}
 @media(max-width:860px){.ri .nav-readouts{top:72px;right:8px;width:calc(100% - 16px)}.ri .nav-overview small{display:none}}
 @media(max-width:600px){.ri .ri-camera{gap:0;padding:3px}.ri .ri-camera .nav-icon{width:26px}.ri .ri-camera #nw-zoom{min-width:48px;font-size:10px}}
 `;
 doc.head.append(style);
 function button(id,title,path,click){
  const b=doc.createElement('button');b.type='button';b.id='nw-view-'+id;b.className='nav-icon';
  b.title=title;b.setAttribute('aria-label',title);
  const ns='http://www.w3.org/2000/svg',svg=doc.createElementNS(ns,'svg'),line=doc.createElementNS(ns,'path');
  for(const [k,v] of Object.entries({width:17,height:17,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':true}))svg.setAttribute(k,v);
  line.setAttribute('d',path);svg.append(line);b.append(svg);b.onclick=click;bar.append(b);return b;
 }
 const sep=doc.createElement('span');sep.className='nav-separator';bar.append(sep);
 const back=button('back','Previous view  [','M19 12H5m6-6-6 6 6 6',()=>travel(false));
 const forward=button('forward','Next view  ]','M5 12h14m-6-6 6 6-6 6',()=>travel(true));
 const focus=button('selection','Fit selection  F','M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0',api.focus);
 const toggle=button('minimap','Toggle minimap  M','M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',toggleMap);
 const panel=doc.createElement('div'),mini=doc.createElement('canvas'),hint=doc.createElement('small');
 panel.hidden=true;panel.id='nw-overview';panel.className='nav-overview';
 toggle.setAttribute('aria-controls',panel.id);toggle.setAttribute('aria-expanded','false');
 mini.width=408;mini.height=244;mini.setAttribute('aria-label','World overview. Click or drag to pan.');
 hint.textContent='Click or drag to move the view';panel.append(mini,hint);
 const readouts=doc.createElement('div');readouts.className='nav-readouts';
 readouts.append(panel,doc.getElementById('nw-distance'));canvas.parentElement.append(readouts);
 const fit=doc.getElementById('nw-fit');
 fit.textContent='Fit world';fit.title='Fit world  0';
 doc.getElementById('nw-zoom').title='WASD to pan · Space or middle button to drag · Double-click to focus · Arrow keys to nudge';
 const base=doc.createElement('canvas');base.width=mini.width;base.height=mini.height;
 let cached=null,scale,cx,cy,drag=null,space=false,frame=null,last=0,panGroup,zoomGroup,zoomTime=-Infinity,zoom=null;
 function drawBase(plan){
  const {minX,maxX,minY,maxY}=plan.bounds;
  scale=Math.min(376/Math.max(1,maxX-minX),212/Math.max(1,maxY-minY));
  cx=(minX+maxX)/2;cy=(minY+maxY)/2;
  const c=base.getContext('2d');
  c.fillStyle='#e4e9dc';c.fillRect(0,0,408,244);
  function trace(points){
   for(let i=0;i<points.length;i++){
    const p=points[i],x=204+(p.x-cx)*scale,y=122-(p.y-cy)*scale;
    if(i)c.lineTo(x,y);else c.moveTo(x,y);
   }
  }
  for(const a of plan.areas){
   c.fillStyle=({waterBody:'#8cbaca',settlement:'#c4ceae',building:'#775b45',parcel:'#d5d7bb'})[a.kind]||'#afc7b470';
   c.beginPath();for(const poly of a.polygons){trace(poly.outer);c.closePath();for(const hole of poly.holes){trace(hole);c.closePath();}}
   c.fill('evenodd');
  }
  c.strokeStyle='#6c7b68';c.lineWidth=1.7;c.beginPath();for(const road of plan.roads)trace(road.points);c.stroke();
  cached=plan;
 }
 function update(){
  if(back.disabled!==!history.back)back.disabled=!history.back;
  if(forward.disabled!==!history.forward)forward.disabled=!history.forward;
  const selected=api.selected();
  if(focus.disabled!==!selected)focus.disabled=!selected;
  if(panel.hidden||!api.camera())return;
  const plan=api.plan();if(plan!==cached)drawBase(plan);
  const c=mini.getContext('2d'),cam=api.camera(),r=canvas.getBoundingClientRect();
  c.drawImage(base,0,0);
  const w=Math.max(5,r.width*scale/cam.zoom),h=Math.max(5,r.height*scale/cam.zoom);
  const x=204+(cam.x-cx)*scale-w/2,y=122-(cam.y-cy)*scale-h/2;
  c.fillStyle='#133d3644';c.beginPath();c.rect(0,0,408,244);c.rect(x,y,w,h);c.fill('evenodd');
  c.strokeStyle='#006952';c.lineWidth=4;c.strokeRect(x,y,w,h);
 }
 function toggleMap(){
  panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden));update();api.reposition();
 }
 function move(next,group,settleAt=null){
  history.record(api.camera(),next,group);api.set(next,settleAt);
 }
 function place(e){
  if(drag?.id!==e.pointerId)return;
  const r=mini.getBoundingClientRect(),cam=api.camera();
  const x=cx+(Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*408-204)/scale;
  const y=cy-(Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))*244-122)/scale;
  move(nwPanCamera(cam,(cam.x-x)*cam.zoom,(y-cam.y)*cam.zoom),drag.token);
 }
 mini.onpointerdown=e=>{
  if(e.button||drag||api.busy())return;
  stop();drag={id:e.pointerId,token:{}};mini.setPointerCapture(e.pointerId);place(e);
 };
 mini.onpointermove=place;
 mini.onlostpointercapture=()=>{drag=null;};
 function travel(ahead){
  if(api.busy())return;
  stop();const next=history.go(api.camera(),ahead);if(next)api.set(next);
 }
 function schedule(){if(frame===null)frame=win.requestAnimationFrame(tick);}
 function tick(now){
  frame=null;
  if(api.busy()||doc.hidden||doc.querySelector('dialog[open]')){stop();return;}
  const dt=Math.max(1,Math.min(50,now-last));
  const quietStep=Math.max(dt,now-Math.max(last,zoomTime));
  last=now;
  if(zoom){
   // Preserve the anchor and all remaining wheel travel. At the end of a
   // quiet gesture, fold the final fraction of a percent into the last tick.
   const remaining=zoom.left*Math.exp(-quietStep/38);
   // If a small last step would rebuild a slow preview, finish the
   // remaining travel at its existing pointer anchor after a short quiet gap.
   const direct=zoom.waiting&&now-zoomTime>=50;
   const finish=direct||Math.abs(zoom.left)<.002||(now-zoomTime>=90&&Math.abs(remaining)<.002);
   const amount=finish?zoom.left:zoom.left-remaining;
   move(nwZoomCamera(api.camera(),Math.exp(amount),zoom.anchor,zoom.width,zoom.height),zoomGroup,finish?zoomTime+(zoom.waiting?0:90):null);
   zoom.left-=amount;if(!zoom.left)zoom=null;
  }
  if(keys.size){
   const dx=Number(keys.has('a'))-Number(keys.has('d')),dy=Number(keys.has('w'))-Number(keys.has('s'));
   const step=.68*dt/(Math.hypot(dx,dy)||1);
   if(dx||dy)move(nwPanCamera(api.camera(),dx*step,dy*step),panGroup);
  }
  if(keys.size||zoom)schedule();
 }
 function stop(keepSpace=false){
  keys.clear();space=keepSpace===true&&space;zoom=null;zoomTime=-Infinity;drag=null;
  canvas.classList.toggle('nav-space',space);
  if(frame!==null)win.cancelAnimationFrame(frame);frame=null;
 }
 function wheel(delta,anchor,width,height){
  const now=win.performance.now();
  if(keys.size)stop();
  if(now-zoomTime>300)zoomGroup={};
  zoomTime=now;
  const amount=Math.max(-1,Math.min(1,-delta*.002));
  if(win.matchMedia('(prefers-reduced-motion: reduce)').matches){move(nwZoomCamera(api.camera(),Math.exp(amount),anchor,width,height),zoomGroup);return;}
  if(frame===null)last=now;
  // A further event confirms continuing motion. Allow a real preview
  // refill on that event rather than holding the image through a long scroll.
  zoom={left:amount+(zoom&&zoom.left*amount>0?zoom.left:0),anchor,width,height,
   refill:!!(zoom?.waiting||zoom?.refill)};schedule();
 }
 function keydown(e){
  const k=e.key.toLowerCase();
  if(drag||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||api.busy()||e.isComposing||e.defaultPrevented)return false;
  if(k===' '&&e.target!==canvas&&e.target!==doc.body)return false;
  if(!['w','a','s','d',' ','[',']','0','f','m'].includes(k))return false;
  e.preventDefault();if(e.repeat)return true;
  if(k===' '){space=true;canvas.classList.add('nav-space');}
  else if(k==='['||k===']')travel(k===']');
  else if(k==='0')api.fit();
  else if(k==='f')api.focus();
  else if(k==='m')toggleMap();
  else if(!keys.has(k)){
   if(!keys.size){stop();panGroup={};last=win.performance.now();}
   keys.add(k);
   // A tap can end before the next animation frame.
   if(keys.size===1){last-=16;tick(win.performance.now());}else schedule();
  }
  return true;
 }
 win.addEventListener('keyup',e=>{
  keys.delete(e.key.toLowerCase());
  if(e.key===' '){space=false;canvas.classList.remove('nav-space');}
 });
 win.addEventListener('blur',stop);
 doc.addEventListener('visibilitychange',stop);
 doc.addEventListener('focusin',e=>{if(e.target.matches('input,textarea,select,[contenteditable],dialog *'))stop();});
 doc.addEventListener('pointerdown',e=>{if(e.target!==canvas)stop();},true);
 return {update,stop,wheel,keydown,get space(){return space;},get inMotion(){return !!zoom||keys.size>0||!!drag;},
  holdZoomPreview(miss){
   if(zoom?.refill){zoom.refill=false;return false;}
   if(!zoom||keys.size||Math.abs(zoom.left)>.22||!miss(zoom.width,zoom.height))return false;
   zoom.waiting=true;
   return true;
  },
  record:(a,b)=>history.record(a,b),
  reset(){stop();history.clear();cached=null;}
 };
}
