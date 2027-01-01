// highlands · bands
import {
  mountainRoot,
} from "../../elevation/render/terrace-style.js";

export const highlandPlans=new WeakMap();

export function highlandBands(plan,entities){
 const old=highlandPlans.get(plan.areas);
 if(old)return old;
 const es=new Map(),bands=new Map(),peaks=new Map();
 for(const e of entities??[])if(e.kind==='terrainBand')es.set(e.id,e);
 for(const a of plan.areas){
  if(a.kind!=='terrainBand'||a.riseMm<=0||a.heightMm<=0)continue;
  const root=mountainRoot(es,a.id);
  if(!root)continue;
  peaks.set(root,Math.max(peaks.get(root)??0,a.heightMm));
  bands.set(a.id,{a,root,children:[]});
 }
 for(const a of plan.areas)if(a.kind==='terrainBand'){
  const parent=bands.get(es.get(a.id)?.payload?.parentId);
  if(parent)parent.children.push(a);
 }
 for(const t of bands.values()){
  const a=t.a;
  // Single low knolls remain grassy. Bare tops require both exposure and height.
  t.alt=a.heightMm/Math.max(12000,peaks.get(t.root));
  t.grade=(a.slopePercent??100)/100;
  t.summit=t.alt>=.82&&!t.children.some(c=>c.riseMm>0);
  const dry=Math.max(0,Math.min(1,(t.alt-.39)/.59));
  t.grass=(1-dry*dry*(3-2*dry))*(.94-.09*t.grade);
  t.seed=Number(a.id.slice(a.id.lastIndexOf(':')+1))|0;
 }
 highlandPlans.set(plan.areas,bands);
 return bands;
}
