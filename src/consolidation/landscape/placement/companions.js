// placement · companions


export function placeShoreCompanions({bankCompanions, guards, limit, rows}){
  // Use the same dry-bank placement and occupancy checks as the boulders.
  for(const companion of bankCompanions){
   if(rows.length>=limit)break;
   if(!guards.has(companion.id))companion.fit();
  }
}
