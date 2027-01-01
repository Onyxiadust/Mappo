// RV5-06. Point queries only. Keep the original record order and do all
// geometry, near-border and overlap decisions with the native pickers.
// The window covers the widest halo at the current zoom. Line bounds
// include the actual road, path or bridge half-width.
const nwPickExtents=new WeakMap();
function nwPickWindow(plan,p,zoom){
 let lists=nwPickExtents.get(plan);
 if(!lists){
  const prepare=(rows,kind)=>{
   const extents=new Float64Array(rows.length*4);
   for(let i=0;i<rows.length;i++){
    const b=nwDiagnosticRecordBounds({kind,row:rows[i]}),j=i*4;
    extents[j]=b.minX;extents[j+1]=b.maxX;
    extents[j+2]=b.minY;extents[j+3]=b.maxY;
   }
   return {rows,extents};
  };
  lists={areas:prepare(plan.areas,'area'),roads:prepare(plan.roads,'line'),
   paths:prepare(plan.paths,'line'),junctions:prepare(plan.junctions,'point')};
  nwPickExtents.set(plan,lists);
 }
 const pad=12/zoom+1e-7;
 const left=p.x-pad,right=p.x+pad,bottom=p.y-pad,top=p.y+pad;
 function nearby({rows,extents:b}){
  const kept=[];
  for(let i=0,j=0;i<rows.length;i++,j+=4){
   if(b[j]>right||b[j+1]<left||b[j+2]>top||b[j+3]<bottom)continue;
   kept.push(rows[i]);
  }
  return kept;
 }
 return {areas:nearby(lists.areas),roads:nearby(lists.roads),
  paths:nearby(lists.paths),junctions:nearby(lists.junctions)};
}
