from pathlib import Path
import hashlib
src=Path('MappoStudio-RV4-03.html').read_text()
assert hashlib.sha256(src.encode()).hexdigest()=='483ebcc5bd48fc6f49ce37b0bcbfc496db4ae64de22fc44812caa16b4f5ae27d'
def edit(a,b):
 global src
 assert src.count(a)==1,a
 src=src.replace(a,b)
edit('const res=128,span=size*z;', 'const span=size*z;')
edit("""    let chunk=cache.tiles.get(key);
    if(!chunk)chunk=makeTile(ctx,cache,X,Y,size,res);
    else cache.tiles.delete(key);
    cache.tiles.set(key,chunk);
    if(cache.tiles.size>160)cache.tiles.delete(cache.tiles.keys().next().value);""","""    // Only the padded navigation pass supplies viewportSpan. Borrow
    // exact tiles when available and keep new preview samples transient.
    let chunk=cache.tiles.get(key);
    const preview=viewportSpan&&!chunk;
    const res=preview?(size===64?64:32):128;
    if(!chunk)chunk=makeTile(ctx,cache,X,Y,size,res);
    if(!preview){
     cache.tiles.delete(key);
     cache.tiles.set(key,chunk);
     if(cache.tiles.size>160)cache.tiles.delete(cache.tiles.keys().next().value);
    }""")
edit('const dpr=Math.min(ratio,8190/w,8190/h,Math.sqrt(8360000/(w*h)));','const dpr=Math.min(ratio,sample.ms>100?.8:ratio,8190/w,8190/h,Math.sqrt(8360000/(w*h)));')
edit('function drawParcelYards(ctx,plan,project,source,existing,view,appearance=null,editor=null){',Path('rv403b/yards.js').read_text()+'function drawParcelYards(ctx,plan,project,source,existing,view,appearance=null,editor=null,motion=false){')
edit(' drawVerge(ctx,items,view);',''' if(motion&&view.camera.zoom<3&&items.length>=100&&items===data.items&&nwMotionYards(ctx,items,project,view))return;
 nwPaintYardItems(ctx,items,project,view);
}
function nwPaintYardItems(ctx,items,project,view){
 drawVerge(ctx,items,view);''')
edit('data.instances,view,scene.appearance,yardUI);','data.instances,view,scene.appearance,yardUI,motion&&!live);')
edit('{nwMotionSurfaces.delete(ctx);nwTerrainSamples.delete(ctx);}', '{nwMotionSurfaces.delete(ctx);nwTerrainSamples.delete(ctx);nwMovingYards.delete(ctx);}')
edit('return overview||adaptive&&navigating&&nwMotionSurfaces.has(ctx);','return overview||adaptive&&navigating&&(nwMotionSurfaces.has(ctx)||nwMovingYards.has(ctx));')
Path('MappoStudio-RV4-03B.html').write_text(src)
