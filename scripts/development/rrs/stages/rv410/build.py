from pathlib import Path
s=Path('MappoStudio-RV4-09.html').read_text()
a=s.index('const countryPaint=(()=>{')
b=s.index('\n})();',a)
p=s[a:b]
p=p.replace('const countryPaint=(()=>{','const countryPaint=(function countrySampler(background=false){')
i=p.index('  for(const road of plan.roads)')
j=p.index('  return {bins,large',i)
loop=p[i:j]
p=p[:i]+'''  if(packed){
   for(let i=0;i<packed.length;i+=7)
    segment({x:packed[i],y:packed[i+1]},{x:packed[i+2],y:packed[i+3]},packed[i+4],packed[i+5],!!packed[i+6]);
  }else walk(plan,segment);
'''+p[j:]
p=p.replace(' function index(plan){',' function walk(plan,segment){\n'+loop+' }\n function index(plan,packed){')
i=p.index('  const tile=typeof OffscreenCanvas')
j=p.index('  const developed=',i)
p=p[:i]+'''  let tile,c,pic,rgb;
  if(ctx){
   tile=typeof OffscreenCanvas==='function'?new OffscreenCanvas(n,n):ctx.canvas.ownerDocument.createElement('canvas');
   tile.width=tile.height=n;
   c=tile.getContext('2d');pic=c.createImageData(n,n);rgb=pic.data;
  }else rgb=new Uint8ClampedArray(n*n*4);
'''+p[j:]
i=p.index('  c.putImageData(pic,0,0);')
j=p.index(' function paint(ctx',i)
p=p[:i]+'''  if(!ctx)return {rgb,marks};
  c.putImageData(pic,0,0);
  return {tile,marks};
 }
'''+Path('rv410/worker.js').read_text()+p[j:]
p=p.replace('  let size=z>=4?64:z>=1?128:256;\n  while(size*z<(detailSpan||viewportSpan||Math.max(w,h))/10)size*=2;', '  const size=sizeAt(z,detailSpan||viewportSpan||Math.max(w,h));')
p=p.replace('    let chunk=cache.tiles.get(key);','''    let chunk=cache.tiles.get(key);
    if(chunk?.rgb)chunk=materialize(ctx,chunk,130);''')
p+='\n paint.warm=warm;\n return paint;'
s=s[:a]+p+s[b:]
i=s.index('function nwCameraPresentation(ctx,frame,options){')+len('function nwCameraPresentation(ctx,frame,options){')
s=s[:i]+'''
 const task=nwGroundJobs.get(ctx);
 if(task!==undefined){clearTimeout(task);nwGroundJobs.delete(ctx)}
 if(options.motion&&options.allowPreview!==false&&frame.view.mode==='artistic'&&
    frame.view.groundDetail&&countryCoverage&&!frame.scene.draft&&!options.live&&
    (options.terrainMode??'relief')==='relief'){
  const scene=frame.scene;
  // Yield the preview to the browser before preparing the settled view.
  // A newer camera request cancels the pending start.
  nwGroundJobs.set(ctx,setTimeout(()=>{
   nwGroundJobs.delete(ctx);
   countryPaint.warm(nwParcelPresentation(nwMatchingPlan(scene.plan,scene.project,scene.artwork,scene.matching)),frame.view);
  },16));
 }'''+s[i:]
s=s.replace('function nwCameraPresentation(ctx,frame,options){','const nwGroundJobs=new WeakMap();\nfunction nwCameraPresentation(ctx,frame,options){')
Path('MappoStudio-RV4-10.html').write_text(s)
