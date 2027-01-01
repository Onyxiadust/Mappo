'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),io=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {EventEmitter}=require('node:events');
const {store}=require('../storage.cjs');
const {home}=require('../policy.cjs');
const text=JSON.stringify({format:'mappo-project',formatVersion:11,documentId:'d:'+'f'.repeat(32),project:{schemaVersion:12,world:{entities:[]}}});
const edit=text.replace('entities','name":"Renamed","entities');
async function setup(t){
 const dir=await io.mkdtemp(path.join(os.tmpdir(),'mappo-'));
 t.after(()=>io.rm(dir,{recursive:true,force:true}));
 const file=path.join(dir,'Ünicode test.mappo.json');
 await io.writeFile(file,text);
 return {dir,file,disk:store()};
}
test('write, verify, publish and save again, with no stale temporary file',async t=>{
 const {dir,disk}=await setup(t),file=path.join(dir,'created.mappo.json');
 const a=await disk.write(file,text,null,()=>true);
 const b=await disk.write(file,edit,a,()=>true);
 assert.equal((await disk.read(file)).hash,b.hash);
 assert.equal(await io.readFile(file,'utf8'),edit);
 assert.equal((await io.readdir(dir)).length,2);
});
for(const mode of ['short write','sync failure','rename failure','invalid data','stale session','changed on disk','late conflict','missing original','new file collision']){
 test(mode+' preserves existing data',async t=>{
  const {dir,file,disk}=await setup(t);const before=await disk.read(file);
  let expected=text;
  const fault={...io,async open(name,flags,...rest){
   const f=await io.open(name,flags,...rest);
   if(flags==='wx'){
    if(mode==='short write')f.writeFile=()=>f.write('tiny');
    if(mode==='sync failure')f.sync=async()=>{throw Error('full')};
    if(mode==='late conflict')f.sync=async()=>{await io.writeFile(file,expected='outside')};
   }
   return f;
  }};
  if(mode==='rename failure')fault.rename=async()=>{throw Error('locked')};
  if(mode==='changed on disk')await io.writeFile(file,expected='another program');
  if(mode==='missing original'){await io.unlink(file);expected=null}
  await assert.rejects(store({io:fault}).write(file,mode==='invalid data'?'{}':edit,before,()=>mode!=='stale session',mode==='new file collision'));
  if(expected===null)assert.deepEqual(await io.readdir(dir),[]);
  else {assert.equal(await io.readFile(file,'utf8'),expected);assert.deepEqual(await io.readdir(dir),[path.basename(file)])}
 });
}
test('refuse non-map data, protected destinations, links and invalid UTF-8',async t=>{
 const {dir,file,disk}=await setup(t);
 await assert.rejects(store({protectedFolders:[dir]}).destination(file));
 await assert.rejects(disk.destination(path.join(dir,'bad.exe')));
 const link=path.join(dir,'link.json');
 try{await io.symlink(file,link)}
 catch(error){
  // Windows can forbid file symlinks without Developer Mode. Still exercise
  // a real NTFS reparse point and independently test the link bit below.
  if(process.platform!=='win32'||error.code!=='EPERM')throw error;
  const target=path.join(dir,'target');
  await io.mkdir(target);await io.symlink(target,link,'junction');
 }
 assert((await io.lstat(link)).isSymbolicLink());
 await assert.rejects(disk.read(link),/target/);
 await assert.rejects(disk.write(link,text,null,()=>true),/target/);
 const flagged=store({io:{...io,lstat:async()=>({isFile:()=>true,isSymbolicLink:()=>true})}});
 await assert.rejects(flagged.read(file),/target/);
 await assert.rejects(flagged.write(file,text,null,()=>true),/target/);
 assert.equal(await io.readFile(file,'utf8'),text);
 await io.writeFile(file,'{"a":1}');
 await assert.rejects(disk.write(file,text,null,()=>true));
 await io.writeFile(file,Buffer.from([0xff]));await assert.rejects(disk.read(file));
 await io.truncate(file,20*1024*1024+1);await assert.rejects(disk.read(file),/limit/);
});
test('only the main frame can open or save and cancelled selection preserves its destination',async t=>{
 const {file}=await setup(t);
 const owner=new EventEmitter(),page=owner.webContents=new EventEmitter(),ipcMain=new EventEmitter(),handlers={};
 owner.isDestroyed=page.isDestroyed=()=>false;
 page.getURL=()=>home;page.mainFrame={url:home};
 ipcMain.handle=(name,fn)=>handlers[name]=fn;
 ipcMain.removeHandler=name=>delete handlers[name];
 let saves=0;
 const dialog={showOpenDialog:async()=>({filePaths:[file]}),showSaveDialog:async()=>{saves++;return {canceled:true}}};
 const busy=require('../files.cjs').attach({owner,app:{getPath:()=>path.dirname(file)},ipcMain,dialog,storage:store()});
 const e={sender:page,senderFrame:page.mainFrame};
 assert.equal((await handlers['desktop:report']({...e,senderFrame:{url:home}},5)).code,'unavailable');
 const open=handlers['map:open'],save=handlers['map:save'];
 assert.equal((await open({...e,senderFrame:{url:home}})).code,'unavailable');
 const r=await open(e);assert(!Object.hasOwn(r,'file'));assert.equal(r.text,text);
 assert((await save(e,edit,1,false)).cancelled);
 ipcMain.emit('map:bind',e,r.ticket);
 assert((await save(e,edit,2,true)).cancelled);
 const p=save(e,edit,3,false);assert(busy());
 assert.equal((await open(e)).code,'busy');assert.equal((await p).revision,3);
 assert.equal(await io.readFile(file,'utf8'),edit);
 assert.equal((await save(e,edit,{},false)).code,'invalid');
 assert.equal((await save(e,edit,3,'path')).code,'invalid');
 page.emit('render-process-gone');assert((await save(e,text,4,false)).cancelled);assert.equal(saves,3);
 owner.emit('closed');assert.deepEqual(handlers,{});
});

test('recent maps persist by last use, strip paths, reject stale keys and forget without deleting',async t=>{
 const {dir,file}=await setup(t);
 const create=()=>require('../recent.cjs').library(dir);
 const recent=create();
 await Promise.all(Array.from({length:12},(_,i)=>recent.remember(path.join(dir,i+'.json'))));
 await recent.remember(file);await recent.remember(file);
 const rows=await recent.list();
 assert.equal(rows.length,10);assert.equal(rows[0].name,path.basename(file));
 assert(!JSON.stringify(rows).includes(dir));
 assert.equal(await recent.resolve(rows[0].id,false),file);
 await assert.rejects(recent.resolve(file,false),/missing/);
 const reloaded=create(),fresh=await reloaded.list();
 assert.deepEqual(fresh.map(r=>r.name),rows.map(r=>r.name));
 await assert.rejects(reloaded.resolve(rows[0].id,false),/missing/);
 await reloaded.forget(fresh[0].id);assert.equal((await reloaded.list()).length,9);
 await reloaded.forget(null);assert.deepEqual(await create().list(),[]);
 assert.equal(await io.readFile(file,'utf8'),text);
});

test('Save As refuses an unconfirmed replacement, changed target, newer format and non-map',async t=>{
 const {disk,file}=await setup(t);
 const save=confirm=>disk.write(file,edit,null,()=>true,false,{confirm});
 await assert.rejects(save(async()=>false),/cancelled/);
 assert.equal(await io.readFile(file,'utf8'),text);
 await assert.rejects(save(async()=>{await io.writeFile(file,edit);return true}),/conflict/);
 assert.equal(await io.readFile(file,'utf8'),edit);
 for(const bad of [text.replace('"formatVersion":11','"formatVersion":12'),'{}']){
  await io.writeFile(file,bad);
  await assert.rejects(save(async()=>true),/invalid/);
  assert.equal(await io.readFile(file,'utf8'),bad);
 }
});

test('backup rotates the exact prior bytes and a failed backup cannot replace a map',async t=>{
 const {dir,file,disk}=await setup(t);
 const recent=require('../recent.cjs').library(dir);
 const options={backupPath:recent.backupPath};
 const save=async data=>disk.write(file,data,await disk.read(file),()=>true,false,options);
 await save(edit);
 const copy=await recent.backupPath(file);
 assert.equal(await disk.previous(copy),text);
 await save(text);
 assert.equal(await disk.previous(copy),edit);
 await io.writeFile(copy,'broken');
 await assert.rejects(save(edit),/backup/);
 assert.equal(await io.readFile(file,'utf8'),text);
 assert.equal(await io.readFile(copy,'utf8'),'broken');
});

test('refuse a change made during backup and keep the external copy',async t=>{
 const {dir,file,disk}=await setup(t);
 const before=await disk.read(file);
 const backupPath=async()=>{await io.writeFile(file,'external');return path.join(dir,'prior.json')};
 await assert.rejects(disk.write(file,edit,before,()=>true,false,{backupPath}),/conflict/);
 assert.equal(await io.readFile(file,'utf8'),'external');
});

test('exports cannot replace maps, cross kinds, accept unknown types or clobber late arrivals',async t=>{
 const {dir,file,disk}=await setup(t);
 const preset=Buffer.from('{"format":"mappo-mountain-preset"}');
 const target=path.join(dir,'world.json');
 const write=(kind,f,data,confirm=async()=>true)=>disk.writeExport(kind,f,data,()=>true,confirm);
 await assert.rejects(write('preset',file,preset),/target/);
 await io.writeFile(target,text);
 await assert.rejects(write('preset',target,preset),/invalid/);
 assert.equal(await io.readFile(target,'utf8'),text);
 await io.unlink(target);
 assert.equal(await write('preset',target,preset),'world.json');
 assert.deepEqual(await disk.readExport('preset',target),preset);
 await assert.rejects(disk.readExport('diagnostics',target),/invalid/);
 await assert.rejects(disk.readExport('__proto__',target),/invalid/);
 await assert.rejects(write('png',path.join(dir,'test.png'),preset),/invalid/);
 await assert.rejects(write('preset',target,preset,async()=>false),/cancelled/);
 await assert.rejects(write('preset',target,preset,async()=>{await io.writeFile(target,'external');return true}),/conflict/);
 assert.equal(await io.readFile(target,'utf8'),'external');
});

test('a failed map rename retains both the live project and its earlier backup',async t=>{
 const {dir,file,disk}=await setup(t);
 const options={backupPath:require('../recent.cjs').library(dir).backupPath};
 const current=()=>true;
 const before=await disk.write(file,edit,await disk.read(file),current,false,options);
 const failing=store({io:{...io,async rename(a,b){
  if(b===file)throw Error('locked');
  await io.rename(a,b);
 }}});
 await assert.rejects(failing.write(file,text,before,current,false,options),/locked/);
 assert.equal(await io.readFile(file,'utf8'),edit);
 assert.equal(await disk.previous(await options.backupPath(file)),text);
});


// RST-10. Fault injection runs only in a fresh test directory.
for(const failure of ['transient','persistent','outside edit','session replaced','staged file changed','disk full','permission changed']){
 test('protected publication / '+failure,async t=>{
  const {dir,file,disk}=await setup(t);
  const opts={backupPath:require('../recent.cjs').library(dir).backupPath};
  const current=await disk.write(file,edit,await disk.read(file),()=>true,false,opts);
  const backup=await opts.backupPath(file);
  let attempts=0,valid=true;
  const injected=store({io:{...io,
   async rename(a,b){
    if(b!==file)return io.rename(a,b);
    attempts++;
    if(failure==='transient'&&attempts===2)return io.rename(a,b);
    if(failure==='outside edit')await io.writeFile(file,'external');
    if(failure==='session replaced')valid=false;
    if(failure==='staged file changed')await io.writeFile(a,'changed');
    if(failure==='permission changed')await io.chmod(file,0o400);
    throw Object.assign(Error('sharing violation'),{code:'EBUSY'});
   },
   async open(name,mode,...rest){
    if(failure==='disk full'&&mode==='wx')throw Object.assign(Error('out of space'),{code:'ENOSPC'});
    return io.open(name,mode,...rest);
   }
  }});
  const publish=injected.write(file,text,current,()=>valid,false,opts);
  if(failure==='transient')await publish;else await assert.rejects(publish);
  assert.equal(attempts,failure==='disk full'?0:failure==='persistent'?3:failure==='transient'?2:1);
  assert.equal(await io.readFile(file,'utf8'),failure==='outside edit'?'external':failure==='transient'?text:edit);
  assert.equal(await io.readFile(backup,'utf8'),failure==='transient'?edit:text);
  assert(!(await io.readdir(dir)).some(n=>n.endsWith('.tmp')));
 });
}
test('report can only create new text files outside the protected paths',async t=>{
 const {dir,file}=await setup(t);
 const disk=store({protectedFolders:[path.join(dir,'profile')]});
 await io.mkdir(path.join(dir,'profile'));
 const name=path.join(dir,'report.txt');
 await disk.report(name,'snapshot',()=>true);
 for(const p of [name,file,path.join(dir,'NUL.txt'),path.join(dir,'profile','file.txt')])
  await assert.rejects(disk.report(p,'replacement',()=>true));
 assert.equal(await io.readFile(file,'utf8'),text);
 assert.equal(await io.readFile(name,'utf8'),'snapshot');
});
test('recent map IDs remain stable during repeated saves to the same path',async t=>{
 const {dir,file}=await setup(t),list=require('../recent.cjs').library(dir);
 await list.remember(file);
 const rows=await list.list();
 await list.remember(file);
 assert.deepEqual(await list.list(),rows);
});
test('monitor removal restores an unreachable window without shifting a valid secondary display',()=>{
 const {visibleBounds,displays}=require('../health.cjs');
 const primary={workArea:{x:0,y:40,width:1280,height:680}},secondary={workArea:{x:-2560,y:0,width:2560,height:1440}};
 const box={x:-2000,y:100,width:1510,height:850};
 assert.equal(visibleBounds(box,[secondary,primary],primary),null);
 const owner=new EventEmitter(),screen=new EventEmitter(),powerMonitor=new EventEmitter();
 let positioned,redraw=0;
 Object.assign(owner,{isDestroyed:()=>false,isMinimized:()=>false,isMaximized:()=>false,isFullScreen:()=>false,
  getBounds:()=>box,setBounds:b=>{positioned=b},webContents:{invalidate:()=>redraw++}});
 screen.getAllDisplays=()=>[primary];screen.getPrimaryDisplay=()=>primary;
 displays({owner,screen,powerMonitor});
 screen.emit('display-removed');assert.deepEqual(positioned,primary.workArea);
 powerMonitor.emit('resume');assert.equal(redraw,1);
 owner.emit('closed');assert.equal(screen.listenerCount('display-removed'),0);
 assert.equal(powerMonitor.listenerCount('resume'),0);
});
test('desktop counters reject user strings and non-finite durations, retain only aggregates and detach',()=>{
 const app=new EventEmitter(),owner=new EventEmitter(),screen={};
 owner.webContents=new EventEmitter();owner.getBounds=()=>({});
 screen.getDisplayMatching=()=>({size:{width:1200,height:800},scaleFactor:1.5,displayFrequency:60});
 app.getAppMetrics=()=>[{type:'Tab',name:'SECRET',memory:{workingSetSize:2048}}];
 app.getGPUFeatureStatus=()=>({gpu_compositing:'enabled'});app.isHardwareAccelerationEnabled=()=>true;
 const h=require('../health.cjs').monitor({app,owner,screen});
 h.timing('SECRET',2);h.timing('checkpoint',NaN);h.timing('ready','SECRET');
 h.timing('checkpoint',12);h.timing('checkpoint',9);h.timing('checkpointFailed',0);
 owner.webContents.emit('render-process-gone',{}, {reason:'SECRET'});
 const report=h.report('SECRET');
 assert.match(report,/checkpoint 9.0 \/ 12.0 \(2\)/);assert.match(report,/Failed checkpoints 1/);
 assert.match(report,/Renderer losses 1/);assert(!report.includes('SECRET'));
 owner.emit('closed');assert.equal(app.listenerCount('child-process-gone'),0);
});
test('repeat Save updates the live view but retains the previous distinct map',async t=>{
 const {dir,file,disk}=await setup(t);
 const history=require('../recent.cjs').library(dir);
 const save=async data=>disk.write(file,data,await disk.read(file),()=>true,false,{backupPath:history.backupPath});
 const b=JSON.parse(edit);
 b.workspace={schemaVersion:2,view:{camera:{x:0,y:1,zoom:2},fitOnLoad:false}};
 b.savedAt=100;
 await save(JSON.stringify(b));
 const copy=await history.backupPath(file);
 assert.equal(await io.readFile(copy,'utf8'),text);
 b.savedAt++;
 b.workspace.view.camera.x=30;
 const latest=JSON.stringify(b);
 await save(latest);await save(latest);
 assert.equal(await io.readFile(file,'utf8'),latest);
 assert.equal(await io.readFile(copy,'utf8'),text);
 b.workspace.view.fitOnLoad=true;
 await save(JSON.stringify(b));
 assert.equal(await io.readFile(copy,'utf8'),latest);
});
test('confirm only duplicate names, cancel safely and drop stale IDs',async t=>{
 const {dir,file}=await setup(t);
 const history=require('../recent.cjs').library(dir);
 await history.remember(file);
 const [{id}]=await history.list();
 await history.confirmLocation(id,assert.fail);
 await history.remember(path.join(dir,'other',path.basename(file).toLowerCase().normalize('NFD')));
 const rows=await history.list();
 assert.equal(rows.length,2);assert(!JSON.stringify(rows).includes(dir));
 await assert.rejects(history.confirmLocation(id,p=>{assert.equal(p,file);return false}),/cancelled/);
 assert.deepEqual(await history.list(),rows);
 await history.confirmLocation(id,async p=>p===file);
 assert.equal(await history.resolve(id,false),file);
 await history.forget(id);
 await assert.rejects(history.confirmLocation(id,assert.fail),/missing/);
 await history.confirmLocation(rows[0].id,assert.fail);
});
