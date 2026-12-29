'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const p=require('../policy.cjs');
const blob='blob:mappo://editor/12345678-1234-1234-1234-123456789abc';
test('allow only the chosen GET document and needed local resources',()=>{
 for(const url of [p.home+'?open',p.home+'/foo','file:///other','https://example.invalid/',p.home+'#a','mappo://other/index.html',blob]){
    assert(!p.isDocument({url,method:'GET'}));
 }
 const req={url:p.home,method:'GET',resourceType:'mainFrame'};
 assert(p.permitted(req));assert(!p.permitted({...req,method:'POST'}));assert(!p.permitted({...req,resourceType:'subFrame'}));
 assert(!p.permitted({...req,url:'https://example.invalid'}));
 assert(p.permitted({...req,url:blob,resourceType:'other'}));assert(!p.localBlob(blob.replace('editor','other')));
});
test('download guard permits JSON and PNG basenames',()=>{
 for(const name of ['a.mappo.json','local map.PNG','Šír.mountain.json'])assert(p.downloadName(name));
 for(const name of ['..\\a.json','/a.png','NUL.json','c:here.png','a.json.exe','.png','a.HTM','a\n.json'])assert(!p.downloadName(name));
});
test('script hash is mandatory and eval is excluded',()=>{
 const rule=p.csp.split('; ').find(s=>s.startsWith('script-src'));
 assert.match(rule,/^script-src 'sha256-[a-zA-Z0-9+/]+=*'$/);
 assert(p.csp.includes("connect-src 'none'"));assert(p.csp.includes('worker-src blob:'));
});
test('only a single canonical inline script may supply the pinned hash',()=>{
 const valid='<script>abc</script>';
 assert.equal(p.inlineScriptHash(valid),p.digest('abc','base64'));
 for(const html of ['',valid+valid,'<SCRIPT>abc</SCRIPT>','<script src="abc"></script>',
   '<script>abc</script\t\n bar>', '<script>abc</ScRiPt/>def</script>',
   '<script>abc</script\t\n bar>def</script>', valid+'<script>', '<script>abc'])
   assert.throws(()=>p.inlineScriptHash(html),/Unexpected script boundary/);
});
test('reject missing, truncated or modified resources',()=>{
 const b=fs.readFileSync(require('node:path').join(require('../packaging/identity.cjs').directory,p.file));
 assert.equal(p.verify(b),b);assert.throws(()=>p.verify(Buffer.alloc(0)));
 assert.throws(()=>p.verify(b.subarray(0,-1)));b[42]^=1;assert.throws(()=>p.verify(b));
});
const {EventEmitter}=require('node:events');
const {manage}=require('../lifecycle.cjs');
function mock(){
 const owner=new EventEmitter(),session=new EventEmitter(),app=new EventEmitter();
 app.getPath=()=>'/test';let closed=false;
 const answers=[],warnings=[],prompts=[],loads=[];
 const dialog={showMessageBox:async(_,o)=>warnings.push(o.title),showMessageBoxSync:(_,o)=>{
   prompts.push(o);const next=answers.shift();return typeof next==='function'?next():next;
 }};
 const page=owner.webContents=new EventEmitter();
 owner.isDestroyed=page.isDestroyed=()=>closed;
 owner.close=()=>{closed=true;owner.emit('closed')};
 page.mainFrame={url:p.home};page.getURL=()=>p.home;
 page.loadURL=async url=>loads.push(url);
 manage({app,owner,dialog,session,startFailed:assert.fail});
 const newItem=()=>Object.assign(new EventEmitter(),{getFilename:()=> 'Test.json',getURL:()=>blob,setSaveDialogOptions(o){this.opts=o}});
 return {owner,session,app,answers,warnings,prompts,loads,page,newItem};
}
function blocked(target,name,...args){
 let blocked=false;
 target.emit(name,{preventDefault(){blocked=true}},...args);return blocked;
}
test('reject hidden characters and Windows device filenames',()=>{
 for(const f of ['NUL .png','com¹.json','LPT3.map.PNG','a\u202e.json','a\u200b.json',' x.json','CONIN$.json','a.json\n'])assert(!p.downloadName(f),f);
});
test('admit only necessary local subresources',()=>{
 const req={url:blob,method:'GET'};
 for(const resourceType of ['mainFrame','subFrame','xhr','webSocket','object','stylesheet'])assert(!p.permitted({...req,resourceType}));
 assert(p.permitted({...req,resourceType:'image'}));
 for(const url of [blob+'?a',blob+'#foo',blob.toUpperCase(),blob.replace('12345678','--------'),blob.replace(/1234/,'..')])assert(!p.localBlob(url));
});
test('reject unowned, frameless, unrelated or invalid downloads and broken dialogs',()=>{
 const {session,page,newItem,owner}=mock();
 for(const [source,frame] of [[page,null],[page,{}],[null,page.mainFrame],[{},page.mainFrame]])assert(blocked(session,'will-download',newItem(),source,frame));
 for(const overrides of [{getFilename:()=>'.png'},{getURL:()=>p.home},{setSaveDialogOptions(){throw Error('no destination')}}]){
  assert(blocked(session,'will-download',Object.assign(newItem(),overrides),page,page.mainFrame));
 }
 assert(!blocked(owner,'close'));
});
test('pending copies block close, quit and session end until every transfer finishes',()=>{
 const {session,page,newItem,owner,app}=mock();
 const a=newItem(),b=newItem();
 for(const item of [a,b]){
  assert(!blocked(session,'will-download',item,page,page.mainFrame));
  assert(item.opts.properties.includes('showOverwriteConfirmation'));
 }
 for(const [e,k] of [[owner,'close'],[app,'before-quit'],[owner,'query-session-end']])assert(blocked(e,k));
 a.emit('done',{},'cancelled');assert(blocked(owner,'close'));
 b.emit('done',{},'completed');assert(!blocked(owner,'close'));assert(!blocked(app,'before-quit'));
 owner.close();assert.equal(app.listenerCount('before-quit'),0);assert.equal(session.listenerCount('will-download'),0);
});
test('interrupted transfers warn and release the guard',()=>{
 const {session,page,newItem,owner,warnings}=mock();const item=newItem();
 blocked(session,'will-download',item,page,page.mainFrame);item.emit('done',{},'interrupted');
 assert.deepEqual(warnings,['Download interrupted']);assert(!blocked(owner,'close'));
});
test('only explicit discard bypasses an editor veto, with a single prompt',()=>{
 const {page,prompts,answers,owner}=mock();
 answers.push(()=>{assert(!blocked(page,'will-prevent-unload'));assert(blocked(owner,'close'));return 0},-1,1);
 for(const expected of [false,false,true])assert.equal(blocked(page,'will-prevent-unload'),expected);
 assert.equal(prompts.length,3);assert(prompts.every(o=>o.defaultId===0&&o.cancelId===0));
});
test('prevent reload shortcuts, leave editor commands and Alt+F4 alone',()=>{
 const {page}=mock();
 for(const [key,control,shift,expected] of [['r',true,false,true],['R',true,true,true],['F5',false,false,true],['r',false,false,false],['s',true,false,false],['F4',false,false,false]]){
  assert.equal(blocked(page,'before-input-event',{type:'keyDown',key,control,shift,alt:key==='F4'}),expected);
 }
});
test('renderer loss offers the verified editor or close, never automatic recovery',()=>{
 const {page,answers,prompts,owner,loads}=mock();
 answers.push(0,1);page.emit('render-process-gone',{},{reason:'clean-exit'});assert.equal(prompts.length,0);
 page.emit('render-process-gone',{},{reason:'crashed'});assert.deepEqual(loads,[p.home]);assert(!owner.isDestroyed());
 page.emit('render-process-gone',{},{reason:'oom'});assert(owner.isDestroyed());assert.deepEqual(loads,[p.home]);
});

test('inaccessible profile stops startup without changing profile or exposing a path',()=>{
 const vm=require('node:vm'),source=fs.readFileSync(require.resolve('../main.cjs'),'utf8');
 for(const failure of ['getPath','mkdirSync','setPath']){
  const calls=[];
  const fault=name=>()=>{if(name===failure)throw Error('C:/private');return 'test'};
  const app={enableSandbox(){},setAppUserModelId(){},getPath:fault('getPath'),setPath:fault('setPath'),exit:code=>calls.push(code)};
  const electron={app,protocol:{registerSchemesAsPrivileged(){}},dialog:{showErrorBox:(title,body)=>calls.push([title,body])}};
  const load=name=>name==='./policy.cjs'?p:name==='electron'?electron:name==='node:fs'?{mkdirSync:fault('mkdirSync')}:require(name);
  vm.compileFunction(source,['require'])(load);
  assert.equal(calls[0][0],'MappoStudio could not start');
  assert(!calls[0][1].includes('private'));
  assert.deepEqual(calls.slice(1),[1]);
 }
});
