from pathlib import Path
def install(src):
 def swap(a,b):
  nonlocal src
  assert src.count(a)==1,(a[:80],src.count(a))
  src=src.replace(a,b)
 swap('function shoreProfile(body,',Path(__file__).with_name('paint.js').read_text()+'\nfunction shoreProfile(body,')
 swap(" if(side==='land'){\n  band(tint(-32)", """ if(profile.living)return paintLivingShore(ctx,profile,side,z,bank,color,band);
 if(side==='land'){
  band(tint(-32)""")
 swap("if(!bodies.length)return false;const doc=ctx.canvas?.ownerDocument;if(!doc?.createElement)return false;", """if(!bodies.length)return false;
 const doc=ctx.canvas?.ownerDocument??(typeof OffscreenCanvas==='function'?{createElement:()=>new OffscreenCanvas(1,1)}:null);
 if(!doc?.createElement)return false;
 const coverage=view.groundDetail===false?0:countryCoverage/100;""")
 swap("  const pad=3*camera.zoom;","  const pad=(coverage?13:3)*camera.zoom;")
 swap("  const profile=depths&&['lake','river'].includes(body.waterKind)?", """  const profile=coverage?livingShoreProfile(body,xy,camera.zoom,width,height,coverage,depths):depths&&['lake','river'].includes(body.waterKind)?""")
 swap("  if(terrain&&pass==='cascade')for(const body of rows){", """  if(kind==='lake'&&coverage&&!options.color)for(const body of rows){
   const rings=livingBanks(body).filter(r=>r.wetland);
   if(rings.length){
    trace(ctx,[{polygons:rings.map(r=>r.poly)}]);
    ctx.fillStyle='rgba(99,149,118,'+(.61*coverage)+')';ctx.fill('nonzero');
   }
  }
  if(terrain&&pass==='cascade')for(const body of rows){""")
 swap("[],nwEstateSurface(styled),null,roofs,scenery", """[],nwEstateSurface(styled),mode==='relief'?
  (target,bodies,depths,terraces)=>nwDrawWaterScene(target,bodies,{camera,width:w,height:h},scene.worldId,depths,terraces):null,roofs,scenery""")
 return src
