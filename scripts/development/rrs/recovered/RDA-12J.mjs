// RDA-12J — Wilderness details, ruins and public monuments.
// Reconstructed from the adjacent audited snapshots. Each match must be unique.
export default function apply(replace) {
  replace(`        if(rule.mode==='manual'||!rule.tags.some(t=>['public','commercial','civic','market'].includes(t)))return false;
        return put(key,at(x,y),facing(theta+turn),variant,scale);
       };
       const focus=['fountain','townwell','inlay'][theme];
       if(!place(focus,0,0,theme,.91))continue;
       let cartPlaced=false;
       if(theme===0){
        const marketStyle=Math.floor(roll('wares')*3);
`, `        if(rule.mode==='manual'||!rule.tags.some(t=>['public','commercial','civic','market'].includes(t)))return false;
        return put(key,at(x,y),facing(theta+turn),variant,scale);
       };
       const focus=theme===2?['inlay','eagle','obelisk'][Math.floor(seed/3)%3]:['fountain','townwell'][theme];
       if(!place(focus,0,0,theme===2?Math.floor(roll('alloy')*3):theme,.91))continue;
       let cartPlaced=false;
       if(theme===0){
        const marketStyle=Math.floor(roll('wares')*3);
`);
  replace(`   }
  }
  streetFurniture();
 }

 if(rate){
`, `   }
  }
  streetFurniture();
  // Run after all other outdoor work. Each site reserves a disc containing
  // every rotated corner and the gaps between the objects.
  const towns=plan.areas.filter(e=>e.kind==='settlement').flatMap(e=>e.polygons);
  const openGround=(p,r)=>safe(p,r)&&towns.every(poly=>clear(p,poly.outer,r,true,false));
  for(const t of existing){
   if(rows.length>=limit)break;
   if(!['oak','pine'].includes(t.appearance?.key)||!t.radius)continue;
   const seed=(Math.round(t.x*113)^Math.imul(Math.round(t.y*97),7937))>>>0;
   if(nwDiversityWord(seed,'parcels','edge','chance')/4294967296>=rate*.13)continue;
   const a=seed%6283/1000-3.141+2.4,d=t.radius+1.8;
   const p={x:t.x+Math.cos(a)*d,y:t.y+Math.sin(a)*d};
   const k=seed%3?'stump':'denhole';
   if(placementTags[k].site==='shade'&&openGround(p,1.48))put(k,p,a,Math.floor(seed/3)%3,.9);
  }
  const b=plan.bounds;
  // Keep the survey sparse on very large maps and stable between edits.
  const step=Math.max(80,(b.maxX-b.minX)/80,(b.maxY-b.minY)/80);
  const world=parseInt(project?.world?.id?.split(':').at(-1).slice(0,8),16)>>>0;
  for(let x=Math.floor(b.minX/step);x*step<b.maxX&&rows.length<limit;x++)
   for(let y=Math.floor(b.minY/step);y*step<b.maxY&&rows.length<limit;y++){
    const roll=k=>nwDiversityWord(world,'parcels','remnant:'+x+':'+y,k)/4294967296;
    if(roll('chance')>=rate*.78)continue;
    const pick=roll('site'),a=roll('heading')*Math.PI*2-Math.PI,u=Math.cos(a),v=Math.sin(a);
    const style=Math.floor(roll('finish')*3);
    if((pick<.48||pick>=.76)&&roll('rare')>.51)continue;
    const radius=pick<.23?6.6:pick<.48?4.6:pick<.76?4.8:3.45;
    for(let i=0;i<5;i++){
     const center={x:(x+.18+.64*roll('x'+i))*step,y:(y+.18+.64*roll('y'+i))*step};
     if(!openGround(center,radius))continue;
     const at=(l,h)=>({x:center.x+l*u-h*v,y:center.y+l*v+h*u});
     const group=[];
     function item(k,l,h,angle=0,variant=style){
      const p=at(l,h),r=styledDecoration(k,p.x,p.y,(a+angle)*180/Math.PI,variant);
      group.push(r);return r;
     }
     if(pick<.23){
      const pts=[at(-1.5,-3),at(-4,-3),at(-4,3),at(4,3),at(4,-3),at(1.5,-3)];
      const decay=roll('breaks');
      if(decay<.3)pts.splice(4);else if(decay<.62)pts.splice(0,2);
      const wall=makeLine('ruins',pts,false,{x:0,y:0},{variant:style,deterioration:27+Math.floor(roll('wear')*44)});
      if(!wall)continue;
      group.push(wall);
      item('rubble',-1.78,1,.16).density=64;
      if(rate>.5)item('rubble',1.94,-.88,-.28).density=39;
     }else if(pick<.48){
      item('firepit',-.36,.15,0,1);
      item('bedbundle',-1.15,2.32,.24);
      item('lostpack',1.98,roll('side')>.5?.82:-.73,-.47);
      if(rate>.52&&roll('seat')<.65)item('logseat',-1.18,-1.99,-.31);
     }else if(pick<.76){
      item('outcrop',-1.86,.37);
      item('grit',2.06,-.38,-.19).density=58;
     }else{
      item('antlers',-1.17,.58,-.32);
      item('ribs',.94,-.32-roll('spread')*.65,.49,Math.floor(roll('bones')*3));
     }
     if(rows.length+group.length>limit||group.some(({kind})=>{
      const rule=placementTags[kind];
      return rule.mode==='manual'||!rule.tags.some(t=>t==='wilderness'||t==='camp')||
       rule.near.length&&!group.some(o=>rule.near.includes(o.kind));
     }))break;
     rows.push(...group);occupy({...center,radius});break;
    }
   }

 }

 if(rate){
`);
  replace(` enable(residentialKinds.join(' '),'parcel');
 enable('fountain townwell inlay','square');
 enable('merchant fishrack','parcel');
 enable('curtain stockade turret bastion lookout gatehouse portcullis barricade beacon pavilion ridgecamp supplycart bullseye sparring shields spears drillshade pennant firepit logseat','military');
 enable('throne dais runner brazier colonnade royalsteps archway lionstone royalbasin mirrorpool sundial knothedge parterre lilypond pads koi royalflag','estate');
 enable('sanctuary pew gravestone sarcophagus cryptstairs irongate cypress memorial','sacred');
`, ` enable(residentialKinds.join(' '),'parcel');
 enable('fountain townwell inlay','square');
 enable('merchant fishrack','parcel');
 enable('stump denhole grit ruins rubble antlers ribs bedbundle lostpack','landscape');
 enable('eagle obelisk','square');
 enable('curtain stockade turret bastion lookout gatehouse portcullis barricade beacon pavilion ridgecamp supplycart bullseye sparring shields spears drillshade pennant firepit logseat','military');
 enable('throne dais runner brazier colonnade royalsteps archway lionstone royalbasin mirrorpool sundial knothedge parterre lilypond pads koi royalflag','estate');
 enable('sanctuary pew gravestone sarcophagus cryptstairs irongate cypress memorial','sacred');
`);
}
