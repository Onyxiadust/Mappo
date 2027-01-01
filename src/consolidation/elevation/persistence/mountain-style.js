// mountain style · world-canvas.js
import {roadSplitSources} from "../roads/split-merge.js";
import {
  NW_CANVAS_SCHEMA, nwCanvasFail, nwCharacterCheck, nwCreateRotation, nwGeometryPointLocation,
} from "mappo:native";
import {
  mountainRoot,
} from "../render/terrace-style.js";

NW_CANVAS_SCHEMA.$defs.objectSettings.properties.mountain={
 type:'object',additionalProperties:false,required:['texture','weathering'],
 properties:{texture:{type:'string',enum:['gold','sandstone','highlands']},weathering:{type:'number',minimum:0,maximum:100}}
};

export function nwCanvasTarget(e,settings){
 if(settings.mountain&&(e?.kind!=='terrainBand'||e.payload.parentId!=null||e.payload.deltaMm<=0||
    !Number.isInteger(settings.mountain.weathering)))nwCanvasFail('A mountain finish needs a raised base and whole percent.');
 const fields=settings.generatedRoofFields;
 if(fields&&(!fields.length||new Set(fields).size!==fields.length||fields.some(k=>!Object.hasOwn(settings.roof??{},k))))
  nwCanvasFail('generated fields must identify distinct roof values');
 if(settings.character){
  if(!['region','settlement'].includes(e?.kind))nwCanvasFail('character requires a region or settlement');
  if(settings.character.influence!==undefined&&(e.kind!=='region'||Object.keys(settings.character).length===1))
   nwCanvasFail('influence requires a region with local appearance settings');
  nwCharacterCheck(settings.character);
 }
 const family={settlement:'ground.settlement',region:'ground.region',parcel:'ground.parcel',road:'road',accessPath:'path',waterBody:'water.'+e?.payload?.waterKind,bridgeSpan:'bridge.'+(e?.payload?.appearance??'wood')}[e?.kind];
 if(!e||settings.roof&&e.kind!=='building'||settings.surfaces&&(!family||Object.keys(settings.surfaces).some(k=>k!==family)))nwCanvasFail('incompatible or missing target');
}

export function nwCanvasAfterPhysical(state,before,after,intent,effects,m,addresses=[]){
 if(!state)return state;const text=JSON.stringify(state);m.spend(1+Math.ceil(text.length/64));const s=JSON.parse(text),old=new Map(before.world.entities.map(e=>[e.id,e])),es=new Map(after.world.entities.map(e=>[e.id,e])),created=effects.filter(e=>e.action==='create'&&es.has(e.id)).map(e=>es.get(e.id));m.spend(1+before.world.entities.length+after.world.entities.length+created.length);
 const deadObjects=s.objects.filter(r=>!es.has(r.targetId)),deadRegions=s.regions.filter(r=>!es.has(r.regionId));s.objects=s.objects.filter(r=>es.has(r.targetId));s.regions=s.regions.filter(r=>es.has(r.regionId));
 // The established copy builder emits created physical roots in source order.
 const roots=intent.targetIds??(intent.targetId?[intent.targetId]:[]),sourceRows=roots.map(id=>old.get(id)).filter(Boolean),newRoots=created.filter(e=>sourceRows.some(a=>a.kind===e.kind));
 const addressMap=new Map(addresses.map(r=>[r.key,r.id]));
 if(intent.operation==='terrain-copy'&&intent.parentId===null){
  const row=state.objects.find(r=>r.targetId===mountainRoot(old,intent.targetId));
  const dst=es.get(addressMap.get('terrain'))??newRoots.find(e=>e.payload.parentId===null);
  if(row?.settings.mountain&&dst)s.objects.push({targetId:dst.id,settings:{mountain:{...row.settings.mountain}}});
 }
 if(intent.operation==='replicate'&&intent.mode.startsWith('copy'))for(let i=0;i<sourceRows.length;i++){const src=sourceRows[i],dst=es.get(addressMap.get(src.id));if(!dst||dst.kind!==src.kind)nwCanvasFail('copy metadata correspondence','INTERNAL_VERIFICATION_DEFECT');const row=state.objects.find(r=>r.targetId===src.id);if(row)s.objects.push({targetId:dst.id,settings:JSON.parse(JSON.stringify(row.settings))});const region=state.regions.find(r=>r.regionId===src.id);if(region){const pos=s.regions.findIndex(r=>r.regionId===src.id);s.regions.splice(pos+1,0,{regionId:dst.id,settings:JSON.parse(JSON.stringify(region.settings))});}}
 // Direct splits already copy all settings below. For composite edits,
 // only inherit a finish from the actual split carrier, never a crossing.
 if(intent.operation!=='road-split'&&created.some(e=>e.kind==='road')){
  const finishes=new Map();
  for(const row of state.objects){m.spend();if(row.settings.roadFinish)finishes.set(row.targetId,row.settings.roadFinish);}
  for(const road of created){
   m.spend();let parent=roadSplitSources.get(road);
   // Stop at the first pre-edit ID. A previously split road can have
   // acquired a different finish since its own creation.
   while(parent&&!old.has(parent)){m.spend();parent=roadSplitSources.get(es.get(parent));}
   const finish=finishes.get(parent);
   if(finish)s.objects.push({targetId:road.id,settings:{roadFinish:{...finish}}});
  }
 }
 if(['road-split','land-split','split'].includes(intent.operation)){const row=state.objects.find(r=>r.targetId===intent.targetId),region=state.regions.find(r=>r.regionId===intent.targetId),src=old.get(intent.targetId);for(const e of created.filter(e=>e.kind===src?.kind)){if(row)s.objects.push({targetId:e.id,settings:JSON.parse(JSON.stringify(row.settings))});if(region)s.regions.splice(s.regions.findIndex(r=>r.regionId===src.id)+1,0,{regionId:e.id,settings:JSON.parse(JSON.stringify(region.settings))});}}
 for(const dead of deadObjects)if(intent.operation?.includes('merge')){
  const e=old.get(dead.targetId);
  const candidates=effects.filter(f=>f.action!=='retire'&&es.get(f.id)?.kind===e?.kind).map(f=>es.get(f.id));
  const survivor=es.get(intent.targetId)?.kind===e?.kind?es.get(intent.targetId):candidates.length===1?candidates[0]:null;
  if(!survivor)nwCanvasFail('resolve appearance before ambiguous merge','CONSENT_REQUIRED');
  const row=s.objects.find(r=>r.targetId===survivor.id);
  if(!row){s.objects.push({targetId:survivor.id,settings:dead.settings});continue;}
  const style=settings=>{
   if(e.kind!=='parcel')return settings;
   const {yard,...rest}=settings;
   return rest;
  };
  const a=style(row.settings),b=style(dead.settings);
  if(!Object.keys(a).length)Object.assign(row.settings,b);
  else if(Object.keys(b).length&&JSON.stringify(a)!==JSON.stringify(b))
   nwCanvasFail('resolve conflicting overrides before merging','CONSENT_REQUIRED');
 }
 // Saved yard rows are placements, not shared parcel styles. Derive them
 // from the original snapshot on both Review and Apply, never from a clone
 // of a partially updated neighbor.
 const op=intent.operation;
 const yards=new Map();
 if(effects.some(e=>e.kind==='parcel'))for(const row of state.objects)if(row.settings.yard)yards.set(row.targetId,row.settings.yard);
 if(yards.size){
  const outputs=new Map(s.objects.map(r=>[r.targetId,r]));
  const anchors=new Map();
  function anchor(entity){
   if(!anchors.has(entity)){
    // Schema 12 uses the mean of the first outer ring, including collinear
    // vertices. Keep this in step with yardAnchor in model/records.js.
    const ring=entity.geometry.polygons[0].outer;
    m.spend(ring.length);
    let x=0,y=0;
    for(const p of ring){x+=p.x;y+=p.y;}
    anchors.set(entity,{x:x/ring.length,y:y/ring.length});
   }
   return anchors.get(entity);
  }
  function rebase(item,from,to){
   const a=anchor(from),b=anchor(to);
   m.spend();
   return {...item,x:a.x===b.x?item.x:(a.x+item.x)-b.x||0,y:a.y===b.y?item.y:(a.y+item.y)-b.y||0};
  }
  const limit=NW_CANVAS_SCHEMA.$defs.objectSettings.properties.yard.maxItems;
  function save(id,items){
   if(items.length>limit)nwCanvasFail('This parcel would exceed the '+limit+' yard decoration limit. Move some items first.','RESOURCE_EXHAUSTED');
   let row=outputs.get(id);
   if(!row){
    row={targetId:id,settings:{}};
    outputs.set(id,row);s.objects.push(row);
   }
   row.settings.yard=items;
  }
  const first=intent.targetId,second=intent.otherId;
  if(op==='land-merge'&&(yards.has(first)||yards.has(second))){
   const items=[];
   for(const id of [first,second]){
    for(const item of yards.get(id)??[])items.push(rebase(item,old.get(id),es.get(first)));
   }
   save(first,items);
  }else if((op==='split'||op==='land-split'||op==='land-shared-edge')&&(yards.has(first)||yards.has(second))){
   const split=op!=='land-shared-edge';
   const other=split?created.find(e=>e.kind==='parcel')?.id:second;
   const a=es.get(first),b=es.get(other);
   if(!a||!b)nwCanvasFail('Cannot identify the two parcels.','CONSENT_REQUIRED');
   const left=[],right=[];
   for(const id of split?[first]:[first,other]){
    for(const item of yards.get(id)??[]){
     const source=old.get(id),at=anchor(source);
     const point={x:at.x+item.x,y:at.y+item.y};
     const inA=nwGeometryPointLocation(point,a.geometry.polygons,m)!=='outside';
     const inB=nwGeometryPointLocation(point,b.geometry.polygons,m)!=='outside';
     if(!inA&&!inB)nwCanvasFail('A yard decoration lies outside both parcels. Move it inside before changing the shared edge.','GEOMETRIC_CONFLICT');
     // A center on the cut stays with its original owner. On a split
     // the original ID belongs to the first half.
     const retain=inA&&(!inB||id===first);
     (retain?left:right).push(rebase(item,source,retain?a:b));
    }
   }
   // An explicitly empty list keeps the automatic survey from refilling it.
   if(split||yards.has(first)||left.length)save(first,left);
   if(split||yards.has(other)||right.length)save(other,right);
  }else{
   // Each parcel anchor follows the same affine transform as its vertices,
   // so only the linear part acts on a local offset. Translation, ordinary
   // copy and spacing already carry the item with the anchor.
   const rotation=op==='rotate'?nwCreateRotation(intent,{x:0,y:0},m):null;
   const mirror=op==='replicate'&&intent.mode.includes('mirror');
   const resize=op==='scale'&&intent.mode!=='spacing';
   const fx=resize?(intent.factorX??intent.factor):mirror&&intent.mode.endsWith('-x')?-1:1;
   const fy=resize?(intent.factorY??intent.factor):mirror&&intent.mode.endsWith('-y')?-1:1;
   function transform(item){
    m.spend(1+item.points.length);
    const {x,y,turn}=item;
    if(rotation)return {...item,x:rotation.cos*x-rotation.sin*y||0,y:rotation.sin*x+rotation.cos*y||0,
      turn:(turn+intent.angleDegrees)%360||0};
    const next={...item,x:x*fx||0,y:y*fy||0};
    if(mirror){
     next.turn=((fx<0?180:0)-turn)%360||0;
     next.points=item.points.map(p=>({x:p.x,y:-p.y||0}));
     if(item.kind==='curtain'||item.kind==='stockade')next.flip=!item.flip;
    }else if(resize){
     // Fixed-size props keep their authored dimensions. Transform path
     // endpoints in world axes, even when the parcel scales unevenly.
     if(fx===fy)next.points=item.points.map(p=>({x:p.x*fx||0,y:p.y*fy||0}));
     else{
      const t=turn*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
      const angle=Math.atan2(fy*s,fx*c),u=Math.cos(angle),v=Math.sin(angle);
      next.turn=angle*180/Math.PI||0;
      next.points=item.points.map(p=>{
       const dx=fx*(c*p.x-s*p.y),dy=fy*(s*p.x+c*p.y);
       return {x:u*dx+v*dy||0,y:u*dy-v*dx||0};
      });
     }
    }
    return next;
   }
   if(mirror||rotation||resize){
    for(const id of roots)if(yards.has(id)){
     const dst=mirror&&intent.mode.startsWith('copy')?addressMap.get(id):id;
     save(dst,yards.get(id).map(transform));
    }
   }else if(op!=='replicate'){
    for(const effect of effects){
     const id=effect.id;
     if(effect.kind!=='parcel'||!yards.has(id)||!es.has(id)||effect.action==='translate')continue;
     save(id,yards.get(id).map(item=>rebase(item,old.get(id),es.get(id))));
    }
   }
  }
 }
 for(const dead of deadRegions)if(intent.operation?.includes('merge')){const candidates=effects.filter(f=>f.action!=='retire'&&es.get(f.id)?.kind==='region').map(f=>es.get(f.id)),survivor=es.get(intent.targetId)?.kind==='region'?es.get(intent.targetId):candidates.length===1?candidates[0]:null;if(!survivor)nwCanvasFail('resolve region appearance before merge','CONSENT_REQUIRED');const row=s.regions.find(r=>r.regionId===survivor.id);if(row&&JSON.stringify(row.settings)!==JSON.stringify(dead.settings))nwCanvasFail('resolve conflicting region overrides before merging','CONSENT_REQUIRED');if(!row)s.regions.push({regionId:survivor.id,settings:dead.settings});}
 for(const row of s.objects){const e=es.get(row.targetId);try{nwCanvasTarget(e,row.settings);}catch{nwCanvasFail('clear incompatible appearance override before physical change','CONSENT_REQUIRED');}}
 return s;
}
