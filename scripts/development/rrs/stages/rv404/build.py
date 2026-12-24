from pathlib import Path
import hashlib
src=Path('MappoStudio-RV4-03B.html').read_text()
expected=Path('rv404/base.sha256').read_text().split()[0]
assert hashlib.sha256(src.encode()).hexdigest()==expected
def edit(a,b):
 global src
 assert src.count(a)==1,a
 src=src.replace(a,b)
edit('const nwMovingYards=new WeakMap();',Path('rv404/visible.js').read_text()+'const nwMovingYards=new WeakMap();')
edit('const key=[items,project,width,height,ratio,vergeDensity];','const key=[items,project,width,height,ratio,vergeDensity,camera.zoom>=3];')
edit('if(motion&&view.camera.zoom<3&&items.length>=100&&items===data.items&&nwMotionYards','if(motion&&items.length>=100&&items===data.items&&nwMotionYards')
edit(' nwPaintYardItems(buffer,items,project,{...view,width:w,height:h,dpr});',''' const padded={...view,width:w,height:h,dpr};
  nwPaintYardItems(buffer,nwVisibleYards(items,padded),project,padded);''')
edit(' nwPaintYardItems(ctx,items,project,view);',' nwPaintYardItems(ctx,nwVisibleYards(items,view),project,view);')
Path('MappoStudio-RV4-04.html').write_text(src)
