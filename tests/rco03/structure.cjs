// Compare every declaration, literal and initialization in execution order.
// Only the test reads the archived artifact. Never feed it to the compiler.
const assert=require('node:assert/strict');
const {script,parseJS,opened,sha,writeNew}=require('../rco01/common.cjs');
const [history,preview,digest,out]=process.argv.slice(2);
assert.equal(process.argv.length,6,'structure.cjs history.html private.html expected-sha256 new.json');
const left=opened(history),right=opened(preview);
assert.equal(left.sha256,'89151978a8c54f15734175351d4c6f825a3a07023070f7383b3aaaabbfca74d4');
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
assert.equal(rows.length,source.length);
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
const hashes=source.map((row,i)=>{
 const expected=fingerprint(row,false),actual=fingerprint(rows[i],true);
 assert.equal(expected,actual,'Different syntax at statement '+i+' '+name(row)+' / '+name(rows[i]));
 return expected;
});
assert.equal(references,1);
for(const f of [left,right])assert.equal(opened(f.path).sha256,f.sha256);
writeNew(out,{passed:true,reference:left.sha256,candidate:right.sha256,scope:'Ordered native elevation body and shell. High Pass data resolved once in memory.',
 statements:rows.length,body:sha(JSON.stringify(hashes)),shell:sha(shell),example:sha(Buffer.from(value.value,'base64'))});
console.log('PASS',rows.length,'ordered statements and initializers, HTML shell and High Pass example');
