from pathlib import Path
import hashlib
root=Path('rv407i')
s=Path('MappoStudio-RV4-07H.html').read_text()
assert hashlib.sha256(s.encode()).hexdigest()==(root/'base.sha256').read_text().split()[0]
def edit(old,new):
 global s
 assert s.count(old)==1,old
 s=s.replace(old,new)
# Render one padded scene. Only the label layout sees the inner viewport.
edit("function rel10dDraw(field,out,xy,camera,width,height,plan,gold){","function rel10dDraw(field,out,xy,camera,width,height,plan,gold,insetX=0,insetY=0){")
edit("if(p.x<30||p.x>width-30||p.y<28||p.y>height-45||p.span<4)continue;", "if(p.x<insetX+30||p.x>width-insetX-30||p.y<insetY+28||p.y>height-insetY-45||p.span<4)continue;")
edit("measureTerrain=false,motionSpan=0,detailSpan=0){","measureTerrain=false,motionSpan=0,detailSpan=0,insetX=0,insetY=0){")
edit("rel10dDraw(rel10dField,ctx,xy,camera,width,height,plan,terrainMode==='relief');","rel10dDraw(rel10dField,ctx,xy,camera,width,height,plan,terrainMode==='relief',insetX,insetY);")
edit('let x=anchor.x+3,y=anchor.y-20;', 'let x=anchor.x-insetX+3,y=anchor.y-insetY-20;')
edit('if(u<0||u+w>width||v<0||v+19>height)continue;', 'if(u<0||u+w>width-2*insetX||v<0||v+19>height-2*insetY)continue;')
edit('  ctx.fillStyle=stroke;ctx.fillRect(x,y,w,19);','  x+=insetX;y+=insetY;\n  ctx.fillStyle=stroke;ctx.fillRect(x,y,w,19);')
edit('{motionSpan=0,detailSpan=0,terrainOnly=false,','{motionSpan=0,detailSpan=0,insetX=0,insetY=0,terrainOnly=false,')
edit('terrainOnly,motion&&!terrainFrame,motionSpan,detailSpan);','terrainOnly,motion&&!terrainFrame,motionSpan,detailSpan,insetX,insetY);')
edit('function nwPanArtwork(ctx,frame,options,key,previous){','function nwPanArtwork(ctx,frame,options,key,previous,viewportLabels){')
edit(' const pan=nwPanArtwork(ctx,frame,options,key,previous);',' const pan=nwPanArtwork(ctx,frame,options,key,previous,viewportLabels);')
edit("  !yardUI?.busy?.()&&(options.terrainMode??'relief')==='relief'&&\n  (!viewportLabels||options.motion);","  !yardUI?.busy?.()&&(options.terrainMode??'relief')==='relief';")
edit(' // Manual heights and demonstration contours place labels against\n // viewport edges. They may travel with a transient preview, but their\n // settled positions must always be recomputed in the real viewport.', ''' // A label-bearing still is reusable at rest only at its original pose.
 // Moving crops may borrow it until the editor settles at a new pose.''')
edit(' if(options.restoring&&!previous)return null;', ' if(options.restoring&&!previous&&!viewportLabels)return null;')
edit(' if(options.restoring&&Math.abs(previous.camera.zoom/camera.zoom-1)>1e-12){',' if(!viewportLabels&&options.restoring&&Math.abs(previous.camera.zoom/camera.zoom-1)>1e-12){')
edit(' const px=Math.min(Math.ceil(bw/8),',' const px=Math.min(viewportLabels?Math.ceil(168*dpr):Infinity,Math.ceil(bw/8),')
edit(' const py=Math.min(Math.ceil(bh/8),',' const py=Math.min(viewportLabels?Math.ceil(72*dpr):Infinity,Math.ceil(bh/8),')
edit(' if(options.restoring&&previous.padded&&previous.ratio===dpr&&',''' const samePose=previous&&previous.camera.x===camera.x&&previous.camera.y===camera.y&&previous.camera.zoom===camera.zoom;
 if((viewportLabels?samePose:options.restoring)&&previous.padded&&previous.ratio===dpr&&''')
edit('   {...options,detailSpan:Math.max(width,height),yardUI:{frame(model){','''   {...options,detailSpan:Math.max(width,height),
    insetX:viewportLabels?px/dpr:0,insetY:viewportLabels?py/dpr:0,
    yardUI:{frame(model){''')
Path('MappoStudio-RV4-07I.html').write_text(s)
