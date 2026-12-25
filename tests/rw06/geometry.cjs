// node --expose-internals tests/rw06/geometry.cjs editor.html sha256 new-report.json
// Read the trusted, verified editor in memory and use its own contour routine.
const assert=require('node:assert/strict');
const {opened,sha,writeNew}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const [file,pin,out]=process.argv.slice(2);
assert.equal(process.argv.length,5);
const input=opened(file);
assert.equal(input.sha256,pin);
assert.equal(input.sha256,require('../../scripts/development/current-preview.cjs').currentPreview().reference.sha256);
const {prefix,suffix}=select(input).cuts;
const {nwContourField}=new Function(prefix+'return {nwContourField};'+suffix)();

function box(id,rise,slopePercent,x=0,r=10){
  const outer=[{x:x-r,y:-r},{x:x+r,y:-r},{x:x+r,y:r},{x:x-r,y:r}];
  return {id,kind:'terrainBand',riseMm:rise*1000,slopePercent,polygons:[{outer,holes:[]}]};
}
const records={};
function sample(name,areas){
  const {lines}=nwContourField(areas);
  const levels=new Set();
  for(const {level,points} of lines){
    assert(Number.isFinite(level)&&points.length===2);
    const [[x,y],[u,v]]=points;
    assert([x,y,u,v].every(Number.isFinite)&&Math.hypot(x-u,y-v)>0);
    levels.add(level);
  }
  records[name]={segments:lines.length,levels:[...levels].sort((a,b)=>a-b),
    digest:sha(JSON.stringify(lines))};
  return lines;
}
assert.deepEqual(sample('empty',[]),[]);
assert.deepEqual(sample('vertical',[box('rise',7,100),box('cut',-11,100,30)]),[]);

// An aligned cliff enclosed by the lattice, far outside both shoulder widths,
// cannot add a single contour, even along a horizontal or vertical grid edge.
const shores=[box('west',4,0,-70),box('east',4,0,70)];
const plain=sample('separate',shores);
assert(plain.length>0);
assert.deepEqual(sample('aligned',[...shores,box('flat',25,100)]),plain);
assert.deepEqual(sample('repeated',shores),plain);

// Independent metre oracle for square plateaus with delta ±4 m. Their
// 36 m reach and the cubic profile are independent of the contour sampler.
function checkSlope(name,areas,base,rise,slope){
  const lines=sample(name,areas);
  const width=36*(1-.91*slope/100)**1.45+1;
  const levels=records[name].levels;
  for(let n=1;n<4;n++)assert(levels.includes(base+Math.sign(rise)*n),name+' '+n);
  let error=0;
  for(const {level,points} of lines)for(const [x,y] of points){
    const d=Math.hypot(Math.max(0,Math.abs(x)-10),Math.max(0,Math.abs(y)-10));
    const t=Math.min(1,d/width);
    error=Math.max(error,Math.abs(level-base-rise*(1-t)**2*(1+2*t)));
  }
  assert(error<.025,name+' exceeds 25 mm sampling tolerance: '+error);
  records[name].maximumErrorMetres=error;
  return lines;
}
const hill=box('gentle',4,0);
const gentle=checkSlope('gentle',[hill],0,4,0);
assert(gentle.some(s=>s.level===2&&s.points.every(([x,y])=>x===28.5&&Math.abs(y)<10)));
checkSlope('negative',[box('depression',-4,32)],0,-4,32);
checkSlope('nested',[box('parent',7,100,0,34),box('child',4,40)],7,4,40);
checkSlope('nestedCut',[box('parent',7,100,0,34),box('cut',-4,40)],7,-4,40);

// A cliff crossing an active shoulder may shift the heights on its top,
// but must not produce intermediate levels or diagonal bridges across it.
const split=sample('crossed',[hill,box('wall',25,100,25,5)]);
assert(split.some(s=>s.level>25));
for(const {level,points} of split){
  assert(level<=4||level>=25);
  for(const [x,y] of points)assert.equal(x>20&&x<30&&Math.abs(y)<5,level>=25);
}
const partial=sample('partialWall',[box('mixed',4,85)]);
assert(partial.length&&partial.every(s=>s.level>0&&s.level<=2));
const high=sample('high',[box('high',2000,0)]);
assert(high.length>0&&high.length<100000);
assert(records.high.levels[0]>1&&records.high.levels.at(-1)>1900);
assert.equal(opened(file).sha256,pin);
writeNew(out,{passed:true,candidate:pin,records});
console.log('PASS',Object.keys(records).length,'contour fields, signed heights, aligned rims, cliffs and steep ranges');
