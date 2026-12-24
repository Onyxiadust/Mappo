// settlement · plan
import {
  decorProfiles, decorationContext,
} from "../../decorations/placement/context.js";
import {
  nwEstateStyles, nwGroundSeed, nwPaletteRenderBounds,
} from "mappo:native";
import {
  r17Contains,
} from "../roads/survey.js";
import {
  r19Bed,
} from "./soil.js";

export const r19LandCache=new WeakMap();

export const r19Estate=new Map(Object.entries(nwEstateStyles).map(([k,v])=>[v[1],({smithy:'forge',merchant:'market',inn:'market',farm:'farm',manor:'manor',abbey:'manor',temple:'manor',keep:'forge'})[k]]));

export function r19Use(role){
 const tags=decorProfiles[role]?.[0].split(' ')??[];
 return tags.includes('agricultural')?'farm':tags.includes('industrial')||role==='warehouse'||role==='castle'?'forge':
  tags.includes('market')||role==='fisher'?'market':tags.includes('formal')?'manor':'cottage';
}

export function r19Plan(plan,project,appearance){
 const previous=r19LandCache.get(plan);
 if(previous&&previous.project===project&&previous.appearance===appearance)return previous;
 const lots=new Map(),paths=new Map(),styles=new Map(),records=new Map(),access=new Map(),cells=new Map(),large=[];
 const view={lots,paths,project,appearance,flat:!plan.areas.some(a=>a.kind==='terrainBand')};
 const defaults=appearance?.defaults?.surfaces;
 const regions=new Map(plan.areas.filter(a=>a.kind==='region').map(a=>[a.id,a]));
 const masks=[];
 for(const r of appearance?.regions??[]){
  const area=regions.get(r.regionId),surfaces=r.settings.surfaces;
  if(!area||!surfaces)continue;
  for(const poly of area.polygons)masks.push({surfaces,b:nwPaletteRenderBounds(poly.outer)});
 }
 // A regional material must not disable other villages. Keep the native
 // cell compositor on parcels or paths intersecting its bounds.
 const explicit=(slot,b,margin=0)=>!!(defaults?.[slot]||masks.some(({surfaces,b:q})=>surfaces[slot]&&
  q.x0<=b.x1+margin&&q.x1>=b.x0-margin&&q.y0<=b.y1+margin&&q.y1>=b.y0-margin));
 const ctx=decorationContext(project,appearance);
 for(const e of project.world.entities)records.set(e.id,e);
 for(const o of appearance?.objects??[])if(o.settings.surfaces)styles.set(o.targetId,o.settings.surfaces);
 const byId=new Map(plan.paths.map(a=>[a.id,a]));
 for(const r of project.world.relations)if(r.kind==='access-binding'&&byId.has(r.targetId))
  access.set(r.sourceId,{path:byId.get(r.targetId),reverse:r.payload?.providerPort?.end==='end'});
 const key=(x,y)=>x+','+y,cell=n=>Math.floor(n/32);
 for(const lot of plan.areas)if(lot.kind==='parcel'&&lot.polygons.length){
  const a=lot.polygons[0].outer;if(!a.length)continue;
  const b=nwPaletteRenderBounds(lot.polygons.length===1?a:lot.polygons.flatMap(p=>p.outer));
  const generated=records.get(lot.id)?.origin==='generated';
  const override=styles.get(lot.id)?.['ground.parcel'];
  // The World generator writes these legacy colour hints even when
  // the player has never painted the lot. Preserve all other overrides.
  const tone=override?.color?.toLowerCase();
  let hint;
  if(generated&&override&&Object.keys(override).every(k=>k==='color'||k==='variation')){
   if(override.variation===1)hint=r19Estate.get(tone);
   if(override.variation===.15)hint=tone==='#d6ae70ff'?'market':tone==='#a5bf7eff'?'green':null;
  }
  const custom=explicit('ground.parcel',b)||!!(override&&!hint);
  const slot={lot,b,homes:[],hint,custom,type:hint??'green',seed:nwGroundSeed(lot.id)};
  lots.set(lot.id,slot);
  const l=cell(b.x0),r=cell(b.x1),d=cell(b.y0),u=cell(b.y1);
  if((r-l+1)*(u-d+1)>128){large.push(slot);continue}
  for(let x=l;x<=r;x++)for(let y=d;y<=u;y++){
   const id=key(x,y);let rows=cells.get(id);if(!rows)cells.set(id,rows=[]);rows.push(slot);
  }
 }
 function landAt(rows,p){
  return rows?.find(({b,lot})=>p.x>=b.x0&&p.y>=b.y0&&p.x<=b.x1&&p.y<=b.y1&&lot.polygons.some(poly=>
   r17Contains(p,poly.outer)&&!poly.holes.some(h=>r17Contains(p,h))));
 }
 for(const building of plan.areas)if(building.kind==='building'){
  const p=building.polygons[0]?.outer[0];if(!p)continue;
  const yard=landAt(cells.get(key(cell(p.x),cell(p.y))),p)??landAt(large,p);
  const link=access.get(building.id);
  const home={buildingId:building.id,building,link,role:ctx.role(building.id)};
  if(yard)yard.homes.push(home);
  else if(link)track(home,r19Use(home.role),null);
 }
 function track(home,type,yard){
  const link=home.link;if(!link||yard?.custom)return;
  const {path,reverse}=link;
  if(path.kind==='bridgeSpan'||path.points.length<2||records.get(path.id)?.kind!=='accessPath'||styles.get(path.id)?.path)return;
  const b=nwPaletteRenderBounds(path.points);
  if(!explicit('path',b,path.width/2))paths.set(path.id,{path,type,reverse,seed:nwGroundSeed(path.id),yard,b});
 }
 for(const yard of lots.values()){
  if(!yard.homes.length)continue;
  const {purpose,home}=ctx.profile(yard.lot,yard.homes);
  yard.type=yard.hint??r19Use(purpose);yard.primary=home.buildingId;
  for(const h of yard.homes)track(h,h.role==='cottage'?yard.type:r19Use(h.role),yard);
 }
 for(const lot of lots.values())lot.beds=lot.lot.polygons.map(p=>r19Bed(p.outer));
 r19LandCache.set(plan,view);
 return view;
}

export function r19Frame(plan,project,appearance,data,editor){
 if(!plan.areas.some(a=>a.kind==='parcel'||a.kind==='building'||a.kind==='settlement'))return null;
 const items=data&&editor?editor.frame(data):data?.items;
 const bound=!!(appearance?.defaults?.surfaces?.['ground.settlement']||appearance?.defaults?.surfaces?.['ground.region']||
  appearance?.regions?.length||appearance?.objects?.some(o=>o.settings.surfaces?.['ground.settlement']||o.settings.surfaces?.['ground.region']));
 return {land:r19Plan(plan,project,appearance),items,data,bound,draft:items!==data?.items};
}
