from pathlib import Path
import hashlib,sys
root=Path('rv407g')
s=Path('MappoStudio-RV4-07F.html').read_text()
assert hashlib.sha256(s.encode()).hexdigest()==(root/'base.sha256').read_text().split()[0]
def edit(a,b):
 global s
 assert s.count(a)==1,a
 s=s.replace(a,b)
edit('#nw-map{height:100%;width:100%}', '''#nw-map{height:100%;width:100%;position:relative}
 .nw-camera-layer>canvas{position:absolute;left:0;top:0;width:auto;height:auto;max-width:none;max-height:none;transform-origin:0 0;will-change:transform;pointer-events:none}''')
edit('  if(model)yardUI?.frame(model);\n  ctx.save();','''  if(model)yardUI?.frame(model);
  if(options.presentLayer?.(image,x,y,scale,width,height))return image.stats;
  ctx.save();''')
edit(' const budget=nwCreateNavigationBudget();', (root/'layer.js').read_text()+' const budget=nwCreateNavigationBudget();')
edit('  if(!repeat){syncWaterControls();','''  layerShown=false;
  if(!repeat){syncWaterControls();''')
edit("integration.reportFault(error,{stage:'render'});}","integration.reportFault(error,{stage:'render'});}finally{if(!layerShown)dropCameraLayer();}")
edit('restoring,motion:adaptive&&navigating&&!restoring,yardUI,','restoring,motion:adaptive&&navigating&&!restoring,presentLayer:presentCameraLayer,yardUI,')
if '--trial' not in sys.argv:
 # Keep the original editor path on engines where the transform regressed
 # pan timing or has not been measured. No browser data is stored.
 edit(' const budget=nwCreateNavigationBudget();', r""" const cameraPresenter=/Firefox\/[0-9]+/.test(win.navigator?.userAgent||'')?presentCameraLayer:null;
 const budget=nwCreateNavigationBudget();""")
 edit('presentLayer:presentCameraLayer,','presentLayer:cameraPresenter,')
 edit('#nw-map{height:100%;width:100%;position:relative}', '#nw-map{height:100%;width:100%} .nw-camera-layer+#nw-map{position:relative}')
Path('MappoStudio-RV4-07G.html').write_text(s)
