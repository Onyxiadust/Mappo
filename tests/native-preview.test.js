import {nwEditorRoutineVertexGesture} from '../src/native/preview-app.js';
import {nwEditorRoutineGesture,nwCaptureClipboard,nwClipboardState,nwStampSource,nwStampSample,nwLandRingAddition} from '../src/native/preview-app.js';
import {NW_PREF_KEY,NW_PREF_LIMIT,nwPreferenceDefaults,nwValidatePreferences,nwPreferenceDirection,nwLoadPreferences,nwSavePreferences} from '../src/native/preview-preferences.js';
import { nwGetDiagnostic } from '../src/native/world-diagnostic.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { nwCreatePreviewHost } from '../src/native/preview-host.js';
import { nwFitCamera,nwWorldToScreen,nwScreenToWorld,nwDrawNative } from '../src/native/preview-renderer.js';
import { nwPanCamera,nwZoomCamera,nwPickNative,nwPickNativeCandidates,nwBoxNativeCandidates,nwSelectionIds,nwContextSelection,nwNextOverlap,nwInspectEntity } from '../src/native/preview-inspection.js';
import { nwLiveTranslation,nwLiveGroupTranslation,nwLiveGeometry,nwLiveDisplacement,nwLiveDrawDescriptor,nwLiveTransformDescriptor,nwLiveControlDescriptor,nwLiveVisual,nwLiveFeedbackInventory,nwLiveSnapDisplacement,nwLiveGridStepValid,nwLiveFeedback,nwLiveBackground } from '../src/native/preview-live.js';
import { buildNativePreview,writeNativePreview,verifyNativePreview } from '../scripts/development/native-standalone.mjs';
import {mkdtemp,readFile as readNativeArtifact,writeFile as writeNativeArtifact,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
function host(){let n=0;return nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});}
const opts={preset:'medium',seed:42,name:'First Living City'};
test('native host publishes immutable validated world and real render plan',()=>{
 const h=host(),a=h.generate(opts);
 assert(Object.isFrozen(a.document.project.world.entities));
 assert(Object.isFrozen(a.plan.areas));assert.equal(a.plan.roads.length,7);assert.equal(a.plan.paths.length,24);
 const bytes=h.save(),b=h.generate({...opts,preset:'large'});assert.notEqual(a.session,b.session);
 assert.equal(b.plan.roads.length,14);
 const c=h.open(bytes);assert.equal(c.document.project.world.id,a.document.project.world.id);assert.notEqual(c.session,a.session);
 assert.equal(c.revision,3);assert.deepEqual(c.plan.roads.map(r=>r.id).sort(),a.plan.roads.map(r=>r.id).sort());
 assert.throws(()=>h.open(new Uint8Array([0xff])),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT'&&/invalid UTF-8/.test(e.message));assert.equal(h.view(),c);
 assert.throws(()=>h.generate({...opts,seed:-1}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT'&&/seed must be uint32/.test(e.message));assert.equal(h.view(),c);
});
test('camera fits and inverts Y exactly once; render reads native geometry',()=>{
 const a=host().generate(opts),camera=nwFitCamera(a.plan.bounds,1600,800);
 const p={x:12,y:23},s=nwWorldToScreen(p,camera,1600,800),q=nwScreenToWorld(s,camera,1600,800);
 assert(Math.abs(q.x-p.x)<1e-9&&Math.abs(q.y-p.y)<1e-9);
 assert(nwWorldToScreen({x:12,y:24},camera,1600,800).y<s.y);
 const calls=[];const ctx=new Proxy({}, {get:(o,k)=>o[k]??((...args)=>calls.push([k,...args])),set:(o,k,v)=>(o[k]=v,true)});
 nwDrawNative(ctx,a.plan,camera,1600,800);
 assert.equal(calls.filter(c=>c[0]==='stroke').length,a.plan.areas.length+a.plan.roads.length+a.plan.paths.length+a.plan.junctions.length);
 // A fill and stroke may reuse one path or draw two identical circles.
 const marks={fill:[],stroke:[]};
 let circle=null;
 for(const [op,...args] of calls){
  if(op==='beginPath')circle=null;
  if(op==='arc')circle=args;
  if(circle&&(op==='fill'||op==='stroke'))marks[op].push(circle);
 }
 const expected=a.plan.junctions.map(({position})=>{
  const {x,y}=nwWorldToScreen(position,camera,1600,800);
  return [x,y,Math.max(4.5,Math.min(6,camera.zoom*.4)),0,2*Math.PI];
 });
 assert.deepEqual(marks.fill,expected);
 assert.deepEqual(marks.stroke,expected);
 assert(calls.some(c=>c[0]==='fill'&&c[1]==='evenodd'));
});
test('native standalone is deterministic, self-contained and executable syntax',async()=>{
 const a=await buildNativePreview(),b=await buildNativePreview();
 assert.equal(a,b);assert.match(a,/<title>MappoStudio 0\.4\.0-dev<\/title>/);assert.match(a,/MappoStudio — New World 0\.4\.0-dev/);
 assert.doesNotMatch(a,/<script[^>]+src=|<link[^>]+href=|https?:\/\//i);
 const script=a.match(/<script>([\s\S]*?)<\/script>/)[1];
 new vm.Script(script);
});

test('native picking distinguishes overlapping independent land, building, road and junction IDs',()=>{
 const v=host().generate(opts),plan=v.plan,project=v.document.project,camera={x:0,y:0,zoom:10};
 const building=project.world.entities.find(e=>e.kind==='building'),t=building.geometry.transform;
 const p={x:t.x+1,y:t.y+1};
 assert.equal(nwPickNative(plan,p,camera),building.id);
 assert.equal(nwPickNative(plan,p,camera,'parcel'),plan.areas.find(a=>a.kind==='parcel'&&a.polygons[0].outer[0].x===2&&a.polygons[0].outer[0].y===2).id);
 const road=plan.roads[0],a=road.points[0],b=road.points[1];
 assert.equal(nwPickNative(plan,{x:(a.x+b.x)/2,y:(a.y+b.y)/2},camera,'road'),road.id);
 assert.equal(nwPickNative(plan,a,camera,'junction'),plan.junctions.find(j=>j.position.x===a.x&&j.position.y===a.y).id);
 assert.equal(nwPickNative(plan,{x:500,y:500},camera),null);
 const hits=nwPickNativeCandidates(plan,p,camera);
 assert.equal(hits[0].id,building.id);
 assert(hits.some(h=>h.kind==='parcel'));
 assert.deepEqual(nwPickNativeCandidates(plan,p,camera,'parcel').map(h=>h.id),[nwPickNative(plan,p,camera,'parcel')]);
 assert.deepEqual(nwPickNativeCandidates(plan,{x:500,y:500},camera),[]);
 assert.deepEqual(nwPickNativeCandidates({...plan,areas:[...plan.areas].reverse()},p,camera),hits);
 const info=nwInspectEntity(project,building.id);assert.equal(info.id,building.id);assert.equal(info.kind,'building');assert(info.relations.some(r=>r.kind==='access-binding'));assert.equal(nwInspectEntity(project,'unknown'),null);
 assert.equal(v.revision,1);
});
test('marquee selects contained records deterministically and selection modes never duplicate IDs',()=>{
 const plan={areas:[{id:'b',kind:'building',polygons:[{outer:[{x:1,y:1},{x:2,y:1},{x:2,y:2},{x:1,y:2}],holes:[]}]},{id:'p',kind:'parcel',polygons:[{outer:[{x:0,y:0},{x:9,y:0},{x:9,y:9}],holes:[]}]},{id:'s',kind:'settlement',polygons:[{outer:[{x:0,y:0},{x:9,y:0},{x:9,y:9}],holes:[]}]}],roads:[{id:'r',width:2,points:[{x:1,y:3},{x:8,y:3}]}],paths:[],junctions:[{id:'j',position:{x:3,y:3}}]};
 const a={x:0,y:0},b={x:9,y:9},before=JSON.stringify(plan);
 assert.deepEqual(nwBoxNativeCandidates(plan,a,b).map(h=>h.id),['j','b','r','p']);
 assert.deepEqual(nwBoxNativeCandidates(plan,b,a,'building').map(h=>h.id),['b']);
 assert.deepEqual(nwBoxNativeCandidates(plan,a,{x:8,y:9},'road'),[]);
 assert.deepEqual(nwBoxNativeCandidates(plan,a,b,'settlement').map(h=>h.id),['s']);
 assert.deepEqual(nwSelectionIds(['b'],['b','r','r'],'add'),['b','r']);
 assert.deepEqual(nwSelectionIds(['b','r'],['b'],'toggle'),['r']);
 assert.deepEqual(nwSelectionIds(['b','r'],['j'],'replace'),['j']);
 assert.equal(JSON.stringify(plan),before);
});
test('pan and cursor zoom preserve the world point under the pointer and respect archive bounds',()=>{
 const c={x:10,y:20,zoom:4},screen={x:1200,y:230},w=1600,h=800;
 const p=nwScreenToWorld(screen,c,w,h),z=nwZoomCamera(c,1.4,screen,w,h);
 const q=nwScreenToWorld(screen,z,w,h);
 assert(Math.abs(p.x-q.x)<1e-9&&Math.abs(p.y-q.y)<1e-9);
 assert.deepEqual(nwPanCamera(c,40,80),{x:0,y:40,zoom:4});
 assert.equal(nwZoomCamera(c,1e99,{x:w/2,y:h/2},w,h).zoom,10000);
 assert.equal(nwPanCamera(c,1e9,1e9).x,-100000);
 assert.deepEqual(c,{x:10,y:20,zoom:4});
});

test('Living Canvas detached translation follows all supported entity kinds without modifying accepted geometry',()=>{
 const v=host().generate(opts),p=v.document.project,plan=v.plan,bytes=JSON.stringify(plan),before=JSON.stringify(p);
 const move=(id)=>nwLiveGeometry(nwLiveTranslation(plan,p,id),3,-4);
 const parcel=plan.areas.find(a=>a.kind==='parcel'),building=plan.areas.find(a=>a.kind==='building');
 for(const a of [parcel,building]){
  const ghost=move(a.id),point=a.polygons[0].outer[0];
  assert.deepEqual(ghost.areas[0].polygons[0].outer[0],{...point,x:point.x+3,y:point.y-4});
  if(a.kind==='building'){
   assert.equal(ghost.paths.length,1);
   const old=plan.paths.find(x=>x.id===ghost.paths[0].id);
   assert.notDeepEqual(ghost.paths[0].points,old.points);
   assert(ghost.paths[0].points.some((q,i)=>q===old.points[i]));
  }
 }
 const r=plan.roads[0],road=move(r.id);assert.equal(road.junctions.length,2);
 assert.deepEqual(road.roads.find(x=>x.id===r.id).points,r.points.map(q=>({...q,x:q.x+3,y:q.y-4})));
 const j=plan.junctions.find(j=>j.position.x===r.points[0].x&&j.position.y===r.points[0].y),junction=move(j.id);
 assert.equal(junction.junctions.length,1);assert(junction.roads.length);
 assert.deepEqual(junction.roads.find(x=>x.id===r.id).points[1],r.points[1]);
 assert.equal(JSON.stringify(plan),bytes);assert.equal(JSON.stringify(p),before);
 assert.deepEqual(nwLiveDisplacement({x:10,y:20},{x:22,y:4},4),{dx:3,dy:4});
 const calls=[],ctx=new Proxy({}, {get:(o,k)=>o[k]??((...args)=>calls.push([k,...args])),set:(o,k,v)=>(o[k]=v,true)});
 nwDrawNative(ctx,plan,nwFitCamera(plan.bounds,1000,600),1000,600,parcel.id,move(parcel.id));
 assert(calls.some(c=>c[0]==='save'));assert(calls.some(c=>c[0]==='restore'));
});

test('Living Canvas unified draw envelope supports incomplete and completed geometry without identity allocation',()=>{
 const vertices=[{x:1,y:2},{x:5,y:2}],d=nwLiveDrawDescriptor('polygon',vertices);
 vertices[0].x=100;
 const live=nwLiveVisual(d,{point:{x:5,y:7}});
 assert.deepEqual(live.areas[0].polygons[0].outer,[{x:1,y:2},{x:5,y:2},{x:5,y:7}]);
 assert.equal(live.targetId,null);assert.equal(live.areas[0].id,undefined);
 const open=nwLiveVisual(nwLiveDrawDescriptor('polygon',[{x:1,y:2}]),{point:{x:4,y:6}});
 assert.equal(open.areas.length,0);assert.equal(open.guides[0].points.length,2);
 const rect=nwLiveVisual(nwLiveDrawDescriptor('rectangle',[{x:2,y:3}]),{point:{x:-1,y:8}});
 assert.deepEqual(rect.areas[0].polygons[0].outer,[{x:2,y:3},{x:-1,y:3},{x:-1,y:8},{x:2,y:8}]);
 const path=nwLiveVisual(nwLiveDrawDescriptor('path',vertices,4),{point:{x:6,y:6}});
 assert.equal(path.guides[0].width,4);
 const point=nwLiveVisual(nwLiveDrawDescriptor('point',[]),{point:{x:7,y:8}});
 assert.deepEqual(point.handles,[{x:7,y:8}]);
 assert.equal(nwLiveDrawDescriptor('polygon',[{x:NaN,y:0}]),null);
 assert.equal(nwLiveVisual(d,{point:{x:Infinity,y:0}}),null);
 const calls=[],ctx=new Proxy({}, {get:(o,k)=>o[k]??((...args)=>calls.push([k,...args])),set:(o,k,v)=>(o[k]=v,true)});
 nwDrawNative(ctx,host().generate(opts).plan,{x:0,y:0,zoom:4},1000,600,null,open);
 assert(calls.some(c=>c[0]==='arc'));assert(calls.some(c=>c[0]==='save'));
});
test('Living Canvas rotation and resize share translation dependencies, control points keep endpoints',()=>{
 const v=host().generate(opts),p=v.document.project,plan=v.plan,b=plan.areas.find(a=>a.kind==='building'),base=JSON.stringify(plan);
 const pivot=b.polygons[0].outer[0],point=b.polygons[0].outer[1],rotate=nwLiveTransformDescriptor(plan,p,b.id,'rotate',pivot);
 const g=nwLiveVisual(rotate,{angle:Math.PI/2}),q=g.areas[0].polygons[0].outer[1];
 assert(Math.abs(q.x-(pivot.x-(point.y-pivot.y)))<1e-9);
 assert(Math.abs(q.y-(pivot.y+(point.x-pivot.x)))<1e-9);
 assert.equal(g.paths.length,1);
 const resize=nwLiveTransformDescriptor(plan,p,b.id,'resize',pivot),scaled=nwLiveVisual(resize,{scaleX:2,scaleY:3});
 assert.deepEqual(scaled.areas[0].polygons[0].outer[1],{...point,x:pivot.x+2*(point.x-pivot.x),y:pivot.y+3*(point.y-pivot.y)});
 assert.equal(nwLiveVisual(resize,{scaleX:0,scaleY:1}),null);
 assert.equal(nwLiveTransformDescriptor(plan,p,plan.roads[0].id,'rotate',pivot),null);
 const old={id:'test-line',width:4,points:[{x:0,y:0,z:0},{x:4,y:3,z:0},{x:10,y:0,z:0}]},sample={...plan,roads:[old]};
 const control=nwLiveControlDescriptor(sample,old.id,1),live=nwLiveVisual(control,{point:{x:6,y:4}});
 assert.deepEqual(live.roads[0].points,[old.points[0],{x:6,y:4,z:0},old.points[2]]);
 assert.equal(nwLiveControlDescriptor(sample,old.id,0),null);
 assert.equal(nwLiveControlDescriptor(sample,old.id,2),null);
 assert.equal(JSON.stringify(plan),base);
});

test('Living Canvas optional symmetric displacement snapping preserves free move and exact zero',()=>{
 assert.deepEqual(nwLiveSnapDisplacement({dx:1.234,dy:-2.543}),{dx:1.234,dy:-2.543});
 assert.deepEqual(nwLiveSnapDisplacement({dx:1.5,dy:-1.5},true),{dx:2,dy:-2});
 assert.deepEqual(nwLiveSnapDisplacement({dx:-.49,dy:.49},true),{dx:0,dy:0});
 assert.equal(nwLiveSnapDisplacement({dx:Infinity,dy:0},true),null);
 assert.deepEqual(nwLiveSnapDisplacement({dx:1.375,dy:-1.375},true,.25,'x'),{dx:1.5,dy:0});
 assert.deepEqual(nwLiveSnapDisplacement({dx:1.375,dy:-1.375},true,.25,'y'),{dx:0,dy:-1.5});
 assert.deepEqual(nwLiveSnapDisplacement({dx:1.234,dy:-2.543},false,1,'y'),{dx:0,dy:-2.543});
 assert.deepEqual(nwLiveSnapDisplacement({dx:.001,dy:-.001},true,.001),{dx:.001,dy:-.001});
 for(const step of [0,.0001,.1234,101,NaN]){assert.equal(nwLiveGridStepValid(step),false);assert.equal(nwLiveSnapDisplacement({dx:1,dy:2},true,step),null);}
 assert(nwLiveGridStepValid(.125));assert(nwLiveGridStepValid(100));
});
test('Living Canvas broad phase warns about possible building overlap, not legal land overlap',()=>{
 const v=host().generate(opts),plan=v.plan,p=v.document.project,b=plan.areas.filter(a=>a.kind==='building');
 const d=nwLiveTranslation(plan,p,b[0].id),inventory=nwLiveFeedbackInventory(plan,d);
 assert(!inventory.boxes.some(x=>x.id===b[0].id||x.kind==='parcel'));
 const a=b[0].polygons[0].outer[0],c=b[1].polygons[0].outer[0],sample={dx:c.x-a.x,dy:c.y-a.y};
 const live=nwLiveVisual(d,sample),f=nwLiveFeedback(inventory,live,sample,true);
 assert(f.possible>=1);assert.match(f.hint,/Possible overlap/);assert.match(f.measurement,/1 m snap/);
 assert.match(nwLiveFeedback(inventory,live,{dx:.001,dy:0},true,.001,'x').measurement,/ΔX 0\.001 m.*0\.001 m snap.*X locked/);
 assert.equal(f.distance,Math.hypot(sample.dx,sample.dy));assert(f.checks<=2048);
 const parcel=plan.areas.find(a=>a.kind==='parcel'),pd=nwLiveTranslation(plan,p,parcel.id),ps={dx:0,dy:0};
 assert.equal(nwLiveFeedback(nwLiveFeedbackInventory(plan,pd),nwLiveVisual(pd,ps),ps).possible,0);
 const crowded={...plan,areas:Array.from({length:600},(_,i)=>({...b[1],id:'extra-'+i}))};
 const bounded=nwLiveFeedbackInventory(crowded,d);assert.equal(bounded.boxes.length,512);assert(bounded.partial);
 const many={...live,areas:Array.from({length:20},()=>live.areas[0])};
 const limited=nwLiveFeedback(bounded,many,sample);assert.equal(limited.checks,2048);assert(limited.partial);
});

test('repeat drag starts with reviewed geometry and removes only moving records from the scene',()=>{
 const h=host(),v=h.generate(opts),p=v.document.project,parcel=v.plan.areas.find(a=>a.kind==='parcel');
 const review=h.previewMove({targetId:parcel.id,dx:4,dy:2}),before=JSON.stringify(review.plan);
 const d=nwLiveTranslation(review.plan,p,parcel.id),background=nwLiveBackground(review.plan,d);
 assert(!background.areas.some(a=>a.id===parcel.id));
 assert.equal(background.areas.length,review.plan.areas.length-1);
 assert.deepEqual(background.roads,review.plan.roads);
 const start=parcel.polygons[0].outer[0],next=nwLiveVisual(d,{dx:1,dy:-1}).areas[0].polygons[0].outer[0];
 assert.deepEqual(next,{...start,x:start.x+5,y:start.y+1});
 assert.equal(JSON.stringify(review.plan),before);assert.equal(h.view(),v);
 for(const id of [v.plan.areas.find(a=>a.kind==='building').id,v.plan.roads[0].id,v.plan.junctions[0].id]){
  const d=nwLiveTranslation(v.plan,p,id),bg=nwLiveBackground(v.plan,d),live=nwLiveVisual(d,{dx:0,dy:0});
  for(const k of ['areas','roads','paths','junctions']){
   assert.equal(bg[k].length+live[k].length,v.plan[k].length);
   for(const row of live[k])assert(!bg[k].some(a=>a.id===row.id));
  }
 }
});

test('group live descriptor merges shared junctions and selected entrance/road masks once',()=>{
 const v=host().generate(opts),p=v.document.project,plan=v.plan,before=structuredClone(plan);
 const roads=p.world.entities.filter(e=>e.kind==='road'),a=roads[0],b=roads.find(e=>e.payload.startId===a.payload.endId),j=a.payload.endId;
 assert(b);
 const selectedBuildings=p.world.entities.filter(e=>e.kind==='building').filter(e=>{
  const binding=p.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===e.id),edge=p.world.relations.find(r=>r.kind==='connection'&&r.sourceId===binding?.targetId);
  return edge?.targetId===a.id;
 });
 assert(selectedBuildings.length);
 const ids=[a.id,b.id,j,...selectedBuildings.map(e=>e.id)],d=nwLiveGroupTranslation(plan,p,ids),g=nwLiveVisual(d,{dx:3,dy:-4}),bg=nwLiveBackground(plan,d);
 assert.equal(d.junctions.filter(r=>r.id===j).length,1);assert.equal(g.junctions.filter(r=>r.id===j).length,1);
 const shift=q=>({...q,x:q.x+3,y:q.y-4});
 for(const road of [a,b])assert.deepEqual(g.roads.find(r=>r.id===road.id).points,plan.roads.find(r=>r.id===road.id).points.map(shift));
 for(const r of d.paths){assert(r.all);assert.deepEqual(g.paths.find(x=>x.id===r.record.id).points,r.record.points.map(shift));}
 assert(d.paths.length);
 for(const [field,rows] of [['roads',g.roads],['paths',g.paths],['junctions',g.junctions],['areas',g.areas]])for(const r of rows)assert(!bg[field].some(x=>x.id===r.id));
 assert.deepEqual(nwLiveVisual(nwLiveGroupTranslation(plan,p,[...ids].reverse()),{dx:3,dy:-4}),g);
 assert.deepEqual(plan,before);
 assert.equal(nwLiveGroupTranslation(plan,p,[a.id,a.id]),null);
 assert.equal(nwLiveGroupTranslation(plan,p,[a.id,'missing']),null);
});
test('regrabbing reviewed group uses reviewed coordinates without double displacement',()=>{
 const h=host(),v=h.generate(opts),p=v.document.project,ids=p.world.entities.filter(e=>e.kind==='parcel').slice(0,2).map(e=>e.id);
 const review=h.previewGroup({operation:'group-translate',targetIds:ids,dx:2,dy:1});
 const d=nwLiveGroupTranslation(review.plan,p,ids,review.groupReassignments),g=nwLiveVisual(d,{dx:3,dy:-1});
 const accepted=ids.map(id=>v.plan.areas.find(a=>a.id===id));
 for(const a of accepted)assert.deepEqual(g.areas.find(x=>x.id===a.id).polygons,a.polygons.map(poly=>({outer:poly.outer.map(q=>({...q,x:q.x+5})),holes:poly.holes.map(r=>r.map(q=>({...q,x:q.x+5})))})));
 assert.equal(h.view(),v);assert.equal(h.history().undo,0);
});

test('land refusal and inspection validation carry explicit codes without changing accepted state',()=>{
 const h=host(),base=h.generate(opts),parcel=base.document.project.world.entities.find(e=>e.kind==='parcel');
 assert.throws(()=>h.previewLand({operation:'split',targetId:parcel.id,axis:'x',cut:-99999}),e=>nwGetDiagnostic(e)?.code==='GEOMETRIC_CONFLICT'&&nwGetDiagnostic(e).affectedRecordIds[0]===parcel.id);
 assert.throws(()=>nwZoomCamera({x:0,y:0,zoom:1},0),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.equal(h.view(),base);assert.equal(h.history().undo,0);
});

test('junction picking is forgiving in CSS pixels, nearest first, without widening road picking',()=>{
 const plan={areas:[],paths:[],roads:[{id:'r',width:2,points:[{x:0,y:0},{x:100,y:0}]}],junctions:[{id:'a',position:{x:0,y:0}},{id:'b',position:{x:20,y:0}}]};
 for(const zoom of [.25,1,20]){
  const camera={x:0,y:0,zoom};
  assert.equal(nwPickNative(plan,{x:0,y:8/zoom},camera),'a');
  assert.equal(nwPickNative(plan,{x:0,y:11/zoom},camera,'junction'),'a');
  assert.equal(nwPickNative(plan,{x:0,y:13/zoom},camera,'junction'),null);
  assert.equal(nwPickNative(plan,{x:0,y:10/zoom},camera),null===nwPickNative(plan,{x:0,y:10/zoom},camera,'road')?null:'r');
  assert.equal(nwPickNative(plan,{x:0,y:0},camera,'road'),'r');
 }
 const camera={x:0,y:0,zoom:.5};
 assert.deepEqual(nwPickNativeCandidates(plan,{x:12,y:0},camera,'junction').map(h=>h.id),['b','a']);
});


import {nwAdminLayerPlan,nwAdminFilter,nwAdminBulk,nwAdminRelated,nwAdminFocus,nwCreateSavedGroups,NW_ADMIN_GROUP_LIMIT} from '../src/native/preview-administration.js';
test('Royal Administration visible layers and origin filters do not mutate authoritative scene',()=>{
 const a=host().generate(opts),p=a.document.project,hidden=new Set(['building','road']),visible=nwAdminLayerPlan(a.plan,hidden);
 assert.equal(visible.roads.length,0);assert(visible.areas.every(x=>x.kind!=='building'));assert.equal(visible.paths.length,a.plan.paths.length);
 assert.equal(a.plan.roads.length,7);assert.equal(nwAdminLayerPlan(a.plan,new Set()),a.plan);
 assert.equal(nwAdminFilter(p,hidden,'building','all').size,0);assert.equal(nwAdminFilter(p,new Set(),'building','authored').size,0);
 const all=nwAdminBulk(p,new Set(),'building','generated',[]);assert.equal(all.length,24);assert.deepEqual(nwAdminBulk(p,new Set(),'building','generated',all.slice(0,2),true),all.slice(2));
 const automatic=nwAdminBulk(p,hidden,'auto','all',[]);assert(automatic.every(id=>['parcel','junction'].includes(p.world.entities.find(e=>e.id===id).kind)));
 const b=p.world.entities.find(e=>e.kind==='building'),related=nwAdminRelated(p,[b.id]),binding=p.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===b.id);
 assert(related.includes(b.id)&&related.includes(binding.targetId));assert(!related.includes(binding.id));
 const cam=nwAdminFocus(a.plan,[b.id],800,600),poly=a.plan.areas.find(e=>e.id===b.id).polygons[0].outer;
 for(const v of poly){const s=nwWorldToScreen(v,cam,800,600);assert(s.x>=32&&s.x<=768&&s.y>=32&&s.y<=568);}
 assert.equal(nwAdminFocus(a.plan,['missing'],800,600),null);
});
test('saved groups are bounded, deterministic, revision-safe and scoped to session',()=>{
 const g=nwCreateSavedGroups(),ids=new Set(['a','b','c']);g.adopt('s1');assert.equal(g.save(' Test ',['b','a','b'],ids),'Test');
 assert.deepEqual(g.recall('Test',ids),['a','b']);assert.deepEqual(g.recall('Test',new Set(['b'])),['b']);
 assert.deepEqual(g.list(new Set(['b'])),[{name:'Test',count:2,available:1}]);g.adopt('s1');assert.deepEqual(g.recall('Test',ids),['a','b']);
 assert.throws(()=>g.save('Test',['c'],ids),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 for(let i=1;i<NW_ADMIN_GROUP_LIMIT;i++)g.save('g'+i,['a'],ids);
 assert.throws(()=>g.save('extra',['a'],ids),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert(g.remove('Test'));assert.deepEqual(g.recall('Test',ids),[]);g.adopt('s2');assert.deepEqual(g.list(ids),[]);
});


import {nwSurveyMeasure,nwSurveySelection,nwSurveyText,NW_SURVEY_LIMIT} from '../src/native/preview-survey.js';
test('Royal Surveyor exact planar measurement and invalid boundaries',()=>{
 const a={x:10000,y:10000},b={x:10003,y:10000},c={x:10003,y:10004},d={x:10000,y:10004};
 assert.deepEqual(nwSurveyMeasure('distance',[a,c]),{length:5,dx:3,dy:4});
 assert.deepEqual(nwSurveyMeasure('path',[a,b,c]),{length:7});
 assert.deepEqual(nwSurveyMeasure('angle',[a,b,c]),{degrees:90});
 assert.deepEqual(nwSurveyMeasure('area',[a,b,c,d]),{area:12,perimeter:14});
 assert.deepEqual(nwSurveyMeasure('area',[d,c,b,a]),{area:12,perimeter:14});
 for(const ps of [[a,c,b,d],[a,a,b,c],[a,b,c,a]])assert.throws(()=>nwSurveyMeasure('area',ps),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwSurveyMeasure('angle',[a,a,b]),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwSurveyMeasure('path',Array(NW_SURVEY_LIMIT+1).fill(a)),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.match(nwSurveyText(nwSurveyMeasure('area',[a,b,c,d])),/12\.000 m²/);
});
test('Royal Surveyor selected net area subtracts holes; lengths and perimeter use world geometry',()=>{
 const rect=(x,y,w,h)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
 const plan={areas:[{id:'a',polygons:[{outer:rect(0,0,10,10),holes:[rect(2,2,2,2).reverse()]}]}],roads:[{id:'r',points:[{x:0,y:0},{x:3,y:4},{x:6,y:4}],width:2}],paths:[],junctions:[{id:'j',position:{x:0,y:0}}]};
 assert.deepEqual(nwSurveySelection(plan,['a','r','j','a']),{areas:1,paths:1,junctions:1,area:96,perimeter:48,length:8});
 const a=host().generate(opts),b=a.plan.areas.find(e=>e.kind==='building'),r=nwSurveySelection(a.plan,[b.id]);
 assert(r.area>0&&r.perimeter>0&&r.length===0);assert.equal(r.areas,1);
});

test('Royal Decree validates bounded local preferences and rejects shortcut conflicts',()=>{
 const value=nwPreferenceDefaults();
 assert.deepEqual(nwPreferenceDirection(value.keys,'arrowup'),[0,1]);
 value.keys.apply='F';value.keys.right='l,arrowright';value.fields['nw-nudge-step']='2.5';
 const valid=nwValidatePreferences(value);assert.equal(valid.keys.apply,'f');assert.deepEqual(nwPreferenceDirection(valid.keys,'l'),[1,0]);assert.equal(nwPreferenceDirection(valid.keys,'d'),null);
 assert.throws(()=>nwValidatePreferences({...value,keys:{...value.keys,apply:'q'}}),/conflict/i);
 for(const key of ['z','escape','delete','shift','ctrl+e','q,e'])assert.throws(()=>nwValidatePreferences({...value,keys:{...value.keys,apply:key}}));
 assert.throws(()=>nwValidatePreferences({...value,fields:{...value.fields,'nw-nudge-step':'Infinity'}}));
 assert.throws(()=>nwValidatePreferences({...value,fields:{...value.fields,'nw-snap-pixel-cap':'1'}}));
 const withAuthority=nwValidatePreferences({...value,allowDemolition:true,fields:{...value.fields,allowClearance:true}});assert(!Object.hasOwn(withAuthority,'allowDemolition'));assert(!Object.hasOwn(withAuthority.fields,'allowClearance'));
 let raw=null;const storage=()=>({getItem:key=>{assert.equal(key,NW_PREF_KEY);return raw;},setItem:(key,v)=>{assert.equal(key,NW_PREF_KEY);raw=v;}});
 assert(nwSavePreferences(storage,valid));assert.deepEqual(nwLoadPreferences(storage).value,valid);
 for(const bad of ['{','x'.repeat(NW_PREF_LIMIT+1),JSON.stringify({version:2})]){raw=bad;assert.deepEqual(nwLoadPreferences(storage).value,nwPreferenceDefaults());}
 const unavailable=()=>{throw Error('Storage blocked');};assert.deepEqual(nwLoadPreferences(unavailable).value,nwPreferenceDefaults());assert.equal(nwSavePreferences(unavailable,valid),false);
});


test('Housekeeping native artifact verifies exact bytes, source and fresh build independently',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'mappo-native-parity-')),source='1234567890abcdef'.repeat(2)+'12345678';
 const html=join(dir,'mappo-new-world.html'),manifestPath=join(dir,'manifest.json');
 try{
  const manifest=await writeNativePreview(dir,source);
  assert.deepEqual(await verifyNativePreview(dir,source),manifest);
  const original=await readNativeArtifact(html);
  assert.equal(manifest.bytes,original.length);
  assert.equal(manifest.sha256,createHash('sha256').update(original).digest('hex'));
  await assert.rejects(()=>verifyNativePreview(dir,'a'.repeat(40)),/source SHA differs/);
  await assert.rejects(()=>verifyNativePreview(dir,'invalid'),/Invalid native preview source SHA/);
  const put=async m=>writeNativeArtifact(manifestPath,JSON.stringify(m));
  await put({...manifest,bytes:manifest.bytes+1});
  await assert.rejects(()=>verifyNativePreview(dir,source),/byte count differs/);
  await put({...manifest,sha256:'f'.repeat(64)});
  await assert.rejects(()=>verifyNativePreview(dir,source),/digest differs/);
  await put({...manifest,extra:true});
  await assert.rejects(()=>verifyNativePreview(dir,source),/Invalid native preview manifest/);
  const tampered=Buffer.concat([original,Buffer.from('\n')]);
  await writeNativeArtifact(html,tampered);
  await put({...manifest,bytes:tampered.length,sha256:createHash('sha256').update(tampered).digest('hex')});
  await assert.rejects(()=>verifyNativePreview(dir,source),/fresh deterministic build/);
  await writeNativeArtifact(html,original);
  await put(manifest);
  assert.deepEqual(await verifyNativePreview(dir,source),manifest);
  await rm(html);
  await assert.rejects(()=>verifyNativePreview(dir,source),{code:'ENOENT'});
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('Royal Forge native package owns development identity independently of legacy package',async()=>{
 const {NW_APP_NAME,NW_APP_VERSION,NW_PUBLIC_API_VERSION,NW_SCHEMA_VERSION}=await import('../src/native/version.js');
 const p=JSON.parse(await readNativeArtifact(new URL('../src/native/package.json',import.meta.url),'utf8'));
 assert.equal(p.name,NW_APP_NAME.toLowerCase());assert.equal(p.version,NW_APP_VERSION);
 assert.equal(p.private,true);assert.equal(p.type,'module');assert.equal(NW_SCHEMA_VERSION,12);assert.equal(NW_PUBLIC_API_VERSION,'0.75.0');
 assert.deepEqual(p.scripts,{build:'node ../../scripts/development/native-standalone.mjs',verify:'node ../../scripts/development/native-standalone.mjs --verify'});
 for(const key of ['dependencies','devDependencies','optionalDependencies','peerDependencies'])assert(!Object.hasOwn(p,key));
});

import {nwEditorConnectivityRequest,nwEditorConnectivityText} from '../src/native/preview-app.js';
import {NW_CONNECTIVITY_POLICY} from '../src/native/world-connectivity-policy.js';
test('editor connectivity preference opts in only supported operations and preserves external request identity',()=>{
 const policy=NW_CONNECTIVITY_POLICY;
 for(const operation of policy.permissiveOperations){
  const request=Object.freeze({operation});
  assert.equal(nwEditorConnectivityRequest(request,false,policy),request);
  assert.deepEqual(nwEditorConnectivityRequest(request,true,policy),{operation,allowAccessLoss:true});
  assert(!Object.hasOwn(request,'allowAccessLoss'));
 }
 for(const request of [{operation:'group-translate',directOnly:true},{operation:'translate-direct'},{operation:'road-width'},{operation:'access-disconnect'},{operation:'rotate',allowAccessLoss:false}])
  assert.equal(nwEditorConnectivityRequest(request,true,policy),request);
 assert.equal(nwEditorConnectivityText(null),'');
 assert.match(nwEditorConnectivityText({}),/Strict/);
 assert.match(nwEditorConnectivityText({connectivity:{mode:'permissive',authorizedLossIds:[]}}),/no new disconnections/);
 assert.match(nwEditorConnectivityText({connectivity:{mode:'permissive',authorizedLossIds:['building:1']}}),/1 building.*building:1/);
});

test('editor service review distinguishes explicit operations and shows exact transferred rule identities',()=>{
 const rows=[{from:'accessPath:1',to:'accessPath:2',actor:'automatic',action:'reshape',decision:'deny'}];
 const r={intent:{operation:'access-regenerate',transferPolicy:true},policyTransfers:rows};
 assert.match(nwEditorConnectivityText(r),/Regenerate access/);
 assert.match(nwEditorConnectivityText(r),/Direct rule transfers \(1\).*accessPath:1 → accessPath:2.*automatic \/ reshape \/ deny/);
 assert.match(nwEditorConnectivityText({intent:r.intent}),/No direct rules to transfer/);
 assert.match(nwEditorConnectivityText({intent:{operation:'access-reconnect'}}),/Reconnect access/);
 assert.match(nwEditorConnectivityText({intent:{operation:'access-disconnect'},connectivity:{mode:'permissive',authorizedLossIds:['building:1']}}),/Explicit disconnect.*building:1/);
 assert.deepEqual(nwEditorConnectivityRequest({operation:'access-regenerate',targetId:'building:1',transferPolicy:true},true,NW_CONNECTIVITY_POLICY),{operation:'access-regenerate',targetId:'building:1',transferPolicy:true});
});

test('editor permissive preference preserves strict single-parcel movement and admits building/network roots',()=>{
 const q={operation:'translate',targetId:'entity:1',dx:1,dy:0};
 assert.equal(nwEditorConnectivityRequest(q,true,NW_CONNECTIVITY_POLICY,'parcel'),q);
 assert.equal(nwEditorConnectivityRequest(q,true,NW_CONNECTIVITY_POLICY,'waterBody'),q);
 for(const kind of ['building','road','junction'])assert.deepEqual(nwEditorConnectivityRequest(q,true,NW_CONNECTIVITY_POLICY,kind),{...q,allowAccessLoss:true});
});

test('disconnected render plan shows a non-color warning glyph only for disconnected buildings',()=>{
 const v=host().generate(opts),a=v.plan.areas.find(a=>a.kind==='building'),calls=[];
 const ctx=new Proxy({}, {get:(o,k)=>o[k]??((...args)=>calls.push([k,...args])),set:(o,k,v)=>(o[k]=v,true)});
 const camera=nwFitCamera(v.plan.bounds,1600,800);
 nwDrawNative(ctx,v.plan,camera,1600,800);assert(!calls.some(c=>c[0]==='fillText'&&c[1]==='!'));
 calls.length=0;
 nwDrawNative(ctx,{...v.plan,areas:v.plan.areas.map(x=>x.id===a.id?{...x,disconnected:true}:x)},camera,1600,800);
 assert.equal(calls.filter(c=>c[0]==='fillText'&&c[1]==='!').length,1);
});

test('connectivity review counts only actual access-path effects and does not infer replacements',()=>{
 const r={connectivity:{mode:'permissive',authorizedLossIds:[]},effects:[{kind:'accessPath',action:'create'},{kind:'accessPath',action:'retire'},{kind:'accessPath',action:'reshape'},{kind:'accessPath',action:'reshape'},{kind:'building',action:'reshape'},{kind:'connection',action:'rebind'}]};
 assert.match(nwEditorConnectivityText(r),/no new disconnections.*Access paths: 1 created, 2 reshaped, 1 retired/);
 assert.match(nwEditorConnectivityText({...r,effects:[]}),/Access paths: no changes/);
 assert.match(nwEditorConnectivityText({...r,connectivity:{mode:'permissive',authorizedLossIds:['building:1']}}),/Access loss.*building:1.*1 created/);
});

test('RL-A4 context picking preserves selected lower layers and adds or cycles only explicit hits',()=>{
 const hits=[{id:'building',kind:'building'},{id:'parcel',kind:'parcel'},{id:'region',kind:'region'},{id:'settlement',kind:'settlement'}];
 const current=['region','other'],before=structuredClone({hits,current});
 assert.equal(nwContextSelection(current,hits),current);
 const road=[{id:'street',kind:'road'},hits[3]];
 assert.deepEqual(nwContextSelection(['settlement'],road),['street']);
 assert.deepEqual(nwContextSelection(['settlement'],road,false,true),['settlement']);
 assert.deepEqual(nwContextSelection(['other'],hits),['building']);
 assert.deepEqual(nwContextSelection(current,[]),[]);
 assert.equal(nwNextOverlap(hits,['region']),'settlement');
 assert.equal(nwNextOverlap(hits,['settlement']),'building');
 assert.equal(nwNextOverlap(hits,current),'building');
 assert.equal(nwNextOverlap(hits,['building','region'],true),'parcel');
 assert.equal(nwNextOverlap(hits,hits.map(h=>h.id),true),null);
 assert.equal(nwNextOverlap([],current),null);
 assert.deepEqual({hits,current},before);
});

test('Royal Freedom F3: gesture consent is limited to exact selected-area transforms',()=>{
 const ids=['a','b'],base={intent:{operation:'group-translate',targetIds:ids},connectivity:{mode:'strict',authorizedLossIds:[]},effects:ids.map(id=>({id,kind:'parcel',action:'translate',actor:'manual'}))};
 assert(nwEditorRoutineGesture(base,ids));assert(nwEditorRoutineGesture({...base,intent:{targetId:'a'},effects:[base.effects[0]]},['a']));
 assert(nwEditorRoutineGesture({...base,intent:{operation:'scale',targetIds:ids},effects:base.effects.map(e=>({...e,action:'reshape'}))},ids));
 assert(nwEditorRoutineGesture({...base,intent:{operation:'rotate',targetIds:ids},effects:base.effects.map(e=>({...e,action:'rotate'}))},ids));
 for(const changed of [
 {...base,effects:[...base.effects,{id:'c',kind:'accessPath',action:'reshape',actor:'automated'}]},
 {...base,effects:[...base.effects,{id:'c',kind:'building',action:'retire',actor:'automated'}]},
 {...base,effects:[{...base.effects[0],kind:'road'},base.effects[1]]},
 {...base,effects:[{...base.effects[0],actor:'automated'},base.effects[1]]},
 {...base,effects:[base.effects[0],base.effects[0]]},
 {...base,connectivity:{mode:'permissive',authorizedLossIds:[]}},
 {...base,connectivity:{mode:'strict',authorizedLossIds:['a']}},
 {...base,intent:{...base.intent,allowClearance:true}},
 {...base,intent:{...base.intent,allowReconstruction:true}},
 {...base,intent:{...base.intent,operation:'retire'}},
 {...base,policyTransfers:[{}]}
 ])assert(!nwEditorRoutineGesture(changed,ids));
 assert(!nwEditorRoutineGesture(base,['a']));assert(!nwEditorRoutineGesture(null,ids));
});

test('Royal Instruments III: vertex binding is customizable and older preferences retain existing shortcuts',()=>{
 const fresh=nwPreferenceDefaults();assert.equal(fresh.keys.vertices,'v');
 const old=structuredClone(fresh);delete old.keys.vertices;assert.deepEqual(nwValidatePreferences(old),fresh);
 old.keys.apply='v';const upgraded=nwValidatePreferences(old);assert.equal(upgraded.keys.apply,'v');assert.notEqual(upgraded.keys.vertices,'v');
 assert.deepEqual(Object.fromEntries(Object.entries(upgraded.keys).filter(([key])=>key!=='vertices')),old.keys);
 const custom={...fresh,keys:{...fresh.keys,vertices:'b'}};assert.equal(nwValidatePreferences(custom).keys.vertices,'b');
 assert.throws(()=>nwValidatePreferences({...fresh,keys:{...fresh.keys,vertices:'q'}}),/conflict/);
 let raw=null;const storage=()=>({getItem:()=>raw,setItem:(_,v)=>{raw=v;}});
 assert(nwSavePreferences(storage,custom));assert.deepEqual(nwLoadPreferences(storage).value,custom);
});

test('Royal Instruments III: only strict root-only vertex movements qualify for pointer release consent',()=>{
 const ids=['a'],q={operation:'vertex-move',vertices:[{targetId:'a',polygonIndex:0,ringIndex:0,vertexIndex:0}],dx:1,dy:0},r={intent:q,connectivity:{mode:'strict',authorizedLossIds:[]},effects:[{id:'a',kind:'parcel',action:'reshape',actor:'manual'}]};
 assert(nwEditorRoutineVertexGesture(r,ids,q));
 assert(nwEditorRoutineVertexGesture({...r,effects:[{...r.effects[0],kind:'region'}]},ids,{operation:'container-reshape-polygon',targetId:'a'}));
 for(const op of ['vertex-insert','vertex-delete','vertex-frontage','path-point-move','retire'])assert(!nwEditorRoutineVertexGesture(r,ids,{...q,operation:op}));
 assert(!nwEditorRoutineVertexGesture(r,ids,{...q,allowAccessLoss:true}));
 assert(!nwEditorRoutineVertexGesture({...r,connectivity:{mode:'permissive',authorizedLossIds:[]}},ids,q));
 assert(!nwEditorRoutineVertexGesture({...r,effects:[...r.effects,{id:'b',kind:'accessPath',action:'reshape'}]},ids,q));
 assert(!nwEditorRoutineVertexGesture({...r,effects:[{...r.effects[0],kind:'road'}]},ids,q));
 assert(!nwEditorRoutineVertexGesture(r,['b'],q));
});

test('Royal Unification: reset pivot binding is customizable and preserves older preferences',()=>{
 const fresh=nwPreferenceDefaults();assert.equal(fresh.keys.pivot,'p');
 const old=structuredClone(fresh);delete old.keys.pivot;delete old.keys.vertices;
 assert.deepEqual(nwValidatePreferences(old),fresh);
 old.keys.apply='p';const migrated=nwValidatePreferences(old);assert.equal(migrated.keys.apply,'p');assert.notEqual(migrated.keys.pivot,'p');assert.equal(migrated.keys.vertices,'v');
 assert.throws(()=>nwValidatePreferences({...fresh,keys:{...fresh.keys,pivot:'q'}}),/conflict/);
 assert.equal(nwValidatePreferences({...fresh,keys:{...fresh.keys,pivot:'b'}}).keys.pivot,'b');
});

test('Royal Instruments IV P2B: strict root-only side and corner releases share vertex consent',()=>{
 const ids=['a'],edge={targetId:'a',polygonIndex:0,ringIndex:0,vertexIndex:0},corner={operation:'corner-move',edges:[edge,{...edge,vertexIndex:1}],dx:1,dy:1},side={operation:'edge-move',edge,dx:0,dy:1,allowAccessLoss:false};
 for(const q of [side,corner]){
  const review={intent:q,connectivity:{mode:'strict',authorizedLossIds:[]},effects:[{id:'a',kind:'parcel',action:'reshape',actor:'manual'}]};
  for(const kind of ['parcel','building','region','settlement'])assert(nwEditorRoutineVertexGesture({...review,effects:[{...review.effects[0],kind}]},ids,q));
  assert(!nwEditorRoutineVertexGesture(review,['a','b'],q));
  assert(!nwEditorRoutineVertexGesture(review,ids,{operation:'vertex-frontage',edit:q,allowAccessLoss:false}));
  assert(!nwEditorRoutineVertexGesture(review,ids,{...q,allowAccessLoss:true}));
  assert(!nwEditorRoutineVertexGesture({...review,connectivity:{mode:'permissive',authorizedLossIds:[]}},ids,q));
  assert(!nwEditorRoutineVertexGesture({...review,connectivity:{mode:'strict',authorizedLossIds:['b']}},ids,q));
  assert(!nwEditorRoutineVertexGesture({...review,effects:[...review.effects,{id:'b',kind:'accessPath',action:'reshape'}]},ids,q));
  assert(!nwEditorRoutineVertexGesture({...review,policyTransfers:[{}]},ids,q));
  assert(!nwEditorRoutineVertexGesture({...review,effects:[{...review.effects[0],actor:'automated'}]},ids,q));
 }
});

import {nwInsertionRequest,nwInsertionRectangle,nwPlacementFootprint} from '../src/native/preview-app.js';
test('Royal Placement: detached footprints retain type, dimensions and relocated center',()=>{
 const point={x:42.5,y:-10.25},before=structuredClone(point);
 for(const [kind,size,operation] of [['building',10,'building-create'],['building-functional',10,'building-create'],['parcel',20,'land-create'],['region',60,'container-create'],['settlement',100,'container-create']]){
  const q=nwInsertionRequest(kind,point);assert.equal(q.operation,operation);assert.equal(q.maxX-q.minX,size);assert.equal(q.maxY-q.minY,size);assert.equal((q.minX+q.maxX)/2,point.x);assert.equal((q.minY+q.maxY)/2,point.y);
  const next=nwInsertionRequest(kind,{x:point.x+4,y:point.y-3});assert.equal(next.minX,q.minX+4);assert.equal(next.minY,q.minY-3);
  if(kind==='building-functional')assert.equal(q.frontage,'auto');if(kind==='building')assert(!Object.hasOwn(q,'frontage'));if(operation==='container-create')assert.equal(q.containerKind,kind);
 }
 assert.deepEqual(point,before);assert.equal(nwInsertionRequest('road',point),null);assert.equal(nwInsertionRequest('building',{x:NaN,y:0}),null);
});

test('Royal Architect P4A: exact custom dimensions, height, frontage and all rectangle drawing directions',()=>{
 const p={x:20,y:30},q=nwInsertionRequest('building-functional',p,{width:12,depth:8,height:6,frontage:'north'});
 assert.deepEqual(q,{operation:'building-create',minX:14,minY:26,maxX:26,maxY:34,height:6,frontage:'north'});
 assert.equal(nwInsertionRequest('building',p,{frontage:'north'}).frontage,undefined);
 for(const [dx,dy] of [[12,8],[-12,8],[12,-8],[-12,-8]]){
  const d=nwInsertionRectangle(p,{x:p.x+dx,y:p.y+dy}),r=nwInsertionRequest('parcel',d.point,d);
  assert.equal(r.minX,Math.min(p.x,p.x+dx));assert.equal(r.maxX,Math.max(p.x,p.x+dx));assert.equal(r.minY,Math.min(p.y,p.y+dy));assert.equal(r.maxY,Math.max(p.y,p.y+dy));
 }
 for(const options of [{width:0},{depth:NaN},{height:-1},{frontage:'unknown'}])assert.equal(nwInsertionRequest('building-functional',p,options),null);
 assert.equal(nwInsertionRectangle(p,{x:NaN,y:0}),null);
});

import {nwPlacementAngle,nwBuildingPlacementPose,nwPosePoint} from '../src/native/world-pose.js';
test('RI-04C | rotated placement and Shift-drag share corners for all five tools',()=>{
 for(const kind of ['building','building-functional','parcel','region','settlement']){
  for(const angleDegrees of [0,15,90,105,270,345]){
   const {outer,request}=nwPlacementFootprint(kind,{x:7,y:-9},{width:8,depth:5,angleDegrees});
   const {point,width,depth}=nwInsertionRectangle(outer[2],outer[0],angleDegrees);
   assert(Math.abs(width-8)<1e-10&&Math.abs(depth-5)<1e-10);
   assert(Math.abs(point.x-7)<1e-10&&Math.abs(point.y+9)<1e-10);
   if(kind.startsWith('building'))assert.equal(request.angleDegrees??0,nwPlacementAngle(angleDegrees));
   else if(angleDegrees)assert.deepEqual(request.polygons,[{outer,holes:[]}]);
  }
 }
});

test('Royal Architect P4B: detached orientation preserves center and size',()=>{
 const p={x:20,y:30};
 for(const angle of [-360,-180,-90,-37,0,37,90,180,270,360]){
  const q=nwInsertionRequest('building-functional',p,{width:12,depth:8,height:6,frontage:'east',angleDegrees:angle}),pose=nwBuildingPlacementPose(q,q.angleDegrees??0),center=nwPosePoint({x:6,y:4},pose);
  assert(Math.abs(center.x-p.x)<1e-12);assert(Math.abs(center.y-p.y)<1e-12);assert.equal(pose.rotation,nwPlacementAngle(angle)*(Math.PI/180)||0);assert.equal(q.frontage,'east');
 }
 assert.equal(nwInsertionRequest('building',p,{angleDegrees:361}),null);assert.equal(nwInsertionRequest('building',p,{angleDegrees:NaN}),null);
 assert(!Object.hasOwn(nwInsertionRequest('parcel',p,{angleDegrees:90}),'angleDegrees'));
});

test('clipboard witness survives unrelated revisions and repeat copies, refuses changed sources and replacement sessions',()=>{
 const source={id:'b',kind:'building',geometry:{x:1}},path={id:'p',kind:'accessPath',geometry:{x:2}},other={id:'r',kind:'road',geometry:{x:3}};
 const binding={id:'bind',kind:'access-binding',sourceId:'b',targetId:'p'},connection={id:'conn',kind:'connection',sourceId:'p',targetId:'r'};
 const view=(entities,relations=[binding,connection],session='city',revision=1)=>({session,revision,document:{project:{world:{entities,relations}}}});
 const base=view([source,path,other]),clipboard=nwCaptureClipboard(base,['b']);
 assert(Object.isFrozen(clipboard));assert(Object.isFrozen(clipboard.ids));assert.equal(nwClipboardState(clipboard,base),'ready');
 assert.equal(nwClipboardState(clipboard,view([source,path,{...other,geometry:{x:4}},{...source,id:'copy'}],undefined,'city',2)),'ready');
 assert.equal(nwClipboardState(clipboard,view([{...source,geometry:{x:5}},path,other])),'changed');
 assert.equal(nwClipboardState(clipboard,view([source,{...path,geometry:{x:9}},other])),'changed');
 assert.equal(nwClipboardState(clipboard,view([source,path,other],[binding,{...connection,targetId:'r2'}])),'changed');
 assert.equal(nwClipboardState(clipboard,view([path,other])),'changed');
 assert.equal(nwClipboardState(clipboard,base),'ready');
 assert.equal(nwClipboardState(clipboard,view([source,path,other],undefined,'new-city')),'empty');
 assert.equal(nwCaptureClipboard(base,['r']),null);assert.equal(nwCaptureClipboard(base,['b','b']),null);
});

test('stamp uses group bounds, reflects holes and retains relative geometry without changing source',()=>{
 const a={id:'a',kind:'parcel',polygons:[{outer:[{x:0,y:0},{x:4,y:0},{x:4,y:4},{x:0,y:4}],holes:[[{x:1,y:1},{x:1,y:2},{x:2,y:2},{x:2,y:1}]]}]};
 const b={id:'b',kind:'building',polygons:[{outer:[{x:10,y:0},{x:14,y:2},{x:12,y:6}],holes:[]}]};
 const plan={areas:[a,b]},before=JSON.stringify(plan),source=nwStampSource(plan,['a','b'],'copy');
 assert.deepEqual(source.anchor,{x:7,y:3});const s=nwStampSample(source,{x:27,y:13});
 assert(s.valid);assert.deepEqual([s.dx,s.dy],[20,10]);assert.deepEqual(s.areas[1].polygons[0].outer[0],{x:30,y:10});
 assert(!nwStampSample(source,source.anchor).valid);assert(nwStampSample(source,{x:108,y:3}).valid);assert(!nwStampSample(source,{x:200008,y:3}).valid);
 const mirror=nwStampSource(plan,['a','b'],'copy-mirror-x'),m=nwStampSample(mirror,{x:27,y:13});
 assert.deepEqual(m.areas[0].polygons[0].outer.at(-1),{x:34,y:10});assert.deepEqual(m.areas[0].polygons[0].holes[0].at(-1),{x:33,y:11});
 assert(nwStampSample(mirror,mirror.anchor).valid);assert.equal(JSON.stringify(plan),before);assert.equal(nwStampSource(plan,['missing'],'copy'),null);
});

test('territory clipboard and live stamp include region and settlement boundaries',()=>{
 const region={id:'r',kind:'region',geometry:{kind:'area',polygons:[{outer:[{x:0,y:0},{x:4,y:0},{x:4,y:4},{x:0,y:4}],holes:[]}]}};
 const settlement={...region,id:'s',kind:'settlement'};
 const view={session:'city',document:{project:{world:{entities:[region,settlement],relations:[]}}}};
 assert.equal(nwClipboardState(nwCaptureClipboard(view,['r','s']),view),'ready');
 const plan={areas:[region,settlement].map(e=>({id:e.id,kind:e.kind,polygons:e.geometry.polygons}))};
 const stamp=nwStampSample(nwStampSource(plan,['r','s'],'copy'),{x:22,y:2});
 assert(stamp.valid);assert.equal(stamp.areas.length,2);assert.deepEqual(stamp.areas[0].polygons[0].outer[0],{x:20,y:0});
});

test('Royal Engraver appends one ring to the chosen polygon without replacing existing geometry',()=>{
 const rect=(x,y,w)=>[{x,y},{x:x+w,y},{x:x+w,y:y+w},{x,y:y+w}];
 const polygons=[{outer:rect(0,0,20),holes:[rect(2,2,2).reverse()]},{outer:rect(30,0,20),holes:[]}],original=JSON.stringify(polygons),hole=rect(35,5,4);
 const appended=nwLandRingAddition(polygons,hole,'hole',1);assert.deepEqual(appended[0],polygons[0]);assert.deepEqual(appended[1].outer,polygons[1].outer);assert.deepEqual(appended[1].holes,[hole.slice().reverse()]);
 const part=rect(60,0,10).reverse(),more=nwLandRingAddition(appended,part,'outer');
 assert.deepEqual(more.slice(0,2),appended);assert.deepEqual(more[2],{outer:part.slice().reverse(),holes:[]});
 assert.equal(JSON.stringify(polygons),original);assert.throws(()=>nwLandRingAddition(polygons,hole,'hole',2));assert.throws(()=>nwLandRingAddition(polygons,[],'outer'));assert.throws(()=>nwLandRingAddition(polygons,[hole[0],hole[0],hole[1]],'hole',1));
});

test('Abolition of Eight: clipboard and stamp accept 16 roots and distant placement',()=>{
 const entities=Array.from({length:16},(_,i)=>({id:'area-'+i,kind:'parcel',geometry:{x:i}})),ids=entities.map(e=>e.id);
 const view={session:'city',document:{project:{world:{entities,relations:[]}}}};
 const clipboard=nwCaptureClipboard(view,ids);assert.equal(clipboard.ids.length,16);
 assert.equal(nwClipboardState(clipboard,view),'ready');
 const plan={areas:ids.map((id,i)=>({id,kind:'parcel',polygons:[{outer:[{x:i*4,y:0},{x:i*4+2,y:0},{x:i*4+2,y:2},{x:i*4,y:2}],holes:[]}]}))};
 const before=JSON.stringify(plan),stamp=nwStampSource(plan,ids,'copy'),sample=nwStampSample(stamp,{x:stamp.anchor.x,y:stamp.anchor.y+250});
 assert(sample.valid);assert.equal(sample.areas.length,16);assert.equal(JSON.stringify(plan),before);
});

async function compiledHistoryRuntime(freezePrototype=false){
 const current=import.meta.resolve('../src/native/preview-host.js')===import.meta.resolve('../src/native/engine/preview-host.js');
 let html=current&&!freezePrototype?await (await import('../scripts/development/native-playable.mjs')).buildPlayable():await buildNativePreview();
 if(freezePrototype){const {quickeningFreezeHtml}=await import('../scripts/development/royal-memory-baseline.mjs');html=quickeningFreezeHtml(html);}
 const script=html.match(/<script>([\s\S]*?)<\/script>/)[1],anchor='\nnwMountPreview();\n})();';
 assert.equal(script.split(anchor).length,2);
 // Execute the real concatenated script in the same JS realm. Replace only
 // DOM bootstrap with a private return;no helper implementation is replaced.
 return new vm.Script(script.replace(anchor,'\nreturn {pack:nwPackHistoryBytes,unpack:nwUnpackHistoryBytes,storage:nwHistoryStorage,meter:nwCreateStructureMeter,diagnostic:nwGetDiagnostic,freeze:nwHostFreeze,create:nwCreateEditorHost};\n})();')).runInThisContext();
}
test('compiled standalone history codec preserves module bytes,metering and branded refusal',async()=>{
 const bundle=await compiledHistoryRuntime(),source=await import('../src/native/world-history-bytes.js'),{nwCreateStructureMeter}=await import('../src/native/world-structure.js');
 const before=Uint8Array.from({length:32768},(_,i)=>i%256),after=before.slice();after[100]=17;after[20000]=19;
 const a=nwCreateStructureMeter(),b=bundle.meter(),expected=source.nwPackHistoryBytes(before,after,[],a),actual=bundle.pack(before,after,[],b);
 assert.deepEqual(b.snapshot(),a.snapshot(),'Standalone must use the byte comparator,not another module helper');
 for(const side of [0,1])assert.deepEqual(bundle.unpack(actual,side,bundle.meter()),source.nwUnpackHistoryBytes(expected,side,nwCreateStructureMeter()));
 assert.equal(bundle.storage([{packed:actual}],bundle.meter()).bytes,source.nwHistoryStorage([{packed:expected}],nwCreateStructureMeter()).bytes);
 assert.throws(()=>bundle.unpack({},0,bundle.meter()),e=>bundle.diagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT'&&e.message==='Invalid private history byte storage');
});
test('Quickening final pinned browser control compiles and retains exact codec output and storage',async()=>{
 const {quickeningHistoryReferenceHtml,quickeningOptionsReferenceHtml,quickeningUiHtml,quickeningHistoryReference}=await import('../scripts/development/royal-memory-baseline.mjs');
 const original=await buildNativePreview(),control=await quickeningHistoryReferenceHtml(quickeningOptionsReferenceHtml(quickeningUiHtml(original))),anchor='\nnwMountPreview();\n})();';
 const script=control.match(/<script>([\s\S]*?)<\/script>/)[1];assert.equal(script.split(anchor).length,2);
 const compiled=new vm.Script(script.replace(anchor,'\nreturn {pack:nwPackHistoryBytes,unpack:nwUnpackHistoryBytes,storage:nwHistoryStorage,meter:nwCreateStructureMeter};\n})();')).runInThisContext(),reference=await quickeningHistoryReference();
 const before=Uint8Array.from({length:16000},(_,i)=>i%251),after=before.slice();after[7000]^=13;
 const {nwCreateStructureMeter}=await import('../src/native/world-structure.js');
 const meter=compiled.meter(),pair=compiled.pack(before,after,[],meter),expectedMeter=nwCreateStructureMeter(),expected=reference.nwPackHistoryBytes(before,after,[],expectedMeter);
 assert.deepEqual(meter.snapshot(),expectedMeter.snapshot());for(const side of [0,1])assert.deepEqual(compiled.unpack(pair,side,compiled.meter()),side?after:before);
 assert.deepEqual(compiled.storage([{packed:pair}],compiled.meter()),reference.nwHistoryStorage([{packed:expected}],nwCreateStructureMeter()));
 await assert.rejects(()=>quickeningHistoryReferenceHtml('invalid'));assert.equal(await buildNativePreview(),original);
});
test('compiled standalone1024 copies match module Apply budgets and exact three-step history in both layouts',async()=>{
 const bundle=await compiledHistoryRuntime(),{nwCreateEditorHost}=await import('../src/native/preview-host.js'),{unitedCityFixture}=await import('../scripts/development/royal-connected-fixture.mjs');
 for(const columns of [1,4]){
  const input=unitedCityFixture(128,{columns,admission:'grid'}),products=[];
  for(const create of [nwCreateEditorHost,bundle.create]){
   let n=95000;const h=create({entropy:()=>String(++n).padStart(32,'0')});h.open(input.bytes);const rows=[],states=[h.view().document.project];
   for(const dx of [0,24,48]){const r=h.previewReplication({...input.requests.copy,dx:input.requests.copy.dx+dx});h.applyMove(r,r.effects.map(e=>e.id));assert(h.attemptWork().apply.success);rows.push({work:h.attemptWork(),history:h.history()});states.push(h.view().document.project);}
   const allocation=states.at(-1).world.allocation;for(let i=2;i>=0;i--)assert.deepEqual(h.undo().document.project,{...states[i],world:{...states[i].world,allocation}});
   for(let i=1;i<=3;i++)assert.deepEqual(h.redo().document.project,{...states[i],world:{...states[i].world,allocation}});
   products.push({rows,project:h.view().document.project,history:h.history()});
  }
  assert.deepEqual(products[1],products[0]);
 }
});

test('Royal Quickening UI observer is a bounded test-only derivative with unchanged original standalone',async()=>{
 const {quickeningUiHtml}=await import('../scripts/development/royal-memory-baseline.mjs'),original=await buildNativePreview(),observed=quickeningUiHtml(original);
 assert(!original.includes('__nwQuickeningUi'));assert(observed.includes('qUi.rows.length<256'));assert(observed.includes('nwQuickeningOriginalshow'));assert(observed.includes('nwQuickeningOriginalinspectSelection'));assert(observed.includes('nwQuickeningOriginalpaintScene'));
 new vm.Script(observed.match(/<script>([\s\S]*?)<\/script>/)[1]);assert.equal(await buildNativePreview(),original);assert.throws(()=>quickeningUiHtml('invalid'));
});

test('Royal Quickening detached freeze contender has no shallow-frozen shortcut or partial-walk trust',async()=>{
 const runtime=await compiledHistoryRuntime(true),child={nested:{value:1}},shallow=Object.freeze({child});assert(!Object.isFrozen(child));assert.equal(runtime.freeze(shallow),shallow);assert(Object.isFrozen(child.nested));
 let visits=0;const repeated=new Proxy({child:{value:2}},{ownKeys(target){visits++;return Reflect.ownKeys(target);}});runtime.freeze(repeated);const complete=visits;assert(complete>0);runtime.freeze(repeated);assert.equal(visits,complete);
 let fail=true;const interrupted=new Proxy({leaf:{value:3}},{ownKeys(target){if(fail)throw Error('incomplete walk');return Reflect.ownKeys(target);}}),root={interrupted};assert.throws(()=>runtime.freeze(root),/incomplete walk/);assert(!Object.isFrozen(root));fail=false;runtime.freeze(root);assert(Object.isFrozen(root.interrupted.leaf));
 const independent={child:{value:4}};assert(!Object.isFrozen(independent.child));runtime.freeze(independent);assert(Object.isFrozen(independent.child));
});

test('Quickening accepted options retain nodes while refreshing order,labels,removals and selection reset',async()=>{
 const source=await readNativeArtifact(new URL('../src/native/preview-app.js',import.meta.url),'utf8'),start=source.indexOf(' function syncAcceptedOptions(select,rows,keep=false){'),end=source.indexOf('\n function show(',start);assert(start>=0&&end>start);
 let created=0,moved=0,removed=0,textWrites=0;
 const doc={createElement(tag){assert.equal(tag,'option');created++;let text='',value=null;return {get value(){return value??text;},set value(next){value=next;},parent:null,get parentElement(){return this.parent;},get textContent(){return text;},set textContent(value){textWrites++;text=value;},remove(){const p=this.parent;p.children.splice(p.children.indexOf(this),1);this.parent=null;removed++;}};}};
 const select={children:[],value:'',replaceChildren(...nodes){for(const o of this.children)o.parent=null;this.children=nodes;for(const o of nodes)o.parent=this;},get lastElementChild(){return this.children.at(-1);},insertBefore(node,ref){if(node.parent){const p=node.parent;p.children.splice(p.children.indexOf(node),1);}const at=ref?this.children.indexOf(ref):this.children.length;assert(at>=0);this.children.splice(at,0,node);node.parent=this;moved++;}};
 const sync=new Function('doc','return ('+source.slice(start,end)+');')(doc),rows=[['','No selection'],['a','Building a'],['b','Junction b · 1, 2']];sync(select,rows);const [blank,a,b]=select.children;assert.equal(blank.value,'');
 const counts=[created,moved,removed,textWrites];select.value='b';sync(select,rows);assert.equal(select.value,'');assert.deepEqual([created,moved,removed,textWrites],counts);assert.deepEqual(select.children,[blank,a,b]);
 // A retained view can skip a redundant selection reset only when every
 // row still agrees. A changed label, reordering or removal must reconcile.
 select.selectedIndex=2;select.value='b';sync(select,rows,true);assert.equal(select.value,'b');
 assert.deepEqual([created,moved,removed,textWrites],counts);
 select.selectedIndex=-1;sync(select,rows,true);assert.equal(select.value,'');
 select.selectedIndex=2;select.value='b';sync(select,[rows[0],rows[1],['b','Junction b · 1, 3']],true);
 assert.equal(b.textContent,'Junction b · 1, 3');assert.equal(select.value,'');
 select.value='b';sync(select,[rows[0],rows[2],rows[1]],true);
 assert.deepEqual(select.children,[blank,b,a]);assert.equal(select.value,'');
 sync(select,rows);
 sync(select,[['','No selection'],['b','Junction b · 3, 4'],['c','Building c']]);assert.equal(select.children[1],b);assert.equal(b.textContent,'Junction b · 3, 4');assert.equal(a.parent,null);assert.equal(removed,1);assert.equal(created,4);
 sync(select,[['c','Building c'],['','No selection']]);assert.equal(select.children[1],blank);assert.deepEqual(select.children.map(o=>o.value),['c','']);sync(select,[]);assert.equal(select.children.length,0);sync(select,[['','No selection'],['z','New world']]);assert.deepEqual(select.children.map(o=>o.value),['','z']);
 // Deleting an interior copy must remove only that node,not move every
 // following survivor through the live HTMLCollection (the hosted Undo cost).
 const many=Array.from({length:1024},(_,i)=>[String(i),'Entity '+i]);sync(select,many);const retained=[...select.children],movesBefore=moved,removesBefore=removed;
 sync(select,many.filter((_,i)=>i!==1&&i!==513));assert.equal(moved,movesBefore);assert.equal(removed,removesBefore+2);assert.deepEqual(select.children,retained.filter((_,i)=>i!==1&&i!==513));
 // Same IDs in a replacement world still refresh labels and ordering.
 sync(select,[['1023','Renamed junction'],['0','Renamed building']]);assert.equal(select.children[0],retained[1023]);assert.equal(select.children[1],retained[0]);assert.equal(select.children[0].textContent,'Renamed junction');assert.equal(select.value,'');
 const {quickeningUiHtml,quickeningOptionsReferenceHtml}=await import('../scripts/development/royal-memory-baseline.mjs'),html=await buildNativePreview(),control=quickeningOptionsReferenceHtml(quickeningUiHtml(html));new vm.Script(control.match(/<script>([\s\S]*?)<\/script>/)[1]);assert.throws(()=>quickeningOptionsReferenceHtml('invalid'));assert.equal(await buildNativePreview(),html);
});

test('RS-11A active UI observer forwards queued hover and its full-rebuild control replaces picker reuse',async()=>{
 const {buildPlayable}=await import('../scripts/development/native-playable.mjs');
 const {quickeningUiHtml,quickeningOptionsReferenceHtml}=await import('../scripts/development/royal-memory-baseline.mjs');
 const html=await buildPlayable(),observed=quickeningUiHtml(html),rebuilt=quickeningOptionsReferenceHtml(observed);
 assert(observed.includes('function nwQuickeningOriginalpaintScene(navigating,queued,restoring){'));
 assert(observed.includes('function syncAcceptedOptions(select,rows,keep=false){'));
 assert(!rebuilt.includes('function syncAcceptedOptions(select,rows,keep=false){'));
 assert(rebuilt.includes("select.replaceChildren(...options);select.value='';"));
 new vm.Script(rebuilt.match(/<script>([\s\S]*?)<\/script>/)[1]);
 assert.throws(()=>quickeningUiHtml(html.replace('function paintScene(navigating,queued,restoring)','function paintScene(other)')));
 assert.throws(()=>quickeningOptionsReferenceHtml(observed.replace('if(keep&&select.selectedIndex>=0','if(false&&select.selectedIndex>=0')));
 assert.throws(()=>quickeningOptionsReferenceHtml(observed+' function syncAcceptedOptions(select,rows){}'));
});

test('compact browser snapshot witnesses compare every field,allocation and metadata and preserve failed evidence',async()=>{
 const {nwCreateSnapshotWitness}=await import('../scripts/development/native-browser-helpers.mjs');
 let state={revision:1,project:{world:{allocation:{highWater:3},entities:[{id:'same-id',geometry:{x:1,y:-0},metadata:{name:'authored',tags:['one','two']}}],relations:[]}}};
 const snapshot=()=>structuredClone(state),w=nwCreateSnapshotWitness(snapshot),original=snapshot();
 const retained=w.capture('initial',true);assert.deepEqual(retained.snapshot,original);assert.equal(retained.metrics.full,true);assert(retained.metrics.snapshotBytes>0);
 const small=w.unchanged('initial');assert.equal(small.exact,true);assert(!Object.hasOwn(small,'snapshot'));assert.deepEqual(state,original);
 for(const change of [s=>s.revision++,s=>s.project.world.entities[0].geometry.x++,s=>s.project.world.entities[0].geometry.y=0,s=>s.project.world.entities[0].metadata.name='changed',s=>s.project.world.entities[0].metadata.tags.reverse(),s=>s.project.world.entities[0].extra=undefined,s=>s.project.world.relations.push({id:'new'})]){
  state=structuredClone(original);change(state);assert.throws(()=>w.unchanged('initial'),/differs/);assert.deepEqual(w.failure().actual,state);assert.deepEqual(w.failure().expected,original);
 }
 state=structuredClone(original);state.project.world.allocation.highWater=9;state.revision=2;w.capture('allocated');
 assert.equal(w.project('initial','allocated').exact,true);assert.throws(()=>w.project('initial'),/differs/);
 state.project.world.entities[0].metadata.name='other world with same ID';assert.throws(()=>w.project('initial','allocated'),/differs/);
 assert.throws(()=>w.project('unknown'),/Unknown/);assert.throws(()=>w.project('initial','unknown'),/Unknown/);
 // Same values in a different object-key insertion order retain Node's
 // structural comparison semantics;array order and signed zero do not.
 state={project:original.project,revision:1};assert.equal(w.unchanged('initial').exact,true);
});

test('compact snapshot transport wrapper returns full records only at requested checkpoints and accounts for each call',async()=>{
 const {nwInstallSnapshotWitness}=await import('../scripts/development/native-browser-helpers.mjs');
 const prior=globalThis.window;let state={revision:1,project:{world:{allocation:{highWater:1},entities:[{id:'one',metadata:{text:'unchanged'}}]}}};
 try{
  globalThis.window={Mappo:{world:{getSnapshot:()=>structuredClone(state)}}};
  const page={evaluate:async(fn,arg)=>fn(arg)},w=await nwInstallSnapshotWitness(page),full=await w.capture('initial',true);
  assert.deepEqual(full,state);assert.equal((await w.unchanged('initial')).exact,true);assert.equal((await w.project('initial')).snapshot,undefined);
  assert.equal(w.rows.length,3);assert.equal(w.rows.filter(r=>r.full).length,1);assert(w.rows.every(r=>Number.isFinite(r.hostMs)&&r.hostMs>=0&&r.snapshotBytes>0));
  state.project.world.entities[0].metadata.text='mutated';await assert.rejects(()=>w.unchanged('initial'),/differs/);assert.equal(w.rows.length,3);assert.deepEqual(window.__nwSnapshotWitness.failure().actual,state);
 }finally{if(prior===undefined)delete globalThis.window;else globalThis.window=prior;}
});

test('Royal Acceleration numeric activation: compiled scalar cache is bounded,exact and discarded across nesting and failures',async()=>{
 const {buildNativePreview}=await import('../scripts/development/native-standalone.mjs'),html=await buildNativePreview(),script=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>')),anchor='\nnwMountPreview();\n})();';assert.equal(script.split(anchor).length,2);
 const runtime=new vm.Script(script.replace(anchor,'\nreturn {scope:nwWithGeometryNumbers,number:nwGeoDyadic,exact:nwGeoDyadicExact,active:()=>nwGeoNumbers,validate:nwValidateGeometry,relationships:nwValidateRelationships,meter:nwCreateStructureMeter,diagnostic:nwGetDiagnostic,create:nwCreateEditorHost};\n})();')).runInThisContext();
 assert.equal(runtime.active(),null);
 const values=[0,-0,Number.MIN_VALUE,-Number.MIN_VALUE,.01,.0001,Math.PI,-Math.PI,1+Number.EPSILON,1e-300,Number.MAX_VALUE,-Number.MAX_VALUE];
 runtime.scope(()=>{for(const n of values)assert.equal(runtime.number(n),runtime.exact(n));const size=runtime.active().size;for(const n of values)runtime.number(n);assert.equal(runtime.active().size,size);});assert.equal(runtime.active(),null);
 runtime.scope(()=>{for(let i=0;i<4096;i++)assert.equal(runtime.number(i+.125),runtime.exact(i+.125));assert.equal(runtime.active().size,2048);assert(!runtime.active().has(4095.125));const parent=runtime.active();runtime.scope(()=>{assert.notEqual(runtime.active(),parent);assert.equal(runtime.active().size,0);runtime.number(2);});assert.equal(runtime.active(),parent);});assert.equal(runtime.active(),null);
 const fault=new Error('scope interruption');assert.throws(()=>runtime.scope(()=>{runtime.number(1);runtime.scope(()=>{runtime.number(2);throw fault;});}),e=>e===fault);assert.equal(runtime.active(),null);
 let n=270000;const h=runtime.create({entropy:()=>String(++n).padStart(32,'0')});const project=h.generate({preset:'small',seed:42,name:'Numeric activation'}).document.project;
 for(const validate of [runtime.validate,runtime.relationships]){assert.throws(()=>validate(project,runtime.meter(1)),e=>runtime.diagnostic(e)?.code==='RESOURCE_EXHAUSTED');assert.equal(runtime.active(),null);validate(project,runtime.meter());assert.equal(runtime.active(),null);}
 assert(!html.includes('nwAccelerationNumbers'));assert(!html.includes('nwAccelerationEdgeFloor'));assert(!html.includes('if(r.length===4){'));
});

test('Cumulative browser witnesses explicitly release finished comparisons without weakening retained exact states',async()=>{
 const {nwCreateSnapshotWitness}=await import('../scripts/development/native-browser-helpers.mjs');let state={revision:1,project:{world:{entities:[{id:'a',x:1}],allocation:{highWater:1}}}};const w=nwCreateSnapshotWitness(()=>structuredClone(state));w.capture('before');state.revision++;state.project.world.entities[0].x=2;w.capture('after');assert.throws(()=>w.retain(['absent']));assert(w.project('after').exact);assert.deepEqual(w.retain(['after']),{retained:1});assert.throws(()=>w.project('before'));assert(w.project('after').exact);state.project.world.entities[0].x=3;assert.throws(()=>w.project('after'));assert(w.failure());
});

test('Packed long-session observations preserve signed zero, undefined, holes, metadata and the original exact comparison',async()=>{
 const {nwDecodeWitnessValue,nwCreatePackedSnapshotWitness,nwCreateSnapshotWitness}=await import('../scripts/development/native-browser-helpers.mjs');const sparse=[];sparse.length=3;sparse[1]=undefined;let state={revision:1,project:{world:{allocation:{highWater:3},entities:[{id:'a',geometry:{x:1,y:-0},metadata:{text:'courtyard 🌿',extra:undefined,tags:['one','two'],sparse,special:[NaN,Infinity,-Infinity]}}],relations:[]}}};const original=structuredClone(state),w=nwCreatePackedSnapshotWitness(()=>structuredClone(state),nwCreateSnapshotWitness);assert.deepEqual((await w.capture('before',true)).snapshot,original);
 const {gunzipSync}=await import('node:zlib');
 const wire=await w.capture('before','wire');
 assert.deepEqual(nwDecodeWitnessValue(JSON.parse(gunzipSync(Buffer.from(wire.wire,'base64')).toString('utf8'))),original);
 assert((await w.unchanged('before')).exact);
 for(const change of [s=>s.revision++,s=>s.project.world.entities[0].geometry.y=0,s=>delete s.project.world.entities[0].metadata.extra,s=>s.project.world.entities[0].metadata.tags.reverse(),s=>s.project.world.entities[0].metadata.text='changed',s=>s.project.world.entities[0].metadata.sparse[0]=undefined,s=>delete s.project.world.entities[0].metadata.sparse[1],s=>s.project.world.entities[0].metadata.special[0]=0,s=>s.project.world.relations.push({id:'new'})]){state=structuredClone(original);change(state);await assert.rejects(()=>w.unchanged('before'),/differs/);assert.deepEqual(w.failure().actual,state);assert.deepEqual(w.failure().expected,original);}
 state=structuredClone(original);state.project.world.allocation.highWater=9;state.revision=2;await w.capture('allocated');assert((await w.project('before','allocated')).exact);await assert.rejects(()=>w.project('before'),/differs/);assert.throws(()=>w.retain(['missing']));const retained=w.retain(['allocated']);assert.equal(retained.retained,1);assert(retained.storedBytes>0);assert((await w.unchanged('allocated')).exact);await assert.rejects(()=>w.project('before'),/Unknown/);
 const prior=globalThis.window;try{globalThis.window={Mappo:{world:{getSnapshot:()=>structuredClone(state)}}};const {nwInstallSnapshotWitness}=await import('../scripts/development/native-browser-helpers.mjs'),transport=await nwInstallSnapshotWitness({evaluate:async(fn,arg)=>fn(arg)},{packed:true});assert.deepEqual(await transport.capture('live',true),state);assert((await transport.unchanged('live')).exact);}finally{if(prior===undefined)delete globalThis.window;else globalThis.window=prior;}
});

import {nwSettlementEdgeHits} from '../src/native/preview-inspection.js';
import {nwCheckSettlementBoundary} from '../src/native/preview-settlement.js';

test('Settlement edge selection uses screen distance, honors filtering and preserves overlap cycling',()=>{
 const area={id:'s',kind:'settlement',polygons:[{outer:[{x:0,y:0},{x:40,y:0},{x:40,y:40},{x:0,y:40}],holes:[]}]};
 const hits=[{kind:'road',id:'r'},{kind:'settlement',id:'s'}];
 const pick=(zoom,allowed=['s'])=>nwSettlementEdgeHits({areas:[area]},{x:20,y:2},{zoom},new Set(allowed),hits);
 assert.deepEqual(pick(2).map(h=>h.id),['s','r']);
 assert.deepEqual(pick(3),hits);
 assert.deepEqual(pick(2,[]),hits);
 assert.equal(nwSettlementEdgeHits({areas:[area]},{x:20,y:-2},{zoom:2},new Set(['s']),[])[0].id,'s');
});

test('Settlement reshape retains an occupied home through its district and allows shared edges',()=>{
 const area=(id,kind,x,w)=>({id,kind,polygons:[{outer:[{x,y:0},{x:x+w,y:0},{x:x+w,y:10},{x,y:10}],holes:[]}]});
 const world={entities:['home','shed','other'].map(id=>({kind:'building',id,payload:{functionalClass:id==='shed'?'decorative':'access-required'}})),
  relations:[['home','district'],['district','s'],['shed','s'],['other','neighbor']].map(([sourceId,targetId])=>({kind:'admin-owner',sourceId,targetId}))};
 const before={areas:[area('s','settlement',0,20),area('neighbor','settlement',25,10),area('home','building',4,3),area('shed','building',10,1),area('other','building',13,2)]};
 const check=(x,w)=>nwCheckSettlementBoundary(world,before,{areas:[area('s','settlement',x,w)]},'s');
 check(0,25);
 check(6,12);
 assert.throws(()=>check(7,12),/functional building/);
 assert.throws(()=>check(0,26),/overlap/);
});

test('Settlement picking favors open interiors, keeps road access and gives borders a 12 px target',()=>{
 const s={kind:'settlement',id:'s'},terrain={kind:'terrainBand',id:'t'},region={kind:'region',id:'r'},road={kind:'road',id:'a'};
 const areas=[{...s,polygons:[{outer:[{x:0,y:0},{x:80,y:0},{x:80,y:80},{x:0,y:80}],holes:[]}]}];
 for(const zoom of [.55,1.55,3]){
  const pick=(pixels,hits)=>nwSettlementEdgeHits({areas},{x:40,y:pixels/zoom},{zoom},new Set(['s']),hits).map(h=>h.id);
  assert.deepEqual(pick(-11,[terrain]),['s','t']);
  assert.deepEqual(pick(-13,[terrain]),['t']);
  assert.deepEqual(pick(16,[terrain,region,s]),['r','s','t']);
  assert.deepEqual(pick(9,[road,region,s]),['a','r','s']);
  assert.deepEqual(pick(2,[region,s]),['r','s']);
  assert.deepEqual(pick(2,[road,region,s]),['a','r','s']);
  assert.deepEqual(pick(-9,[region]),['r','s']);
  assert.deepEqual(pick(-9,[road]),['a','s']);
 }
});

test('A direct roof hit wins over a nearby junction and settlement border at world fit',()=>{
 const s={id:'s',kind:'settlement'},j={id:'j',kind:'junction'},b={id:'b',kind:'building'};
 const areas=[{...s,polygons:[{outer:[{x:0,y:0},{x:80,y:0},{x:80,y:80},{x:0,y:80}],holes:[]}]}];
 const hits=nwSettlementEdgeHits({areas},{x:40,y:8},{zoom:.4},new Set(['s','j','b']),[j,b,s]);
 assert.deepEqual(hits,[b,s,j]);
});

test('At world fit a one-pixel roof tolerates rounding without bypassing filters or closer views',()=>{
 const roof={kind:'building',id:'house'},j={kind:'junction',id:'crossing'};
 const areas=[{...roof,polygons:[{outer:[{x:0,y:0},{x:3,y:0},{x:3,y:3},{x:0,y:3}],holes:[]}]}];
 const pick=(zoom,ids)=>nwSettlementEdgeHits({areas},{x:3.25,y:1},{zoom},new Set(ids),[j]);
 assert.deepEqual(pick(.4,['house']),[roof,j]);
 assert.deepEqual(pick(.4,[]),[j]);
 assert.deepEqual(pick(2,['house']),[j]);
});

// The legacy medium fixture supplies no Studio metadata. Give its
// original town and the optional eastern settlement a bounded draft.
function settlementDraft(host){
 // Exercise transfers in isolation on an unpopulated expansion budget.
 const towns=new Map(host.view().plan.areas.filter(e=>e.kind==='settlement').map((e,i)=>[e.id,i+1]));
 const links=new Map(host.view().document.project.world.relations.filter(r=>r.kind==='admin-owner').map(r=>[r.sourceId,r]));
 const members=new Map();
 for(const [id,r] of links){
  let owner=r.targetId;
  while(!towns.has(owner)&&links.has(owner))owner=links.get(owner).targetId;
  if(towns.has(owner))members.set(id,owner);
 }
 return {bytes:host.save(),plan:host.view().plan,ownership:{towns,links,members},
  recipe:{width:720,height:560,regionPlan:{streetSeed:42,density:{0:0}}},
  summary:{buildings:{},parcels:{},regionPlan:{centers:[{x:0,y:0},{x:165,y:15}]}}};
}

test('Studio vertex drag changes only the draft settlement and survives opening the resulting world',async()=>{
 const {nwStudioReshapeSettlement}=await import('../src/native/mountains.js');
 const {nwCreateEditorHost}=await import('../src/native/engine/preview-host.js');
 const editor=nwCreateEditorHost(),initial=editor.generate(opts),source=settlementDraft(editor);
 const border=initial.plan.areas.find(a=>a.kind==='settlement'),polygons=structuredClone(border.polygons);
 polygons[0].outer[0].x-=2;
 const edited=nwStudioReshapeSettlement(source,border.id,polygons);
 const world=bytes=>nwCreateEditorHost().open(bytes).document.project.world;
 const before=world(source.bytes),after=world(edited.bytes);
 const rest=w=>w.entities.filter(e=>e.id!==border.id);
 assert.deepEqual(rest(after),rest(before));
 assert.deepEqual(after.relations,before.relations);
 assert.deepEqual(after.entities.find(e=>e.id===border.id).geometry.polygons,polygons);
 assert.deepEqual(before.entities.find(e=>e.id===border.id).geometry.polygons,border.polygons);
 const invalid=structuredClone(polygons);
 invalid[0].outer[0]=invalid[0].outer[1];
 assert.throws(()=>nwStudioReshapeSettlement(edited,border.id,invalid));
 assert.deepEqual(world(edited.bytes),after);
});

test('Studio boundary crossings release buildings, restore districts and protect the last home',async()=>{
 const {nwStudioReshapeSettlement:reshape}=await import('../src/native/mountains.js');
 const {nwCreateEditorHost}=await import('../src/native/engine/preview-host.js');
 const h=nwCreateEditorHost(),view=h.generate(opts),draft=settlementDraft(h);
 const town=view.plan.areas.find(e=>e.kind==="settlement"),before=nwCreateEditorHost().open(draft.bytes).document.project.world;
 const clip=x=>town.polygons.map(p=>({...p,outer:p.outer.map(v=>({...v,x:Math.min(v.x,x)}))}));
 const read=d=>nwCreateEditorHost().open(d.bytes).document.project.world;
 const assignments=w=>new Map(w.relations.filter(r=>r.kind==='admin-owner').map(r=>[r.sourceId,r.targetId]));
 const trimmed=reshape(draft,town.id,clip(85)),after=read(trimmed);
 const lost=before.relations.filter(r=>!after.relations.some(q=>q.id===r.id));
 assert(lost.length>0);
 assert.deepEqual(trimmed.transfers,{joined:0,left:lost.length});
 assert(lost.every(r=>r.kind==='admin-owner'&&before.entities.some(e=>e.id===r.sourceId&&e.kind==='building')));
 assert.deepEqual(after.entities.filter(e=>e.id!==town.id),before.entities.filter(e=>e.id!==town.id));
 const restored=reshape(trimmed,town.id,town.polygons);
 assert.deepEqual(restored.transfers,{joined:lost.length,left:0});
 assert.deepEqual(assignments(read(restored)),assignments(before));
 assert.throws(()=>reshape(trimmed,town.id,clip(0)),/at least one.*functional building/);
 assert.deepEqual(read(trimmed),after);
});

test('Studio expansion takes in outlying buildings from another town without moving the parcel or district',async()=>{
 const {nwStudioReshapeSettlement:reshape}=await import('../src/native/mountains.js');
 const {nwCreateEditorHost}=await import('../src/native/engine/preview-host.js');
 const host=nwCreateEditorHost(),v=host.generate(opts);
 const town=v.plan.areas.find(a=>a.kind==='settlement');
 const apply=intent=>{
  const r=host.previewLand(intent);
  host.applyMove(r,r.effects.map(e=>e.id));
  return r.effects[0].id;
 };
 // Start with homes still assigned through a district beyond the first outline.
 apply({operation:'container-reshape',targetId:town.id,minX:-10,maxX:85,minY:-22,maxY:66});
 const id=apply({operation:'container-create',containerKind:'settlement',minX:154,maxX:180,minY:-22,maxY:66});
 const before=host.view(),old=before.plan.areas.find(a=>a.id===id).polygons;
 const next=old.map(p=>({...p,outer:p.outer.map(v=>v.x===154?{...v,x:85}:v)}));
 const edited=reshape(settlementDraft(host),id,next);
 const after=nwCreateEditorHost().open(edited.bytes).document.project.world;
 const links=after.relations.filter(r=>r.kind==='admin-owner'&&r.targetId===id);
 assert(links.length>0);
 assert.equal(links.length,edited.transfers.joined);
 const prior=new Map(before.document.project.world.relations.map(r=>[r.id,r]));
 for(const r of links){
  assert.deepEqual(r,{...prior.get(r.id),targetId:id});
  assert.equal(after.entities.find(e=>e.id===r.sourceId).kind,'building');
 }
 assert.throws(()=>reshape(edited,id,old),/at least one.*functional building/);
});

test('Studio insertion on the closing edge preserves ownership and corner removal updates it',async()=>{
 const {nwStudioReshapeSettlement:reshape}=await import('../src/native/mountains.js');
 const {nwCreateEditorHost}=await import('../src/native/engine/preview-host.js');
 const h=nwCreateEditorHost(),view=h.generate(opts),source=settlementDraft(h);
 const town=view.plan.areas.find(e=>e.kind==='settlement'),polygons=structuredClone(town.polygons);
 const outer=polygons[0].outer,first=outer[0],last=outer.at(-1);
 outer.push({x:(first.x+last.x)/2,y:(first.y+last.y)/2});
 const added=reshape(source,town.id,polygons);
 assert.deepEqual(added.transfers,{joined:0,left:0});
 const outline=draft=>nwCreateEditorHost().open(draft.bytes).plan.areas.find(e=>e.id===town.id).polygons;
 assert.deepEqual(outline(added),polygons);
 outer.pop();
 const restored=reshape(added,town.id,polygons);
 assert.deepEqual(outline(restored),town.polygons);
 outer.pop();
 const triangle=reshape(restored,town.id,polygons);
 assert(triangle.transfers.left>0);
 outer.pop();
 assert.throws(()=>reshape(triangle,town.id,polygons),/ring winding or area floor/);
 assert.equal(outline(triangle)[0].outer.length,3);
});

test('Studio settlement regeneration rebuilds local streets and homes only within the selected draft',async()=>{
 const {nwMountainWorld,nwStudioReshapeSettlement}=await import('../src/native/mountains.js');
 const {nwRegenerateSettlement}=await import('../src/native/studio-regenerate.js');
 const {nwEarthPreset}=await import('../src/native/earth.js');
 const {nwGeometryPointLocation}=await import('../src/native/engine/world-geometry.js');
 const {nwCreateStructureMeter}=await import('../src/native/engine/world-structure.js');
 const generate=count=>nwMountainWorld({...nwEarthPreset(),form:'flat',formatVersion:24,baseVersion:15,width:720,height:560,
  regionPlan:{count,pin:null,seed:42,locked:false,streetSeed:42,parcelSeed:42,buildingSeed:42,density:{0:35}}});
 for(const count of [1,2]){
  const original=generate(count),id=original.ownership.towns.keys().next().value;
  const outline=structuredClone(original.plan.areas.find(a=>a.id===id).polygons);
  outline[0].outer[0].x+=.2;
  const draft=nwStudioReshapeSettlement(original,id,outline),bytes=draft.bytes.slice();
  const before=JSON.parse(new TextDecoder().decode(bytes)).project.world;
  const r=nwRegenerateSettlement(draft,id,282);
  assert(r.homes>0&&r.streets>0);
  assert.deepEqual(draft.bytes,bytes);
  assert.deepEqual(draft.recipe,r.city.recipe);
  const oldIds=new Set(before.entities.map(e=>e.id)),after=new Map(r.world.entities.map(e=>[e.id,e]));
  const local=new Set(draft.streetGroups.get(1));
  assert([...local].some(key=>!after.has(key)));
  for(const e of before.entities){
   const owner=original.ownership.members.get(e.id);
   if(owner&&owner!==id||e.kind==='road'&&!local.has(e.id)||e.kind==='settlement')assert.deepEqual(after.get(e.id),e);
  }
  const inside=p=>nwGeometryPointLocation(p,outline,nwCreateStructureMeter())==='inside';
  for(const a of r.city.plan.areas)if(!oldIds.has(a.id)&&['parcel','building'].includes(a.kind))assert(a.polygons.every(p=>p.outer.every(inside)));
  for(const road of r.city.plan.roads)if(!oldIds.has(road.id))assert(road.points.every(inside));
  assert.throws(()=>nwRegenerateSettlement(draft,'missing',42),/populated settlement/);
  assert.deepEqual(draft.bytes,bytes);
 }
});

test('Studio forest outlines replant the draft immediately and commit independently of adjacent woods and settlements',async()=>{
 const {nwMountainWorld}=await import('../src/native/mountains.js');
 const {nwEarthPreset}=await import('../src/native/earth.js');
 const {nwForestOutline,nwForestPreview,nwCommitForests,nwForestDefaults}=await import('../src/native/wild-country.js');
 const city=nwMountainWorld({...nwEarthPreset(),form:'flat',formatVersion:28,wildBase:24,baseVersion:15,width:720,height:560,
  wild:{seed:42,cover:90,farms:0},regionPlan:{count:2,pin:null,seed:42,locked:false,streetSeed:42,parcelSeed:42,buildingSeed:42,density:{0:35}}});
 const [a,b]=city.wilderness.forestLayers.keys();
 const decode=c=>JSON.parse(new TextDecoder().decode(c.bytes));
 const original=decode(city);
 const grove=(doc,key)=>doc.scatter.sources.find(s=>s.key===key);
 const ground=(palette,key)=>palette.paintLayers.find(l=>l.key==='wild').operations.find(o=>o.key===city.wilderness.forestLayers.get(key));
 const edit=key=>{
  const polygons=structuredClone(grove(original,key).operations[0].shape.polygons);
  polygons[0].outer[0].x+=0.2;
  return polygons;
 };
 const pa=edit(a),pb=edit(b);
 assert.throws(()=>nwForestOutline(city,a,[{outer:[],holes:[]}]));
 const draft=nwForestOutline(nwForestOutline(city,a,pa),b,pb);
 assert.notDeepEqual(decode(draft),original);
 const outlined=structuredClone(original);
 for(const [key,shape] of [[a,pa],[b,pb]]){
  grove(outlined,key).operations[0].shape.polygons=ground(outlined.palette,key).shape.polygons=shape;
 }
 assert.deepEqual(decode(draft),outlined);
 assert.equal(draft.forestDrafts.size,0);
 assert.deepEqual(ground(nwForestPreview(draft).palette,a).shape.polygons,pa);
 const next=nwCommitForests(draft,a,37);
 assert.deepEqual([...next.forestDrafts.keys()],[]);
 assert.deepEqual(next.wilderness.instances.filter(t=>t.sourceKey!==a),draft.wilderness.instances.filter(t=>t.sourceKey!==a));
 assert.deepEqual(decode(city),original);
 const expected=structuredClone(outlined);
 grove(expected,a).seed=37;
 assert.deepEqual(decode(next),expected);
 assert.deepEqual(decode(nwCommitForests(next)),expected);
 const base=grove(original,a),settings={density:82,size:125,pine:100};
 // RGEO-27: settings preserve the original seed and other forest drafts.
 const live=nwCommitForests(draft,a,null,false,settings);
 assert.equal(grove(decode(live),a).seed,base.seed);
 assert.deepEqual([...live.forestDrafts.keys()],[]);
 assert.deepEqual(live.wilderness.instances.filter(i=>i.sourceKey!==a),draft.wilderness.instances.filter(i=>i.sourceKey!==a));
 const liveReset=nwCommitForests(live,a,null,false,nwForestDefaults(base));
 assert.deepEqual(grove(decode(liveReset),a),{...base,operations:grove(decode(live),a).operations});
 assert.deepEqual(decode(city),original);
 const mixed=nwCommitForests(draft,a,91,false,settings);
 const source=grove(decode(mixed),a);
 assert.equal(source.density,.82);
 assert(!source.variants.some(v=>v.key==='oak'));
 const pine=source.variants.find(v=>v.key==='pine');
 assert.deepEqual(pine.rotationDegrees,{min:0,max:0});
 assert.equal(pine.scale.max,Math.min(4,base.variants.find(v=>v.key==='pine').scale.max*125/100));
 assert.deepEqual([...mixed.forestDrafts.keys()],[]);
 assert.deepEqual(grove(decode(mixed),b),grove(outlined,b));
 assert.deepEqual(mixed.wilderness.instances.filter(t=>t.sourceKey!==a),draft.wilderness.instances.filter(t=>t.sourceKey!==a));
 const repeated=nwCommitForests(mixed,a,92,false,settings);
 assert.deepEqual(grove(decode(repeated),a).variants,source.variants);
 const empty=nwCommitForests(repeated,a,93,false,{density:0,size:50,pine:0});
 assert(!empty.wilderness.instances.some(t=>t.sourceKey===a));
 assert(!grove(decode(empty),a).variants.some(v=>v.key==='pine'));
 const reset=nwCommitForests(empty,a,94,false,nwForestDefaults(base));
 assert.deepEqual(grove(decode(reset),a),{...base,seed:94,operations:source.operations});
 assert.throws(()=>nwCommitForests(draft,a,95,false,{...settings,size:151}),/Invalid forest settings/);
 const {nwCreateEditorHost}=await import('../src/native/engine/preview-host.js');
 const host=nwCreateEditorHost();
 host.open(mixed.bytes);
 assert.deepEqual(grove(nwCreateEditorHost().open(host.save()).document,a),source);
});

test('Studio camera uses selection as an initial view and keeps world zoom and pan independent',async t=>{
 const {nwStudioCamera}=await import('../src/native/studio-controls.js');
 const canvas={width:1600,height:1200,clientWidth:800,clientHeight:600,
  addEventListener(){},setPointerCapture(){},hasPointerCapture(){return true;}};
 const buttons={},world={x:0,y:0,zoom:1};
 let target,view,frame;
 function paint(){view={...world};camera.apply(view,target);}
 const camera=nwStudioCamera({canvas,row:()=>({}),button:(_,id,label,click)=>{
  buttons[id]=click;return {setAttribute(){}};
 },paint});
 const prior=globalThis.requestAnimationFrame;
 globalThis.requestAnimationFrame=fn=>{frame=fn;return 1;};
 t.after(()=>{if(prior===undefined)delete globalThis.requestAnimationFrame;else globalThis.requestAnimationFrame=prior;});
 for(target of [{x:200,y:-80,zoom:5},{x:-450,y:380,zoom:40}]){
  camera.reset();paint();assert.deepEqual(view,target);
  for(let i=0;i<24;i++)buttons['earth-out']();
  frame();assert.ok(view.zoom<world.zoom);
  const before=view;
  canvas.onpointerdown({button:0,clientX:0,clientY:0});
  canvas.onpointermove({clientX:50,clientY:25});frame();
  assert.ok(Math.abs((before.x-view.x)*view.zoom-100)<1e-6);
  assert.ok(Math.abs((view.y-before.y)*view.zoom-50)<1e-6);
  buttons['earth-fit']();paint();assert.deepEqual(view,world);
  for(let i=0;i<20;i++)buttons['earth-in']();
  frame();assert.ok(view.zoom>target.zoom);
 }
});

test('Studio progress yields before work, blocks stale results and finishes only after drawing',async t=>{
 const {nwStudioProgress,nwFinishStudioSteps}=await import('../src/native/studio-progress.js');
 const nodes=new Map(),frames=[];
 const make=(parent,tag,id)=>{
  const node={id,attrs:{},style:{},classList:{toggle(){}},
   setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];}};
  if(id)nodes.set(id,node);
  return node;
 };
 const prior=globalThis.requestAnimationFrame;
 globalThis.requestAnimationFrame=fn=>frames.push(fn);
 const stage=make(),track=()=>nodes.get('earth-progress-track').attrs['aria-valuenow'];
 let cancel,aborts=0,work=0;
 const progress=nwStudioProgress(stage,make,(box,id,label,fn)=>{cancel=fn;return make(box,'button',id);},()=>aborts++);
 t.after(()=>{progress.clear();if(prior)globalThis.requestAnimationFrame=prior;else delete globalThis.requestAnimationFrame;});
 function* build(){
  yield [15,'Surveying'];work++;
  yield [80,'Drawing'];work++;
  return 'complete';
 }
 const old=progress.start('World');
 const first=old.run(build());
 assert.equal(work,0);assert.equal(track(),'15');
 const next=progress.start('Replacement');
 frames.shift()();await assert.rejects(first,/Superseded/);
 assert.equal(work,0);assert.equal(track(),undefined);assert.equal(stage.attrs['aria-busy'],'true');
 const pending=next.run(build());
 cancel();frames.shift()();await assert.rejects(pending,/Superseded/);
 assert.equal(aborts,1);assert.equal(work,0);assert.equal(stage.attrs['aria-busy'],undefined);
 const final=progress.start('Local',true);
 const active=final.run(build());
 frames.shift()();await new Promise(resolve=>setTimeout(resolve,25));
 assert.equal(track(),'80');assert.equal(work,1);
 frames.shift()();assert.equal(await active,'complete');
 assert.equal(track(),'80');final.finish('Ready');assert.equal(track(),'100');
 assert.equal(nwFinishStudioSteps(build()),'complete');assert.equal(work,4);
});

test('Studio survey reopens a transferred terrain from its own archive and preserves the survey grid',async()=>{
 const {nwMountainWorld}=await import('../src/native/mountains.js');
 const {nwEarthPreset}=await import('../src/native/earth.js');
 const {nwRestoreStudioSurvey}=await import('../src/native/generation-foundation.js');
 const {nwGreatSurvey}=await import('../src/native/great-survey.js');
 const terrain=nwMountainWorld({...nwEarthPreset(),width:360,height:280,form:'flat'});
 const copy=structuredClone(terrain);
 assert.throws(()=>nwGreatSurvey(copy),/Generate terrain/);
 assert.equal(nwRestoreStudioSurvey(copy),copy);
 const expected=nwGreatSurvey(terrain);
 const restored=nwGreatSurvey(copy);
 assert.deepEqual(restored,expected);
 assert.notEqual(restored,expected);
 assert.equal(nwGreatSurvey({...copy}),restored);
 const site=restored.sites.find(Boolean);
 assert.throws(()=>{site.score=0;},TypeError);
 assert.throws(()=>{restored.sites.reverse();},TypeError);
 assert.throws(()=>{restored.size=1;},TypeError);
 const smaller=nwGreatSurvey({...copy,recipe:{...copy.recipe,width:240}});
 assert.ok(smaller.cols<restored.cols);
 assert.notEqual(nwGreatSurvey(copy),restored);
 assert.deepEqual(nwGreatSurvey(nwRestoreStudioSurvey(copy)),expected);
 const broken=structuredClone(terrain);broken.bytes=new Uint8Array();
 assert.throws(()=>nwGreatSurvey(nwRestoreStudioSurvey(broken)));
});

test('RV2 settlement retries keep occupied frontage and rural sites independent',async()=>{
 const {nwEarthPreset}=await import('../src/native/earth.js');
 const {nwMountainWorld}=await import('../src/native/mountains.js');
 const {NW_ARCHITECT_DEFAULTS}=await import('../src/native/architecture-rules.js');
 const {nwCreateEditorHost}=await import('../src/native/engine/preview-host.js');
 // Low occupancy must retain the same full-size network, including the
 // core attempts, rural approaches and the previous density's households.
 for(const [town,seed,density,cores,counts,rural] of [
  ['living',42,40,3,[22,20,9],2],['auto',55,0,2,[1,1,1],2]
 ]){
  const build=level=>nwMountainWorld({...nwEarthPreset(),form:'flat',width:720,height:560,
   formatVersion:27,stage:25,baseVersion:15,regionPlan:{town,count:3,pin:null,seed,locked:false,
    streetSeed:seed,parcelSeed:seed,buildingSeed:seed,density:{0:level},
    architecture:{...NW_ARCHITECT_DEFAULTS,labels:true,share:35}}});
  const city=build(density),full=build(100),result=city.summary;
  assert.equal(result.towns.cores.length,cores);
  assert.equal(result.towns.fallback.length,3-cores);
  assert.deepEqual(result.buildings.counts,counts);
  assert.equal(result.buildings.rural,rural);
  assert.equal(result.parcels.count,result.buildings.count);
  const roads=c=>c.plan.roads.map(r=>[r.width,r.points]);
  const boundaries=c=>c.plan.areas.filter(a=>a.kind==='settlement').map(a=>a.polygons);
  const homes=(c,i)=>JSON.parse(new TextDecoder().decode(c.bytes)).project.world.entities
   .filter(e=>e.kind==='building'&&e.payload.functionalClass==='access-required'&&
    c.ownership.towns.get(c.ownership.members.get(e.id))===i).map(e=>e.geometry.transform);
  assert.deepEqual(roads(city),roads(full));
  assert.deepEqual(boundaries(city),boundaries(full));
  assert.deepEqual(homes(city),homes(full));
  const quarter=build(25);
  for(const [i,n] of full.summary.buildings.counts.entries()){
   const available=homes(full,i+1),chosen=homes(quarter,i+1);
   assert.equal(chosen.length,Math.max(1,Math.round(n/4)));
   for(const h of chosen)assert(available.some(q=>q.x===h.x&&q.y===h.y));
   if(chosen.length>=10)for(const axis of ['x','y']){
    const span=points=>Math.max(...points.map(q=>q[axis]))-Math.min(...points.map(q=>q[axis]));
    assert(span(chosen)>=.75*span(available),'quarter density must reach both sides of the settlement');
   }
  }
  const reopened=nwCreateEditorHost().open(city.bytes);
  assert.deepEqual(reopened.plan.roads,city.plan.roads);
  assert.deepEqual(reopened.plan.areas,city.plan.areas);
 }
});

test('RGEO-24A | local type, lot cap and density are independent and keep the original draft intact',async()=>{
 const {nwMountainWorld}=await import('../src/native/mountains.js');
 const {nwRegenerateSettlement}=await import('../src/native/studio-regenerate.js');
 const {nwEarthPreset}=await import('../src/native/earth.js');
 const {NW_ARCHITECT_DEFAULTS}=await import('../src/native/architecture-rules.js');
 const {rv2Recipe}=await import('../scripts/development/rv2-recipes.mjs');
 const {nwCreateEditorHost}=await import('../src/native/engine/preview-host.js');
 const original=nwMountainWorld(rv2Recipe('small',nwEarthPreset,NW_ARCHITECT_DEFAULTS));
 const id=original.ownership.towns.keys().next().value,bytes=original.bytes.slice();
 const base={type:'hamlet',name:'Fox Hollow',limit:8,density:100,roads:50,farms:50,commerce:50,wealth:50};
 const run=overrides=>nwRegenerateSettlement(original,id,282,false,{...base,...overrides});
 const farm=run({}),city=run({type:'city'}),sparse=run({density:0});
 assert.equal(farm.homes,8);
 assert.equal(city.homes,farm.homes);
 assert.equal(city.streets,farm.streets);
 assert.equal(sparse.homes,1);
 assert.notDeepEqual(city.city.summary.buildings.civilization,farm.city.summary.buildings.civilization);
 assert.deepEqual(farm.city.settlementSettings.get(id),base);
 assert.equal(original.settlementSettings,undefined);
 assert.deepEqual(original.bytes,bytes);
 assert.deepEqual(farm.city.recipe,original.recipe);
 const {document}=nwCreateEditorHost().open(farm.city.bytes);
 assert.deepEqual(document.project.world.entities.find(e=>e.id===id).geometry.polygons,
  original.plan.areas.find(a=>a.id===id).polygons);
 assert.throws(()=>run({roads:101}),/Invalid settlement setting/);
 const change=(draft,density)=>nwRegenerateSettlement(draft,id,999,false,
  {...base,type:'auto',limit:0,density},true);
 const low=change(original,25),medium=change(low.city,50),restored=change(medium.city,100);
 assert(low.densityOnly&&medium.densityOnly&&restored.densityOnly);
 assert.deepEqual(low.city.plan.roads,original.plan.roads);
 assert.deepEqual(restored.city.plan.areas,original.plan.areas);
 const ids=c=>c.plan.areas.filter(a=>a.kind==='building').map(a=>a.id);
 assert(ids(low.city).every(key=>ids(medium.city).includes(key)));
 assert(medium.homes>low.homes);
 // RGEO-26: occupancy and name edits must not start a new street plan.
 const edit=(source,values)=>nwRegenerateSettlement(source,id,123,false,{...base,type:'auto',...values},true);
 const capped=edit(original,{limit:3});
 assert.equal(capped.homes,3);
 assert.deepEqual(capped.city.plan.roads,original.plan.roads);
 assert.deepEqual(edit(capped.city,{limit:0}).city.plan.areas,original.plan.areas);
 const renamed=edit(original,{limit:0,name:'Wild Hollow'});
 assert.deepEqual(renamed.city.bytes,original.bytes);
 assert.equal(renamed.city.settlementSettings.get(id).name,'Wild Hollow');
 assert.throws(()=>edit(original,{limit:301}),/Invalid settlement setting/);
 assert.throws(()=>edit(original,{name:'x'.repeat(49)}),/Invalid settlement profile/);
 assert.deepEqual(original.bytes,bytes);
});

import {nwLayerState,NW_ADMIN_LAYERS} from '../src/native/preview-administration.js';
test('RI-07A | isolation restores hidden layers and keeps locked geometry visible but unselectable',()=>{
 const state=nwLayerState(),{plan,document}=host().generate(opts);
 state.change('hide','parcel');
 state.change('lock','building');
 const buildings=plan.areas.filter(a=>a.kind==='building');
 assert(buildings.length);
 assert.equal(nwAdminFilter(document.project,state.excluded,'building').size,0);
 assert.deepEqual(nwAdminLayerPlan(plan,state.hidden).areas.filter(a=>a.kind==='building'),buildings);
 state.change('isolate','parcel');
 assert(!state.hidden.has('parcel'));
 assert(state.hidden.has('building'));
 state.change('isolate','building');
 assert.deepEqual(nwAdminLayerPlan(plan,state.hidden).areas,buildings);
 assert.equal(nwAdminLayerPlan(plan,state.hidden).roads.length,0);
 assert.equal(nwAdminBulk(document.project,state.excluded,'auto','all',[]).length,0);
 state.change('restore');
 assert.deepEqual([...state.hidden],['parcel']);
 assert.deepEqual(state.excluded,new Set(['parcel','building']));
 state.change('showAll');assert.equal(state.hidden.size,0);
 assert(state.excluded.has('building'));
 state.change('unlockAll');assert.equal(state.excluded.size,0);
});
test('RI-07A | all native layers support isolation, switching and reset',()=>{
 const state=nwLayerState();
 for(const k of NW_ADMIN_LAYERS){
  state.change('lock',k);state.change('isolate',k);
  assert.deepEqual(NW_ADMIN_LAYERS.filter(name=>!state.hidden.has(name)),[k]);
  state.change('isolate',k);assert.equal(state.hidden.size,0);
 }
 assert.equal(state.locked.size,NW_ADMIN_LAYERS.length);
 state.change('hide','building');state.change('isolate','road');state.change('reset');
 assert.equal(state.solo,null);assert.equal(state.excluded.size,0);assert.equal(state.locked.size,0);
});
