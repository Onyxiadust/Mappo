function fitParcelFences(ring,parcelId,roll,obstacles,vacant,clear){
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
function drawParcelFences(ctx,runs,{width,height,camera}){
 const z=camera.zoom;
 if(z<.65)return;
 for(const {a,b,style,leaves} of runs){
  const x=width/2+(a.x-camera.x)*z,y=height/2-(a.y-camera.y)*z;
  const dx=b.x-a.x,dy=a.y-b.y,len=Math.hypot(dx,dy);
  if(Math.max(x,x+dx*z)<-z||Math.min(x,x+dx*z)>width+z||Math.max(y,y+dy*z)<-z||Math.min(y,y+dy*z)>height+z)continue;
  const stone=style==='stone',corner=style==='corner',picket=style==='picket';
  const w=stone ? .36:picket ? .22:.16,ink=stone?'#504033':'#4c3220';
  ctx.save();ctx.translate(x,y);ctx.scale(z,z);
  const angle=Math.atan2(dy,dx);
  ctx.save();ctx.translate(.14,.16);ctx.rotate(angle);
  ctx.fillStyle='rgba(64,43,24,.23)';ctx.fillRect(-.12,-w*.6,len+.24,w*1.2);ctx.restore();
  ctx.rotate(angle);
  const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
  rect(0,-w/2,len,w,ink);
  if(z>=3){
   rect(0,-w*.28,len,w*.54,corner?'#a1784c':'#c59151');
   if(corner){
    const count=Math.ceil(len/.42);
    for(let j=0;j<count;j++){
     rect(len*j/count,-.194,len/count,.15,ink);
     rect(len*j/count+.02,-.17,len/count-.04,.095,j%2?'#c1aa87':'#a99777');
    }
   }
   if(stone||picket){
    const count=Math.ceil(len/(stone ? .43:.195)),step=len/count;
    for(let j=0;j<count;j++){
     const shade=(j*7+count)%5;
     const h=stone ? .27+.014*shade:.22+.008*shade;
     rect(j*step+.009,-h/2-.022,step-.018,h+.044,ink);
     rect(j*step+.024,-h/2,step-.048,h,stone?['#ad9676','#ccba97','#b8a386','#bca484','#d3be99'][shade]:shade===2?'#c7ab80':'#e3cea4');
     rect(j*step+.036,-h/2,step-.072,.039,'#f1deb9');
    }
   }
   const posts=Math.max(1,Math.round(len/(stone?3.7:2.1))),s=stone ? .39:.275;
   for(let j=0;j<=posts;j++){
    const left=len*j/posts-s/2;
    rect(left,-s/2,s,s,ink);
    rect(left+.036,-s/2+.036,s-.072,s-.072,stone?'#e0c79f':'#d4a66c');
    rect(left+.05,-s/2+.05,s-.1,.04,'#f5d8a1');
    rect(left+.06,s/2-.094,s-.12,.05,stone?'#a78c67':'#946038');
   }
  }
  ctx.restore();
  if(leaves&&z>=3)for(const p of leaves){
   ctx.save();ctx.translate(width/2+(p.x-camera.x)*z,height/2-(p.y-camera.y)*z);
   ctx.scale(z,z);
   for(const [u,v,r,c] of [[0,0,.32,'#42432a'],[0,0,.285,'#676e34'],[-.09,-.07,.18,'#869045'],[.12,-.1,.11,'#a5a558'],[-.13,-.14,.07,'#c5be72']]){
    ctx.fillStyle=c;ctx.beginPath();ctx.arc(u,v,r,0,Math.PI*2);ctx.fill();
   }
   ctx.restore();
  }
 }
}
