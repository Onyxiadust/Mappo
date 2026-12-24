from pathlib import Path
s=Path('MappoStudio-RV4-11.html').read_text()
def sub(a,b):
 global s
 assert s.count(a)==1,(s.count(a),a[:100])
 s=s.replace(a,b)
sub('function nwDrawCameraFrame(ctx,frame,options){',Path('rv411fix/travel.js').read_text()+'\nfunction nwDrawCameraFrame(ctx,frame,options){')
sub('const roofStats=nwCameraPresentation(ctx,nwComposePresentation(', 'const roofStats=nwTravelPresentation(ctx,nwComposePresentation(')
sub(' if(options.motion||!ctx.getTransform', ''' if(options.motion&&options.travelSheet)return nwTravelMotion(ctx,frame,options,options.travelSheet);
 if(options.motion||!ctx.getTransform''')
sub('&&(nwCameraImages.has(ctx)||nwMotionSurfaces.has(ctx)', '&&(nwTravelSheets.get(ctx)?.active||nwCameraImages.has(ctx)||nwMotionSurfaces.has(ctx)')
sub('function presentCameraLayer(image,x,y,scale,width,height){','function presentCameraLayer(image,x,y,scale,width,height,below=null,ground=""){')
sub('  if(cameraLayer.firstChild!==surface)cameraLayer.replaceChildren(surface);','''  if(below){
   const under=below.image.surface;
   if(cameraLayer.firstChild!==under||cameraLayer.lastChild!==surface)cameraLayer.replaceChildren(under,surface);
   under.style.transform='translate3d('+(-below.x*below.scale)+'px,'+(-below.y*below.scale)+'px,0) scale('+below.scale+')';
  }else if(cameraLayer.firstChild!==surface||cameraLayer.childElementCount>1)cameraLayer.replaceChildren(surface);
  if(ground&&cameraLayer.ground!==ground){cameraLayer.style.backgroundColor=ground;cameraLayer.ground=ground;}''')
sub("+(scale/ratio)+')';", """+(scale/ratio)+(image.ratioY?','+(scale/image.ratioY):'')+')';""")
sub("el('nw-display-mode').value!=='physical'&&navigatorUI?.holdZoomPreview(", "el('nw-display-mode').value==='hybrid'&&navigatorUI?.holdZoomPreview(")
sub("return {update,stop,wheel,keydown,get space(){return space;},","return {update,stop,wheel,keydown,get space(){return space;},get inMotion(){return !!zoom||keys.size>0||!!drag;},")
sub('hoverPoint=point;if(gesture||hoverFrame!==null)return;', '''// Do not let a pointer move race a wheel tick with a synchronous hover paint.
  if(navigatorUI?.inMotion||mapFrames.pending()&&nwTravelSheets.get(ctx)?.active){
   hoverPoint=point;return;
  }
  hoverPoint=point;if(gesture||hoverFrame!==null)return;''')
sub('if(queued&&hoverFrame!==null){','''if(restoring&&!gesture&&hoverPoint&&hoverFrame===null)updateHover(false);
  if(queued&&hoverFrame!==null){''')
sub('   updateHover(false);\n  }\n  if(stubCache','   if(!navigating)updateHover(false);else hoverFrame=null;\n  }\n  if(stubCache')
# Defer the expensive settle until the whole wheel history group is quiet.
sub("    // Wheel easing already waited for quiet. On expensive maps avoid\n    // presenting a final moving frame after the wheel has stopped.\n    if(adaptive&&settleAt!==null&&nwCameraCosts.get(ctx)>50)\n     settleAt=Math.min(settleAt,Math.max(settleAt-30,win.performance.now()));",'''    // Slow decorative passes must not start between wheel detents.
    // The gesture's history already groups inputs up to 300 ms apart.
    if(adaptive&&settleAt!==null&&el('nw-display-mode').value==='artistic')
     settleAt+=nwCameraCosts.get(ctx)>50?210:60;''')
sub(" },()=>budget.delay(!!gesture));",""" },()=>!gesture&&nwCameraCosts.get(ctx)>50?300:budget.delay(!!gesture));""")
sub("win.performance.now()+40);","win.performance.now()+(nwCameraCosts.get(ctx)>50?140:40));")
sub("  },16));\n }\n if(options.motion&&options.travelSheet","  },64));\n }\n if(options.motion&&options.travelSheet")
Path('MappoStudio-RV4-11A.html').write_text(s)
