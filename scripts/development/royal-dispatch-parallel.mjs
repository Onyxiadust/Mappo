// RD-10. Only compare drawing rows. No proposed entities, history or receipts.
function rdBits(data){
 const changed=new Uint8Array(data.length/17);
 for(let i=0,k=0;i<changed.length;i++,k+=17){
  changed[i]=data[k];
  for(let j=1;j<=8;j++)if(!Object.is(data[k+j],data[k+8+j])){changed[i]=1;break;}
 }
 return changed;
}
function rdCompareRows(){
 self.onmessage=({data:{token,values}})=>{
  const changed=rdBits(values);
  self.postMessage({token,changed},[changed.buffer]);
 };
}
function rdDrawingPool(){
 let slots=[],url,idle,sequence=0;
 function close(){
  clearTimeout(idle);
  for(const w of slots)w.terminate();
  slots=[];
  if(url)URL.revokeObjectURL(url);
  url=null;
 }
 function compare(worker,values){
  const token=++sequence,length=values.length/17;
  return new Promise((resolve,reject)=>{
   worker.onerror=worker.onmessageerror=e=>{e.preventDefault?.();reject(Error('Unavailable drawing helper'));};
   worker.onmessage=({data})=>{
    const bits=data?.changed;
    if(data?.token!==token||!(bits instanceof Uint8Array)||bits.length!==length||bits.some(x=>x>1)){
     reject(Error('Invalid comparison'));return;
    }
    resolve(bits);
   };
   worker.postMessage({token,values},[values.buffer]);
  });
 }
 return async function changes(base,plan,enabled,metrics){
  const serial=()=>rdChanges(base,plan);
  metrics.drawing='serial';metrics.drawingMs=null;metrics.packedRows=0;metrics.holesFirst=0;
  if(!enabled){close();return serial();}
  const a=base.areas,b=plan.areas;
  // Only compare simple, ordered plans. Keep structural logic in rdChanges.
  if(a.length<512||a.length>6144||a.length!==b.length||base.images.length||plan.images.length||
    ['roads','junctions','paths'].some(k=>base[k].length!==plan[k].length)||
    a.some((r,i)=>r.id!==b[i].id)||!rdEqual(Object.keys(base),Object.keys(plan))||
    !rdEqual(Object.keys(base),['areas','roads','paths','junctions','bounds','images']))return serial();
  const started=performance.now(),mid=Math.ceil(a.length/2);
  const halves=[new Float64Array(17*mid),new Float64Array(17*(a.length-mid))];
  // Preserve field order and signed zeros. Fall back on any other row schema.
  for(let i=0;i<a.length;i++){
   const left=a[i],right=b[i],data=halves[Number(i>=mid)],at=(i%mid)*17;
   const keys=Object.keys(left).join(),other=Object.keys(right).join();
   if(!['id,kind,polygons','id,kind,polygons,disconnected'].includes(keys)||
      !['id,kind,polygons','id,kind,polygons,disconnected'].includes(other))return serial();
   data[at]=Number(keys!==other||left.kind!==right.kind||left.disconnected!==right.disconnected);
   for(let side=0;side<2;side++){
    const ps=(side?right:left).polygons,p=ps[0];
    if(ps.length!==1||p.outer.length!==4||p.holes.length)return serial();
    // Archive admission sorts keys. Transformed polygons are built outer-first.
    // A key-order change itself is observable to the original comparator.
    const order=Object.keys(p).join();
    if(order!=='outer,holes'&&order!=='holes,outer')return serial();
    if(side===0&&order==='holes,outer')metrics.holesFirst++;
    if(side===1&&order!==Object.keys(left.polygons[0]).join())data[at]=1;
    for(let j=0;j<4;j++){
     const point=p.outer[j],k=at+1+8*side+2*j,fields=Object.keys(point);
     if(fields.length!==2||fields[0]!=='x'||fields[1]!=='y')return serial();
     data[k]=point.x;data[k+1]=point.y;
    }
   }
  }
  metrics.packedRows=a.length;
  clearTimeout(idle);
  let timer;
  try{
   if(enabled!=='packed'){
    url??=URL.createObjectURL(new Blob([rdBits.toString(),'\n(',rdCompareRows.toString(),')();'],{type:'text/javascript'}));
    while(slots.length<2)slots.push(new Worker(url));
   }
   const chunks=enabled==='packed'?Promise.resolve(halves.map(rdBits)):
    Promise.all(halves.map((values,index)=>compare(slots[index],values)));
   const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Drawing deadline')),1500);});
   const pending=Promise.race([chunks,timeout]);
   // The authority checks paths, roads, bounds and junctions concurrently.
   const rest=rdDiff({...base,areas:[]},{...plan,areas:[]});
   const parts=await pending;
   metrics.drawing=enabled==='packed'?'packed':'parallel';
   idle=setTimeout(close,30000);
   if(!rest)return null;
   const changes=[];
   let index=0;
   for(const part of parts)for(const bit of part){
    if(bit)changes.push({group:'areas',index,row:b[index]});
    index++;
   }
   if(changes.length+rest.changes.length>32)return null;
   return {bounds:plan.bounds,changes:changes.concat(rest.changes)};
  }catch{
   close();metrics.drawing='fallback';return serial();
  }finally{
   clearTimeout(timer);metrics.drawingMs=performance.now()-started;
   for(const w of slots)w.onmessage=w.onerror=w.onmessageerror=null;
  }
 };
}

export function rdParallelSource(worker,one,audit=false,unavailable=false){
 const hook='const rdAcceptedBytes=new WeakMap();';
 const source=unavailable?rdDrawingPool.toString().replace('new Worker(url)',"(()=>{throw Error('blocked')})()"):rdDrawingPool.toString();
 worker=one(worker,hook,hook+'\n'+rdBits.toString()+'\n'+rdCompareRows.toString()+'\n'+source+'\nconst rdCompare=rdDrawingPool();');
 for(const target of ['review','after']){
  const pair='before.plan,'+target+'.plan';
  const verify=audit?'if(!rdEqual(delta,rdChanges('+pair+')))throw Error("Drawing mismatch");':'';
  worker=one(worker,'const delta=rdChanges('+pair+');',
    'const delta=await rdCompare('+pair+',input.parallel,rdMetrics);'+verify);
 }
 return worker;
}
