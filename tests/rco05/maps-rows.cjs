// Compare independently opened maps, including all rendered item identities
// and saved overrides. The only volatile document member is savedAt.
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {isDeepStrictEqual:equal}=require('node:util');
const {base,sha,opened}=require('../rco01/common.cjs');
const digest=value=>sha(JSON.stringify(value));
const withoutTime=({savedAt,...rest})=>rest;
const trails='Old-Trails-RDA-15A.mappo.json';

function open(api,bytes){
  const host=api.nwCreateEditorHost();
  host.open(new Uint8Array(bytes));
  return host;
}
function state(api,host){
  const view=host.view(),scene=api.nwPngScene(view);
  const {plan,project,scatter:source,palette,appearance}=scene;
  const scatter=api.nwScatterPresentation(source,project,palette).instances;
  const frame=api.yardModel(plan,project,source,scatter,appearance);
  assert.strictEqual(api.yardModel(plan,project,source,scatter,appearance),frame,'Per-plan cache');
  const lots=[...frame.lots].filter(([id])=>id!==api.freeYard);
  const free=frame.lots.get(api.freeYard).rows;
  const handmade=appearance?.decorations??[];
  const objects=(appearance?.objects??[]).filter(x=>x.settings.yard);
  const overrides=new Map(objects.map(x=>[x.targetId,x.settings.yard]));
  assert.equal(objects.length,overrides.size);
  assert.deepEqual(free.slice(0,handmade.length),handmade);
  if(appearance?.landscapeEdited)assert.deepEqual(free,handmade,'Explicit free state');
  assert.deepEqual(lots.map(([id])=>id),plan.areas.filter(o=>o.kind==='parcel'&&o.polygons[0]?.outer.length).map(o=>o.id));
  let parcel=0,savedParcel=0;
  for(const [id,lot] of lots){
    assert.equal(!!lot.saved,overrides.has(id),id);
    if(lot.saved){
      assert.deepEqual(lot.rows,overrides.get(id),id+' saved yard');
      savedParcel+=lot.rows.length;
    }
    parcel+=lot.rows.length;
  }
  const seen=new Set(),kinds={};
  for(const item of frame.items){
    const owner=frame.lots.get(item.parcelId),key=item.parcelId+'/'+item.index;
    assert.strictEqual(owner.rows[item.index],item.r,'Wrong saved index '+key);
    assert(!seen.has(key),'Repeated index '+key);
    seen.add(key);
    const tag=api.placementTags[item.r.kind];
    assert(tag,'Unknown decoration '+item.r.kind);
    if(item.parcelId===api.freeYard?item.index>=handmade.length:!owner.saved){
      assert.notEqual(tag.mode,'manual','Automatically placed manual-only kind');
    }
    kinds[item.r.kind]=(kinds[item.r.kind]??0)+1;
  }
  assert.equal(seen.size,parcel+free.length);
  const woods=api.nwWoodSets.get(scatter);
  assert.equal(frame.woodKey,woods?.key,'Frame woodland context');
  const radii=scatter.map(t=>[t.radius,...[0,40,100].map(level=>api.r20CrownRadius(t,project,level))]);
  for(const [radius,zero,low,full] of radii){
    assert.equal(radius,zero);
    assert(full>0&&full<=low&&low<=radius);
  }
  const save=host.save();
  const saved=withoutTime(JSON.parse(Buffer.from(save).toString('utf8')));
  const doc=withoutTime(view.document);
  assert.deepEqual(doc,saved,'Save omitted a member of the accepted document');
  const values={free,lots:lots.map(([id,o])=>[id,o.rows]),scatter,items:frame.items,doc,plan:view.plan,saved};
  const extra={owners:lots.map(([id,o])=>[id,o.anchor,!!o.saved]),radii,
    survey:api.yardSurveyKey(plan,project,scatter,appearance),woodKey:woods?.key??null};
  const counts={owners:lots.length,parcel,free:free.length,savedFree:handmade.length,savedParcel,items:frame.items.length,
    scatter:scatter.length,tapered:radii.filter(([r,,,t])=>t<r).length,woodlandPlots:woods?.plots.size??0,
    cleared:!!appearance?.landscapeEdited,groundDetail:appearance?.groundDetail??null,
    groundCoverage:appearance?.groundCoverage??null,density:appearance?.decorationDensity??null};
  return {values,extra,counts,kinds,save};
}
function compare(a,b,label,reopened=false){
  for(const domain of ['values','extra','counts','kinds']){
    for(const [key,left] of Object.entries(a[domain])){
      const right=b[domain][key];
      if(equal(left,right))continue;
      // Saving canonicalizes object property order. Check the full decoded
      // cache inputs across save/reload, and require exact serialized key
      // agreement between implementations on each side of serialization.
      if(reopened&&(key==='survey'||key==='woodKey')){
        const decode=value=>value==null?value:JSON.parse(value);
        assert.deepEqual([].concat(left).map(decode),[].concat(right).map(decode),label+' cache inputs');
        continue;
      }
      if(Array.isArray(left)){
        const i=left.findIndex((value,i)=>!equal(value,right[i]));
        assert.fail(label+' '+key+' at '+(i===-1?left.length:i)+' of '+left.length+'/'+right.length);
      }
      assert.fail(label+' '+key+' differs');
    }
  }
}
function edit(api,other,data,initial){
  const host=open(api,data);
  const rows=initial.values.free;
  assert(!initial.counts.cleared&&!initial.counts.savedFree);
  const groups=rows.filter(r=>r.kind==='scree');
  assert.equal(groups.length,10);
  assert.equal(rows.length,1271);
  assert.equal(rows.filter(r=>r.kind==='riverstone').length,3);
  const parents=rows.filter(r=>r.kind==='outcrop');
  assert.equal(parents.length,64);
  const radius=r=>Math.hypot(...api.lifeSizes[r.kind])*r.scale/2+.14;
  const companions=groups.map(record=>{
    const group=rows.indexOf(record);
    const parent=parents.find(p=>{
      const gap=Math.hypot(p.x-record.x,p.y-record.y)-radius(p)-radius(record);
      return p.variant===record.variant&&gap>.29&&gap<.85;
    });
    assert(parent&&rows.indexOf(parent)<group,'No clear earlier parent');
    return {group,parent:rows.indexOf(parent),kind:record.kind,x:record.x,y:record.y,turn:record.turn};
  });
  assert.equal(new Set(companions.map(g=>g.parent)).size,10);
  assert.deepEqual(groups,rows.slice(-10),'The restored queue must finish last');
  const changed=rows.filter(r=>r!==groups.at(-1)).map(r=>r===groups[0]?{...r,turn:113,density:34}:r);
  const steps=[];
  function apply(records){
    const view=host.view(),appearance=api.yardUpdate(view,api.freeYard,records);
    host.applyMove(host.previewCanvasAppearance({expectedRevision:view.revision,text:JSON.stringify(appearance)}),[]);
  }
  function observe(step,expected,cross){
    const current=state(api,host);
    assert.deepEqual(expected,current.values.free,step);
    assert.equal(current.counts.cleared,expected!==rows);
    if(cross)compare(current,state(other,open(other,current.save)),trails+' '+step+' cross-open',true);
    steps.push({step,revision:host.view().revision,rows:expected.length,
      document:digest(current.values.doc),placements:digest(current.values.free)});
  }
  apply(changed);observe('edit and delete',changed,true);
  host.undo();observe('undo',rows,false);
  host.redo();observe('redo',changed,false);
  apply([]);observe('explicit clear',[],true);
  return {companions,steps};
}
function processMap(reference,candidate,row){
  const input=opened(join(base,'tests/rrs/fixtures',row.file));
  assert.equal(input.sha256,row.sha256,row.file);
  const left=state(reference,open(reference,input.bytes));
  const right=state(candidate,open(candidate,input.bytes));
  compare(left,right,row.file+' direct read');
  const a=state(candidate,open(candidate,left.save));
  const b=state(reference,open(reference,right.save));
  compare(left,a,row.file+' restored save in direct editor',true);
  compare(right,b,row.file+' direct save in restored editor',true);
  compare(a,b,row.file+' both reloads');
  const edits=row.file===trails?edit(reference,candidate,input.bytes,left):undefined;
  if(edits)assert.deepEqual(edits,edit(candidate,reference,input.bytes,right));
  const {free}=left.values;
  const added=left.counts.items-row.reference;
  assert(added>=0&&added<=free.length);
  if(added)assert(free.slice(-added).every(r=>r.kind==='scree'));
  if(left.counts.cleared)assert.equal(added,0);
  const hashes=fields=>Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,digest(v)]));
  const data={map:row.file,fixture:input.sha256,free:free.length,scree:free.filter(r=>r.kind==='scree').length,
    owners:left.counts.owners,scatter:left.counts.scatter,items:left.counts.items,equalDigests:hashes(left.values)};
  return {...data,...left.counts,added,kinds:left.kinds,extra:hashes(left.extra),edits};
}
function summarize(rows){
  const sum=k=>rows.reduce((a,row)=>a+row[k],0);
  assert.equal(rows.length,22);
  const baseline=rows.map(({map,fixture,free,scree,owners,scatter,items,equalDigests})=>
    ({map,fixture,free,scree,owners,scatter,items,equalDigests}));
  const signature=digest(baseline);
  // Original RCO-01 digest, including all maps, saved projects and plan geometry.
  assert.equal(signature,'80f9a5927dace50758f8baa7fbac4d4968181e7827a734d6088d197faf2d6359');
  const total={maps:rows.length,readers:rows.length,withGroundSettings:rows.filter(r=>r.groundDetail!==null||r.groundCoverage!==null).length,
    crossOpens:rows.length*2,owners:sum('owners'),parcel:sum('parcel'),free:sum('free'),exactFree:rows.length,
    kinds:new Set(rows.flatMap(r=>Object.keys(r.kinds))).size,
    savedParcel:sum('savedParcel'),savedFree:sum('savedFree'),items:sum('items'),scatter:sum('scatter'),
    woodlandPlots:sum('woodlandPlots'),tapered:sum('tapered'),added:sum('added'),scree:sum('scree')};
  assert.equal(total.parcel,5320);
  assert.equal(total.free,22666);
  assert.equal(total.items,total.parcel+total.free);
  assert.equal(total.owners,2077);
  assert.equal(total.withGroundSettings,12);
  assert.equal(total.kinds,149);
  assert.equal(total.added,128);
  assert.equal(total.scree,128);
  assert.equal(rows.find(r=>r.map===trails).edits.companions.length,10);
  return {total,signature,rows};
}
module.exports={open,state,processMap,summarize};
