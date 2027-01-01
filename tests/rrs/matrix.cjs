// Compare accepted documents and layouts, including the complete set of parcel overrides.
const {createCanvas,Path2D,DOMMatrix,ImageData,Canvas}=require('@napi-rs/canvas');
const fs=require('node:fs'), {join}=require('node:path'), assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
Object.assign(globalThis,{Path2D,DOMMatrix,ImageData,OffscreenCanvas:Canvas,document:{createElement:()=>createCanvas(1,1)}});
const maps=require('./maps.json');
const output=join(__dirname,'../../artifacts/rrs');
const hash=b=>createHash('sha256').update(b).digest('hex');
const load=stage=>{
  const html=fs.readFileSync(join(output,'MappoStudio-'+stage+'.html'),'utf8');
  const source=html.split('<script>(function(){')[1].split('nwMountPreview();\n})();')[0];
  return new Function(source+';return {nwCreateEditorHost,nwPngScene,nwScatterPresentation,yardModel,freeYard}')();
};
function inspect(api,data) {
  const host=api.nwCreateEditorHost();
  host.open(new Uint8Array(data));
  const view=host.view(), scene=api.nwPngScene(view);
  const scatter=api.nwScatterPresentation(scene.scatter,scene.project,scene.palette).instances;
  const model=api.yardModel(scene.plan,scene.project,scene.scatter,scatter,scene.appearance);
  const lots=new Map([...model.lots].map(([k,o])=>[k,o.rows]));
  const free=lots.get(api.freeYard);
  lots.delete(api.freeYard);
  return {doc:{...view.document,savedAt:null},scatter,lots,free,items:model.items,save:host.save()};
}
const reference=load('RDA-20'), current=load('RRS-05');
function compare(row) {
  const bytes=fs.readFileSync(join(__dirname,'fixtures',row.file));
  assert.equal(hash(bytes),row.sha256);
  const original=inspect(load(row.stage),bytes);
  const base=inspect(reference,bytes);
  const next=inspect(current,bytes);
  const reopened=inspect(current,next.save);
  assert.equal(original.items.length,row.original);
  assert.equal(base.items.length,row.reference);
  for(const field of ['project','canvas'])assert.deepEqual(next.doc[field],original.doc[field],row.file+' '+field);
  for(const field of ['doc','scatter','lots','free','items']){
    assert.deepEqual(next[field],reopened[field],row.file+' reopen '+field);
    if(field!=='free' && field!=='items')assert.deepEqual(next[field],base[field],row.file+' RDA-20 '+field);
  }
  assert.deepEqual(next.free.slice(0,base.free.length),base.free,row.file+' independent decoration order');
  const extra=next.free.slice(base.free.length);
  assert(extra.every(o=>o.kind==='scree'));
  assert.equal(next.items.length,base.items.length+extra.length);
  if(next.doc.canvas?.landscapeEdited)assert.equal(extra.length,0);
  return {map:row.file,old:base.items.length,current:next.items.length,added:extra.length,scatter:next.scatter.length};
}
assert.equal(maps.length,22);
assert.equal(new Set(maps.map(r=>r.file)).size,22);
const report=[];
for(const row of maps){
  const result=compare(row);
  console.log('PASS',JSON.stringify(result));
  report.push(result);
  global.gc?.();
}
fs.writeFileSync(join(output,'maps.json'),JSON.stringify(report,null,2)+'\n');
