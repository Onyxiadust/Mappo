// Opt-in, deterministic scheduler controls. No UI or production imports.
import assert from 'node:assert/strict';
import {rdScheduler} from './royal-dispatch.mjs';
function setup(){
 let base={session:'city',revision:1,document:{}},tick=0;
 const workers=[],seen=[],failures=[],alarms=new Set();
 const scheduler=rdScheduler({
  current:()=>base,now:()=>++tick,deliver:data=>seen.push(data),
  fail:(...args)=>failures.push(args),arm:f=>{alarms.add(f);return f;},disarm:f=>alarms.delete(f),
  create(){
   const w={items:[],postMessage(m){this.items.push(m);},terminate(){this.dead=true;},
    reply(type,extra={},tag=this.items.at(-1).tag){this.onmessage({data:{type,tag,elapsed:2,...extra}});}};
   workers.push(w);return w;
  }
 });
 return {scheduler,workers,seen,failures,alarms,replace:()=>{base={...base,revision:base.revision+1};}};
}
const preview={result:{plan:{},effects:[]},spent:100};
for(const field of ['version','generation','session','revision','job','intent']){
 const {scheduler:s,workers,seen,alarms}=setup();
 s.sync();const [w]=workers;
 s.submit('first');s.submit('second');
 assert.equal(w.items.length,1);
 w.reply('hello');w.reply('ready');
 assert.equal(w.items.at(-1).request,'second');
 const {tag}=w.items.at(-1);
 w.reply('review',preview,{...tag,[field]:'wrong'});
 assert.equal(seen.length,0);assert.equal(alarms.size,1);
 w.reply('review',preview);w.reply('review',preview);
 assert.equal(seen.length,1);assert.equal(alarms.size,0);
 s.close();assert(w.dead);
}
{
 const {scheduler:s,workers,seen,replace}=setup();
 s.submit('first');const [w]=workers;
 w.reply('hello');w.reply('ready');s.submit('next');
 assert(w.dead);w.reply('review',preview);
 const second=workers[1];second.reply('hello');second.reply('ready');
 replace();second.reply('review',preview);
 assert(second.dead);assert.equal(seen.length,0);
 s.submit('cancel');s.cancel();
 const third=workers[2];third.reply('hello');third.reply('ready');
 assert.equal(third.items.length,2);
 s.submit('running');s.cancel();assert(third.dead);
 third.reply('review',preview);assert.equal(seen.length,0);
}
for(const fault of ['timeout','error','message','bad shape','over budget','wrong phase']){
 const {scheduler:s,workers,seen,alarms,failures}=setup();
 s.submit('request');
 const [w]=workers;w.reply('hello');w.reply('ready');
 if(fault==='timeout')[...alarms][0]();
 if(fault==='error')w.onerror({});
 if(fault==='message')w.onmessageerror({});
 if(fault==='bad shape')w.reply('review',{});
 if(fault==='over budget')w.reply('review',{...preview,spent:2000001});
 if(fault==='wrong phase')w.reply('ready');
 assert(w.dead);assert.equal(alarms.size,0);assert.equal(seen.length,0);
 assert.equal(failures.length,1);assert.equal(failures[0][1],true);assert.equal(s.submit('fallback'),false);
}
console.log('PASS: six routing fields, duplicates, bounded queue, replacement, cancellation, revision change and six failure paths');
