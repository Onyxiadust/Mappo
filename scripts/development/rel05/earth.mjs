// REL-05. Detached empty-ground fixture. Editable inputs are ordered vector
// operations in metres with integer millimetre height values. No archive I/O.
import {indexedMesh} from '../rel04/velocity.mjs';
import {NW_NATIVE_LIMITS} from '../../../src/native/engine/world-primitives.js';
const limit=NW_NATIVE_LIMITS.coordinate, maxMm=limit*1000;
const integer=Number.isSafeInteger;
function check(condition,reason){if(!condition)throw Error(reason);}
function fields(value,names){
 check(value&&Object.getPrototypeOf(value)===Object.prototype&&
  Object.keys(value).length===names.split(' ').length&&names.split(' ').every(k=>Object.hasOwn(value,k)),'unexpected fields');
}
function box(value){
 fields(value,'x y w h');
 const {x,y,w,h}=value;
 check([x,y,w,h].every(integer)&&w>0&&h>0&&x>=-limit&&y>=-limit&&x+w<=limit&&y+h<=limit,'invalid bounds');
 return Object.freeze({x,y,w,h});
}
function parse(value,world){
 const q=structuredClone(value);
 const args={raise:'amountMm',lower:'amountMm',ridge:'deltaMm',cliff:'deltaMm',flatten:'heightMm',blend:'strength'};
 check(typeof q?.op==='string'&&Object.hasOwn(args,q.op),'unknown operation');
 const key=args[q.op];
 fields(q,'op area '+key);
 const a=box(q.area),n=q[key];
 check(a.x>=world.x&&a.y>=world.y&&a.x+a.w<=world.x+world.w&&a.y+a.h<=world.y+world.h,'outside test land');
 check(integer(n)&&Math.abs(n)<=maxMm,'invalid magnitude');
 if(key==='amountMm')check(n>0,'positive amount required');
 if(key==='deltaMm')check(n!==0,'zero change');
 if(key==='strength')check(n>=1&&n<=100,'blend percentage');
 if(q.op!=='cliff')check(Math.min(a.w,a.h)>=2,'smooth area needs an interior vertex');
 else check(a.x>world.x&&a.y>world.y&&a.x+a.w<world.x+world.w&&a.y+a.h<world.y+world.h,'cliff needs ground on both sides');
 return Object.freeze({op:q.op,area:a,[key]:n});
}
const corners=[[0,0],[1,0],[1,1],[0,1]];
function each(a,fn){
 for(let y=a.y;y<a.y+a.h;y++)for(let x=a.x;x<a.x+a.w;x++)fn(x,y);
}
function overlaps(a,b){
 return a.x<=b.x+b.w&&a.x+a.w>=b.x&&a.y<=b.y+b.h&&a.y+a.h>=b.y;
}
function inside(a,b){
 return a.x>b.x&&a.x+a.w<b.x+b.w&&a.y>b.y&&a.y+a.h<b.y+b.h;
}
// Cliff offsets are per cell. Continuous height changes share every vertex.
// New cliffs may nest but cannot touch or intersect an existing rim.
function sculpt(base,q,world){
 const {area:a,op}=q;
 for(const c of base.cliffs){
  if(!overlaps(a,c)||inside(a,c)||(op==='cliff'&&inside(c,a)))continue;
  throw Error('edit meets a cliff rim');
 }
 const heights=new Map(base.heights),steps=new Map(base.steps);
 const stride=world.w+1;
 const id=(x,y)=>(y-world.y)*stride+x-world.x;
 const get=(x,y)=>base.heights.get(id(x,y))??0;
 let changed=false;
 if(op==='cliff'){
  each(a,(x,y)=>{const k=id(x,y);steps.set(k,(steps.get(k)??0)+q.deltaMm);});
  changed=true;
 }else{
  const offset=steps.get(id(a.x,a.y))??0;
  for(let y=a.y+1;y<a.y+a.h;y++)for(let x=a.x+1;x<a.x+a.w;x++){
   const u=x-a.x,v=y-a.y,before=get(x,y);
   const dx=Math.min(u,a.w-u),dy=Math.min(v,a.h-v);
   let after;
   switch(op){
    case 'raise':case 'lower':{
     // Normalize at the highest sampled vertex even for odd spans.
     const dome=u*(a.w-u)/Math.floor(a.w*a.w/4)*v*(a.h-v)/Math.floor(a.h*a.h/4);
     after=before+(op==='raise'?1:-1)*Math.round(q.amountMm*dome);break;
    }
    case 'ridge':{
     const run=Math.floor(Math.min(a.w,a.h)/2);
     after=before+Math.sign(q.deltaMm)*Math.round(Math.abs(q.deltaMm)*Math.min(dx,dy,run)/run);break;
    }
    case 'flatten':after=q.heightMm-offset;break;
    case 'blend':{
     // Read only the old snapshot. One synchronous relaxation step.
     const average=(get(x+1,y)+get(x-1,y)+get(x,y-1)+get(x,y+1))/4;
     after=Math.round(before+(average-before)*q.strength/100);break;
    }
   }
   if(after===before)continue;
   changed=true;
   if(after===0)heights.delete(id(x,y));else heights.set(id(x,y),after);
  }
 }
 check(changed,'no change');
 const cells=new Map(base.cells);
 each(a,(x,y)=>{
  const step=steps.get(id(x,y))??0;
  const vertices=corners.map(([i,j])=>{
   const z=(heights.get(id(x+i,y+j))??0)+step;
   check(integer(z)&&Math.abs(z)<=maxMm,'height outside range');
   return Object.freeze([x+i,y+j,z/1000]);
  });
  const old=cells.get(id(x,y));
  if(old&&vertices.every((v,i)=>v[2]===old[i][2]))return;
  cells.set(id(x,y),Object.freeze(vertices));
 });
 return {cells,steps,heights,cliffs:op==='cliff'?[...base.cliffs,a]:base.cliffs};
}
function evaluate(state,world){
 const faces=[];
 const key=(x,y)=>(y-world.y)*(world.w+1)+x-world.x;
 each(world,(x,y)=>{
  const [a,b,c,d]=state.cells.get(key(x,y))??corners.map(([i,j])=>Object.freeze([x+i,y+j,0]));
  const support='ground'+state.cliffs.flatMap((r,i)=>
   x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h?['/'+i]:[]).join('');
  for(const vertices of [[a,b,c],[a,c,d]])faces.push(Object.freeze({support,vertices:Object.freeze(vertices)}));
 });
 const mesh=indexedMesh(faces);
 return Object.freeze({...mesh,faces:Object.freeze(faces)});
}
const blank=()=>({heights:new Map(),steps:new Map(),cells:new Map(),cliffs:[]});
export function emptyLand(input){
 fields(input,'bounds entities');
 check(Array.isArray(input.entities)&&!input.entities.length,'empty terrain required');
 const world=box(input.bounds);
 // Fixture only. Never accept an unbounded document as a mesh allocation.
 const cells=world.w*world.h;
 check(cells<=Math.floor(16*1024*1024/(4*3*8)),'fixture exceeds raw coordinate budget');
 let state=blank(),view=evaluate(state,world),pending=null;
 const past=[],future=[];
 function replay(ops){
  const next=ops.reduce((s,q)=>sculpt(s,q,world),blank());
  return {state:next,view:evaluate(next,world)};
 }
 function preview(request){
  pending=null;
  const q=parse(request,world),next=sculpt(state,q,world);
  const draft=Object.freeze({operation:q,view:evaluate(next,world)});
  pending=draft;
  return draft;
 }
 function requireDraft(draft){check(pending&&draft===pending,'stale preview');}
 function apply(draft){
  requireDraft(draft);
  // Recompute from the accepted state. Never trust a caller-supplied mesh.
  const q=pending.operation,next=sculpt(state,q,world),verified=evaluate(next,world);
  check(verified.faces.length===draft.view.faces.length&&verified.faces.every((f,i)=>{
   const other=draft.view.faces[i];
   return f.support===other.support&&f.vertices.every((v,j)=>v.every((n,k)=>n===other.vertices[j][k]));
  }),'preview mismatch');
  pending=null;state=next;view=verified;past.push(q);future.length=0;
  return view;
 }
 function undo(){
  check(!pending&&past.length,'cannot undo');
  const restored=replay(past.slice(0,-1));
  future.push(past.pop());state=restored.state;view=restored.view;return view;
 }
 function redo(){
  check(!pending&&future.length,'cannot redo');
  const next=sculpt(state,future.at(-1),world),verified=evaluate(next,world);
  past.push(future.pop());state=next;view=verified;return view;
 }
 return Object.freeze({preview,apply,undo,redo,cancel(draft){requireDraft(draft);pending=null;},
  current:()=>view,history:()=>({undo:past.length,redo:future.length,preview:!!pending}),
  save(){throw Error('Experimental terrain cannot be saved');}});
}
