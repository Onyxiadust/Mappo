// RDA-12I — Garrisons, defenses and military property labels.
// Reconstructed from the adjacent audited snapshots. Each match must be unique.
export default function apply(replace) {
  replace(`      main.payload.label=name;labels.set(house,name);signs++;
     }
    }
    if(civilization&&s.owner){
     const town=civilization[s.center-1],name=s.local.name;
     town.uses[name]=(town.uses[name]??0)+1;
`, `      main.payload.label=name;labels.set(house,name);signs++;
     }
    }
    if(architecture.labels&&s.owner&&s.local?.name==='Highland'&&city.summary.regionPlan.centers[s.center-1]?.identity==='Mountain fortress'&&!main.payload.label&&!design?.record?.trade&&!design?.civic&&!shape.wings?.length){
     const draw=nwDiversityWord(p.regionPlan.buildingSeed,'buildings','garrison',String(s.index));
     if(draw%6===0){
      const name=['Barracks','Watchtower','Archery range','Military camp','Fort','Outpost'][Math.floor(draw/6)%6];
      main.payload.label=name;labels.set(house,name);signs++;
     }
    }
    if(civilization&&s.owner){
     const town=civilization[s.center-1],name=s.local.name;
     town.uses[name]=(town.uses[name]??0)+1;
`);
  replace(`   const b=ring[(i+1)%ring.length],len=lineDistance(a,b);
   return {a,len,u:(b.x-a.x)/len,v:(b.y-a.y)/len,i};
  }).filter(e=>e.len>1);
  if(estateRole(profile.purpose)){
   fitEstate(profile,labels.get(profile.home.buildingId)??'',edges,anchor,roll,rate,vacant,owners.get(lot.id).rows,occupy);
   return;
`, `   const b=ring[(i+1)%ring.length],len=lineDistance(a,b);
   return {a,len,u:(b.x-a.x)/len,v:(b.y-a.y)/len,i};
  }).filter(e=>e.len>1);
  if(profile.purpose==='castle'){
   fitMilitary(profile,labels.get(profile.home.buildingId)??'',edges,anchor,roll,rate,vacant,owners.get(lot.id).rows,occupy);
   return;
  }
  if(estateRole(profile.purpose)){
   fitEstate(profile,labels.get(profile.home.buildingId)??'',edges,anchor,roll,rate,vacant,owners.get(lot.id).rows,occupy);
   return;
`);
  replace(`   const home=homes[0];
   if(home){
    const profile=context.profile(lot,homes);
    if(roll('enclose')<=.68||estateRole(profile.purpose)||profile.purpose==='temple'||commercialRoles.has(profile.purpose)||craftPlans.has(profile.purpose))fitGroup(lot,homes,roll,vacant,obstacles,profile);
   }
   continue;
  }
`, `   const home=homes[0];
   if(home){
    const profile=context.profile(lot,homes);
    if(roll('enclose')<=.68||profile.purpose==='castle'||estateRole(profile.purpose)||profile.purpose==='temple'||commercialRoles.has(profile.purpose)||craftPlans.has(profile.purpose))fitGroup(lot,homes,roll,vacant,obstacles,profile);
   }
   continue;
  }
`);
  replace(`  }
  if(boundary){
   if(!obstacles.some(o=>o.house&&nwGeometryPointLocation(o.ps[0].outer[0],land,m)==='inside'))continue;
   const runs=fitParcelFences(ring,lot.id,roll,obstacles,vacant,clear);
   for(const run of runs){
    fences.push(run);
`, `  }
  if(boundary){
   if(!obstacles.some(o=>o.house&&nwGeometryPointLocation(o.ps[0].outer[0],land,m)==='inside'))continue;
   if(rate&&obstacles.some(o=>o.house&&context.role(o.buildingId)==='castle'&&nwGeometryPointLocation(o.ps[0].outer[0],land,m)==='inside'))continue;
   const runs=fitParcelFences(ring,lot.id,roll,obstacles,vacant,clear);
   for(const run of runs){
    fences.push(run);
`);
  replace(`   continue;
  }
  // Leave loading and selling space open before planting ornamental gardens.
  if(rate&&obstacles.some(o=>o.house&&(estateRole(context.role(o.buildingId))||context.role(o.buildingId)==='temple'||craftPlans.has(context.role(o.buildingId))||['warehouse','merchant','fisher','bakery'].includes(context.role(o.buildingId)))&&nwGeometryPointLocation(o.ps[0].outer[0],land,m)==='inside'))continue;
  for(let j=0;j<limit;j++){
   const tree=j===0&&roll('canopy')<.77;
   const sizes=tree?[1.42+roll('size')*.5,1.12,.76]:[.52+roll('bush'+j)*.28];
`, `   continue;
  }
  // Leave loading and selling space open before planting ornamental gardens.
  if(rate&&obstacles.some(o=>o.house&&(context.role(o.buildingId)==='castle'||estateRole(context.role(o.buildingId))||context.role(o.buildingId)==='temple'||craftPlans.has(context.role(o.buildingId))||['warehouse','merchant','fisher','bakery'].includes(context.role(o.buildingId)))&&nwGeometryPointLocation(o.ps[0].outer[0],land,m)==='inside'))continue;
  for(let j=0;j<limit;j++){
   const tree=j===0&&roll('canopy')<.77;
   const sizes=tree?[1.42+roll('size')*.5,1.12,.76]:[.52+roll('bush'+j)*.28];
`);
  replace(` enable(residentialKinds.join(' '),'parcel');
 enable('fountain townwell inlay','square');
 enable('merchant fishrack','parcel');
 enable('throne dais runner brazier colonnade royalsteps archway lionstone royalbasin mirrorpool sundial knothedge parterre lilypond pads koi royalflag','estate');
 enable('sanctuary pew gravestone sarcophagus cryptstairs irongate cypress memorial','sacred');
 enable('hearthforge bellows anvil hammer tongs quench oreheap ingots logstack lumber sawbench cutstone grindstone loom dyevat clothrack yarn kiln potshelf potwheel','workshop');
`, ` enable(residentialKinds.join(' '),'parcel');
 enable('fountain townwell inlay','square');
 enable('merchant fishrack','parcel');
 enable('curtain stockade turret bastion lookout gatehouse portcullis barricade beacon pavilion ridgecamp supplycart bullseye sparring shields spears drillshade pennant firepit logseat','military');
 enable('throne dais runner brazier colonnade royalsteps archway lionstone royalbasin mirrorpool sundial knothedge parterre lilypond pads koi royalflag','estate');
 enable('sanctuary pew gravestone sarcophagus cryptstairs irongate cypress memorial','sacred');
 enable('hearthforge bellows anvil hammer tongs quench oreheap ingots logstack lumber sawbench cutstone grindstone loom dyevat clothrack yarn kiln potshelf potwheel','workshop');
`);
  replace(` inn:['commercial market domestic garden','military industrial agricultural religious modest'],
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
`, ` inn:['commercial market domestic garden','military industrial agricultural religious modest'],
 temple:['religious ceremonial formal garden cemetery','military industrial market agricultural domestic storage'],
 palace:['royal ceremonial wealthy formal garden','industrial agricultural market modest domestic'],
 castle:['military defensive training camp royal ceremonial wealthy formal','industrial agricultural market modest domestic'],
 hall:['civic public formal','industrial agricultural military market domestic storage commercial']
};
function decorPurpose(label=''){
 const rules=[
  ['palace',/\\b(palace|castle|keep|royal court|throne court)\\b/i],
  ['castle',/\\b(fort|fortress|barracks|citadel|garrison|watchtower|outpost|military camp|army camp|encampment|training yard|archery range|drill yard|guardhouse|stockade|gatehouse|guard post|palisade)\\b/i],
  ['temple',/\\b(abbey|temple|church|chapel|cathedral|vestry|religious|shrine|monastery|cemetery|graveyard|churchyard|burial ground|mausoleum|crypt|memorial garden|sanctuary|cloister)\\b/i],
  ['timber',/\\b(sawmill|sawyer|lumberyard|carpenter|joiner|woodworker|timber yard)\\b/i],
  ['textile',/\\b(weaver|weaving|dyer|dyehouse|textile|clothier|tailor)\\b/i],
`);
  replace(` layouts.push([mark],[[0,0,'cypress',leaf]]);
 return fitGroundLayouts(layouts,'sacred',profile,edges,anchor,roll,vacant,rows,occupy);
}
const estateRole=role=>role==='manor'||role==='palace';
const groundSpacing=k=>k==='colonnade'?1.82:1.68;
function fitEstate(profile,name,edges,anchor,roll,rate,vacant,rows,occupy){
 const court=profile.purpose==='palace';
 const style=Math.floor(roll('estate-stone')*3),trim=style%2;
`, ` layouts.push([mark],[[0,0,'cypress',leaf]]);
 return fitGroundLayouts(layouts,'sacred',profile,edges,anchor,roll,vacant,rows,occupy);
}
function fitMilitary(profile,name,edges,anchor,roll,rate,vacant,rows,occupy){
 const style=Math.floor(roll('garrison-style')*3),hot=roll('beacon')<.62?0:1;
 const kind=/camp|encampment/i.test(name)?'camp':/archery|range/i.test(name)?'range':
  /training|drill|barracks/i.test(name)?'drill':/watchtower|guardhouse/i.test(name)?'watch':'fort';
 const full=rate>.54,mid=rate>.28,layouts=[];
 const mark=[0,0,'pennant',style];
 const practice=(n,y=0)=>[0,y,'bullseye',style,n];
 const tents=(n,y=0)=>[0,y,'ridgecamp',style,n];
 const dummies=[[-1.45,0,'sparring',style],[1.45,0,'sparring',style]];
 if(kind==='camp'){
  const command=[0,0,'pavilion',style];
  const rest=[[0,0,'firepit',hot],[0,1.65,'logseat',style],[0,-1.65,'logseat',style]];
  if(full&&!/encampment/i.test(name))layouts.push([command,tents(3,4.95),[5.04,0,'supplycart',style,1,Math.PI/2],[-5.04,0,'pennant',style]],
   [tents(2),[0,-2.95,'firepit',hot],[0,-4.69,'logseat',style]], [command,[0,-4.6,'supplycart',style]]);
  if(mid&&/encampment/i.test(name))layouts.push(rest);
  if(mid)layouts.push([command],[tents(2)],rest);
  layouts.push([tents(1)],[[0,0,'firepit',hot]]);
 }else if(kind==='range'){
  if(full)layouts.push([practice(3,3.8),[0,-2.25,'drillshade',style],[-4,-2.25,'shields',style],[4,-2.25,'spears',style]]);
  if(mid)layouts.push([practice(3)], [practice(2)]);
  layouts.push([practice(1)]);
 }else if(kind==='drill'){
  if(full)layouts.push([...dummies,[-3.96,2.87,'shields',style],[3.96,2.87,'spears',style],[0,2.87,'drillshade',style]]);
  if(mid)layouts.push([...dummies,[-1.83,2.1,'shields',style],[1.83,2.1,'spears',style]],
    [[0,0,'sparring',style],[0,2,'shields',style]],dummies);
  layouts.push([[0,0,'sparring',style]]);
 }else if(kind==='watch'){
  const tower=[0,0,'lookout',style];
  if(mid)layouts.push([tower,[3.42,0,'beacon',hot],[-3.42,0,'pennant',style]]);
  layouts.push([tower]);
 }else{
  if(!/guard post/i.test(name)&&fitRampart(profile,name,edges,anchor,roll,rate,vacant,rows,occupy))return;
  if(mid)layouts.push([[-2.8,0,'barricade',style],[2.8,0,'barricade',style],mark]);
  layouts.push([[0,0,'barricade',style]]);
 }
 layouts.push([mark]);
 fitGroundLayouts(layouts,'military',profile,edges,anchor,roll,vacant,rows,occupy);
}
function fitRampart(profile,name,edges,anchor,roll,rate,vacant,rows,occupy){
 const timber=/outpost|stockade|palisade/i.test(name);
 const wall=timber?'stockade':'curtain',variant=Math.floor(roll('wall')*3);
 const tower=timber?'lookout':/citadel/i.test(name)?'bastion':'turret';
 const options=[];
 if(rate>.54)options.push([12.8,tower,'portcullis'],[11.6,tower,null]);
 if(!timber&&rate>.28)options.push([11.2,null,'gatehouse']);
 if(rate>.28)options.push([8.4,null,'portcullis'],[6.6,null,'portcullis']);
 if(rate>.28&&/gatehouse/i.test(name))options.unshift([11.2,null,'gatehouse']);
 options.push([7,null,null],[5.6,null,null]);
 const scale=.72;
 for(const [length,attached,gate] of options){
  if([wall,attached,gate].filter(Boolean).some(k=>placementTags[k].mode!=='military'||!placementWeight(placementTags[k],profile,[])))continue;
  const ext=attached?lifeSizes[attached][0]/2:0;
  const w=scale*(length+2*ext),h=scale*Math.max(lifeSizes[wall][1],2*ext,gate?lifeSizes[gate][1]:0);
  const nx=Math.ceil(w/.48),ny=Math.ceil(h/.48),radius=Math.hypot(w/nx,h/ny)/2+.04;
  for(const {a,u,v,len} of [...edges].sort((a,b)=>b.len-a.len)){
   if(len<w+.8)continue;
   for(const t of [.5,.08,.92,.28,.72]){
    const d=w/2+.4+t*(len-w-.8),inset=gate?1.68:.49;
    const at=(x,y)=>({x:a.x+(d+x)*u-(inset+y)*v,y:a.y+(d+x)*v+(inset+y)*u});
    const samples=[];
    for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)samples.push({...at(w*((i+.5)/nx-.5),h*(j+.5)/ny),radius});
    // Leave a clear approach on both sides. No path is rewritten by a wall.
    if(gate)for(const x of [-.52,0,.52])for(const gap of [.24,.67,1.05])
     for(const y of [-gap,h+gap])samples.push({...at(x,y),radius:.35});
    if(!samples.every(p=>vacant(p,p.radius)))continue;
    const r=makeLine(wall,[-1,1].map(s=>at(s*scale*length/2,h/2)),false,anchor,{variant,scale});
    if(!r)continue;
    if(attached)r.towers=[0,1].map(t=>({edge:0,t,kind:attached,variant}));
    if(gate){r.gates=[{edge:0,t:.5}];r.keep=gate==='gatehouse'}
    if(!fortFit(r,r.points.map(p=>({x:p.x*scale,y:p.y*scale}))))continue;
    rows.push(r);samples.forEach(occupy);return true;
   }
  }
 }
 return false;
}

const estateRole=role=>role==='manor'||role==='palace';
const groundSpacing=k=>k==='ridgecamp'?4.65:k==='bullseye'?2.74:k==='colonnade'?1.82:1.68;
function fitEstate(profile,name,edges,anchor,roll,rate,vacant,rows,occupy){
 const court=profile.purpose==='palace';
 const style=Math.floor(roll('estate-stone')*3),trim=style%2;
`);
  replace(`  if(layout.some(([, ,k])=>{
   const rule=placementTags[k];
   return (rule.mode!==mode&&!(mode==='estate'&&k==='cypress'))||!placementWeight(rule,profile,[])||
    (rule.near.length&&!layout.some(([, ,other])=>rule.near.includes(other)));
  }))continue;
  const bounds=layout.map(([x,y,k,,n=1,angle=0])=>{
   const [w,h]=lifeSizes[k],half=(w+(n-1)*groundSpacing(k))/2;
`, `  if(layout.some(([, ,k])=>{
   const rule=placementTags[k];
   return (rule.mode!==mode&&!(mode==='estate'&&k==='cypress'))||!placementWeight(rule,profile,[])||
    (rule.near.length&&!(mode==='military'&&['ridgecamp','supplycart','lookout'].includes(k))&&!layout.some(([, ,other])=>rule.near.includes(other)));
  }))continue;
  const bounds=layout.map(([x,y,k,,n=1,angle=0])=>{
   const [w,h]=lifeSizes[k],half=(w+(n-1)*groundSpacing(k))/2;
`);
  replace(`   return [x-dx,x+dx,y-dy,y+dy];
  });
  const lo=Math.min(...bounds.map(b=>b[2])),hi=Math.max(...bounds.map(b=>b[3]));
  const scale=mode==='estate'?.78:.81,half=Math.max(...bounds.map(b=>Math.max(-b[0],b[1])))*scale,depth=(hi-lo)*scale;
  const approach=layout.some(([, ,k])=>k==='irongate'||k==='archway')?1.35:
   layout.some(([, ,k])=>k==='sanctuary'||k==='cryptstairs'||k==='dais'||k==='royalsteps')?.76:0;
  const nx=Math.ceil(2*half/.55),ny=Math.ceil(depth/.55),rad=Math.hypot(half/nx,depth/ny/2)+.03;
`, `   return [x-dx,x+dx,y-dy,y+dy];
  });
  const lo=Math.min(...bounds.map(b=>b[2])),hi=Math.max(...bounds.map(b=>b[3]));
  const scale=mode==='military'?.76:mode==='estate'?.78:.81,half=Math.max(...bounds.map(b=>Math.max(-b[0],b[1])))*scale,depth=(hi-lo)*scale;
  const approach=layout.some(([, ,k])=>k==='irongate'||k==='archway')?1.35:
   layout.some(([, ,k])=>k==='sanctuary'||k==='cryptstairs'||k==='dais'||k==='royalsteps')?.76:0;
  const nx=Math.ceil(2*half/.55),ny=Math.ceil(depth/.55),rad=Math.hypot(half/nx,depth/ny/2)+.03;
`);
}
