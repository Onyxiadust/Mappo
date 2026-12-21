import {test} from 'node:test';
import assert from 'node:assert/strict';
import {limits,world,candidate,land,cases} from './fixtures.mjs';
import {chooseSite,foundation,padSection} from './foundation.mjs';
const pick=(m,choices=[candidate()])=>chooseSite(m,world,choices,limits);
const level=land(()=>0);
for(const [label,h,expected] of cases)test(label,()=>{
 const mesh=land(h),result=pick(mesh),plan=result.rejected[0]??result.plan;
 assert.equal(plan.reason??plan.kind,expected);
 if(plan.kind!=='refused'){
  assert.equal(plan.floor,0);
  assert.equal(plan.cutMm,expected==='terrace'?1000:0);
  assert.equal(plan.fillMm,expected==='foundation'?1000:0);
 }
});
test('World placement retries in order and preserves the original style, world and candidates',()=>{
 const inputs=[candidate(6,1),candidate(18,2)],before=structuredClone({inputs,world});
 const mesh=land((x,y)=>x===6&&y===9?2:0);
 const result=pick(mesh,inputs);
 assert.equal(result.rejected[0].reason,'earthwork');
 assert.equal(result.style,2);
 assert.deepEqual(result.site,pick(level,[inputs[1]]).site);
 assert.deepEqual(before,{inputs,world});
 assert.equal(pick(mesh,[inputs[0]]).plan.reason,'no-suitable-site');
});
test('the missing corner of a generated L-shaped house does not support its roof',()=>{
 const mesh=land((x,y)=>x===9&&y===11?3:0);
 assert.equal(pick(mesh).plan.kind,'level');
 assert.equal(pick(mesh,[candidate(6,0)]).rejected[0].reason,'earthwork');
});
test('accessory buildings need no path, functional homes do',()=>{
 const site=pick(level).site;
 delete site.path;
 assert.equal(foundation(level,site,limits).reason,'missing-access');
 site.building.payload.functionalClass='decorative';
 site.building.payload.ports=[];
 site.building.payload.roof={material:'slate',color:'charcoal'};
 const before=structuredClone(site);
 assert.equal(foundation(land((x,y)=>y/10),site,limits).floor,1200);
 assert.deepEqual(site,before);
});
test('an approach must meet the port, fit the face and respect the full width',()=>{
 const {site}=pick(level);
 site.path.geometry.points[0].x+=1;
 assert.equal(foundation(level,site,limits).reason,'entrance');
 site.path.geometry.points[0].x-=1;
 site.path.payload.width=9;
 assert.equal(foundation(level,site,limits).reason,'entrance');
 site.path.payload.width=1;
 const bank=land((x,y)=>x===7&&y===2?0.2:0);
 assert.equal(foundation(bank,site,limits).reason,'access-slope');
 const cliff=land((x,y,i,j)=>j<2?1:0);
 assert.equal(foundation(cliff,site,limits).reason,'access-cliff');
});
test('off-parcel, unknown terrain and holes fail safely',()=>{
 const {site}=pick(level);
 site.building.geometry.transform.x=7.5;
 assert.equal(foundation(level,site,limits).reason,'outside-parcel');
 site.building.geometry.transform.x=6;
 site.path.geometry.points[1].y=-1;
 assert.equal(foundation(level,site,limits).reason,'missing-terrain');
 site.building.geometry.polygons[0].holes.push([]);
 assert.equal(foundation(level,site,limits).reason,'unsupported-outline');
 assert.throws(()=>foundation(level,site,{}),/tolerances/);
});
test('a rotated house aligns with its path and a return through the wall fails',()=>{
 const {site}=pick(level);
 site.building.geometry.transform={x:12,y:7,z:0,rotation:Math.PI/2};
 site.path.geometry.points=[{x:12,y:7},{x:14,y:7}];
 site.parcel.geometry.polygons[0].outer=[{x:1,y:1},{x:15,y:1},{x:15,y:14},{x:1,y:14}];
 assert.equal(foundation(level,site,limits).kind,'level');
 site.path.geometry.points.push({x:14,y:8},{x:9,y:8});
 assert.equal(foundation(level,site,limits).reason,'entrance');
});
test('a terrace is level from door to rear and stops at the missing corner',()=>{
 const mesh=land((x,y)=>(x-6)/10+(y-4)/20),plan=pick(mesh).plan;
 assert.equal(plan.kind,'terrace');
 for(let y=4;y<=12;y++)for(let x=2;x<=10;x++){
  const s=padSection(plan,mesh,x,y);
  if(x>7&&y>9){assert.equal(s,null);continue;}
  assert.equal(s.topMm,0);
  assert.equal(s.groundMm+s.fillMm-s.cutMm,s.topMm);
 }
});
