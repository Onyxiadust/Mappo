import {terrain} from '../rel03/bands.mjs';
import {prepare} from '../rel02/ground.mjs';
import {options,triangleIndex,bandBox,contains} from './index.mjs';
export const indexedMesh=rows=>prepare(rows,triangleIndex);

// One session per validated world. Snapshot ring inputs before caching.
// Only active patch keys survive a revision. Previous handles remain valid.
export function session(capacity=4096){
 if(!Number.isSafeInteger(capacity)||capacity<0)throw Error('invalid cache capacity');
 let patches=new Map(),prior=new Map(),answers=new Map();
 return function revise(input){
  const rows=structuredClone(input);
  const next=new Map(),records=new Map(),dirty=[];
  let reused=0;
  const cache={
   has:key=>patches.has(key),
   set:(key,v)=>next.set(key,v),
   get(key){
    if(!next.has(key)){next.set(key,patches.get(key));reused++;}
    return next.get(key);
   }
  };
  // The shared evaluator computes the patch key from ring and absolute
  // height, including ancestors. Build fully before replacing session state.
  const model=terrain(rows,cache,options);
  for(const row of rows){
   const record={box:bandBox(row),key:JSON.stringify(row)};
   records.set(row[0],record);
   const old=prior.get(row[0]);
   if(old?.key!==record.key){
    if(old)dirty.push(old.box);
    dirty.push(record.box);
   }
  }
  for(const [id,old] of prior)if(!records.has(id))dirty.push(old.box);
  // Valid nested children lie within their parent's bounds, including rims.
  // Changes on either side of a move evict cached air as well as ground.
  const memo=new Map();
  for(const [key,item] of answers){
   if(!dirty.some(b=>contains(b,item.x,item.y)))memo.set(key,item);
  }
  const carried=memo.size;
  patches=next;prior=records;answers=memo;
  let hits=0,misses=0;
  function surface({x,y}){
   if(!Number.isFinite(x)||!Number.isFinite(y))throw Error('invalid point');
   const key=x+','+y;
   const found=memo.get(key);
   if(found){hits++;return found.value;}
   misses++;
   const value=Object.freeze(model.surface({x,y}));
   if(capacity){
    if(memo.size>=capacity)memo.delete(memo.keys().next().value);
    memo.set(key,{x,y,value});
   }
   return value;
  }
  return Object.freeze({surface,count:model.count,stats:()=>({hits,misses,carried,
   entries:memo.size,reused,built:next.size-reused})});
 };
}
