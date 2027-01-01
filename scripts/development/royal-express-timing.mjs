// RE-01 measures outer, sequential browser operations only. No page hooks,
// changes to test clocks or qualification decisions depend on these reports.
import {appendFileSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

import {CHROMIUM, SUPPORTED_BROWSERS, requireSupportedBrowser} from './native-browser-policy.mjs';
const filename='royal-express-timing.json';
const token=value=>typeof value==='string'&&/^[a-z0-9-]+$/i.test(value);
const millis=value=>Math.round(value*1000)/1000;

export function browserClock(lane,manifest,env=process.env,now=()=>performance.now()){
 const start=now(),startedAt=new Date().toISOString(),groups=[];
 const identity={source:manifest.source,sha256:manifest.sha256,runId:env.GITHUB_RUN_ID??'local',
  attempt:env.GITHUB_RUN_ATTEMPT??'local',lane};
 async function measure(name,engine,run){
  requireSupportedBrowser(engine);
  const begin=now();
  let passed=false;
  try{
   const result=await run();
   passed=true;
   return result;
  }finally{
   groups.push({name,engine,offsetMs:millis(begin-start),durationMs:millis(now()-begin),passed});
  }
 }
 function report(passed){
  return {version:1,...identity,startedAt,durationMs:millis(now()-start),passed,groups:[...groups]};
 }
 function publish(passed){
  // Never replace an original exception with a telemetry write failure.
  try{
   const row=report(passed);
   console.log('ROYAL_EXPRESS_TIMING '+JSON.stringify(row));
   writeFileSync(resolve('artifacts/native-preview',filename),JSON.stringify(row,null,2)+'\n');
  }catch(error){console.warn('RE-01 timing unavailable',error.message);}
 }
 return {measure,report,publish};
}

export function timingSummary(rows,lanes,identity){
 return checkedSummary(rows,lanes,identity,SUPPORTED_BROWSERS);
}
function checkedSummary(rows,lanes,identity,engines){
 assert(/^[a-f0-9]{40}$/.test(identity.source)&&/^[a-f0-9]{64}$/.test(identity.sha256));
 for(const k of ['runId','attempt'])assert(/^[1-9]\d*$/.test(identity[k]));
 assert(lanes.length&&new Set(lanes).size===lanes.length);
 assert.equal(rows.length,lanes.length);
 assert.deepEqual(rows.map(r=>r.lane).sort(),[...lanes].sort());
 const result=rows.map(r=>{
  for(const k of ['source','sha256','runId','attempt'])assert.equal(r[k],identity[k],k);
  assert.equal(r.version,1);
  assert.equal(r.passed,true);
  assert(token(r.lane)&&Number.isFinite(r.durationMs)&&r.durationMs>=0&&r.groups.length);
  let end=0,total=0,largest=null;
  const seen=new Set();
  for(const g of r.groups){
   const key=g.engine+'/'+g.name;
   assert(engines.includes(g.engine)&&token(g.name)&&!seen.has(key));
   seen.add(key);
   assert.equal(g.passed,true);
   assert(Number.isFinite(g.offsetMs)&&g.offsetMs>=0&&g.offsetMs+0.002>=end);
   assert(Number.isFinite(g.durationMs)&&g.durationMs>=0);
   end=g.offsetMs+g.durationMs;
   assert(end<=r.durationMs+0.002);
   total+=g.durationMs;
   if(!largest||largest.durationMs<g.durationMs)largest=g;
  }
  return {lane:r.lane,durationMs:r.durationMs,groups:r.groups.length,largest,
   otherMs:millis(Math.max(0,r.durationMs-total))};
 });
 return result.sort((a,b)=>b.durationMs-a.durationMs);
}

// The census is independent of the timing records. A missing or stale ledger
// invalidates only the measurement, never the underlying browser evidence.
export function timingRoster(revision='chromium'){
 if(revision!=='chromium')return historicalTimingRoster(revision);
 // Reconcile the last two-browser roster before using its priorities.
 const previous=historicalTimingRoster('studio');
 const roster=Object.fromEntries(Object.entries(previous).filter(([lane])=>
  lane==='scout'||lane.split('-').includes(CHROMIUM)));
 assert.deepEqual(roster.scout,['chromium/scoutSession','both/royalStewardship01']);
 roster.scout=['chromium/scoutSession','chromium/royalStewardship01'];
 assert.equal(Object.keys(roster).length,86);
 const groups=Object.values(roster).flat();
 assert.equal(groups.length,120);
 assert(groups.every(group=>group.startsWith(CHROMIUM+'/')));
 return roster;
}

// Offline readers must still reconstruct the exact rosters of earlier runs.
const historicalBrowsers=Object.freeze(['chromium','firefox']);
function historicalTimingRoster(revision){
 if(revision==='studio'){
  const roster=historicalTimingRoster('sculpt');
  for(const engine of historicalBrowsers)roster['current-law-world-studio-'+engine]=[engine+'/qualifyStudioBrowser'];
  return roster;
 }
 if(revision==='sculpt'){
  const roster=historicalTimingRoster('wild');
  for(const engine of historicalBrowsers)roster['current-law-world-sculpt-'+engine]=[engine+'/qualifySculptBrowser'];
  return roster;
 }
 if(revision==='wild'){
  const roster=historicalTimingRoster('civil');
  for(const engine of historicalBrowsers)roster['current-law-world-wild-'+engine]=[engine+'/qualifyWildBrowser'];
  return roster;
 }
 if(revision==='civil'){
  const roster=historicalTimingRoster('kingdom');
  for(const engine of historicalBrowsers)roster['current-law-world-civil-'+engine]=[engine+'/qualifyCivilBrowser'];
  return roster;
 }
 if(revision==='kingdom'){
  const roster=historicalTimingRoster('properties');
  for(const engine of historicalBrowsers)roster['current-law-world-kingdom-'+engine]=[engine+'/qualifyKingdomBrowser'];
  return roster;
 }
 if(revision==='properties'){
  const roster=historicalTimingRoster('populated');
  for(const engine of historicalBrowsers)roster['current-law-world-properties-'+engine]=[engine+'/qualifyPropertiesBrowser'];
  return roster;
 }
 if(revision==='populated'){
  const roster=historicalTimingRoster('buildings');
  for(const engine of historicalBrowsers)roster['current-law-world-populated-'+engine]=[engine+'/qualifyPopulatedBrowser'];
  return roster;
 }
 if(revision==='buildings'){
  const roster=historicalTimingRoster('divide');
  for(const engine of historicalBrowsers)roster['current-law-world-buildings-'+engine]=[engine+'/qualifyBuildingsBrowser'];
  return roster;
 }
 if(revision==='divide'){
  const roster=historicalTimingRoster('density');
  for(const engine of historicalBrowsers)roster['current-law-world-divide-'+engine]=[engine+'/qualifyDivideBrowser'];
  return roster;
 }
 if(revision==='density'){
  const roster=historicalTimingRoster('parcels');
  for(const engine of historicalBrowsers)roster['current-law-world-density-'+engine]=[engine+'/qualifyDensityBrowser'];
  return roster;
 }
 if(revision==='parcels'){
  const roster=historicalTimingRoster('terrain');
  for(const engine of historicalBrowsers)roster['current-law-world-parcels-'+engine]=[engine+'/qualifyParcelBrowser'];
  return roster;
 }
 if(revision==='terrain'){
  const roster=historicalTimingRoster('streets');
  for(const engine of historicalBrowsers)for(const part of ['gestures','survey','coast','legacy','watershed','mountains','embassy'])
   roster['current-law-terrain-'+part+'-'+engine]=[engine+'/terrain-'+part];
  return roster;
 }
 if(revision==='streets'){
  const roster=historicalTimingRoster('highways');
  for(const engine of historicalBrowsers)roster['current-law-world-streets-'+engine]=[engine+'/qualifyStreetBrowser'];
  return roster;
 }
 if(revision==='highways'){
  const roster=historicalTimingRoster('regional');
  for(const engine of historicalBrowsers)roster['current-law-world-highways-'+engine]=[engine+'/qualifyHighwayBrowser'];
  return roster;
 }
 if(revision==='regional'){
  const roster=historicalTimingRoster('founding');
  for(const engine of historicalBrowsers)roster['current-law-world-region-'+engine]=[engine+'/qualifyRegionalBrowser'];
  return roster;
 }
 if(revision==='founding'){
  const roster=historicalTimingRoster('survey');
  for(const engine of historicalBrowsers)roster['current-law-world-village-'+engine]=[engine+'/qualifyFoundingBrowser'];
  return roster;
 }
 if(revision==='survey'){
  const roster=historicalTimingRoster('waterways');
  for(const engine of historicalBrowsers)roster['current-law-world-survey-'+engine]=[engine+'/qualifySurveyBrowser'];
  return roster;
 }
 if(revision==='waterways'){
  const roster=historicalTimingRoster('deluge');
  for(const engine of historicalBrowsers)roster['current-law-waterways-'+engine]=[engine+'/qualifyWaterwaysBrowser'];
  return roster;
 }
 if(revision==='deluge'){
  const roster=historicalTimingRoster('rgeo');
  for(const engine of historicalBrowsers)roster['current-law-deluge-'+engine]=[engine+'/qualifyDelugeBrowser'];
  return roster;
 }
 assert(['re09','re10','re12','re13','rcv09d','rgeo'].includes(revision));
 const roster=JSON.parse(readFileSync(new URL('./royal-express-'+ (['rcv09d','rgeo'].includes(revision)?'re13':revision) +'-inventory.json',import.meta.url),'utf8'));
 if(['rcv09d','rgeo'].includes(revision))for(const engine of historicalBrowsers){
  roster['current-canvas-'+engine].push(engine+'/qualifyRcv09d');
  roster['current-canvas-law-'+engine].push(engine+'/qualifyRcv09d-law');
  roster['current-supplement-'+engine+'-09c3a'].push(engine+'/qualifyRcv09d-supplement');
 }
 if(revision==='rgeo')for(const engine of historicalBrowsers){
  const lane='current-law-'+engine;
  const keys='waters bridges automatic-bridges water-movement useful-diagnostics group-bridge waters-lifecycle wet-junctions water-usability assets imagery artwork illustrated portable palette palette-desk palette-tapestry painted-ground living-brush dressed-highways painted-waters style-exchange creator-handbook'.split(' ');
  const groups=roster[lane].splice(1);
  assert.equal(groups.length,keys.length);
  keys.forEach((key,i)=>{roster['current-law-'+key+'-'+engine]=[groups[i]];});
 }
 return roster;
}
export function scoutTimingSummary(rows,identity,revision='chromium'){
 const roster=timingRoster(revision);
 const summary=checkedSummary(rows,Object.keys(roster),identity,
  revision==='chromium'?SUPPORTED_BROWSERS:[...historicalBrowsers,'both']);
 for(const row of rows){
  assert.deepEqual(row.groups.map(g=>g.engine+'/'+g.name),roster[row.lane],row.lane);
 }
 return summary;
}

export function publishBrowserSummary(directory,prefix,lanes,identity){
 try{
  const rows=lanes.map(lane=>JSON.parse(readFileSync(resolve(directory,prefix+lane,filename),'utf8')));
  const summary=scoutTimingSummary(rows,identity);
  const seconds=ms=>(ms/1000).toFixed(2);
  const lines=['## Royal Express browser timings','',
   summary.length+' workers · '+summary.reduce((n,r)=>n+r.groups,0)+' measured groups.', '',
   'Measured inside each browser worker. Queue, runner setup, artifact upload and final verification are excluded.',
   'Other includes browser startup and cleanup. See royal-express-timing.json in each worker artifact for every group.','',
   '| Worker | Seconds | Groups | Longest group | Seconds | Other seconds |',
   '|---|---:|---:|---|---:|---:|'];
  for(const r of summary)lines.push('| '+[r.lane,seconds(r.durationMs),r.groups,
   r.largest.engine+' / '+r.largest.name,seconds(r.largest.durationMs),seconds(r.otherMs)].join(' | ')+' |');
  console.log('ROYAL_EXPRESS_SUMMARY '+JSON.stringify(summary));
  if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,lines.join('\n')+'\n');
 }catch(error){
  console.warn('RE-01 incomplete timing data. Exclude this sample from scheduling comparisons.',error.message);
 }
}
