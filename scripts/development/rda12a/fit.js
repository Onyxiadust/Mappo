 function fitGroup(lot,homes,roll,vacant,obstacles){
  const profile=context.profile(lot,homes);
  const ring=lot.polygons[0].outer,anchor=owners.get(lot.id).anchor;
  const edges=ring.map((a,i)=>{
   const b=ring[(i+1)%ring.length],len=lineDistance(a,b);
   return {a,len,u:(b.x-a.x)/len,v:(b.y-a.y)/len,i};
  }).filter(e=>e.len>1);
  const access=pathsById.get(profile.access)?.points;
  const streets=access?[access]:obstacles.filter(o=>o.street).map(o=>o.line);
  const trees=obstacles.filter(o=>o.center?.appearance?.key==='oak');
  const occupied=[],placed=[],available=new Set(parcelKinds);
  const limit=Math.ceil(rate*({farm:6,merchant:4,inn:4,smith:3,workshop:3}[profile.purpose]??2));
  while(placed.length<limit&&available.size){
   const k=chooseDetail(available,profile,placed,roll);
   if(!k)break;
   available.delete(k);
   const rule=placementTags[k],companion=placed.find(p=>rule.near.includes(p.kind));
   const variant=Math.floor(roll('style-'+k)*(decorStyles[k]?.length??1));
   const r=styledDecoration(k,0,0,0,variant);
   r.scale*=k==='apple'?.86:k==='stall'?.84:k==='cropbed'?.81:1;
   const w=lifeSizes[k][0]*r.scale,h=lifeSizes[k][1]*r.scale;
   const n=Math.ceil(w/.65),radius=Math.hypot(w/n,h)/2+.09;
   let best=null;
   for(const {a,u,v,len,i} of edges){
    if(len<w+.65)continue;
    const bias=roll('bias-'+k+'-'+i)*.3;
    for(const depth of [radius+.36,radius+1.43,radius+2.8]){
     for(const t of [.5,.025,.975,.29,.71]){
      const d=w/2+.32+t*(len-w-.64),x=a.x+d*u-depth*v,y=a.y+d*v+depth*u;
      const p={x,y};
      if(!vacant(p,radius)||occupied.some(b=>lineDistance(b,p)<radius+b.radius+.28))continue;
      let front=0;
      if(streets.length){
       front=18;
       for(const path of streets)for(let j=1;j<path.length;j++)front=Math.min(front,nwEstateDistance(p,path[j-1],path[j]));
      }
      const wall=profile.home.ps[0].outer;
      let gap=Infinity;
      for(let j=0;j<wall.length;j++)gap=Math.min(gap,nwEstateDistance(p,wall[j],wall[(j+1)%wall.length]));
      let score=bias+decorationSiteScore(rule.site,front,gap,d,len,depth);
      if(companion)score+=lineDistance(p,companion)*1.8+3*(1-Math.abs(u*companion.u+v*companion.v));
      if(rule.site==='shade'&&trees.length)score+=Math.min(...trees.map(o=>lineDistance(p,o.center)));
      if(best&&score>=best.score)continue;
      const samples=[];
      for(let q=0;q<n;q++){
       const offset=w*((q+.5)/n-.5),sample={x:x+offset*u,y:y+offset*v,radius};
       if(!vacant(sample,radius)||occupied.some(b=>lineDistance(b,sample)<radius+b.radius+.28))break;
       samples.push(sample);
      }
      if(samples.length===n)best={kind:k,score,x,y,u,v,samples};
     }
    }
   }
   if(!best)continue;
   r.x=best.x-anchor.x||0;r.y=best.y-anchor.y||0;
   r.turn=Math.atan2(best.v,best.u)*180/Math.PI||0;
   owners.get(lot.id).rows.push(r);
   for(const p of best.samples){occupy(p);occupied.push(p)}
   placed.push(best);
  }
 }
