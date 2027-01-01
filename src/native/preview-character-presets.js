// Presets contain only local appearance fields. The map keeps the resolved
// values, so it needs neither a preset library nor a random seed on reopen.
const NW_CHARACTER_FIELDS=['color','profile','material','visualHeightMetres'];
const NW_CHARACTER_LOOKS=[
 ['Old Town',['ac5037','ce7748','834837'],['gabled','hipped'],['tile','slate'],7,2],
 ['Merchant Quarter',['48637a','576a65','795469'],['hipped','gabled'],['slate','tile'],11,2],
 ['Harbor Ward',['536571','837064','465459'],['flat','gabled'],['stone','slate'],5,2],
 ['Farmstead',['b68842','927445','756744'],['gabled','hipped'],['thatch','tile'],4,1],
 ['Forest Village',['4d735a','748157','895d42'],['gabled','hipped'],['thatch','slate'],5,1.5],
 ['Hill Citadel',['645166','535165','966453'],['hipped','flat'],['stone','slate'],14,4]
];
export function nwCharacterPresets(){
 const mix=(values,weights)=>values.map((value,i)=>({value,weight:weights[i]}));
 return NW_CHARACTER_LOOKS.map(([name,colors,styles,materials,value,variation])=>({name,settings:{
  color:mix(colors.map(hex=>'#'+hex+'ff'),[55,30,15]),
  profile:mix(styles,[75,25]),material:mix(materials,[85,15]),
  visualHeightMetres:{value,variation}
 }}));
}
export function nwRandomCharacter(draw=()=>crypto.getRandomValues(new Uint32Array(1))[0]){
 const pick=n=>draw()%n;
 const looks=nwCharacterPresets();
 const mix=key=>{
  const choices=looks[pick(looks.length)].settings[key];
  const start=pick(choices.length);
  return choices.map((_,i)=>({value:choices[(start+i)%choices.length].value,weight:(i===0?50:10)+pick(36)}));
 };
 const value=4+pick(23)/2;
 return {color:mix('color'),profile:mix('profile'),material:mix('material'),visualHeightMetres:{value,variation:.5+pick(7)/2}};
}
export function nwCharacterCapture(settings){
 return Object.fromEntries(NW_CHARACTER_FIELDS.filter(k=>Object.hasOwn(settings,k)).map(k=>[k,structuredClone(settings[k])]));
}
export function nwCharacterMatches(current,candidate){
 return NW_CHARACTER_FIELDS.every(k=>JSON.stringify(current[k])===JSON.stringify(candidate[k]));
}
export function nwCharacterLibrary(storage){
 const key='mappostudio.royal-character.v1';
 function read(){
  const data=JSON.parse(storage().getItem(key)??'[]');
  if(!Array.isArray(data)||data.some(r=>typeof r?.name!=='string'||!r.name.trim()||!r.settings||typeof r.settings!=='object'))
   throw Error('Could not read saved presets.');
  return data;
 }
 function write(rows){storage().setItem(key,JSON.stringify(rows));}
 return {
  read,
  save(name,settings){
   const rows=read(),value=nwCharacterCapture(settings);
   name=name.trim();
   if(!name||!Object.keys(value).length||rows.some(r=>r.name.toLowerCase()===name.toLowerCase()))return false;
   write([...rows,{name,settings:value}]);return true;
  },
  remove(row){
   const rows=read();
   const index=rows.findIndex(r=>r.name===row.name&&JSON.stringify(r.settings)===JSON.stringify(row.settings));
   if(index===-1)return false;
   rows.splice(index,1);write(rows);return true;
  }
 };
}
