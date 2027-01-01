// RDG-04. A draft can exercise a reviewed presentation fix independently of
// the frozen historical matrix. No selection below earns release credit.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {appendFileSync} from 'node:fs';
import locator from './current-preview.cjs';
import {SUPPORTED_BROWSERS as engines} from './native-browser-policy.mjs';

const browserSuites=names=>names.flatMap(name=>engines.map(engine=>name+'-'+engine));
const features=['zoom','rivers','startup','layers','contours','valleys','decor'];
const hostAndBrowsers=['scatter','props'];
const decorationHistory=['history-dense','history-legacy','history-mixed',...browserSuites(['history'])];
const capacityChecks=['rdg10-brush-wild','rdg10-brush-harvest',...browserSuites(['rdg10-brush']),
 'rdg10-capacity','rdg10-scenery','rdg10-crown','rdg11-crown'];
const saveChecks=['rw17-capacity',...browserSuites(['rw17-save'])];
const rstChecks=browserSuites(['rst14c-browser']);
const extentChecks=['batch16-bounds',...browserSuites(['batch16-export'])];
const placementChecks=['batch15-placement',...browserSuites(['batch15-cards'])];
const commandChecks=['batch14-routing',...browserSuites(['batch14-controls'])];
const appearanceChecks=['batch13-appearance',...browserSuites(['batch13-themes'])];
const imageHistoryChecks=['batch12-history',...browserSuites(['batch12-images'])];
const terrainChecks=['batch11-survey',...browserSuites(['batch11-terrain'])];
const roadChecks=['batch10-sites',...browserSuites(['batch10-roads'])];
const plantingChecks=['batch09-trees',...browserSuites(['batch09-grove'])];
const studioChecks=['batch08-census','batch08-markers','batch08-water',...browserSuites(['batch08-studio'])];
const undoChecks=['batch07-small','batch07-1024','batch07-2048',...browserSuites(['batch07-packs'])];
const parcelChecks=['batch06-transport',...browserSuites(['batch06-yards'])];
const boundaryChecks=['batch05-towns','batch05-lake',...browserSuites(['batch05-geometry'])];
const handoffChecks=['batch04-water','batch04-sequence','batch04-plateaus',...browserSuites(['batch04-studio'])];
const groveChecks=['batch03-history',...browserSuites(['batch03-groves'])];
const core=['isolation','inventory','input',...engines,'interaction','redraw'];
export const directSuites=Object.freeze([
 'isolation','inventory','builds','maps','input',...engines,'artistic','interaction','redraw',...browserSuites(features),
 'undo-accounting','undo-depth',...browserSuites(['undo']),
 ...hostAndBrowsers.flatMap(name=>[name,...browserSuites([name])]),...decorationHistory,...capacityChecks,
 ...browserSuites(['rw16-studio']),...saveChecks,...groveChecks,...handoffChecks,...boundaryChecks,...parcelChecks,...undoChecks,...studioChecks,...plantingChecks,...roadChecks,...terrainChecks,...imageHistoryChecks,...appearanceChecks,...commandChecks,...placementChecks,...extentChecks,...rstChecks
]);

// Exact existing owners only. Never infer safety from a directory, an
// extension, or a commit message. Keep loaders, writes, exports, picking,
// geometry, model ownership and build inputs outside this table.
const owners=new Map();
function group(suites,modules){
 for(const [name,pin] of Object.entries(modules)){
  const file='src/consolidation/'+name+'.js';
  assert(!owners.has(file));
  owners.set(file,{suites,pin});
 }
}
group(['artistic',...browserSuites(['zoom','startup','layers','contours'])],{
 'camera/camera/atlas':'cameraAtlas','camera/camera/frames':'cameraFrames','camera/camera/pan':'panArtwork',
 'camera/camera/stills':null,'camera/camera/uncached':null,
 'camera/navigation/queue':'cameraQueue','camera/navigation/scheduler':'cameraScheduler',
 'camera/navigation/zoom':null,
 'camera/travel/restore':'travelRestore','camera/travel/raster':'travelRaster',
 'camera/travel/overview':'travelOverview','camera/travel/presentation':'travelPresentation',
 'camera/travel/pyramid':'travelPyramid','camera/travel/worker':'travelWorker',
 'camera/travel/motion':null,'camera/terrain/motion':null
});
group(['maps','artistic',...browserSuites(['zoom','rivers','layers','contours','valleys'])],{
 'camera/terrain/cliff-stamps':'cliffStamps','camera/terrain/water':'waterRenderer',
 'camera/labels/contours':'terrainLabels','editor/render/contours':'worldContours',
 'editor/render/feedback':'riverRenderer','elevation/render/terrace-style':'terraceStyle'
});
group(['maps','artistic',...browserSuites(['zoom','layers','contours','decor'])],{
 'editor/labels/collect':null,'editor/labels/layout':null,'editor/labels/paint':null,'editor/labels/trade':null,
 'editor/layers/kinds':'layerKinds','editor/layers/labels':'layerLabels',
 'camera/labels/settlements':null,'camera/labels/measurement':null,'camera/labels/trade':null
});
group(['artistic',...browserSuites(['zoom','startup','layers'])],{'editor/startup/screen':null});
group(['maps','artistic',...browserSuites(['layers','decor'])],{
 'decorations/editor/tooltip':null,'decorations/editor/library':'decorLibrary',
 'landscape/catalog/search':null,'landscape/catalog/menu':'decorMenu',
 ...Object.fromEntries([
  'borders','civic','crowns','daily','farm','fences','festival','fort','fortifications','garden-beds',
  'garden','gates','lamps','objects','planting','royal','street','thumbnail','trade','wild'
 ].map(name=>['decorations/art/'+name,null]))
});

// Every admitted regression script must actually execute in this plan.
// Changes to the shared browser harness also exercise all its consumers.
const regressions=new Map([
 ['tests/rco08/browser.py',['artistic',...browserSuites(features)]],
 ['tests/rco08/browser-artistic.py',['artistic']],
 ...['rco06/live-render.js','rco07/browser.py','rco07/redraw.py','rw08/preferences.cjs',
     'rw09/cache.cjs','rw10/restore.cjs','rw12/ground.cjs','rw12/shadows.cjs','rw13/water.cjs']
   .map(file=>['tests/'+file,[]]),
 ...Object.entries({'rw02/zoom':'zoom','rw03/rivers':'rivers','rw04/startup':'startup','rw04/evidence':'startup',
     'rw05/layers':'layers','rw05/pan':'layers','rw06/open':'contours','rw06/loaded':'contours',
     'rw07/valleys':'valleys','rw08/browser':'decor','rco04/tiles':'decor',
     'rw09/first-motion':'zoom','rw10/settle':'zoom','rw11/priority':'zoom','rw12/artwork':'zoom'})
   .map(([file,suite])=>['tests/'+file+'.py',browserSuites([suite])])
]);
const {milestone,referencePath:reference}=locator.locatePreview();
const digest=text=>createHash('sha256').update(text).digest('hex');
// Changes isolated to presentation, lifecycle or test drivers can use the
// native baseline plus the complete desktop worker. File integrity, packaging,
// permissions, dependencies and unknown paths still take the full route.
export const desktopWork=path=>/^desktop\/(?:lifecycle\.cjs|tests\/(?:boot\.py|seed\.json|(?:checks|files\.test|identity\.test|guard|native|roundtrip|runtime)\.cjs|(?:guard|run-native|smoke|upgrade)\.sh))$/.test(path);
export const draftDocument=path=>['desktop/README.md','desktop/START-HERE.txt'].includes(path)||
 path.startsWith('docs/')&&!path.startsWith('docs/api/')&&path.endsWith('.md')||
 /^(?:README|CHANGELOG|LICENSE)(?:\.(?:md|txt))?$/.test(path)||
 /^tests\/(?:(?:rdg0[345]|rw(?:0[2-9]|1[0-5]))\/README|rco08\/(?:README|browser|maps|performance))\.md$/.test(path);

// A reference update can accompany a repair, never establish its own safety.
// Preserve the reviewed declaration inventory, profile and every unrelated
// digest. Each direct job rebuilds and verifies both the byte count and SHA.
function checkReference(read,readBefore,pins){
 const prior=JSON.parse(readBefore(reference)),next=JSON.parse(read(reference));
 assert.equal(prior.milestone,milestone);
 assert.match(next.sha256,/^[a-f0-9]{64}$/);
 assert(Number.isSafeInteger(next.bytes)&&next.bytes>0);
 for(const [key,value] of pins){
  assert.match(prior[key],/^[a-f0-9]{64}$/);
  prior[key]=value;
 }
 assert.deepEqual(next,{...prior,sha256:next.sha256,bytes:next.bytes});
}

export function reviewedPreview(paths,read,readBefore){
 if(typeof readBefore!=='function'||!paths.some(p=>owners.has(p)))return null;
 const suites=new Set(core),pins=new Map();
 try{
  // A narrow integration must use the same reviewed target on both sides.
  const current=read(locator.locatorPath);
  assert.equal(readBefore(locator.locatorPath),current);
  assert.deepEqual(JSON.parse(current),{milestone});
  for(const path of paths){
   if(draftDocument(path)||path===reference)continue;
   const owner=owners.get(path),required=owner?.suites??regressions.get(path);
   if(!required)return null;
   // Both readers enforce regular files. Additions, deletions and renames
   // therefore cannot borrow a known owner's route.
   const old=readBefore(path),current=read(path);
   assert(old.length&&current.length);
   if(owner?.pin)pins.set(owner.pin,digest(current));
   for(const suite of required)suites.add(suite);
  }
  if(paths.includes(reference))checkReference(read,readBefore,pins);
 }catch{return null;}
 const selected=directSuites.filter(suite=>suites.has(suite));
 assert.equal(selected.length,suites.size);
 return selected;
}

// These are local decision controls, isolated from builds and the CI policy.
// Their synthetic tests run in the planner even on fast documentation pushes.
export const reviewedTool=path=>path==='tests/rdg03/assess.py'||path==='tests/rdg03/test_assess.py';

export function previewRoute(plan){
 assert(['fast','complete'].includes(plan.mode));
 // Keep all existing supplemental coverage for native source changes, even
 // when the native workflow can select a focused browser smoke test.
 if(plan.mode==='complete'||plan.paths.some(p=>p.startsWith('src/native/'))){
  // A supplied matrix cannot be ignored when a native change or a
  // qualification request promotes the route to full coverage.
  if(Object.hasOwn(plan,'preview'))assert.deepEqual(plan.preview,directSuites);
  return {tier:'full',direct:directSuites};
 }
 if(plan.preview){
  assert(Array.isArray(plan.preview));
  assert.deepEqual(plan.preview,directSuites.filter(s=>plan.preview.includes(s)));
  assert(core.every(s=>plan.preview.includes(s)));
  // Recompute required feature coverage from the reviewed owners. A
  // syntactically valid subset must not drop its only browser assertion.
  assert(plan.paths.some(path=>owners.has(path)),'Missing reviewed preview owner');
  for(const path of plan.paths){
   if(draftDocument(path)||path===reference)continue;
   const required=owners.get(path)?.suites??regressions.get(path);
   assert(required&&required.every(s=>plan.preview.includes(s)),'Missing required coverage for '+path);
  }
  for(const name of hostAndBrowsers)for(const engine of engines){
   assert.equal(plan.preview.includes(name),plan.preview.includes(name+'-'+engine));
  }
  for(const group of [decorationHistory,capacityChecks,saveChecks,groveChecks,handoffChecks,boundaryChecks,parcelChecks,undoChecks,studioChecks,plantingChecks,roadChecks,terrainChecks,imageHistoryChecks,appearanceChecks,commandChecks,placementChecks,extentChecks,rstChecks]){
   if(group.some(s=>plan.preview.includes(s)))assert(group.every(s=>plan.preview.includes(s)));
  }
  return {tier:'integration',direct:plan.preview};
 }
 assert(!plan.paths.some(p=>p.startsWith('src/consolidation/')),'Missing preview integration plan');
 return {tier:'fast',direct:[]};
}

// Only these checks inspect frozen HTML. Keep their workers independent
// of the current-only editor journeys so the latter can start immediately.
export function splitPreviewSuites(suites) {
 const readers=new Set(['inventory','maps','input']);
 assert.deepEqual(suites,directSuites.filter(s=>suites.includes(s)));
 return {live:suites.filter(s=>!readers.has(s)),comparisons:suites.filter(s=>readers.has(s))};
}

export function writePreviewRoute(plan,env=process.env,log=console.log){
 const route=previewRoute(plan);
 const desktop=route.tier!=='fast'||plan.paths.some(desktopWork);
 log('PREVIEW_PUSH_ROUTE '+JSON.stringify({
  source:plan.source,before:plan.before,runId:plan.runId,attempt:plan.attempt,native:plan.mode,desktop,...route
 }));
 if(env.GITHUB_OUTPUT){
  const {live,comparisons}=splitPreviewSuites(route.direct);
  appendFileSync(env.GITHUB_OUTPUT,'tier='+route.tier+'\ndirect='+JSON.stringify(route.direct)+
   '\ndesktop='+desktop+'\nlive='+JSON.stringify(live)+'\ncomparisons='+JSON.stringify(comparisons)+'\n');
 }
 if(env.GITHUB_STEP_SUMMARY)appendFileSync(env.GITHUB_STEP_SUMMARY,
  '## Royal Restoration\n\n'+plan.source+' · '+route.tier+' · Linux desktop '+(desktop?'required':'unaffected')+' · '+route.direct.length+' direct preview suites · '+
  (route.tier==='full'?'7 history suites':'no history matrix')+'.\n\n'+route.direct.join(', ')+'\n');
}
