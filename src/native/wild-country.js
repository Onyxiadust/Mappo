// RGEO-12. Only the appearance envelope changes after the last physical
// stage. Survey complete cells, including the unbuilt parts of reserves.
import {nwNaturalRelief} from './earth.js';
import {nwSurveyExtent} from './topography.js';
import {nwRankDraft} from './great-survey.js';
import {nwCreateStructureMeter} from './engine/world-structure.js';
import {nwDiagnosticCodeIs} from './engine/world-diagnostic.js';
import {nwAppearanceDocumentCapabilities} from './engine/preview-host.js';
import {NW_SCATTER_CURRENT,NW_SCATTER_DOMAIN,NW_SCATTER_LIMITS,nwScatterStream,nwEvaluateScatter} from './engine/world-scatter.js';
import {nwStartGeneration} from './generation-foundation.js';

function nwWildSurvey(project,p){
 const {width,height}=p;
 // Town parcels and houses are inside their reserve. Keep all rural
 // obstacles and every road, bridge and access path in the survey.
 const owned=new Set(project.world.relations.filter(r=>r.kind==='admin-owner').map(r=>r.sourceId));
 const entities=project.world.entities.filter(e=>!(['parcel','building'].includes(e.kind)&&owned.has(e.id)));
 const ground={...project,world:{...project.world,entities}};
 let size=Math.max(12,Math.ceil(Math.max(width,height)/96));
 for(;;){
  try{
   const m=nwCreateStructureMeter();
   return nwRankDraft(nwSurveyExtent(ground,width,height,size,m,true),m);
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
function nwWildLandscape(grid,p){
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
  const r=Math.min(c.span/2-.6,scale*(farm?.047:.085)*(.52+.68*draw(c.i,3)));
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
    cellMetres:Math.min(100,Math.max(3.5,r/6,6*factor)),density:orchard?1:density,
    minSpacingMetres:0,operations,variants,suppressed:[],
    exclusions:{buildingClearanceMetres:1,roadClearanceMetres:1,pathClearanceMetres:.5,waterClearanceMetres:.5,protectedAreas:true,custom:[]}};
   vegetation++;
  }
  area+=Math.PI*r*r;plots.push({x:c.x,y:c.y,r,kind,paint,source});
 }
 return plots;
}

export function nwWildCountry(city,p){
 const doc=JSON.parse(new TextDecoder().decode(city.bytes)),{project}=doc;
 const grid=nwWildSurvey(project,p),plots=nwWildLandscape(grid,p),pipeline=nwStartGeneration('landscape',p);
 function build(n){
  const chosen=plots.slice(0,n),sources=[...(doc.scatter?.sources??[])],operations=[],counts={};
  for(const {kind,paint,source} of chosen){
   counts[kind]=(counts[kind]??0)+1;
   if(source)sources.push(source);
   for(const row of paint)operations.push({key:'plot'+operations.length,mode:'paint',shape:row.shape,
    binding:{slot:'ground.fill',libraryKey:'wild',recipeKey:row.kind}});
  }
  const palette=operations.length?nwWildFields(operations):null;
  const scatter=sources.length?{format:'mappo-scatter-state',formatVersion:1,requiredDomains:[NW_SCATTER_DOMAIN],sources}:null;
  const derived=scatter?nwEvaluateScatter(scatter,project,nwCreateStructureMeter(),palette):{instances:[]};
  const wild={counts,patches:n,available:plots.length,instances:derived.instances.length,spacing:grid.size};
  const result={...city,recipe:p,summary:{...city.summary,wild}};
  if(!n)return result;
  const next=nwAppearanceDocumentCapabilities({...doc,palette,...(scatter?{scatter}:{})},nwCreateStructureMeter());
  const {bytes,view,planning}=pipeline.admit(next);
  return {...result,bytes,plan:view.plan,planning,wilderness:{sources,palette,instances:derived.instances,project}};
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
