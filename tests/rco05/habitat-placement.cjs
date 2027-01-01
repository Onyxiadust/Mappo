// Retain the independent geometric checks from the RRS-05 shoreline and
// RDA-16 through 18 probes, and compare full generated rows in each case.
const assert=require('node:assert/strict');
const point=(x,y)=>({x,y});
const rect=(x,y,w,h)=>[point(x,y),point(x+w,y),point(x+w,y+h),point(x,y+h)];
const area=(kind,outer,id='e:test:10',holes=[])=>({kind,id,polygons:[{outer,holes}]});
const body=(outer,holes=[],waterKind='river')=>({...area('waterBody',outer,'e:test:9',holes),waterKind});
const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);

function shores({api,open,digest,paint,frame}){
 const shores=open('Living-Shores-RDA-16');
 const huts=shores.rows,wet=shores.plan.areas.filter(o=>o.kind==='waterBody');
 const types=['cattails','rushes','shorestones','riverstone','dunegrass','shells','flotsam','pads'];
 for(const k of types)assert(huts.some(row=>row.kind===k),k);
 assert(huts.some(r=>r.kind==='pads'&&r.variant===3));
 const canvas=shores.appearance;
 const sample=opts=>api.yardModel({...shores.plan},shores.project,shores.scene.scatter,shores.instances,
  {...canvas,...opts}).lots.get(api.freeYard).rows;
 const partial=sample({decorationDensity:35});
 assert(partial.length>(canvas.decorations?.length??0)&&partial.length<huts.length);
 assert.deepEqual(sample({decorationDensity:0}),canvas.decorations??[]);
 assert.deepEqual(sample({groundCoverage:0,groundDetail:0}),huts);
 const authored=huts.filter(r=>r.kind!=='shells'&&r.kind!=='riverstone');
 assert.deepEqual(sample({landscapeEdited:true,decorations:authored}),authored);
 assert.deepEqual(sample({landscapeEdited:true,decorations:[]}),[]);
 function water(name,amount,groundDetail=true,options={},offscreen=false){
  api.settings(amount,100);
  const view={width:420,height:280,groundDetail,camera:{x:54,y:-9,zoom:12},waterOptions:()=>options};
  return paint('bank-'+name,420,280,c=>assert(api.nwDrawWaterScene(c,wet,view,shores.scene.worldId)),{offscreen});
 }
 assert.equal(water('off',0),water('hidden',92,false));
 const visible=water('visible',92);
 assert.equal(visible,water('offscreen',92,true,{},true));
 assert.notEqual(visible,water('bare',0));
 assert.notEqual(visible,water('custom',92,true,{bankColor:'#482f20'}));
 assert.equal(water('strength-zero',92,true,{bankStrength:0}),water('strength-off',0,true,{bankStrength:0}));
 api.settings(92,100);
 for(const [label,pose] of [['lake',[-72,20,18]],['river',[-6.5,18,20]],['marsh',[-68,-57,18]],['coast',[56,-9,25]]])
  frame(shores.scene,'shores-'+label,pose);

 const trails=open('Old-Trails-RDA-15A');
 const river=body(rect(-180,-12,360,24));
 const shape={...trails.plan,areas:[river],roads:[],paths:[],bounds:{minX:-300,minY:-300,maxX:300,maxY:300}};
 const settings={...trails.appearance,objects:[],decorations:[],decorationDensity:100};
 const hashes={};
 function survey(key,changes={},controls={},obstacles=[],policies={}){
  const world={...trails.project.world,entities:[],relations:[],policies};
  const model=api.yardModel({...shape,...changes},{...trails.project,world},trails.scene.scatter,obstacles,{...settings,...controls});
  const rows=model.lots.get(api.freeYard).rows;
  hashes[key]={count:rows.length,rows:digest(rows)};
  return rows;
 }
 for(const flip of [false,true]){
  const orient=ring=>flip?ring.reverse():ring;
  const lake=body(orient(rect(-50,-50,100,100)),[orient(rect(-20,-20,40,40)).reverse()],'lake');
  const [outside,island]=api.livingBanks(lake);
  assert.strictEqual(api.livingBanks(lake)[0],outside);
  assert(!outside.island&&island.island);
  for(const [bank,w] of [[outside,50],[island,20]])for(const offset of [3,-3]){
   const p=bank.sample(10,offset);
   assert.equal(Math.max(Math.abs(p.x),Math.abs(p.y)),w+(bank.island?-offset:offset));
  }
  const rows=survey('island-'+flip,{areas:[lake]});
  assert(rows.some(r=>r.kind==='shorestones'&&Math.max(Math.abs(r.x),Math.abs(r.y))<20));
 }
 const narrow=survey('narrow',{areas:[body(rect(-180,-.62,360,1.24))]});
 assert(!narrow.some(r=>r.kind==='riverstone'));
 const rocks=records=>records.filter(r=>r.kind==='scree');
 const radius=r=>Math.hypot(...api.lifeSizes[r.kind])*r.scale/2+.14;
 function companions(rows){
  const parents=rows.filter(r=>r.kind==='outcrop');
  for(const r of rocks(rows)){
   assert(parents.some(p=>{
    const gap=distance(p,r)-radius(p)-radius(r);
    return p.variant===r.variant&&gap>.29&&gap<.85;
   }),'Missing companion or invalid rotated gap');
  }
 }
 const full=survey('free');
 companions(full);
 const site=rocks(full).find(r=>Math.abs(r.x)<165);
 const wetSite=full.find(r=>r.kind==='riverstone');
 assert(site&&wetSite);
 for(const r of rocks(full)){
  const gap=Math.hypot(Math.max(0,Math.abs(r.x)-180),Math.max(0,Math.abs(r.y)-12));
  assert(gap>radius(r)+.09);
 }
 const {x,y}=site;
 const absent=rows=>assert(!rocks(rows).some(r=>distance(site,r)<1e-6));
 for(const kind of ['road','bridgeSpan','accessPath']){
  const edge=y+Math.sign(y)*(radius(site)+.3),field=kind==='road'?'roads':'paths';
  const line={kind,id:'e:test:11',width:1,points:[point(x-4,edge),point(x+4,edge)]};
  const rows=survey(kind,{[field]:[line]});
  absent(rows);
  const boulders=rows=>rows.filter(r=>r.kind==='outcrop').length;
  assert.equal(boulders(rows),boulders(full));
  const crossing={...line,width:10,points:[point(wetSite.x,-45),point(wetSite.x,45)]};
  const protectedRows=survey('crossing-'+kind,{[field]:[crossing]});
  assert(!protectedRows.some(r=>r.kind==='riverstone'&&Math.abs(r.x-wetSite.x)<5+Math.hypot(3,1.6)*r.scale/2));
 }
 for(const kind of ['building','waterBody','parcel','terrainBand']){
  const shape=area(kind,rect(x-.2,y-.2,.4,.4));
  absent(survey(kind,{areas:[river,shape]}));
 }
 const region=area('region',rect(x-.2,y-.2,.4,.4));
 absent(survey('policy',{areas:[river,region]}, {},[],{rules:[{targetId:region.id,decision:'deny'}]}));
 absent(survey('tree',{}, {},[{x,y,radius:.2}]));
 absent(survey('bounds',{bounds:{...shape.bounds,[y>0?'maxY':'minY']:y}}));
 assert.deepEqual(rocks(survey('locked',{}, {},[],{locks:[{targetId:river.id}]})),[]);
 assert.deepEqual(rocks(survey('ocean',{areas:[{...river,waterKind:'ocean'}]})),[]);
 assert(rocks(survey('reverse',{areas:[body(rect(-180,-12,360,24).reverse())]})).length);
 assert.deepEqual(survey('explicit-empty',{}, {landscapeEdited:true,decorations:[]}),[]);
 assert.deepEqual(survey('repeated'),full);
 const groups=rocks(trails.rows);
 assert.equal(groups.length,10);
 assert.deepEqual(trails.rows.slice(-10),groups,'Companions should follow the previous placements');
 assert.equal(trails.rows.filter(r=>r.kind==='riverstone').length,3);
 assert.equal(trails.rows.filter(r=>r.kind==='outcrop').length,64);
 companions(trails.rows);
 const rock=groups[0];
 frame(trails.scene,'old-trails-companions',[rock.x,rock.y,30]);
 const before=structuredClone(trails.project);
 const edit=rows=>{
  const view=trails.host.view();
  const update=api.yardUpdate(view,api.freeYard,rows);
  trails.host.applyMove(trails.host.previewCanvasAppearance({expectedRevision:view.revision,text:JSON.stringify(update)}),[]);
  assert.deepEqual(trails.read().rows,rows);
 };
 const changed=trails.rows.filter(r=>r!==groups.at(-1)).map(r=>r===rock?{...r,turn:113,density:34}:r);
 edit(changed);
 trails.host.undo();
 assert.deepEqual(trails.read().rows,trails.rows);
 trails.host.redo();
 assert.deepEqual(trails.read().rows,changed);
 trails.host.open(trails.host.save());
 assert.deepEqual(trails.read().rows,changed);
 edit([]);
 trails.host.open(trails.host.save());
 assert.deepEqual(trails.read().rows,[]);
 assert.equal(trails.host.view().document.canvas.landscapeEdited,true);
 assert.deepEqual(trails.host.view().document.project,before);
 return {samples:hashes,groups:groups.length,groupDigest:digest(groups),partial:partial.length,
  authored:digest(authored),edited:digest(changed),afterClear:trails.save(),geometry:digest(before)};
}

function segmentGap(p,a,b){
 const x=b.x-a.x,y=b.y-a.y;
 const t=Math.min(1,Math.max(0,((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1)));
 return Math.hypot(a.x+x*t-p.x,a.y+y*t-p.y);
}
const chainGap=(p,points)=>Math.min(...points.slice(1).map((q,i)=>segmentGap(p,points[i],q)));

function roads({api,open,digest,paint,frame}){
 const map=open('Wayfarers-RDA-17');
 const {plan,project,appearance,rows,instances,scene,host}=map;
 const tags=['forksign','tuft','wildflowers','pebbles'];
 for(const kind of tags)assert(rows.some(r=>r.kind===kind),kind);
 const stop=rows.findIndex(r=>r.kind==='trough'&&r.variant===1);
 assert(stop>=0);
 const group=rows.slice(stop,stop+5);
 assert.deepEqual(group.map(r=>r.kind),['trough','hitch','bench','grainbag','crate']);
 assert.equal(api.roadsideStops(rows.filter((_,i)=>i!==stop)).length,api.roadsideStops(rows).length-1);
 const fresh=[...rows.filter(r=>tags.includes(r.kind)),...group];
 for(const r of fresh){
  const radius=Math.hypot(...api.lifeSizes[r.kind])*r.scale/2;
  for(const path of [...plan.roads,...plan.paths])
   assert(chainGap(r,path.points)>radius+path.width/2,'Entrance or route intrusion '+r.kind);
  for(const e of plan.areas.filter(a=>['parcel','building','waterBody','terrainBand'].includes(a.kind)))
   for(const poly of e.polygons)for(const ring of [poly.outer,...poly.holes])
    assert(chainGap(r,[...ring,ring[0]])>radius,'Boundary intrusion '+r.kind);
  for(const tree of instances)if(tree.radius)assert(distance(tree,r)>tree.radius+radius,r.kind);
 }
 const arms=[point(0,-93),point(-60,60),point(60,60)].map((end,i)=>({id:'e:test:'+(i+5),points:[point(0,0),end],width:4}));
 const world={id:'w:123abcdef',entities:arms.map((arm,i)=>({kind:'road',id:arm.id,payload:{startId:'e:test:1',endId:'e:test:'+(i+2)}}))};
 const synthetic={areas:[],roads:arms,paths:[],junctions:[],bounds:{minX:-120,minY:-120,maxX:120,maxY:120}};
 const samples={};
 function sample(name,edits={},policies={}){
  const next=api.yardModel({...synthetic,...edits},{world:{...world,policies}},scene.scatter,[],{...appearance,decorations:[]});
  const rows=next.lots.get(api.freeYard).rows;
  samples[name]={count:rows.length,rows:digest(rows)};
  return rows;
 }
 const rural=sample('fork');
 const sign=rows=>rows.find(r=>r.kind==='forksign');
 assert.equal(sign(rural).forkAngle,90);
 assert(Math.abs(sign(rural).x)<1e-7&&sign(rural).y>5&&Math.abs(sign(rural).turn)<1e-8);
 assert(!sign(sample('bend',{roads:arms.slice(0,2)})));
 for(const change of [{incline:'ramp'},{footpath:true}]){
  const first={...arms[0],...change};
  assert(!sign(sample(Object.keys(change)[0],{roads:[first,...arms.slice(1)]})));
 }
 assert(!sign(sample('lock',{}, {locks:[{targetId:'e:test:1'}]})));
 const split=sample('split',{roads:arms.map(r=>({...r,points:[point(0,0),
  point(r.points[1].x/2,r.points[1].y/2),r.points[1]]}))});
 assert.deepEqual(split.map(r=>r.kind),rural.map(r=>r.kind));
 assert(rural.every((r,i)=>distance(r,split[i])<1e-8));
 const rest=api.roadsideStops(rural)[0];
 assert(rest);
 for(const kind of ['accessPath','bridgeSpan']){
  const block={kind,id:'e:test:22',width:4,points:[point(rest.x-8,rest.y),point(rest.x+8,rest.y)]};
  const next=sample(kind,{paths:[block]});
  assert(!api.roadsideStops(next).some(p=>distance(p,rest)<.01));
 }
 const one=plan.roads[0],id=one.id;
 const apply=finish=>api.r17WithFinish(appearance,[id],finish);
 const validate=finish=>api.nwValidateCanvas(apply(finish),project);
 for(const weathering of [-1,.5,101,'10',null])assert.throws(()=>validate({surface:'cobbles',weathering}));
 assert.throws(()=>validate({surface:'invalid',weathering:0}));
 const view={width:402,height:154,camera:{x:0,y:0,zoom:17}};
 const road={...one,points:[point(-21,0),point(-4,0),point(5,1),point(21,1)],width:4};
 const surfacePlan={...plan,roads:[road],areas:[],paths:[],junctions:[]};
 const names=['auto','track','gravel','cobbles','dressed','classic'];
 for(const surface of names){
  const samples=new Set();
  for(const weathering of [0,28,100]){
   const value={surface,weathering};
   validate(value);
   const carrier=api.r17Carrier(surfacePlan,project,apply(value),view,scene.worldId);
   const image=paint('finish-'+surface+'-'+weathering,view.width,view.height,ctx=>{
    ctx.fillStyle='#b3bc7b';ctx.fillRect(0,0,view.width,view.height);
    assert(carrier(ctx,road,'road'));
   });
   samples.add(image);
  }
  assert.equal(samples.size,3,'Weathering does not affect '+surface);
 }
 const finish={surface:'cobbles',weathering:40};
 const styled=apply(finish);
 assert.deepEqual(api.r17WithFinish(styled,[id],api.r17Default),appearance);
 const copy=structuredClone(project),part=structuredClone(copy.world.entities.find(r=>r.id===id));
 part.id=id.replace(/:[0-9]+$/,':95500');
 copy.world.entities.push(part);
 const after=api.nwCanvasAfterPhysical(styled,project,copy,{operation:'road-split',targetId:id},
  [{action:'create',id:part.id}],api.nwCreateStructureMeter());
 assert.deepEqual(after.objects.map(o=>o.settings.roadFinish),[finish,finish]);
 assert.deepEqual(after.objects.map(o=>o.targetId),[id,part.id]);
 const span={id:'test',width:4,points:[point(0,0),point(100,0)]};
 const town=area('settlement',rect(10,-10,80,20),'town',[rect(40,-10,20,20)]);
 const region={areas:[town],roads:[span],paths:[{kind:'accessPath',points:[point(7,2),point(7,9)],width:2}]};
 const network=api.r17Survey(region,project).survey(span);
 assert.deepEqual(network.spans,[{a:10,b:40},{a:60,b:90}]);
 assert(!network.inside(50));
 const enter=api.r17Entrances(region);
 assert(enter(point(7,2.2))&&!enter(point(9,2.2)));
 for(const [label,pose] of [['fork',[0,5,25]],['rest',[-20.6,26.4,36]],['town',[100,55,21]],['country',[-55,-79,19]]])
  frame(scene,'wayfarers-'+label,pose);
 const original=structuredClone(project.world);
 const commit=()=>host.applyMove(host.previewCanvasAppearance({expectedRevision:host.view().revision,text:JSON.stringify(styled)}),[]);
 commit();
 const accepted=host.view().document;
 assert.deepEqual(accepted.canvas,styled);
 host.undo();
 assert.deepEqual(host.view().document.canvas,appearance);
 host.redo();
 assert.deepEqual(host.view().document.canvas,styled);
 const edited=map.save();
 host.open(host.save());
 assert.deepEqual(host.view().document.project,accepted.project);
 assert.deepEqual(host.view().document.canvas,styled);
 assert.deepEqual(host.view().document.project.world,original);
 assert.equal(map.save(),edited);
 return {samples,surfaces:names,weathering:[0,28,100],spans:network.spans,clearances:fresh.length,
         geometry:digest(original),edited,roads:plan.roads.length,split:digest(after)};
}

function highlands({api,open,digest,frame}){
 const {scene,instances,rows,read,host,project,appearance,plan}=open('Suncrest-RDA-18');
 const records=rows=>rows.filter(o=>['bedrock','rockfall'].includes(o.kind));
 assert.equal(records(rows).length,17);
 const root=plan.areas.find(e=>e.kind==='terrainBand').id;
 const survey=(areas=plan.areas,change={},settings={})=>api.yardModel({...plan,areas},
  {...project,world:{...project.world,...change}},scene.scatter,instances,
  {...appearance,...settings}).lots.get(api.freeYard).rows;
 assert.deepEqual(rows,survey(undefined,{entities:project.world.entities.slice().reverse()}));
 for(const policies of [{locks:[{targetId:root}]},{rules:[{decision:'deny',targetId:root}]}])
  assert.equal(records(survey(undefined,{policies})).length,0);
 const modify=fn=>plan.areas.map(a=>a.kind==='terrainBand'?fn(a):a);
 const cut=survey(modify(a=>({...a,riseMm:-a.riseMm,heightMm:-a.heightMm})));
 assert.equal(records(cut).length,0);
 const low=survey(modify(a=>({...a,slopePercent:20})));
 assert(!low.some(r=>r.kind==='rockfall'));
 assert.equal(records(survey(undefined,{}, {decorationDensity:0})).length,0);
 const pixel=frame(scene,'suncrest-rim',[-84,-27,34]);
 frame(scene,'suncrest-base',[30,-48,38]);
 frame(scene,'suncrest-summit',[43,20,13]);
 host.open(host.save());
 const reopened=read();
 assert.deepEqual(reopened.rows,rows);
 assert.equal(frame(reopened.scene,'suncrest-reopen',[-84,-27,34]),pixel);
 return {original:digest(rows),cut:digest(cut),low:digest(low),rocks:records(rows).length};
}
module.exports={shores,roads,highlands};
