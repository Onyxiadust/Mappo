// RDA-12H — Estates, formal gardens and court ornaments.
// Reconstructed from the adjacent audited snapshots. Each match must be unique.
export default function apply(replace) {
  replace(`   const b=ring[(i+1)%ring.length],len=lineDistance(a,b);
   return {a,len,u:(b.x-a.x)/len,v:(b.y-a.y)/len,i};
  }).filter(e=>e.len>1);
  if(profile.purpose==='temple'){
   const names=homes.filter(o=>context.role(o.buildingId)==='temple').map(o=>labels.get(o.buildingId)).join(' ');
   fitSacred(profile,names,edges,anchor,roll,rate,vacant,owners.get(lot.id).rows,occupy);
`, `   const b=ring[(i+1)%ring.length],len=lineDistance(a,b);
   return {a,len,u:(b.x-a.x)/len,v:(b.y-a.y)/len,i};
  }).filter(e=>e.len>1);
  if(estateRole(profile.purpose)){
   fitEstate(profile,labels.get(profile.home.buildingId)??'',edges,anchor,roll,rate,vacant,owners.get(lot.id).rows,occupy);
   return;
  }
  if(profile.purpose==='temple'){
   const names=homes.filter(o=>context.role(o.buildingId)==='temple').map(o=>labels.get(o.buildingId)).join(' ');
   fitSacred(profile,names,edges,anchor,roll,rate,vacant,owners.get(lot.id).rows,occupy);
`);
  replace(`   const home=homes[0];
   if(home){
    const profile=context.profile(lot,homes);
    if(roll('enclose')<=.68||profile.purpose==='temple'||commercialRoles.has(profile.purpose)||craftPlans.has(profile.purpose))fitGroup(lot,homes,roll,vacant,obstacles,profile);
   }
   continue;
  }
`, `   const home=homes[0];
   if(home){
    const profile=context.profile(lot,homes);
    if(roll('enclose')<=.68||estateRole(profile.purpose)||profile.purpose==='temple'||commercialRoles.has(profile.purpose)||craftPlans.has(profile.purpose))fitGroup(lot,homes,roll,vacant,obstacles,profile);
   }
   continue;
  }
`);
  replace(`   continue;
  }
  // Leave loading and selling space open before planting ornamental gardens.
  if(rate&&obstacles.some(o=>o.house&&(context.role(o.buildingId)==='temple'||craftPlans.has(context.role(o.buildingId))||['warehouse','merchant','fisher','bakery'].includes(context.role(o.buildingId)))&&nwGeometryPointLocation(o.ps[0].outer[0],land,m)==='inside'))continue;
  for(let j=0;j<limit;j++){
   const tree=j===0&&roll('canopy')<.77;
   const sizes=tree?[1.42+roll('size')*.5,1.12,.76]:[.52+roll('bush'+j)*.28];
`, `   continue;
  }
  // Leave loading and selling space open before planting ornamental gardens.
  if(rate&&obstacles.some(o=>o.house&&(estateRole(context.role(o.buildingId))||context.role(o.buildingId)==='temple'||craftPlans.has(context.role(o.buildingId))||['warehouse','merchant','fisher','bakery'].includes(context.role(o.buildingId)))&&nwGeometryPointLocation(o.ps[0].outer[0],land,m)==='inside'))continue;
  for(let j=0;j<limit;j++){
   const tree=j===0&&roll('canopy')<.77;
   const sizes=tree?[1.42+roll('size')*.5,1.12,.76]:[.52+roll('bush'+j)*.28];
`);
  replace(` enable(residentialKinds.join(' '),'parcel');
 enable('fountain townwell inlay','square');
 enable('merchant fishrack','parcel');
 enable('sanctuary pew gravestone sarcophagus cryptstairs irongate cypress memorial','sacred');
 enable('hearthforge bellows anvil hammer tongs quench oreheap ingots logstack lumber sawbench cutstone grindstone loom dyevat clothrack yarn kiln potshelf potwheel','workshop');
 enable('haystack plough hive compost scarecrow sheep cow feeder vineyard ditch plankwalk glasshouse orchardrow','field');
`, ` enable(residentialKinds.join(' '),'parcel');
 enable('fountain townwell inlay','square');
 enable('merchant fishrack','parcel');
 enable('throne dais runner brazier colonnade royalsteps archway lionstone royalbasin mirrorpool sundial knothedge parterre lilypond pads koi royalflag','estate');
 enable('sanctuary pew gravestone sarcophagus cryptstairs irongate cypress memorial','sacred');
 enable('hearthforge bellows anvil hammer tongs quench oreheap ingots logstack lumber sawbench cutstone grindstone loom dyevat clothrack yarn kiln potshelf potwheel','workshop');
 enable('haystack plough hive compost scarecrow sheep cow feeder vineyard ditch plankwalk glasshouse orchardrow','field');
`);
  replace(` merchant:['commercial market storage','royal military agricultural domestic religious'],
 inn:['commercial market domestic garden','military industrial agricultural religious modest'],
 temple:['religious ceremonial formal garden cemetery','military industrial market agricultural domestic storage'],
 castle:['royal military defensive ceremonial wealthy formal','industrial agricultural market modest domestic'],
 hall:['civic public formal','industrial agricultural military market domestic storage commercial']
};
function decorPurpose(label=''){
 const rules=[
  ['castle',/\\b(castle|fort|barracks|keep|citadel|garrison|palace|watchtower)\\b/i],
  ['temple',/\\b(abbey|temple|church|chapel|cathedral|vestry|religious|shrine|monastery|cemetery|graveyard|churchyard|burial ground|mausoleum|crypt|memorial garden|sanctuary|cloister)\\b/i],
  ['timber',/\\b(sawmill|sawyer|lumberyard|carpenter|joiner|woodworker|timber yard)\\b/i],
  ['textile',/\\b(weaver|weaving|dyer|dyehouse|textile|clothier|tailor)\\b/i],
`, ` merchant:['commercial market storage','royal military agricultural domestic religious'],
 inn:['commercial market domestic garden','military industrial agricultural religious modest'],
 temple:['religious ceremonial formal garden cemetery','military industrial market agricultural domestic storage'],
 palace:['royal ceremonial wealthy formal garden','industrial agricultural market modest domestic'],
 castle:['royal military defensive ceremonial wealthy formal','industrial agricultural market modest domestic'],
 hall:['civic public formal','industrial agricultural military market domestic storage commercial']
};
function decorPurpose(label=''){
 const rules=[
  ['palace',/\\b(palace|castle|keep|royal court|throne court)\\b/i],
  ['castle',/\\b(fort|barracks|citadel|garrison|watchtower)\\b/i],
  ['temple',/\\b(abbey|temple|church|chapel|cathedral|vestry|religious|shrine|monastery|cemetery|graveyard|churchyard|burial ground|mausoleum|crypt|memorial garden|sanctuary|cloister)\\b/i],
  ['timber',/\\b(sawmill|sawyer|lumberyard|carpenter|joiner|woodworker|timber yard)\\b/i],
  ['textile',/\\b(weaver|weaving|dyer|dyehouse|textile|clothier|tailor)\\b/i],
`);
  replace(`  ['fisher',/\\b(fisherman|fishery|fisher|fishmonger|fishing)\\b/i],
  ['tanner',/\\b(tanner|tannery|leatherworker)\\b/i],
  ['workshop',/\\b(workshop|mill|charcoal)\\b/i],
  ['manor',/\\b(manor|noble|villa|mansion)\\b/i],
  ['hall',/\\b(hall|guildhall|courthouse)\\b/i]
 ];
 return rules.find(([,re])=>re.test(label))?.[0]??'cottage';
`, `  ['fisher',/\\b(fisherman|fishery|fisher|fishmonger|fishing)\\b/i],
  ['tanner',/\\b(tanner|tannery|leatherworker)\\b/i],
  ['workshop',/\\b(workshop|mill|charcoal)\\b/i],
  ['manor',/\\b(manor|noble|villa|mansion|formal garden|koi garden|reflecting garden|knot garden|fountain garden)\\b/i],
  ['hall',/\\b(hall|guildhall|courthouse)\\b/i]
 ];
 return rules.find(([,re])=>re.test(label))?.[0]??'cottage';
`);
  replace(` if(rate>.5)layouts.push([mark,...trees(2.36,0),...trees(2.36,-2.65)]);
 if(rate>.2)layouts.push([mark,...trees(2.36,0)]);
 layouts.push([mark],[[0,0,'cypress',leaf]]);
 // A template includes the gaps between items. Check the whole rectangle
 // so a path, hole or roof cannot run up the aisle or split a pair.
 for(const layout of layouts){
  if(layout.some(([, ,k])=>{
   const rule=placementTags[k];
   return rule.mode!=='sacred'||!placementWeight(rule,profile,[])||
    (rule.near.length&&!layout.some(([, ,other])=>rule.near.includes(other)));
  }))continue;
  const bounds=layout.map(([x,y,k,,n=1])=>{
   const [w,h]=lifeSizes[k],half=(w+(n-1)*1.68)/2;
   return [x-half,x+half,y-h/2,y+h/2];
  });
  const lo=Math.min(...bounds.map(b=>b[2])),hi=Math.max(...bounds.map(b=>b[3]));
  const scale=.81,half=Math.max(...bounds.map(b=>b[1]))*scale,depth=(hi-lo)*scale;
  const approach=layout.some(([, ,k])=>k==='irongate')?1.35:
   layout.some(([, ,k])=>k==='sanctuary'||k==='cryptstairs')?.76:0;
  const nx=Math.ceil(2*half/.55),ny=Math.ceil(depth/.55),rad=Math.hypot(half/nx,depth/ny/2)+.03;
  let best;
  for(const {a,u,v,len,i} of edges){
`, ` if(rate>.5)layouts.push([mark,...trees(2.36,0),...trees(2.36,-2.65)]);
 if(rate>.2)layouts.push([mark,...trees(2.36,0)]);
 layouts.push([mark],[[0,0,'cypress',leaf]]);
 return fitGroundLayouts(layouts,'sacred',profile,edges,anchor,roll,vacant,rows,occupy);
}
const estateRole=role=>role==='manor'||role==='palace';
const groundSpacing=k=>k==='colonnade'?1.82:1.68;
function fitEstate(profile,name,edges,anchor,roll,rate,vacant,rows,occupy){
 const court=profile.purpose==='palace';
 const style=Math.floor(roll('estate-stone')*3),trim=style%2;
 const layouts=[],full=rate>.54,medium=rate>.28;
 const pair=(k,x,y,v=style)=>[[-x,y,k,v],[x,y,k,v]];
 const plants=(x,y)=>pair('cypress',x,y);
 const axis=Math.PI/2;
 const choice=roll('estate-layout');
 if(court){
  const seat=[[0,0,'dais',style],[0,.12,'throne',trim]];
  const carpet=[0,-4.34,'runner',trim];
  const columns=[[-3.22,-3.5,'colonnade',style,4,axis],[3.22,-3.5,'colonnade',style,4,axis]];
  const fire=pair('brazier',1.96,-2.66,trim);
  const courtSeat=/palace|throne/i.test(name)||choice<.45;
  if(courtSeat){
   if(full)layouts.push([...seat,carpet,...columns,...fire],[...seat,carpet,...fire]);
   if(medium)layouts.push([...seat,[0,-2.54,'royalsteps',style],...pair('brazier',3.07,0,trim)]);
   layouts.push([...seat,...pair('brazier',3.07,0,trim)],seat);
  }else{
   const arch=[0,0,'archway',style],steps=[0,-1.34,'royalsteps',style];
   const lions=pair('lionstone',3.74,-1.31,style).map(([x,y,k,v])=>[x,y,k,v,1,x<0?0:Math.PI]);
   const flags=pair('royalflag',3.54,.66,style);
   if(full)layouts.push([arch,steps,...lions,...flags]);
   if(medium)layouts.push([arch,steps,...lions],[arch,...flags]);
   layouts.push([arch,steps],[arch]);
  }
 }else{
  const theme=/koi|pond/i.test(name)?'pond':/reflect/i.test(name)?'pool':
   /knot/i.test(name)?'knot':/formal garden/i.test(name)?'beds':/fountain/i.test(name)?'basin':
   ['pond','pool','knot','beds','basin'][Math.floor(choice*5)];
  if(theme==='pond'){
   // Use the bare-water pond styles so the companions stay individually editable.
   const pond=[[0,0,'lilypond',trim],[-.69,.22,'pads',style],[.51,-.32,'koi',style,1,.4]];
   if(full)pond.push([.94,.43,'koi',(style+1)%3,1,-2.6]);
   if(medium)layouts.push([...pond,...plants(3.85,0)]);
   layouts.push(pond);
  }
  if(theme==='pool'){
   const pool=[0,0,'mirrorpool',style];
   if(full)layouts.push([pool,...plants(3,2.28),...plants(3,-2.28)]);
   layouts.push([pool],[[0,0,'mirrorpool',style,1,axis]]);
  }
  if(theme==='beds'){
   if(full)layouts.push(pair('parterre',2.98,0));
   layouts.push([[0,0,'parterre',style]]);
  }
  if(theme==='knot'){
   if(medium)layouts.push([[0,0,'sundial',style],...pair('knothedge',3.15,0)]);
   layouts.push([[0,0,'knothedge',style]]);
  }
 }
 const basin=[0,0,'royalbasin',style];
 if(medium)layouts.push([basin,...plants(3.26,0)]);
 layouts.push([basin]);
 if(medium)layouts.push([[0,0,'sundial',style],...plants(2.4,0)]);
 layouts.push([[0,0,'sundial',style]]);
 return fitGroundLayouts(layouts,'estate',profile,edges,anchor,roll,vacant,rows,occupy);
}

function fitGroundLayouts(layouts,mode,profile,edges,anchor,roll,vacant,rows,occupy){
 // A template includes the gaps between items. Check the whole rectangle
 // so a path, hole or roof cannot run up the aisle or split a pair.
 for(const layout of layouts){
  if(layout.some(([, ,k])=>{
   const rule=placementTags[k];
   return (rule.mode!==mode&&!(mode==='estate'&&k==='cypress'))||!placementWeight(rule,profile,[])||
    (rule.near.length&&!layout.some(([, ,other])=>rule.near.includes(other)));
  }))continue;
  const bounds=layout.map(([x,y,k,,n=1,angle=0])=>{
   const [w,h]=lifeSizes[k],half=(w+(n-1)*groundSpacing(k))/2;
   const co=Math.abs(Math.cos(angle)),si=Math.abs(Math.sin(angle));
   const dx=half*co+h/2*si,dy=half*si+h/2*co;
   return [x-dx,x+dx,y-dy,y+dy];
  });
  const lo=Math.min(...bounds.map(b=>b[2])),hi=Math.max(...bounds.map(b=>b[3]));
  const scale=mode==='estate'?.78:.81,half=Math.max(...bounds.map(b=>Math.max(-b[0],b[1])))*scale,depth=(hi-lo)*scale;
  const approach=layout.some(([, ,k])=>k==='irongate'||k==='archway')?1.35:
   layout.some(([, ,k])=>k==='sanctuary'||k==='cryptstairs'||k==='dais'||k==='royalsteps')?.76:0;
  const nx=Math.ceil(2*half/.55),ny=Math.ceil(depth/.55),rad=Math.hypot(half/nx,depth/ny/2)+.03;
  let best;
  for(const {a,u,v,len,i} of edges){
`);
  replace(`   for(const fraction of [.5,.22,.78,0,1])for(const inset of [.43,1.12,1.85]){
    const x=half+.3+room*fraction;
    const at=(l,b)=>({x:a.x+u*(x+l)-v*(inset+b),y:a.y+v*(x+l)+u*(inset+b)});
    const score=roll('sacred-edge-'+i)*.32-Math.abs(.5-fraction)-inset*.21;
    if(best&&best.score>=score)continue;
    const samples=[];
    outer:for(let j=0;j<ny;j++)for(let q=0;q<nx;q++){
`, `   for(const fraction of [.5,.22,.78,0,1])for(const inset of [.43,1.12,1.85]){
    const x=half+.3+room*fraction;
    const at=(l,b)=>({x:a.x+u*(x+l)-v*(inset+b),y:a.y+v*(x+l)+u*(inset+b)});
    const score=roll(mode+'-edge-'+i)*.32-Math.abs(.5-fraction)-inset*.21;
    if(best&&best.score>=score)continue;
    const samples=[];
    outer:for(let j=0;j<ny;j++)for(let q=0;q<nx;q++){
`);
  replace(`  }
  if(!best)continue;
  const {at,u,v,samples,flip}=best;
  for(const [x,y,k,variant,n=1] of layout){
   const p=flip?at(-x*scale,(hi-y)*scale):at(x*scale,(y-lo)*scale);
   const r=styledDecoration(k,p.x-anchor.x||0,p.y-anchor.y||0,(flip?Math.atan2(-v,-u):Math.atan2(v,u))*180/Math.PI||0,variant);
   r.scale=scale;
   if(n>1){
    r.size=(n-1)*1.68;r.closed=false;r.points=[{x:-r.size/2,y:0},{x:r.size/2,y:0}];
   }
   rows.push(r);
  }
`, `  }
  if(!best)continue;
  const {at,u,v,samples,flip}=best;
  for(const [x,y,k,variant,n=1,angle=0] of layout){
   const p=flip?at(-x*scale,(hi-y)*scale):at(x*scale,(y-lo)*scale);
   const turn=(flip?Math.atan2(-v,-u):Math.atan2(v,u))+angle;
   const r=styledDecoration(k,p.x-anchor.x||0,p.y-anchor.y||0,turn*180/Math.PI||0,variant);
   r.scale=scale;
   if(n>1){
    r.size=(n-1)*groundSpacing(k);r.closed=false;r.points=[{x:-r.size/2,y:0},{x:r.size/2,y:0}];
   }
   rows.push(r);
  }
`);
}
