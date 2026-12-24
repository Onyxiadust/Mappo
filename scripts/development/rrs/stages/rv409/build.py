from pathlib import Path
s=Path('MappoStudio-RV4-08C.html').read_text()
def sub(a,b):
 global s
 assert s.count(a)==1,a
 s=s.replace(a,b)
sub(' const pad=Math.ceil(halo*Math.max(1,a,d));',''' // RV4-09. Bound the actual projected stroke, rather than padding the
 // unprojected rim for a possible road cut. Canvas shadow blur and
 // offsets use backing pixels. Include the source stroke and its blur.
 const shiftX=toes?0:dx*a,shiftY=toes?0:drop*d;
 const pad=Math.ceil(.21*drop*Math.max(a,d)+2*.44*drop+
  Math.max(Math.abs(dx*.28),drop*.22)+5);''')
for axis,scale in [('x','a'),('y','d')]:
 for op,sign in [('min','-'),('max','+')]:
  key=f'Math.{op}(p.{axis},q.{axis})*{scale}){sign}pad'
  sub(key,key.replace(')'+sign+'pad','+shift'+axis.upper()+')'+sign+'pad'))
sub(' const room=Math.sqrt(5000000/(bw*bh));',''' // When a change already requires fresh pixels, avoid rendering a
 // full eighth of a screen on each side. Keep the resulting footprint
 // stable across display switches and minor shifts at the new pose.
 const compact=!viewportLabels&&!!previous&&(previous.compact||
  Math.abs(previous.camera.zoom/camera.zoom-1)>1e-12||
  Math.abs(previous.camera.x-camera.x)*camera.zoom*dpr>bw/8||
  Math.abs(previous.camera.y-camera.y)*camera.zoom*dpr>bh/8);
 const room=Math.sqrt(5000000/(bw*bh));''')
sub('const px=Math.min(viewportLabels','const px=Math.min(compact?Math.ceil(64*dpr):Infinity,viewportLabels')
sub('const py=Math.min(viewportLabels','const py=Math.min(compact?Math.ceil(48*dpr):Infinity,viewportLabels')
sub('original:true,padded:true,separate};','original:true,padded:true,separate,compact};')
sub('  target.resetTransform();target.clearRect(x,y,w,h);target.setTransform(transform);','''  target.resetTransform();target.clearRect(x,y,w,h);
  // Only these pixels are copied. Limit full-canvas destination-in
  // compositing, including overlapping bodies, to this integer crop.
  target.save();
  if(crop){target.beginPath();target.rect(x,y,w,h);target.clip();}
  target.setTransform(transform);''')
sub("trace(target,masks);target.fill('nonzero');target.restore();","trace(target,masks);target.fill('nonzero');target.restore();target.restore();")
Path('MappoStudio-RV4-09.html').write_text(s)
