   if(e.kind!=='waterBody')continue;
   // A separate deterministic stream per ring. Changing density never
   // rerolls the bank. A visible line is one editable decoration.
   for(const [index,track] of livingBanks(e).entries()){
    const {poly,total,sample,island,kind,wetland,conditions,forward}=track;
    if(total<6||rows.length>=limit)continue;
    const stride=island?14:wetland?10:kind==='ocean'?12:14;
    const n=Math.min(limit,Math.max(1,Math.round(total/stride))),salt=nwGroundSeed(seed+'/shore/'+index);
    const phase=nwGroundHash(salt,0,240);
    for(let i=0;i<n&&rows.length<limit;i++){
     const rand=j=>nwGroundHash(salt,i,j);
     if(rand(0)>=rate)continue;
     const s=(i+phase+(rand(1)-.5)*.38+n)%n*total/n,mid=sample(s);
     const {bend,exposure,habitat}=conditions(s,mid);
     const left=sample(s-1.8),right=sample(s+1.8),a=Math.atan2(right.y-left.y,right.x-left.x);
     const at=(d,offset)=>sample(s+d,offset);
     const wet={poly,wet:true},dry={poly,wet:false};
     function accepts(k){
      const rule=placementTags[k];
      return rule.mode!=='manual'&&rule.tags.includes(habitat);
     }
     function fits(p,r,water){
      // A narrow inlet can push a sample beyond the opposite shore and
      // even outside the polygon's index cell. Always test that polygon.
      if(water&&(!clear(p,poly.outer,r+.09,true,true)||poly.holes.some(h=>!clear(p,h,r+.09,true,false))))return false;
      return safe(p,r,null,water?wet:dry);
     }
     function place(k,d,offset,v,scale,angle=a){
      if(!accepts(k)||rows.length>=limit)return false;
      const p=at(d,offset),radius=publicRadius(k,scale);
      if(!fits(p,radius,offset<0))return false;
      const r=styledDecoration(k,p.x||0,p.y||0,(angle*180/Math.PI)%360||0,v);
      r.scale=scale;
      if(k==='shells')r.density=42+Math.floor(rand(30)*57);
      rows.push(r);occupy({...p,radius});return true;
     }
     function fringe(k,d,offset,len,v,scale=1){
      if(!accepts(k)||rows.length>=limit)return false;
      const radius=(k==='shorestones'?.59:k==='rushes'?.81:.91)*scale;
      const points=[],samples=[],parts=k==='cattails'?(rand(33)<.43?2:3):4;
      for(let j=0;j<=parts;j++){
       const p=at(d+len*(j/parts-.5),offset+(rand(40+j)-.5)*(k==='cattails'?.54:.22));
       const prev=points.at(-1);
       if(prev){
        if(lineDistance(prev,p)<.36||lineDistance(prev,p)>len*1.81/parts)return false;
        const count=Math.ceil(lineDistance(prev,p)/.45);
        for(let l=1;l<count;l++)samples.push(lineLerp(prev,p,l/count));
       }
       points.push({x:p.x,y:p.y});samples.push(p);
      }
      if(samples.some(p=>!fits(p,radius,offset<0)))return false;
      const row=makeLine(k,points,false,{x:0,y:0},{variant:v,scale});
      if(!row)return false;
      rows.push(row);for(const p of samples)occupy({...p,radius});
      return true;
     }
     const twist=rand(4)*Math.PI*2-Math.PI,style=rand(2);
     if(habitat==='coastal'){
      // Give a long branch its space before fitting the smaller groups.
      const drift=rand(16)<.41&&place('flotsam',-3.6,4.2+rand(8),1,1.17+rand(17)*.43,a+rand(18)*1.42-.71);
      if(!island&&style<.84)place('dunegrass',-1.5,7.2+rand(5)*1.7,rand(6)<.65?0:2,1.38+rand(7)*.54,twist);
      if(style<.65)place('dunegrass',2.67,6.7+rand(9)*2,rand(10)<.5?2:0,1+rand(11)*.6,-twist);
      if(rand(12)<.84)place('shells',2,2.25+rand(13)*1.48,rand(14)<.6?0:2,1.12+rand(15)*.46);
      if(!drift&&style>.83)fringe('shorestones',-2,1.05,3.8,2,.8);
     }else if(habitat==='river'){
      // Shelves of gravel opposite heavier boulders on the outside bend.
      const out=bend>.12||bend>-.22&&exposure>.47;
      if(out){
       place('outcrop',-.8,2.29+rand(6)*1.02,style<.42?1:0,.92+rand(3)*.28,twist);
       place('outcrop',2.55,1.97,0,.46+rand(7)*.26,-twist);
       if(rand(8)<.74)fringe('shorestones',4.65,1.08,3.2,0,.91);
      }else{
       fringe('shorestones',0,1.25,4.2+rand(3)*2.4,style<.54?1:2,1.08);
       if(rand(7)<.73)place('grit',.3,4,1,.91);
       if(style>.63)fringe('rushes',-5,1.12,3.1,1,.76);
      }
      if(rand(10)<(out?.56:.23)){
       const theta=a+(forward(s)>0?0:Math.PI);
       place('riverstone',0,-(2.56+rand(11)*1.87),style<.47?0:1,1.12+rand(12)*.31,theta);
      }
     }else{
      const marsh=habitat==='wetland';
      const rocky=!marsh&&(island||exposure>.74||nearShoreRim(mid));
      if(rocky){
       fringe('shorestones',0,.98,3+rand(15)*2.15,1,.98);
       if(style<.42&&!island)place('outcrop',3.68,2,1,.66+rand(11)*.2,twist);
      }else if(marsh||style<.76){
       const plant=style<(marsh?.72:.22)?'cattails':'rushes';
       const scale=plant==='cattails'?1.25+rand(7)*.62:.87+rand(7)*.37;
       const length=(plant==='cattails'?2.41:3.22)+rand(5)*2.26;
       const planted=marsh&&rand(31)<.49&&fringe(plant,0,-2.12,length,style<.48?0:1,scale)||
        fringe(plant,0,2.06,length,style<.48?0:1,scale);
       if(marsh&&(!planted||rand(16)<.44))fringe('rushes',-2,planted?3.41:1.17,3.6,1,.79);
       if(!marsh&&rand(9)<.22)place('fern',3.5,2.73,1,.89,twist);
      }
      if(!island&&(marsh?rand(13)<.24+Math.max(0,bend)*.12:
        rand(13)<.71+Math.max(0,bend)*.44+(exposure<.48?.2:0))){
       place('pads',-1,-(2.93+rand(12)*1.9),rand(32)<(marsh?.68:.16)?3:rand(34)<.9?1:0,2.08+rand(18)*.9,twist);
       if(rand(21)<(marsh?.19:.5))place('pads',3.24,-3.45,rand(22)<.8?3:2,1.41+rand(23)*.46,-twist);
      }
      if(!marsh&&!island&&nearLanding(mid)&&rand(24)<.12)place('fishnet',-2.7,4.4,seed%3,1);
     }
    }
   }
