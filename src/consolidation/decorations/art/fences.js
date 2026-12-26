// art · fences


export function drawParcelFences(ctx,runs,{width,height,camera}){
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
