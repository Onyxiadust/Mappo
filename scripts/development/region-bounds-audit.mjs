// Offline World census. Inspect the reopened archive independently of the
// construction checks, including parent chains, entrances and rendered widths.
import assert from 'node:assert/strict';
import {nwMountainWorld} from '../../src/native/mountains.js';
import {nwEarthPreset} from '../../src/native/earth.js';
import {NW_ARCHITECT_DEFAULTS} from '../../src/native/architecture-rules.js';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';
import {nwClassifyOccupiedArea} from '../../src/native/engine/world-geometry.js';
import {rv2Recipe} from './rv2-recipes.mjs';

const [seed,...names]=process.argv.slice(2);
for(const name of names){
 const p=rv2Recipe(name,nwEarthPreset,NW_ARCHITECT_DEFAULTS);
 if(seed!=='default')p.seed=p.regionPlan.seed=p.water.seed=Number(seed);
 const city=nwMountainWorld(p),{plan,document}=nwCreateEditorHost().open(city.bytes);
 const w=document.project.world,areas=new Map(plan.areas.map(a=>[a.id,a]));
 const inside=(v,r=0)=>Math.abs(v.x)+r<=p.width/2&&Math.abs(v.y)+r<=p.height/2;
 const owners=new Map(),access=new Set(),homes=new Map();
 let tested=0;
 for(const r of w.relations){
  if(r.kind==='admin-owner')owners.set(r.sourceId,r.targetId);
  if(r.kind==='access-binding')access.add(r.sourceId);
 }
 for(const a of plan.areas){
  if(a.kind==='settlement'){
   for(const id of homes.keys()){
    const state=nwClassifyOccupiedArea(a.polygons,areas.get(id).polygons);
    assert(['disjoint','boundary-contact'].includes(state),'overlapping settlements');
   }
   assert(a.polygons.length===1&&a.polygons[0].outer.length<=16,"settlement vertex budget");
   homes.set(a.id,0);
  }
  for(const part of a.polygons)assert(part.outer.every(v=>inside(v)),a.id);
 }
 for(const line of [...plan.roads,...plan.paths])assert(line.points.every(v=>inside(v,line.width/2)),line.id);
 for(const v of city.wilderness?.instances??[])assert(inside(v,v.radius),v.id);
 for(const e of w.entities){
  if(e.kind!=='parcel'&&e.kind!=='building')continue;
  const functional=e.kind==='building'&&e.payload.functionalClass==='access-required';
  if(functional)assert(access.has(e.id),e.id);
  let id=e.id;
  while(owners.has(id))id=owners.get(id);
  if(!homes.has(id))continue;
  tested++;
  assert.equal(nwClassifyOccupiedArea(areas.get(e.id).polygons,areas.get(id).polygons),'contained',e.id);
  if(functional)homes.set(id,homes.get(id)+1);
 }
 assert(homes.size&&[...homes.values()].every(n=>n>0));
 console.log(JSON.stringify({seed,name,towns:homes.size,vertices:[...homes.keys()].map(id=>areas.get(id).polygons[0].outer.length),tested,roads:plan.roads.length,trees:city.wilderness?.instances.length}));
}
