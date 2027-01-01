// placement · markets


export const commercialRoles=new Set(["warehouse","merchant","inn","bakery","fisher"]);

export function tradeChoices(profile,roll,shore){
 const select=(lead,keys,cargo=false)=>{
  const available=new Set(keys.split(' '));
  if(available.has('stall')&&lead==='merchant')available.delete('stall');
  if(lead==='stall')available.delete('merchant');
  const theme=new Set([lead]);
  theme.single=new Set();theme.lead=lead;theme.cargo=cargo;
  return {available,theme};
 };
 switch(profile.purpose){
  case 'warehouse':return select(roll('stock')<.55?'crate':'cask','crate cask cart',true);
  case 'merchant':return select(roll('counter')<.5?'merchant':'stall','merchant stall crate cask urn bench');
  case 'bakery':return select('oven','oven stall crate firewood bench');
  case 'inn':return select(roll('tables')<.55?'dining':'picnic','dining picnic cask bench chair stool urn herb');
  case 'fisher':return shore?select('fishrack','fishrack fishnet crate cask'):select('crate','crate cask bench');
 }
}
