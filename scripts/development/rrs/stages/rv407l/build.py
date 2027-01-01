from pathlib import Path
import hashlib
s=Path('MappoStudio-RV4-07K.html').read_text()
assert hashlib.sha256(s.encode()).hexdigest()==Path('rv407l/base.sha256').read_text().split()[0]
def edit(old,new):
 global s
 assert s.count(old)==1,old
 s=s.replace(old,new)
edit(' function renderMap(navigating,queued=false,restoring=false){',''' // Retain only the transparent boundary pixels for a captured
 // small-screen pan. Placement and hit regions still follow every input.
 let panInk=null,inkShown=false;
 function movePanInk(view,plan,width,height,dpr){
  const px=Math.ceil(width/8),py=Math.ceil(height/8);
  const w=Math.ceil((width+2*px)*dpr),h=Math.ceil((height+2*py)*dpr);
  if(w*h>1600000||w>4096||h>4096||!layerShown||!gesture?.cameraPan||
     selectedId||hoverId||review||diagnosticError||surveyMode!=='off'||vertexMode()!=='off'||
     workbench.fullControls||!settlementPicking()||!NW_TERRAIN_ADMISSION)return false;
  const allowed=adminAllowed(view);
  if(!panInk||panInk.w!==w||panInk.h!==h||panInk.dpr!==dpr||
     panInk.width!==width||panInk.height!==height||panInk.plan!==plan||
     panInk.allowed!==allowed||panInk.zoom!==camera.zoom){
   panInk?.box.remove();panInk=null;
   // Keep the existing path when viewport-dependent terrain labels
   // already require a moving overlay. A further layer slowed those pans.
   if(plan.areas.some(a=>a.kind==='terrainBand'&&(!a.generatedTerrain||a.id.startsWith(rel10dPrefix))))return false;
   if(!plan.areas.some(a=>a.kind==='settlement'&&allowed.has(a.id)))return false;
   const box=doc.createElement('div'),tile=doc.createElement('canvas');
   tile.width=w;tile.height=h;
   const pen=tile.getContext('2d');
   if(!pen||pen.isContextLost?.())return false;
   box.className='nw-pan-ink';box.setAttribute('aria-hidden','true');
   box.style.cssText='position:absolute;left:0;top:0;pointer-events:none;contain:strict;overflow:hidden;width:'+width+'px;height:'+height+'px';
   tile.style.cssText='position:absolute;left:0;top:0;pointer-events:none;max-width:none;max-height:none;transform-origin:0 0;will-change:transform;width:'+w/dpr+'px;height:'+h/dpr+'px';
   box.append(tile);canvas.after(box);
   panInk={box,tile,pen,w,h,dpr,width,height,zoom:camera.zoom,allowed,plan};
  }
  const ink=panInk,{pen,tile}=ink;
  if(pen.isContextLost?.())return false;
  let dx=(ink.x-camera.x)*camera.zoom,dy=(camera.y-ink.y)*camera.zoom;
  const fits=ink.x!==undefined&&Math.abs(dx)<=px-2&&Math.abs(dy)<=py-2;
  if(!fits){
   pen.resetTransform();pen.clearRect(0,0,w,h);
   // Expand the projection instead of clipping at the visible edge.
   pen.setTransform(dpr,0,0,dpr,0,0);
   nwDrawSettlementBorders(pen,plan.areas,allowed,null,null,camera,width+2*px,height+2*py);
   ink.x=camera.x;ink.y=camera.y;dx=dy=0;
  }
  tile.style.transform='translate3d('+(dx-px)+'px,'+(dy-py)+'px,0)';
  inkShown=true;
  return true;
 }
 function renderMap(navigating,queued=false,restoring=false){''')
edit('  layerShown=false;\n  if(!repeat)', '  layerShown=false;inkShown=false;\n  if(!repeat)')
edit('finally{if(!layerShown)dropCameraLayer();}', 'finally{if(!layerShown)dropCameraLayer();if(!inkShown&&panInk){panInk.box.remove();panInk=null;}}')
edit("  if(!live&&surveyMode==='off'&&vertexMode()==='off'&&settlementPicking()){","""  const retained=adaptive&&navigating&&!restoring&&!live&&!vertexLive&&!limited&&
   !shownStubFollowers.length&&movePanInk(view,layerPlan(view.plan),width,height,dpr);
  if(!retained&&!live&&surveyMode==='off'&&vertexMode()==='off'&&settlementPicking()){""")
Path('MappoStudio-RV4-07L.html').write_text(s)
