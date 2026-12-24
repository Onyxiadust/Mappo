from pathlib import Path
s=Path('MappoStudio-RV4-08B.html').read_text()
def sub(a,b):
 global s
 assert s.count(a)==1,a
 s=s.replace(a,b)
s=s[:s.index('// RV4-08B. One opaque')]+Path('rv408c/base.js').read_text()+s[s.index('function nwRenderPresentation('):]
sub('overlay=null,baseOnly=false){','overlay=null,captureBase=null){')
sub(' if(baseOnly)return cliffDepths;', ' if(captureBase)captureBase(ctx.canvas,cliffDepths);')
sub('baseOwner=null,baseOnly=false,','baseOwner=null,')
sub(' const terrainFrame=motion&&!physical',' const base=baseOwner?nwStillBase(baseOwner,scene,view,detailSpan,contrastOutlines):null;\n const terrainFrame=motion&&!physical')
sub('   baseOwner?nwStillBase(baseOwner,scene,view,detailSpan,contrastOutlines):null;', '   base?.frame;')
sub('contourOverlay,baseOnly);\n if(terrainOnly||baseOnly)', 'contourOverlay,base?.capture);\n if(terrainOnly)')
sub('  image.stats=nwRenderPresentation(target,{scene,view:{...view,width:image.w,height:image.h}},','  image.stats=nwRenderPresentation(target,{scene,view:{...view,camera:image.camera,width:image.w,height:image.h}},')
sub(' const store=nwCliffStores.get(ctx);\n if(store)nwCliffStores.set(target,store);',''' // Rebuild the upper layers at the existing centre only when the
 // requested viewport is a sharp crop with half its gutter remaining.
 let left=px,top=py;
 const base=!viewportLabels&&nwStillBases.get(ctx);
 if(base&&base.key[0]===scene&&base.camera.zoom===camera.zoom&&
    base.frame.canvas.width===w&&base.frame.canvas.height===h&&base.frame.dpr===dpr){
  const dx=(camera.x-base.camera.x)*camera.zoom*dpr,dy=(base.camera.y-camera.y)*camera.zoom*dpr;
  if(Math.abs(dx)<=Math.min(12,px/2)&&Math.abs(dy)<=Math.min(12,py/2)&&
     Math.abs(dx-Math.round(dx))<1e-6&&Math.abs(dy-Math.round(dy))<1e-6){
   image.camera={...base.camera};left+=Math.round(dx);top+=Math.round(dy);
  }
 }
 const store=nwCliffStores.get(ctx);
 if(store)nwCliffStores.set(target,store);''')
sub(' return copy(image,px,py);',' return copy(image,left,top);')
sub('if(!bw||!bh||bw*bh>5000000||bw>8192||bh>8192||Math.abs(width*dpr-bw)>.51||Math.abs(height*dpr-bh)>.51){\n   const result=nwRenderPresentation(ctx,frame,options);','''if(!bw||!bh||bw*bh>5000000||bw>8192||bh>8192||Math.abs(width*dpr-bw)>.51||Math.abs(height*dpr-bh)>.51){
   // Large views have no padded still. Reuse only at the exact pose.
   const result=nwRenderPresentation(ctx,frame,!viewportLabels&&!options.overview&&!options.restoring?
    {...options,baseOwner:ctx}:options);''')
Path('MappoStudio-RV4-08C.html').write_text(s)
