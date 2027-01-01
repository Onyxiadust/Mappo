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
const settled=()=>new Promise(resolve=>setImmediate(resolve));
function mock(nativeBusy=()=>false){
 const owner=new EventEmitter(),session=new EventEmitter(),app=new EventEmitter();
 app.getPath=()=>'/test';let closed=false;
 const answers=[],warnings=[],prompts=[],loads=[];
 const dialog={showMessageBox:async(_,o)=>warnings.push(o.title),showMessageBoxSync:(_,o)=>{
   prompts.push(o);const next=answers.shift();return typeof next==='function'?next():next;
 }};
 const page=owner.webContents=new EventEmitter();
 owner.isDestroyed=page.isDestroyed=()=>closed;
 owner.destroy=()=>{closed=true;owner.emit('closed')};
 owner.close=()=>{if(!blocked(owner,'close'))owner.destroy()};
 page.mainFrame={url:p.home,executeJavaScript:async()=>true};page.getURL=()=>p.home;
 page.isLoadingMainFrame=()=>false;
 page.loadURL=async url=>loads.push(url);
 manage({app,owner,dialog,session,startFailed:assert.fail,nativeBusy});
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
test('reject unowned, frameless, unrelated or invalid downloads and broken dialogs',async()=>{
 const {session,page,newItem,owner}=mock();
 for(const [source,frame] of [[page,null],[page,{}],[null,page.mainFrame],[{},page.mainFrame]])assert(blocked(session,'will-download',newItem(),source,frame));
 for(const overrides of [{getFilename:()=>'.png'},{getURL:()=>p.home},{setSaveDialogOptions(){throw Error('no destination')}}]){
  assert(blocked(session,'will-download',Object.assign(newItem(),overrides),page,page.mainFrame));
 }
 owner.close();await settled();assert(owner.isDestroyed());
});
test('pending copies block close, quit and session end until every transfer finishes',async()=>{
 const {session,page,newItem,owner,app}=mock();
 const a=newItem(),b=newItem();
 for(const item of [a,b]){
  assert(!blocked(session,'will-download',item,page,page.mainFrame));
  assert(item.opts.properties.includes('showOverwriteConfirmation'));
 }
 for(const [e,k] of [[owner,'close'],[app,'before-quit'],[owner,'query-session-end']])assert(blocked(e,k));
 a.emit('done',{},'cancelled');assert(blocked(owner,'close'));
 b.emit('done',{},'completed');assert(blocked(app,'before-quit'));await settled();
 assert(owner.isDestroyed());assert.equal(app.listenerCount('before-quit'),0);assert.equal(session.listenerCount('will-download'),0);
});
test('interrupted transfers warn and release the guard',async()=>{
 const {session,page,newItem,owner,warnings}=mock();const item=newItem();
 blocked(session,'will-download',item,page,page.mainFrame);item.emit('done',{},'interrupted');
 assert.deepEqual(warnings,['Download interrupted']);owner.close();await settled();assert(owner.isDestroyed());
});
test('the live document decides protection and listener errors keep the window open',async()=>{
 const {runInNewContext}=require('node:vm');
 for(const state of ['clean','pending label','draft','error','initializing']){
  const {page,owner,prompts,warnings,answers}=mock();
  const window=Object.assign(new EventTarget(),{Mappo:{}});
  let calls=0;
  window.addEventListener('beforeunload',event=>{
   calls++;
   if(state==='pending label')event.preventDefault();
   if(state==='error')window.dispatchEvent(new Event('error'));
  });
  window.addEventListener('beforeunload',event=>{if(state==='draft')event.preventDefault()});
  const document={readyState:state==='initializing'?'loading':'complete'};
  page.mainFrame.executeJavaScript=async code=>runInNewContext(code,{window,Event,document});
  answers.push(0);owner.close();await settled();
  assert.equal(calls,state==='initializing'?0:1);
  assert.equal(owner.isDestroyed(),state==='clean');
  assert.equal(prompts.length,['pending label','draft'].includes(state)?1:0);
  assert.equal(warnings.length,['error','initializing'].includes(state)?1:0);
 }
});
test('coalesce Quit and close before native unload, honor Stay, cancel and explicit discard',async()=>{
 const {app,owner,page,prompts,answers}=mock();
 const reply=Promise.withResolvers();let checks=0;
 page.mainFrame.executeJavaScript=()=>{checks++;return reply.promise};
 answers.push(0,-1,1);
 assert(blocked(app,'before-quit'));owner.close();assert(blocked(owner,'query-session-end'));
 assert.equal(checks,1);assert.equal(prompts.length,0);assert(!owner.isDestroyed());
 reply.resolve(false);await settled();assert.equal(prompts.length,1);assert(!owner.isDestroyed());
 owner.close();await settled();assert(!owner.isDestroyed());
 owner.close();await settled();assert(owner.isDestroyed());assert.equal(prompts.length,3);
});
test('a missed deadline invalidates even a late clean response and permits a fresh check',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const {owner,page,warnings,answers,prompts}=mock();
 const reply=Promise.withResolvers();
 page.mainFrame.executeJavaScript=()=>reply.promise;
 owner.close();t.mock.timers.tick(15000);
 assert.deepEqual(warnings,['Editor not ready']);assert(!owner.isDestroyed());
 answers.push(0);page.mainFrame.executeJavaScript=async()=>false;
 owner.close();reply.resolve(true);await settled();
 assert.equal(prompts.length,1);assert(!owner.isDestroyed());
});
test('renderer errors, invalid answers and unavailable documents cannot grant a close',async()=>{
 for(const response of [()=>{throw Error('frame lost')},async()=>{throw Error('unavailable')},async()=>null,async()=>'true']){
  const {owner,page,warnings}=mock();page.mainFrame.executeJavaScript=response;
  owner.close();await settled();assert(!owner.isDestroyed());assert.deepEqual(warnings,['Editor not ready']);
 }
 for(const change of [p=>p.getURL=()=>'',p=>p.isLoadingMainFrame=()=>true,p=>p.mainFrame.url='about:blank']){
  const {owner,page,warnings}=mock();let checked=false;change(page);
  page.mainFrame.executeJavaScript=async()=>{checked=true;return true};
  owner.close();await settled();assert(!owner.isDestroyed());assert(!checked);assert.equal(warnings.length,1);
 }
});
test('navigation, renderer loss and frame replacement invalidate in-flight replies',async()=>{
 for(const change of [p=>p.emit('did-start-navigation',{isMainFrame:true}),
   p=>p.emit('render-process-gone',{},{reason:'crashed'}),p=>p.mainFrame={...p.mainFrame}]){
  const {owner,page,answers,prompts}=mock();answers.push(0);
  owner.close();change(page);await settled();
  assert(!owner.isDestroyed());assert(!prompts.some(o=>o.title==='Unsaved work'));
 }
});
test('native operations and downloads still block at reply and after explicit discard',async()=>{
 let busy=true;
 const {owner,page,answers,prompts,session,newItem}=mock(()=>busy);
 page.mainFrame.executeJavaScript=async()=>false;
 owner.close();busy=false;await settled();assert.equal(prompts.length,0);
 owner.close();busy=true;await settled();assert.equal(prompts.length,0);
 busy=false;
 answers.push(()=>{busy=true;return 1},()=>{blocked(session,'will-download',newItem(),page,page.mainFrame);return 1});
 owner.close();await settled();assert(!owner.isDestroyed());
 busy=false;owner.close();await settled();assert(!owner.isDestroyed());assert.equal(prompts.length,2);
});
test('clean approval is consumed once and leaves the normal close veto intact',async()=>{
 const {owner,page,prompts,answers}=mock();
 let closeEvents=0;owner.on('close',event=>{closeEvents++;event.preventDefault()});
 owner.close();await settled();assert.equal(closeEvents,2);assert(!owner.isDestroyed());
 answers.push(0);page.mainFrame.executeJavaScript=async()=>false;
 owner.close();await settled();assert.equal(closeEvents,3);assert.equal(prompts.length,1);assert(!owner.isDestroyed());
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
