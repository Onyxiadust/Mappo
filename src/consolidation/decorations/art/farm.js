// art · farm


export function paintFarmDecoration(box, c, circle, cream, dark, finish, gold, h, ink, iron, k, line, path, plane, post, record, tau, v, w, wood, z){
  const sh='#44281438',pale='#ffe4a1',leaf='#63823b',hay=['#e2a641','#a3aa54','#efc667'][v],timber=[wood,'#d6a164','#928979'][v];
  const oval=(x,y,a,b,col,edge=ink,t=0)=>{c.beginPath();c.ellipse(x,y,a,b,t,0,tau);finish(col,edge,.022)};
  function bundle(x,y,col){
   box(x-.59,y-.35,1.18,.7,col,ink,.09);
   for(let i=0;i<17;i++){
    const t=y-.31+i*.038,u=x-.6+(i*7%11)*.046;
    line(u,t,u+.47,t+.015,i%2?pale:'#99652e',.014);
   }
   for(const s of [-1,1]){box(x+s*.3-.032,y-.376,.064,.752,'#99562d');line(x+s*.3,y-.34,x+s*.3,y+.33,pale,.014)}
  }
  function bag(x,y,type){
   oval(x,y,.38,.33,'#af8454');oval(x-.018,y-.022,.337,.29,'#dfbf83');
   if(type===2){
    for(let i=0;i<8;i++)line(x,y,x+.27*Math.cos(i*.785),y+.21*Math.sin(i*.785),'#977042',.019);
    circle(x,y,.107,dark);circle(x,y,.069,cream);
   }else{
    oval(x,y,.29,.24,type?'#bd7934':'#dc9e39');
    for(let i=0;i<42;i++){const r=.034*Math.sqrt(i);oval(x+1.14*r*Math.cos(i*2.4),y+.9*r*Math.sin(i*2.4),.032,.015,i%2?pale:gold,null,i)}
   }
  }
  function crops(w,h,type){
   box(-w/2,-h/2,w,h,'#68472e',ink,.1);
   const n=Math.max(1,Math.round(w/.53)),m=Math.max(1,Math.round(h/.53));
   for(let j=0;j<m;j++){
    const y=h*((j+.5)/m-.5),crop=type===3?j%3:type;
    line(.13-w/2,y,w/2-.13,y,'#92643a',.34);
    for(let i=0;i<n;i++){
     const x=w*((i+.5)/n-.5);
     circle(x,y,.185,'#483323',null);
     if(z<6){circle(x,y,.145,[leaf,'#db8432','#a73948'][crop],null);continue}
     for(let a=0;a<5;a++){
      const t=a*tau/5+i*.4;
      oval(x+.112*Math.cos(t),y+.112*Math.sin(t),.105,.069,a%2?leaf:'#88a14a','#364326',t);
     }
     circle(x,y,crop?.084:.113,['#bed16b','#ec8a2d','#b73449'][crop],'#4b4826',.015);
     circle(x-.03,y-.03,.032,'#fff2be',null);
    }
   }
  }
  const animal=k==='cow'||k==='sheep';
  plane(0,()=>{
   if(k==='haystack'||k==='grainbag')circle(0,0,w*.46,sh,null);
   else if(animal)oval(0,0,w*.46,h*.42,sh,null);
   else if(k==='scarecrow'){box(-.85,-.12,1.7,.27,sh,null);circle(0,0,.39,sh,null)}
   else if(k==='farmwagon')box(-.33,-.7,2.27,1.4,sh,null);
   else if(k==='plough')line(-1.1,0,.9,0,sh,.18);
   else if(k!=='cropbed')box(-w*.49,-h*.47,w*.98,h*.94,sh,null);
  },k==='glasshouse'||k==='haystack'?.38:k==='scarecrow'?.45:k==='plankwalk'?.045:.14);
  plane(0,()=>{
   if(k==='haystack'){
    circle(0,0,1.33,'#9a662f');
    for(let i=0;i<6;i++){
     const r=1.25-i*.212;
     circle(0,0,r,hay,'#af7537');
     for(let j=0;j<Math.round(83*r);j++){
      const t=j*tau/Math.round(83*r)+i;
      line((r+.09*Math.sin(13*t))*Math.cos(t),(r+.09*Math.sin(13*t))*Math.sin(t),(r-.16)*Math.cos(t+.1),(r-.16)*Math.sin(t+.1),j%3?pale:'#94612d',.022);
     }
    }
   }else if(k==='bale')bundle(0,0,hay);
   else if(k==='grainbag')bag(0,0,v);
   else if(k==='farmwagon'){
    for(const s of [-1,1]){
     box(-1.96,.45*s-.053,2.82,.106,wood);
     box(.14,.803*s-.1,1.38,.2,iron,ink,.075);box(.18,.803*s-.052,1.3,.104,wood);
     for(let i=0;i<5;i++)line(.3+i*.27,.803*s-.07,.3+i*.27,.803*s+.07,ink,.023);
    }
    box(-.39,-.72,2.35,1.44,wood);
    for(let j=0;j<7;j++)box(-.3,-.63+j*.18,2.17,.18,j%2?'#bc8251':'#b37443');
    for(const x of [-.32,1.88])for(const y of [-.65,.65])post(x,y,.078);
    if(v===1){c.save();c.translate(.83,0);c.rotate(tau/4);for(let j=-1;j<=1;j++)bundle(0,j*.69,'#eab955');c.restore()}
    if(v===2){c.save();c.scale(.86,.86);for(let i=0;i<3;i++)for(const s of [-1,1])bag(.13+i*.79,.35*s,2);c.restore()}
    if(v===3)for(let i=0;i<8;i++)for(let j=0;j<5;j++){const x=-.14+i*.26,y=-.48+j*.24;circle(x,y,.128,['#b5402e','#d4992d','#789344'][i%3]);circle(x-.04,y-.04,.034,pale,null)}
   }else if(k==='plough'){
    for(const s of [-1,1]){line(.1,0,1.16,.5*s,ink,.13);line(.1,0,1.16,.5*s,timber,.077)}
    box(-.93,-.078,1.76,.156,timber);
    path([[-1.26,0],[-.57,-.31],[-.69,0],[-.57,.31]],'#929391');line(-1.19,0,-.69,0,'#ebe4ce',.036);
    circle(.32,0,.051,iron);
   }else if(k==='hive'){
    for(let j=0;j<5;j++)box(-.53,-.53+j*.212,1.06,.212,wood);
    for(let i=0;i<6;i++){circle(0,0,.51-i*.082,['#e7b15a','#b37d46','#d2922b'][v]);c.beginPath();c.arc(0,0,.484-i*.082,3.3,5.6);finish(null,pale,.02)}
    oval(0,.445,.101,.055,iron);
   }else if(k==='compost'||k==='feeder'){
    box(-w/2,-h/2,w,h,wood);box(.1-w/2,.1-h/2,w-.2,h-.2,k==='feeder'&&v===2?'#579dab':'#623b24');
    if(k==='feeder'&&v===2){line(-.93,-.22,.86,-.22,'#a5e2de',.05)}
    else for(let i=0;i<106;i++){
     const x=((i*73%107)/106-.5)*(w-.43),y=((i*41%103)/102-.5)*(h-.44);
     oval(x,y,k==='feeder'?(v?.106:.055):.105,k==='feeder'?.031:.056,k==='feeder'?(i%2?gold:pale):[['#a58232',leaf],['#8d993b','#d57732'],['#59412c','#7d5736']][v][i%2],null,i);
    }
    for(const s of [-1,1])for(const t of [-1,1])post(s*(w/2-.075),t*(h/2-.075),.075);
   }else if(k==='scarecrow'){
    for(const s of [-1,1]){
     for(let j=-2;j<=2;j++)line(s*.71,0,s*.91,j*.052,gold,.039);
     box(s*.48-.305,-.133,.61,.266,['#526782','#96432d','#637441'][v]);
     box(s*.57-.063,-.08,.127,.106,'#d7b581');
    }
    box(-.21,-.28,.42,.75,['#526782','#96432d','#637441'][v]);circle(0,0,.386,gold);circle(0,0,.249,dark);circle(0,0,.2,'#e1ab57');circle(0,0,.155,gold,'#b88439');
   }else if(k==='cropbed')crops(record.size,record.depth,v);
   else if(animal){
    const cow=k==='cow',fur=(cow?['#aa552d','#373534','#b8804e']:['#fff0ce','#b4a898','#514940'])[v];
    if(!cow)c.scale(.59,.68);
    const skin=cow?fur:'#4c3b30';
    if(cow){line(-.82,0,-1.17,.2,ink,.065);oval(-1.17,.2,.092,.056,dark)}
    oval(-.16,0,.925,.516,fur);
    if(cow&&v!==2){
     for(const [x,y,r] of [[-.62,-.14,.25],[-.39,-.16,.17],[-.16,.21,.235],[.08,.27,.13],[.33,-.18,.21]])circle(x,y,r,'#fff3d6',null);
    }
    if(!cow){
     for(let j=0;j<24;j++){const a=tau*j/24;circle(-.18+.82*Math.cos(a),.46*Math.sin(a),.137,fur,'#826b53',.017)}
     oval(-.18,0,.86,.5,fur,null);
     for(let i=0;i<15;i++)oval(-.2+.69*Math.cos(i*2.4)*Math.sqrt(i/15),.38*Math.sin(i*2.4)*Math.sqrt(i/15),.116,.084,'#fff6d742',null);
    }
    for(const s of [-1,1]){
     oval(.77,.308*s,.168,.083,skin,ink,s*.61);
     if(cow){c.beginPath();c.moveTo(.94,s*.19);c.quadraticCurveTo(1.18,s*.36,1.02,s*.54);c.quadraticCurveTo(1.05,s*.39,.84,s*.23);finish(cream)}
    }
    oval(.865,0,.334,.255,skin);
    oval(1.135,0,.115,.17,cow?'#d69b7d':iron);
    for(const s of [-1,1])circle(1.168,s*.074,.022,iron,null);
   }else if(k==='plankwalk'){
    for(let j=0;j<8;j++){const x=-.96+j*.24;box(x,-.64,.24,1.28,timber);line(x+.04,-.58,x+.04,.58,'#ffe5ac99',.02);for(const s of [-1,1])circle(x+.12,s*.51,.028,iron,null)}
   }else if(k==='glasshouse'){
    crops(4.22,2.82,0);
    const frame=[wood,'#ece3c8','#576369'][v];
    for(let j=0;j<6;j++)for(const s of [-1,1]){
     const x=-2.1+j*.7,y=s<0?-1.41:0;
     box(x,y,.7,1.41,s<0?'#bfe6e2b8':'#629eaaa8',frame);
     line(x+.1,y+.62,x+.49,y+.13,'#f8ffff8c',.072);
    }
    for(const y of [-1.4,0,1.4])box(-2.15,y-.05,4.3,.1,frame);
    for(const x of [-2.1,2.1])box(x-.05,-1.45,.1,2.9,frame);
   }
  });
  c.restore();return;
 }
