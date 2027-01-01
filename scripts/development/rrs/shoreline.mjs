// Apply only after the unmodified RDA-20 replay has been verified.
// Preserve every earlier automatic row and its index, including woodland
// undergrowth. Each new cluster must fit in space left over by those rows.
export function restoreShoreline(html) {
  function replaceOnce(before, after) {
    const index = html.indexOf(before);
    if (index < 0 || html.lastIndexOf(before) !== index) {
      throw new Error('RRS shoreline expected exactly one match for ' + before.trim().split('\n')[0]);
    }
    html = html.slice(0, index) + after + html.slice(index + before.length);
  }

  replaceOnce("add('scree','wilderness rural','cluster','outcrop');",
    "add('scree','wilderness rural rocky river freshwater','cluster','outcrop');");
  replaceOnce('  const rows=owners.get(freeYard).rows;',
    '  const rows=owners.get(freeYard).rows,bankCompanions=[];');

  replaceOnce(`      rows.push(r);occupy({...p,radius});return true;
     }
     function fringe`, `      rows.push(r);occupy({...p,radius});
      // RRS-04. Loose stones on the dry side of an accepted boulder.
      // Inherit its density roll and finish. Offset along the same normal
      // by both rotating radii plus a little bare ground between the two.
      if(k==='outcrop'&&placementTags.scree.mode==='landscape'&&
         placementTags.scree.near.includes(k)&&accepts('scree')&&rand(d<0?61:62)<.4){
       const size=.72+.2*rand(63);
       const gap=radius+publicRadius('scree',size)+.3+.54*rand(64);
       bankCompanions.push({id:e.id,fit:()=>place('scree',d,offset+gap,v,size,-angle)});
      }
      return true;
     }
     function fringe`);

  replaceOnce(`  if(woods&&rows.length<limit){
   const guards=new Set();`, `  const guards=new Set();
  if((woods||bankCompanions.length)&&rows.length<limit){`);
  replaceOnce('   const stands=[],crownClear=nwForestRims(plan.areas,m);',
    `  }
  if(woods&&rows.length<limit){
   const stands=[],crownClear=nwForestRims(plan.areas,m);`);
  replaceOnce(`  }

 }

 if(rate){
  for(const [id,lot] of owners)if(lot.saved)`, `  }
  // Use the same dry-bank placement and occupancy checks as the boulders.
  for(const companion of bankCompanions){
   if(rows.length>=limit)break;
   if(!guards.has(companion.id))companion.fit();
  }
 }

 if(rate){
  for(const [id,lot] of owners)if(lot.saved)`);
  return html;
}
