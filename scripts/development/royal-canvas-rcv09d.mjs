// Exercise the actual portable HTML. No globals are injected into the compiler.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {verifyNativePreview} from './native-playable.mjs';
import {rcv01Fixture} from './royal-canvas-rcv01.mjs';
import {buildUnitedCityDocument} from './royal-connected-fixture.mjs';
import {nwGalleryTheme} from '../../src/native/preview-gallery.js';
import {nwGalleryBrief,NW_DESK_FORMATS} from '../../src/native/preview-creator-desk.js';
import {NW_GALLERY_EXAMPLES} from '../../src/native/preview-gallery-examples.js';
import {NW_CREATOR_SURFACES} from '../../src/native/preview-creator-handbook.js';
import {nwValidateTheme} from '../../src/native/engine/world-theme.js';
export const RCV09D_GROUPS={api:['GD01','GD02','GD03','GD04'],law:['GD05','GD06','GD07','GD08','GD09'],supplement:['GD10','GD11']};
export const RCV09D_REQUIRED={
 GD01:['download','readOnly'],GD02:['dimensions','axes'],GD03:['briefs','noCity'],GD04:['schemas','repairs'],
 GD05:['themes','metadata'],GD06:['partial','cancel'],GD07:['history','portable','physical'],
 GD08:['skip','empty'],GD09:['snapshot','noAdoption'],GD10:['invalid','stale','bounded'],GD11:['scales','physical','rendered']
};
const hash=x=>createHash('sha256').update(x).digest('hex');
const samples=()=>[0,1,2].map(nwGalleryTheme);
export async function rcv09dIdentity(){
 return {inputSha256:hash(JSON.stringify([samples(),NW_GALLERY_EXAMPLES])),producerSha256:hash(await readFile(import.meta.filename))};
}
export function verifyRcv09d(r,e){
 for(const k of ['source','sha256','bytes','stage','engine','group','runId','attempt','inputSha256','producerSha256'])assert.equal(r[k],e[k],k);
 assert.equal(r.version,1);assert.equal(r.kind,'royal-canvas-rcv09d');assert.equal(r.offline,true);
 assert.deepEqual(r.network,[]);assert.deepEqual(r.errors,[]);
 assert(r.ms>0&&r.ms<=900000);assert(Object.hasOwn(RCV09D_GROUPS,e.group));
 assert.deepEqual(r.rows.map(x=>x.id),RCV09D_GROUPS[e.group]);
 for(const x of r.rows){
  assert.equal(x.passed,true);assert.equal(x.atomic,true);
  assert.deepEqual(x.evidence,Object.fromEntries(RCV09D_REQUIRED[x.id].map(k=>[k,true])));
 }
 if(e.group==='supplement'){
  assert.deepEqual(r.scales.map(s=>[s.count,s.index]),[13,100,1000,2048].flatMap(n=>[0,1,2].map(i=>[n,i])));
  for(const s of r.scales){
   assert(s.review>0&&s.review<=2000000&&s.apply>0&&s.apply<=4000000);
   assert.equal(s.matching.matched+s.matching.fallback+s.matching.masked+s.matching.procedural,s.count);
   assert.match(s.frame,/^[a-f0-9]{64}$/);assert.notEqual(s.frame,s.before);
   assert.equal(s.pixels,nwValidateTheme(nwGalleryTheme(s.index)).summary.pixels);
  }
 }
 return true;
}
export async function qualifyRcv09d(browser,engine,group,directory){
 const start=performance.now(),expected={...await verifyNativePreview(directory),...await rcv09dIdentity(),engine,group,
  runId:process.env.GITHUB_RUN_ID??null,attempt:process.env.GITHUB_RUN_ATTEMPT??null};
 const r={...expected,version:1,kind:'royal-canvas-rcv09d',offline:true,rows:[],network:[],errors:[],scales:[]};
 const p=await browser.newPage({offline:true,acceptDownloads:true,viewport:{width:1650,height:990}});
 const timer=setTimeout(()=>p.close().catch(()=>{}),900000);
 p.setDefaultTimeout(15000);p.on('pageerror',e=>r.errors.push(e.message));p.on('request',q=>{if(/^https?:/.test(q.url()))r.network.push(q.url());});
 const row=id=>r.rows.push({id,passed:true,atomic:true,evidence:Object.fromEntries(RCV09D_REQUIRED[id].map(k=>[k,true]))});
 const get=id=>p.locator('#nw-'+id),desk=id=>get('style-creator-'+id);
 const state=()=>p.evaluate(()=>{const d=JSON.parse(Mappo.world.exportArchive());delete d.savedAt;return d;});
 const history=()=>p.evaluate(()=>Mappo.edit.history());
 const download=async id=>{
  // Pace bulk exports below Chromium’s burst limit for consecutive downloads.
  await new Promise(resolve=>setTimeout(resolve,170));
  const [d]=await Promise.all([p.waitForEvent('download'),desk(id).click()]);
  return readFile(await d.path(),'utf8');
 };
 const load=async doc=>p.evaluate(text=>{Mappo.world.importArchive({text,replace:true});},JSON.stringify(doc));
 const frame=async()=>hash(await p.evaluate(async()=>{
  await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
  return document.querySelector('#nw-map').toDataURL();
 }));
 const apply=async theme=>p.evaluate(t=>{
  const text=JSON.stringify(t),selection=structuredClone(Mappo.world.inspectTheme({text}).selection);
  if(selection.matching.some(x=>x.mode!=='skip')||selection.scatter?.some(x=>x.mode!=='skip'))throw Error('Unexpected automatic selection');
  selection.matching.forEach(x=>x.mode='enabled');
  selection.scatter?.forEach(x=>x.mode='add-empty');
  const q=Mappo.edit.previewThemeImport({text,selection,expectedRevision:Mappo.world.getSnapshot().revision});
  const review=Mappo.edit.lastAttempt().work.spent;
  Mappo.edit.apply(q.reviewId,[]);
  return {review,apply:Mappo.edit.lastAttempt().work.spent,matching:q.themeImpact.matchingAfter};
 },theme);
 const openDesk=async()=>{
  await get('style-open').click();await get('style-creator').locator('summary').click();
 };
 try{
  await p.goto(pathToFileURL(resolve(directory,'mappo-new-world.html')).href+'?layout=full-controls');
  await p.waitForFunction(()=>document.querySelector('#nw-status').textContent==='Native city generated');
  if(group==='api'){
   const before=await state(),h=await history();
   await openDesk();assert.equal(await download('text'),nwGalleryBrief('roof'));
   assert.deepEqual(await state(),before);assert.deepEqual(await history(),h);row('GD01');
   for(const [slot,,x,y,anchor] of NW_CREATOR_SURFACES){
    await desk('brief').selectOption(slot);const s=await download('text');
    assert.equal(s,nwGalleryBrief(slot));assert(s.includes(128*x+' × '+128*y));assert(s.includes(anchor==='world'?'World grid':'U follows'));
   }
   row('GD02');
   for(const [key,[,schema]] of Object.entries(NW_DESK_FORMATS)){
    await desk('brief').selectOption(key);const s=await download('text');assert.equal(s,nwGalleryBrief(key));assert(!/e:[a-f0-9]{32}/.test(s));
    await desk('type').selectOption(key);assert.deepEqual(JSON.parse(await download('schema')),schema);
    const valid=JSON.parse(await download('valid')),invalid=JSON.parse(await download('invalid'));
    assert.deepEqual(valid,NW_GALLERY_EXAMPLES[key]);assert.deepEqual(invalid,{...valid,cityGeometry:[]});
   }
   assert.deepEqual(await state(),before);assert.deepEqual(await history(),h);row('GD03');row('GD04');
  }else if(group==='law'){
   const city=rcv01Fixture(13).document;await load(city);await openDesk();
   const themes=[];
   for(let i=0;i<3;i++){
    const t=JSON.parse(await download('theme-'+i));assert.deepEqual(t,nwGalleryTheme(i));
    assert.equal(t.metadata.license,'CC0-1.0');assert(nwValidateTheme(t).summary.pixels>20000);themes.push(t);
   }
   assert.equal(new Set(themes.map(t=>t.name)).size,3);row('GD05');
   await p.keyboard.press('Escape');const before=await state(),h=await history();
   await get('palette-open').click();
   const target=get('theme-open-import');
   for(const el of await target.locator('xpath=ancestor::details').all())if(!await el.evaluate(x=>x.open))await el.locator(':scope > summary').click();
   await target.click();
   await get('theme-file').setInputFiles({name:'Sample.mappo-theme.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(themes[2]))});
   await get('theme-keep').click();await get('theme-review').click();await get('theme-cancel').click();
   assert.deepEqual(await state(),before);assert.deepEqual(await history(),h);
   await p.evaluate(t=>{
    const text=JSON.stringify(t),selection=structuredClone(Mappo.world.inspectTheme({text}).selection);
    selection.artwork.forEach(x=>x.include=false);
    selection.appearance.forEach(x=>x.useIncoming=false);
    const q=Mappo.edit.previewThemeImport({text,selection,expectedRevision:Mappo.world.getSnapshot().revision});
    Mappo.edit.apply(q.reviewId,[]);
   },themes[2]);
   const partial=await state();
   assert.notDeepEqual(partial.palette,before.palette);
   for(const key of ['project','canvas','artwork','matching','scatter'])assert.deepEqual(partial[key],before[key]);
   await p.evaluate(()=>Mappo.edit.undo());assert.deepEqual(await state(),before);row('GD06');
   await apply(themes[2]);const after=await state();assert.deepEqual(after.project,before.project);
   assert.equal((await history()).undo,h.undo+1);
   await p.evaluate(()=>Mappo.edit.undo());assert.deepEqual(await state(),before);
   await p.evaluate(()=>Mappo.edit.redo());assert.deepEqual(await state(),after);
   const text=await p.evaluate(()=>Mappo.world.exportArchive());await load(JSON.parse(text));assert.deepEqual(await state(),after);row('GD07');
   assert.deepEqual(after.scatter.sources.at(-1).operations,[]);row('GD08');
   for(const key of ['presetUpdates','artworkUpdates'])assert.deepEqual(after[key],before[key]);
   const s=await p.evaluate(t=>Mappo.world.inspectThemeUpdate({text:JSON.stringify(t)}).selection,NW_GALLERY_EXAMPLES['updates-1']);
   assert([...s.materials,s.appearance,s.artwork].every(x=>x.mode==='skip'));assert.deepEqual(await state(),after);row('GD09');
  }else{
   assert.equal(group,'supplement');
   const before=await state(),h=await history();
   const refused=await p.evaluate(t=>{
    const text=JSON.stringify(t),selection=Mappo.world.inspectTheme({text}).selection;
    return [()=>Mappo.world.inspectTheme({text:JSON.stringify({...t,cityGeometry:[]})}),
     ()=>Mappo.edit.previewThemeImport({text,selection,expectedRevision:Mappo.world.getSnapshot().revision+1}),
     ()=>Mappo.world.inspectTheme({text:JSON.stringify({...t,scatter:{presets:Array.from({length:5},(_,i)=>({...t.scatter.presets[0],key:'p'+i}))}})})]
     .map(fn=>{try{fn();return false;}catch(e){return e.code||e.message;}});
   },nwGalleryTheme(2));
   assert.match(refused[0],/unknown/);assert.match(refused[1],/revision changed/);assert.match(refused[2],/array bounds/);r.refused=refused;assert.deepEqual(await state(),before);assert.deepEqual(await history(),h);row('GD10');
   for(const count of [13,100,1000,2048]){
    const doc=count===2048?buildUnitedCityDocument(256,{capacityAudit:true}).document:rcv01Fixture(count).document;
    assert.equal(doc.project.world.entities.filter(e=>e.kind==='building').length,count);
    for(const [index,t] of samples().entries()){
     await load(doc);const initial=await frame();
     const result=await apply(t),painted=await frame();
     // Compare all physical records with the accepted input after native normalization.
     const check=await p.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).project);
     const canonical=x=>{for(const k of ['entities','relations'])x.world[k].sort((a,b)=>a.id.localeCompare(b.id));return x;};
     assert.deepEqual(canonical(check),canonical(structuredClone(doc.project)));
     r.scales.push({count,index,...result,before:initial,frame:painted,pixels:nwValidateTheme(t).summary.pixels});
     console.log('GD11',engine,count,index,result);
    }
   }
   row('GD11');
  }
 }finally{clearTimeout(timer);await p.close();}
 r.ms=performance.now()-start;verifyRcv09d(r,expected);
 await writeFile(resolve(directory,'royal-canvas-rcv09d-'+engine+'-'+group+'.json'),JSON.stringify(r,null,2)+'\n');
 return r;
}
