// Local diagnostics are independent of map files, Undo and automatic map recovery.
// Keep 25 blocks of 20 incidents so a spike never rewrites the entire history.
import {win} from 'mappo:context';

export function watchStorage(restore){
 const key='mappo.royal-watch.v1',block=i=>key+'.'+i;
 let storage,timer=null,failed=false,dirty=new Set(),rows=[],total=0;
 const fresh=()=>({enabled:true,intensive:false,threshold:50,bins:[0,0,0,0,0,0]});
 let state=fresh();
 const count=n=>Number.isSafeInteger(n)&&n>=0;
 try{
  storage=win.localStorage;
  const value=storage.getItem(key);
  if(value&&value.length<512){
   const m=JSON.parse(value);
   if(typeof m.enabled==='boolean'&&typeof m.intensive==='boolean'&&
      count(m.threshold)&&m.threshold>=20&&m.threshold<=2000&&
      Array.isArray(m.bins)&&m.bins.length===6&&m.bins.every(count)&&count(m.total)){
    state={enabled:m.enabled,intensive:m.intensive,threshold:m.threshold,bins:m.bins};
    total=m.total;
    for(let i=0;i<25;i++){
     const data=storage.getItem(block(i));
     if(!data||data.length>262144)continue;
     try{
      const list=JSON.parse(data);
      if(!Array.isArray(list)||list.length>20)continue;
      for(const record of list){
       if(!count(record?.index)||record.index>=total||record.index<total-500||
          Math.floor(record.index%500/20)!==i)continue;
       const safe=restore(record);
       if(safe)rows[record.index%500]=safe;
      }
     }catch{/* Discard a malformed block without affecting other blocks. */}
    }
   }
  }
 }catch{failed=true;}
 function flush(){
  if(timer!==null)win.clearTimeout(timer);
  timer=null;
  try{
   if(!storage)return;
   for(const i of dirty){
    const list=rows.slice(i*20,i*20+20).filter(Boolean);
    if(list.length)storage.setItem(block(i),JSON.stringify(list));
    else storage.removeItem(block(i));
   }
   storage.setItem(key,JSON.stringify({...state,total}));
   dirty.clear();failed=false;
  }catch{failed=true;}
 }
 function schedule(){
  if(timer===null&&storage)timer=win.setTimeout(flush,500);
 }
 win.addEventListener('pagehide',flush);
 return {
  state,flush,schedule,
  available:()=>!!storage&&!failed,
  append(row){
   const slot=total%500;
   row.index=total++;rows[slot]=row;
   dirty.add(Math.floor(slot/20));schedule();
  },
  history:()=>rows.slice(total%500).concat(rows.slice(0,total%500)).filter(Boolean),
  clear(){
   rows=[];total=0;state.bins.fill(0);
   for(let i=0;i<25;i++)dirty.add(i);
   flush();
  }
 };
}
