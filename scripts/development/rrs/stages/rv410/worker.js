 // RV4-10. Share the identical sampler with the embedded worker. Only
 // numeric segment geometry crosses the boundary, never editor objects.
 function materialize(ctx,{rgb,marks},n){
  const tile=typeof OffscreenCanvas==='function'?new OffscreenCanvas(n,n):ctx.canvas.ownerDocument.createElement('canvas');
  if(tile.width!==n)tile.width=n;
  if(tile.height!==n)tile.height=n;
  const c=tile.getContext('2d'),pic=c.createImageData(n,n);
  pic.data.set(rgb);c.putImageData(pic,0,0);
  return {tile,marks};
 }
 if(background){
  let source;
  self.onmessage=({data:{packed,jobs}})=>{
   if(packed)source=index(null,packed);
   // While the map thread is painting, keep sampling without waiting
   // for it to acknowledge every packet. Publish early partial results.
   let rows=[],transfer=[],remaining=jobs.length;
   for(const [key,x,y,size] of jobs){
    const {rgb,marks}=makeTile(null,source,x,y,size,128);
    const detail=new Float64Array(marks);
    rows.push({key,rgb,marks:detail});transfer.push(rgb.buffer,detail.buffer);
    if(!--remaining||rows.length===4){
     self.postMessage({rows,remaining},transfer);
     rows=[];transfer=[];
    }
   }
  };
  return;
 }
 function sizeAt(z,span){
  let size=z>=4?64:z>=1?128:256;
  while(size*z<span/10)size*=2;
  return size;
 }
 let port=null,owner=null,busy=null,pending=null,idle=null,disabled=false;
 function stop(failed){
  clearTimeout(idle);port?.terminate();
  port=owner=busy=pending=null;disabled=failed;
 }
 function dispatch(){
  if(busy||!pending)return;
  try{
   const {cache,plan,jobs}=pending,batch=[];
   while(jobs.length&&batch.length<8){
    const job=jobs.pop();
    if(!cache.tiles.has(job[0]))batch.push(job);
   }
   if(!jobs.length)pending=null;
   if(!batch.length)return;
   if(!port){
    const url=URL.createObjectURL(new Blob(['('+countrySampler.toString()+')(true)'],{type:'text/javascript'}));
    try{port=new Worker(url,{name:'Mappo Ground'})}finally{URL.revokeObjectURL(url)}
    const active=port;
    port.onerror=port.onmessageerror=e=>{
     e.preventDefault?.();if(active===port)stop(true);
    };
    port.onmessage=({data})=>{
     if(active!==port||!busy)return;
     const completed=busy;
     // A new map can replace the queued work during this batch.
     if(!pending||pending.cache===completed)for(const row of data.rows){
      if(completed.tiles.has(row.key))continue;
      completed.tiles.set(row.key,row);
      if(completed.tiles.size>160)completed.tiles.delete(completed.tiles.keys().next().value);
     }
     if(!data.remaining){busy=null;dispatch()}
    };
   }
   let packed;
   if(cache!==owner){
    const values=[];
    walk(plan,(a,b,half,span,lot)=>values.push(a.x,a.y,b.x,b.y,half,span,+lot));
    packed=new Float64Array(values);owner=cache;
   }
   busy=cache;
   port.postMessage({packed,jobs:batch},packed?[packed.buffer]:[]);
  }catch{stop(true)}
 }
 function warm(plan,{camera,width,height}){
  if(disabled||typeof Worker!=='function')return;
  const z=camera.zoom;
  if(!(z>0&&Number.isFinite(z+width+height+camera.x+camera.y)))return;
  const size=sizeAt(z,Math.max(width,height)),span=size*z;
  const ox=width/2-camera.x*z,oy=height/2+camera.y*z;
  let cache=caches.get(plan);
  if(!cache){cache=index(plan);caches.set(plan,cache)}
  const jobs=[];
  for(let x=Math.floor(-ox/span);x<Math.ceil((width-ox)/span);x++)
   for(let y=Math.floor((oy-height)/span);y<Math.ceil(oy/span);y++){
    const key=size+':'+x+':'+y;
    if(!cache.tiles.has(key))jobs.push([key,x,y,size]);
   }
  pending=jobs.length?{cache,plan,jobs}:null;
  if(pending||port){
   clearTimeout(idle);idle=setTimeout(()=>stop(false),30000);
   dispatch();
  }
 }
