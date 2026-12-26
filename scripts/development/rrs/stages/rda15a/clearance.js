// RDA-15A. A terrace is still plantable. Only the rim, the strip of
// exposed earth and a little space beyond the full crown need to be clear.
// Test in world metres, so the same tree survives every camera and export.
function nwForestRims(areas,m){
 const bins=new Map(),wide=[],cell=v=>Math.floor(v/32);
 function visit(x0,y0,x1,y1,fn){
  const l=cell(x0),r=cell(x1),b=cell(y0),t=cell(y1);
  for(let i=l;i<=r;i++)for(let j=b;j<=t;j++){
   m.spend();
   if(fn(i*16384+j)===false)return false;
  }
  return true;
 }
 for(const band of areas){
  if(band.kind!=='terrainBand')continue;
  const rise=band.payload?.deltaMm??band.riseMm;
  const slope=band.payload?.slopePercent??band.slopePercent??100;
  // Match the renderer's southeast projection at a fixed editing scale.
  const wall=rise>0?.62+.38*slope/100:Math.max(0,(slope-70)/30);
  const drop=wall*Math.min(34,2+3*Math.sqrt(Math.abs(rise)*.006))/6;
  for(const poly of band.geometry?.polygons??band.polygons){
   for(const ring of [poly.outer,...poly.holes]){
    let a=ring[ring.length-1];
    for(const b of ring){
     m.spend();
     const left=Math.min(a.x,b.x),right=Math.max(a.x,b.x)+.38*drop;
     const top=Math.max(a.y,b.y),bottom=Math.min(a.y,b.y)-drop;
     const edge={a,b,drop,left,right,top,bottom};
     if((cell(right)-cell(left)+1)*(cell(top)-cell(bottom)+1)>64)wide.push(edge);
     else visit(left,bottom,right,top,key=>{
      let bucket=bins.get(key);
      if(!bucket)bins.set(key,bucket=[]);
      bucket.push(edge);
     });
     a=b;
    }
   }
  }
 }
 if(!bins.size&&!wide.length)return ()=>true;
 return (p,r)=>{
  const gap=r+Math.max(1,.35*r);
  function clear(edges){
   for(const {a,b,drop,left,right,top,bottom} of edges){
    m.spend();
    if(p.x+gap<left||p.x-gap>right||p.y+gap<bottom||p.y-gap>top)continue;
    if(nwScatterDistance(p,a,b,m)<=gap)return false;
    // Sweep the centre backwards for the projected face, including the
    // corners. This protects the downhill side without stripping the crest.
    if(drop&&nwGeoSegmentsNear(a,b,p,{x:p.x-.38*drop,y:p.y+drop},r+.25,m))return false;
   }
   return true;
  }
  return clear(wide)&&visit(p.x-gap,p.y-gap,p.x+gap,p.y+gap,key=>{
   const edges=bins.get(key);
   return !edges||clear(edges);
  });
 };
}
