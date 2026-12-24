// art · royal


export function paintRoyalDecoration(angle, box, c, circle, dark, finish, gold, h, ink, iron, k, line, path, plane, record, stone, tau, v, w, wood, z){
  const sh='#3a271639',ivory='#f6e9c8',edge='#765238',lime='#d2bb96',tile=['#f1dfb9','#dda56e','#83878b'][v],trim=v?'#c9d6de':'#ecb342',red=record?.fabric?.[0]??'#8d2730';
  const W=k==='mirrorpool'?record.size:w,H=k==='mirrorpool'?record.depth:h;
  function oval(x,y,a,b,color,border=ink,t=0){
   c.beginPath();c.ellipse(x,y,a,b,t,0,tau);finish(color,border,.018);
  }
  function poly(x,y,r,n,col,border=ink,phase=0,inner=r){
   path(Array.from({length:n},(_,i)=>{const t=tau*i/n+phase,d=i%2?inner:r;return [x+Math.cos(t)*d,y+Math.sin(t)*d]}),col,border,.019);
  }
  function slab(a,b,col,s=.08){
   path([[-a+s,-b],[a-s,-b],[a,-b+s],[a,b-s],[a-s,b],[-a+s,b],[-a,b-s],[-a,-b+s]],col,edge,.026);
   line(-a+s,.028-b,a-s,.028-b,'#fff9dfb0',.025);
  }
  function flower(x,y,r,col,n=7){
   for(let j=0;j<n;j++){
    const a=tau*j/n;oval(x+r*.61*Math.cos(a),y+r*.61*Math.sin(a),r*.41,r*.22,col,'#79512399',a);
   }
   circle(x,y,r*.23,gold,edge,.012);
  }
  function leaves(x,y,r){
   for(let j=0;j<12;j++){
    const a=j*.26;for(const s of [-1,1])oval(x+s*r*Math.cos(a),y+r*.53*Math.sin(a),r*.23,r*.069,'#bf8739',edge,s*(a-.6));
   }
  }
  function pond(a,b,col){
   c.beginPath();for(let i=0;i<64;i++){const t=i*tau/64,f=1+.115*Math.sin(3*t)+.055*Math.cos(5*t);c.lineTo(a*f*Math.cos(t),b*f*Math.sin(t))}c.closePath();finish(col,edge,.032);
  }
  function pads(x,y,r,j){
   c.save();c.translate(x,y);c.scale(r,r);
   const su=Math.cos(angle)+Math.sin(angle),sv=Math.cos(angle)-Math.sin(angle);
   const leaves=[[-.321,-.178,.168,.42],[-.387,.154,.098,2.43],[.113,-.301,.124,-1.18],[.333,-.029,.152,2.53],[-.139,.23,.162,-1.1],[.18,.296,.108,.755]];
   for(const [u,b,d,a] of leaves)oval(u+.014*su*d*10,b+.017*sv*d*10,d*.99,d*.93,'#13424ab3',null,a);
   for(const [u,b,d,a] of leaves){
    c.save();c.translate(u,b);c.rotate(a);c.scale(d,d*.937);
    c.beginPath();c.moveTo(-.034,0);c.arc(0,0,1,.211,tau-.211);c.closePath();
    finish(d<.15?'#9eaf4c':'#839541','#42532a',.064);
    if(d*r*z>3){
     c.beginPath();c.moveTo(.031,0);c.arc(0,0,.94,.23,tau-.23);c.closePath();
     finish('#e9df6b2b','#e4df813f',.051);
     for(let i=0;i<6;i++){
      const t=tau*(.5+i)/6;line(0,0,.81*Math.cos(t),.81*Math.sin(t),'#e4dd793d',.028);
     }
    }
    c.restore();
   }
   if(j===3){c.restore();return}
   const petal=['#f1a5aa','#fff7df','#ffdc6d'][j],lit=['#ffdfcd','#fffdf0','#fff3ae'][j];
   oval(.013*su,.016*sv,.144,.144,'#28361a66',null);
   for(let n=0;n<2;n++)for(let i=0;i<8;i++){
    const t=tau*(i+n*.5)/8,d=n?.114:.152;
    c.save();c.rotate(t);c.beginPath();c.moveTo(.008,0);
    c.quadraticCurveTo(d*.42,-d*.48,d,0);c.quadraticCurveTo(d*.42,d*.48,.008,0);
    finish(n?lit:petal,'#ae813f9c',.006);c.restore();
   }
   circle(0,0,.042,'#ecab35','#9f662d',.006);
   if(z*r>20)for(let i=0;i<6;i++)circle(Math.cos(i*1.047)*.026,Math.sin(i*1.047)*.026,.007,'#ffed8c',null);
   c.restore();
  }
  function hedge(x,y,r,i){
   circle(x,y,r,'#374623',null);circle(x-.013,y-.016,r*.83,['#657d30','#83973e','#708b35'][i%3],null);
   if(z>5)circle(x-r*.21,y-r*.3,r*.39,'#a6b951',null);
  }
  function postcap(x,s){
   box(x-s,-s,2*s,2*s,lime);box(x-.85*s,-s*.85,1.7*s,1.7*s,ivory);box(x-.63*s,-s*.63,1.26*s,1.26*s,'#e8d9b9',edge);
  }
  const height=k==='colonnade'?.67:k==='cypress'?.69:k==='sanctuary'?.56:k==='archway'?.58:k==='irongate'?.34:['runner','mirrorpool','lilypond','pads','koi','cryptstairs'].includes(k)?0:.145;
  if(k==="colonnade"||k==="cypress")line(0,0,height,height,sh,k==="cypress"?1.43:.84);
  else if(height)plane(0,()=>{
   if(['royalbasin','sundial','brazier','cypress'].includes(k))circle(0,0,w*.46,sh,null);
   else if(k==='sanctuary')poly(0,-.32,1.79,8,sh,null,tau/16);
   else if(k==='archway'||k==='irongate'){
    box(-w*.43,-.16,w*.86,.32,sh,null);
    for(const s of [-1,1])box(s*(w/2-.45)-.41,-.41,.82,.82,sh,null);
   }
   else if(k==='pew')box(-1,-.3,2,.55,sh,null);
   else if(k!=='knothedge'&&k!=='parterre')box(-w*.49,-h*.485,w*.98,h*.97,sh,null);
  },height);
  plane(0,()=>{
   if(k==='throne'){
    slab(.68,.715,trim);slab(.558,.579,red);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)circle(i*.292,j*.277,.034,'#442229',null);
    for(const s of [-1,1]){box(s*.625-.1,-.56,.2,1.18,trim);circle(s*.625,.58,.134,trim);circle(s*.625,.58,.061,ivory)}
    box(-.75,-.79,1.5,.239,trim);poly(0,-.68,.195,10,trim,ink,-tau/4,.096);
   }else if(k==='runner'){
    slab(1.15,2.58,red);
    for(const s of [-1,1]){
     for(const x of [.963,1.056])line(s*x,-2.54,s*x,2.54,trim,.032);
     line(-1.056,s*2.39,1.056,s*2.39,trim,.043);
     for(let j=-6;j<=6;j++)poly(.96*s,.37*j,.051,4,trim,null);
    }
   }else if(k==='dais'){
    for(let j=0;j<4;j++)slab(2.27-j*.145,1.67-j*.145,tile);
    box(-1.7,-1.112,3.4,2.224,null,edge);
   }else if(k==='royalsteps'){
    for(let j=0;j<5;j++){const y=-.8+j*.32;box(-2.1,y,4.2,.32,tile);line(-2.06,y+.035,2.06,y+.035,ivory,.04);line(-2.06,y+.274,2.06,y+.274,'#38281455',.064)}
   }else if(k==='brazier'){
    circle(0,0,.501,iron);circle(0,0,.456,gold);circle(0,0,.386,iron);
    for(let j=0;j<19;j++){const a=j*2.4,r=.071*Math.sqrt(j);circle(r*Math.cos(a),r*Math.sin(a),.087,v?['#494546','#625852'][j%2]:['#e34911','#fc9d17','#ffda55'][j%3],ink,.014)}
   }else if(k==='colonnade'){
    slab(.563,.563,tile);slab(.502,.502,tile);circle(0,0,.466,tile);flower(0,0,.422,tile,14);circle(0,0,.163,tile);
   }else if(k==='archway'||k==='irongate'){
    const d=w/2-.45;
    if(k==='archway'){
     box(-d,-.245,2*d,.49,ivory);
     if(v===0)leaves(0,-.14,.68);
     else if(v===1)for(let j=-2;j<=2;j++)poly(j*.42,0,.154,10,gold,edge,-tau/4,.073);
     else{flower(0,0,.21,gold,12);for(const s of [-1,1])line(s*.32,0,s*1.08,0,gold,.053)}
    }else{
     const col=[gold,iron,'#b47847'][v];
     for(let i=-7;i<=7;i++){const x=i*.145;line(x,-.236,x,.236,iron,.047);circle(x,0,.04,col)}
     for(const s of [-1,1])box(-d,s*.184-.04,2*d,.08,col);
    }
    for(const s of [-1,1])postcap(s*d,.434);
   }else if(k==='mirrorpool'){
    const a=W/2,b=H/2,r=Math.min(a,b)*.26;
    slab(a,b,lime,r);slab(a-.09,b-.09,ivory,r*.83);slab(a-.19,b-.19,['#327670','#447e97','#29455a'][v],r*.65);
    line(.2-a,.23-b,a-.2,.23-b,'#16393466',.059);
    if(b>.8&&a>.85)for(let j=0;j<7;j++)line((a-.39)*Math.sin(j*4)-.119,(b-.4)*Math.cos(j*3), (a-.39)*Math.sin(j*4)+.119,(b-.4)*Math.cos(j*3),'#b7e4d754',.033);
   }else if(k==='royalbasin'){
    for(let i=0;i<14;i++){const a=i*tau/14;circle(1.364*Math.cos(a),1.364*Math.sin(a),.448,[ivory,'#b6d1c3','#d9a28b'][v])}
    circle(0,0,1.53,ivory);circle(0,0,1.398,['#67a6aa','#237779','#5a8aa5'][v]);
    for(const r of [.59,.87,1.18])circle(0,0,r,null,'#d1f5e4',.026);
    flower(0,0,.477,gold,10);
   }else if(k==='parterre'||k==='knothedge'){
    const formal=k==='parterre';
    if(formal)slab(2.45,2.45,'#cfba8c');
    for(let j=0;j<4;j++){
     c.save();c.rotate(j*tau/4);
     if(formal)c.translate(1.184,1.184);
     const count=z<6?28:72;
     for(let i=0;i<count;i++){
      const t=i/count,a=t*tau;
      let x,y;
      if(v===0){const r=(1-t*.84)*(formal?.98:1.51);x=r*Math.cos(a*1.25);y=r*Math.sin(a*1.25)}
      if(v===1){x=(formal?.5:.8)*Math.sin(a);y=(formal?.9:1.45)*Math.cos(a)}
      if(v===2&&formal){const d=.87/(Math.abs(Math.cos(a))+Math.abs(Math.sin(a)));x=d*Math.cos(a);y=d*Math.sin(a)}
      else if(v===2){x=(formal?.97:1.48)*(1-t);y=(formal?.97:1.48)*t}
      hedge(x,y,formal?.144:.185,i);
      if(formal){hedge(t*2.09-1.05,-1.05,.127,i);hedge(t*2.09-1.05,1.05,.127,i);hedge(-1.05,t*2.09-1.05,.127,i);hedge(1.05,t*2.09-1.05,.127,i);}
     }
     if(formal)for(const [x,y] of [[.06,.06],[-.64,.63],[.61,-.62],[.63,.61],[-.61,-.62]])flower(x,y,.21,j%2?'#f3ad93':ivory);
     c.restore();
    }
   }else if(k==='lionstone'){
    slab(1.26,.64,tile);slab(1.16,.546,tile);
    oval(-.23,0,.749,.345,tile);oval(-.68,0,.366,.339,tile);
    for(const s of [-1,1])oval(.748,s*.263,.36,.123,tile);
    for(let j=0;j<14;j++){const a=j*tau/14;oval(.397+.335*Math.cos(a),.303*Math.sin(a),.16,.106,tile,edge,a)}
    oval(.528,0,.323,.28,tile);oval(.79,0,.154,.158,tile);oval(.892,0,.055,.069,edge);
    for(const s of [-1,1])circle(.65,s*.142,.032,edge,null);
   }else if(k==='sanctuary'){
    for(let i=0;i<3;i++)oval(0,1.54-i*.2,.847-i*.052,.53,ivory);
    c.translate(0,-.332);
    poly(0,0,1.817,8,lime,edge,tau/16);poly(0,0,1.698,8,ivory,edge,tau/16);
    for(let i=0;i<8;i++){
     const a=i*tau/8+tau/16,b=a+tau/8;
     path([[0,0],[1.55*Math.cos(a),1.55*Math.sin(a)],[1.55*Math.cos(b),1.55*Math.sin(b)]],['#568074','#525e6a','#da9b39'][v],gold,.04);
     path([[0,0],[1.5*Math.cos(a),1.5*Math.sin(a)],[1.5*Math.cos(b),1.5*Math.sin(b)]],'rgba(255,244,204,'+(.13-.12*Math.cos(a+angle))+')',null);
    }
    circle(0,0,.142,gold);
   }else if(k==='lilypond'){
    pond(2.14,1.49,'#367b78');
    for(let i=0;i<39;i++){
     const t=i*tau/39,f=1+.115*Math.sin(3*t)+.055*Math.cos(5*t);
     oval(2.13*f*Math.cos(t),1.49*f*Math.sin(t),.208,.139,[stone,lime,'#a39377'][i%3],edge,t+tau/4);
     if(v===1&&i%8===0)for(let j=-2;j<=2;j++)oval(2*f*Math.cos(t),1.32*f*Math.sin(t),.29,.059,'#768942',ink,t+j*.44);
    }
    if(v===2){pads(-.87,-.54,1.13,0);pads(.97,.52,1,1)}
   }else if(k==='pads')pads(0,0,1,v);
   else if(k==='koi'){
    const col=['#ed9a24',ivory,'#f3edde'][v];
    path([[-.158,.02],[-.414,-.132],[-.372,.015],[-.41,.14]],col,edge,.012);
    for(const s of [-1,1])oval(.1,s*.109,.089,.04,gold,edge,-s*.57);
    oval(.059,0,.333,.118,col);
    if(v===1){oval(.163,0,.084,.09,'#c85024',null);oval(-.067,-.029,.07,.052,iron,null)}
    line(-.185,0,.14,0,'#ffffff99',.023);
    for(const s of [-1,1])circle(.289,.051*s,.016,ink,null);
   }else if(k==='sundial'){
    circle(0,0,.752,lime);circle(0,0,.676,ivory);
    for(let i=0;i<24;i++){const a=i*tau/24,r=i%3?.503:.411;line(.66*Math.cos(a),.66*Math.sin(a),r*Math.cos(a),r*Math.sin(a),edge,.022)}
    c.save();c.rotate(-angle);path([[0,0],[.45,.407],[.052,-.058]],sh,null);c.restore();
    path([[-.05,.08],[.144,-.487],[.133,-.039]],[gold,'#b47744',iron][v]);
   }else if(k==='pew'){
    for(const s of [-1,1])box(s*.826-.059,-.363,.118,.726,dark);
    for(let j=0;j<3;j++)box(-1.067,j*.157-.36,2.134,.157,[wood,gold,dark][v]);
    box(-.925,.225,1.85,.124,dark);
   }else if(k==='gravestone'||k==='sarcophagus'){
    const tomb=k==='sarcophagus';
    if(tomb){slab(.828,1.28,lime);slab(.743,1.17,ivory);slab(.65,1.08,'#e1cda9')}
    else {slab(.477,.948,lime);slab(.419,.88,ivory);box(-.552,-.967,1.104,.209,lime)}
    if(tomb){
     if(v===0){
      path([[-.272,-.821],[.272,-.821],[.23,-.466],[0,-.28],[-.23,-.466]],gold);
      path([[-.076,.13],[.076,.13],[0,.91]],'#8d8e84');line(0,-.118,0,.164,edge,.066);line(-.227,.078,.227,.078,edge,.065);
     }else if(v===1){leaves(0,.28,.316);flower(0,-.365,.339,gold,10)}
     else poly(0,0,.513,24,gold,edge,0,.242);
    }else if(v===0){line(0,-.458,0,.519,edge,.058);line(-.239,-.169,.239,-.169,edge,.058)}
    else if(v===1)flower(0,-.143,.303,lime,10);
    else if(v===2)box(-.315,-.61,.63,1.31,null,edge);
    else if(v===3)poly(0,-.14,.316,12,lime,edge,-tau/4,.178);
    else if(v===4){circle(0,-.1,.268,edge,null);circle(.109,-.176,.237,ivory,null)}
    if(v!==2&&!tomb)for(let i=0;i<3;i++){const b=v===5?-.318:.592;line(-.197,b+i*.079,i===2?.06:.197,b+i*.079,edge,.02)}
   }else if(k==='cryptstairs'){
    slab(1.44,1.58,tile);box(-1.12,-1.26,2.24,2.85,iron);
    for(let i=0;i<8;i++){const y=-.879+i*.307;box(-1.106,y,2.212,.303,tile);box(-1.106,y,2.212,.303,'rgba(23,17,10,'+(.89-i*.107)+')',null)}
    for(const s of [-1,1])for(let j=-2;j<=2;j++)box(s*1.28-.157,j*.616-.306,.314,.612,tile);
   }else if(k==='cypress'){
    for(let j=0;j<6;j++){
     const r=.967-j*.149;
     poly(0,0,r,34,['#536439','#20462e','#305456'][v],ink,j,.84*r);
     poly(0,0,r*.926,34,'rgba(217,232,129,'+(.044*j)+')',null,j,.72*r);
    }
   }
  });
  c.restore();return;
 }
