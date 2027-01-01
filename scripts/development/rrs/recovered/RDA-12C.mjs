// RDA-12C — Street furniture and public squares.
// Reconstructed from the adjacent audited snapshots. Each match must be unique.
export default function apply(replace) {
  replace(`   });
   return near;
  }
  function put(k,p,a,v,scale=1){
   const r=styledDecoration(k,p.x||0,p.y||0,a*180/Math.PI||0,v);
   r.scale*=scale;
   const [w,h]=lifeSizes[k],radius=Math.hypot(w,h)*r.scale/2+.14;
   if(!safe(p,radius))return false;
   rows.push(r);occupy({...p,radius});return true;
  }
  // A farmstead may fill its plot. Try its nearest unoccupied field
  // along a parcel edge, leaving a central aisle facing the farmhouse.
  for(const lot of lots){
`, `   });
   return near;
  }
  // Include the full rotating crossbar and lantern caps.
  const limit=NW_CANVAS_SCHEMA.properties.decorations.maxItems;
  function publicRadius(k,scale){
   return (k==='lantern'?1.38:Math.hypot(...lifeSizes[k])/2)*scale+.14;
  }
  function put(k,p,a,v,scale=1){
   if(rows.length>=limit)return false;
   const r=styledDecoration(k,p.x||0,p.y||0,a*180/Math.PI||0,v);
   r.scale*=scale;
   const [w,h]=lifeSizes[k],radius=publicRadius(k,r.scale);
   if(!safe(p,radius))return false;
   rows.push(r);occupy({...p,radius});return true;
  }
  function streetFurniture(){
   // Measure along the whole street so extra vertices never add more lamps.
   const towns=plan.areas.filter(a=>a.kind==='settlement').flatMap(a=>a.polygons.map(poly=>({id:a.id,poly,box:nwEstateBounds(poly.outer,m)})));
   if(!towns.length)return;
   for(const road of plan.roads){
    const pts=road.points;
    if(!pts||pts.length<2)continue;
    const bounds=nwEstateBounds(pts,m);
    const local=towns.filter(t=>nwEstateNear(bounds,t.box,8));
    if(!local.length)continue;
    const length=pts.slice(1).reduce((s,p,i)=>s+lineDistance(p,pts[i]),0);
    const seed=Number(road.id.split(':').at(-1))>>>0;
    const roll=k=>nwDiversityWord(seed,'parcels','street',String(k))/4294967296;
    const gap=15+roll('spacing')*4;
    let offset=0,next=5+roll('start')*4,index=0;
    for(let j=1;j<pts.length;j++){
     const p=pts[j-1],q=pts[j],len=lineDistance(p,q);
     if(!len)continue;
     for(;next<=offset+len&&next<=length-5;next+=gap,index++){
      if(roll('density'+index)>rate)continue;
      const center=lineLerp(p,q,(next-offset)/len);
      const town=local.find(t=>clear(center,t.poly.outer,0,true,true)&&!t.poly.holes.some(h=>!clear(center,h,0,true)));
      if(!town)continue;
      const junction=Math.min(next,length-next)<10;
      const pick=roll('type'+index);
      const kind=junction&&pick<.48?'signpost':pick<.55?'lantern':pick<.67?'grate':pick<.78?'bench':pick<.88?'notice':pick<.95?'trough':'hitch';
      const rule=placementTags[kind];
      if(rule.mode==='manual'||!rule.tags.some(t=>['public','commercial'].includes(t)))continue;
      const style=kind==='lantern'?(Number(town.id.split(':').at(-1))>>>0)%4:kind==='grate'?seed%3:kind==='bench'?seed%2:0;
      const scale=kind==='lantern'?.86:1,radius=publicRadius(kind,scale);
      const side=seed%2?1:-1;
      for(const sign of [side,-side]){
       const u=sign*(q.x-p.x)/len,v=sign*(q.y-p.y)/len;
       const d=(road.width??1)/2+radius+.68;
       const at={x:center.x-v*d,y:center.y+u*d};
       if(!clear(at,town.poly.outer,radius,true,true)||town.poly.holes.some(h=>!clear(at,h,radius,true)))continue;
       const a=Math.atan2(v,u)+(kind==='lantern'?Math.PI/2:0);
       const turn=Math.atan2(Math.sin(a),Math.cos(a));
       if(kind==='hitch'||kind==='trough'){
        // Reserve both footprints before committing a roadside watering stop.
        const other=kind==='hitch'?'trough':'hitch';
        const r=publicRadius(other,1);
        if(placementTags[other].mode!=='street'||!safe(at,radius))continue;
        let paired=false;
        for(const step of [3.65,-3.65]){
         const mate={x:at.x+u*step,y:at.y+v*step};
         if(!clear(mate,town.poly.outer,r,true,true)||town.poly.holes.some(h=>!clear(mate,h,r,true)))continue;
         if(!safe(mate,r)||rows.length+2>limit)continue;
         put(kind,at,turn,0);
         put(other,mate,turn,0);
         paired=true;
         break;
        }
        if(paired)break;
       }else if(put(kind,at,turn,style,scale))break;
      }
     }
     offset+=len;
    }
   }
  }

  // A farmstead may fill its plot. Try its nearest unoccupied field
  // along a parcel edge, leaving a central aisle facing the farmhouse.
  for(const lot of lots){
`);
  replace(`       const at=(x,y)=>({x:center.x+u*x-v*(d+y),y:center.y+v*x+u*(d+y)});
       if(!clear(at(0,0),land[0].outer,7.1,true,true)||land[0].holes.some(h=>!clear(at(0,0),h,7.1,true))||!safe(at(0,0),7.1))continue;
       const facing=t=>Math.atan2(Math.sin(t),Math.cos(t));
       put('fountain',at(0,0),facing(theta),0,.88);
       put('stall',at(-2.53,4.12),facing(theta),seed%3,.88);
       put('stall',at(2.53,4.12),facing(theta),(seed+1)%3,.88);
       if(rate>.45)for(const x of [-3.45,3.45])put('bench',at(x,-2.4),facing(theta),0);
       if(rate>.5){put('crate',at(5.06,2.35),facing(theta),1);put('cask',at(-5.04,2.35),facing(theta),0);}
       found=true;break;
      }
     }
`, `       const at=(x,y)=>({x:center.x+u*x-v*(d+y),y:center.y+v*x+u*(d+y)});
       if(!clear(at(0,0),land[0].outer,7.1,true,true)||land[0].holes.some(h=>!clear(at(0,0),h,7.1,true))||!safe(at(0,0),7.1))continue;
       const facing=t=>Math.atan2(Math.sin(t),Math.cos(t));
       // Keep a clear approach from the road down the center of the square.
       const theme=seed%3;
       const place=(key,x,y,variant=0,scale=1,turn=0)=>{
        const rule=placementTags[key];
        if(rule.mode==='manual'||!rule.tags.some(t=>['public','commercial','civic','market'].includes(t)))return false;
        return put(key,at(x,y),facing(theta+turn),variant,scale);
       };
       const focus=['fountain','townwell','inlay'][theme];
       if(!place(focus,0,0,theme,.91))continue;
       if(theme===0){
        place('stall',-2.53,4.12,seed%3,.88);
        place('stall',2.53,4.12,(seed+1)%3,.88);
        if(rate>.5){place('crate',5.06,2.35,1);place('cask',-5.04,2.35)}
       }else if(theme===1){
        place('trough',-3.85,1.7,0,1,Math.PI/2);
        place('hitch',-3.85,-1.85,0,1,Math.PI/2);
        place('notice',.5,4.35);
        if(rate>.4)place('bench',3.95,0,0,1,-Math.PI/2);
       }else{
        place('bench',0,4.1,1);
        for(const x of [-3,3])place('urn',x,4.1);
        if(rate>.4)place('notice',4,0,0,1,-Math.PI/2);
       }
       if(rate>.45&&theme!==1)for(const x of [-3.65,3.65])place('bench',x,-2.35,theme?1:0,1,Math.PI);
       if(rate>.35)for(const x of [-5,5])place('lantern',x,-5.3,seed%4,.87,-Math.PI/2);
       if(rate>.55)for(const x of [-2.15,2.15])place('bollard',x,-5.95,seed%3);
       found=true;break;
      }
     }
`);
  replace(`    }
   }
  }
 }

 if(rate){
`, `    }
   }
  }
  streetFurniture();
 }

 if(rate){
`);
  replace(` enable('oak shrub hedge flowers potager rail corner picket stone','boundary');
 enable('cropbed farmwagon apple bale grainbag stall crate cask bench urn raised herb rain fern mushrooms laundry','parcel');
 enable(residentialKinds.join(' '),'parcel');
 enable('fountain','square');
 enable('leaflitter windfall shorestones cattails rushes flotsam outcrop scree','landscape');
 for(const [k,r] of Object.entries(catalog)){
  r.mode??='manual';
`, ` enable('oak shrub hedge flowers potager rail corner picket stone','boundary');
 enable('cropbed farmwagon apple bale grainbag stall crate cask bench urn raised herb rain fern mushrooms laundry','parcel');
 enable(residentialKinds.join(' '),'parcel');
 enable('fountain townwell inlay','square');
 enable('lantern signpost bollard grate notice hitch trough','street');
 enable('leaflitter windfall shorestones cattails rushes flotsam outcrop scree','landscape');
 for(const [k,r] of Object.entries(catalog)){
  r.mode??='manual';
`);
}
