// placement · clearance


export function yardClearance(p,points,r,closed,inside=false){
  let hit=false;
  for(let i=closed?0:1;i<points.length;i++){
   const a=points[i?i-1:points.length-1],b=points[i];
   const x=b.x-a.x,y=b.y-a.y,u=p.x-a.x,v=p.y-a.y;
   if(closed&&(a.y>p.y)!==(b.y>p.y)&&u<x*v/y)hit=!hit;
   if(p.x<Math.min(a.x,b.x)-r||p.x>Math.max(a.x,b.x)+r||p.y<Math.min(a.y,b.y)-r||p.y>Math.max(a.y,b.y)+r)continue;
   const t=Math.max(0,Math.min(1,(u*x+v*y)/(x*x+y*y||1)));
   if((u-t*x)**2+(v-t*y)**2<=r*r)return false;
  }
  return !closed||inside===null||hit===inside;
 }
