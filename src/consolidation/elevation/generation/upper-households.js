// upper households · upper-households.js
import {
  NW_ESTATE_GUILDS, NW_LIMITS, nwClassifyOccupiedArea, nwDiversityWord, nwEstateTrade, nwFitShelfCourt,
  nwGeometryWorldPolygons, nwNeighborhoodPlans, nwPosePoint,
} from "mappo:native";
import {
  balancedHome, generatedTerraces,
} from "../validation/terrace-homes.js";

export function nwSetSingleHouse(plan,m,blockedRim){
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
  if(!balancedHome(polygons[0])||blockedRim({...e,geometry})||blockedRim.drive([door,...(degrees?[bend]:[]),...path.geometry.points.slice(1)],path.payload.width))continue;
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

export function nwUpperHouseholds(world,rows,advanced,share,seed,m){
 const blockedRim=generatedTerraces(world.entities);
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
   if(automatic)nwSetSingleHouse(plan,m,blockedRim);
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
  if(!balancedHome(fit.main.polygons[0]))continue;
  if([fit.main,...fit.wings.map(w=>w.geometry)].some(geometry=>blockedRim({kind:'building',geometry})))continue;
  const tail=path.geometry.points.slice(1);
  if(blockedRim.drive([fit.door,...tail],path.payload.width))continue;
  if(routed&&fit.wings.some(w=>blockedRim.drive([w.anchor,w.join,...(advanced.universal?tail:tail.slice(-1))])))continue;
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
