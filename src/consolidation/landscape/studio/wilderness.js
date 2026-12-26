// studio · wilderness
import {
  NW_SCATTER_CURRENT, NW_SCATTER_DOMAIN, NW_SCATTER_LIMITS, nwAppearanceDocumentCapabilities, nwCreateStructureMeter,
  nwDiagnosticCodeIs, nwOnMap, nwJoinWoodlands, nwNaturalRelief, nwScatterStream, nwStartGeneration, nwWildFields,
  nwWildMixes, nwWildRound, nwWildSurvey,
} from "mappo:native";
import {
  highlandBands,
} from "../highlands/bands.js";
import {
  nwEvaluateScatter,
} from "../forest/scatter.js";

export function nwWildLandscape(grid,p,tune,levels=null){
 const {seed,cover,farms}=p.wild;
 const draw=(i,k)=>nwScatterStream('wild',seed,i,k,0x9e3779b9)/4294967296;
 const {sites,size,cells}=grid,plots=[];
 const scale=Math.sqrt(p.width*p.height);
 const options=[],natural=nwNaturalRelief(p.form);
 const summit=sites.reduce((h,c)=>Math.max(h,c?.height??0),1);
 const treeLine=Math.max(12,summit);
 const relative=c=>levels?.get(cells[c.i]?.bandId)?.alt??c.height/treeLine;
 const wind=draw(0,41)*Math.PI*2;
 // Moisture varies continuously across adjoining cells. River banks
 // follow same-shelf walking distance, so cliffs interrupt the corridor.
 function habitat(c){
  const wet=c.walk===null?0:Math.exp(-c.walk*size/(scale*.045));
  const x=c.x/scale,y=c.y/scale,alt=relative(c);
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
  const exposure=Math.max(0,relative(c));
  const kind=exposure>=.82?'scree':farm?(roll<.52?'grain':roll<.78?'pasture':'orchard'):zone?zone.kind:bank?'bank':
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
  const exposure=Math.max(0,relative(c));
  if(exposure>=.82&&kind==='scree')mix={rock:100};
  if(kind==='high'){
   const rock=Math.round(8+exposure*34);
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
    cellMetres:Math.min(100,Math.max(3.5,r/6,6*factor/(1+Math.max(0,tune.treeDensity??0)/200))),density:orchard?1:Math.min(1,density*(1+(tune.treeDensity??0)/120))*
     (exposure>=.82?.21:1-.52*Math.max(0,(exposure-.38)/.44)),
    minSpacingMetres:0,operations,variants,suppressed:[],
    exclusions:{buildingClearanceMetres:1,roadClearanceMetres:1,pathClearanceMetres:.5,waterClearanceMetres:.5,protectedAreas:true,custom:[]}};
   vegetation++;
  }
  area+=Math.PI*r*r;plots.push({patch:c.patch,x:c.x,y:c.y,r,kind,paint,source});
 }
 return nwJoinWoodlands(plots,grid,tune.joining);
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
 const levels=city.plan?highlandBands(city.plan,project.world.entities):null;
 const plots=nwWildLandscape(grid,p,tune,levels),pipeline=nwStartGeneration('landscape',p);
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
  if(derived.instances.some(v=>!nwOnMap(p,v)))throw Error('Generated vegetation would extend beyond the map. Move the forest inward.');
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
