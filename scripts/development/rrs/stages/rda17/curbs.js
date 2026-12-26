// Keep a clear route across the edging at each path or bridge. Cache
// nearby segments for the survey instead of scanning every entrance per stone.
function r17Entrances(plan){
 const grid=new Map(),cell=x=>Math.floor(x/12);
 for(const path of plan.paths){
  if(!path.points?.length)continue;
  const margin=(path.width||1.4)/2+.66;
  for(let i=1;i<path.points.length;i++){
   const a=path.points[i-1],b=path.points[i];
   const count=Math.max(1,Math.ceil(lineDistance(a,b)/12));
   for(let n=0;n<count;n++){
    const l=lineLerp(a,b,n/count),r=lineLerp(a,b,(n+1)/count);
    for(let x=cell(Math.min(l.x,r.x)-margin);x<=cell(Math.max(l.x,r.x)+margin);x++)
     for(let y=cell(Math.min(l.y,r.y)-margin);y<=cell(Math.max(l.y,r.y)+margin);y++){
      const k=x+','+y;
      if(!grid.has(k))grid.set(k,[]);
      grid.get(k).push({a:l,b:r,margin});
     }
   }
  }
 }
 return p=>grid.get(cell(p.x)+','+cell(p.y))?.some(s=>nwEstateDistance(p,s.a,s.b)<s.margin);
}
function r17Curb(c,plan,network,q,f,sign,half,salt,view,weight,t0,t1){
 const z=view.camera.zoom;
 if(!q.spans.length||f.length<.75||z<2.8)return;
 network.entrance??=r17Entrances(plan);
 const count=Math.max(1,Math.round(f.length/1.16)),span=f.length/count;
 const ux=Math.cos(f.angle),uy=Math.sin(f.angle);
 const first=Math.max(0,Math.floor(t0/span)),last=Math.min(count,Math.ceil(t1/span));
 for(let i=first;i<last;i++){
  const d=(i+.5)*span,s=f.distance+d;
  const town=q.spans.find(t=>t.a<=s&&s<=t.b);
  if(!town||s<Math.max(q.startJoin,half)+.78||q.length-s<Math.max(q.endJoin,half)+.78)continue;
  const blend=Math.min(1,(s-town.a)/5,(town.b-s)/5);
  const scatter=nwGroundHash(salt,Math.round(s*5),sign);
  if(blend<.18||scatter>blend+.16)continue;
  const offset=sign*(half+.155);
  const p={x:f.a.x+d*ux+uy*offset,y:f.a.y+d*uy-ux*offset};
  if(network.entrance(p))continue;
  const pt=xy(p,view),width=(span-.042)*z,height=(.288+.039*scatter)*z;
  c.save();
  c.translate(pt.x,pt.y);c.rotate(-f.angle);
  c.globalAlpha*=weight*Math.min(1,.32+blend)*Math.min(1,(z-2.8)/2.3);
  c.fillStyle='#6a4a36b3';c.fillRect(-width/2,-height/2,width,height+.045*z);
  c.fillStyle=scatter<.28?'#c5b192':scatter<.64?'#dac4a0':'#cdbb9e';
  c.fillRect(-width/2+.022*z,-height/2+.03*z,width-.044*z,height-.06*z);
  c.fillStyle='#ffedcbad';c.fillRect(-width/2+.035*z,-height/2+.03*z,width-.07*z,.045*z);
  c.restore();
 }
}
