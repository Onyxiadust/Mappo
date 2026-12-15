// IX-D. All lengths are metres in the plane of the map. Anchor courses to
// the building, so a pan, export crop or translation cannot re-roll them.
const NW_CRAFT_CACHE=new WeakMap();
const NW_COURSES={tile:[.43,.39],slate:[.52,.32],stone:[.88,.56],thatch:[.24,.94]};
function nwCraftRandom(seed,x,y){
 let n=seed^Math.imul(x,374761393)^Math.imul(y,668265263);
 n=Math.imul(n^(n>>>13),1274126177);
 return ((n^(n>>>16))>>>0)/4294967296;
}
function nwCraftBounds({nx,ny,rings},origin){
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
 for(const ring of rings)for(const p of ring){
  const x=p.x-origin.x,y=p.y-origin.y,u=x*ny-y*nx,v=x*nx+y*ny;
  left=Math.min(left,u);right=Math.max(right,u);top=Math.min(top,v);bottom=Math.max(bottom,v);
 }
 return {left,right,top,bottom};
}
// Test the support of a rectangle against every half-plane of a convex
// slope patch. The margin keeps flashing clear of valleys and eaves.
function nwCraftFits({ring,nx,ny},p,w,h){
 for(let i=0;i<ring.length;i++){
  const a=ring[i],b=ring[(i+1)%ring.length],x=b.x-a.x,y=b.y-a.y;
  const d=Math.hypot(x,y);
  if(d<1e-8)continue;
  if(x*(p.y-a.y)-y*(p.x-a.x)<.16*d+w*Math.abs(x*nx+y*ny)+h*Math.abs(x*ny-y*nx))return false;
 }
 return true;
}
export function nwRoofCraft(part,origin,seed){
 const prior=NW_CRAFT_CACHE.get(part);
 if(prior&&prior.seed===seed&&prior.origin===origin)return prior;
 const fittings=[],bounds=part.groups.map(g=>nwCraftBounds(g,origin));
 if(!part.fallback){
  const candidates=part.faces.map(face=>{
   const {ring}=face;
   let x=0,y=0,z=0;
   for(const p of ring){x+=p.x;y+=p.y;z+=p.z;}
   return {face,x:x/ring.length,y:y/ring.length,z:z/ring.length};
  }).sort((a,b)=>b.z-a.z);
  function place(kind,w,h,offset){
   for(const c of candidates){
    const {face}=c,{nx,ny}=face;
    const p={x:c.x+offset*ny,y:c.y-offset*nx};
    if(!nwCraftFits(face,p,w,h)||fittings.some(f=>Math.hypot(f.x-p.x,f.y-p.y)<2.8))continue;
    fittings.push({...p,nx,ny,kind,w,h});
    return;
   }
  }
  if(seed%5!==0)place('chimney',.49,.46,seed&8?1.35:-1.35);
  if(!fittings.length&&seed%5!==0)place('chimney',.49,.46,0);
  if((seed>>>5)%3!==0)place('dormer',1.04,1.04,0);
 }
 const plan={seed,origin,bounds,fittings};
 NW_CRAFT_CACHE.set(part,plan);
 return plan;
}
function nwCraftStroke(ctx,color,width){
 ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
}
export function nwRoofCourses(ctx,g,bounds,origin,material,seed,zoom,xy,trace,budget){
 const {nx,ny,rings}=g,{left,right,top,bottom}=bounds;
 const [unitW,unitH]=NW_COURSES[material],straw=material==='thatch',tile=material==='tile';
 // Coarsen very broad slopes instead of spending the budget on one face.
 const stride=Math.max(1,Math.ceil(Math.sqrt((right-left)*(bottom-top)/(unitW*unitH*900))));
 const w=unitW*stride,h=unitH*stride;
 const start=Math.floor(top/h),end=Math.ceil(bottom/h),first=Math.floor(left/w)-1,last=Math.ceil(right/w)+1;
 const count=(end-start)*(last-first);
 if(count>budget||end-start>180||!Number.isFinite(count))return budget;
 const pt=(u,v)=>xy({x:origin.x+ny*u+nx*v,y:origin.y-nx*u+ny*v});
 const move=(u,v)=>{const p=pt(u,v);ctx.moveTo(p.x,p.y);};
 const line=(u,v)=>{const p=pt(u,v);ctx.lineTo(p.x,p.y);};
 ctx.save();ctx.beginPath();for(const ring of rings)trace(ring);ctx.clip();
 const fine=zoom>=10;
 // Draw the joins and the small reflected lip in separate batched paths.
 for(let pass=0;pass<2;pass++){
  if(!fine&&pass)break;
  ctx.beginPath();
  for(let j=start;j<end;j++){
   const v=j*h,base=v+h-pass*.068;
   if(!tile&&!straw){move(left,base);line(right,base);}
   for(let i=first;i<last;i++){
    const u=(i+(tile?0:.5*(j&1)))*w,r=nwCraftRandom(seed,i,j);
    if(straw){
     const a=u+r*.09+pass*.07;
     move(a,v-.1);line(a+.08*(r-.5),v+h*(.6+r*.55));
    }else if(tile){
     move(u,base-.09);line(u+w*.32,base);line(u+w*.68,base);line(u+w,base-.09);
     if(!pass&&fine){move(u,v-.09);line(u,base-.09);}
    }else if(!pass&&(fine||material==='stone')){
     const a=u+(material==='stone'?(r-.5)*.34:0);
     move(a,v);line(a,base);
    }
   }
  }
  nwCraftStroke(ctx,pass?'rgba(255,234,177,.28)':'rgba(46,25,21,.32)',Math.max(.48,zoom*(pass?.036:.045)));
 }
 if(fine){
  for(let pass=0;pass<2;pass++){
   ctx.beginPath();
   for(let j=start;j<end;j++)for(let i=first;i<last;i++){
    const r=nwCraftRandom(seed,i,j);
    if(pass?r<.89:r>.13)continue;
    const u=(i+.5+(tile?0:.5*(j&1)))*w;
    move(u,j*h+.03);line(u,(j+1)*h-.065);
   }
   nwCraftStroke(ctx,pass?'rgba(255,225,169,.15)':'rgba(53,33,19,.15)',w*zoom*.78);
  }
 }
 ctx.restore();
 return budget-count;
}
export function nwRoofFinish(ctx,part,poly,plan,xy,trace,zoom,light,o,color,material){
 const ink='rgba(45,25,20,.58)',glint='rgba(255,229,175,.69)';
 ctx.beginPath();trace(poly.outer);for(const ring of poly.holes)trace(ring);
 nwCraftStroke(ctx,ink,.38*zoom);
 for(const valley of [true,false]){
  ctx.beginPath();
  for(const s of part.seams)if((s.kind==='valley')===valley){
   const a=xy(s.a),b=xy(s.b);
   ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
  }
  nwCraftStroke(ctx,ink,.31*zoom);
  nwCraftStroke(ctx,valley?'rgba(70,52,40,.72)':color(1.12),.19*zoom);
  if(!valley)nwCraftStroke(ctx,glint,.056*zoom);
 }
 for(const {x,y,nx,ny,kind,w,h} of plan.fittings){
  const draw=(points,fill,shift=0,outline=true)=>{
   const ring=points.map(([u,v])=>({x:x+ny*u+nx*v-light[0]*shift,y:y-nx*u+ny*v-light[1]*shift}));
   ctx.beginPath();trace(ring);ctx.fillStyle=fill;ctx.fill();
   if(outline)nwCraftStroke(ctx,ink,zoom*.055);
  };
  const box=(u,v)=>[[-u,-v],[u,-v],[u,v],[-u,v]];
  const side=light[0]*ny-light[1]*nx,front=light[0]*nx+light[1]*ny;
  if(o.roofShadows&&o.lightIntensity)draw(box(w,h),'rgba(31,19,21,'+o.lightIntensity*.51+')',kind==='chimney'?.62:.39,false);
  if(kind==='chimney'){
   draw(box(w,h),'#665145');
   draw(box(.42,.39),material==='tile'?'#d6996e':'#c8b69b');
   if(o.lightIntensity){
    const a=side>0?.41:-.41,b=front>0?.38:-.38;
    draw([[a,-b],[a,b],[-a,b],[-a,.70*b],[.72*a,.70*b],[.72*a,-b]],'rgba(255,239,190,'+o.lightIntensity*.68+')',0,false);
   }
   draw(box(.26,.23),'#352926');
   draw(box(.16,.14),'#191719',0,false);
  }else{
   draw([[-1,.48],[1,.48],[.84,1],[-.84,1]],front*o.lightIntensity>0?'#eed5a9':'#b89a78');
   for(const sign of [-1,1]){
    draw([[0,-1],[sign,-.15],[sign,.58],[0,.58]],color(1+sign*side*.94));
    draw([[sign*.09,.64],[sign*.54,.64],[sign*.51,.93],[sign*.09,.93]],'#433634');
   }
   draw([[-.055,-.95],[.055,-.95],[.055,.58],[-.055,.58]],glint,0,false);
  }
 }
}
