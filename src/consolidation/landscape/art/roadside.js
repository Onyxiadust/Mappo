// art · roadside


export function paintRoadsideDecoration(angle, box, c, circle, finish, ink, k, line, path, plane, record, tau, v, z){
  // The local outline rotates, the bevel and contact shadow follow the
  // world sun. At overview zoom use silhouettes rather than dozens of paths.
  const sunX=Math.cos(angle)+Math.sin(angle),sunY=Math.cos(angle)-Math.sin(angle);
  const detail=z>=13;
  const shadow='#45311743',leaf='#455526';
  function oval(x,y,rx,ry,t,col,outline=null,weight=.013){
   c.beginPath();c.ellipse(x,y,rx,ry,t,0,tau);finish(col,outline,weight);
  }
  function rotate(x,y,a,f){
   c.save();c.translate(x,y);c.rotate(a);f();c.restore();
  }
  function fork(){
   const spread=(record?.forkAngle??110)*Math.PI/360;
   const timber=[['#9c642f','#dba860','#f8d38b'],['#744124','#b77b49','#f1b16e'],['#665647','#a59277','#d6c7a3']][v];
   const base=.359,arm=[[0,-.124],[.942,-.124],[1.187,0],[.942,.124],[0,.124]];
   function arms(cast){
    for(const side of [-1,1]){
     const t=-Math.PI/2+side*spread;
     rotate(0,base,t,()=>{
      path(arm,cast?shadow:timber[1],cast?null:'#493522',.022);
      if(cast||!detail)return;
      const lit=(Math.cos(t)*sunY-Math.sin(t)*sunX)>0?-1:1;
      path([[.063,-.108*lit],[.936,-.108*lit],[1.157,0],[.931,-.067*lit],[.063,-.067*lit]],timber[0],null);
      path([[.105,.092*lit],[.935,.092*lit],[1.142,0]],null,timber[2],.021);
      if(z>36)for(let i=-1;i<2;i++){
       const h=i*.04;
       c.beginPath();c.moveTo(.154,h);c.bezierCurveTo(.495,h+.042,.629,h-.032,.971,h+.008);
       finish(null,i?'#78491c64':'#fff1b395',.008);
      }
     });
    }
   }
   c.save();c.translate(.049*sunX,.049*sunY);arms(true);
   box(-.191,base-.17,.382,.37,shadow,null);c.restore();
   box(-.132,base,.264,.296,timber[0],ink,.009);
   if(detail)for(const x of [-.081,-.057,.069])line(x,base,x,base+.281,timber[1],.011);
   arms(false);
   box(-.188,base-.184,.376,.4,'#725338',ink,.025);
   box(-.179,base-.188,.358,.362,'#d6be94','#624831',.019);
   if(detail){
    box(-.157,base-.161,.314,.307,'#ddc9aa','#ffdfa2',.008);
    if(z>32)for(const r of [.033,.063,.083,.117,.137])
     oval(-.01,base-.012,r,r*.91,.34,null,'#81613b9b',.006);
    for(const i of [-1,1])for(const j of [-1,1]){
     const x=.116*i,y=base-.009+.112*j;
     circle(x,y,.026,'#625347','#34291b',.012);
     if(z>25)circle(x-.008*sunX,y-.008*sunY,.012,'#e7d3a5',null);
    }
   }
  }
  function stonePatch(){
   const tones=[['#95856d','#cabea5','#efdfc4'],['#706c66','#989795','#cec9c1'],['#a07149','#cf9c66','#edc492']][v];
   const marks=[[0,.03,.295],[-.619,-.114,.175],[.44,-.346,.176],[.521,.269,.109],[-.376,.354,.081],[.835,-.1,.088],[-.9,.177,.102],[-.41,-.258,.079],[.279,.443,.076],[.978,.25,.066],[-.784,-.392,.051],[.707,.354,.053],[-1.056,.018,.043],[-.702,.266,.04],[.944,.062,.046],[.728,-.402,.04]];
   const n=1+Math.floor((record?.density??55)*(marks.length-1)/100);
   for(let j=0;j<n;j++){
    const [x,y,r]=marks[j],t=Math.sin(j*29+.2)*.8;
    if(z*r<.38&&j)continue;
    oval(x+.17*sunX*r,y+.17*sunY*r,r,r*.76,t,shadow);
    if(z*r<2.5){
     oval(x,y,r,r*.772,t,tones[1],'#766451',.017);continue;
    }
    const hull=Array.from({length:9},(_,i)=>{
     const a=tau*i/9+.22,R=r*(.89+.095*Math.sin(2*a+j)+.062*Math.cos(5*a+j));
     return [x+R*Math.cos(a)*Math.cos(t)-R*.75*Math.sin(a)*Math.sin(t),
             y+R*Math.cos(a)*Math.sin(t)+R*.75*Math.sin(a)*Math.cos(t)];
    });
    const flat=hull.map(([u,b],i)=>{
     const d=i%3?.73:.61;
     return [x+(u-x)*d-.084*sunX*r,y+(b-y)*d-.102*sunY*r];
    });
    path(hull,tones[0],'#685642',Math.min(.014,r*.12));
    for(let i=0;i<hull.length;i++){
     const [u,b]=hull[i],k=(i+1)%hull.length;
     const norm=((u-x)*sunX+(b-y)*sunY)/r;
     path([hull[i],hull[k],flat[k],flat[i]],norm<-.42?tones[2]:norm>.38?'#49351e43':tones[1],null);
    }
    path(flat,tones[1],z*r>7?'#fff5de76':null,.007);
   }
  }
  function grass(){
   const blade=[['#556421','#8ba338','#b7c550','#dfd977'],['#48521f','#728323','#92a13a','#d5c964'],['#715924','#a38736','#c7ac4e','#f2d778']][v];
   // Sweep the outer blades away from an uneven shared root.
   const blades=[[-.51,.005,-.18,-.33],[-.11,-.469,.021,-.326],[.458,-.138,.127,-.366],[.19,-.484,.033,-.412],[-.403,-.33,-.175,-.297],[.552,.14,.231,-.268],[-.565,.21,-.273,-.153],[-.248,-.409,-.096,-.258],[.37,-.299,.108,-.24],[.53,.341,.268,-.065],[-.47,.338,-.25,-.117],[.098,-.319,-.037,-.156],[.363,.091,.105,-.059],[-.311,.104,-.068,-.044]];
   const n=detail?blades.length:7;
   for(let i=0;i<n;i++){
    const [u,b,m,h]=blades[i],a=.039*Math.cos(23*i+v*5),y=.393+.035*Math.sin(41*i);
    const x=.34*u,tx=u+a,ty=b+a*.9,bx=m+a,by=h+.03*Math.cos(i*15);
    c.beginPath();c.moveTo(x-.022,y);c.quadraticCurveTo(bx-.113,by,tx,ty);c.quadraticCurveTo(bx+.1,by+.061,x+.029,y);
    c.quadraticCurveTo(x,y+.04,x-.022,y);c.closePath();finish(blade[i%3===1?2:1],blade[0],detail?.013:.022);
    if(detail){c.beginPath();c.moveTo(x-.012,y-.051);c.quadraticCurveTo(bx-.05,by,tx,ty);finish(null,blade[3],.013)}
   }
  }
  function flowers(){
   const petals=['#fff5d4','#f3c34b','#9ea9dd'][v],edge=['#a67a34','#a46126','#5d588a'][v];
   const buds=[[-.363,-.081,.179],[-.036,.091,.195],[.158,-.25,.171],[.423,.024,.096]];
   for(let i=0;i<(detail?11:6);i++){
    const a=tau*i/(detail?11:6)+.18,d=.53+.12*Math.sin(i*51);
    rotate(0,0,a,()=>{
     const l=d*(.9+.13*Math.cos(2*a));
     c.beginPath();c.moveTo(.026,0);c.quadraticCurveTo(l*.53,-.21,l,.012);c.quadraticCurveTo(l*.68,.164,.026,0);
     finish(i%2?'#849632':'#719137',leaf,.017);
     if(detail)line(.105,0,l*.91,.009,'#d8dc652f',.026);
    });
   }
   for(const [x,y,r] of buds){
    oval(x+r*.094*sunX,y+r*.094*sunY,r,r,0,shadow);
    if(!detail)circle(x,y,r,petals,null);
    else for(let i=0;i<8;i++){
     const t=tau*i/8+x;
     oval(x+r*.586*Math.cos(t),y+r*.586*Math.sin(t),r*.463,r*.234,t,petals,edge,.007);
    }
    circle(x,y,.37*r,'#df962c','#975925',.009);
    if(detail)circle(x-r*.073*sunX,y-r*.073*sunY,.233*r,'#f7bf41',null);
   }
  }
  if(z<3.5&&k!=='forksign'){
   if(z>=1.1)circle(0,0,.33,k==='pebbles'?'#af9d7a':k==='tuft'?'#849233':'#fff0bb',null);
  }else plane(0,()=>{
   if(k==='forksign')fork();
   else if(k==='pebbles')stonePatch();
   else{
    oval(.054*sunX,.069*sunY,.433,.303,.31,shadow);
    if(k==='tuft')grass();else flowers();
   }
  });
  c.restore();return;
 }
