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
 const link=path.join(dir,'link.json');await io.symlink(file,link);
 await assert.rejects(disk.read(link));await assert.rejects(disk.write(link,text,null,()=>true));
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
