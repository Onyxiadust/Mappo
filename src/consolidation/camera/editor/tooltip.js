// editor · tooltip
import {
  nwElementLabel,
} from "mappo:native";

export function nwCursorTooltip(doc,win,canvas,target){
 const tip=doc.createElement('div');
 tip.id='nw-cursor-tip';tip.hidden=true;tip.setAttribute('role','tooltip');
 tip.style.cssText='position:fixed;pointer-events:none;user-select:none;z-index:20;max-width:min(260px,calc(100vw - 48px));overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:#153b37;color:#fffdf6;border:1px solid #ffffff36;border-radius:7px;padding:6px 10px;font:600 12px/1.35 system-ui;box-shadow:0 3px 12px #142d2a30';
 doc.body.append(tip);
 let timer=null;
 function hide(){
  if(timer!==null)win.clearTimeout(timer);
  timer=null;if(!tip.hidden)tip.hidden=true;
 }
 canvas.addEventListener('pointermove',e=>{
  hide();
  if(e.buttons||e.pointerType==='touch')return;
  const x=e.clientX,y=e.clientY;
  timer=win.setTimeout(()=>{
   timer=null;
   if(doc.hidden||doc.elementFromPoint(x,y)!==canvas)return;
   const entity=target();
   if(!entity)return;
   const type=typeof entity==='string'?entity:nwElementLabel(entity.kind,entity.payload);
   if(!type)return;
   const name=entity.payload?.label||entity.payload?.name;
   const title=doc.createElement('div');
   title.style.cssText='overflow:hidden;text-overflow:ellipsis';
   title.textContent=typeof name==='string'&&name.trim()?type+' · '+name.trim():type;
   tip.replaceChildren(title);
   if(entity.overlapHint){
    const hint=doc.createElement('div');hint.style.cssText='color:#f3d498;font-weight:500;margin-top:2px;white-space:normal';
    hint.textContent=entity.overlapHint;tip.append(hint);
   }
   tip.hidden=false;
   const rect=canvas.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight;
   const left=x+16+w<=rect.right-5?x+16:x-w-12;
   const top=y+20+h<=rect.bottom-5?y+20:y-h-12;
   tip.style.left=Math.max(rect.left+5,left)+'px';
   tip.style.top=Math.max(rect.top+5,top)+'px';
  },450);
 });
 for(const event of ['pointerleave','pointercancel','contextmenu','wheel'])canvas.addEventListener(event,hide);
 for(const event of ['pointerdown','keydown','visibilitychange'])doc.addEventListener(event,hide,true);
 win.addEventListener('blur',hide);
 return hide;
}
