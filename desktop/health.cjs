'use strict';
// Main-process counters only. No paths, user strings, machine IDs or map data.
const os=require('node:os');
const {editor}=require('./policy.cjs');
function monitor({app,owner,screen}){
 const page=owner.webContents;
 const rows=new Map(),events={rendererLoss:0,childLoss:0,unresponsive:0,checkpointFailed:0};
 const counters=['prepare','checkpoint','checkpointFailed','ready'];
 const history=[];
 function record(name,ms){
  if(!Number.isFinite(ms)||ms<0||ms>86400000)return;
  if(name==='checkpointFailed'){events.checkpointFailed++;return}
  const row=rows.get(name)||{count:0,max:0};
  row.count++;row.max=Math.max(row.max,ms);row.last=ms;rows.set(name,row);
 }
 function timing(name,ms){if(counters.includes(name))record(name,ms)}
 function sample(){
  try{
   const m={main:0,renderer:0,gpu:0,other:0};
   for(const p of app.getAppMetrics()){
    const k=p.type==='Browser'?'main':p.type==='Tab'?'renderer':p.type==='GPU'?'gpu':'other';
    m[k]+=Math.round(p.memory.workingSetSize/1024);
   }
   m.sum=Object.values(m).reduce((a,b)=>a+b,0);
   history.push(m);
   if(history.length>121)history.shift();
  }catch{ /* Sampling must not interfere with files or shutdown. */ }
 }
 const child=()=>events.childLoss++;
 app.on('child-process-gone',child);
 page.on('render-process-gone',()=>events.rendererLoss++);
 page.on('unresponsive',()=>events.unresponsive++);
 owner.once('ready-to-show',()=>{record('firstWindow',process.uptime()*1000);sample()});
 const timer=setInterval(sample,30000);timer.unref();
 owner.once('closed',()=>{clearInterval(timer);app.removeListener('child-process-gone',child)});
 function report(activity){
  sample();
  const display=screen.getDisplayMatching(owner.getBounds());
  const {width,height}=display.size,scale=display.scaleFactor;
  const latest=history.at(-1);
  const lines=[
   'MappoStudio '+editor.version+' · '+editor.milestone+' · desktop session',
   'Desktop '+require('./package.json').version,
   editor.sha256,process.platform+' '+os.release()+' '+process.arch+' · Electron '+process.versions.electron,
   'Display '+width+' × '+height+' logical pixels · scale '+scale+' · '+display.displayFrequency+' Hz',
   'Hardware acceleration '+(app.isHardwareAccelerationEnabled()?'enabled':'disabled')+' · GPU compositing '+app.getGPUFeatureStatus().gpu_compositing,
   'Elapsed '+Math.round(process.uptime())+' s',
   'Renderer losses '+events.rendererLoss+' · child process losses '+events.childLoss+' · unresponsive events '+events.unresponsive,
   'Failed checkpoints '+events.checkpointFailed,
   'Studio worker observations '+(Number.isSafeInteger(activity)&&activity>=0?activity:'unavailable'),
   'Milliseconds · last / maximum (count)'];
  for(const [key,row] of rows)lines.push(key+' '+row.last.toFixed(1)+' / '+row.max.toFixed(1)+' ('+row.count+')');
  if(latest){
   const first=history[0],peak=Math.max(...history.map(m=>m.sum));
   lines.push('Working sets in MiB · shared memory can be counted twice',
    'Main '+latest.main+' · renderer '+latest.renderer+' · GPU process '+latest.gpu+' · other '+latest.other,
    'Recent sum · first '+first.sum+' · current '+latest.sum+' · peak '+peak+' · samples '+history.length);
   if(latest.sum-first.sum>=256)lines.push('Working sets have grown by at least 256 MiB. Compare at the same map and zoom.');
  }
  return lines.join('\r\n')+'\r\n';
 }
 return {record,timing,report};
}
// Keep a reachable title bar after displays are removed or DPI changes.
function visibleBounds(bounds,displays,primary){
 const available=displays.some(({workArea:a})=>bounds.y>=a.y&&bounds.y+28<=a.y+a.height&&
   Math.min(a.x+a.width,bounds.x+bounds.width)-Math.max(a.x,bounds.x)>=128);
 if(available)return null;
 const a=primary.workArea;
 return {x:a.x,y:a.y,width:Math.min(bounds.width,a.width),height:Math.min(bounds.height,a.height)};
}
function displays({owner,screen,powerMonitor}){
 const check=()=>{
  if(owner.isDestroyed()||owner.isMaximized()||owner.isFullScreen()||owner.isMinimized())return;
  const next=visibleBounds(owner.getBounds(),screen.getAllDisplays(),screen.getPrimaryDisplay());
  if(next)owner.setBounds(next);
 };
 const resume=()=>{check();if(!owner.isDestroyed())owner.webContents.invalidate()};
 const pairs=[[screen,'display-removed',check],[screen,'display-metrics-changed',check],
  [powerMonitor,'resume',resume],[owner,'restore',resume],[owner,'unmaximize',check]];
 for(const [target,event,fn] of pairs)target.on(event,fn);
 owner.once('closed',()=>{for(const [target,event,fn] of pairs)target.removeListener(event,fn)});
}
module.exports={monitor,displays,visibleBounds};
