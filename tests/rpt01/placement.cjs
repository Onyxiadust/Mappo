'use strict';
// Exercise the actual standalone declarations with a small synthetic property.
const {script,sha,parseJS}=require('../rco01/common.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
const body=fs.readFileSync(process.argv[2]);
assert.equal(sha(body),require('./reference.json').sha256);
const {source}=script(body.toString());
const list=parseJS(source).body[0].expression.callee.body.body[1].declarations[0].init.callee.body.body;
const required=new Set(['NW_PROPERTY_USES','NW_PROPERTY_FEATURES','nwPropertyTags','nwPropertyHint','nwEstateRingArea','nwEstateArea',
 'nwClassifyUse','decorProfiles','decorPurpose','decorationContext','placementWeight']);
const chosen=list.filter(n=>required.has(n.id?.name??n.declarations?.[0]?.id.name));
assert.equal(chosen.length,required.size);
const {roles,tags,hint,context,finish,weight}=require('node:vm').runInNewContext(chosen.map(n=>source.slice(n.start,n.end)).join('\n')+
 '\n;({roles:NW_PROPERTY_USES,tags:nwPropertyTags,hint:nwPropertyHint,context:decorationContext,finish:decorPurpose,weight:placementWeight})');
const house={id:'h',kind:'building',payload:{functionalClass:'access-required',label:'Royal palace'}};
const yard={id:'p',kind:'parcel',payload:{tags:tags('cottage')}};
const project={world:{entities:[house,yard],relations:[]}};
const lot={id:'p',polygons:[{outer:[{x:0,y:0},{x:12,y:0},{x:12,y:10},{x:0,y:10}],holes:[]}]};
const profile=()=>context(project).profile(lot,[{buildingId:'h'}]);
assert.equal(profile().purpose,'palace');
for(const use of Object.keys(roles)){
 if(use==='vacant')continue;
 house.payload.tags=tags(use);
 assert.equal(profile().purpose,use);
 const before=JSON.stringify(profile().weights),road=finish(hint(house.payload),'landmark');
 house.payload.label=house.payload.label==='Farm'?'Castle':'Farm';
 assert.equal(JSON.stringify(profile().weights),before);
 assert.equal(finish(hint(house.payload),'landmark'),road);
}
house.payload.tags=tags('smith');
assert(weight({tags:['metalworking'],near:[],kind:'anvil'},profile(),[])>0);
assert.equal(weight({tags:['religious'],near:[],kind:'altar'},profile(),[]),0);
house.payload.tags=tags('cottage');yard.payload.tags=tags('bakery');
assert.equal(profile().purpose,'bakery');
assert.equal(house.payload.tags[0],'cottage');
console.log('PASS',Object.keys(roles).length-1,'building uses, rename-independent decoration weights and road hints, parcel context and legacy fallback');
