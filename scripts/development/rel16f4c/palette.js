const decorTabs=[
 ['Plants',[
  ['oak','Tree','A leafy shade tree with a broad crown.'],
  ['shrub','Shrub','A low bush for a border or small gap.'],
  ['potager','Kitchen garden','Four timber beds with vegetables.'],
  ['flowers','Flowers','A curved strip of wildflowers.'],
  ['hedge','Hedge','A gently curved row of trimmed bushes.']]],
 ['Fences',[
  ['rail','Split rail','An open timber fence with spaced posts.'],
  ['picket','Picket fence','Close pale pickets with timber posts.'],
  ['stone','Stone wall','A low wall of aged fieldstone.'],
  ['corner','Garden corner','A short timber border with stones and shrubs.']]],
 ['Everyday',[
  ['firewood','Firewood','Stacked logs and a chopping block.'],
  ['laundry','Clothesline','Drying linens and a woven basket.'],
  ['well','Garden well','A stone well with a bucket and stepping stones.'],
  ['cart','Work yard','A handcart, crates and a barrel.']]]
];
function decorRecord(kind,x=0,y=0,turn=0){
 const size=lifeSizes[kind]?.[0]??({oak:1.6,shrub:.72,potager:3.6,flowers:4.8,hedge:4.8,corner:3.2}[kind]??5);
 const points=[];
 if(kind==='hedge'||kind==='flowers'){
  for(let i=-10;i<=10;i++){
   const t=i/10;
   points.push({x:t*size/2,y:kind==='hedge'?.55*t*t:.25*Math.sin(3*t)});
  }
 }else if(['rail','picket','stone','corner'].includes(kind)){
  points.push({x:-size/2,y:0},{x:size/2,y:0});
  if(kind==='corner')points.push({x:-1.1,y:.34},{x:-.59,y:.34});
 }
 return {kind,x,y,turn,scale:1,size,points,...(kind==='oak'||kind==='shrub'?{variant:37}:{})};
}
function decorDraw(ctx,item,view){
 if(item.life)drawLife(ctx,item,view);
 else if(item.garden)drawParcelGarden(ctx,item.garden,view);
 else if(item.fence)drawParcelFences(ctx,[item.fence],view);
 else nwDrawScatterInstances(ctx,[item.plant],null,view);
}
function decorThumb(doc,kind){
 const c=doc.createElement('canvas'),r=decorRecord(kind),width=248,height=144;
 c.width=width;c.height=height;c.setAttribute('aria-hidden','true');
 const item=yardObject('preview:7',{x:0,y:0},r,0);
 const span=item.plant?r.size*(kind==="shrub"?3.25:2.5):item.garden&&!r.points.length?r.size*1.25:r.size*.78;
 decorDraw(c.getContext('2d'),item,{width,height,camera:{x:0,y:0,zoom:height/span}});
 return c;
}
const decorPlots=new WeakMap();
function decorParcel(plan,p){
 let entries=decorPlots.get(plan);
 if(!entries){
  entries=[];
  for(const a of plan.areas)if(a.kind==='parcel'&&a.polygons.length){
   let l=Infinity,b=Infinity,r=-Infinity,t=-Infinity;
   for(const poly of a.polygons)for(const q of poly.outer){
    l=Math.min(l,q.x);b=Math.min(b,q.y);r=Math.max(r,q.x);t=Math.max(t,q.y);
   }
   entries.push({a,l,r,b,t});
  }
  entries.sort((a,b)=>b.a.id.localeCompare(a.a.id));decorPlots.set(plan,entries);
 }
 for(const {a,l,r,b,t} of entries){
  if(p.x>=l&&p.x<=r&&p.y>=b&&p.y<=t&&nwGeometryPointLocation(p,a.polygons,nwCreateStructureMeter())!=='outside')return a;
 }
 return null;
}
