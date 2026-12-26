// art · wild


export function paintWildDecoration(angle, box, c, circle, dark, finish, gold, h, ink, k, line, path, plane, record, tau, v, w, wood, z){
  const shadow='#44321e44',ivory='#f6e5bd',moss='#879141',edge='#55442f',sand=['#a8a6a0','#c7b598','#d89e62'][v];
  let seed=71423+Math.imul(record?.index??0,0x9e3779b1);
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  seed=Math.imul(seed^(seed>>>16),0x45d9f3b);seed^=seed>>>16;const density=(record?.density??55)/100;
  const local=(x,y,a,f)=>{c.save();c.translate(x,y);c.rotate(a);f();c.restore()};
  function oval(x,y,a,b,col,e=edge,t=0){c.beginPath();c.ellipse(x,y,a,b,t,0,tau);finish(col,e,.018)}
  function twig(points,color,d){path(points,null,ink,d+.045);path(points,null,color,d)}
  function chips(x,y,s){
   for(let i=0;i<6;i++)circle(x+(rnd()-.5)*s,y+(rnd()-.5)*s,.012+rnd()*.046,i%2?'#b1b55b':moss,null);
  }
  function rock(x,y,s){
   const pts=Array.from({length:8},(_,i)=>{const a=i*tau/8+.18,r=s*(.77+rnd()*.22);return [x+r*Math.cos(a),y+r*.82*Math.sin(a)]});
   const cap=pts.map(([a,b])=>[x+(a-x)*.61,y+(b-y)*.59]);
   path(pts.map(([a,b])=>[a+.13*s*Math.cos(angle),b-.13*s*Math.sin(angle)]),shadow,null);
   path(pts,sand);
   for(let i=0;i<8;i++){
    const j=(i+1)%8,light=Math.cos((i+.5)*tau/8+angle-.6);
    path([pts[i],pts[j],cap[j],cap[i]],light>0?'rgba(59,38,23,'+light*.51+')':'rgba(255,248,215,'+(-light)*.52+')',null)
   }
   path(cap,'#fff7d83b','#654c3855',.012);
   if(v===1)chips(x-.35*s,y-.18*s,.48*s);
  }
  function scatter(n,r,f){
   for(let i=0;i<1+Math.floor(n*density);i++){
    const a=i*2.39996+rnd()*.52,d=k==="grit"||k==="leaflitter"?Math.sqrt(rnd()):Math.sqrt((i%7+.3)/7);
    local((w/2-r)*d*Math.cos(a),(h/2-r)*d*Math.sin(a),rnd()*tau,()=>f(i));
   }
  }
  // RDA-16. Rotate the wake downstream with the object. The bevel and
  // cast shadow follow the world light, regardless of local heading.
  const sunU=Math.cos(angle)+Math.sin(angle),sunV=Math.cos(angle)-Math.sin(angle);
  function riverStone(){
   const x=-.57,y=-.035;
   const pts=[
    [[-.66,-.12],[-.39,-.5],[.14,-.54],[.52,-.37],[.64,.08],[.34,.43],[-.21,.55],[-.61,.28]],
    [[-.7,.04],[-.51,-.42],[-.19,-.54],[.37,-.39],[.65,.04],[.46,.32],[.09,.53],[-.46,.48]],
    [[-.64,-.23],[-.3,-.45],[.23,-.52],[.55,-.32],[.69,.21],[.15,.53],[-.32,.43],[-.68,.09]]
   ][v].map(([u,b])=>[u+x,b+y]);
   const cap=pts.map(([a,b],i)=>[x+(a-x)*(i%3?.78:.72)-sunU*.034,y+(b-y)*.68-sunV*.034]);
   function ribbon(px,py,a,b,e,f,g,j,width,color){
    c.beginPath();c.moveTo(px,py);c.bezierCurveTo(a,b,e,f,g,j);c.bezierCurveTo(e,f+width,a,b+width,px,py);finish(color,null);
   }
   oval(x+.112*sunU,y+.112*sunV,.737,.54,'#153f4a63',null);
   for(const side of [-1,1]){
    const end=side>0?1.42:1.25;
    ribbon(x-.475,y+.17*side,x+.06,.95*side,.48,.35*side,end,.51*side,.083*side,'#a9e2db55');
    ribbon(x-.53,y+.25*side,x+.13,.98*side,.47,.33*side,end,.48*side,.048*side,'#f0ffffdb');
    if(z>8)ribbon(.12,.62*side,.46,.49*side,.62,.71*side,end-.1,.56*side,.025*side,'#d6f8eeaa');
   }
   path(pts,['#898b8d','#ae9f8d','#bf8b59'][v],'#574c44',.026);
   for(let i=0;i<pts.length;i++){
    const j=(i+1)%pts.length,[u,b]=pts[i],[s,t]=pts[j];
    const l=((u+s-2*x)*sunU+(b+t-2*y)*sunV)*.5;
    path([pts[i],pts[j],cap[j],cap[i]],l>0?'rgba(48,36,34,'+l*.60+')':'rgba(255,246,221,'+(-l)*.79+')',null);
   }
   path(cap,['#a7a7a6','#c7bbac','#d9a971'][v],'#fff7e233',.012);
   const [u,b]=pts[0];
   c.beginPath();c.moveTo(u+.15,b-.32);c.quadraticCurveTo(x-1.015,y,u+.06,y+.31);
   c.strokeStyle='#ddfffaaf';c.lineWidth=.026;c.stroke();
  }
  function shellBed(){
   const shells=[[0,0,.203,.25],[-.68,-.22,.147,-1.1],[.73,.22,.158,.9],[-.34,.43,.108,2.3],[.34,-.39,.136,-2.6],[-.82,.27,.128,-.68],[.78,-.26,.104,2.8],[.33,.27,.078,.67],[-.32,-.356,.105,-.83]];
   for(let i=0;i<=Math.floor((shells.length-1)*density);i++){
    const [x,y,r,t]=shells[i],rose=v===1||v===2&&(i%3===1||i===3),clam=i%3===1||i===6;
    const outline=rose?'#975d47':'#977454',body=rose?'#eab59a':'#f3dfbd',highlight=rose?'#ffdfbf':'#fff7df';
    if(clam)oval(x+r*.13*sunU,y+r*.14*sunV,r,r*.65,'#6d412f5c',null,t);
    else{
     const dx=r*.13*sunU,dy=r*.13*sunV;
     local(x+dx,y+dy,t,()=>path([[-.3*r,.74*r],[-1.03*r,-.27*r],[-.84*r,-.66*r],[-.49*r,-.92*r],[.01*r,-r],[.54*r,-.87*r],[.88*r,-.62*r],[1.02*r,-.27*r],[.31*r,.73*r]],'#6d412f4f',null));
    }
    local(x,y,t,()=>{
     if(clam){
      oval(0,0,r,r*.644,body,outline);
      oval(-r*.1,-r*.11,r*.8,r*.418,highlight,null);
      if(z*r>4){c.beginPath();c.moveTo(-r*.81,-r*.07);c.quadraticCurveTo(0,.54*r,.85*r,-.24*r);finish(null,'#b6745655',.009)}
      return;
     }
     c.scale(r,r);
     c.beginPath();c.moveTo(-.32,.74);
     const fan=a=>[1.26*Math.sin(a),.395-1.31*Math.cos(a)];
     for(let j=0;j<8;j++){
      const a=-.927+j*.232,[u,b]=fan(a+.116);
      if(!j)c.lineTo(...fan(a));
      c.quadraticCurveTo(u*1.128,b-.164,...fan(a+.232));
     }
     c.lineTo(.34,.74);c.closePath();finish(body,outline,.067);
     if(z*r>3){
      for(let j=0;j<8;j++){
       const a=-.811+j*.232,[u,b]=fan(a);
       path([[.136*u,.56],[u-.078,b+.075],[u+.068,b+.069]],highlight,null);
       line(.136*u+.03,.56,u+.12,b+.095,'#9c543555',.037);
      }
      line(-.24,.71,.27,.71,highlight,.086);
     }
    });
   }
  }
  function bankGrass(){
   const dune=k==='dunegrass',cat=k==='cattails',s=dune?.71:cat?.46:.38;
   const colors=(dune?
    [['#79652b','#b99b43','#d1b453','#e5c86e','#fff19d'],['#48532c','#76833f','#929b4c','#b4be69','#e6dc8c'],['#966f34','#c5a666','#dfbf79','#ecd48e','#fff3bb']]:
    [['#445123','#748433','#9bac43','#b7c54a','#dee574'],['#384724','#607936','#829642','#a0b24a','#d3d66b'],['#6a5926','#907531','#b19840','#caae53','#f1d979']])[v];
   const phase=rnd()*tau,cy=dune?0:(rnd()-.5)*.145;
   c.translate(0,cy);
   const full=z*s>6;
   const base=full?(dune?23:cat?18:14):(dune?12:10);
   // Assign evenly spaced tips, then bend each blade independently. The
   // shorter inner whorl breaks up the outer silhouette at high zoom.
   const n=base+(full?(dune?16:cat?11:9):0);
   const blades=[];
   for(let j=0;j<n;j++){
    const inner=j>=base;
    const count=inner?n-base:base;
    const d=(inner?.5+rnd()*.28:.78+rnd()*.20)*s,a=phase+tau*(j+rnd()*.55)/count;
    const bend=((j%3===1?-1:1)*(.095+rnd()*.22))*d;
    const w=(dune?.058:cat?.111:.097)*s*(.78+rnd()*.36);
    const side=(sunV*Math.cos(a)-sunU*Math.sin(a))>0?1:-1;
    blades.push({a,d,bend,w,side,inner});
   }
   function leaf({a,d,bend:b,w,side,inner},shadow){
    const cs=Math.cos(a),sn=Math.sin(a);
    const X=(x,y)=>d*x*cs-y*sn,Y=(x,y)=>d*x*sn+y*cs;
    const x=-.045*d*cs,y=-.045*d*sn;
    c.moveTo(x,y);
    c.bezierCurveTo(X(.24,b-.97*w),Y(.24,b-.97*w),X(.71,-.86*w),Y(.71,-.86*w),d*cs,d*sn);
    c.bezierCurveTo(X(.66,.47*w),Y(.66,.47*w),X(.27,b+1.61*w),Y(.27,b+1.61*w),x,y);
    if(shadow)return;
    const h=inner?1:0;
    finish(colors[1+h+(side<0?1:0)],colors[0],s*(dune?.011:.014));
    if(full){
     c.beginPath();c.moveTo(x,y);
     c.bezierCurveTo(X(.24,b-side*w*.48),Y(.24,b-side*w*.48),X(.74,-side*w*.39),Y(.74,-side*w*.39),d*cs,d*sn);
     finish(null,colors[h+3],s*(dune?.016:.018));
    }
   }
   c.save();c.translate(sunU*s*.059,sunV*s*.059);
   c.beginPath();for(const b of blades)leaf(b,true);
   finish(dune?'#6c491a45':'#15290554',null);c.restore();
   for(const b of blades){c.beginPath();leaf(b,false)}
   if(cat){
    for(const a of [phase-.41,phase+.51])local(0,0,a,()=>{
     line(0,0,.186,0,'#525925',.02);
     oval(.153,.016,.102,.048,'#35261f6b',null);
     oval(.147,0,.093,.043,v===2?'#b8783d':'#a54f24','#69311c');
     oval(.147,-.017,.063,.014,'#e6974a',null);
     if(z>24)line(.238,0,.26,0,'#6d391e',.012);
    });
   }
  }
  plane(0,()=>{
   if(k==='riverstone')riverStone();
   else if(k==='shells')shellBed();
   else if(k==='dunegrass'||k==='cattails'||k==='rushes')bankGrass();
   else if(k==='windfall'||k==='flotsam'){
    const log=k==='windfall',bark=(log?['#9e5e31','#8c542f','#e1d2b7']:['#aea69b','#ebcc94','#bd8254'])[v];
    c.scale(w/4.8,h/1.95);
    const trunk=[[-2.32,-.34],[-2,-.24],[-2.13,-.43],[-1.63,-.3],[-.73,-.37],[-.11,-.29],[.57,-.36],[1.69,-.24],[2.32,-.35],[2.03,-.15],[2.25,.01],[1.92,.09],[2.33,.26],[1.53,.3],[.69,.25],[-.22,.39],[-.87,.32],[-1.97,.4],[-1.75,.23],[-2.35,.18],[-2.05,.02]];
    if(!log){twig([[-1.14,0],[-.23,.06],[.41,.64],[1.29,.86]],bark,.21);c.scale(1,.59);}
    path(trunk.map(([x,y])=>[x+.09*(Math.cos(angle)+Math.sin(angle)),y+.09*(Math.cos(angle)-Math.sin(angle))]),shadow,null);
    for(const [a,b,d,e] of log?[[ -.95,.1,-1.51,.83],[.44,-.16,1.27,-.88],[-.42,-.28,-.77,-.67]]:[[.4,-.1,1.66,-1.21]]){
     twig([[a,b],[(a+d)/2,e*.89],[d,e]],bark,.14);line(a,b,d,e,'#ffefa888',.035);
    }
    path(trunk,bark,ink,.043);
    for(let i=0;i<12;i++){
     const y=rnd()*.48-.24,x=rnd()*3.12-1.98;
     path([[x,y],[x+.32,y+.04],[x+.7,y-.013],[x+.94,y]],null,i%3?'#522b1b99':'#fff5c192',.013+rnd()*.037);
    }
    for(const x of [-1.37,.89]){oval(x,0,.16,.084,bark);oval(x,.01,.09,.038,ink)}
    if(log&&v===1)for(let i=0;i<14;i++)chips(-1.35+i*.17,.11*Math.cos(i*.7)-.11,.29);
   }else if(k==='stump'){
    const bark=['#995629','#855127','#d3c6ac'][v];
    for(let i=0;i<7;i++)local(0,0,.898*i+rnd()*.25,()=>{const d=.55+rnd()*.23,b=rnd()*.3-.15;twig([[.29,0],[.51,b],[d,b-.05]],bark,.095);path([[.32,-.18],[d,b-.07],[.51,b+.07],[.28,.19]],bark,null);line(.39,0,.53,b,"#f5ce8566",.04)});
    circle(0,0,.535,bark);circle(0,0,.456,'#eac181');
    for(let i=1;i<6;i++){c.beginPath();for(let j=0;j<33;j++){const a=j*tau/32,d=i*(.077+.005*Math.sin(4*a+i*.6)+.003*Math.cos(7*a));c.lineTo(.02+d*Math.cos(a),d*Math.sin(a))}finish(null,"#af733e",.017)}
    line(-.44,.06,-.22,.01,ink,.026);if(v===1)chips(.38,.26,.34);
   }else if(k==='fern'){
    const green=['#9fba4d','#76953e','#d59c45'][v];
    for(let i=0;i<10;i++)local(0,0,tau*i/10+rnd()*.28,()=>{
     const d=.61+rnd()*.18;
     for(let j=1;j<9;j++)for(const sign of [-1,1]){
      const x=d*j/10,l=Math.sin(Math.PI*j/10)*.103;
      path([[x,0],[x+.042,l*sign],[x+.149,l*sign],[x+.067,0]],j%2?green:'#93a542','#394323',.011);
     }
     line(0,0,d,0,'#405728',.035);line(.08,0,d,0,'#edd982',.012);
    });
   }else if(k==='mushrooms'){
    scatter(7,.2,i=>{
     const r=i?.093+rnd()*.044:.19;
     circle(.024,.032,r,shadow,null);circle(0,0,r,['#dea042','#bd4325','#96542c'][v]);
     for(let j=0;j<5;j++)circle(Math.cos(j*1.26)*r*.59,Math.sin(j*1.26)*r*.59,r*.114,ivory,null);
     circle(0,0,r*.16,ivory,null);
    });
   }else if(k==='leaflitter'){
    scatter(40,.19,i=>{
     path([[-.16,0],[-.08,-.044],[-.064,-.09],[0,-.057],[.04,-.091],[.158,0],[.047,.073],[0,.053],[-.09,.084]],['#e1ad46','#b96530',['#9a9d42','#ddb14d','#b66727'][i%3]][v],edge,.012);
     line(-.21,0,.099,0,edge,.013);
    });
   }else if(k==='outcrop')rock(0,0,1.37);
   else if(k==='scree')scatter(12,.41,i=>rock(0,0,i?.14+rnd()*.19:.42));
   else if(k==='shorestones'||k==='grit'){
    const pebble=s=>{oval(.014,.019,s,s*.71,shadow,null);oval(0,0,s,s*.71,sand,'#6d604e');oval(-s*.2,-s*.21,s*.55,s*.25,'#fff6d27a',null)};
    if(k==='grit'){
     oval(0,0,1.62,1.04,['#88878329','#c19d5736','#b7653430'][v],null);
     scatter(124,.1,()=>pebble(.019+rnd()*.057));
    }else{
     const a=rnd()-.5;
     const riverPebble=(x,y,tilt,s)=>local(x,y,tilt,()=>{
      const nx=Math.cos(angle+tilt)-Math.sin(angle+tilt),ny=Math.cos(angle+tilt)+Math.sin(angle+tilt);
      oval(s*ny*.13,s*nx*.13,s,s*.73,shadow,null);
      oval(0,0,s,s*.73,['#a6a49c','#c0afa0','#cc985e'][v],'#786452');
      oval(-s*ny*.18,-s*nx*.13,s*.66,s*.48,'#fff5d477',null);
     });
     riverPebble(a*.095,rnd()*.24-.12,1.35*a,.098+rnd()*.153);
     riverPebble(.16,.24+rnd()*.08,rnd()*tau,.045+rnd()*.06);
     if(rnd()>.42)riverPebble(-.19,-.25,rnd()*tau,.06);

    }
   }else if(k==='denhole'){
    oval(0,0,.78,.54,['#dcac69','#97623d','#ba693d'][v],'#845739');
    oval(0,0,.53,.37,'#673b21');oval(.014,.03,.46,.31,'#2e2119');
    for(let i=0;i<20;i++)local(0,0,rnd()*tau,()=>oval(.53+rnd()*.14,0,.058,.034,i%2?gold:'#936438',null));
   }else if(k==='antlers'){
    for(const s of [1,-1]){
     if(v===0){
      twig([[s*.17,0],[s*.54,-.24],[s*.61,-.69]],ivory,.066);
      for(let j=0;j<2;j++)twig([[s*(.39+j*.17),-.15-j*.17],[s*(.27+j*.12),-.41-j*.18]],ivory,.044);
     }else if(v===1)twig([[.14*s,0],[s*.45,-.26],[s*.58,.03],[s*.47,.23],[s*.39,.1]],'#d8b77d',.103);
    }
    path([[-.33,.01],[-.24,-.27],[.24,-.27],[.33,.01],[.16,.28],[.12,.65],[-.12,.65],[-.16,.28]],ivory);
    for(const s of [1,-1]){oval(.18*s,.036,.071,.102,ink);oval(.048*s,.51,.022,.069,ink,null)}
   }else if(k==='ribs'){
    for(let i=0;i<5;i++)local((i-2)*.226,v===1?rnd()*.32-.15:0,v===1?rnd()*1.5:0,()=>{
     if(v===2){box(-.12,-.067,.23,.134,ivory);circle(0,0,.089,ivory)}
     else{const d=(.42-i*.045);twig([[0,-d],[v?.03:.115,0],[0,d]],ivory,.06);circle(0,d,.05,ivory)}
    });
   }else if(k==='ruins'||k==='rubble'){
    function block(a,b){
     box(-a/2,-b/2+.048,a,b,shadow,null,.052);box(-a/2,-b/2,a,b,sand,edge,.05);
     line(-a*.39,-b*.37,a*.38,-b*.37,'#fff1c997',.035);
     path([[-a*.17,b*.49],[0,b*.17],[-.03,0]],null,'#806d58',.018);
     if(v===1)chips(a*.22,-b*.24,Math.min(.24,b*.67));
    }
    if(k==='rubble')scatter(11,.26,()=>block(.21+rnd()*.27,.14+rnd()*.16));
    else{
     const wear=(record?.deterioration??45)/100,l=record.span;
     if(rnd()>=wear*.79)local(0,(rnd()-.5)*wear*.31,(rnd()-.5)*wear*.47,()=>block(l*.966,.59));
     else for(let j=0;j<4;j++)local((rnd()-.5)*l*.8,(rnd()-.5)*.76,rnd()*tau,()=>block(.17+rnd()*.16,.094+rnd()*.13));
    }
   }else{
    const pack=k==='lostpack',cloth=['#d1ae79','#7a8964','#a04e38'][v];
    local(pack?-.31:0,0,pack?.24:0,()=>{
     const a=pack?.46:.69,b=pack?.47:.33;
     box(-a+.053,-b+.075,a*2,b*2,shadow,null,.144);box(-a,-b,a*2,b*2,cloth,ink,.131);
     box(-a+.045,-b+.031,2*a-.09,b*.9,'#ffedb42e',ink,.09);
     for(const s of [-1,1]){box(a*s*.56-.049,-b-.018,.098,b*2+.036,dark);box(a*s*.56-.063,-.069,.126,.115,gold)}
     if(!pack)oval(-a+.033,0,.075,b*.85,'#b08657');
    });
    if(pack){
     for(let j=0;j<4;j++)circle(.52,-.24,.28-.055*j,null,'#855b2d',.043);
     box(.34,.12,.12,.22,wood);circle(.4,.37,.209,'#667b73');circle(.4,.37,.119,'#90a397');
    }
   }
  });
  c.restore();return;
 }
