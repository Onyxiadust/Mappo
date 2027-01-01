// Compare the historical layout, converted planting and cross-reader saves.
// The only volatile document member is savedAt.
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
  const scatter=api.nwScatterPresentation(source,project,palette,appearance?.decorations).instances;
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
// RRS-05 owns the original scatter layout. Derive expected sites from
// its evaluated instances and check the entire native document outside
// the consumed variants, dependent capability and added plants.
function conversion(before,after,label){
  const old=before.doc,doc=after.doc;
  const plant=r=>r.appearance.kind==='builtin'&&['oak','pine','shrub'].includes(r.appearance.key);
  const rows=doc.canvas.decorations,prior=old.canvas.decorations??[];
  assert.deepEqual(rows.slice(0,prior.length),prior,label+' prior decorations');
  const site=r=>r.x+','+r.y;
  const occupied=new Set(prior.filter(r=>['oak','spruce','shrub','apple','pear','birch','cherry','cypress'].includes(r.kind)).map(site));
  const seeded=new Map();
  for(const t of before.scatter.filter(plant).sort((a,b)=>Number(a.appearance.key==='shrub')-Number(b.appearance.key==='shrub'))){
    if(!occupied.has(site(t))&&!seeded.has(site(t)))seeded.set(site(t),t);
  }
  const count=seeded.size;
  for(const r of rows.slice(prior.length,prior.length+count)){
    const t=seeded.get(site(r));
    assert(t,label+' missing original site '+site(r));
    assert.equal(r.kind,t.appearance.key==='pine'?'spruce':t.appearance.key);
    assert.equal(r.turn,t.rotationDegrees);
    const span=r.kind==='spruce'?2*t.radius:t.radius;
    assert(r.size>0);
    assert.equal(r.scale,Math.max(.25,Math.min(3,span/r.size)),label+' seed size');
    seeded.delete(site(r));occupied.add(site(r));
  }
  assert.equal(seeded.size,0,label+' dropped original plant');
  const companions=rows.slice(prior.length+count);
  if(old.canvas.landscapeEdited||!old.canvas.decorationDensity)assert.equal(companions.length,0);
  for(const r of companions){
    assert(['oak','shrub'].includes(r.kind)&&!occupied.has(site(r))&&r.size>0&&r.scale>0);
    occupied.add(site(r));
  }
  const expected={...old,canvas:{...old.canvas,decorations:rows}};
  const weight=vs=>vs.reduce((n,v)=>n+v.weight,0);
  const sources=old.scatter.sources.flatMap(s=>{
    const variants=s.variants.filter(v=>!plant(v));
    return variants.length?[{...s,variants,density:s.density*(weight(variants)/weight(s.variants))}]:[];
  });
  if(sources.length)expected.scatter={...old.scatter,sources};
  else{
    delete expected.scatter;
    expected.requiredDomains=old.requiredDomains.filter(d=>d!=='mappo.canvas-scatter/1');
  }
  for(const k of new Set([...Object.keys(doc),...Object.keys(expected)]))
    assert(equal(doc[k],expected[k]),label+' unrelated document change in '+k);
  assert(!after.scatter.some(plant));
  return {seeded:count,companions:companions.length,plants:digest(rows.slice(prior.length)),free:digest(after.free??rows)};
}

// Old Trails contains a raw grove. Batch 09 stabilized new companion coordinates,
// which seed the automatic understory. Check the full resulting placement order,
// including all ten shoreline groups. The shoreline test also reopens pre-Batch 09 parents.
function checkConvertedTrails(rows){
  assert.equal(rows.length,1359);
  assert.equal(digest(rows),'d2a960a0e7fc925e7a656a551047796ae726fa2903402f6d8e2b9794d2e772ca');
}
function edit(api,other,data,initial,planted=false){
  const host=open(api,data);
  const rows=initial.values.free;
  assert(!initial.counts.cleared);
  assert.equal(initial.counts.savedFree,planted?416:0);
  const groups=rows.filter(r=>r.kind==='scree');
  assert.equal(groups.length,10);
  if(planted)checkConvertedTrails(rows);else assert.equal(rows.length,1271);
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
    if(cross){
      const peer=state(other,open(other,current.save));
      if(planted){
        const layout=digest(peer.values.lots);
        assert.equal(digest(current.values.lots),classifiedLots[layout]??layout);
        const edited=({lots,items,...rest})=>({...rest,items:items.filter(o=>!o.parcelId.endsWith(':227'))});
        assert.deepEqual(edited(peer.values),edited(current.values),step+' saved edit in historical reader');
      }
      else conversion(current.values,peer.values,step+' historical edit');
      compare(current,state(api,open(api,current.save)),step+' edit reopen',true);
    }
    steps.push({step,revision:host.view().revision,rows:expected.length,
      document:digest(current.values.doc),placements:digest(current.values.free)});
  }
  apply(changed);observe('edit and delete',changed,true);
  host.undo();observe('undo',rows,false);
  host.redo();observe('redo',changed,false);
  apply([]);observe('explicit clear',[],true);
  return {companions,steps};
}
// Classification-aware automatic yards can replace old ornaments with
// fencing or planting. Bind the full ordered layouts on BOTH readers.
// state() independently requires byte-for-byte agreement with each saved yard.
const classifiedLots={
  "320befb18cb4b7f44d3c81efffb0dd6fe9a8cc4df73e42eaec99b92bc9fad30e": "b7c59d0706e19a5ec2ba6c6ae7a1413a52d5ef5c976ae8243e8d8b4eaee341d3",
  "ed98006fcacec63f4bbc67aa7bf22d13d0aec3fd580dc887adddf294f145a648": "216eec84b1b0797f5cdd5abb6a6923a9132f4044d95f5c231da48c137a049be5",
  "5c14803e3d1bacbf56f9097048bd38d4d4f35138ac654f28c3c5dc4d08ad6764": "b27cf67a87b9ac81e31c66e4fc73b751d8c0a49f1f2a892458b2c8ab93a5d005",
  "3532d88389c3fc6be147e1c9e613e2434ec97e0b78d5139db01475ec6c857da1": "e9040d3ba03ea01a76ae5e9dc5228f51e2503f737b6ed565bea63a1f9e7770d1",
  "0b72299bc94752238d2a03e68041d9fda50c4a7c2a3bd1b1f61d6d0466f8467e": "6ba98dd77abebe0695de5ee5c4e13c45221fcc9247fa8e9841df7a4d11c4d401",
  "5bbdcf70b8dda698a4f111f37662594b77d8306d41df62be0534f773d3ce7b40": "42ef07b74ea217feeb434aed6e89905d3987cd42e50ab2b667018673eae0d1b7",
  "dd0e281fc135c7b699d14631562bc34153ef69886afe1f1dc4989e96ce13f83a": "021d454069793ec63cd35148642ce6e5b012372b816d57dcfd23fc275a18dcfc",
  "bb972186e34e41fbdc08bad6926cd55dd41cdb9ea1ec64c5ffbbe81b5771a49b": "122970d02f9fa3af4cacc689fa6f5ed2b737fdb1ee7fe6a37965e36715001282"
};
function processMap(reference,candidate,row){
  const input=opened(join(base,'tests/rrs/fixtures',row.file));
  assert.equal(input.sha256,row.sha256,row.file);
  const left=state(reference,open(reference,input.bytes));
  const right=state(candidate,open(candidate,input.bytes));
  const planting=conversion(left.values,right.values,row.file);
  assert.deepEqual(right.values.plan,left.values.plan,row.file+' plan');
  assert.deepEqual(right.extra.owners,left.extra.owners,row.file+' ownership');
  const a=state(candidate,open(candidate,left.save));
  const b=state(reference,open(reference,right.save));
  compare(right,a,row.file+' restored save in direct editor',true);
  // The old reader lacks the planted woodland index, so its automatic
  // undergrowth can differ. It must still read every saved row and shape.
  for(const key of ['doc','saved','plan','scatter'])
    assert(equal(b.values[key],right.values[key]),row.file+' cross-open '+key);
  const priorLots=digest(b.values.lots);
  assert.equal(digest(right.values.lots),classifiedLots[priorLots]??priorLots,row.file+' cross-open lots');
  assert.deepEqual(b.extra.owners,right.extra.owners);
  const edits=row.file===trails?edit(reference,candidate,input.bytes,left):undefined;
  if(edits){
    const current=edit(candidate,reference,input.bytes,right,true);
    assert.deepEqual(current.steps.map(s=>[s.step,s.revision]),edits.steps.map(s=>[s.step,s.revision]));
    planting.edits=current;
  }
  const {free}=left.values;
  const added=left.counts.items-row.reference;
  assert(added>=0&&added<=free.length);
  if(added)assert(free.slice(-added).every(r=>r.kind==='scree'));
  if(left.counts.cleared)assert.equal(added,0);
  const hashes=fields=>Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,digest(v)]));
  const data={map:row.file,fixture:input.sha256,free:free.length,scree:free.filter(r=>r.kind==='scree').length,
    owners:left.counts.owners,scatter:left.counts.scatter,items:left.counts.items,equalDigests:hashes(left.values)};
  return {...data,...left.counts,added,kinds:left.kinds,extra:hashes(left.extra),edits,planting};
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
module.exports={open,state,checkConvertedTrails,processMap,summarize,conversion};
