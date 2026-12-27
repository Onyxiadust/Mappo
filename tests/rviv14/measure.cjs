'use strict';
const {side,main,assert,print,load,maps,engine}=require('./common.cjs');
main(async p=>{
 for(const name of maps){
  await load(p,name);
  for(let i=0;i<=10;i++){
   const row=await p.evaluate(async()=>{
    const save=el('png-save'),preview=el('png-preview'),dialog=el('png-dialog');
    const measure=async key=>{
     const b=el('png-'+key);
     if(b.disabled)throw Error('disabled '+key);
     let done;
     const ready=new Promise(r=>done=r);
     const ob=new MutationObserver(()=>{if(!save.disabled)done(performance.now())});
     ob.observe(save,{attributes:true,attributeFilter:['disabled']});
     const start=performance.now();b.click();const sync=performance.now();
     const stop=save.disabled?await ready:sync;ob.disconnect();
     if(!dialog.open||save.disabled||preview.hidden||preview.width!==1920||preview.height!==1080)throw Error('invalid export');
     return {sync:sync-start,ready:stop-start,status:el('png-status').textContent};
    };
    const open=await measure('open'),repeat=await measure('render');
    const close=performance.now();
    await new Promise(resolve=>{dialog.addEventListener('close',resolve,{once:true});el('png-close').click()});
    const release=performance.now()-close;
    if(!save.disabled||!preview.hidden||preview.width!==1||preview.height!==1)throw Error('not released');
    await frames();
    return {open,repeat,release};
   });
   print({name,i,...row});assert.equal(row.open.status,row.repeat.status);
  }
 }
}).catch(e=>{console.error(e.stack);process.exitCode=1});
