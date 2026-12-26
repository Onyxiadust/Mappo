// Geometric, visual and editing invariants from RDA-19 and RDA-20.
// Keep transient previews and all measurements outside saved documents.
const assert=require('node:assert/strict');
const ring=(x,y,w,h)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];

function crowns({api,paint,digest}){
 const tree=(x,y)=>Object.freeze({x,y,sourceKey:'wood',id:'wood:'+x+':'+y,radius:2,scale:1,
  rotationDegrees:34,priority:2**31,appearance:{kind:'builtin',key:'oak'}});
 const measure=(project,trees,amount=100)=>{
  const woods={plots:new Map([['plot',{trees}]])};
  api.r20CrownSurvey(woods,project);
  const weights=woods.weights;
  api.r20CrownSurvey(woods,project);
  assert.strictEqual(woods.weights,weights);
  const display=api.nwScatterDisplay(project,api.nwCreateStructureMeter(),amount);
  return trees.map(t=>display(t).radius);
 };
 const junction=(id,x,y)=>({id,kind:'junction',geometry:{position:{x,y}}});
 const road=(startId,endId)=>({id:startId+'-'+endId,kind:'road',payload:{startId,endId,width:6},geometry:{interior:[]}});
 const nodes=[junction(1,-50,0),junction(2,0,0),junction(3,50,0),junction(4,0,40)];
 const records=[...nodes,road(1,2),road(2,3)];
 const world=(...entities)=>({world:{entities}});
 const lane=world(...records),fork=world(...records,road(2,4));
 const trees=[-6,-10,-15,-22,-40].map(y=>tree(0,y));
 const stored=digest(trees);
 const single=measure(lane,trees),branch=measure(fork,trees);
 for(let i=0;i<4;i++)assert(branch[i]<single[i]&&branch[i]<branch[i+1]);
 assert.equal(branch.at(-1),2);
 const edge=measure(lane,[tree(0,-22.2),tree(0,-31.1)],75);
 assert(edge[0]>1.8&&edge[0]<1.96&&edge[1]===2);
 assert.deepEqual(measure(world(...nodes,road(1,3)),trees),single);
 assert.deepEqual(measure(fork,trees,0),trees.map(t=>t.radius));
 const half=measure(fork,trees,50);
 for(let i=0;i<trees.length;i++)assert(Math.abs(half[i]-(trees[i].radius+branch[i])/2)<1e-9);
 const t=trees[1];
 const render=(label,instance,amount)=>paint('canopy-'+label,122,118,ctx=>
  api.nwDrawScatterInstances(ctx,[instance],fork,{camera:{x:t.x,y:t.y,zoom:19},width:122,height:118},amount));
 const visuals=new Set();
 for(const amount of [0,50,100]){
  const radius=api.r20CrownRadius(t,fork,amount);
  const pick=x=>api.nwScatterPick(trees,fork,t.sourceKey,{x:t.x+x,y:t.y},amount);
  assert.strictEqual(pick(radius-.001),t);
  assert.equal(pick(radius+.001),null);
  // An untapered manual copy with the measured radius must draw the same sprite.
  const image=render(amount,t,amount);
  assert.equal(image,render('measured-'+amount,{...t,radius},0));
  visuals.add(image);
 }
 assert.equal(visuals.size,3);
 assert.equal(render('manual',{...t},100),render('untapered',t,0));
 assert.equal(api.r20CrownRadius(t,lane,100),single[1]);
 assert.equal(digest(trees),stored);
 const square={outer:ring(-10,0,20,10),holes:[]},near={};
 for(const kind of ['waterBody','building','terrainBand','accessPath']){
  const geometry=kind==='accessPath'?{points:square.outer}:kind==='building'?
   {kind:'localArea',polygons:[square],transform:{x:0,y:0,z:0,rotation:Math.PI}}:{kind:'area',polygons:[square]};
  const scene=world({kind,id:'test',geometry,payload:{width:1}});
  const line=measure(scene,[tree(0,kind==='building'?3:-3),tree(0,-34)]);
  assert(line[0]<2&&line[1]===2);
  near[kind]=line;
  if(kind==='terrainBand'){
   const fringe=measure(scene,[tree(0,-14.5),tree(0,-24.1)],75);
   assert(fringe[0]>1.79&&fringe[0]<1.93&&fringe[1]===2);
   near.fringe=fringe;
  }
 }
 return {single,branch,half,edge,near,stored};
}

function forests({api,open,frame,digest,profile}){
 const results={};
 for(const name of ['Fernford','Wildmere']){
  const {scene,project,plan,instances,save,model}=open(name+'-RDA-20');
  const original=save(),stored=digest(instances),bounds=api.nwPngBounds(scene);
  const woods=api.nwWoodSets.get(instances);
  assert(woods?.plots?.size);
  const clear=api.nwForestRims(plan.areas,api.nwCreateStructureMeter());
  const grove=new Set([...woods.plots.values()].flatMap(w=>w.trees));
  const reduced=[...grove].filter(t=>api.r20CrownRadius(t,project,75)<t.radius);
  if(profile){
   // The editor owns every converted crown. Woodland marks only index
   // ground detail and must never draw a second tapered tree.
   assert.equal(reduced.length,0);
   const rows=scene.appearance.decorations;
   const bySite=new Map(rows.map(r=>[r.x+','+r.y,r]));
   assert.equal(bySite.size,rows.length);
   assert.equal(grove.size,name==='Fernford'?167:5727);
   for(const mark of grove){
    const row=bySite.get(mark.x+','+mark.y);
    assert(row);
    assert.equal(row.kind,mark.appearance.key==='pine'?'spruce':mark.appearance.key);
    assert.equal(mark.radius,row.size*row.scale*(row.kind==='spruce'?.5:1));
    assert.equal(api.r20CrownRadius(mark,project,100),mark.radius);
   }
   assert(!instances.some(i=>['oak','pine','shrub'].includes(i.appearance.key)));
  }else assert(reduced.length>0);
  const full=instances.map(t=>{
   assert.equal(api.r20CrownRadius(t,project,0),t.radius);
   const r=api.r20CrownRadius(t,project,100);
   if(grove.has(t))assert(r>0&&r<=t.radius&&clear(t,r));
   else assert.equal(r,t.radius);
   return r;
  });
  // Keep the original camera center even though stored crowns no longer taper.
  const pose=name==='Fernford'?[-78.736,37.43,14]:[-98.937,-26.666,14];
  assert((profile?[...grove]:[reduced[0]]).some(t=>t.x===pose[0]&&t.y===pose[1]));
  const pictures=new Set();
  for(const coverage of [0,75,100]){
   api.settings(coverage,100);
   pictures.add(frame(scene,name+'-grove-'+coverage,pose));
   assert.deepEqual(api.nwPngBounds(scene),bounds);
  }
  assert.equal(pictures.size,3);
  frame(scene,name+'-hidden',pose,{groundDetail:false});
  assert.equal(digest(instances),stored);
  assert.equal(save(),original);
  if(name==='Wildmere'){
   const added=model.items.slice(-3);
   for(const [i,item] of added.entries()){
    assert.equal(item.r.kind,'scree');
    assert.equal(item.parcelId,'independent:0');
    assert.equal(item.index,(profile?6459:4293)+i);
   }
  }
  results[name]={stored,bounds,original,tapered:reduced.length,trees:grove.size,other:profile?instances.length:instances.length-grove.size,
   radii:digest(full),items:digest(model.items)};
 }
 return results;
}

function transitions({api,paint,digest}){
 const area=(kind,id,outer,holes=[])=>({kind,id,polygons:[{outer,holes}]});
 const lake={...area('waterBody','lake1',ring(-28,-17,48,9),[ring(-13,-15,11,5)]),waterKind:'lake'};
 const cliff={...area('terrainBand','ledge',ring(-37,9,71,12)),riseMm:7100,slopePercent:100};
 const house=area('building','b',ring(-16,0,7,8));
 const parcel=area('parcel','q',ring(-19,-2,13,10));
 const road=(id,x,y,u,v)=>({id,width:4,points:[{x,y},{x:u,y:v}]});
 const shape={areas:[lake,cliff,house,parcel],roads:[road('a',-34,-5,4,-5),road('b',4,-5,4,10),road('c',4,-5,25,7)],
  paths:[road('d',-11,-5,-11,0)]};
 const woods={plots:new Map([['grove',{trees:[{x:19,y:3,radius:1.5,appearance:{key:'oak'}}]}]])};
 const field=api.r20Field(shape,undefined,woods),regions=new Set(),tiles=[];
 assert.strictEqual(field,api.r20Field(shape,undefined,woods));
 for(let i=-2;i<=1;i++)for(let j=-1;j<1;j++){
  const points=field.tile(i,j,true)??[];
  tiles.push(digest(points));
  for(const q of points){
   assert(!(q.x>-19&&q.x< -6&&q.y>-2&&q.y<8));
   if(q.rock<5&&q.foot&&q.y<9)regions.add('lower cliff');
   if(q.rock<5&&!q.foot&&q.y>9)regions.add('upper terrace');
   if(q.x>-13&&q.x< -2&&q.y>-15&&q.y< -10&&q.shore)regions.add('island');
   if(q.fork<6)regions.add('junction');
   if(q.yard<6)regions.add('yard');
   if(q.shore?.wetland)regions.add('wet bank');
  }
 }
 assert.equal(regions.size,6);
 function image(label,plan=shape,zoom=8,x=0,amount=88,drop=16){
  const view={width:488,height:350,camera:{x,y:0,zoom}};
  return paint('fringe-'+label,488,350,ctx=>api.r20Paint(ctx,plan,view,null,woods,amount,new Map(drop?[['ledge',drop]]:[])),
   {blank:!amount});
 }
 const original=image('original');
 const off=image('bare',shape,8,0,0);
 assert.notEqual(off,original);
 assert.notEqual(image('flat',shape,8,0,88,0),original);
 for(const [i,[z,x]] of [[8,-29],[8,35],[2.7,1],[7,0],[12,-3],[20,3],[8,0]].entries())
  assert.equal(image('pan-'+i,shape,z,x),image('fresh-'+i,{...shape},z,x));
 api.settings(75,0);
 const coarse=image('coarse');
 assert.notEqual(coarse,original);
 assert.notEqual(coarse,off);
 api.settings(75,100);
 assert.equal(image('restored'),original);
 const edits={road:{roads:shape.roads.slice(1)},entrance:{paths:[]},lake:{areas:shape.areas.slice(1)},
  cliff:{areas:shape.areas.filter(a=>a!==cliff)},parcel:{areas:shape.areas.filter(a=>a!==parcel)}};
 for(const [label,edit] of Object.entries(edits)){
  assert.notEqual(image('remove-'+label,{...shape,...edit}),original);
  assert.equal(image('restore-'+label),original);
 }
 return {regions:[...regions].sort(),tiles,edits:Object.keys(edits)};
}

function properties({api,open,paint,frame,digest}){
 const {scene,plan,project,appearance,model,save}=open('Hearthwick-RDA-19');
 const original=save(),geometry=digest(project);
 const read=style=>api.r19Frame(plan,project,style,model);
 const {land,items}=read(appearance);
 assert.strictEqual(items,model.items);
 assert(land.lots.size>0&&land.paths.size>0);
 const lots=[...land.lots.values()];
 const roles=[...new Set(lots.map(l=>l.type))].sort();
 const path=[...land.paths.values()].find(p=>p.yard);
 assert(path);
 const style=(targetId,slot)=>({...appearance,objects:[...(appearance?.objects??[]).filter(o=>o.targetId!==targetId),
  {targetId,settings:{surfaces:{[slot]:{color:'#405684ff'}}}}]});
 const own=path.yard.lot.id;
 assert(!land.lots.get(own).custom);
 const custom=read(style(own,'ground.parcel')).land;
 assert(custom.lots.get(own).custom&&!custom.paths.has(path.path.id));
 const paintedPath=read(style(path.path.id,'path')).land;
 assert(!paintedPath.paths.has(path.path.id));
 assert.equal(paintedPath.paths.size,land.paths.size-1);
 const type='ground.parcel';
 const all=read({...appearance,defaults:{surfaces:{[type]:{color:'#405684ff'}}}}).land;
 assert([...all.lots.values()].every(l=>l.custom));
 const target=o=>o.r.kind==='hearthforge';
 const forge=items.find(target);
 assert(forge);
 const pos=[forge.x,forge.y,61],overview=[102.1,56.3,15.65];
 const shot=(label,transform)=>frame(scene,'forge-'+label,pos,{},
  transform?{yardUI:{frame:d=>d.items.flatMap(o=>target(o)?transform(o):o)}}:{});
 api.settings(90,100);
 const start=shot('original');
 const off=shot('off',o=>({...o,r:{...o.r,groundDetail:0}}));
 const full=shot('full',o=>({...o,r:{...o.r,groundDetail:100}}));
 const remove=shot('remove',()=>[]);
 const move=shot('move',o=>({...o,x:o.x+35,y:o.y+12}));
 assert.notEqual(off,full);
 assert.notEqual(off,remove);
 assert.notEqual(start,remove);
 assert.equal(move,remove);
 assert.equal(shot('cancel'),start);
 const poses={market:[166.7,89.2,39.5],forge:[101.6,65,36.9],homes:[116,49.65,26.4],farm:[241.65,114.95,23.5]};
 for(const [label,pose] of Object.entries(poses))frame(scene,'hearthwick-'+label,pose);
 const withGround=frame(scene,'hearthwick-ground',overview);
 const hidden=frame(scene,'hearthwick-hidden',overview,{groundDetail:false});
 const physical=frame(scene,'hearthwick-physical',overview,{mode:'physical'});
 const view={width:396,height:274,camera:{x:overview[0],y:overview[1],zoom:overview[2]}};
 paint('hearthwick-wear',396,274,ctx=>api.r19Paint(ctx,land,view,items,90));
 paint('hearthwick-approach',396,274,ctx=>api.r19Entries(ctx,land,view,90,()=>false));
 paint('hearthwick-custom',396,274,ctx=>api.r19Entries(ctx,land,view,90,()=>true),{blank:true});
 api.settings(0,100);
 assert.notEqual(frame(scene,'hearthwick-off',overview),withGround);
 assert.equal(frame(scene,'hearthwick-hidden-off',overview,{groundDetail:false}),hidden);
 assert.equal(frame(scene,'hearthwick-physical-off',overview,{mode:'physical'}),physical);
 assert.equal(save(),original);
 assert.equal(digest(project),geometry);
 return {original,geometry,roles,lots:lots.length,paths:land.paths.size,items:digest(items),target:own};
}
module.exports={crowns,forests,transitions,properties};
