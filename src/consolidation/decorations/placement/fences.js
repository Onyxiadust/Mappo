// placement · fences


export function fitParcelFences(ring,parcelId,roll,obstacles,vacant,clear){
 const n=ring.length,at=i=>ring[(i+n)%n],runs=[];
 function normal(a,b){
  const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1;
  return {x:-dy/len,y:dx/len};
 }
 // Intersect inset edges at each corner, limiting the miter at sharp bends.
 const vertices=ring.map((p,i)=>{
  const u=normal(at(i-1),p),v=normal(p,at(i+1)),k=.55/Math.max(.25,1+u.x*v.x+u.y*v.y);
  return {x:p.x+k*(u.x+v.x),y:p.y+k*(u.y+v.y)};
 });
 const paths=obstacles.filter(o=>o.access);
 const frontage=vertices.map((a,i)=>paths.some(o=>o.line.some(p=>!clear(p,[a,vertices[(i+1)%n]],2.1,false))));
 const choice=roll('fenceType'),full=frontage.includes(true);
 const style=choice<.37?'rail':choice<.7||!full?'corner':choice<.86?'picket':'stone';
 const rear=frontage.indexOf(true),start=rear<0?Math.floor(roll('back')*n):(rear+Math.floor(n/2))%n;
 const size=2.2+roll('length')*1.65;
 for(let i=0;i<n;i++){
  const a=vertices[i],b=vertices[(i+1)%n],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
  if(len<1.5||len>512)continue;
  const delta=(i-start+n)%n;
  if((style==='rail'||style==='corner')&&(frontage[i]||![0,1,n-1].includes(delta)))continue;
  const count=Math.ceil(len/.25);
  let first=null,last=null;
  function flush(){
   if(first&&Math.hypot(first.x-last.x,first.y-last.y)>=(style==='corner'?1.25:2)){
    const run={parcelId,style,a:first,b:last};
    if(style==='corner'){
     const l=Math.hypot(last.x-first.x,last.y-first.y);
     for(const u of [.52,1.03]){
      const t=delta===1||delta===0&&Math.hypot(first.x-a.x,first.y-a.y)<.5?u/l:1-u/l;
      const q={x:first.x+(last.x-first.x)*t-dy/len*.34,y:first.y+(last.y-first.y)*t+dx/len*.34};
      if(vacant(q,.34)) (run.leaves??=[]).push(q);
     }
    }
    runs.push(run);
   }
   first=null;
  }
  for(let j=0;j<=count;j++){
   const t=j/count,p={x:a.x+t*dx,y:a.y+t*dy};
   const distance=delta===0?Math.min(t,1-t)*len:(delta===1?t:1-t)*len;
   if(style==='corner'&&distance>size||style==='rail'&&delta!==0&&distance>len*.58||!vacant(p,.29)){
    flush();continue;
   }
   if(!first)first=p;
   last=p;
  }
  flush();
 }
 return runs;
}
