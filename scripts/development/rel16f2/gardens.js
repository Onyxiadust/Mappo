// One feature per yard. Check a covering set of disks, so a curved
// border or a bed corner cannot slip through a narrow gap in the lot.
function fitParcelGarden(lot,seed,roll,vacant){
 const ring=lot.polygons[0].outer,n=ring.length,area=nwEstateArea(lot.polygons);
 if(area<25)return null;
 const edges=ring.map((a,i)=>{
  const b=ring[(i+1)%n],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
  return {a,len,cos:dx/len,sin:dy/len,rank:len*(.5+roll('bed'+i))};
 }).filter(e=>e.len>=3.5).sort((a,b)=>b.rank-a.rank).slice(0,6);
 const choice=roll('kind'),kitchen=choice<(area>125?.54:.32);
 const kind=kitchen?'potager':choice<.76?'flowers':'hedge';
 const styles=kitchen?['potager',roll('border')<.5?'flowers':'hedge']:[kind];
 for(const style of styles){
  const square=style==='potager',hedge=style==='hedge';
  for(const size of square?[4.3,3.6,3]:[7.2,5.4,3.8]){
   if(square&&size*size>area*.18)continue;
   for(const {a,len,cos,sin} of edges){
    if(len<size+.65)continue;
    const point=(x,y)=>({x:a.x+x*cos-y*sin,y:a.y+x*sin+y*cos});
    for(const fraction of [.5,.08,.92,.28,.72]){
     const start=.32+fraction*(len-size-.64),samples=[],path=[];
     function check(p,radius){
      if(!vacant(p,radius))return false;
      samples.push({...p,radius});return true;
     }
     if(square){
      const center=point(start+size/2,size/2+.52);
      let good=true;
      for(const x of [-1,0,1])for(const y of [-1,0,1]){
       if(good)good=check(point(start+size/2+x*size/3,size/2+.52+y*size/3),size*.237);
      }
      if(good)return {style,parcelId:lot.id,seed,center,angle:Math.atan2(sin,cos),size,samples};
     }else{
      const radius=hedge?.48:.55;
      const phase=roll('wave')*6.28;
      const steps=Math.ceil(size/.28);
      // Round the ends into the yard on wider lots, then try a
      // shallower sweep before leaving a narrow boundary unplanted.
      for(const sweep of hedge?[.29,.065]:[.12]){
       samples.length=0;path.length=0;
       for(let k=0;k<=steps;k++){
        const t=k/steps,u=t*2-1;
        const x=hedge?size*(.5+.5*Math.sin(u*1.46)/Math.sin(1.46)):t*size;
        const y=hedge?.93+size*sweep*(1-Math.cos(u*1.46)):1.2+.30*Math.sin(phase+t*5.6)+size*sweep*u*u;
        const p=point(start+x,y);
        if(!check(p,radius))break;
        path.push(p);
       }
       if(path.length===steps+1)return {style,parcelId:lot.id,seed,center:path[Math.floor(steps/2)],size,samples,path};
      }
     }
    }
   }
  }
 }
 return null;
}
// Render in metres, reusing each parcel's illustration while panning.
// Limit the cache even when a large world has hundreds of gardens.
const gardenTiles=new Map();
function drawParcelGarden(ctx,g,{width,height,camera}){
 const z=camera.zoom,x=width/2+(g.center.x-camera.x)*z,y=height/2-(g.center.y-camera.y)*z;
 const span=g.size+2,r=span*z/2;
 if(x+r<0||x-r>width||y+r<0||y-r>height||g.size*z<2)return;
 if(z<4){
  ctx.save();ctx.translate(x,y);ctx.scale(z,-z);
  if(g.style==='potager'){
   ctx.rotate(g.angle);ctx.fillStyle='#825d3a';ctx.fillRect(-g.size/2,-g.size/2,g.size,g.size);
   ctx.fillStyle='#849644';const t=g.size/4;
   for(const i of [-1,1])for(const j of [-1,1])ctx.fillRect(i*t-t*.72,j*t-t*.72,t*1.44,t*1.44);
  }else{
   ctx.beginPath();for(const p of g.path)ctx.lineTo(p.x-g.center.x,p.y-g.center.y);
   ctx.lineCap='round';ctx.lineWidth=.64;ctx.strokeStyle=g.style==='hedge'?'#56672e':'#99935e';ctx.stroke();
  }
  ctx.restore();return;
 }
 let tile=gardenTiles.get(g);
 if(!tile){
  const n=Math.ceil(span*38);
  tile=typeof OffscreenCanvas==='function'?new OffscreenCanvas(n,n):document.createElement('canvas');
  tile.width=tile.height=n;
  const c=tile.getContext('2d');
  c.translate(n/2,n/2);c.scale(n/span,-n/span);
  paintParcelGarden(c,g);
  if(gardenTiles.size>=72)gardenTiles.delete(gardenTiles.keys().next().value);
  gardenTiles.set(g,tile);
 }
 ctx.drawImage(tile,x-r,y-r,r*2,r*2);
}
function paintParcelGarden(c,g){
 let seed=(g.seed+103)*1777;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const tau=Math.PI*2,pick=arr=>arr[Math.floor(rnd()*arr.length)];
 function leaf(x,y,w,h,a,color){
  c.beginPath();c.ellipse(x,y,w,h,a,0,tau);c.fillStyle=color;c.fill();
 }
 const dot=(x,y,r,color)=>leaf(x,y,r,r,0,color);
 function blossom(x,y,r,color){
  const phase=rnd()*tau;
  for(let k=0;k<5;k++){
   const a=phase+tau*k/5;
   dot(x+r*.53*Math.cos(a),y+r*.53*Math.sin(a),r*.49,color);
  }
  dot(x,y,r*.32,'#edbd54');
 }
 if(g.style==='potager'){
  c.rotate(g.angle);c.scale(g.size/4,g.size/4);
  c.fillStyle='rgba(161,130,86,.32)';c.fillRect(-1.98,-1.98,3.96,3.96);
  const rotation=Math.floor(rnd()*4);
  for(let k=0;k<4;k++){
   const style=(k+rotation)%4;
   c.save();c.translate(k%2?1.07:-1.07,k>1?1.07:-1.07);
   c.fillStyle='#6a4b30';c.fillRect(-.88,-.88,1.76,1.76);
   c.fillStyle='#896242';c.fillRect(-.83,-.84,1.66,1.65);
   for(let j=0;j<95;j++)dot((rnd()-.5)*1.61,(rnd()-.5)*1.61,.012+rnd()*.035,pick(['#ac8252','#725136','#61472f']));
   const count=style%2?3:2;
   for(let i=0;i<count;i++)for(let j=0;j<count;j++){
    const x=(i+.5)*1.56/count-.78,y=(j+.5)*1.56/count-.78;
    if(count===2){
     const colors=style===0?['#35441e','#56732a','#88a13e','#c1c965']:['#48303b','#744453','#a26778','#d29294'];
     dot(x+.025,y-.03,.325,'#473723');dot(x,y,.302,colors[0]);
     for(let l=0;l<14;l++){
      const a=l*2.4+style,r=.225-l*.014;
      leaf(x+r*Math.cos(a),y+r*Math.sin(a),.119,.084,a+1.4,colors[1+l%2]);
      dot(x+r*Math.cos(a)-.03,y+r*Math.sin(a)+.042,.034,colors[3]);
     }
     dot(x,y,.075,colors[3]);
    }else{
     dot(x,y-.04,.17,'#51391c');
     for(let l=0;l<6;l++){
      const a=l*tau/6+.16*rnd();
      leaf(x+.1*Math.cos(a),y+.1*Math.sin(a),.129,.047,a,l%2?'#92ab44':'#466529');
     }
     dot(x,y,.072,style===1?'#ea9036':'#bdc962');
    }
   }
   c.restore();
  }
  return;
 }
 const hedge=g.style==='hedge',path=g.path.map(p=>({x:p.x-g.center.x,y:p.y-g.center.y}));
 c.lineCap='round';c.lineJoin='round';
 function stroke(w,color,dx,dy){
  c.beginPath();for(const p of path)c.lineTo(p.x+dx,p.y+dy);
  c.lineWidth=w;c.strokeStyle=color;c.stroke();
 }
 if(hedge){
  stroke(.67,'rgba(62,47,24,.36)',.045,-.085);
  stroke(.64,'#384521',0,0);stroke(.53,'#56662a',-.035,.035);stroke(.29,'#788836',-.08,.086);
 }else stroke(.33,'rgba(98,75,41,.28)',0,-.035);
 const palette=pick([['#fff2c8','#d6b3df','#ad94cb','#ffcf65'],['#fff0d4','#ed9a78','#efb348','#e48265'],['#f8ebc3','#e6ae68','#d9838a','#beb6dd']]);
 const flowers=[];
 for(let j=1;j<path.length;j++){
  const p=path[j-1],q=path[j];
  const span=hedge ? .30+.03*Math.sin(j*.8) : .28+.125*Math.sin(j*.82+g.seed);
  for(let k=0;k<32;k++){
   const a=rnd()*tau,r=span*Math.sqrt(rnd()),t=rnd();
   const x=p.x+(q.x-p.x)*t+r*Math.cos(a),y=p.y+(q.y-p.y)*t+r*Math.sin(a);
   const tone=hedge?['#3f5122','#52642a','#687b2d','#7f913f','#98a44a']:['#47592d','#64763c','#758746','#939a51','#9eaa68'];
   const light=Math.max(0,Math.min(4,Math.floor(rnd()*4.7+(Math.sin(a)-Math.cos(a))*.8)));
   leaf(x,y,.05+rnd()*.061,.028+rnd()*.032,rnd()*tau,tone[light]);
  }
  if(hedge?(j%12===4&&rnd()<.72):j%2===1){
   const color=hedge?'#fff4d4':pick(palette);
   for(let k=0;k<(hedge?3:6);k++){
    const a=rnd()*tau,d=rnd()*(hedge ? .13 : span*.84);
    flowers.push([p.x+d*Math.cos(a),p.y+d*Math.sin(a),(.055+rnd()*.062)*(hedge?.8:1),color]);
   }
  }
 }
 for(const f of flowers)blossom(...f);
}
