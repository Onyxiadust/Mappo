from pathlib import Path
import hashlib
s=Path('MappoStudio-RV4-07I.html').read_text()
assert hashlib.sha256(s.encode()).hexdigest()==Path('rv407j/base.sha256').read_text().split()[0]
def edit(a,b):
 global s
 assert s.count(a)==1,a
 s=s.replace(a,b)
edit('gold,insetX=0,insetY=0){','gold,insetX=0,insetY=0,overlay=null){')
edit('detailSpan=0,insetX=0,insetY=0){','detailSpan=0,insetX=0,insetY=0,overlay=null){')
edit('insetY=0,terrainOnly=false','insetY=0,contourOverlay=null,terrainOnly=false')
edit('motionSpan,detailSpan,insetX,insetY);','motionSpan,detailSpan,insetX,insetY,contourOverlay);')
edit("terrainMode==='relief',insetX,insetY);","terrainMode==='relief',insetX,insetY,overlay);")
edit(' const taken=[],avoid=[];', ' const avoid=[];')
edit(""" ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
 candidates.sort((a,b)=>b.major-a.major||b.span-a.span);
 for(const p of candidates){
  if(p.x<insetX+30||p.x>width-insetX-30||p.y<insetY+28||p.y>height-insetY-45||p.span<4)continue;""",""" candidates.sort((a,b)=>b.major-a.major||b.span-a.span);
 // The immutable candidates belong to the padded map. Only the
 // visible rectangle and spacing decisions change after a short pan.
 function place(left,top,w,h){
 const taken=[];
 for(const p of candidates){
  if(p.x<left+30||p.x>left+w-30||p.y<top+28||p.y>top+h-45||p.span<4)continue;""")
edit("""  taken.push(p);
  ctx.fillStyle='#fff8e5ea';""","""  taken.push(p);
 }
 return taken;
 }
 function draw(ctx,items){
 ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
 for(const p of items){
  ctx.fillStyle='#fff8e5ea';""")
edit(""" }
 finish();
}

// Render the countryside""",""" }
 }
 if(overlay){
  let items=[],lastX,lastY;
  overlay.paintContours=(target,x,y,scale,w,h,settled)=>{
   if(settled&&(x!==lastX||y!==lastY)){
    items=place(x,y,w,h);lastX=x;lastY=y;
   }
   target.save();
   target.scale(scale,scale);target.translate(-x,-y);
   draw(target,items);target.restore();
  };
 }else draw(ctx,place(insetX,insetY,width-2*insetX,height-2*insetY));
 finish();
}

// Render the countryside""")
edit(' const room=Math.sqrt(5000000/(bw*bh));',""" // Manual height tags still depend on the native collision grid.
 const separate=viewportLabels&&scene.plan.areas.every(a=>a.kind!=='terrainBand'||a.generatedTerrain||a.id.startsWith(rel10dPrefix));
 const room=Math.sqrt(5000000/(bw*bh));""")
edit('viewportLabels?Math.ceil(168*dpr)','viewportLabels&&!separate?Math.ceil(168*dpr)')
edit('viewportLabels?Math.ceil(72*dpr)','viewportLabels&&!separate?Math.ceil(72*dpr)')
edit('  return image;\n }\n const samePose','  image.paintContours?.(ctx,x/dpr,y/dpr,1,width,height,true);\n  return image;\n }\n const samePose')
edit('if((viewportLabels?samePose:options.restoring)&&previous.padded','if((viewportLabels?(samePose||previous?.separate&&previous.camera.zoom===camera.zoom):options.restoring)&&previous.padded')
edit('original:true,padded:true};','original:true,padded:true,separate};')
edit('    insetX:viewportLabels?', '    contourOverlay:separate?image:null,\n    insetX:viewportLabels?')
edit('  if(options.presentLayer?.(image,x,y,scale,width,height))return image.stats;',"""  if(options.presentLayer?.(image,x,y,scale,width,height)){
   image.paintContours?.(ctx,x,y,scale,width,height,false);
   return image.stats;
  }""")
edit('  ctx.restore();\n  return image.stats;','  ctx.restore();\n  image.paintContours?.(ctx,x,y,scale,width,height,false);\n  return image.stats;')
edit(' // A label-bearing still is reusable at rest only at its original pose.\n // Moving crops may borrow it until the editor settles at a new pose.', ' // Manual tags require the original pose. Contour numbers can be repositioned independently.')
edit('   if(Math.abs(crop.x*dpr-x)<1e-6&&Math.abs(crop.y*dpr-y)<1e-6&&','''   // Recenter at rest before the next short drag can exhaust the gutter.
   const reserve=!previous.separate||(Math.abs(x-px)<=px/2&&Math.abs(y-py)<=py/2);
   if(reserve&&Math.abs(crop.x*dpr-x)<1e-6&&Math.abs(crop.y*dpr-y)<1e-6&&''')
Path('MappoStudio-RV4-07J.html').write_text(s)
