// redraw · damage · nwMountPreview
import {
  signBoundsAt, visibleInkEdges,
} from "mappo:context";

export function planInk(previous,current){
  if(!previous||!current||previous.image!==current.image||previous.view!==current.view||
     previous.borders!==current.borders)return null;
  const {a,d}=current.transform;
  if(a!==previous.transform.a||d!==previous.transform.d)return null;
  const {width,height}=current.image.surface,rects=[];
  let area=0;
  function add(box){
   let l=Math.max(0,Math.floor(box.x0*a)),t=Math.max(0,Math.floor(box.y0*d)),
       r=Math.min(width,Math.ceil(box.x1*a)),b=Math.min(height,Math.ceil(box.y1*d));
   if(!Number.isFinite(l+t+r+b))return false;
   if(l>=r||t>=b)return true;
   // Combine repeated and nested footprints. Never fill the entire gap
   // between distant targets merely because the pointer crossed it.
   for(let i=rects.length-1;i>=0;i--){
    const q=rects[i],x=Math.min(l,q.l),y=Math.min(t,q.t),u=Math.max(r,q.r),v=Math.max(b,q.b);
    if((u-x)*(v-y)>(r-l)*(b-t)+q.area+256)continue;
    area-=q.area;rects.splice(i,1);l=x;t=y;r=u;b=v;
   }
   const size=(r-l)*(b-t);
   area+=size;rects.push({l,t,r,b,area:size});
   return area<=width*height*.55&&rects.length<=32;
  }
  for(const box of previous.boxes)if(!add(box))return null;
  for(const box of current.boxes)if(!add(box))return null;
  // Promoting a sign can displace a chain of unrelated signs. Compare
  // both complete layouts, including removed signs and their leaders.
  if(previous.signs!==current.signs){
   const old=previous.signs,next=current.signs;
   const pending=new Map(old.placed.map((p,i)=>[p.id,i]));
   for(let i=0;i<next.placed.length;i++){
    const p=next.placed[i],j=pending.get(p.id);
    if(j!==undefined){
     pending.delete(p.id);
     const q=old.placed[j],s=old.anchors[j],t=next.anchors[i];
     if(p.x===q.x&&p.y===q.y&&p.w===q.w&&p.title===q.title&&p.selected===q.selected&&
        s.x===t.x&&s.y===t.y)continue;
     if(!add(signBoundsAt(old,j)))return null;
    }
    if(!add(signBoundsAt(next,i)))return null;
   }
   for(const j of pending.values())if(!add(signBoundsAt(old,j)))return null;
  }
  // A scissor through a rounded sign can change font and border
  // antialiasing. Restore complete intersecting signs, including any
  // leaders reached by that expansion. Each sign joins at most once.
  const signs=current.signs,marks=new Uint8Array(signs.placed.length);
  let again=!!rects.length;
  while(again){
   again=false;
   for(let i=0;i<marks.length;i++){
    if(marks[i])continue;
    const box=signBoundsAt(signs,i);
    if(!rects.some(q=>q.r>box.x0*a&&q.b>box.y0*d&&q.l<box.x1*a&&q.t<box.y1*d))continue;
    marks[i]=1;again=true;
    if(!add(box))return null;
   }
  }
  if(!rects.length)return null;
  // A clip across a dashed boundary changes edge smoothing in some
  // browsers. Leave the entire stroke untouched or do a normal repaint.
  if(current.borders){
   current.edges=previous.edges??visibleInkEdges(current);
   for(const q of rects){
    const l=q.l/a-4,r=q.r/a+4,t=q.t/d-4,bottom=q.b/d+4;
    for(const edge of current.edges){
     if(edge.x1<l||edge.x0>r||edge.y1<t||edge.y0>bottom)continue;
     // Bounding boxes overlap. Test the segment normal as the remaining
     // separating axis, so a long diagonal does not blank out its town.
     const {dx,dy,x,y}=edge;
     const distance=dx*(t+bottom-2*y)-dy*(l+r-2*x);
     if(Math.abs(distance)<=Math.abs(dx)*(bottom-t)+Math.abs(dy)*(r-l))return null;
    }
   }
  }
  return rects;
 }
