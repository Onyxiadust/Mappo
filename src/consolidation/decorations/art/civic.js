// art · civic


export function paintCivicDecoration(box, c, circle, cream, dark, finish, gold, ink, iron, k, line, path, plane, post, stone, tau, v, w, wood){
  const metal=['#95633c','#bfaf90','#41867b'][v],shine=['#dcac6d','#f1e0bb','#81b7a3'][v],sh='#39271439';
  function oval(x,y,a,b,t,color,edge=ink){
   c.beginPath();c.ellipse(x,y,a,b,t,0,tau);finish(color,edge,.019);
  }
  function ring(n,r,s,cols){
   for(let i=0;i<n;i++){
    const a=tau*i/n,b=tau*(i+1)/n;c.beginPath();c.arc(0,0,r,a,b);c.arc(0,0,s,b,a,true);c.closePath();finish(cols[i%cols.length],ink,.019);
   }
  }
  function plinth(d){
   box(-d,-d,d*2,d*2,'#aa9071');box(.07-d,.07-d,d*2-.14,d*2-.14,'#dbcaab');
   box(.23-d,.23-d,d*2-.46,d*2-.46,'#b4a183');box(.29-d,.29-d,d*2-.58,d*2-.58,'#ead9b7');
  }
  function bird(){
   for(const s of [-1,1]){
    c.save();c.scale(s,1);
    for(let j=0;j<7;j++){
     const a=1.78-j*.16,b=-.7+j*.17;
     c.beginPath();c.moveTo(.09,-.43);c.quadraticCurveTo(.62,b+.12,a,b);c.quadraticCurveTo(a-.17,b+.37,.12,.28);c.closePath();finish(metal,ink,.026);
    }
    for(let j=0;j<6;j++)oval(.3+j*.117,-.23-j*.035,.083,.228,-.58,shine);
    for(let j=0;j<3;j++)oval(.106*j,.63,.096,.36,-.15*j,metal);
    c.restore();
   }
   oval(0,-.04,.246,.62,0,metal);oval(-.05,-.12,.119,.35,.08,shine,null);
   path([[.06,-.8],[.31,-.737],[.14,-.61]],gold);
   oval(0,-.686,.146,.207,0,metal);circle(.075,-.743,.022,ink,null);
  }
  if(k==='obelisk'){
   path([[-.62,.56],[.53,-.62],[1.65,1.92]],sh,null);
  }
  plane(0,()=>{
   if(k==='eagle'||k==='obelisk'){
    const d=k==='eagle'?1.26:1.046;
    box(-d,-d,2*d,2*d,sh,null);
   }else if(k==='townwell'||k==='bollard')circle(0,0,w*.47,sh,null);
   else if(k==='merchant')box(-.44,-.71,1.69,1.42,sh,null);
   else if(k==='memorial')box(-.92,-.65,1.84,1.3,sh,null);
  },k==='bollard'?.22:k==='memorial'?.05:.17);
  plane(0,()=>{
   if(k==='eagle'){
    plinth(1.26);bird();
   }else if(k==='obelisk'){
    plinth(1.046);
    for(const col of [shine,metal,'#695343',metal]){
     path([[-.7,-.7],[.7,-.7],[0,0],[-.7,-.7]],col);c.rotate(tau/4);
    }
    circle(0,0,.077,gold);
   }else if(k==='memorial'){
    box(-.918,-.637,1.836,1.274,metal);box(-.843,-.56,1.686,1.12,shine);
    for(const s of [-1,1]){
     for(const b of [-.47,.47])circle(s*.754,b,.041,metal);
     c.save();c.scale(s,1);c.beginPath();c.moveTo(-.14,.46);c.quadraticCurveTo(.64,.188,.347,-.412);finish(null,ink,.024);
     for(let j=0;j<8;j++){
      const a=1.31-j*.295;
      for(const t of [-1,1])oval(Math.cos(a)*(.415+t*.041),Math.sin(a)*.39-.035,.098,.032,a+1.55+t*.61,ink,null);
     }
     c.restore();
    }
   }else if(k==='merchant'){
    for(const s of [-1,1]){
     box(-1.21,s*.38-.044,1.64,.088,wood);
     box(-.22,s*.676-.071,1.23,.142,'#353334');
     line(-.17,s*.67,.93,s*.67,'#8a7d66',.036);
    }
    box(-.43,-.605,1.63,1.21,wood);box(-.36,-.54,1.49,1.08,dark);
    if(v){
     for(let i=0;i<2;i++)for(let j=0;j<2;j++){
      const a=-.343+i*.73,b=-.527+j*.528;
      box(a,b,.71,.52,'#72442b');
      for(let m=0;m<6;m++){
       const x=a+.135+(m%3)*.22,y=b+.14+Math.floor(m/3)*.232;
       circle(x,y,.105,['#b44935','#df9b31','#96a744','#775074'][i*2+j],ink,.018);
       circle(x-.025,y-.035,.024,cream,null);
      }
     }
    }else for(let j=0;j<4;j++){
     const y=-.514+j*.26;
     box(-.316,y,1.4,.25,['#b85b47','#5b8190','#d6ab5b','#507861'][j],ink,.077);
     line(-.25,y+.046,1.014,y+.046,'#fff6cf77',.025);
     oval(1.009,y+.13,.05,.09,0,'#50443869');
    }
   }else if(k==='townwell'){
    const col=['#c09868','#d3c6a8','#828689'][v];
    circle(0,0,1.468,'#214452');circle(0,.045,1.1,'#376577',null);
    ring(18,1.465,1.154,[col,col,'#baa584']);
    circle(.05,.644,.243,sh,null);circle(0,.56,.21,wood);circle(0,.56,.15,dark);
    line(0,0,0,.54,cream,.034);box(-1.29,-.112,2.58,.224,wood);
    for(const s of [-1,1])post(1.27*s,0,.136);
    for(let i=-4;i<=4;i++)box(i*.064-.032,-.15,.064,.30,cream,ink,.03);
   }else if(k==='bollard'){
    circle(0,0,.224,[stone,iron,wood][v]);circle(0,0,.179,v===1?gold:dark);
    circle(0,0,.133,['#cfc1a3','#45474b','#cd9b63'][v]);circle(-.04,-.043,.055,'#ffffff3b',null);
   }else if(k==='grate'){
    box(-.47,-.326,.94,.652,['#af8852','#5d5b59','#54887e'][v],ink,.047);
    for(let j=-2;j<=2;j++)box(j*.138-.042,-.207,.084,.414,'#222222',iron,.041);
    for(const x of [-.39,.39])for(const y of [-.246,.246])circle(x,y,.032,gold,ink,.012);
   }else if(k==='inlay'){
    circle(0,0,1.713,'#edd6ac');ring(24,1.717,1.49,['#c8b79e','#dbcab0']);
    ring(1,1.47,1.344,['#ad694b']);
    for(let j=0;j<8;j++){
     c.rotate(tau/8);const col=j%2?'#256373':'#b35a40';
     if(v===0)oval(0,-.754,.286,.574,0,col);
     else if(v===1){
      const d=j%2?1.43:1.11;
      path([[0,-d],[-.206,-.23],[0,0],[.206,-.23],[0,-d]],col);
      path([[0,-d],[0,0],[.206,-.23]],'#ffffff34',null);
     }else path([[0,-1.31],[.295,-.78],[0,-.255],[-.295,-.78],[0,-1.31]],col);
    }
    circle(0,0,.23,cream);circle(0,0,.139,gold);
   }
  });
  c.restore();return;
 }
