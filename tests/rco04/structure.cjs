// Compare every declaration, literal and initialization in execution order.
// Only the test reads the archived artifact. Never feed it to the compiler.
const assert=require('node:assert/strict');
const {script,parseJS,opened,sha,writeNew}=require('../rco01/common.cjs');
const {join}=require('node:path');
const [directory,preview,digest,out]=process.argv.slice(2);
assert.equal(process.argv.length,6,'structure.cjs history-directory private.html expected-sha256 new.json');
const left=opened(join(directory,'MappoStudio-RDA-12J.html')),right=opened(preview);
assert.equal(left.sha256,'8c31d6f09366200c47fb395a951cbae4b79e11e69c7ee805dc0d149728d47bb0');
assert.equal(right.sha256,digest);
const get=input=>{
 const data=script(input.bytes.toString('utf8'));
 const ast=parseJS(data.source);
 assert.equal(ast.body.length,1);
 return {outer:ast.body[0].expression.callee.body.body,shell:data.shell};
};
const {outer:a,shell}=get(left),{outer:b,shell:second}=get(right);
assert.equal(sha(shell),sha(second));
assert.equal(a[0].directive,'use strict');
assert.equal(b[0].directive,'use strict');
assert.equal(a.at(-1).expression.callee.name,'nwMountPreview');
const app=b[1].declarations[0];
assert.equal(app.id.name,'__unit0');
const units=app.init.callee.body.body;
assert.equal(units.at(-1).type,'ReturnStatement');
const entry=b.at(-1).declarations[0].init.callee.body.body;
assert.equal(entry.at(-1).type,'ReturnStatement');
assert.equal(entry.at(-2).expression.callee.name,'nwMountPreview');
const rows=units.slice(0,-1);
const example=rows.findIndex(n=>n.declarations?.[0].id.name==='highPassProject');
assert(example>=0);
const constant=rows.splice(example,1)[0];
assert.equal(constant.kind,'const');
const value=constant.declarations[0].init;
assert.equal(value.type,'Literal');
assert(value.value.length>200000);
const source=a.slice(1,-1);
let references=0;
function fingerprint(node,candidate) {
 return sha(JSON.stringify(node,(k,n)=>{
   if(typeof n==='bigint')return n.toString()+'n';
   if(k==='start'||k==='end'||k==='raw')return undefined;
   if(candidate&&n?.type==='Identifier'&&n.name==='highPassProject'){
     references++;
     return value;
   }
   return n;
 }));
}
function name(n){return n.id?.name??n.declarations?.[0].id.name??n.expression?.callee?.name??n.type;}
// Compare the cache with the stage that introduced it, independently of
// visualization changes in RDA-13 through RDA-14.
const cache=opened(join(directory,'MappoStudio-RV4-02.html'));
assert.equal(cache.sha256,'1ed3fc96faf523ddcdc80c5eca7e19d5eb43285f74f4e5c024df8ce32e9b6030');
const c=get(cache).outer;
const find=(list,key)=>{
 const hits=list.filter(row=>name(row)===key);
 assert.equal(hits.length,1,key);
 return hits[0];
};
for(const id of ['lastYardSurvey','yardSurveyKey','yardModel'])
 assert.equal(fingerprint(find(rows,id)),fingerprint(find(c,id)),id);

// Normalize the two explicit source extractions in memory. Test the argument
// order, branch selection, full painter bodies and control initialization.
const painters=[];
for(const n of find(rows,'streetPaint').body.body){
 const call=n.consequent?.argument;
 if(!call?.callee?.name?.match(/^paint\w+Decoration$/))continue;
 const helper=find(rows,call.callee.name);
 assert.deepEqual(helper.params.map(a=>a.name),call.arguments.map(a=>a.name));
 assert(call.arguments.every(a=>a.type==='Identifier'));
 n.consequent=helper.body;
 painters.push(name(helper));
}
assert.equal(painters.length,7);
const studio=find(rows,'nwMountEarth').body.body;
const control=find(studio,'decorationControls');
const locals=control.declarations[0].init.callee.body.body;
assert.equal(locals.at(-1).argument.name,'decorSlider');
studio.splice(studio.indexOf(control),1,...locals.slice(0,-1));

const split=['yardClearance','createPlacementSpace','placeHousehold','placeStreetFurniture','placeFarmPlots',
 'placeWoodlandEdges','placePublicAreas','placeWilderness','placeFreeDecorations','reserveSavedRows','placeYards'];
const moved=[...painters,...split,'lastYardSurvey','yardSurveyKey'];
for(const id of moved)find(rows,id);
const ordered=rows.filter(r=>!moved.includes(name(r)));
assert.equal(ordered.length,source.length);
const audit={};
const hashes=source.map((row,i)=>{
 const id=name(row),current=ordered[i];
 assert.equal(name(current),id);
 const expected=fingerprint(row,false),actual=fingerprint(current,true);
 if(id==='yardModel'||id==='surveyParcelYards'){
  audit[id]={before:expected,after:actual};
 }else assert.equal(expected,actual,'Difference at '+i+' '+id);
 return actual;
});
assert.equal(references,1);
const body=(array,k)=>find(array.filter(n=>n.type==='FunctionDeclaration'),k).body.body;
const same=(a,b,label)=>assert.equal(fingerprint(a),fingerprint(b),label);
const survey=body(source,'surveyParcelYards');
same(body(rows,'yardClearance'),body(survey,'clear'),'containment and clearance');
same(body(rows,'placeHousehold'),body(survey,'fitGroup'),'rotated groups');
const outside=body(survey,'outside');
same(body(rows,'placeStreetFurniture'),body(outside,'streetFurniture'),'street pairs');
for(const key of ['safe','publicRadius','nearLanding','put'])
 same(body(body(rows,'placeFreeDecorations'),key),body(outside,key),key);
const passes=body(rows,'placeFreeDecorations').slice(-5).map(x=>x.expression.callee.name);
assert.deepEqual(passes,['placeFarmPlots','placeWoodlandEdges','placePublicAreas','placeStreetFurniture','placeWilderness']);
const helpers=Object.fromEntries(split.map(k=>[k,fingerprint(find(rows,k))]));
for(const f of [left,right,cache])assert.equal(opened(f.path).sha256,f.sha256);
writeNew(out,{passed:true,reference:left.sha256,candidate:right.sha256,cache:cache.sha256,
 statements:source.length,equivalent:source.length-2,helpers,audit,passes,painters,
 body:sha(JSON.stringify(hashes)),shell:sha(shell),example:sha(Buffer.from(value.value,'base64'))});
console.log('PASS',source.length-2,'ordered statements, 7 painters, Studio controls, RV4-02 cache and shared clearance');
