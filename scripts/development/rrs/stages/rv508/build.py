"""Rebuild RV5-08 from the exact RV5-07 offline file."""
from pathlib import Path
import hashlib,labels
here=Path(__file__).resolve().parent
root=here.parent
src=(root/'MappoStudio-RV5-07.html').read_text()
assert hashlib.sha256(src.encode()).hexdigest()=='c46b35409dc83fbb9d750f636e82e8ffc9c3980159332b0eb7f21a19564c1cc7'
def swap(old,new):
 global src
 assert src.count(old)==1,(old[:90],src.count(old))
 src=src.replace(old,new)
src=labels.apply(src)
swap(" canvas.addEventListener('contextlost',()=>{stillArt=null;});\n function presentEditor(ctx,frame,options,navigating){",
     (here/'ink.js').read_text()+""" canvas.addEventListener('contextlost',()=>{stillArt=null;lastInk=null;});
 function presentEditor(ctx,frame,options,navigating,ink){""")
swap("""  }else{
   ctx.save();ctx.resetTransform();ctx.drawImage(image.surface,0,0);ctx.restore();
   if(image.model)yardUI.frame(image.model);
  }
  // The ordinary camera""","""  }
  if(ink)ink.current=editorInk(ctx,image,scene,options,navigating);
  if(hit){
   const rects=ink&&planInk(ink.previous,ink.current);
   if(rects)restoreInk(ctx,image,ink,rects);
   else{ctx.save();ctx.resetTransform();ctx.drawImage(image.surface,0,0);ctx.restore();}
   if(image.model)yardUI.frame(image.model);
  }
  // The ordinary camera""")
swap("""  if(!image||!key.every((v,i)=>v===image.key[i])||image.surface.getContext('2d').isContextLost?.()){
   stillArt=null;""","""  const hit=image&&key.every((v,i)=>v===image.key[i])&&!image.surface.getContext('2d').isContextLost?.();
  if(!hit){
   stillArt=null;""")
swap(" function paintScene(navigating,queued,restoring,repeat){",""" function paintScene(navigating,queued,restoring,repeat){
  const ink={previous:lastInk};
  lastInk=null;""")
swap("end:gesture.end}:null},navigating);","end:gesture.end}:null},navigating,ink);")
swap("live,width,height,adaptive&&navigating&&!restoring);","live,width,height,adaptive&&navigating&&!restoring,ink.current?.signs,ink.intersects);")
swap("nwDrawAreaHandles(ctx,visibleAreaHandles(view,width,height,live||vertexLive),","nwDrawAreaHandles(ctx,ink.current?ink.current.grips:visibleAreaHandles(view,width,height,live||vertexLive),")
swap("  navigatorUI?.update();\n  const zoomReadout=", """  lastInk=ink.current??null;
  navigatorUI?.update();
  const zoomReadout=""")
swap("  if(!retained&&!live&&surveyMode===", "  if(!ink.local&&!retained&&!live&&surveyMode===")
swap("  lastInk=ink.current??null;", """  if(ink.current&&canvas.hasAttribute('data-road-profile')){
   // The chart is painted last over the scene. Remember both possible
   // positions so the next render can remove it even after deselection.
   for(const x of [0,width-344])ink.current.boxes.push({x0:x,x1:x+344,y0:height-184,y1:height});
  }
  lastInk=ink.current??null;""")
(root/'MappoStudio-RV5-08.html').write_text(src)
print('RV5-08',hashlib.sha256(src.encode()).hexdigest())
