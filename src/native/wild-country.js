import {nwFinishStudioSteps} from './studio-progress.js';
// RGEO-12. Only the appearance envelope changes after the last physical
// stage. Survey complete cells, including the unbuilt parts of reserves.
import {nwGeometryPointLocation,nwGeometryPolygonsContact,nwValidateAreaShape} from './engine/world-geometry.js';
import {nwNaturalRelief,nwWildLoops,nwWildSimplify} from './earth.js';
import {nwSurveyExtent} from './topography.js';
import {nwRankDraft} from './great-survey.js';
import {nwCreateStructureMeter} from './engine/world-structure.js';
import {nwDiagnosticCodeIs,nwIsCandidateRefusal} from './engine/world-diagnostic.js';
import {nwAppearanceDocumentCapabilities} from './engine/preview-host.js';
import {NW_SCATTER_CURRENT,NW_SCATTER_DOMAIN,NW_SCATTER_LIMITS,nwScatterStream,nwEvaluateScatter} from './engine/world-scatter.js';
import {nwValidatePaletteShape} from './engine/world-palette.js';
import {nwStartGeneration} from './generation-foundation.js';

function nwWildSurvey(project,p){
 const {width,height}=p;
 let size=Math.max(12,Math.ceil(Math.max(width,height)/96));
 for(;;){
  try{
   const m=nwCreateStructureMeter();
   return nwRankDraft(nwSurveyExtent(project,width,height,size,m,true),m);
  }catch(e){
   if(!nwDiagnosticCodeIs(e,'RESOURCE_EXHAUSTED')||size>=Math.min(width,height))throw e;
   size=Math.min(size*2,Math.min(width,height));
  }
 }
}

const nwWildColors={wood:'#82a06aff',high:'#738d74ff',meadow:'#b8c885ff',pasture:'#a9bd72ff',
 orchard:'#c4c87bff',grain:'#ddba72ff',furrow:'#a47e4aff',bank:'#8aaf80ff',scree:'#ada894ff'};
function nwWildFields(operations){
 const recipes=Object.entries(nwWildColors).map(([key,color])=>({key,name:key,slot:'ground.fill',opacity:key==='furrow'?.44:.74,edge:null,material:{kind:'solid',color}}));
 const pack={format:'mappo-style-pack',formatVersion:1,requiredDomains:['mappo.palette/1'],
  lineage:'5d24512d84a04b309f29d3e6856837aa',revision:1,name:'The Wild Kingdom',
  metadata:{author:'MappoStudio',description:'Generated countryside',license:''},recipes,resources:[]};
 return {format:'mappo-palette-state',formatVersion:1,requiredDomains:['mappo.palette/1','mappo.palette-paint/1'],
  libraries:[{key:'wild',pack}],city:[],regions:[],objects:[],paintLayers:[{key:'wild',name:'Countryside',operations}]};
}
const nwWildMixes={wood:{oak:65,pine:17,shrub:18},high:{pine:80,rock:12,shrub:8},scree:{rock:78,pine:12,shrub:10},
 bank:{shrub:60,oak:28,rock:12},orchard:{oak:100}};
const nwWildRound=n=>Math.round(n*1000)/1000||0;
function nwWildLandscape(grid,p,tune){
 const {seed,cover,farms}=p.wild;
 const draw=(i,k)=>nwScatterStream('wild',seed,i,k,0x9e3779b9)/4294967296;
 const {sites,size,cells}=grid,plots=[];
 const scale=Math.sqrt(p.width*p.height);
 const options=[],natural=nwNaturalRelief(p.form);
 const summit=natural?sites.reduce((h,c)=>Math.max(h,c?.height??0),1):1;
 const wind=draw(0,41)*Math.PI*2;
 // Moisture varies continuously across adjoining cells. River banks
 // follow same-shelf walking distance, so cliffs interrupt the corridor.
 function habitat(c){
  const wet=c.walk===null?0:Math.exp(-c.walk*size/(scale*.045));
  const x=c.x/scale,y=c.y/scale,alt=c.height/summit;
  const moisture=.48+.22*Math.sin(12*x+wind+2*Math.sin(7*y))+
   .15*Math.cos(18*y-7*x+wind)+.38*wet+(p.form==='watershed'?.14:0);
  const kind=wet>.56?'bank':alt>.74?'scree':alt>.26?'high':moisture>.42?'wood':'meadow';
  return {kind,moisture,alt};
 }
 for(const c of sites){
  if(!c)continue;
  const cell=cells[c.i],road=cell.roadSteps;
  const zone=natural?habitat(c):null;
  const farm=zone?.kind!=='bank'&&road!==null&&road*size<scale*.12&&c.height===0&&draw(c.i,1)<farms/100;
  if(!farm&&!cover)continue;
  const bank=c.walk!==null&&c.walk<=2&&draw(c.i,6)<.35;
  const roll=draw(c.i,2);
  const kind=farm?(roll<.52?'grain':roll<.78?'pasture':'orchard'):zone?zone.kind:bank?'bank':
   c.height>0?(roll<.28?'scree':'high'):roll<.23?'meadow':'wood';
  const r=Math.min(p.width/2-Math.abs(c.x)-1,p.height/2-Math.abs(c.y)-1,c.span/2-.6,scale*(farm?.047:.085*(1+(tune.groveSize??0)/170))*(.52+.68*draw(c.i,3)));
  if(r<5)continue;
  const score=r*(.4+draw(c.i,4))*(farm?1.4:bank?1.1:1);
  // Avoid the usual bias towards only the largest flat clearings.
  const weight=zone&&!farm?zone.kind==='bank'?2.2:zone.alt>.26?1.65:.68+.8*zone.moisture:1;
  options.push({c,r,kind,farm,score:score*weight,zone});
 }
 // Fit compact holdings between the larger groves. Every patch stays
 // inside its own clear disk. A grove has one editable scatter source.
 options.sort((a,b)=>b.score-a.score||a.c.i-b.c.i);
 let vegetation=0,area=0;
 const target=grid.counts.clear*size*size*(cover*.003+farms*.001);
 for(const {c,r,kind,farm,zone} of options){
  if(area>=target||vegetation>=NW_SCATTER_LIMITS.sources)break;
  if(plots.some(o=>(o.x-c.x)**2+(o.y-c.y)**2<(o.r+r+1)**2))continue;
  const t=draw(c.i,5)*Math.PI,cos=Math.cos(t),sin=Math.sin(t);
  const pt=(a,b)=>({x:nwWildRound(c.x+r*(a*cos-b*sin)),y:nwWildRound(c.y+r*(a*sin+b*cos))});
  const shape=outer=>({kind:'polygon',polygons:[{outer,holes:[]}]});
  const mask=farm?shape([pt(-.74,-.57),pt(.77,-.56),pt(.68,.62),pt(-.79,.52)]):
   shape(Array.from({length:14},(_,j)=>{
    const a=j*Math.PI/7,k=.68+.16*Math.sin(3*a+t)+.15*draw(c.i,10+j);
    return pt(k*Math.cos(a),k*Math.sin(a));
   }));
  const paint=[{kind,shape:mask}];
  if(kind==='grain'){
   for(let j=-1;j<=1;j++){
    const y=j*.29;
    paint.push({kind:'furrow',shape:shape([pt(-.69,y),pt(.64,y),pt(.64,y+.035),pt(-.69,y+.035)])});
   }
  }
  let mix=nwWildMixes[kind];
  if(zone&&kind==='wood'){
   const oak=Math.round(Math.min(77,36+zone.moisture*38));
   mix={oak,pine:85-oak,shrub:15};
  }
  if(zone&&kind==='high'){
   const rock=Math.round(8+zone.alt*34);
   mix={pine:92-rock,rock,shrub:8};
  }
  let source;
  if(mix){
   const key='w'+c.i.toString(36),orchard=kind==='orchard';
   const factor=Math.max(.5,Math.min(3.5,r/33));
   const variants=Object.entries(mix).map(([name,weight])=>({key:name,weight,appearance:{kind:'builtin',key:name},
    scale:{min:factor*(orchard?.8:.58),max:factor*(orchard?.9:1.12)},rotationDegrees:{min:0,max:name==='pine'?0:360}}));
   const operations=[{key:'grove',mode:'paint',shape:mask}];
   const density=zone?Math.max(.12,Math.min(1,cover/100*(.65+zone.moisture*.7-zone.alt*.27))):.38+.0062*cover;
   source={key,name:kind+' '+(vegetation+1),algorithm:NW_SCATTER_CURRENT,seed,
    cellMetres:Math.min(100,Math.max(3.5,r/6,6*factor/(1+Math.max(0,tune.treeDensity??0)/200))),density:orchard?1:Math.min(1,density*(1+(tune.treeDensity??0)/120)),
    minSpacingMetres:0,operations,variants,suppressed:[],
    exclusions:{buildingClearanceMetres:1,roadClearanceMetres:1,pathClearanceMetres:.5,waterClearanceMetres:.5,protectedAreas:true,custom:[]}};
   vegetation++;
  }
  area+=Math.PI*r*r;plots.push({patch:c.patch,x:c.x,y:c.y,r,kind,paint,source});
 }
 return nwJoinWoodlands(plots,grid,tune.joining);
}

// RGEO-20. Fit one canopy to adjacent groves. Work from the original
// clear disks on each join so repeated simplification cannot drift.
export function nwJoinWoodlands(plots,grid,joining=0){
 const {size,sites,cols,rows}=grid;
 const trees=plots.filter(p=>p.kind==='wood'||p.kind==='high');
 const groups=new Map(trees.map(p=>[p,{members:[p],links:[],plot:p}]));
 const edges=[];
 for(const [i,a] of trees.entries())for(const b of trees.slice(i+1)){
  if(a.patch!==b.patch||a.kind!==b.kind)continue;
  const d=Math.hypot(a.x-b.x,a.y-b.y),gap=d-a.r-b.r;
  if(gap<=(.82*(a.r+b.r)+size)*(1+joining/100))edges.push({a,b,d,gap});
 }
 edges.sort((a,b)=>a.gap-b.gap);
 function fit(members,links){
  const left=Math.min(...members.map(p=>p.x-p.r)),right=Math.max(...members.map(p=>p.x+p.r));
  const bottom=Math.min(...members.map(p=>p.y-p.r)),top=Math.max(...members.map(p=>p.y+p.r));
  const cx=(left+right)/2,cy=(bottom+top)/2;
  const pitch=Math.max(size/4,(right-left)/72,(top-bottom)/72);
  const w=7+Math.ceil((right-left)/pitch),h=7+Math.ceil((top-bottom)/pitch);
  const field=new Float64Array(w*h);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const x=cx+(i-(w-1)/2)*pitch,y=cy+(j-(h-1)/2)*pitch;
   let value=-Infinity;
   for(const p of members){
    const angle=Math.atan2(y-p.y,x-p.x);
    const r=p.r*(.82+.09*Math.sin(angle*3+p.x)+.065*Math.cos(angle*5+p.y));
    value=Math.max(value,r-Math.hypot(x-p.x,y-p.y));
   }
   for(const {a,b,d} of links){
    const u=(b.x-a.x)/d,v=(b.y-a.y)/d;
    const t=Math.max(0,Math.min(1,((x-a.x)*u+(y-a.y)*v)/d));
    const bend=Math.sin(t*Math.PI),r=(1-t)*a.r+t*b.r;
    const offset=.14*r*bend*Math.sin(a.x+b.y);
    value=Math.max(value,r*(.69-.17*bend)-Math.hypot(x-a.x-u*t*d+v*offset,y-a.y-v*t*d-u*offset));
   }
   field[j*w+i]=value;
  }
  const rings=nwWildLoops({w,h,field,pitch},0);
  if(rings.length!==1)return;
  const outer=nwWildSimplify(rings[0],pitch).map(q=>({x:nwWildRound(q.x+cx),y:nwWildRound(q.y+cy)}));
  const polygons=[{outer,holes:[]}],meter=nwCreateStructureMeter();
  nwValidateAreaShape({geometry:{kind:'area',polygons}},meter);
  if(members.some(p=>nwGeometryPointLocation(p,polygons,meter)!=='inside'))return;
  // Check the final contour, including its interior. An encircled road
  // or a small island of reserved land must also veto the join.
  for(let j=Math.floor(bottom/size+rows/2);j<=Math.floor(top/size+rows/2);j++)
   for(let i=Math.floor(left/size+cols/2);i<=Math.floor(right/size+cols/2);i++){
    if(sites[j*cols+i]?.patch===members[0].patch)continue;
    const x=(i-cols/2)*size,y=(j-rows/2)*size;
    const box=[{x,y},{x:x+size,y},{x:x+size,y:y+size},{x,y:y+size}];
    if(nwGeometryPolygonsContact(polygons,[{outer:box,holes:[]}],meter))return;
   }
  for(const p of plots){
   if(members.includes(p))continue;
   const q=groups.get(p)?.plot??p;
   if(q===p&&(p.x+p.r<left||p.x-p.r>right||p.y+p.r<bottom||p.y-p.r>top))continue;
   if(nwGeometryPolygonsContact(polygons,q.paint[0].shape.polygons,meter))return;
  }
  return {kind:'polygon',polygons};
 }
 for(const edge of edges){
  const a=groups.get(edge.a),b=groups.get(edge.b);
  if(a===b||a.members.length+b.members.length>10)continue;
  const members=a.members.concat(b.members),links=[...a.links,...b.links,edge];
  let shape;
  try{shape=fit(members,links);}
  catch(e){if(nwIsCandidateRefusal(e)||nwDiagnosticCodeIs(e,'RESOURCE_EXHAUSTED'))continue;throw e;}
  if(!shape)continue;
  const first=members.reduce((p,q)=>plots.indexOf(p)<plots.indexOf(q)?p:q);
  const source={...first.source,operations:[{key:'grove',mode:'paint',shape}]};
  const plot={...first,keys:members.map(p=>p.source.key),merged:members.length-1,paint:[{kind:first.kind,shape}],source};
  const group={members,links,plot,first};
  for(const p of members)groups.set(p,group);
 }
 return plots.flatMap(p=>{
  const group=groups.get(p);
  return !group?.first?[p]:group.first===p?[group.plot]:[];
 });
}

export function nwWildCountry(city,p,tune={},cache=null){
 // Water access, road distance and occupied cells depend on the entire
 // physical draft. A shoreline edit can preserve both seed and world ID.
 const text=new TextDecoder().decode(city.bytes),doc=JSON.parse(text),{project}=doc;
 const {width,height}=p,prior=cache?.wildSurvey;
 let grid;
 if(prior&&prior.text===text&&prior.width===width&&prior.height===height)grid=prior.grid;
 else{
  grid=nwWildSurvey(project,p);
  if(cache){
   grid.sites.forEach(Object.freeze);
   Object.freeze(grid.sites);Object.freeze(grid);
   cache.wildSurvey={text,width,height,grid};
  }
 }
 const plots=nwWildLandscape(grid,p,tune),pipeline=nwStartGeneration('landscape',p);
 function build(n){
  const forestLayers=new Map();
  const chosen=plots.slice(0,n),sources=[...(doc.scatter?.sources??[])],operations=[],counts={};
  for(const {kind,paint,source} of chosen){
   counts[kind]=(counts[kind]??0)+1;
   if(source)sources.push(source);
   if(source&&(kind==='wood'||kind==='high'))forestLayers.set(source.key,'plot'+operations.length);
   for(const row of paint)operations.push({key:'plot'+operations.length,mode:'paint',shape:row.shape,
    binding:{slot:'ground.fill',libraryKey:'wild',recipeKey:row.kind}});
  }
  const palette=operations.length?nwWildFields(operations):null;
  const scatter=sources.length?{format:'mappo-scatter-state',formatVersion:1,requiredDomains:[NW_SCATTER_DOMAIN],sources}:null;
  const derived=scatter?nwEvaluateScatter(scatter,project,nwCreateStructureMeter(),palette):{instances:[]};
  const wild={counts,merged:chosen.reduce((n,p)=>n+(p.merged??0),0),patches:n,available:plots.length,instances:derived.instances.length,spacing:grid.size};
  const result={...city,recipe:p,summary:{...city.summary,wild}};
  if(!n)return result;
  const next=nwAppearanceDocumentCapabilities({...doc,palette,...(scatter?{scatter}:{})},nwCreateStructureMeter());
  const {bytes,view,planning}=pipeline.admit(next);
  return {...result,bytes,plan:view.plan,planning,wilderness:{forestLayers,sources,palette,joined:Object.fromEntries(chosen.filter(p=>p.keys).map(p=>[p.source.key,p.keys])),instances:derived.instances,project}};
 }
 // Keep the longest deterministic prefix admitted by the native meters.
 let lo=0,hi=plots.length,n=hi,best;
 while(lo<=hi){
  try{best=build(n);lo=n+1;}
  catch(e){
   if(!n||!nwDiagnosticCodeIs(e,'RESOURCE_EXHAUSTED'))throw e;
   hi=n-1;
  }
  n=Math.floor((lo+hi)/2);
 }
 return best;
}


// Forest edits stay separate from the accepted map and preset. Moving a
// handle only changes the ground preview. Keep the original scattered trees
// for undo and defer a fresh distribution until a deliberate reroll.
export function nwForestOutline(city,key,polygons){
 const wild=city.wilderness,layer=wild?.forestLayers.get(key);
 if(!layer)throw Error('Choose a forest.');
 const shape={kind:'polygon',polygons};
 nwValidatePaletteShape(shape,nwCreateStructureMeter());
 const drafts=new Map(city.forestDrafts);
 drafts.set(key,shape);
 return {...city,forestDrafts:drafts};
}

function forestPaint(palette,changes){
 return {...palette,paintLayers:palette.paintLayers.map(layer=>layer.key!=='wild'?layer:{
  ...layer,operations:layer.operations.map(op=>changes.has(op.key)?{...op,shape:changes.get(op.key)}:op)
 })};
}

export function nwForestPreview(city){
 const wild=city.wilderness;
 if(!city.forestDrafts?.size)return wild;
 const paint=new Map();
 for(const [key,shape] of city.forestDrafts)paint.set(wild.forestLayers.get(key),shape);
 const instances=wild.instances.filter(tree=>{
  const shape=city.forestDrafts.get(tree.sourceKey);
  return !shape||nwGeometryPointLocation({x:tree.x,y:tree.y},shape.polygons,nwCreateStructureMeter())==='inside';
 });
 return {...wild,palette:forestPaint(wild.palette,paint),instances};
}

// Preserve the generated recipe for a true reset and absolute (not
// cumulative) tree scaling. The native scatter source carries the result.
export function nwForestDefaults(source){
 const weight=key=>source.variants.find(v=>v.key===key)?.weight??0;
 const pine=weight('pine'),trees=pine+weight('oak');
 return {density:Math.round(source.density*100),size:100,pine:Math.round(100*pine/trees)};
}
function nwSetForestMix(source,base,settings){
 const {density,size,pine}=settings;
 if(![density,size,pine].every(Number.isInteger)||density<0||density>100||size<50||size>150||pine<0||pine>100)
  throw Error('Invalid forest settings.');
 const defaults=nwForestDefaults(base);
 source.density=density===defaults.density?base.density:density/100;
 const trees=base.variants.filter(v=>v.key==='pine'||v.key==='oak');
 const total=trees.reduce((sum,v)=>sum+v.weight,0);
 const adjusted=new Map();
 if(pine===defaults.pine){
  for(const v of trees)adjusted.set(v.key,v.weight);
 }else{
  const n=pine===0?0:pine===100?total:Math.max(1,Math.min(total-1,Math.round(total*pine/100)));
  if(n)adjusted.set('pine',n);
  if(n<total)adjusted.set('oak',total-n);
 }
 const scale=n=>Math.max(.25,Math.min(4,n*size/100));
 source.variants=base.variants.filter(v=>!trees.includes(v));
 for(const [key,weight] of adjusted){
  const original=trees.find(v=>v.key===key)??trees[0];
  source.variants.push({key,weight,appearance:{kind:'builtin',key},
   scale:size===100?original.scale:{min:scale(original.scale.min),max:scale(original.scale.max)},
   rotationDegrees:{min:0,max:key==='pine'?0:360}});
 }
 if(size===100&&pine===defaults.pine)source.variants=base.variants;
}

// A right-click commits only the chosen grove. Use world also folds any
// pending outline edits into the map, retaining their existing seeds.
export function nwCommitForests(city,key=null,seed=null,stepped=false,settings=null){
 const steps=nwForestSteps(city,key,seed,settings);
 return stepped?steps:nwFinishStudioSteps(steps);
}
function* nwForestSteps(city,key,seed,settings){
 if(key===null&&!city.forestDrafts?.size)return city;
 const wild=city.wilderness,doc=JSON.parse(new TextDecoder().decode(city.bytes));
 const drafts=new Map(city.forestDrafts),paint=new Map(),forestSettings=new Map(city.forestSettings);
 for(const k of key===null?[...drafts.keys()]:[key]){
  const layer=wild.forestLayers.get(k),source=doc.scatter.sources.find(s=>s.key===k);
  const ground=doc.palette.paintLayers.find(l=>l.key==='wild')?.operations.find(o=>o.key===layer);
  if(!source||!ground||source.operations[0]?.key!=='grove')throw Error('Forest is no longer available.');
  if(drafts.has(k)){
   const shape=drafts.get(k);
   source.operations[0].shape=shape;paint.set(layer,shape);drafts.delete(k);
  }
  if(k===key&&settings){
   const base=forestSettings.get(k)?.base??{density:source.density,variants:source.variants};
   nwSetForestMix(source,base,settings);
   forestSettings.set(k,{base,values:{...settings}});
  }
  // A null seed changes the settings without rerolling the grove.
  if(k===key&&seed!==null)source.seed=source.seed===seed?(seed+1)>>>0:seed;
 }
 doc.palette=forestPaint(doc.palette,paint);
 yield [25,'Placing trees and plants'];
 const {instances}=nwEvaluateScatter(doc.scatter,doc.project,nwCreateStructureMeter(),doc.palette);
 yield [61,'Checking forest placement'];
 const {bytes,view,planning}=nwStartGeneration('landscape',city.recipe).admit(doc);
 const summary={...city.summary,wild:{...city.summary.wild,instances:instances.length}};
 return {...city,bytes,plan:view.plan,planning,summary,forestDrafts:drafts,forestSettings,
  wilderness:{...wild,sources:doc.scatter.sources,palette:doc.palette,instances,project:doc.project}};
}
