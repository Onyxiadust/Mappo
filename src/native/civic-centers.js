// Follow only admitted public streets. A nearby ridge on the other side
// of a cliff is never a substitute for a route through a saddle.
import {nwGeometryPointLocation,nwGeometryWorldPolygons,nwClassifyOccupiedArea} from './engine/world-geometry.js';
import {nwCreateStructureMeter} from './engine/world-structure.js';

const nwCivicGap=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
const nwCivicPoint=({x,y})=>({x,y});
function nwCivicRoutes(es,s){
 const legs=new Map(s.routes.paths.flatMap(p=>p.legs).map(l=>[l.id,l]));
 const upper=new Set(s.districts.map(d=>d.road)),adj=new Map(),parents=new Map();
 for(const e of es.values())if(e.kind==='road'&&e.payload.rights==='public'){
  const {startId:a,endId:b}=e.payload;
  for(const [u,v] of [[a,b],[b,a]]){
   if(!legs.has(e.id)&&!upper.has(e.id))parents.set(u,null);
   if(!adj.has(u))adj.set(u,[]);
   adj.get(u).push({to:v,id:e.id});
  }
 }
 const queue=[...parents.keys()];
 for(const u of queue)for(const {to,id} of adj.get(u)??[])if(!parents.has(to)){
  parents.set(to,{u,id});queue.push(to);
 }
 const paths=[];
 for(const d of s.districts)if(d.connected){
  const {startId:a,endId:b}=es.get(d.road).payload;
  let j=parents.get(a)?.id===d.road?b:a;
  if(!parents.has(j))continue;
  const roads=[d.road];
  let saddle=null;
  while(parents.get(j)){
   const {u,id}=parents.get(j);
   if(legs.get(id)?.pass)saddle=nwCivicPoint(es.get(es.get(id).payload.endId).geometry.position);
   roads.push(id);j=u;
  }
  paths.push({d,roads,saddle,foot:nwCivicPoint(es.get(j).geometry.position)});
 }
 return paths;
}

// Keep the existing entrance, road station and parcel. Fit each exchanged
// building inside the receiving lot before changing either property.
function nwCivicFit(from,to,lot){
 if(!lot)return null;
 const m=nwCreateStructureMeter();
 for(const scale of [1.14,1,.9,.8,.7,.6,.5,.4]){
  const point=({x,y})=>({x:Math.round(x*scale*1e6)/1e6||0,y:Math.round(y*scale*1e6)/1e6||0});
  const polygons=from.geometry.polygons.map(p=>({outer:p.outer.map(point),holes:p.holes.map(r=>r.map(point))}));
  const shape=nwGeometryWorldPolygons({...to,geometry:{...to.geometry,polygons}},m);
  if(shape[0].outer.every(p=>nwGeometryPointLocation(p,lot,m)==='inside')&&nwClassifyOccupiedArea(shape,lot,m)==='contained')return polygons;
 }
 return null;
}

export function nwCivicCenter(town,s,p){
 const {world:w}=town.project,points=town.settlement.landmarks??[];
 const es=new Map(w.entities.map(e=>[e.id,e])),byKind=k=>points.find(v=>v.kind===k);
 const requested=p.landscape.civicCenter,paths=nwCivicRoutes(es,s);
 const pass=paths.filter(r=>r.saddle).sort((a,b)=>nwCivicGap(a.d.center,a.saddle)-nwCivicGap(b.d.center,b.saddle))[0];
 const high=paths.filter(r=>r.d.kind==='summit').sort((a,b)=>b.d.height-a.d.height||b.d.homes-a.d.homes)[0];
 const market=byKind('market'),plaza=byKind('plaza'),bank=s.waterfront.doors[0];
 const focus=(s.waterfront.squares?plaza:null)??bank??market??{x:0,y:0};
 const river=paths.slice().sort((a,b)=>nwCivicGap(a.foot,focus)-nwCivicGap(b.foot,focus))[0];
 const preference=requested==='auto'?(pass?'pass':high&&p.landscape.seed%2===0?'summit':'river'):requested;
 const mode=preference==='pass'&&pass?'pass':preference==='summit'&&high?'summit':bank?'river':'valley';
 const path=mode==='pass'?pass:mode==='summit'?high:river;
 const raised=mode==='pass'||mode==='summit';
 const anchor=raised?path.d.center:focus,foot=path?.foot??focus;
 const pinned=!!p.hearts||!!p.pack||Object.keys(p.stamps).length>0;
 const data={requested,preference,mode,pinned,anchor:nwCivicPoint(anchor),foot,roads:path?.roads??[],saddle:path?.saddle??null,places:[]};
 const provider=new Map(w.relations.filter(r=>['access-binding','connection'].includes(r.kind)).map(r=>[r.sourceId,r.targetId]));
 const street=id=>provider.get(provider.get(id));
 const districts=new Map(s.districts.map(d=>[d.road,d]));
 const lots=w.entities.filter(e=>e.kind==='parcel').map(e=>e.geometry.polygons);
 const meter=nwCreateStructureMeter();
 const lot=e=>lots.find(l=>nwGeometryPointLocation(e.geometry.transform,l,meter)==='inside');
 const reserved=new Set(points.map(v=>v.id));
 if(p.formatVersion>=38)for(const b of town.settlement.household.properties){
  reserved.add(b.id);reserved.add(b.principalId);
 }
 const stock=w.entities.filter(e=>e.kind==='building'&&!reserved.has(e.id)&&provider.has(e.id));
 const style=id=>town.canvas?.objects.find(o=>o.targetId===id);
 // Reassign the stalls and green together. Both sites remain public,
 // and their parcel ownership and the bridgehead plaza stay intact.
 if(market&&!pinned){
  const target=raised?foot:anchor;
  const best=points.filter(v=>['market','park','green'].includes(v.kind)).sort((a,b)=>nwCivicGap(a,target)-nwCivicGap(b,target))[0];
  if(best!==market){
   const a=style(market.id),b=style(best.id);
   [a.targetId,b.targetId]=[b.targetId,a.targetId];
   for(const k of ['id','key','x','y','center','district','approach'])[market[k],best[k]]=[best[k],market[k]];
   for(const v of [market,best]){
    const source=town.scatter.sources.find(o=>o.key==='civic-'+v.kind);
    source.operations[0].shape.polygons=structuredClone(es.get(v.id).geometry.polygons);
    if(v===market){
     const [u,t]=es.get(v.id).geometry.polygons[0].outer;
     v.bearing=(Math.round(Math.atan2(t.y-u.y,t.x-u.x)*180/Math.PI)+360)%360;
     source.variants[0].rotationDegrees={min:v.bearing,max:v.bearing};
    }
   }
  }
 }
 for(const kind of ['hall','castle','temple','church','manor']){
  const v=byKind(kind);if(!v)continue;
  const original=es.get(v.id),upper=raised&&['hall','castle','temple'].includes(kind);
  const target=upper?anchor:kind==='manor'?foot:kind==='church'?market??foot:anchor;
  const score=e=>nwCivicGap(e.geometry.transform,target);
  const choices=stock.filter(e=>!reserved.has(e.id)&&(upper?street(e.id)===path.d.road:!districts.has(street(e.id))))
   .sort((a,b)=>score(a)-score(b)).slice(0,10);
  if(!pinned&&!v.custom&&style(v.id))for(const dest of choices){
   if(!upper&&score(dest)>=score(original))break;
   const shape=nwCivicFit(original,dest,lot(dest)),other=shape&&nwCivicFit(dest,original,lot(original));
   if(!other)continue;
   original.geometry.polygons=other;dest.geometry.polygons=shape;
   [original.payload.height,dest.payload.height]=[dest.payload.height,original.payload.height];
   const landmarkStyle=style(v.id);
   if(p.formatVersion>=38){
    if(upper)(data.vacated??=[]).push({id:original.id,district:v.district});
    const site=town.settlement.charter.find(b=>b.principalId===dest.id);
    if(site){
     if(p.formatVersion===39)site.parcelId=w.entities.find(e=>e.kind==='parcel'&&e.geometry.polygons===lot(original)).id;
     style(dest.id).targetId=v.id;
     Object.assign(site,nwCivicPoint(original.geometry.transform),{principalId:v.id});
    }
    const plan=town.settlement.masons.find(b=>b.id===dest.id);
    if(plan)Object.assign(plan,nwCivicPoint(original.geometry.transform),{id:v.id});
   }
   landmarkStyle.targetId=dest.id;
   reserved.add(dest.id);
   const d=districts.get(street(dest.id)),entry=dest.geometry.transform;
   const frontage=d?.frontage?.find(f=>nwCivicGap(f.entry,entry)<1e-6);
   if(frontage)frontage.form=kind;
   Object.assign(v,nwCivicPoint(entry),{id:dest.id,approach:es.get(street(dest.id)).payload.width});
   break;
  }
  const road=street(v.id),d=districts.get(road);
  data.places.push({kind,id:v.id,...nwCivicPoint(es.get(v.id).geometry.transform),road,height:d?.height??0,moved:v.id!==original.id});
 }
 for(const v of [market,plaza])if(v)data.places.push({kind:v.kind,id:v.id,...nwCivicPoint(v),height:0});
 return data;
}
