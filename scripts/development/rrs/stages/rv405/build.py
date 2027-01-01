from pathlib import Path
import hashlib
src=Path('MappoStudio-RV4-04B.html').read_text()
assert hashlib.sha256(src.encode()).hexdigest()==Path('rv405/base.sha256').read_text().split()[0]
def edit(a,b):
 global src
 assert src.count(a)==1,a
 src=src.replace(a,b)
i=src.index(' // The widest round bank')
j=src.index('  const profile=depths',i)
bounds=src[src.index('  let left=Infinity',i):src.index('  const pad=3*camera.zoom;',i)]
src=src[:i]+''' for(const body of bodies){
  const {x,y,w,h}=regions.get(body);
  // Keep mask winding and antialiasing identical even for disjoint islands.
  const masks=allWater;
  const shared=bodies.some(other=>{
   const r=regions.get(other);
   return other!==body&&r.x<x+w&&r.y<y+h&&r.x+r.w>x&&r.y+r.h>y;
  });
  const others=shared?allWater.filter(other=>other!==body):[];
'''+src[j:]
i=src.index(' function trace(target,rows)',src.index('function nwDrawWaterScene('))
src=src[:i]+''' // RV4-05. Bound work in backing pixels, including the widest bank
 // and a raster gutter. Keep full polygons for islands and shared water.
 const transform=ctx.getTransform(),regions=new Map();
 const W=ctx.canvas.width,H=ctx.canvas.height;
 const {a,b,c,d,e,f}=transform;
 const crop=a>0&&d>0&&Number.isFinite(a+d)&&b===0&&c===0&&e===0&&f===0&&
  ctx.globalCompositeOperation==='source-over'&&(!ctx.filter||ctx.filter==='none')&&
  !ctx.shadowBlur&&!ctx.shadowOffsetX&&!ctx.shadowOffsetY;
 function region(body){
  if(!crop)return {x:0,y:0,w:W,h:H};
'''+bounds+'''  const pad=3*camera.zoom;
  const x=Math.max(0,Math.floor((left-pad)*a)-3),y=Math.max(0,Math.floor((top-pad)*d)-3);
  return {x,y,w:Math.min(W,Math.ceil((right+pad)*a)+3)-x,h:Math.min(H,Math.ceil((bottom+pad)*d)+3)-y};
 }
 const allWater=bodies;
 bodies=bodies.filter(body=>{
  const r=region(body);regions.set(body,r);return r.w>0&&r.h>0;
 });
 if(!bodies.length)return true;
'''+src[i:]
edit("  for(const side of ['land','water']){","  if(crop&&profile&&!profile.edges.length)continue;\n  for(const side of ['land','water']){")
edit('target.clearRect(0,0,edge.width,edge.height);target.setTransform(transform);','target.clearRect(x,y,w,h);target.setTransform(transform);')
edit('else for(let layer=10;layer>=1;layer--){trace(target,[body]);','else {trace(target,[body]);for(let layer=10;layer>=1;layer--){')
edit("target.stroke();}\n  target.fillStyle='#000';target.globalCompositeOperation='destination-out';trace(target,bodies.filter(other=>other!==body));target.fill('nonzero');","target.stroke();}}\n  target.fillStyle='#000';if(others.length){target.globalCompositeOperation='destination-out';trace(target,others);target.fill('nonzero');}")
edit(":'destination-in';trace(target,bodies);",":'destination-in';trace(target,masks);")
edit('ctx.drawImage(edge,0,0);ctx.restore();','ctx.drawImage(edge,x,y,w,h,x,y,w,h);ctx.restore();')
i=src.index('   for(let y=0;y<128;y++)',src.index('function nwDrawWaterScene('))
j=src.index('   target.putImageData',i)
src=src[:i]+'''   const base=NW_WATER_COLORS[kind],color=nwAppearanceRGB(options.color)??base,variation=options.variation??1;
   for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    const p=nwWaterPixel(seed,kind,x,y),offset=(y*128+x)*4;
    for(let i=0;i<3;i++)image.data[offset+i]=Math.round(color[i]+(p[i]-base[i])*variation);
    image.data[offset+3]=255;
   }
'''+src[j:]
edit('   const light=side*(vx-.68*vy)', '''   // Projected toes stay within one drop of the rim. Keep the continuous
   // shadow path above intact, including road cutouts at the viewport edge.
   const pad=drop+4;
   if(Math.max(p.x,q.x)<-pad||Math.min(p.x,q.x)>width+pad||
      Math.max(p.y,q.y)<-pad||Math.min(p.y,q.y)>height+pad)continue;
   const light=side*(vx-.68*vy)''')
edit('  for(const {path,cx,cy,radius,reach} of mouths){','''  for(const {path,cx,cy,radius,reach} of mouths){
   const extent=reach+radius*2+4;
   if(cx<-extent||cy<-extent||cx>width+extent||cy>height+extent)continue;''')
Path('MappoStudio-RV4-05.html').write_text(src)
