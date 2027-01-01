from pathlib import Path
s=Path('MappoStudio-RV4-10.html').read_text()
a='function nwCameraPresentation(ctx,frame,options){'
assert s.count(a)==1
Path('MappoStudio-RV4-11.html').write_text(s.replace(a,Path('rv411/atlas.js').read_text()+'function nwCameraUncached(ctx,frame,options){'))
