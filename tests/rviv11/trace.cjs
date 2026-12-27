'use strict';
const {api,load,request,drain,sha,assert}=require('./common.cjs');
const [file,side]=process.argv.slice(2);
const reasons=['cached district miss','district miss','district bounds','occupied','corners','edge','unsafe','road','junction','existing','entry'];
let counts;
globalThis.hit=k=>{if(counts)counts[k]=(counts[k]??0)+1};
globalThis.shadow=(box,occupied,candidates,near)=>{
 if(occupied===candidates)return;
 const here=occupied.filter(o=>near(o,box)),actual=candidates.filter(o=>near(o,box));
 assert.equal(here.length,actual.length);here.forEach((v,i)=>assert.equal(v,actual[i]));
 counts.omitted=(counts.omitted??0)+occupied.length-candidates.length;
};
globalThis.shadowPaint=(test,answer,work)=>{
 const m={spent:0,spend(n=1){this.spent+=n}};
 assert.equal(test(m),answer);assert.equal(m.spent,work);hit('verified paint');
};
function trace(s){
 const i=s.indexOf('function place(mid,w,h,taper,order,occupied=lots){'),j=s.indexOf('return {...box,entry,approach',i);assert(i>0&&j>i);
 let n=0;
 const place=s.slice(i,j).replace('occupied=lots){','occupied=lots){globalThis.hit("attempt");').replaceAll('return false;',()=>`return (globalThis.hit(${JSON.stringify(reasons[n++])}),false);`);
 assert.equal(n,reasons.length);
 s=s.slice(0,i)+place+'globalThis.hit("accepted");'+s.slice(j);
 for(const f of ['nwFrontageNear','nwHouseSite','terraceFit','nwScatterShapeCircle','nwEvaluateScatter','nwStreetLots','nwDiversityWord','nwScatterStream','nwGeometryPathHitsPolygons','nwGeometryPolygonsContact']){
  const a=s.indexOf('function '+f+'('),b=s.indexOf('{',a);assert(a>0&&b>a);s=s.slice(0,b+1)+'globalThis.hit("'+f+'");'+s.slice(b+1);
 }
 s=s.replace('function admit(doc,checkEditor){','function admit(doc,checkEditor){globalThis.hit(checkEditor?"admission + edit":"admission");')
 .replace('function allowed(p,r,id=null){','function allowed(p,r,id=null){globalThis.hit("clearance");');
 if(side==='B'){
  const key='const candidates=contacts(box,occupied);';
  assert(s.includes(key));s=s.replace(key,key+'globalThis.shadow(box,occupied,candidates,(a,b)=>a.left<=b.right&&a.right>=b.left&&a.bottom<=b.top&&a.top>=b.bottom);');
  s=s.replace('function fitsPaint(p,r){','function fitsPaint(p,r){const before=m.snapshot().spent;')
   .replace('   return fits;\n  }\n  function allowed','   globalThis.shadowPaint(probe=>nwScatterShapeCircle(paint,p,r,true,probe),fits,m.snapshot().spent-before);return fits;\n  }\n  function allowed')
   .replace('top)m.spend();\n    else if(nwScatterDistance','top){globalThis.hit("skipped distance");m.spend();}\n    else if(nwScatterDistance');
  assert(s.includes('globalThis.shadowPaint('));
 }
 return s;
}
const e=api(file,side,trace);
for(const name of ['hill','dense','world']){
 const g=e.nwLocalStudioSteps(request(load(name),1,42));let k=g.next();
 while(!k.done){
  const stage=k.value[0];counts={};const t=performance.now();k=g.next();
  console.log(JSON.stringify({name,stage,counts,ms:performance.now()-t,hash:k.done?sha(k.value.city.bytes):null}));counts=null;
 }
}
