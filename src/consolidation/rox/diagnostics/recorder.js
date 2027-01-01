// One observation per foreground animation interval. Charge synchronous work
// exclusively, including when a review paints or triggers nested validation.
import {canvas,camera,doc,gesture,host,integration,lastSize,saveWorkspace,watchFailures,watchPanel,watchStorage,win} from 'mappo:context';
import {nwPaletteRenderBounds} from 'mappo:native';
import {nwStudioBundle} from '../worker.js';
import {nwLedgerMeasure} from '../../editor/diagnostics/ledger.js';

export const royalWatch=(()=>{
 // The packaged editor and the offline file share this identifier even
 // after the file is renamed. Keep earlier values on restored incidents.
 const build='ROX-01';
 const phases=new Set(['river-scope','history-before','public-space','shore-placement','bank-proof','yard-model','yard-count','yard-placement','yard-scatter','studio-view','studio-prepare','studio-plant','studio-yards','geometry','relationships','canonical','canonical-seal','coordinator-candidate',
  'coordinator-proof','review-candidate','review-proof','render-plan','apply-reconstruction','apply-proof',
  'history-review','review','transaction','undo','redo','open','generate','scene','presentation',
  'elevation-grid','elevation-shade','elevation-mesh','elevation-contours','elevation-slope',
  'terrain','water','roads','buildings','decorations','labels','overlays','engine','wildlife','cache-copy','draft-replay','contours','settlement-ground','habitat-field','habitat-marks','keyboard','camera-layer','camera-copy','camera-overview','camera-snapshot','habitat-stain','zoom-compose','zoom-reuse',
  'pan-compose','motion-ground','camera-warm','camera-dispatch','camera-local']);
 const actions=new Set(['select','pan','drag','zoom','edit','command','generate','open','undo','redo',
  'label','decoration','move','nudge','review','transaction','idle','hover','resize']);
 const counters=['bankFold','shoreReuse','riverLocal','riverBroad','riverSkipped','riverChecked','riverCanvas','bankGround','bankPadded','bankFallback','bankDeferred','yardModelReuse','bankGuide','bankArtwork','yardFrozen','yardHit','yardSurvey','yardReuse','yardRebuilt','yardShared','yardSkipped','studioProject','studioDetail','studioReturn','studioResize','studioReproject','studioFallback','stillHit','stillMiss','stillInvalidated','stillRebuilt','terrainHit','terrainMiss',
  'terrainRebuilt','roofHits','roofMisses','roofBypassed','draftHit','draftCapture','draftMotion','draftBypass',
  'draftCold','draftViewChanged','draftSourceChanged','draftDisplayChanged','draftLost','draftDisabled',
  'draftUnsupported','draftTooLarge','habitatHits','habitatMisses','renders','hoverReplay','dragReplay',
  'nudgeTaps','mergedTaps','nudgeFrames','nudgeReviews','reviewedTaps','moveReviews','replacedReviews',
  'keyboardReplay','zoomReuse','zoomCompose','habitatShared','moveApply','validatedReuse','continuedNudge',
  'countryHit','countryMiss','acceptedArtwork','elevationHit','elevationPromoted',
  'shadeCells','reliefSkipped','reliefShared','habitatSparse','heightFold','elevationCells','elevationReused','elevationGuide','elevationReview',
  'cameraDirect','cameraPass','cameraSelection','cameraHistory','cameraBuffer','cameraCompose',
  'panStrip','panSavedPixels','panFull','panReturnMiss','panBudgetMiss','panStripReset',
  'warmSlice','warmCancel','warmReady','warmSurfaceReuse','panSurfaceReuse',
  'heightReviewReuse','heightReviewMismatch','heightReviewDisplay','heightReviewCold','heightReviewPose',
  'heightFallback','heightChanged','heightMultiple','heightDisplay','heightSource','heightGuard',
  'habitatColumns','habitatColumnHits','habitatColumnMisses','habitatRowReuse','gridNodeReuse','gridNodeFit',
  'panReturn','motionGroundHit','motionGroundMiss','heightArtwork','habitatRecycled','habitatFringe','gridReused',
  'cameraCovered','cameraReturn','cameraWorker','cameraPending','cameraRepeat','cameraLayer','cameraCopy',
  'cameraFallback','cameraNewSheet','gestureFold','terrainGuide','reviewFold','habitatSamples','habitatRetained'];
 const allowed={surface:['studio','editor'],precedingDraw:['stationary','navigate','restore'],coverage:['no-spans','timed'],mode:['artistic','hybrid','physical'],state:['keyboard','review','live','draft','accepted'],
  stage:['navigate','restore','stationary'],path:['direct','still','capture','motion','replay','adaptive'],
  camera:['sheet','direct','worker','waiting','restored','layer','copy'],
  bypass:['preview-off','display','terrain-mode','draft','live','marquee','roof','mountain','decoration','overview','surface','no-worker'],
  edit:['river-vertex','water-vertex','vertex','height','nudge','move','label','appearance','road','other','none']};
 function cleanRender(input){
  const out={};
  for(const [key,list] of Object.entries(allowed))if(list.includes(input?.[key]))out[key]=input[key];
  for(const key of ['inputDelayMs','callbackDelayMs','beforeWorkMs','afterWorkMs','toTaskMs','afterTaskMs','watchMs','queueMs','rafIntervalMs','sinceDrawMs','priorFrameMs','drawTaskDelayMs','sinceDrawTaskMs',
   'drawMicrotaskMs','drawToFrameMs','inputToFrameMs','inputMicrotaskMs','maxUnmeasuredGapMs','warmSliceMaxMs'])
   if(valid(input?.[key]))out[key]=round(input[key]);
  return out;
 }
 const levels=['20–49','50–99','100–249','250–499','500–999','1000+'];
 const metrics=['entities','relationships','visibleAreas','visibleRoads','visiblePaths','zoom','width','height','pixelRatio'];
 const valid=n=>Number.isFinite(n)&&n>=0;
 const round=n=>Math.round(n*100)/100;
 // Reconstruct only the closed numeric schema on recovery. Never export
 // arbitrary text, object identifiers or fields from browser storage.
 // Preserve the original browser, build and layer counters on old reports.
 function restore(r){
  if(!valid(r.at)||!valid(r.thresholdMs)||!valid(r.durationMs)||!valid(r.unaccountedMs)||!actions.has(r.action)||
   !Number.isInteger(r.level)||!levels[r.level]||typeof r.intensive!=='boolean'||
   !Array.isArray(r.recent)||!Array.isArray(r.trace)||r.recent.length>8||r.trace.length>96||
   !['Firefox','Chromium','Safari','Other'].includes(r.browser)||!valid(r.major)||![build,'RST-17','RST-14C','RL-17','RL-16','RL-15','RL-14','RGS-02','RGS-01','RFOR-01','RBAR-01','RVXII-10','RVXI-10','RVX-10','RVIX-10','RVVIII-10','RVVII-10','RVVI-09','RVV-08','RWATCH-04'].includes(r.build))return null;
  const out={index:r.index,at:r.at,build:r.build,render:cleanRender(r.render),browser:r.browser,major:r.major,level:r.level,
   thresholdMs:r.thresholdMs,action:r.action,durationMs:r.durationMs,unaccountedMs:r.unaccountedMs,intensive:r.intensive,
   map:{},selfMs:{},cache:{},recent:[],trace:[]};
  for(const [target,keys] of [['map',metrics],['selfMs',phases],['cache',counters]]){
   for(const k of keys)if(valid(r[target]?.[k]))out[target][k]=r[target][k];
  }
  for(const a of r.recent)if(actions.has(a?.action)&&valid(a.agoMs))out.recent.push({action:a.action,agoMs:a.agoMs});
  for(const t of r.trace)if(phases.has(t?.phase)&&valid(t.startMs)&&valid(t.selfMs))
   out.trace.push({phase:t.phase,startMs:t.startMs,selfMs:t.selfMs});
  return out;
 }
 const store=watchStorage(restore),state=store.state;
 // Worker elapsed times overlap foreground intervals. Keep their bounded,
 // numeric aggregates separate from exclusive main-thread self times.
 let studioStats={},studioRuns=[];
 // Alpha evidence is tab-local. Only the original bounded incident schema
 // goes to watchStorage. Retain no edits, IDs, exception text or recipes.
 const edits=new Set([
  'building-label','building-create','building-edit','building-height','building-style','roof-setting',
  'access-move','adaptive-move','coordinated-move','group-translate','translate','translate-direct',
  'move','rotate','scale','formation','replicate','frontage','vertex-frontage','vertex-insert',
  'vertex-delete','vertex-move','edge-move','path-point-insert','path-point-delete','path-point-move',
  'road-create','road-draw','road-width','road-reshape','road-retire','road-split','junction-create',
  'junction-retire','junction-move','junction-weld','bridge-create','bridge-edit','bridge-retire',
  'terrain-height','terrain-reshape','land-create','land-reshape','land-split','container-create',
  'container-retire','container-reshape','water-create','water-reshape','retire','group-retire',
  'policy','canvas-appearance','canvas-appearance-edit','city-palette','decoration-add','decoration-move',
  'admin-attach','admin-detach','admin-reassign','character-setting','property-use','mountain-setting',
  'land-create-polygon','land-reshape-polygon','land-shared-edge','land-merge','container-create-polygon',
  'terrain-create','terrain-copy','terrain-slope','terrain-ramp','terrain-transform','terrain-retire',
  'path-create','access-disconnect','access-reconnect','access-regenerate','water-translate','water-crossing',
  'road-merge','road-create-crossroads','road-finish','automatic-crossing','crossing-create',
  'bridge-carrier-retire','bridge-customize','bridge-end-adjust','bridge-reshape','building-ring-add',
  'building-image-create','building-image-attach','building-image-align','building-image-remove',
  'asset-capture','asset-detach','asset-functionalize','asset-import','asset-instantiate','asset-remove-preserve',
  'asset-rename','scatter-convert','scatter-edit','artwork-catalogue-edit','artwork-matching-edit',
  'theme-import','theme-update-bundle','canvas-preset-install','canvas-preset-update','canvas-preset-untrack'
 ]);
 const operations=[],errors=[],draws=[],failures=watchFailures();
 function rejected(...args){
  try{if(active)failures.capture(...args);}catch{/* Reporting cannot change the rejected edit. */}
 }
 let generation=null,drawIndex=0;
 function clearSession(){
  failures.clear();
  operations.length=errors.length=draws.length=drawIndex=0;
  generation=null;studioStats={};studioRuns=[];
 }
 function record(list,item,limit){
  if(list.length===limit)list.shift();
  list.push({at:Date.now(),...item});
 }
 function accepted(action,operation){
  if(!active)return;
  if(action==='open'||action==='generate'){generation=null;failures.clear();}
  if(!['open','generate','apply','undo','redo','save'].includes(action))return;
  const row={action};
  if(action==='apply')row.operation=edits.has(operation)?operation:'other';
  record(operations,row,48);
 }
 function failure(stage,code,committed=false){
  if(!active)return;
  const source=['runtime','subscriber','command','presentation','repair','studio','preset','recovery','file','publish'].includes(stage)?stage:'other';
  const safe=integration.api.diagnosticCodes.includes(code)?code:'UNEXPECTED';
  record(errors,{stage:source,code:safe,committed:committed===true},20);
 }
 function remember(recipe,source){
  if(!active||!recipe)return;
  const plan=recipe.regionPlan;
  const values={land:recipe.seed,water:recipe.water?.seed??recipe.waterSeed,plan:plan?.seed??recipe.founding?.seed,
   street:plan?.streetSeed,parcel:plan?.parcelSeed,building:plan?.buildingSeed,character:recipe.settlementCharacter?.seed,
   countryside:recipe.wild?.seed,settlement:plan?.town?.seed};
  const seeds={};
  for(const [k,v] of Object.entries(values))if(Number.isSafeInteger(v)&&v>=0&&v<=4294967295)seeds[k]=v;
  generation=Object.keys(seeds).length?{session:host.view()?.session,source:source==='accepted'?'accepted':'preview',seeds}:null;
 }
 function seedSource(){
  return generation&&generation.session===host.view()?.session?generation.source:null;
 }
 function snapshot(){
  const world=host.view()?.document.project.world;
  const byKind={};
  for(const e of world?.entities??[])byKind[e.kind]=(byKind[e.kind]??0)+1;
  const system=win.navigator.userAgent;
  const os=/Android/.test(system)?'Android':/iPhone|iPad|iPod/.test(system)?'iOS':/Windows/.test(system)?'Windows':
   /CrOS/.test(system)?'ChromeOS':/Macintosh|Mac OS X/.test(system)?'macOS':/Linux/.test(system)?'Linux':'Other';
  const ordered=draws.slice(drawIndex).concat(draws.slice(0,drawIndex));
  const sorted=ordered.slice().sort((a,b)=>a-b);
  const render={samples:ordered.length};
  if(sorted.length)Object.assign(render,{lastMs:ordered.at(-1),meanMs:round(sorted.reduce((a,b)=>a+b,0)/sorted.length),
   p95Ms:sorted[Math.ceil(sorted.length*.95)-1],maxMs:sorted.at(-1)});
  return {
   version:1,appVersion:'0.4.0-dev',schemaVersion:integration.api.schemaVersion,
   environment:{browser,major,os,screenWidthCssPx:win.screen?.width??null,screenHeightCssPx:win.screen?.height??null,
    viewportWidthCssPx:win.innerWidth,viewportHeightCssPx:win.innerHeight,devicePixelRatio:win.devicePixelRatio||1,
    visualScale:win.visualViewport?.scale??null,canvasWidthPx:canvas.width,canvasHeightPx:canvas.height},
   map:{entities:world?.entities.length??0,relationships:world?.relations.length??0,byKind},
   operations:operations.slice(),errors:errors.slice(),render,
   timingScope:'Editor draw elapsed time covers the last 120 scenes. Studio timings and actions cover this session since Clear. Saved spikes can include earlier sessions and their recent action names.'
  };
 }
 // Hash only the shipped inline program, on explicit export. The milestone
 // stays available on file origins where SubtleCrypto is unavailable.
 let scriptDigest;
 async function fingerprint(){
  if(scriptDigest)return scriptDigest;
  try{
   const source=nwStudioBundle;
   if(!source||!win.crypto?.subtle)return null;
   const digest=await win.crypto.subtle.digest('SHA-256',new win.TextEncoder().encode(source));
   return scriptDigest=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
  }catch{return null;}
 }
 async function download({includeMap,includeSeeds,historyVersion,atFailure,feedback}){
  const data=report();
  data.alpha=snapshot();
  if(includeSeeds){
   const source=seedSource();
   if(!source)throw new Error('No generation available');
   data.reproduction={source,seeds:{...generation.seeds}};
  }
  // Seal the incident and timing snapshot before the asynchronous digest.
  const captured=win.structuredClone(data);
  if(includeMap)captured.archive=JSON.parse(integration.api.world.exportArchive(saveWorkspace()));
  if(historyVersion!==undefined)failures.attach(captured,historyVersion,atFailure);
  if(feedback)captured.feedback=feedback;
  captured.alpha.scriptSha256=await fingerprint();
  return captured;
 }
 const clear=store.clear;
 store.clear=()=>{clearSession();clear();};
 function studio(kind,values){
  if(!active||!values||!['overview','worker','local','motion','paint','present','terrain','regional','settlement','forest','road','lake-outline','town-outline','forest-outline','river','prepare','handoff','cancelled','delivery','discarded','commit','preflight'].includes(kind))return;
  const row=studioStats[kind]??={count:0};
  row.count++;
  // Keep the last calls distinct. In particular, the random opener must
  // never be subtracted from the imported preset's aggregate maximum.
  const run={kind};
  for(const name of ['total','plant','yards','draw','wait','culled','reuse','setup','land','sites','centers','streets','lots','hills','districts',
    'vegetation','finish','encode','open','probe','admissions','bytes','encoded','hits','misses','omitted','delivery','physicalReuse','layoutReuse','fitReuse','stage','decode','reads','stageRows','readRows','moveReview','moveApply','roadReview','wardReview','yardReuse','present','publish','selection','recovery']){
   const value=values[name];if(!valid(value))continue;
   const item=row[name]??={sum:0,max:0,count:0};
   run[name]=round(value);
   item.count++;item.sum=round(item.sum+value);item.max=round(Math.max(item.max,value));
  }
  if(['paint','present','motion','worker'].includes(kind))return;
  if(Array.isArray(values.candidates)&&values.candidates.length){
   run.candidates=values.candidates.slice(0,32).map(raw=>{
    const entry={};
    for(const key of ['phase','entities','relations','sameGeometry','sameRelations','work','bytes','encode','open','probe','total','accepted','failure','reuse'])
     if(valid(raw?.[key]))entry[key]=round(raw[key]);
    return entry;
   });
  }
  studioRuns.push(run);
  if(studioRuns.length>32)studioRuns.shift();
 }
 const ua=win.navigator.userAgent.match(/(?:Chrome|Chromium)\/(\d+)/);
 const browser=ua?'Chromium':'Other';
 const major=ua?Number(ua[1]):0;
 const clock=()=>win.performance.now();
 let recent=[],times={},cache={},trace=[],last=null,raf=null,active=false,refresh=()=>{};
 let top=null,segment=0,render={},first=null,finished=null;
 // A single task marker splits time following camera work at the next
 // event-loop opportunity. Ignore late markers and superseded draws.
 let marker=null,yielded=null,draw=null,inputAt=null,lastMeasured=null,largestGap=0,previousStamp=null,previousDuration=null,priorDraw=null;
 function cameraPath(path,reason){
  if(!active)return;
  if(path)render.camera=path;
  if(reason)render.bypass=reason;
 }
 function queued(ms){if(active&&valid(ms))render.queueMs=ms}
 function describe(mode,state,stage,operation){
  if(!active)return;
  count('renders');
  if(stage==='navigate'||stage==='restore'||stage==='stationary'){
   // A nested scene can finish before the enclosing transaction or
   // later idle work. Bind both clock markers to the actual scene token.
   const current=draw={stage,token:top,at:null,task:null,micro:null};
   if(win.queueMicrotask)win.queueMicrotask(()=>{
    if(active&&current.at!==null&&(current===draw||current===priorDraw))current.micro=clock();
   });
   // Keep the task marker through subsequent frame ticks. A paint can
   // finish immediately before one callback and delay the following one.
   if(marker!==null){win.clearTimeout?.(marker);marker=null}
   yielded=null;
   if(marker===null&&win.setTimeout)marker=win.setTimeout(()=>{
    marker=null;
    if(!active||current.at===null||current!==draw&&current!==priorDraw)return;
    current.task=clock();
    if(current===draw)yielded=current.task;
   },0);
  }
  const edit=['river-vertex','water-vertex','vertex'].includes(operation)?operation:operation==='terrain-height'?'height':operation==='nudge'?'nudge':!operation?'none':operation==='building-label'?'label':
   ['access-move','adaptive-move','coordinated-move','group-translate','translate','translate-direct','move','rotate','scale'].includes(operation)?'move':
   ['roof-setting','canvas-appearance','city-palette'].includes(operation)?'appearance':
   ['road-width','road-reshape','road-create','road-draw'].includes(operation)?'road':'other';
  Object.assign(render,{mode,state,stage,edit,path:'direct'});
 }
 function route(path){if(active)render.path=path}
 function resetWork(){
  render={};first=finished=yielded=draw=inputAt=lastMeasured=null;largestGap=0;
 }
 function note(action){
  if(!active||!actions.has(action))return;
  const at=clock(),prior=recent.at(-1);
  if(prior?.action===action&&at-prior.at<180)prior.at=at;
  else{if(recent.length===8)recent.shift();recent.push({action,at});}
 }
 function account(now){
  if(!top)return;
  const ms=now-segment;
  times[top.phase]=(times[top.phase]??0)+ms;
  if(state.intensive&&trace.length<96)trace.push({phase:top.phase,startMs:round(Math.max(0,segment-last)),selfMs:round(ms)});
 }
 function begin(phase){
  if(!active)return null;
  const now=clock();
  if(!top&&lastMeasured!==null)largestGap=Math.max(largestGap,now-lastMeasured);
  account(now);segment=now;first??=now;
  const token={phase:phases.has(phase)?phase:'engine',parent:top};
  if(phase==='scene')token.sceneStart=now;
  return top=token;
 }
 function end(token){
  if(!token||!active||top!==token)return;
  const now=clock();account(now);segment=now;top=token.parent;
  if(token.sceneStart!==undefined){draws[drawIndex]=round(now-token.sceneStart);drawIndex=(drawIndex+1)%120;}
  if(draw&&draw.at===null&&(draw.token===token||!draw.token&&!top)){
   draw.at=now;draw.token=null;
  }
  if(!top)finished=lastMeasured=now;
 }
 function step(token,phase){
  if(!token||top!==token)return;
  const now=clock();account(now);segment=now;token.phase=phase;
 }
 function count(key,n=1){if(active&&valid(n)&&n)cache[key]=(cache[key]??0)+n}
 const viewportCounts=new WeakMap();
 function context(){
  const inStudio=doc.getElementById('nw-studio')?.open;
  render.surface=inStudio?'studio':'editor';
  const snapshot=inStudio?nwLedgerMeasure.studioFrame:null;
  if(inStudio&&!snapshot)return {};
  const view=snapshot?.scene??host.view();
  const world=inStudio?view.wilderness?.project?.world:view?.document.project.world;
  const eye=snapshot?.camera??camera;
  const width=snapshot?.w??win.innerWidth,height=snapshot?.h??win.innerHeight,zoom=eye?.zoom||0;
  const map={width,height,zoom:round(zoom),pixelRatio:win.devicePixelRatio||1};
  if(world){map.entities=world.entities.length;map.relationships=world.relations.length;}
  else if(!inStudio){map.entities=map.relationships=0;}
  if(!view?.plan||!zoom)return map;
  // Count intersecting bounding boxes only on an incident. Coordinates
  // are transient and never leave the renderer.
  const w=(snapshot?.w??lastSize?.width??width)/(2*zoom),h=(snapshot?.h??lastSize?.height??height)/(2*zoom);
  const prior=viewportCounts.get(view.plan);
  if(prior&&prior.w===w&&prior.h===h&&prior.x===eye.x&&prior.y===eye.y)return {...map,...prior.counts};
  function visible(points){
   if(!points.length)return false;
   const box=nwPaletteRenderBounds(points);
   return box.x1>=eye.x-w&&box.x0<=eye.x+w&&box.y1>=eye.y-h&&box.y0<=eye.y+h;
  }
  let areas=0,roads=0,paths=0;
  for(const a of view.plan.areas)if(a.polygons.some(p=>visible(p.outer)))areas++;
  for(const r of view.plan.roads)if(visible(r.points))roads++;
  for(const r of view.plan.paths)if(visible(r.points))paths++;
  const counts={visibleAreas:areas,visibleRoads:roads,visiblePaths:paths};
  viewportCounts.set(view.plan,{x:eye.x,y:eye.y,w,h,counts});
  return {...map,...counts};
 }
 function tick(stamp){
  if(!active)return;
  raf=win.requestAnimationFrame(tick);
  if(doc.hidden){reset();return}
  const now=clock();
  if(last===null){last=now;resetWork();times={};cache={};trace=[];return}
  const ms=now-last;
  if(ms>=20){
   const level=ms<50?0:ms<100?1:ms<250?2:ms<500?3:ms<1000?4:5;
   state.bins[level]++;
   if(ms>=state.threshold){
    const selfMs={};let accounted=0;
    for(const [key,value] of Object.entries(times)){selfMs[key]=round(value);accounted+=value}
    const history=recent.filter(a=>now-a.at<=10000).map(a=>({action:a.action,agoMs:round(now-a.at)}));
    let map={};
    try{map=context()}catch{/* A document replacement may have no view. */}
    const activity=recent.findLast(a=>a.at>=last-120&&!['hover','command','transaction'].includes(a.action));
    const latest=recent.at(-1);
    // Delays overlap recorded spans. Keep them separate from exclusive work.
    if(valid(stamp)&&stamp<=now){
     render.callbackDelayMs=now-stamp;
     if(previousStamp!==null&&stamp>=previousStamp)render.rafIntervalMs=stamp-previousStamp;
    }
    render.coverage=first===null?'no-spans':'timed';
    if(previousDuration!==null)render.priorFrameMs=previousDuration;
    if(priorDraw&&last-priorDraw.at<=1000){
     render.precedingDraw=priorDraw.stage;
     render.sinceDrawMs=now-priorDraw.at;
     if(priorDraw.task!=null){
      render.drawTaskDelayMs=priorDraw.task-priorDraw.at;
      render.sinceDrawTaskMs=now-priorDraw.task;
     }
    }
    if(priorDraw&&render.precedingDraw&&priorDraw.micro!==null)
     render.drawMicrotaskMs=priorDraw.micro-priorDraw.at;
    if(draw?.at!=null)render.drawToFrameMs=now-draw.at;
    if(inputAt!==null)render.inputToFrameMs=now-inputAt;
    if(largestGap>0)render.maxUnmeasuredGapMs=largestGap;
    if(first!==null)render.beforeWorkMs=first-last;
    if(finished!==null){
     render.afterWorkMs=now-finished;
     if(yielded!==null&&yielded>=finished&&yielded<=now){
      render.toTaskMs=yielded-finished;render.afterTaskMs=now-yielded;
     }
    }
    store.append({render:cleanRender(render),at:Date.now(),build,browser,major,durationMs:round(ms),level,thresholdMs:state.threshold,
     action:activity?.action??(latest&&latest.at>=last-120?latest.action:'idle'),
     // Empty buffers may be reused on the very next tick. Snapshot
     // even empty counters and traces before publishing the incident.
     recent:history,map,selfMs,cache:{...cache},unaccountedMs:round(Math.max(0,ms-accounted)),intensive:state.intensive,trace:trace.slice()});
    refresh();
   }
  }
  if(draw){
   draw.at??=now;draw.token=null;priorDraw=draw;
  }
  previousStamp=valid(stamp)&&stamp<=now?stamp:null;
  previousDuration=ms;
  last=now;resetWork();
  if(Object.keys(times).length)times={};
  if(Object.keys(cache).length)cache={};
  if(trace.length)trace=[];
  const elapsed=clock()-now;
  if(elapsed>0)render.watchMs=elapsed;
 }
 function reset(){
  if(marker!==null){win.clearTimeout?.(marker);marker=null}
  previousStamp=previousDuration=priorDraw=null;resetWork();top=null;times={};cache={};trace=[];recent=[];last=null}
 function change(){
  if(raf!==null)win.cancelAnimationFrame(raf);
  reset();active=state.enabled&&!doc.hidden;raf=null;
  nwLedgerMeasure.watch=active?api:null;
  if(active){last=clock();raf=win.requestAnimationFrame(tick)}
 }
 function report(){
  return {format:'MappoStudio.RoyalWatch.1',build,exportedAt:Date.now(),
   settings:{enabled:state.enabled,intensive:state.intensive,thresholdMs:state.threshold},
   description:'Foreground frame intervals. Actions are context, not causal proof. Exclusive CPU-side elapsed spans. Unaccounted time includes refresh wait and uninstrumented work. Visible counts are viewport bounding-box estimates. Times are milliseconds. Trace entries are exclusive segments, limited to 96. Render describes the last draw. Input and frame callback delays overlap spans. Before/after work bound time outside measured work. toTaskMs and afterTaskMs split the tail at a timer when observed. queueMs overlaps the frame. watchMs is the prior recorder callback cost. coverage distinguishes untimed intervals. precedingDraw and sinceDrawMs describe a recent earlier draw, not a cause. rafIntervalMs compares browser animation timestamps. priorFrameMs includes the previous interval. drawTaskDelayMs and sinceDrawTaskMs split time since that preceding draw at its task marker. camera-warm excludes motion-ground. drawMicrotaskMs follows the preceding scene. drawToFrameMs follows the current scene. inputToFrameMs and inputMicrotaskMs start at the first observed input. maxUnmeasuredGapMs is the largest internal gap between measured spans. warmSliceMaxMs includes nested work. These clocks overlap. Studio uses canvas pixels and the preview camera. Studio summaries are per tab. Worker and overview timings overlap foreground spans. Wait includes dispatch and rendering. Culled and reuse are counts. No GPU attribution.',
   studio:studioStats,studioRuns,levels,frameCounts:state.bins,incidents:store.history()};
 }
 function warmSlice(ms){
  if(active&&valid(ms))render.warmSliceMaxMs=Math.max(ms,render.warmSliceMaxMs??0);
 }
 const api={rejected,explain:failures.explain,accepted,failure,remember,studio,begin,end,step,count,note,describe,route,cameraPath,queued,warmSlice};
 function input(e){
  if(!active)return;
  const t=e.composedPath?.()[0]??e.target;
  if(t!==canvas&&t?.closest?.('#nw-lag,#nw-bug'))return;
  if(inputAt===null){
   const current=render,at=inputAt=clock();
   win.queueMicrotask(()=>{if(active&&current===render)render.inputMicrotaskMs=clock()-at});
  }
  if(valid(e.timeStamp)&&e.timeStamp>0){
   const lag=clock()-e.timeStamp;
   if(lag>=0&&lag<60000)render.inputDelayMs=Math.max(render.inputDelayMs??0,lag);
  }
  if(e.type==='pointermove'){
   if(e.buttons&&t?.id!=='earth-map')note(gesture?.cameraPan||gesture?.panOnly?'pan':'drag');
   else if(e.buttons&&t?.id==='earth-map'&&t.style.cursor.includes('grabbing'))note('drag');
   else if(t===canvas)note('hover');
  }else if(e.type==='wheel')note('zoom');
  else if(e.type==='resize')note('resize');
  else if(t===canvas&&e.type==='pointerdown')note('select');
  else if(e.type==='input'||e.type==='change')note('edit');
  else if(t?.closest?.('#nw-undo'))note('undo');
  else if(t?.closest?.('#nw-redo'))note('redo');
  else if(t?.closest?.('#nw-generation-studio,#nw-generate,#earth-generate'))note('generate');
  else if(e.type!=='click'||t!==canvas)note('command');
 }
 // Install only after editor setup. No worker listeners or analytics endpoint.
 win.queueMicrotask(()=>{
  refresh=watchPanel(store,change,download,()=>host.view(),seedSource,failures,build);
  for(const key of ['wheel','pointerdown','pointermove','click','keydown','input','change','resize'])
   win.addEventListener(key,input,{capture:true,passive:true});
  doc.addEventListener('visibilitychange',()=>{if(doc.hidden)store.flush();change()});
  win.addEventListener('pageshow',change);
  change();
 });
 return api;
})();
