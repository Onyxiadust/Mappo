from pathlib import Path
import hashlib
src=Path('MappoStudio-RV4-02.html').read_text()
assert hashlib.sha256(src.encode()).hexdigest()=='1ed3fc96faf523ddcdc80c5eca7e19d5eb43285f74f4e5c024df8ce32e9b6030'
def edit(a,b):
 global src
 assert src.count(a)==1,a
 src=src.replace(a,b)
edit('mountainDraft=null,coverAmount=0){','mountainDraft=null,coverAmount=0,terrainFrame=null,terrainOnly=false,measureTerrain=false){')
start=src.index(" ctx.fillStyle='#e6e5d8';ctx.fillRect(0,0,width,height);",src.index('function nwDrawNative('))
end=src.index(' const waterBodies=plan.areas.filter',start)
block=src[start:end]
outside=''
for key in ['const terraces=','const selected=']:
 line=next(l for l in block.splitlines(True) if l.startswith(' '+key))
 outside+=line
 block=block.replace(line,'')
block=block.replace(' const cliffDepths=new Map();','').replace(' const rel10dField=rel10dSurface(terraces);',' rel10dField=rel10dSurface(terraces);')
src=src[:start]+outside+""" const terrainStart=measureTerrain?performance.now():0;
 let rel10dField=null;
 const cliffDepths=terrainFrame?.depths??new Map();
 if(terrainFrame){
  const {canvas,x,y,dpr,scale}=terrainFrame;
  ctx.save();ctx.imageSmoothingEnabled=true;
  ctx.drawImage(canvas,x*dpr,y*dpr,width*dpr/scale,height*dpr/scale,0,0,width,height);
  ctx.restore();
 }else{
"""+block+""" }
 if(terrainOnly)return cliffDepths;
 if(measureTerrain&&!nwTerrainSamples.has(ctx))
  nwTerrainSamples.set(ctx,{plan,zoom:camera.zoom,ms:performance.now()-terrainStart});
"""+src[end:]
edit('function nwRenderPresentation(ctx,{scene,view},{yardUI=null,',Path('rv403/motion.js').read_text()+'function nwRenderPresentation(ctx,{scene,view},{terrainOnly=false,motion=false,yardUI=null,')
edit(' nwDrawNative(ctx,plan,camera,width,height,selected,preview,hover,marquee,',''' const terrainFrame=motion&&!physical&&!mountainDraft&&!live
  ?nwMotionTerrain(ctx,scene,view,plan,{selected,overview,terrainMode,keepRoofs,contrastOutlines}):null;
 const depths=nwDrawNative(ctx,plan,camera,width,height,selected,preview,hover,marquee,''')
edit('mountainDraft,!physical&&view.groundDetail?countryCoverage:0);','mountainDraft,!physical&&view.groundDetail?countryCoverage:0,terrainFrame,terrainOnly,motion&&!terrainFrame);\n if(terrainOnly)return depths;')
edit('),{yardUI,overview,contrastOutlines:', '),{motion:adaptive&&navigating&&!restoring,yardUI,overview,contrastOutlines:')
edit('  yardUI.begin(view);','  if(!adaptive||!navigating||restoring){nwMotionSurfaces.delete(ctx);nwTerrainSamples.delete(ctx);}\n  yardUI.begin(view);')
edit("function paint(ctx,plan,camera,w,h,amount){","function paint(ctx,plan,camera,w,h,amount,viewportSpan=0){")
edit("while(size*z<Math.max(w,h)/10)","while(size*z<(viewportSpan||Math.max(w,h))/10)")
edit("countryPaint(ctx,plan,camera,width,height,coverAmount);","countryPaint(ctx,plan,camera,width,height,coverAmount,terrainOnly);")
edit("  return overview;","  return overview||adaptive&&navigating&&nwMotionSurfaces.has(ctx);")
Path('MappoStudio-RV4-03.html').write_text(src)
