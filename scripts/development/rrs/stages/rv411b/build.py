from pathlib import Path
s=Path('MappoStudio-RV4-11A.html').read_text()
def sub(a,b):
 global s
 assert s.count(a)==1,(a[:100],s.count(a))
 s=s.replace(a,b)
# Isolate moving text measurement from document styles and the live canvas.
sub("""  ctx.font='bold 15px Georgia, serif';ctx.textBaseline='middle';ctx.textAlign='center';
  ctx.lineWidth=1.5;ctx.setLineDash([]);""","""  // RV4-11B. A font assignment to a connected canvas can synchronously
  // flush the CSS transforms just written by the camera. Fit moving signs
  // against a fixed offscreen font and keep their faces across gestures.
  const font='bold 15px Georgia, serif';
  const detached=!!(metrics&&ctx.canvas?.ownerDocument&&typeof OffscreenCanvas==='function');
  if(detached&&!metrics.ruler){
   try{
    const pen=new OffscreenCanvas(1,1).getContext('2d');
    if(pen){pen.font=font;metrics.ruler=pen}
   }catch{}
  }
  const ruler=metrics?.ruler??ctx;
  function setFont(){ctx.font=font;ctx.textBaseline='middle';ctx.textAlign='center'}
  if(ruler===ctx)setFont();
  ctx.lineWidth=1.5;ctx.setLineDash([]);""")
sub("let title=row.text,measured=ctx.measureText(title).width;", "let title=row.text,measured=ruler.measureText(title).width;")
sub("while(chars.length&&ctx.measureText(chars.join('')+'…').width>limit)chars.pop();","while(chars.length&&ruler.measureText(chars.join('')+'…').width>limit)chars.pop();")
sub("title=chars.join('')+'…';measured=ctx.measureText(title).width;", "title=chars.join('')+'…';measured=ruler.measureText(title).width;")
sub('metrics?.set(row.text,fitted);',"""if(metrics){
     if(metrics.size>=256&&!metrics.has(row.text))metrics.delete(metrics.keys().next().value);
     metrics.set(row.text,fitted);
    }""")
sub('const placed=[],limit=Math.min(320,width-32);','const placed=[],faces=[],limit=Math.min(320,width-32);')
sub('placed.push({id:row.id,x,y,w,title,selected:row.selected});','placed.push({id:row.id,x,y,w,title,selected:row.selected});faces.push(fitted);')
sub('  for(const {x,y,w,title,selected} of placed){\n   if(ratio>0&&ratio<=3&&metrics.size<=48){\n    const fit=metrics.get(title);', '''  let faceIndex=0;
  for(const {x,y,w,title,selected} of placed){
   const fit=faces[faceIndex++];
   if(ratio>0&&ratio<=3){''')
sub("if(!face||face.ratio!==ratio||face.selected!==selected){","if(!face||face.ratio!==ratio||face.selected!==selected||face.pen.isContextLost?.()){")
sub("const tile=doc.createElement('canvas');tile.width=bw;tile.height=bh;\n      const pen=tile.getContext('2d');","""const tile=ruler!==ctx?new OffscreenCanvas(bw,bh):doc.createElement('canvas');
      if(ruler===ctx){tile.width=bw;tile.height=bh}
      const pen=tile.getContext('2d');""")
sub('pen.font=ctx.font;pen.textBaseline=', 'pen.font=font;pen.textBaseline=')
sub("   ctx.fillStyle=selected?'#8b4b20':'#263f35';ctx.strokeStyle='#f5d596';", """   if(ruler!==ctx)setFont();
   ctx.fillStyle=selected?'#8b4b20':'#263f35';ctx.strokeStyle='#f5d596';""")
sub('if(!moving||labelSource!==view.document.project.world.entities)movingSignMetrics.clear();','if(labelSource!==view.document.project.world.entities)movingSignMetrics.clear();')
# Keep the layer alive for Firefox gestures. Only settle queries native tiles.
sub(' const {selected,live,hover,marquee,roofDraft,mountainDraft,yardUI}=options;', ''' // A live Firefox layer already spans the world. Replaying exact tiles
 // into the top canvas here would repeatedly tear down that layer.
 if(options.motion&&options.travelSheet&&options.presentLayer)
  return nwCameraUncached(ctx,frame,options);
 const {selected,live,hover,marquee,roofDraft,mountainDraft,yardUI}=options;''')
sub("if(cameraLayer.firstChild!==under||cameraLayer.lastChild!==surface)cameraLayer.replaceChildren(under,surface);","""if(cameraLayer.lastChild!==surface)cameraLayer.replaceChildren(surface);
   if(cameraLayer.firstChild!==under)cameraLayer.prepend(under);""")
sub("}else if(cameraLayer.firstChild!==surface||cameraLayer.childElementCount>1)cameraLayer.replaceChildren(surface);", """}else if(cameraLayer.lastChild!==surface)cameraLayer.replaceChildren(surface);
  else if(cameraLayer.firstChild!==surface)cameraLayer.firstChild.remove();""")
sub("timer=null;tip.hidden=true;\n }\n canvas.addEventListener('pointermove'", "timer=null;if(!tip.hidden)tip.hidden=true;\n }\n canvas.addEventListener('pointermove'")
sub("  hideCursorTip?.();hidePlus();handleHint=null;hoverCount=0;halo.hidden=true;", "  hideCursorTip?.();hidePlus();handleHint=null;hoverCount=0;if(!halo.hidden)halo.hidden=true;")
sub("hoverPoint=null;hoverId=null;el('nw-hover').textContent='';canvas.style.cursor='crosshair';","""hoverPoint=null;hoverId=null;
  const hint=el('nw-hover');if(hint.firstChild)hint.textContent='';
  if(canvas.style.cursor!=='crosshair')canvas.style.cursor='crosshair';""")
sub('  if(navigatorUI){mapFrames.resume();navigatorUI.wheel(delta,local(e),width,height);return;}\n  camera=nwZoomCamera(camera,Math.exp(Math.max(-1,Math.min(1,-delta*.002))),local(e),width,height);','''  const anchor={x:e.clientX-rect.left,y:e.clientY-rect.top};
  if(navigatorUI){mapFrames.resume();navigatorUI.wheel(delta,anchor,width,height);return;}
  camera=nwZoomCamera(camera,Math.exp(Math.max(-1,Math.min(1,-delta*.002))),anchor,width,height);''')
# Coalesce input when a saturated event loop misses a restoration deadline.
sub(" function queue(navigate=false,restoring=false,settleAt=null){"," function queue(navigate=false,restoring=false,settleAt=null,yielded=false){")
sub("""  restoringFrame=restoring;
  const ticket=win.requestAnimationFrame(()=>{
   if(frame!==ticket)return;
   frame=null;
   const until=deadline;
   const settled=moving&&until!==null&&win.performance.now()>=until;""","""  restoringFrame=restoring;
  const requested=win.performance.now();
  const ticket=win.requestAnimationFrame(()=>{
   if(frame!==ticket)return;
   frame=null;
   // A delayed animation callback is not evidence of quiet. Paint the
   // final moving pose first and give pending input a chance to replace
   // a late restore. Yield at most once even on a very slow display.
   const now=win.performance.now(),late=now-requested>48;
   if(restoring&&!moving&&late&&!yielded){queue(false,true,null,true);return}
   const until=deadline;
   const settled=moving&&until!==null&&now>=until&&!late;""")
sub('    // An explicit release or final eased zoom may already have spent','    // An explicit release or final eased zoom may already have spent')
# Limit the texture budget while retaining widths for large label sets.
sub("if(detached&&!metrics.ruler){","if(detached&&(!metrics.ruler||metrics.ruler.isContextLost?.())){")
sub('    const pen=new OffscreenCanvas(1,1)', '    metrics.ruler=null;\n    const pen=new OffscreenCanvas(1,1)')
sub('       face=fit.face={tile,ratio,selected,pen};', '''       // Bound the live raster cache independently of the text widths.
       const cache=metrics.tiles??=new Set();
       cache.delete(fit);
       if(cache.size>=48){
        const old=cache.values().next().value;
        old.face=null;cache.delete(old);
       }
       cache.add(fit);
       face=fit.face={tile,ratio,selected,pen};''')
sub("if(labelSource!==view.document.project.world.entities)movingSignMetrics.clear();","""if(labelSource!==view.document.project.world.entities){
   movingSignMetrics.clear();movingSignMetrics.tiles?.clear();
  }""")
# Keep the screen-space building index valid even when layers are filtered.
sub("if(!live&&!review&&plan===view.plan){\n   if(labelPlan!==plan)", "if(!live&&!review){\n   if(labelPlan!==plan)")
sub("""    const point=nwWorldToScreen({x:(left+right)/2,y:(top+bottom)/2},camera,width,height);
    if(point.x<0||point.x>width||point.y<0||point.y>height)continue;
    roofs.push({...point,dx:""","""    const x=width/2+((left+right)/2-camera.x)*camera.zoom;
    const y=height/2-((top+bottom)/2-camera.y)*camera.zoom;
    if(x<0||x>width||y<0||y>height)continue;
    const point={x,y};
    roofs.push({x,y,dx:""")
# Keep an already attached base behind the near view on a reversal. The
# foreground is opaque. If its pose no longer covers the screen, refresh
# the base transform before showing its exposed portion.
sub('  else if(cameraLayer.firstChild!==surface)cameraLayer.firstChild.remove();','')
# Stable readout node. Avoid discarding the text node every wheel tick.
sub('if(zoomReadout.textContent!==zoomText)zoomReadout.textContent=zoomText;', '''if(zoomReadout.textContent!==zoomText){
   const text=zoomReadout.firstChild;
   if(text?.nodeType===3&&!text.nextSibling)text.data=zoomText;
   else zoomReadout.textContent=zoomText;
  }''')

# Prepare currently visible plaques before the first gesture. Continue
# painting exact, unrounded labels on the real canvas at rest.
sub('function nwDrawTradeSigns(ctx,rows,width,height,roofs=[],metrics=null){','function nwDrawTradeSigns(ctx,rows,width,height,roofs=[],metrics=null,warm=false){')
sub('  if(ruler===ctx)setFont();','''  if(warm||ruler===ctx)setFont();
  const measure=warm?ctx:ruler;''')
sub('  let fitted=metrics?.get(row.text);\n   if(!fitted||fitted.limit!==limit){', '''  let fitted=metrics?.get(row.text);
   if(warm||!fitted||fitted.limit!==limit){''')
sub('let title=row.text,measured=ruler.measureText(title).width;','let title=row.text,measured=measure.measureText(title).width;')
sub("while(chars.length&&ruler.measureText(chars.join('')+'…').width>limit)chars.pop();","while(chars.length&&measure.measureText(chars.join('')+'…').width>limit)chars.pop();")
sub("title=chars.join('')+'…';measured=ruler.measureText(title).width;", "title=chars.join('')+'…';measured=measure.measureText(title).width;")
sub('    fitted={title,w:measured+20,limit};\n    if(metrics){','''    if(!fitted||fitted.title!==title||fitted.w!==measured+20||fitted.limit!==limit)
     fitted={title,w:measured+20,limit};
    if(metrics){''')
sub('   if(ratio>0&&ratio<=3){','   if(ratio>0&&ratio<=3&&(!warm||faceIndex<=48)){')
sub('     if(face&&!face.pen.isContextLost?.()){','     if(!warm&&face&&!face.pen.isContextLost?.()){')
sub('   if(ruler!==ctx)setFont();','   if(!warm&&ruler!==ctx)setFont();')
sub('  visibleSigns=nwDrawTradeSigns(ctx,rows,width,height,roofs,moving?movingSignMetrics:null);','''  // Prepare the visible set while settled, including its first font
  // lookup. Keep selection reviews, tool drafts and exports separate.
  const warm=!moving&&!live&&!review&&!!ctx.canvas?.ownerDocument&&
   el('nw-adaptive-navigation').checked&&el('nw-display-mode').value==='artistic';
  visibleSigns=nwDrawTradeSigns(ctx,rows,width,height,roofs,moving||warm?movingSignMetrics:null,warm);''')

# A train of slow wheel events can outlast the regular 300 ms quiet
# window. Learn its cadence without lengthening normal wheel gestures.
sub('function nwMapBacking(w,h,ratio){','''function nwWheelCadence(){
 let previous=-Infinity,interval=0,until=0;
 return {
  record(now){
   const gap=now-previous;
   previous=now;
   interval=gap>600||gap<0?0:Math.max(gap,interval*.75);
   until=interval>150?now+Math.min(600,interval*2):0;
  },
  deadline(){return until}
 };
}
function nwMapBacking(w,h,ratio){''')
sub(' const mapFrames=nwCreateMapFrames(win,(moving,restore)=>{',''' const scrollPace=nwWheelCadence();
 const mapFrames=nwCreateMapFrames(win,(moving,restore)=>{''')
sub('if(navigatorUI){mapFrames.resume();navigatorUI.wheel(delta,anchor,width,height);return;}','''if(navigatorUI){
   if(cameraPresenter)scrollPace.record(win.performance.now());
   mapFrames.resume();navigatorUI.wheel(delta,anchor,width,height);return;
  }''')
sub('     settleAt+=nwCameraCosts.get(ctx)>50?210:60;', '''     settleAt=Math.max(settleAt+(nwCameraCosts.get(ctx)>50?210:60),scrollPace.deadline());''')
# Reuse the same padded border canvas while the scale is close to
# its native resolution. Anchor its center to keep pan and zoom aligned.
sub(' // Retain only the transparent boundary pixels for a captured\n // small-screen pan. Placement and hit regions still follow every input.', ''' // Retain transparent settlement borders during pan and short zoom
 // steps. Placement and hit regions still follow every input.''')
sub('w>4096||h>4096||!layerShown||!gesture?.cameraPan||','w>4096||h>4096||!layerShown||(gesture&&!gesture.cameraPan)||')
sub('panInk.allowed!==allowed||panInk.zoom!==camera.zoom){','panInk.allowed!==allowed){')
sub('  const fits=ink.x!==undefined&&Math.abs(dx)<=px-2&&Math.abs(dy)<=py-2;', '''  let scale=camera.zoom/ink.zoom;
  const fits=ink.x!==undefined&&scale>=.86&&scale<=1.16&&
   Math.abs(dx)+width/2+2<=(width/2+px)*scale&&
   Math.abs(dy)+height/2+2<=(height/2+py)*scale;''')
sub("   ink.x=camera.x;ink.y=camera.y;dx=dy=0;\n  }\n  tile.style.transform='translate3d('+(dx-px)+'px,'+(dy-py)+'px,0)';","""   ink.x=camera.x;ink.y=camera.y;ink.zoom=camera.zoom;dx=dy=0;scale=1;
  }
  const left=width/2+dx-(width/2+px)*scale,top=height/2+dy-(height/2+py)*scale;
  tile.style.transform='translate3d('+left+'px,'+top+'px,0) scale('+scale+')';""")
Path('MappoStudio-RV4-11B.html').write_text(s)
