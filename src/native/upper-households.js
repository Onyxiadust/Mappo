// RGEO-09F-D. Fit a rear house and independent, inward-facing wings
// between the surveyed front corners. Keep the original road station.
import {nwPosePoint} from './engine/world-pose.js';
import {nwClassifyOccupiedArea,nwGeometryWorldPolygons,nwGeometryPolygonsContact} from './engine/world-geometry.js';
import {NW_LIMITS} from './engine/world-structure.js';
import {NW_ESTATE_WINGS,NW_ESTATE_GUILDS,nwDiversityWord,nwEstateTrade} from './engine/town-generator.js';

// V40. Walk each street face in road-station order. Use the actual road
// relation for adjacency, but never feed allocated entity IDs into the seed.
function nwNeighborhoodPlans(rows,advanced,seed,byId,rel,m){
 const streets=new Map(),districts=new Map(),plans=[];
 const {household:options,charter,neighborhood}=advanced;
 for(const row of rows){
  m.spend();
  const path=byId.get(rel.get('access-binding:'+row.e.id).targetId);
  const join=rel.get('connection:'+path.id),road=byId.get(join.targetId);
  const {side,distance}=join.payload.targetPort;
  const face=road.id+':'+side;
  if(!streets.has(face))streets.set(face,[]);
  if(!districts.has(row.district))districts.set(row.district,[]);
  const draw=(tag,n)=>nwDiversityWord(seed,'buildings',row.key,'household-'+tag)%n;
  const rule=charter[row.district],roll=draw('share',100);
  let near=Infinity;
  for(const p of neighborhood.centers)near=Math.min(near,Math.hypot(row.entry.x-p.x,row.entry.y-p.y));
  const intensity=Math.max(0,Math.min(1,.62*Math.exp(-near/95)+.045*road.payload.width+
   ({merchant:.22,artisan:.14,outskirts:-.24,noble:-.1}[row.district]??0)));
  const plan={row,path,draw,distance,intensity,chosen:roll<rule.share,rank:roll-42*intensity,
   principalId:row.e.id,layout:'single',turn:0};
  streets.get(face).push(plan);districts.get(row.district).push(plan);
 }
 // Keep each district's original seeded number of attempts, including
 // 0% and 100%. Concentrate automatic households near busy destinations.
 if(!neighborhood.custom)for(const group of districts.values()){
  const quota=group.filter(p=>p.chosen).length;
  group.sort((a,b)=>a.rank-b.rank).forEach((p,i)=>{p.chosen=i<quota;});
 }
 for(const group of streets.values()){
  group.sort((a,b)=>a.distance-b.distance);
  const block=group[0].draw('street',100),lean=group[0].draw('lean',9)-4;
  let previous=null;
  for(const p of group){
   const {row,draw,intensity,chosen}=p;
   const rule=charter[row.district];
   const adjacent=previous&&p.distance-previous.distance<36?previous:null;
   const trade=options.guild&&rule.trade!=='inherit'?rule.trade:options.guild;
   let request=trade;
   if(trade==='auto'){
    const local=(tag,n)=>tag==='guild-trade'?block%n:draw(tag,n);
    request=nwEstateTrade({s:row,size:!neighborhood.custom&&draw('local',100)<55?local:draw});
   }
   if(chosen&&options.layout==='auto'){
    const weight=draw('property',100)+Math.round(23*intensity+.19*(rule.wealth-50));
    let layout=weight<(neighborhood.living?39:52)?'pair':weight<75?'ell':weight<99?'yard':'enclosed';
    // Keep seeded eligibility and explicit layouts. On automatic plots
    // try a second side wing before falling back to the original pair.
    if(neighborhood.confluence&&!neighborhood.custom&&layout==='pair'&&draw('infill',100)<62)layout='ell';
    if(adjacent?.want===layout){
     layout=layout==='pair'?(draw('break',2)?'ell':'yard'):layout==='enclosed'?'yard':'pair';
    }
    p.want=layout;
    // Not every detached wing is a business. Keep explicit trades.
    if(layout==='pair'&&!neighborhood.custom&&trade==='auto'&&draw('domestic',100)>intensity*75)request=null;
   }
   p.trade=request;
   p.offset=(.9-intensity)*.96+(block%7-3)*.10+(draw('recess',13)-6)*.12;
   p.angle=lean+draw('turn',11)-5;
   p.width=.84+.015*draw('width',11);
   p.garden=!chosen&&!neighborhood.custom&&draw('garden',100)<48-intensity*34;
   p.adjacent=adjacent?.principalId??null;
   plans.push(p);previous=p;
  }
 }
 return plans;
}

// An unaccompanied home can sit farther back or turn toward an open
// side. Keep the final leg normal to the street and the first to the door.
function nwSetSingleHouse(plan,m){
 const {row,path,garden,offset,angle}=plan,{e,entry,rotation,shape,lot,detail}=row;
 const end=path.geometry.points[1],run=Math.hypot(entry.x-end.x,entry.y-end.y);
 const shift=Math.max(.85-run,offset+(garden?1.05:0));
 const factor=garden ? .78 : Math.min(1,plan.width+.05);
 const scale=loop=>loop.map(p=>({x:p.x*factor||0,y:p.y*factor||0}));
 const polygons=[{outer:scale(shape.outer),holes:shape.holes.map(scale)}];
 for(const degrees of path.geometry.points.length===2&&run>3.2?[angle,0]:[0]){
  const r=rotation+degrees*Math.PI/180,turn=r>Math.PI?r-2*Math.PI:r<=-Math.PI?r+2*Math.PI:r;
  const bend=degrees?{...nwPosePoint({x:0,y:-run*.55},e.geometry.transform),z:0}:end;
  const length=(degrees?run*.55:run)+shift;
  if(length<.8)continue;
  const door={...nwPosePoint({x:0,y:length},{...bend,rotation:turn}),z:0};
  const geometry={...e.geometry,polygons,transform:{...door,rotation:turn||0}};
  if(nwClassifyOccupiedArea(nwGeometryWorldPolygons({...e,geometry},m),lot,m)!=='contained')continue;
  e.geometry=geometry;
  if(degrees)path.geometry.points.splice(1,0,bend);
  path.geometry.points[0]=door;
  if(detail){
   const foot=path.geometry.points.at(-1);
   detail.entry={x:door.x,y:door.y};detail.setback=Math.hypot(door.x-foot.x,door.y-foot.y);
  }
  plan.turn=degrees;
  return;
 }
 plan.garden=false;
}

function nwFitShelfCourt(row,options,guild,size,m,approach=null){
 const {e,lot,rotation,shape}=row;
 const project=(x,y)=>({...nwPosePoint({x,y},e.geometry.transform),z:0});
 const inside=geometry=>{
  const area=nwGeometryWorldPolygons({kind:'building',geometry},m);
  return nwClassifyOccupiedArea(area,lot,m)==='contained'?area:null;
 };
 const depth=Math.max(...shape.outer.map(v=>v.y));
 const ys=row.ring.map(p=>(p.y-row.entry.y)*Math.cos(rotation)-(p.x-row.entry.x)*Math.sin(rotation)).sort((a,b)=>a-b);
 // Use the entrance frame, independent of the terrain band. A clipped
 // lot may have more than four vertices. The final polygon test decides.
 const rear=approach?ys.at(-1)-.28:ys[2]-.22;
 const front=approach?Math.max(-1.4,ys[0]+.28,.7-approach.run):Math.max(-.92,ys[1]+.15);
 const kinds=['shed','workshop','stable','cottage'];
 const kind=guild?.wing??(options.kind==='auto'?kinds[size('wing',4)]:options.kind);
 const first=size('side',2)?1:-1;
 const layouts=guild?.layouts??['yard','ell','yard','enclosed'];
 const want=options.layout==='auto'?layouts[size('layout',layouts.length)]:options.layout;
 const choices=want==='enclosed'?['enclosed','yard','pair']:want?[want,'pair']:['pair'];
 // Work in the street frame. A 1 m driveway runs between the side
 // doors. Each branch has its own binding, even on the common segment.
 // A tight frontage can give up the discretionary setback and turn
 // before giving up the household or dropping to a smaller layout.
 const decorative=approach?.living&&options.driveway===false;
 const reclaim=decorative&&approach.reclaim;
 // Fit the whole outline at its proposed new door. Translate each
 // parcel half-plane once. Final native containment still decides.
 const planes=reclaim?row.ring.map((a,i)=>{
  const b=row.ring[(i+1)%row.ring.length],dx=b.x-a.x,dy=b.y-a.y;
  const c=Math.cos(rotation),s=Math.sin(rotation);
  return {x:dy*c-dx*s,y:-dy*s-dx*c,limit:dx*(row.entry.y-a.y)-dy*(row.entry.x-a.x)-.21*Math.hypot(dx,dy)};
 }):[];
 const scales=approach?.plan?['full','standard','flush','compact']:approach?['full','standard','compact']:['standard'];
 // Fit the original size first. For decorative wings reserve a clear
 // walk to the main entrance, with no side branch or driveway apron.
 if(decorative)scales.push('tucked');
 for(const layout of choices)for(const scale of scales)for(const hand of [first,-first]){
  const enclosed=layout==='enclosed',pair=layout==='pair';
  const tucked=scale==='tucked',compact=tucked||scale==='compact',large=scale==='full';
  const vary=scale==='flush'||compact?null:approach?.plan;
  const start=front+(tucked ? .08 : compact ? .42 : Math.max(0,vary?.offset??0));
  const span=tucked?1.84:large?Math.min(4.8,NW_ESTATE_WINGS[kind]?.[1]??3.6):compact?2.12:2.3+size('span',4)*.10;
  const back=start+span+(enclosed?2.25:0),shift=back+.66;
  let remaining=Math.min(depth,(rear-shift)*(compact ? .83 : 1));
  let spanScale=(compact ? .82 : 1)*(approach?.plan?.width??1);
  if(reclaim){
   // Select the largest usable main footprint beside the requested court.
   let area=0;
   remaining=0;
   for(const ratio of [1,.90,.80,.70]){
    const width=ratio*(approach.plan?.width??1);
    let h=depth;
    for(const edge of planes)for(const p of shape.outer){
     const space=edge.limit-edge.y*shift-edge.x*p.x*width;
     if(edge.y*p.y>1e-8)h=Math.min(h,space*depth/(edge.y*p.y));
     else if(space<0)h=0;
    }
    if(h>=2.9&&h>=depth*.45&&width*h>area){remaining=h;spanScale=width;area=width*h}
   }
  }
  if(remaining<2.9||remaining<depth*.45)continue;
  const compress=loop=>loop.map(p=>({x:spanScale*p.x||0,y:p.y*remaining/depth||0}));
  const door=project(0,shift);
  const main={...e.geometry,transform:{...door,rotation},polygons:[{outer:compress(shape.outer),holes:shape.holes.map(compress)}]};
  const principal=inside(main);
  if(!principal)continue;
  const wings=[],areas=[principal],half=tucked?.86:1.12+size('lane',4)*.09;
  function wing(side,use,from,to,inset){
   const full=NW_ESTATE_WINGS[use],height=full?.[3]??({workshop:3.5,cottage:4.5,stable:4,shed:2.6,lodge:3.2})[use];
   // Splay the side entrance toward the wider end of an irregular lot.
   // Rotate its access branch about the join to keep the door normal.
   const y=(from+to)/2;
   const skew=approach&&!compact&&!enclosed?(size('bearing'+side,9)-4+(vary?.angle??0)*.45)*Math.PI/180:0;
   const anchor=project(side*inset*Math.cos(skew),y+side*inset*Math.sin(skew));
   let turn=rotation-side*Math.PI/2+skew;
   if(turn>Math.PI)turn-=2*Math.PI;
   if(turn<=-Math.PI)turn+=2*Math.PI;
   const w=(to-from)/2;
   for(const d of large?[full?.[2]??3.2,2.85]:tucked?[2.2,1.85,1.56]:[2.6,2.2,1.85]){
    const geometry={kind:'localArea',transform:{...anchor,rotation:turn||0},
     polygons:[{outer:[{x:-w,y:0},{x:w,y:0},{x:w,y:d},{x:-w,y:d}],holes:[]}]};
    const area=inside(geometry);
    if(!area||areas.some(a=>nwGeometryPolygonsContact(a,area,m)))continue;
    areas.push(area);wings.push({geometry,height,anchor,kind:use,join:project(0,y)});return true;
   }
   return false;
  }
  if(!wing(hand,kind,back-span,back,half))continue;
  if(!pair&&!wing(-hand,guild?.store??'shed',layout==='ell'?back-span+.55:back-span,back,half))continue;
  if(enclosed&&(!wing(hand,'lodge',start,start+1.7,.85)||!wing(-hand,'lodge',start,start+1.7,.85)))continue;
  return {main,door,wings,layout,center:project(0,back-span/2),width:2*half,depth:span};
 }
}

export function nwUpperHouseholds(world,rows,advanced,share,seed,m){
 const options=advanced.household??{share,kind:'auto',layout:'auto',guild:'auto',driveway:true};
 const routed=options.driveway!==false;
 const byId=new Map(world.entities.map(e=>[e.id,e]));
 const rel=new Map(world.relations.map(r=>[r.kind+':'+r.sourceId,r]));
 world.allocation=structuredClone(world.allocation);
 const allocation=world.allocation.namespaces[0],id=()=>'e:'+allocation.namespace+':'+(++allocation.highWater);
 const entity=(kind,geometry,payload)=>{
  const key=id();world.entities.push({id:key,origin:'generated',kind,geometry,payload});return key;
 };
 const link=(kind,sourceId,targetId,payload={})=>world.relations.push({id:id(),kind,sourceId,targetId,payload});
 const result={attempted:0,capacityLimited:false,properties:[],courts:[],guilds:[],fitted:0,routed};
 const plans=advanced.neighborhood?nwNeighborhoodPlans(rows,advanced,seed,byId,rel,m):null;
 const automatic=plans&&!advanced.neighborhood.custom;
 for(const plan of plans??rows.map(row=>({row}))){
  const {row}=plan;
  const {e,district,key,detail,parcelId}=row;
  const size=(tag,n)=>nwDiversityWord(seed,'buildings',key,'household-'+tag)%n;
  const rule=advanced.charter?.[district];
  const eligible=plans?plan.chosen:size('share',100)<(rule?.share??options.share);
  if(!eligible){
   if(automatic)nwSetSingleHouse(plan,m);
   continue;
  }
  result.attempted++;
  const request=options.guild&&rule&&rule.trade!=='inherit'?rule.trade:options.guild;
  const trade=plans?plan.trade:request==='auto'?nwEstateTrade({s:row,size}):request;
  const path=byId.get(rel.get('access-binding:'+e.id).targetId);
  const pivot=path.geometry.points[1];
  const run=Math.hypot(pivot.x-row.entry.x,pivot.y-row.entry.y);
  const layoutOptions=plan.want?{...options,layout:plan.want}:options;
  const approach=advanced.universal?{run,reclaim:row.elevated&&advanced.neighborhood?.reclaim,living:advanced.neighborhood?.living,plan:automatic?plan:null}:null;
  const fit=nwFitShelfCourt(row,layoutOptions,NW_ESTATE_GUILDS[trade],size,m,approach);
  if(!fit)continue;
  const count=fit.wings.length;
  if(world.entities.length+count*(routed?2:1)+64>NW_LIMITS.entities||world.relations.length+count*(routed?3:1)+64>NW_LIMITS.relations){
   result.capacityLimited=true;continue;
  }
  const connection=rel.get('connection:'+path.id),foot=path.geometry.points.at(-1);
  const owner=rel.get('admin-owner:'+e.id).targetId;
  const {door,main,center,width,depth,layout}=fit;
  plan.layout=layout;
  e.geometry=main;path.geometry.points[0]=door;
  result.fitted++;
  if(detail){
   detail.entry={x:door.x,y:door.y};detail.setback=Math.hypot(door.x-foot.x,door.y-foot.y);
   detail.outbuildings=count;
  }
  const memberIds=[],principalId=e.id;
  for(const wing of fit.wings){
   const {kind,anchor,geometry,height,join}=wing;
   const b=entity('building',geometry,{height,functionalClass:routed?'access-required':'decorative',
    ports:routed?[{key:'entry',point:{x:0,y:0},role:'entrance'}]:[]});
   link('admin-owner',b,owner);memberIds.push(b);
   let pathId=null;
   if(routed){
    pathId=entity('accessPath',{kind:'freePath',points:advanced.universal?[anchor,join,...path.geometry.points.slice(1).map(p=>({...p}))]:[anchor,join,{...foot}]},{width:1,rights:'public'});
    link('access-binding',b,pathId,{slot:'pedestrian',entrance:{kind:'port',key:'entry'},providerPort:{kind:'endpoint',end:'start'},mode:'pedestrian'});
    link('connection',pathId,connection.targetId,structuredClone(connection.payload));
   }
   result.properties.push({kind,id:b,principalId,parcelId,pathId,x:anchor.x,y:anchor.y});
  }
  const group={principalId,parcelId,memberIds,x:center.x,y:center.y};
  if(layout!=='pair')result.courts.push({...group,width,depth,layout,rotation:row.rotation});
  if(trade)result.guilds.push({...group,district:district??null,trade});
 }
 if(plans)result.neighbors=plans.map(({principalId,adjacent,layout,turn,garden,chosen})=>({principalId,adjacent,layout,turn,garden,chosen}));
 return result;
}
