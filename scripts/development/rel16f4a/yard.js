function yardAnchor(lot){
 const ring=lot.polygons[0].outer;
 return {x:ring.reduce((s,p)=>s+p.x,0)/ring.length,y:ring.reduce((s,p)=>s+p.y,0)/ring.length};
}
function yardRecord(o,anchor){
 const center=o.center??(o.a?{x:(o.a.x+o.b.x)/2,y:(o.a.y+o.b.y)/2}:o);
 const raw=o.a?[o.a,o.b,...(o.leaves??[])]:o.path??[];
 return {...(o.appearance?{variant:o.rotationDegrees}:{}),kind:o.style??o.appearance.key,x:center.x-anchor.x,y:center.y-anchor.y,
  size:o.radius??o.size??Math.hypot(o.b.x-o.a.x,o.b.y-o.a.y),
  turn:o.rotationDegrees??(o.angle??0)*180/Math.PI,scale:1,
  points:raw.map(p=>({x:p.x-center.x,y:p.y-center.y}))};
}
function yardObject(parcelId,anchor,r,index){
 const x=anchor.x+r.x,y=anchor.y+r.y,theta=r.turn*Math.PI/180;
 const c=Math.cos(theta)*r.scale,s=Math.sin(theta)*r.scale;
 const points=r.points.map(p=>({x:x+c*p.x-s*p.y,y:y+s*p.x+c*p.y}));
 const item={parcelId,anchor,r,index,x,y,points};
 if(['oak','shrub'].includes(r.kind)){
  item.plant={id:parcelId.split(":").at(-1)+"/"+(r.variant??r.turn),parcelId,x,y,radius:r.size*r.scale,rotationDegrees:r.turn,appearance:{kind:'builtin',key:r.kind}};
 }else if(['potager','hedge','flowers'].includes(r.kind)){
  item.garden={parcelId,style:r.kind,seed:Number(parcelId.split(':').at(-1))>>>0,center:{x,y},size:r.size,angle:theta,
   path:points.map(p=>({x:x+(p.x-x)/r.scale,y:y+(p.y-y)/r.scale}))};
 }else item.fence={parcelId,style:r.kind,a:points[0],b:points[1],leaves:points.slice(2)};
 return item;
}
function yardModel(plan,project,source,existing,appearance){
 let data=parcelYardCache.get(plan);
 if(data&&data.source===source&&data.project===project&&data.appearance===appearance)return data;
 const gardens=[],fences=[],plants=surveyParcelYards(plan,project,existing,gardens,fences);
 const lots=new Map(),items=[];
 for(const a of plan.areas)if(a.kind==='parcel'&&a.polygons[0]?.outer.length)lots.set(a.id,{anchor:yardAnchor(a),rows:[]});
 for(const row of appearance?.objects??[]){
  const lot=lots.get(row.targetId);
  if(lot&&row.settings.yard){lot.rows=row.settings.yard;lot.saved=true;}
 }
 for(const o of [...fences,...gardens,...plants]){
  const lot=lots.get(o.parcelId);
  if(lot&&!lot.saved)lot.rows.push(yardRecord(o,lot.anchor));
 }
 for(const [id,lot] of lots)lot.rows.forEach((r,i)=>items.push(yardObject(id,lot.anchor,r,i)));
 data={lots,items,project,source,appearance};
 parcelYardCache.set(plan,data);
 return data;
}
function drawParcelYards(ctx,plan,project,source,existing,view,appearance=null,editor=null){
 const data=yardModel(plan,project,source,existing,appearance);
 const items=editor?editor.frame(data):data.items;
 const plants=[],fences=[],gardens=[];
 for(const i of items){
  if(i.plant)plants.push(i.plant);
  else if(i.garden)gardens.push(i);
  else fences.push(i.fence);
 }
 drawParcelFences(ctx,fences,view);
 for(const i of gardens){
  const scale=i.r.scale;
  if(scale===1)drawParcelGarden(ctx,i.garden,view);
  else{
   const {camera,width,height}=view;
   const x=width/2+(i.x-camera.x)*camera.zoom,y=height/2-(i.y-camera.y)*camera.zoom;
   ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.translate(-x,-y);
   drawParcelGarden(ctx,i.garden,view);ctx.restore();
  }
 }
 if(plants.length)nwDrawScatterInstances(ctx,plants,project,view);
}
function yardUpdate(view,id,rows){
 const state=view.document.canvas??nwEmptyCanvas(),objects=state.objects.slice();
 const i=objects.findIndex(o=>o.targetId===id);
 objects[i<0?objects.length:i]={targetId:id,settings:{...objects[i]?.settings,yard:rows}};
 return {...state,objects};
}
