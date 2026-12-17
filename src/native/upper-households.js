// RGEO-09F-D. Fit a rear house and independent, inward-facing wings
// between the surveyed front corners. Keep the original road station.
import {nwPosePoint} from './engine/world-pose.js';
import {nwClassifyOccupiedArea,nwGeometryWorldPolygons,nwGeometryPolygonsContact} from './engine/world-geometry.js';
import {NW_LIMITS} from './engine/world-structure.js';
import {NW_ESTATE_WINGS,NW_ESTATE_GUILDS,nwDiversityWord,nwEstateTrade} from './engine/town-generator.js';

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
 for(const layout of choices)for(const scale of (approach?['full','standard','compact']:['standard']))for(const hand of [first,-first]){
  const enclosed=layout==='enclosed',pair=layout==='pair';
  const compact=scale==='compact',large=scale==='full';
  const start=front+(compact ? .42 : 0);
  const span=large?Math.min(4.8,NW_ESTATE_WINGS[kind]?.[1]??3.6):compact?2.12:2.3+size('span',4)*.10;
  const back=start+span+(enclosed?2.25:0),shift=back+.66;
  const remaining=Math.min(depth,(rear-shift)*(compact ? .83 : 1));
  if(remaining<2.9||remaining<depth*.45)continue;
  const compress=loop=>loop.map(p=>({x:compact?p.x*.82||0:p.x,y:p.y*remaining/depth||0}));
  const door=project(0,shift);
  const main={...e.geometry,transform:{...door,rotation},polygons:[{outer:compress(shape.outer),holes:shape.holes.map(compress)}]};
  const principal=inside(main);
  if(!principal)continue;
  const wings=[],areas=[principal],half=1.12+size('lane',4)*.09;
  function wing(side,use,from,to,inset){
   const full=NW_ESTATE_WINGS[use],height=full?.[3]??({workshop:3.5,cottage:4.5,stable:4,shed:2.6,lodge:3.2})[use];
   // Splay the side entrance toward the wider end of an irregular lot.
   // Rotate its access branch about the join to keep the door normal.
   const y=(from+to)/2;
   const skew=approach&&!compact&&!enclosed?(size('bearing'+side,9)-4)*Math.PI/180:0;
   const anchor=project(side*inset*Math.cos(skew),y+side*inset*Math.sin(skew));
   let turn=rotation-side*Math.PI/2+skew;
   if(turn>Math.PI)turn-=2*Math.PI;
   if(turn<=-Math.PI)turn+=2*Math.PI;
   const w=(to-from)/2;
   for(const d of large?[full?.[2]??3.2,2.85]:[2.6,2.2,1.85]){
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
 for(const row of rows){
  const {e,district,key,detail,parcelId}=row;
  const size=(tag,n)=>nwDiversityWord(seed,'buildings',key,'household-'+tag)%n;
  const rule=advanced.charter?.[district];
  if(size('share',100)>=(rule?.share??options.share))continue;
  result.attempted++;
  const request=options.guild&&rule&&rule.trade!=='inherit'?rule.trade:options.guild;
  const trade=request==='auto'?nwEstateTrade({s:row,size}):request;
  const path=byId.get(rel.get('access-binding:'+e.id).targetId);
  const pivot=path.geometry.points[1];
  const run=Math.hypot(pivot.x-row.entry.x,pivot.y-row.entry.y);
  const fit=nwFitShelfCourt(row,options,NW_ESTATE_GUILDS[trade],size,m,advanced.universal?{run}:null);
  if(!fit)continue;
  const count=fit.wings.length;
  if(world.entities.length+count*(routed?2:1)+64>NW_LIMITS.entities||world.relations.length+count*(routed?3:1)+64>NW_LIMITS.relations){
   result.capacityLimited=true;continue;
  }
  const connection=rel.get('connection:'+path.id),foot=path.geometry.points.at(-1);
  const owner=rel.get('admin-owner:'+e.id).targetId;
  const {door,main,center,width,depth,layout}=fit;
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
 return result;
}
