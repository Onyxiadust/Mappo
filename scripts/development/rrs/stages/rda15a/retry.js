  // Reuse the original cell, seed, species, scale, and ID. Reserve all
  // accepted neighbours first. Each alternate must pass the same tests as
  // an original point, including custom exclusions, roads and water.
  if(retry.length){
   const spots=new Map();
   const occupy=t=>spots.set(t.cellX+':'+t.cellY,t);
   for(let i=first;i<instances.length;i++)occupy(instances[i]);
   function free(p,c){
    for(let dx=-range;dx<=range;dx++)for(let dy=-range;dy<=range;dy++){
     m.spend();
     const other=spots.get((c.cellX+dx)+':'+(c.cellY+dy));
     if(other&&Math.hypot(other.x-p.x,other.y-p.y)<c.radius+other.radius+s.minSpacingMetres)return false;
    }
    return true;
   }
   for(const c of retry){
    const jitter=k=>nwScatterStream(s.key,s.seed,c.cellX,c.cellY,k)/4294967296;
    const options=[];
    for(let i=0;i<9;i++){
     m.spend(12+2*s.key.length);
     const x=round((c.cellX+.08+.37*(i%3)+.1*jitter(173+i))*s.cellMetres);
     const y=round((c.cellY+.08+.37*Math.floor(i/3)+.1*jitter(457+i))*s.cellMetres);
     options.push({x,y,d:(x-c.x)**2+(y-c.y)**2});
    }
    for(const p of options.sort((a,b)=>a.d-b.d)){
     if(!crownClear(p,c.radius)||!free(p,c)||!allowed(p,c.radius))continue;
     if(++sourceCount>4096||instances.length>=8192)nwScatterFail('derived instance allowance','RESOURCE_EXHAUSTED');
     const placed={...c,x:p.x,y:p.y};
     occupy(placed);instances.push(placed);
     break;
    }
   }
  }
