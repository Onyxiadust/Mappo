// Settlement polygons are administrative outlines. Editing one must never
// reparent, translate or regenerate any of the contents.
import {nwClassifyOccupiedArea} from './world-geometry.js';
import {nwCreateStructureMeter} from './world-structure.js';
import {NwDiagnosticError} from './world-diagnostic.js';
import {nwWorldToScreen} from './preview-renderer.js';

const occupies=relation=>relation==='partial-overlap'||relation==='contained';
export function nwCheckSettlementBoundary(world,before,after,id){
 const old=before.areas.find(a=>a.id===id&&a.kind==='settlement');
 if(!old)return;
 const next=after.areas.find(a=>a.id===id).polygons,m=nwCreateStructureMeter(2000000);
 const intersects=(a,b)=>occupies(nwClassifyOccupiedArea(a,b,m));
 for(const a of before.areas){
  if(a.kind==='settlement'&&a.id!==id&&intersects(next,a.polygons))
   throw new NwDiagnosticError('GEOMETRIC_CONFLICT','Settlement boundaries can touch, but their interiors cannot overlap.',{},'editor');
 }
 const owners=new Map(),homes=new Set();
 for(const r of world.relations)if(r.kind==='admin-owner')owners.set(r.sourceId,r.targetId);
 for(const e of world.entities)if(e.kind==='building'&&e.payload.functionalClass==='access-required'){
  let parent=owners.get(e.id);
  while(parent&&parent!==id){m.spend();parent=owners.get(parent);}
  if(parent===id)homes.add(e.id);
 }
 // Existing empty outlines can still be corrected. A mere edge contact
 // does not count as occupied ground.
 let occupied=false;
 for(const a of before.areas)if(homes.has(a.id)){
  if(intersects(a.polygons,next))return;
  if(!occupied)occupied=intersects(a.polygons,old.polygons);
 }
 if(occupied)throw new NwDiagnosticError('GEOMETRIC_CONFLICT','Keep at least one of this settlement’s functional buildings inside its boundary.',{},'editor');
}

export function nwDrawSettlementBorders(ctx,areas,allowed,selected,hover,camera,width,height){
 ctx.save();ctx.lineJoin='round';
 for(const a of areas){
  if(a.kind!=='settlement'||!allowed.has(a.id))continue;
  const active=selected===a.id,lit=active||hover===a.id;
  ctx.beginPath();
  for(const polygon of a.polygons)for(const ring of [polygon.outer,...polygon.holes]){
   for(let i=0;i<ring.length;i++){
    const p=nwWorldToScreen(ring[i],camera,width,height);
    if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);
   }
   ctx.closePath();
  }
  ctx.setLineDash([]);
  if(lit){ctx.lineWidth=active?5:4;ctx.strokeStyle='#fffef7d9';ctx.stroke();}
  else ctx.setLineDash([5,4]);
  ctx.lineWidth=active?3:lit?2:1.25;
  ctx.strokeStyle=active?'#087b83':lit?'#c46b10':'rgba(44,83,69,.72)';ctx.stroke();
 }
 ctx.restore();
}
