import {nwUpperHouseholds} from './upper-households.js';
// RGEO-09F-B. Civic placement runs first. Only the remaining upper
// footprints can change. Match the actual parcel by owner and entry.
import {nwCreateStructureMeter} from './engine/world-structure.js';
import {nwGeometryPointLocation,nwGeometryWorldPolygons,nwClassifyOccupiedArea} from './engine/world-geometry.js';

export function nwUpperArchitecture(world,s,engine,form,advanced,seed,mode=null,share=null){
 const districts=new Map(s.districts.map((d,i)=>[d.region,{d,i,lots:[],next:0}]));
 const owner=new Map(world.relations.filter(r=>r.kind==='admin-owner').map(r=>[r.sourceId,r.targetId]));
 const civic=new Set(s.civic.places.map(v=>v.id));
 const parcels=new Map(),rows=[],masons=[],forms={},m=nwCreateStructureMeter();
 let landmarks=0;
 for(const e of world.entities)if(e.kind==='parcel'){
  parcels.set(e.geometry.polygons,e.id);
  districts.get(owner.get(e.id))?.lots.push(e.geometry.polygons);
 }
 for(const e of world.entities)if(e.kind==='building'){
  const group=districts.get(owner.get(e.id));
  if(!group)continue;
  const {d,i,lots}=group,index=group.next++;
  const {x,y,rotation}=e.geometry.transform,entry={x,y};
  const lot=lots.find(l=>nwGeometryPointLocation(entry,l,m)==='inside');
  if(!lot)throw Error('Missing upper parcel at a building entrance.');
  const detail=d.frontage?.find(f=>Math.hypot(f.entry.x-x,f.entry.y-y)<1e-6);
  if(civic.has(e.id)){landmarks++;continue;}
  rows.push({e,parcelId:parcels.get(lot),entry,rotation,lot,ring:lot[0].outer,index:rows.length,key:'upper:'+i+':'+index,
   street:'upper:'+i,elevated:true,detail,localForm:detail?.form,original:e.geometry.polygons[0]});
 }
 engine.nwFitUpperLots(rows,form,advanced,seed,m,mode);
 for(const {e,shape,lot,detail,mason,district,entry,form:chosen} of rows){
  const geometry={...e.geometry,polygons:[shape]};
  const footprint=nwGeometryWorldPolygons({...e,geometry},m);
  if(nwClassifyOccupiedArea(footprint,lot,m)!=='contained')throw Error('Upper footprint exceeds the surveyed parcel.');
  e.geometry=geometry;
  if(detail)detail.form=chosen;
  if(mason){
   masons.push({...entry,...mason,id:e.id,district});
   if(detail)detail.district=district;
  }
  forms[chosen]=(forms[chosen]??0)+1;
 }
 const household=share===null?null:nwUpperHouseholds(world,rows,advanced,share,seed,m);
 if(household)for(const b of masons){
  const {x,y}=rows.find(r=>r.e.id===b.id).e.geometry.transform;
  Object.assign(b,{x,y});
 }
 return {...(household?{household}:{}),count:rows.length,landmarks,forms,...(mode?{masons}:{})};
}
