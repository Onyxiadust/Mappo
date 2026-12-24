from pathlib import Path
import hashlib
s=Path('MappoStudio-RV4-07L.html').read_text()
assert hashlib.sha256(s.encode()).hexdigest()==Path('rv408/base.sha256').read_text().split()[0]
def edit(a,b):
 global s
 assert s.count(a)==1,a
 s=s.replace(a,b)
edit(' if((viewportLabels?(samePose||previous?.separate&&previous.camera.zoom===camera.zoom):options.restoring)&&previous.padded&&previous.ratio===dpr&&',''' // A full-resolution still also covers ordinary repaints and small
 // keyboard moves. Never promote a scaled motion image to a settled view.
 const sameScale=previous?.camera.zoom===camera.zoom;
 const reusable=viewportLabels?(samePose||previous?.separate&&sameScale)
  :sameScale||(options.restoring&&previous&&Math.abs(previous.camera.zoom/camera.zoom-1)<=1e-12);
 if(reusable&&previous.original&&previous.padded&&previous.ratio===dpr&&''')
edit('const reserve=!previous.separate||','const reserve=(!previous.separate&&options.restoring)||')
edit("    delete previous.displayStats;", """    // A reused full-detail image still contains its cliff shadows.
    // Count those as used so the next real render keeps warm stamps.
    const shadowStore=nwCliffStores.get(ctx);
    if(shadowStore?.active)for(const stamp of shadowStore.items.values()){
     if(stamp.used===shadowStore.frame-1)stamp.used=shadowStore.frame;
    }
    delete previous.displayStats;""")
Path('MappoStudio-RV4-08.html').write_text(s)
