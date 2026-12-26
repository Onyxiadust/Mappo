// RDA-12E — Farm plots, crops and livestock.
// Reconstructed from the adjacent audited snapshots. Each match must be unique.
export default function apply(replace) {
  replace(`  for(const lot of lots){
   const box=nwEstateBounds(lot.polygons[0].outer,m),near=new Set(large);
   visit(box,key=>{for(const o of bins.get(key)??[])near.add(o)});
   if(![...near].some(o=>o.house&&context.role(o.buildingId)==='farm'&&!/stable/i.test(labels.get(o.buildingId))&&nwGeometryPointLocation(o.ps[0].outer[0],lot.polygons,m)==='inside'))continue;
   const seed=Number(lot.id.split(':').at(-1))>>>0;
   if(nwDiversityWord(seed,'parcels','field','eligible')/4294967296>rate*1.6)continue;
   const ring=lot.polygons[0].outer;
`, `  for(const lot of lots){
   const box=nwEstateBounds(lot.polygons[0].outer,m),near=new Set(large);
   visit(box,key=>{for(const o of bins.get(key)??[])near.add(o)});
   const farms=[...near].filter(o=>o.house&&context.role(o.buildingId)==='farm'&&nwGeometryPointLocation(o.ps[0].outer[0],lot.polygons,m)==='inside');
   if(!farms.length)continue;
   const names=farms.map(o=>labels.get(o.buildingId)).join(' ');
   const seed=Number(lot.id.split(':').at(-1))>>>0;
   if(nwDiversityWord(seed,'parcels','field','eligible')/4294967296>rate*1.6)continue;
   const ring=lot.polygons[0].outer;
`);
  replace(`     const origin=lineLerp(p,q,.5);
     const at=(x,y)=>({x:origin.x+x*u+(setback-y)*v,y:origin.y+x*v-(setback-y)*u});
     if(!safe(at(0,0),6.7))continue;
     function strip(k,pairs){
      const row=makeLine(k,pairs.map(p=>at(...p)),false,{x:0,y:0},{variant:1});
      if(!row)return;
      rows.push(row);
      for(let j=1;j<pairs.length;j++){
       const start=at(...pairs[j-1]),end=at(...pairs[j]);
       add(nwEstateBounds([start,end],m),.56,{line:[start,end],pad:.56});
      }
     }
     strip('rail',[[-1.6,3.6],[-4.8,3.6],[-4.8,-3.6],[.15,-3.6]]);
     const crop=seed%4;
     for(let j=0;j<(rate>.46?3:2);j++){
      const center=at(-2.36,-2.1+2.09*j);
      const row=styledDecoration('cropbed',center.x||0,center.y||0,a*180/Math.PI||0,crop);
      row.size=3.5;row.depth=1.6;rows.push(row);
      for(const x of [-1.25,0,1.25])occupy({...at(-2.36+x,-2.1+2.09*j),radius:1.06});
     }
     put('apple',at(2.95,-2.32),a,1,.76);
     if(rate>.45)put('farmwagon',at(2.34,1.93),Math.atan2(u,-v),1,.79);
     if(rate>.54)put('bale',at(.25,-.66),a,0);
     built=true;break;
    }
   }
`, `     const origin=lineLerp(p,q,.5);
     const at=(x,y)=>({x:origin.x+x*u+(setback-y)*v,y:origin.y+x*v-(setback-y)*u});
     if(!safe(at(0,0),6.7))continue;
     // Assemble one complete layout in the cleared disc before reserving it.
     // Every point uses the same edge axes. Only a footbridge spans a channel.
     const roll=key=>nwDiversityWord(seed,'parcels','field',key)/4294967296;
     const type=/shepherd|sheep/i.test(names)?'sheep':/dairy|cow/i.test(names)?'cow':
      /pasture|ranch|stable|paddock/i.test(names)?'pasture':/orchard|apiary/i.test(names)?'orchard':
      /vineyard/i.test(names)?'vineyard':/greenhouse/i.test(names)?'glass':
      /granary/i.test(names)?'grain':['garden','grain','glass','orchard','vineyard','pasture'][Math.floor(roll('layout')*6)];
     const style=Math.floor(roll('style')*3),rich=rate>.55,full=rate>.34;
     const group=[],used=new Set();
     function stage(r){
      const rule=placementTags[r.kind];
      if(rule.mode==='manual'||!rule.tags.some(t=>['rural','agricultural','livestock','orchard'].includes(t)))throw Error('Invalid farm detail '+r.kind);
      group.push(r);used.add(r.kind);
     }
     function item(k,x,y,variant=style,angle=0,scale=1){
      const p=at(x,y),turn=Math.atan2(Math.sin(a+angle),Math.cos(a+angle))*180/Math.PI;
      const r=styledDecoration(k,p.x||0,p.y||0,turn||0,variant);
      r.scale=scale;stage(r);return r;
     }
     function line(k,xy,variant=style){
      const r=makeLine(k,xy.map(pair=>at(...pair)),false,{x:0,y:0},{variant});
      if(!r)throw Error('Invalid farm row '+k);
      stage(r);
     }
     function bed(x,y,w,h,crop){
      const r=item('cropbed',x,y,crop);
      r.size=w;r.depth=h;
     }
     const crop=Math.floor(roll('crop')*4);
     if(['cow','sheep','pasture'].includes(type)){
      const animal=type==='pasture'?(roll('herd')<.5?'cow':'sheep'):type;
      line('rail',[[-1,3.65],[-4.75,3.65],[-4.75,-3.65],[4.75,-3.65],[4.75,3.65],[1,3.65]]);
      const positions=animal==='cow'?[[-2.4,.88,.26],[1.58,-1.32,2.88],[2.4,1.66,-.41]]:
       [[-2.9,1.5,.35],[.58,-1.55,2.68],[2.64,.73,-.38],[-1.37,-.3,-1.06],[2.98,-1.81,1.18]];
      const n=Math.max(2,Math.ceil(rate*positions.length));
      positions.slice(0,n).forEach(([x,y,t],j)=>item(animal,x,y,roll('coat'+j)<.7?style:(style+1)%3,t));
      item('feeder',-2.42,-2.57,animal==='cow'?2:1);
      if(rich)item('bale',-3.46,2.89,0,.04,.78);
     }else if(type==='orchard'){
      line('orchardrow',[[-3.85,-1.88],[3.85,-1.88]]);
      if(full)line('orchardrow',[[-3.85,1.93],[3.85,1.93]]);
      item('hive',-1.96,.03,style);
      if(rich)item('hive',1.96,.03,style);
     }else if(type==='vineyard'){
      for(const y of full?[-2.8,-1.05,.7,2.45]:[-1.8,.25])line('vineyard',[[-4.5,y],[2.02,y]]);
      item('plough',3.7,-1.9,style%2,Math.PI/2);
      if(full)item('farmwagon',3.69,1.62,3,Math.PI/2,.78);
     }else if(type==='glass'){
      item('glasshouse',-2.3,1.36);
      bed(2.52,1.36,3.85,2.9,crop);
      item('compost',-3.65,-1.71,2);
      if(full)bed(1.74,-1.83,5.35,2.1,(crop+1)%4);
      if(rich)item('grainbag',-1.98,-1.55,0);
     }else if(type==='grain'){
      line('rail',[[-4.6,2.76],[-4.6,-3.36],[3.65,-3.36]]);
      item('haystack',-2.62,-1.36);
      item('farmwagon',1.72,-1.78,2);
      if(full)item('plough',-2.48,1.53,style%2,-.14);
      if(full)item('bale',.64,1.14);
      if(rich)for(const x of [2.13,3.2])item('grainbag',x,1.14,0);
     }else{
      for(const y of full?[-2.42,0,2.42]:[-1.38,1.38])bed(-2.63,y,3.65,1.76,crop);
      line('ditch',[[.28,-4.28],[.28,4.28]]);
      item('plankwalk',.28,0,style);
      item('scarecrow',2.36,2.41,style);
      if(full)bed(2.97,-1.67,2.82,2.9,(crop+1)%4);
      if(rich)item('compost',3.5,.88,1,0,.83);
     }
     if(group.some(({kind})=>{const rule=placementTags[kind];return rule.mode==='field'&&rule.near.length&&!rule.near.some(k=>used.has(k))}))continue;
     if(rows.length+group.length>limit)continue;
     rows.push(...group);
     occupy({...at(0,0),radius:6.46});
     built=true;break;
    }
   }
`);
  replace(` add('fishrack','fishing shore commercial','shoreline');
 add('fishnet','fishing shore domestic commercial','shoreline');
 add('haystack bale grainbag','agricultural storage','corner','farmwagon cropbed');
 add('farmwagon plough','agricultural rural','open','cropbed');
 add('hive','agricultural orchard','corner','apple pear cherry');
 add('scarecrow','agricultural','field','cropbed');
 add('sheep cow','livestock agricultural','field');
 add('feeder','livestock agricultural','cluster','cow sheep');
`, ` add('fishrack','fishing shore commercial','shoreline');
 add('fishnet','fishing shore domestic commercial','shoreline');
 add('haystack bale grainbag','agricultural storage','corner','farmwagon cropbed');
 add('plough','agricultural rural','open','cropbed vineyard farmwagon');
 add('farmwagon','agricultural rural','open','cropbed vineyard');
 add('hive','agricultural orchard','corner','apple pear cherry orchardrow');
 add('scarecrow','agricultural','field','cropbed');
 add('sheep cow','livestock agricultural','field');
 add('feeder','livestock agricultural','cluster','cow sheep');
`);
  replace(` enable(residentialKinds.join(' '),'parcel');
 enable('fountain townwell inlay','square');
 enable('merchant fishrack','parcel');
 enable('bunting','square');
 enable('lantern signpost bollard grate notice hitch trough','street');
 enable('leaflitter windfall shorestones cattails rushes flotsam outcrop scree','landscape');
`, ` enable(residentialKinds.join(' '),'parcel');
 enable('fountain townwell inlay','square');
 enable('merchant fishrack','parcel');
 enable('haystack plough hive compost scarecrow sheep cow feeder vineyard ditch plankwalk glasshouse orchardrow','field');
 enable('bunting','square');
 enable('lantern signpost bollard grate notice hitch trough','street');
 enable('leaflitter windfall shorestones cattails rushes flotsam outcrop scree','landscape');
`);
  replace(`  ['castle',/\\b(castle|fort|barracks|keep|citadel|garrison|palace|watchtower)\\b/i],
  ['temple',/\\b(abbey|temple|church|chapel|cathedral|vestry|religious|shrine|monastery)\\b/i],
  ['smith',/\\b(smith|smithy|blacksmith|forge)\\b/i],
  ['farm',/\\b(farm|farmhouse|barn|granary|ranch|pasture|orchard|stable)\\b/i],
  ['inn',/\\b(inn|tavern|hostel)\\b/i],
  ['warehouse',/\\b(warehouse|storehouse|depot)\\b/i],
  ['bakery',/\\b(baker|bakery|bakehouse)\\b/i],
`, `  ['castle',/\\b(castle|fort|barracks|keep|citadel|garrison|palace|watchtower)\\b/i],
  ['temple',/\\b(abbey|temple|church|chapel|cathedral|vestry|religious|shrine|monastery)\\b/i],
  ['smith',/\\b(smith|smithy|blacksmith|forge)\\b/i],
  ['farm',/\\b(farm|farmhouse|barn|granary|ranch|pasture|orchard|stable|vineyard|greenhouse|apiary|dairy|shepherd|paddock)\\b/i],
  ['inn',/\\b(inn|tavern|hostel)\\b/i],
  ['warehouse',/\\b(warehouse|storehouse|depot)\\b/i],
  ['bakery',/\\b(baker|bakery|bakehouse)\\b/i],
`);
}
