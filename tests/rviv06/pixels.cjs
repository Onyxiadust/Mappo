'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async function check(p,ui,digest,log,saved){
 await p.mouse.move(5,5);await p.evaluate(()=>two());
 const click=async id=>{await ui(id).evaluate(el=>el.click());await p.evaluate(()=>two())};
 const flag=async(id,value)=>{await ui(id).evaluate((el,v)=>{el.checked=v;el.dispatchEvent(new Event('change',{bubbles:true}))},value);await p.evaluate(()=>two())};
 const canvas=await p.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).canvas);
 const props=[...canvas.decorations??[],...canvas.objects.flatMap(o=>o.settings.yard??[])];
 assert(props.some(o=>o.kind==='bench'&&o.turn===15),'rotated bench missing');
 const before=await digest('clean');
 await click('layer-eye-decor');const hidden=await digest('hidden');assert.notEqual(before.frame,hidden.frame);
 await click('layer-eye-decor');await digest('shown');
 await click('layer-isolate-decor');await digest('solo');
 await click('layer-restore');await digest('restore');
 await flag('roof-shadows',false);await digest('shadows off');
 await flag('roof-shadows',true);await digest('shadows on');
 const pub=await p.evaluate(()=>{
  const c=JSON.parse(Mappo.world.exportArchive()).canvas;
  const bench=[...c.decorations??[],...c.objects.flatMap(o=>o.settings.yard??[])].find(r=>r.kind==='bench');
  const q={...c,decorations:[...c.decorations??[],{...bench,x:51,y:51,turn:75,independent:true}]};
  return Mappo.edit.previewCanvasAppearance({text:JSON.stringify(q),expectedRevision:state().rev}).reviewId;
 });
 const draft=await digest('public review');assert(draft.review);assert.equal(draft.project,saved.project);
 await p.evaluate(token=>{Mappo.edit.cancel(token);return two()},pub);
 const canceled=await digest('cancel');assert(!canceled.review);assert.equal(canceled.project,saved.project);
 const id=await p.evaluate(()=>Mappo.world.getEntities('building')[0].id);
 await p.evaluate(id=>{
  const e=Mappo.edit,r=e.preview({operation:'building-label',targetId:id,label:'Farm'},e.vertexReference());
  e.apply(r.reviewId,r.effects.map(x=>x.id));return two()
 },id);
 const farm=await digest('farm');assert.notEqual(farm.project,saved.project);
 await p.evaluate(()=>{Mappo.edit.undo();return two()});const back=await digest('undo label');
 assert.equal(back.project,saved.project);
 const png=p.waitForEvent('download');await ui('png-open').click();await ui('png-save').click();
 const bytes=fs.readFileSync(await (await png).path());await ui('png-close').click();
 assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[1920,1080]);
 const rgba=await p.evaluate(async b64=>{
  const image=new Image();image.src='data:image/png;base64,'+b64;await image.decode();
  const c=document.createElement('canvas');c.width=image.width;c.height=image.height;
  const target=c.getContext('2d');target.drawImage(image,0,0);
  const d=target.getImageData(0,0,c.width,c.height).data;
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',d)),v=>v.toString(16).padStart(2,'0')).join('');
 },bytes.toString('base64'));
 log({action:'PNG 1920x1080',rgba});
 await p.evaluate(()=>{const text=Mappo.world.exportArchive();Mappo.world.importArchive({text,replace:true});return two()});
 const reopened=await digest('reopen');assert.equal(reopened.project,saved.project);
};
