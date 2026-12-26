// RD-05..08. The pool never receives an editor, city archive or pending proposal.
export function rdGovernor(request,cores,memory){
 const mib=1024*1024;
 if(![0,1,2,4,8].includes(request))throw Error('Invalid worker count');
 const cpu=Number.isFinite(cores)&&cores>0?Math.floor(cores):2;
 const ram=Number.isFinite(memory)&&memory>0?memory:4;
 const bytes=(ram<=1?16:ram<=2?32:ram<=4?48:96)*mib;
 // Leave one logical CPU for input and one for the authority. An explicit
 // count may oversubscribe CPUs for comparison, never the allocation budget.
 const limit=Math.floor((bytes-8*mib)/(8*mib));
 const target=Math.min(request||Math.max(1,cpu-2),limit);
 const width=[8,4,2,1].find(n=>n<=target);
 return {width,bytes,bufferLimit:Math.min(16*mib,bytes-width*8*mib),cpu,ram};
}

// Pack only local coordinates. Translation never affects area or width.
// Partition at building boundaries and count the allocation before writing.
export function rdPack(entities,limit){
 let n=0,buildings=0;
 for(const e of entities)if(e.kind==='building'){
  buildings++;n++;
  for(const p of e.geometry.polygons){
   n+=1+2*p.outer.length;
   for(const h of p.holes)n+=1+2*h.length;
  }
 }
 if(n*8>limit)throw RangeError('Report exceeds its buffer budget');
 const data=new Float64Array(n),blocks=[];
 let at=0,start=0,count=0,max=0;
 function flush(){
  if(at===start)return;
  blocks.push([start,at]);max=Math.max(max,8*(at-start));start=at;count=0;
 }
 function ring(points,sign){
  data[at++]=sign*points.length;
  for(const p of points){data[at++]=p.x;data[at++]=p.y;}
 }
 for(const e of entities)if(e.kind==='building'){
  const size=at++;
  for(const p of e.geometry.polygons){ring(p.outer,1);for(const h of p.holes)ring(h,-1);}
  data[size]=at-size-1;
  if(++count===32||at-start>=4096)flush();
 }
 flush();
 return {data,blocks,buildings,max};
}
export function rdMeasure(data,angles){
 let count=0,area=0,perimeter=0,span=0,at=0;
 while(at<data.length){
  const size=data[at++],start=at,end=start+size;
  if(!Number.isInteger(size)||size<=0||end>data.length)throw Error('Malformed footprint');
  let a=0,p=0;
  while(at<end){
   const n=data[at++],stop=at+2*Math.abs(n);
   if(!Number.isInteger(n)||Math.abs(n)<3||stop>end)throw Error('Malformed ring');
   let x=data[stop-2],y=data[stop-1],twice=0;
   while(at<stop){
    const u=data[at++],v=data[at++];
    twice+=x*v-y*u;p+=Math.hypot(x-u,y-v);x=u;y=v;
   }
   a+=Math.sign(n)*Math.abs(twice)/2;
  }
  let width=0;
  for(let i=0;i<angles;i++){
   const theta=Math.PI*i/angles,c=Math.cos(theta),s=Math.sin(theta);
   let lo=Infinity,hi=-Infinity,k=start;
   while(k<end){
    const n=data[k++],stop=k+2*Math.abs(n);
    if(n>0)while(k<stop){
     const projection=data[k++]*c+data[k++]*s;
     if(projection<lo)lo=projection;if(projection>hi)hi=projection;
    }
    k=stop;
   }
   width+=hi-lo;
  }
  count++;area+=a;perimeter+=p;if(angles)span+=width/angles;
 }
 if(!Number.isFinite(area+perimeter+span))throw Error('Nonfinite report');
 return {count,area,perimeter,span};
}
export function rdHelper(){
 self.onmessage=({data:{id,index,revision,part,angles}})=>{
  const value=rdMeasure(part,angles);
  self.postMessage({id,index,revision,value});
 };
 self.postMessage({ready:true});
}
export function rdPool(governor,{onDispatch=null,transfer=true,create=url=>new Worker(url),timeout=12000}={}){
 const slots=[],jobs=new Map(),events={dispatched:0,detached:0,failures:0,peak:0,canceled:0};
 let next=0,turn=0,reserved=0,url,closed=false,release;
 function retire(s){
  clearTimeout(s.timer);s.worker?.terminate();s.worker=null;s.busy=null;s.ready=false;
 }
 function finish(j,error){
  if(!jobs.delete(j.id))return;
  reserved-=j.bytes;clearTimeout(j.deadline);
  if(error){j.reject(error);return;}
  const total={count:0,area:0,perimeter:0,span:0};
  // Completion order cannot affect a floating point sum.
  for(const row of j.results)for(const key of Object.keys(total))total[key]+=row[key];
  if(total.count!==j.pack.buildings)return j.reject(Error('Incomplete report'));
  j.resolve({revision:j.revision,...total});
 }
 function cancel(j,error=new DOMException('Canceled','AbortError')){
  if(!jobs.has(j.id))return;
  for(const s of slots)if(s.busy?.job===j)retire(s);
  events.canceled++;finish(j,error);pump();
 }
 function degrade(s){
  if(closed||s.dead)return;
  const task=s.busy;
  retire(s);s.dead=true;events.failures++;
  if(task)task.job.retry.push(task.index);
  pump();
 }
 function completed(s,msg){
  const t=s.busy;
  if(!t||msg?.id!==t.job.id||msg.index!==t.index||msg.revision!==t.job.revision||
    !msg.value||!Number.isInteger(msg.value.count)||
    ![msg.value.area,msg.value.perimeter,msg.value.span].every(Number.isFinite))return degrade(s);
  clearTimeout(s.timer);s.busy=null;
  const j=t.job;j.results[t.index]=msg.value;
  if(++j.done===j.results.length)finish(j);
  pump();
 }
 function boot(s){
  try{
   url??=URL.createObjectURL(new Blob([rdMeasure.toString(),'\n(',rdHelper.toString(),')();'],{type:'text/javascript'}));
   const w=s.worker=create(url);
   s.timer=setTimeout(()=>degrade(s),timeout);
   w.onerror=w.onmessageerror=e=>{e.preventDefault?.();if(s.worker===w)degrade(s);};
   w.onmessage=({data})=>{
    if(s.worker!==w)return;
    if(!s.ready&&data?.ready){clearTimeout(s.timer);s.ready=true;pump();return;}
    completed(s,data);
   };
  }catch{degrade(s);}
 }
 function choose(){
  const queued=[...jobs.values()].filter(j=>j.retry.length||j.cursor<j.results.length);
  // Reserve one dispatch in eight for the oldest waiting request.
  if(turn++%8===7)return queued[0];
  return queued.sort((a,b)=>b.priority-a.priority||a.id-b.id)[0];
 }
 function pump(){
  if(closed)return;
  if(!jobs.size){
   clearTimeout(release);
   release=setTimeout(()=>{for(const s of slots)retire(s);},30000);
   return;
  }
  for(const s of slots){
   if(s.busy||s.dead)continue;
   if(!s.worker){boot(s);continue;}
   if(!s.ready)continue;
   const job=choose();if(!job)return;
   const index=job.retry.pop()??job.cursor++, [start,end]=job.pack.blocks[index];
   const part=job.pack.data.slice(start,end);
   s.busy={job,index};s.timer=setTimeout(()=>degrade(s),timeout);
   try{
    s.worker.postMessage({id:job.id,index,revision:job.revision,part,angles:job.angles},transfer?[part.buffer]:[]);
    events.dispatched++;onDispatch?.();if(!part.byteLength)events.detached++;
   }catch{degrade(s);}
  }
  // Only an unavailable pool uses cooperative, one-block-at-a-time fallback.
  if(slots.every(s=>s.dead)&&!releasePending){
   releasePending=true;
   setTimeout(()=>{
    releasePending=false;if(closed)return;
    const j=choose();if(!j)return;
    const index=j.retry.pop()??j.cursor++, [a,b]=j.pack.blocks[index];
    try{j.results[index]=rdMeasure(j.pack.data.subarray(a,b),j.angles);
     if(++j.done===j.results.length)finish(j);
    }catch(e){finish(j,e);}
    pump();
   },0);
  }
 }
 let releasePending=false;
 for(let i=0;i<governor.width;i++)slots.push({dead:false});
 function submit(pack,revision,angles=0,priority=1){
  if(closed||!Number.isSafeInteger(revision)||![0,128,1024].includes(angles)||![0,1,2].includes(priority))throw Error('Invalid report request');
  const bytes=pack.data.byteLength+pack.max*slots.length*(transfer?1:2);
  if(jobs.size>=8||bytes+reserved>governor.bufferLimit)throw RangeError('Report queue or buffer budget exceeded');
  clearTimeout(release);reserved+=bytes;events.peak=Math.max(events.peak,reserved);
  const j={id:++next,priority,revision,pack,angles,bytes,results:Array(pack.blocks.length),cursor:0,retry:[],done:0};
  const promise=new Promise((resolve,reject)=>{j.resolve=resolve;j.reject=reject;});
  jobs.set(j.id,j);j.deadline=setTimeout(()=>cancel(j,Error('Report deadline')),45000);
  if(j.results.length)pump();else finish(j);
  return {promise,cancel:()=>cancel(j)};
 }
 return {submit,stats:()=>({...events,reserved,active:jobs.size,live:slots.filter(s=>s.ready).length}),
  close(){closed=true;clearTimeout(release);for(const s of slots)retire(s);
   for(const j of jobs.values())finish(j,new DOMException('Closed','AbortError'));
   if(url)URL.revokeObjectURL(url);url=null;
  }};
}

function rdPanel(row,getView,allowed){
 const panel=document.createElement('div');panel.id='rd-pool';
 panel.style.cssText='display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12px';
 const select=document.createElement('select');select.id='rd-width';select.setAttribute('aria-label','Report helpers');
 for(const n of [0,1,2,4,8])select.add(new Option(n?n+' helper'+(n===1?'':'s'):'Auto helpers',String(n)));
 const detail=document.createElement('select');detail.id='rd-detail';detail.setAttribute('aria-label','Footprint report detail');
 for(const [n,name] of [[0,'Footprints'],[128,'Mean width · 128 angles'],[1024,'Mean width · 1,024 angles']])detail.add(new Option(name,String(n)));
 const button=document.createElement('button'),out=document.createElement('span');
 button.id='rd-report';button.textContent='Building report';button.type='button';
 out.setAttribute('role','status');out.id='rd-summary';
 const label=document.createElement('label'),parallel=document.createElement('select');
 parallel.id='rd-parallel';
 for(const [value,name] of [['serial','Original'],['packed','Packed'],['parallel','Two helpers']])parallel.add(new Option(name,value));
 label.append('Drawing checks ',parallel);
 panel.append(label,select,detail,button,out);row.append(panel);
 let pool,current,lastWidth,queued;
 function reset(close=false){
  clearTimeout(queued);queued=null;
  current?.cancel();current=null;
  if(close){pool?.close();pool=null;}
  button.textContent='Building report';out.textContent='';out.dataset.phase='idle';
 }
 select.onchange=detail.onchange=()=>reset(true);
 button.onclick=()=>{
  if(current||queued!=null)return reset();
  if(!allowed()){out.textContent='Wait for the current action';return;}
  // Let immediate edits win before packing the map or booting workers.
  out.dataset.phase='queued';out.textContent='Report queued…';button.textContent='Cancel report';
  queued=setTimeout(runReport,80);
 };
 async function runReport(){
  queued=null;
  if(!allowed())return reset();
  const view=getView(),revision=view.revision;
  const config=rdGovernor(+select.value,navigator.hardwareConcurrency,navigator.deviceMemory);
  const angles=+detail.value;
  let job;
  try{
   const data=rdPack(view.document.project.world.entities,config.bufferLimit);
   if(!+select.value){
    const units=data.data.length*(1+angles);
    config.width=Math.min(config.width,units<1000000?1:units<10000000?2:4);
   }
   if(lastWidth!==config.width){pool?.close();pool=null;}
   lastWidth=config.width;pool??=rdPool(config,{onDispatch:()=>{if(out.dataset.phase==='busy')out.dataset.phase='running';}});
   job=current=pool.submit(data,revision,angles,2);button.textContent='Cancel report';
   out.dataset.phase='busy';out.textContent='Measuring footprints…';
   const result=await job.promise;
   if(current!==job||view!==getView()||result.revision!==getView().revision)return;
   const {live}=pool.stats();
   out.textContent=result.count+' buildings · '+Math.round(result.area).toLocaleString()+' m² footprint · '+
    Math.round(result.perimeter).toLocaleString()+' m boundary · '+
    (angles&&result.count?(result.span/result.count).toFixed(2)+' m mean width · ':'')+(live?live+' active':'fallback');
   out.dataset.phase='ready';out.dataset.revision=String(revision);
  }catch(e){
   if(!job||current===job){out.dataset.phase='error';out.textContent=e.message;}
  }finally{if(current===job){current=null;button.textContent='Building report';}}
 };
 window.addEventListener('pagehide',()=>reset(true));
 return {reset,panel,parallel,visible(value){if(!value)reset(true);panel.style.display=value?'flex':'none';}};
}
export function rdPoolSource(){
 return [rdGovernor,rdPack,rdMeasure,rdHelper,rdPool,rdPanel].map(fn=>fn.toString()).join('\n');
}
