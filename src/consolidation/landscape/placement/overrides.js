// Keep the survey and its obstacle reservations intact. Hiding a candidate
// during placement could roll another candidate into the cleared spot.
import {autoDecorationSources} from "./identity.js";

export function projectDecorationEdits(lot,stored,generated,edits,worldId){
 const pending=new Map((edits??[]).map(e=>[e.source,e]));
 const seen=new Set(),ambiguous=new Set();
 for(const row of generated){
  const source=autoDecorationSources.get(row);
  if(seen.has(source))ambiguous.add(source);
  seen.add(source);
 }
 // The source names a logical slot. Also verify the originating world and
 // site, so reusing a slot for another location can't transfer an edit.
 // Quantize below a millimetre to absorb cross-browser trig differences.
 const world=(worldId??'').split(':').at(-1).slice(0,12).padEnd(12,'0');
 const coord=x=>(Math.round(x*100000)+10000000000).toString(16).padStart(10,'0');
 const metres=hex=>(parseInt(hex,16)-10000000000)/100000;
 const rows=lot.rows=stored.slice(),origins=lot.origins=new Array(rows.length);
 // Ground variation follows the generated survey alone. The index used
 // for picking also includes saved rows and skips hidden entries.
 const shades=lot.shades=[];
 for(const [offset,row] of generated.entries()){
  const source=autoDecorationSources.get(row);
  const origin=world+coord(row.x)+coord(row.y);
  const edit=pending.get(source);
  // A resampled grid can put a candidate directly over its old edited
  // site. Reserve that footprint only for a unique slot in the same world.
  // Leave the edit dormant, so no changed site inherits a replacement.
  if(edit&&edit.origin!==origin&&edit.origin.startsWith(world)&&!ambiguous.has(source)&&
     /^v1:(base|rim|summit|plateau|verge):/.test(source)){
   const x=metres(edit.origin.slice(12,22)),y=metres(edit.origin.slice(22));
   if(Math.hypot(row.x-x,row.y-y)<=row.size*row.scale/2)continue;
  }
  if(!source||ambiguous.has(source)||edit&&edit.origin!==origin){
   shades[rows.length]=offset;rows.push(row);origins.push(null);
   continue;
  }
  if(edit){
   pending.delete(source);
   if(!edit.replacement)continue;
  }
  shades[rows.length]=offset;
  rows.push(edit?.replacement??row);
  origins.push({source,origin});
 }
 // A changed road, density or removal of the parent can eliminate
 // the site. Keep the user's work visible and editable in world coordinates.
 for(const {source,origin,replacement} of pending.values())if(replacement){
  rows.push(replacement);origins.push({source,origin});
 }
}
