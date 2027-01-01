// Legacy bank lines bypassed the single-object capacity check. Use the
// restored policy even though later shoreline artwork is still a separate move.
const {readEditor}=require('./compare-adapter.cjs');
const {opened,history,reference,sha,writeNew}=require('../rco01/common.cjs');
const {join}=require('node:path');
const assert=require('node:assert/strict');
const [dir,file,expected,out]=process.argv.slice(2);
const inputs=[opened(join(dir,'MappoStudio-RDA-12J.html')),opened(join(dir,'MappoStudio-RRS-05.html')),opened(file)];
const baseline=history().find(x=>x.stage==='RDA-12J').sha256;
assert.deepEqual(inputs.map(x=>x.sha256),[baseline,reference,expected]);
const results=inputs.map((input,index)=>{
 const api=readEditor(input,['yardModel','styledDecoration','NW_CANVAS_SCHEMA','freeYard'],index===2);
 const max=api.NW_CANVAS_SCHEMA.properties.decorations.maxItems;
 assert.equal(max,9216);
 return [0,max-1,max].map(count=>{
  const row=api.styledDecoration('stool',155,155,0,0);
  const water={id:'entity:test:33',kind:'waterBody',polygons:[{outer:[{x:-50,y:-50},{x:50,y:-50},{x:50,y:50},{x:-50,y:50}],holes:[]}]};
  const plan={areas:[water],paths:[],roads:[],bounds:{minX:-200,minY:-200,maxX:200,maxY:200}};
  const project={world:{entities:[],relations:[],id:'world:11111111'}};
  const app={decorationDensity:100,objects:[],decorations:Array.from({length:count},()=>({...row}))};
  const before=sha(JSON.stringify(app));
  const rows=api.yardModel(plan,project,{},[],app).lots.get(api.freeYard).rows;
  assert.equal(sha(JSON.stringify(app)),before,'Authored rows mutated');
  assert.deepEqual(rows.slice(0,count),app.decorations,'Authored prefix changed');
  if(count&&index)assert.equal(rows.length,max,'Exceeds restored capacity or lost a legal row');
  else if(!count)assert(rows.length>0);
  return {authored:count,total:rows.length,extra:sha(JSON.stringify(rows.slice(count)))};
 });
});
const [original,restored,actual]=results;
assert(original[1].total>9216&&original[2].total>9216,'Expected legacy overflow control');
assert.deepEqual(original[0],actual[0],'Unconstrained automatic rows changed');
assert.deepEqual(actual.slice(1).map(x=>x.total),restored.slice(1).map(x=>x.total));
for(const x of inputs)assert.equal(opened(x.path).sha256,x.sha256);
writeNew(out,{passed:true,candidate:expected,reference,baseline,original,restored,actual});
console.log('PASS 12J overflow reproduced, RRS-05 limit respected, all authored rows retained');
