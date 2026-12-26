// Isolate the native elevation painter with no later countryside or road
// material callbacks. Compare measured RGBA and preparation results per build.
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {createCanvas} = require('@napi-rs/canvas');
const digest = v => createHash('sha256').update(v).digest('hex');
const time = '2026-12-24T00:00:00.000Z';
const W=480, H=320;
const cameras=[{x:25,y:0,zoom:3},{x:55,y:10,zoom:1.4}];
const at=(x,y=0)=>({x,y});
function commit(h,r){ h.applyMove(r,r.effects.map(e=>e.id)); }
function host(api){ return api.nwCreateEditorHost({now:()=>time}); }
function fixture(api,namespace) {
  const doc={format:'mappo-project',formatVersion:1,documentId:'d:'+'c'.repeat(32),appVersion:'0.4.0-dev',
    createdAt:time,savedAt:time,project:api.nwEmptyProject('a'.repeat(32),namespace,'Twin terraces')};
  const h=host(api);
  h.open(new TextEncoder().encode(JSON.stringify(doc)));
  const id=n=>'e:'+namespace+':'+n;
  function create(offset,parentId,deltaMm) {
    const y=60-offset,x=150-offset;
    const q={operation:'terrain-create',name:'Terrace '+offset,parentId,deltaMm,
      polygons:[{outer:[at(offset,-y),at(x,-y),at(x,y),at(offset,y)],holes:[]}]};
    commit(h,h.previewLand(q));
  }
  create(0,null,3000);
  create(30,id(1),5000);
  commit(h,h.previewRoad({operation:'road-draw',width:5,nodes:[at(-40),at(90)]}));
  assert.deepEqual(h.view().plan.roads.map(r=>r.riseMm),[3000,5000]);
  return {h,outer:id(1),inner:id(2)};
}
function pixels(ctx){ return digest(ctx.getImageData(0,0,W,H).data); }
function draw(api,h,camera,mode,record) {
  const {document:{project,canvas},plan}=h.view();
  const ctx=createCanvas(W,H).getContext('2d');
  api.nwDrawNative(ctx,plan,camera,W,H,null,null,null,null,null,project.world.entities,
                   null,null,null,null,null,false,mode,false,api.nwCanvasContext(canvas,project));
  const result=pixels(ctx);
  if(record)record(result,ctx.canvas.toBuffer('image/png'));
  return result;
}
function finishes(api,record) {
  const {h,inner,outer}=fixture(api,'d'.repeat(32)),results=[];
  const original=h.view().document.project;
  for (const texture of ['gold','sandstone','highlands']) for (const weathering of [0,30,100]) {
    const settings={texture,weathering};
    const state=api.mountainCanvas(h.view(),inner,settings);
    commit(h,h.previewCanvasAppearance({text:JSON.stringify(state),expectedRevision:h.view().revision}));
    assert.deepEqual(h.view().document.project,original);
    // Editing the upper shelf must target the mountain root, then persist.
    const bytes=h.save(),other=host(api);
    other.open(bytes);
    for (const target of [outer,inner]) {
      assert.deepEqual(api.mountainFor(other.view(),target),{root:outer,...settings});
    }
    const rgba=cameras.map(camera=>draw(api,h,camera,'relief',record));
    assert.deepEqual(cameras.map(camera=>draw(api,other,camera,'relief')),rgba);
    assert.deepEqual(h.save(),bytes);
    results.push({...settings,rgba,savedSha256:digest(bytes)});
  }
  for (let i=0;i<cameras.length;i++) assert.equal(new Set(results.map(row=>row.rgba[i])).size,9);
  return results;
}
function slopes(api) {
  // The editor's research terrain is keyed to this exact namespace. Exercise
  // its full clipped mesh, shaded roads and contour layer in a separate world.
  const {h,outer}=fixture(api,'f6b0abcd7d2d323c3ab79bdba9dda909');
  const results=[];
  for (const slopePercent of [100,85,60,100]) {
    if (results.length) commit(h,h.previewLand({operation:'terrain-slope',targetId:outer,slopePercent}));
    const before=h.view(),plan=before.plan;
    const field=api.rel10dSurface(plan.areas);
    assert(field);
    const share=api.wallShare(outer);
    const shoulder=api.worldShoulder(plan.areas.find(a=>a.id===outer));
    assert.equal(share,Math.max(0,(slopePercent-70)/30));
    if (slopePercent!==100) {
      assert.equal(shoulder.amount,3*(1-share));
      assert(shoulder.at(-1,0)>0 && shoulder.at(-1,0)<shoulder.amount);
      assert.equal(shoulder.at(-40,0),0);
    } else assert.equal(shoulder,null);
    const samples=[-40,-5,-1,0,1,15,29,30,31,90].map(x=>{
      const {height,other}=field.model.sample(x,0);
      assert(Number.isFinite(height));
      return {x,height,other};
    });
    const drape=api.groundRoads(field,plan.roads,plan.junctions,api.wallShare);
    assert.equal(drape,api.groundRoads(field,plan.roads,plan.junctions,api.wallShare));
    const ribbons=plan.roads.map(r=>{
      const {ramp,segments,profile}=drape.records.get(r.id);
      assert(ramp && segments.length);
      assert(profile.stats.grade>0 && profile.stats.peak<=25);
      const first=r.points[0],end=r.points.at(-1);
      const low=drape.at(first),high=drape.at(end);
      assert.equal(Math.round((high-low)*1000),profile.stats.riseMm);
      assert.equal(profile.height(0),low);
      assert.equal(profile.height(profile.run),high);
      return {stats:profile.stats,low,high,mid:profile.height(profile.run/2),
        heights:segments.map(seg=>digest(new Uint8Array(seg.heights.buffer)))};
    });
    assert.equal(ribbons.length,slopePercent<=70?1:2);
    if (ribbons.length===2) assert.equal(ribbons[0].high,ribbons[1].low);
    const camera=cameras[0],xy=p=>({x:W/2+(p.x-camera.x)*camera.zoom,y:H/2-(p.y-camera.y)*camera.zoom});
    const ctx=createCanvas(W,H).getContext('2d'),empty=pixels(ctx);
    for (const row of drape.records.values()) {
      for (const s of row.segments) api.shadeRoad(ctx,s,xy,camera.zoom);
    }
    const shading=pixels(ctx);
    assert.notEqual(shading,empty);
    const relief=draw(api,h,camera,'relief'),elevation=draw(api,h,camera,'elevation');
    assert.notEqual(relief,elevation);
    assert.equal(h.view(),before);
    results.push({slopePercent,share,samples,ribbons,shading,relief,elevation});
  }
  assert.equal(new Set(results.map(r=>r.elevation)).size,3);
  assert.equal(new Set(results.map(r=>r.relief)).size,3);
  assert.notEqual(results[0].shading,results[2].shading);
  assert.deepEqual(results[3],results[0]);
  return results;
}
module.exports=function run(api,fixtureDir,peerApi,record){
  return {viewport:[W,H],cameras,finishes:finishes(api,record),slopes:slopes(api)};
};
module.exports.names=['nwCreateEditorHost','nwEmptyProject','nwDrawNative','mountainFor',
  'mountainCanvas','nwCanvasContext','worldShoulder','rel10dSurface','groundRoads','wallShare','shadeRoad'];
