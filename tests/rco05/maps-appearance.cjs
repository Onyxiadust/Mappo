// Compare the actual registry, painting inputs, survey cache and saved settings.
// RCO-02 supplies the independent arithmetic oracle for the two paint paths.
const assert=require('node:assert/strict');
const {currentPreview}=require('../../scripts/development/current-preview.cjs');
const {join}=require('node:path');
const {createCanvas}=require('@napi-rs/canvas');
const {base,opened,sha}=require('../rco01/common.cjs');
const {cache,residential}=require('../rco04/compare-cache.cjs');
const {automaticGround,resolveGroundDetail}=require('../../src/consolidation/landscape/ground-detail.js');
const {open,state}=require('./maps-rows.cjs');
const digest=value=>sha(JSON.stringify(value));

// Reassemble only the expected menu from the independent category list and
// the sealed historical item records. Never reorder or repair the candidate.
function groupedMenu(original,direct){
  const groups=require('../rw08/categories.json');
  assert.equal(groups.length,12);
  const keys=groups.map(([key])=>key);
  assert.equal(new Set(keys).size,12);
  assert.equal(new Set(groups.map(([,label])=>label)).size,12);
  assert.deepEqual(Object.keys(direct.decorCategoryHelp).sort(),[...keys].sort());
  assert.deepEqual(direct.decorCategoryLabels,Object.fromEntries(groups.map(([key,label])=>[key,label])));
  const entries=original.decorTabs.flatMap(([,items])=>items);
  const byId=new Map(entries.map(row=>[row[0],row]));
  assert.deepEqual(groups.flatMap(([,,ids])=>ids).sort(),[...byId.keys()].sort());
  return groups.map(([key,label,ids])=>{
    assert(key.trim()&&label.trim()&&direct.decorCategoryHelp[key].trim()&&ids.length,key);
    return [key,ids.map(id=>byId.get(id))];
  });
}

function registry(api,expectedTabs){
  const {decorTabs,placementTags,checkPlacementTags,lifeSizes,decorStyles,yardNames,NW_CANVAS_SCHEMA:schema}=api;
  const schemaOrder=schema.properties.decorations.items.properties.kind.enum;
  assert.deepEqual(schema.$defs.objectSettings.properties.yard,schema.properties.decorations);
  const ids=Object.keys(placementTags).sort();
  assert.equal(ids.length,168);
  assert.deepEqual([...schemaOrder].sort(),ids);
  assert.deepEqual(Object.keys(yardNames).sort(),ids);
  if(expectedTabs)assert.deepEqual(decorTabs,expectedTabs,'Category order, membership, names and descriptions');
  else assert.deepEqual(decorTabs.map(([name,rows])=>[name,rows.length]),[['Plants',47],['Fences',14],['Everyday',107]]);
  checkPlacementTags(decorTabs,placementTags);
  assert.throws(()=>checkPlacementTags([...decorTabs,['Test',[['untagged']]]],placementTags),/untagged/);
  assert.throws(()=>checkPlacementTags([...decorTabs,decorTabs[0]],placementTags),/duplicate/);
  const rows={},modes={};
  for(const [tab,members] of decorTabs)for(const [id,...menu] of members){
    const rule=placementTags[id];
    assert(!Object.hasOwn(rows,id)&&rule.mode&&rule.mode!=='manual'&&rule.tags.length&&rule.site,id);
    assert(rule.near.every(k=>Object.hasOwn(placementTags,k)),id);
    modes[rule.mode]=(modes[rule.mode]??0)+1;
    const dimensions=lifeSizes[id]??null;
    if(dimensions)assert.equal(dimensions.length===2&&dimensions.every(v=>Number.isFinite(v)&&v>0),true,id);
    rows[id]={tab,menu,name:yardNames[id],...rule,dimensions,variants:decorStyles[id]??null};
  }
  assert.deepEqual(Object.keys(rows).sort(),ids);
  assert.equal(Object.keys(modes).length,10);
  assert.deepEqual(rows.scree.near,['outcrop']);
  const sha256=digest({decorTabs,placementTags,lifeSizes,schema});
  if(!expectedTabs)assert.equal(sha256,'522ec3791a94a9bd6a08e30ca0636b1a8ce95ca0352d2784ecd328bd6171e021','RCO-01 registry');
  return {types:ids.length,active:Object.keys(rows).length,sha256,modes,menuOrder:Object.keys(rows),schemaOrder,rows};
}

// The examples exercise 149 IDs. Construct every catalog selection as the
// editor does, including each named style and each unstyled default. Require
// the other editor to recover the same saved order and artwork geometry.
function styles(api,other,fixture,tabs=api.decorTabs){
  const rows=[];
  for(const [,members] of tabs)for(const [id] of members){
    for(let style=0;style<(api.decorStyles[id]?.length??1);style++){
      const i=rows.length;
      rows.push(api.styledDecoration(id,12*(i%20)-120,12*Math.floor(i/20)-160,i%360,style));
    }
  }
  assert.equal(rows.length,472);
  assert.equal(new Set(rows.map(o=>o.kind)).size,168);
  api.validateDecorations(rows);
  const host=open(api,fixture.bytes),view=host.view();
  const text=JSON.stringify(api.yardUpdate(view,api.freeYard,rows));
  host.applyMove(host.previewCanvasAppearance({expectedRevision:view.revision,text}),[]);
  const current=state(api,host);
  const reopened=state(other,open(other,current.save));
  assert.deepEqual(current.values,reopened.values);
  assert.deepEqual(rows,reopened.values.free);
  assert.equal(reopened.counts.savedFree,rows.length);
  return {selections:rows.length,types:168,rows:digest(rows),items:digest(reopened.values.items)};
}

// Use the same plan and obstruction array. Change only the woodland key,
// then restore it and confirm that neither snapshot lost the original rows.
function woodCache(api,host){
  const {plan,project,scatter,palette,appearance}=api.nwPngScene(host.view());
  const existing=api.nwScatterPresentation(scatter,project,palette,appearance?.decorations).instances;
  const woods=api.nwWoodSets.get(existing);
  assert(woods?.key);
  const model=()=>api.yardModel(plan,project,scatter,existing,appearance);
  const key=()=>digest(api.yardSurveyKey(plan,project,existing,appearance));
  const first=model(),before=key(),items=digest(first.items);
  assert.strictEqual(first,model());
  let after;
  try {
    api.nwWoodSets.set(existing,{...woods,key:'[]'});
    after=key();
    assert.notEqual(after,before);
    const next=model();
    assert.notStrictEqual(next,first);
    assert.strictEqual(next,model());
    assert.equal(next.woodKey,'[]');
    assert.equal(digest(next.items),items);
  } finally {
    api.nwWoodSets.set(existing,woods);
  }
  assert.equal(key(),before);
  assert.equal(digest(model().items),items);
  assert.equal(digest(first.items),items);
  return {before,after,items};
}

function settings(api,other,host,initial){
  const changes=[];
  // No bundled map ships with a saved parcel yard. Commit an ordered parcel
  // override, then its explicit empty form, alongside the free stump settings.
  const [parcel,generated]=initial.values.lots.find(([,rows])=>rows.length>=2);
  const saved=generated.toReversed();
  saved[0]={...saved[0],groundDetail:0};
  for(const [map,coverage,override] of [[0,60,73],[37,0,0],[100,100,undefined]]){
    const view=host.view();
    const yard=map===100?[]:saved;
    const appearance=structuredClone(api.yardUpdate(view,parcel,yard));
    appearance.groundDetail=map;
    appearance.groundCoverage=coverage;
    if(override===undefined)delete appearance.decorations[0].groundDetail;
    else appearance.decorations[0].groundDetail=override;
    const text=JSON.stringify(appearance);
    host.applyMove(host.previewCanvasAppearance({expectedRevision:view.revision,text}),[]);
    const changed=state(api,host);
    const cross=state(other,open(other,changed.save));
    assert.deepEqual(changed.values,cross.values);
    assert.equal(cross.counts.groundDetail,map);
    assert.equal(cross.counts.groundCoverage,coverage);
    assert.equal(cross.values.free[0].groundDetail,override);
    assert.equal(Object.hasOwn(cross.values.free[0],'groundDetail'),override!==undefined);
    assert.deepEqual(cross.values.lots.find(([id])=>id===parcel)[1],yard);
    assert.equal(cross.counts.savedParcel,initial.counts.savedParcel+yard.length);
    assert.equal(cross.extra.owners.find(([id])=>id===parcel)[2],true);
    changes.push({map,coverage,override:override??null,parcel,saved:yard.length,
      document:digest(cross.values.doc),items:digest(cross.values.items)});
  }
  return changes;
}

function ground(api,other,fixture,planted=false,checkCache=true){
  const host=open(api,fixture.bytes),initial=state(api,host);
  const {items}=initial.values;
  assert.equal(items.length,planted?320:214);
  assert.equal(initial.counts.groundDetail,90);
  const identity=o=>[o.parcelId,o.index,o.r.kind];
  const fixed=(o,value)=>({...o,r:{...o.r,groundDetail:value}});
  const eligible=items.filter(o=>o.fence||o.plant||['hedge','ruins'].includes(o.r.kind)||Object.hasOwn(api.vergeSizes,o.r.kind));
  const activity=items.filter(o=>Object.hasOwn(api.r19Kinds,o.r.kind));
  assert.equal(eligible.length,planted?214:126);
  assert(activity.length>0);
  const matrix=[];
  for(let n=0;n<=100;n++){
    api.setDetail(n);
    matrix.push(items.map(o=>{
      const value=api.automaticGround(o);
      assert.equal(automaticGround(...identity(o),n),value,JSON.stringify([...identity(o),n]));
      assert.equal(api.automaticGround({...o,r:{...o.r,x:17,y:-6,turn:123}}),value);
      return value;
    }));
  }
  assert(matrix[0].every(v=>v===0));
  assert(new Set(matrix[100]).size>20);
  const unicode=['Ås:小川:🪨','A\u030As:小川:🪨'].map(parcelId=>{
    const o={parcelId,index:0,r:{kind:'stump'}};
    const levels=matrix.map((_,n)=>{
      api.setDetail(n);
      const value=api.automaticGround(o);
      assert.equal(automaticGround(...identity(o),n),value);
      return value;
    });
    return digest(levels);
  });
  assert.notEqual(unicode[0],unicode[1]);

  const size=96,ctx=createCanvas(size,size).getContext('2d');
  const pixels=()=>sha(ctx.getImageData(0,0,size,size).data),blank=pixels();
  function verge(o){
    const at=o.fence?.a??o.points?.[0]??o;
    const camera={x:at.x,y:at.y,zoom:12};
    ctx.clearRect(0,0,size,size);
    api.drawVerge(ctx,[o],{camera,width:size,height:size});
    return pixels();
  }
  function marks(o){
    const calls=[];
    const pens={z:12,near:()=>true,mark:(...a)=>calls.push(['mark',...a]),grains:(...a)=>calls.push(['grains',...a])};
    api.r19Activity(ctx,[o],{},pens,{lots:new Map()},1);
    return calls;
  }
  const paints=[],traces=[];
  function exercise(item,brush,records){
    for(const [n,override] of [[90,item.r.groundDetail],[90,0],[90,73],[0,73],[0],[37],[100],[100,100],[100]]){
      api.setDetail(n);
      const o=fixed(item,override);
      if(override===undefined)delete o.r.groundDetail;
      const effective=resolveGroundDetail(...identity(o),n,override);
      assert.equal(api.itemGroundDetail(o),effective);
      assert.equal(api.itemGroundDetail(item,o.r),effective,'Live draft as a separate record');
      const result=brush(o);
      assert.deepEqual(result,brush(fixed(o,effective)),JSON.stringify([...identity(o),n,override]));
      if(brush===marks)assert.equal(result.length>0,effective>0);
      else if(effective===0)assert.equal(result,blank);
      records.push(result);
    }
  }
  for(const item of eligible)exercise(item,verge,paints);
  for(const item of activity)exercise(item,marks,traces);
  const visible=paints.filter(p=>p!==blank).length;
  assert(visible>0);
  api.setDetail(90);
  const stump=eligible.find(o=>o.parcelId===api.freeYard&&o.r.kind==='stump'&&o.r.groundDetail===0);
  assert.equal(verge(stump),blank);
  assert.notEqual(verge(fixed(stump,api.automaticGround(stump))),blank);
  assert.notDeepEqual(marks(fixed(activity[0],0)),marks(fixed(activity[0],73)));
  return {fixture:fixture.sha256,items:items.length,levels:matrix.length,automaticChecks:matrix.flat().length,
    automaticDigest:digest(matrix),unicode,vergeItems:eligible.length,pixelChecks:paints.length,visible,
    pixelDigest:digest(paints),activityItems:activity.length,activityChecks:traces.length,activityDigest:digest(traces),
    woodlandCache:checkCache?woodCache(api,host):null,settings:settings(api,other,host,initial)};
}

function checks(original,direct,candidate){
  const historical=registry(original);
  const active=candidate===currentPreview().reference.sha256;
  const regrouped=candidate&&(candidate===require('../rw08/reference.json').sha256||
    candidate===require('../rw09/reference.json').sha256||
    candidate===require('../rw10/reference.json').sha256||
    candidate===require('../rw11/reference.json').sha256||
    candidate===require('../rw12/reference.json').sha256||
    candidate===require('../rw13/reference.json').sha256||
    candidate===require('../rw14/reference.json').sha256||
    active);
  const tabs=regrouped?groupedMenu(original,direct):undefined;
  // RDG-07 adds exactly two optional persistence fields. Verify their
  // complete definitions and preserve all historical catalog checks.
  let catalogApi=direct;
  if(active){
    const actual=structuredClone(direct.NW_CANVAS_SCHEMA);
    const {properties}=actual;
    const marker=properties.decorations.items.properties.independent;
    assert.deepEqual(marker,{const:true});
    assert.deepEqual(properties.decorationEdits,{
      type:'array',minItems:1,maxItems:9216,
      items:{type:'object',additionalProperties:false,required:['source','origin'],properties:{
        source:{type:'string',maxLength:512,pattern:'^(?=.{1,512}$)v1:[a-z]+:[A-Za-z0-9:._+-]+$'},
        origin:{type:'string',maxLength:32,pattern:'^[0-9a-f]{32}$'},
        replacement:original.NW_CANVAS_SCHEMA.$defs.objectSettings.properties.yard.items
      }}
    });
    delete properties.decorations.items.properties.independent;
    delete properties.decorationEdits;
    assert.deepEqual(actual,original.NW_CANVAS_SCHEMA);
    catalogApi={...direct,NW_CANVAS_SCHEMA:actual};
  }
  const catalog=registry(catalogApi,tabs);
  const expected=tabs?registry({...original,decorTabs:tabs},tabs):historical;
  assert.deepEqual(catalog,expected);
  for(const key of ['NW_CANVAS_SCHEMA','lifeSizes','decorStyles','placementTags','yardNames','decorAliases']){
    assert.deepEqual(original[key],catalogApi[key]);
    assert.equal(digest(original[key]),digest(catalogApi[key]),key+' or key order changed');
  }
  const survey=cache(original,active);
  assert.deepEqual(survey,cache(direct));
  const geometry=residential(original,direct,original);
  const source=opened(join(base,'tests/rrs/fixtures/Ground-Detail-RDA-13B.mappo.json'));
  assert.equal(source.sha256,'b99356232bf21cf55fefeb8f56147cb5bf122c326c55f12c43188cf53f9af874');
  // Retain the original 214-item ground test. Then hand both paint
  // engines the same 320-item scene with all 106 converted plants.
  const legacy=ground(original,original,source);
  // The reviewed automatic layout differs at parcel 227 only. Set that
  // parcel explicitly to the historical sundial for both paint matrices.
  const host=open(direct,source.bytes),view=host.view();
  const [id,rows]=state(original,open(original,source.bytes)).values.lots.find(([id])=>id.endsWith(':227'));
  assert.deepEqual(rows.map(r=>r.kind),['sundial']);
  const text=JSON.stringify(direct.yardUpdate(view,id,rows));
  host.applyMove(host.previewCanvasAppearance({expectedRevision:view.revision,text}),[]);
  const bytes=host.save();
  const fixture={bytes,sha256:sha(bytes)};
  // The position and rotation of a test row depend on its ordinal. Supply
  // identical instructions to both versions and cross-open both layouts.
  catalog.saved=styles(original,direct,fixture,direct.decorTabs);
  assert.deepEqual(styles(direct,original,fixture),catalog.saved);
  if(tabs){
    catalog.categories=tabs.map(([id,items])=>[id,direct.decorCategoryLabels[id],items.length]);
    catalog.previousSaved=styles(original,direct,fixture);
    assert.deepEqual(styles(direct,original,fixture,original.decorTabs),catalog.previousSaved);
  }
  const reference=ground(original,direct,fixture,true,false);
  const current=ground(direct,original,fixture,true);
  // Only the current editor indexes woodland from independent decor.
  assert.deepEqual({...current,woodlandCache:null},reference);
  return {catalog,cache:survey,residential:geometry,ground:current,legacyGround:legacy};
}
module.exports={checks};
