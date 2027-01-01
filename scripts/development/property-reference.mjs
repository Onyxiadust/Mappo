// The independent pre-tag decoder cannot accept the property domain. These
// workloads can only create default authored lots and buildings. Check those
// additions independently, then admit every original field with the old law.
// This function is also serialized into the isolated browser oracle.
export function referenceProperties(document,meter){
 const domain='mappo.property-tags/1',added=new Map();
 for(const e of document.project.world.entities){
  if(!Object.hasOwn(e.payload,'tags'))continue;
  const expected=e.kind==='parcel'?['vacant','open']:
   e.kind==='building'?(e.payload.functionalClass==='access-required'?
    ['cottage','residential','domestic','garden']:['outbuilding','domestic','storage']):null;
  meter?.spend();
  if(!expected||e.origin!=='authored'||JSON.stringify(e.payload.tags)!==JSON.stringify(expected))
   throw Error('Unexpected property tags in independent fixture '+e.id);
  added.set(e.id,expected);
  delete e.payload.tags;
 }
 if(document.requiredDomains?.includes(domain)){
  if(!added.size||document.formatVersion!==2||document.requiredDomains.length!==1)
   throw Error('Unexpected property envelope in independent fixture');
  delete document.requiredDomains;
  document.formatVersion=1;
 }
 return added;
}
export function referenceAdmission(bytes,meter,decode,properties=referenceProperties){
 const document=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
 const added=properties(document,meter);
 if(!added.size)return decode(bytes);
 const accepted=decode(new TextEncoder().encode(JSON.stringify(document)));
 const project=accepted.document.project;
 const entities=project.world.entities.map(e=>{
  if(!added.has(e.id))return e;
  const tags=added.get(e.id);
  added.delete(e.id);
  return {...e,payload:{...e.payload,tags}};
 });
 if(added.size)throw Error('Missing property records after independent admission');
 return {...accepted,document:{...accepted.document,project:{...project,world:{...project.world,entities}}}};
}
