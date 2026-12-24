// art · daily


export function paintDailyDecoration(box, c, circle, cream, dark, finish, gold, h, ink, iron, k, line, path, plane, post, stone, tau, v, w, wood){
  const timber=['#d9a66b','#b57b47','#875338'][v],metal='#918b7d',sh='#34261636';
  function board(x,y,a,b,col=timber){
   box(x,y,a,b,col,ink,.012);
   line(x+.024,y+.024,x+a-.024,y+.024,'#ffe1a987',.018);
   if(a>.36){
    line(x+a*.19,y+b*.61,x+a*.63,y+b*.56,'#4827114a',.012);
    for(const u of [x+.055,x+a-.055])circle(u,y+b*.5,.014,ink,null);
   }
  }
  function boards(x,y,a,b,n,col){
   for(let j=0;j<n;j++)board(x,y+j*b/n,a,b/n,col);
  }
  function chair(){
   boards(-.265,-.22,.53,.49,3);
   board(-.29,-.305,.58,.11);
  }
  function diamond(x,y,a,b,color){
   path([[x-a,y],[x,y-b],[x+a,y],[x,y+b],[x-a,y]],color,null);
  }
  function pen(x1,y1,x2,y2,color,width){
   line(x1,y1,x2,y2,ink,width+.035);line(x1,y1,x2,y2,color,width);
  }
  function drum(r,col){
   circle(0,0,r,col);
   for(let i=0;i<20;i++){
    const t=i*tau/20;
    line(Math.cos(t)*r*.78,Math.sin(t)*r*.78,Math.cos(t)*r,Math.sin(t)*r,'#64452e99',.016);
   }
  }
  function netOutline(){
   c.beginPath();c.moveTo(-1.26,-.08);c.lineTo(-.78,-.73);
   c.quadraticCurveTo(.17,-.24,1.07,-.48);c.lineTo(1.14,.46);
   c.quadraticCurveTo(.1,.19,-.89,.71);c.closePath();
  }
  plane(0,()=>{
   if(k==='rug'||k==='fishnet'||k==='hideframe')return;
   if(k==='oven'||k==='stool')circle(0,0,w*.46,sh,null);
   else if(k==='dining'){
    box(-.57,-.57,1.14,1.14,sh,null);
    for(let j=0;j<4;j++){c.rotate(tau/4);box(-.27,-1.16,.54,.55,sh,null)}
   }else if(k==='coop')box(-1.58,-1,1.52,1.48,sh,null);
   else if(k==='kennel')box(-.57,-.73,1.14,1.12,sh,null);
   else if(k==='barrow')box(-.34,-.38,.97,.76,sh,null);
   else if(k==='toolrack')box(-.91,-.11,1.82,.24,sh,null);
   else box(-w*.48,-h*.47,w*.96,h*.94,sh,null);
  },k==='privy'||k==='coop'?.19:.096);
  plane(0,()=>{
   if(k==='chair')chair();
   else if(k==='stool'){
    circle(0,0,.24,dark);circle(0,0,.214,timber);
    for(let j=-1;j<2;j++)line(-.167,j*.097,.167,j*.097,'#4d301e98',.016);
   }else if(k==='dining'){
    for(let i=0;i<4;i++){
     c.rotate(tau/4);c.save();c.translate(0,-.88);chair();c.restore();
    }
    boards(-.57,-.57,1.14,1.14,6);
    box(-.57,-.57,1.14,1.14,null,ink);
   }else if(k==='picnic'){
    for(const s of [-1,1])box(s*.84-.08,-.74,.16,1.48,dark);
    for(const s of [-1,1])board(-1.15,s*.67-.137,2.3,.274);
    boards(-1.18,-.409,2.36,.818,4);
   }else if(k==='barrow'){
    box(.54,-.106,.38,.212,iron,ink,.09);line(.71,-.085,.71,.085,metal,.034);
    for(const s of [-1,1])pen(-.88,s*.27,.75,s*.14,wood,.07);
    box(-.355,-.39,.97,.78,wood);boards(-.28,-.32,.82,.64,4,'#94603a');
    if(v){
     box(-.27,-.305,.80,.61,'#5b3d29');
     for(let i=0;i<44;i++)circle(.13+.34*Math.sin(i*2.8),.25*Math.cos(i*4.5),.035,i%2?'#765136':'#392817',null);
     if(v===2)for(let i=0;i<12;i++){
      const a=-.17+(i%4)*.19,b=-.19+Math.floor(i/4)*.19;
      circle(a,b,.093,i%3?'#a8a147':'#b54827');circle(a-.024,b-.025,.026,'#f6d57a',null);
     }
    }
   }else if(k==='toolrack'){
    board(-.9,-.105,1.8,.21);
    for(const x of [-.54,0,.54]){pen(x,-.56,x,.33,gold,.075);box(x-.057,-.06,.114,.12,dark)}
    for(let j=0;j<6;j++)pen(-.72+j*.072,.34,-.72+j*.072,.51,metal,.02);
    box(-.75,.28,.42,.085,metal);
    path([[-.157,.27],[.157,.27],[.13,.49],[0,.62],[-.13,.49],[-.157,.27]],metal);
    line(0,.28,0,.49,cream,.02);
    path([[.48,.29],[.6,.29],[.72,.47],[.36,.47],[.48,.29]],metal);
   }else if(k==='oven'){
    const col=['#d8bf94','#bc6947','#767985'][v];
    c.save();c.translate(0,-.09);drum(.895,col);
    for(const r of [.71,.5,.29])drum(r,col);
    const dome=c.createRadialGradient(-.28,-.25,.03,0,0,.9);
    dome.addColorStop(0,'#fff6ce80');dome.addColorStop(.52,'#fcdda51c');dome.addColorStop(1,'#70392063');
    circle(0,0,.89,dome,null);
    box(-.18,-.75,.36,.36,dark);box(-.12,-.69,.24,.24,iron);
    box(-.38,.39,.76,.48,'#924831',ink,.16);box(-.27,.5,.54,.32,'#392519',ink,.10);
    for(let j=-2;j<=2;j++)box(j*.18-.09,.83,.18,.25,stone);
    c.restore();
   }else if(k==='coop'){
    box(-.23,-.92,1.78,1.34,'#ccb18788');
    for(let j=0;j<13;j++)line(-.2+j*.14,-.9,-.2+j*.14,.4,'#73533578',.014);
    for(let j=0;j<10;j++)line(-.2,-.9+j*.14,1.55,-.9+j*.14,'#73533578',.014);
    for(const y of [-.92,.42])board(-.2,y-.05,1.8,.1);
    box(1.51,-.95,.09,1.41,wood);
    boards(-1.05,.32,.48,.73,5,gold);
    boards(-1.58,-1.012,1.49,1.46,8,v===2?'#ae4e33':timber);
    board(-1.6,-.34,1.53,.11,dark);
    for(const [x,y,a] of [[.36,-.46,.46],[1.03,-.05,-2.3]]){
     c.save();c.translate(x,y);c.rotate(a);
     path([[-.11,-.05],[-.24,-.13],[-.2,.08],[-.1,.06]],cream);
     c.beginPath();c.ellipse(0,0,.184,.128,0,0,tau);finish('#fff5d8',ink,.018);
     circle(-.04,.029,.079,'#e3c892',null);
     path([[.18,-.07],[.29,-.012],[.16,.06]],'#eb9732');
     circle(.15,-.025,.095,'#fff8d8');circle(.18,-.04,.016,iron,null);circle(.135,-.115,.045,'#bf3921',null);
     c.restore();
    }
   }else if(k==='kennel'){
    const col=['#ae7644','#b34e32','#697485'][v];
    for(let i=0;i<6;i++){
     board(-.605,-.733+i*.18,.59,.18,col);board(.01,-.733+i*.18,.59,.18,col);
    }
    box(-.051,-.75,.102,1.12,dark);
    circle(-.3,.573,.154,metal);circle(-.3,.573,.112,dark);
    for(let i=0;i<6;i++)circle(-.3+.064*Math.cos(i),.573+.064*Math.sin(i),.025,gold,null);
    pen(.09,.62,.413,.518,cream,.078);
    for(const [x,y] of [[.09,.62],[.41,.52]])for(const s of [-1,1])circle(x,y+.047*s,.056,cream,ink,.012);
   }else if(k==='privy'){
    boards(-.608,-.75,1.216,1.5,7);
    circle(.37,-.53,.151,metal);circle(.37,-.53,.094,iron);
    c.beginPath();c.arc(-.018,.003,.174,-1.1,1.1,true);c.quadraticCurveTo(-.1,0,.06,-.152);finish('#443025');
   }else if(k==='rug'){
    const color=['#38556f','#9f4432','#536946'][v];
    for(let j=0;j<20;j++)pen(-1.16,-.67+j*.07,1.16,-.67+j*.07,'#f4dfb6',.035);
    box(-1.025,-.728,2.05,1.456,color);
    box(-.92,-.62,1.84,1.24,null,cream,0);box(-.828,-.526,1.656,1.052,null,gold,0);
    diamond(0,0,.545,.487,gold);diamond(0,0,.394,.344,color);diamond(0,0,.158,.152,cream);
    for(const s of [-1,1])for(let i=-1;i<2;i++)diamond(.652*s,i*.293,.102,.114,cream);
   }else if(k==='hideframe'){
    for(let j=0;j<4;j++){
     board(-.93,-.891,1.86,.091);post(.84,-.84,.073);
     for(let i=-3;i<=3;i++)line(i*.235,-.851,i*.22,-.47,ink,.019);
     c.rotate(tau/4);
    }
    c.beginPath();c.moveTo(-.73,-.73);
    c.quadraticCurveTo(0,-.31,.73,-.73);
    c.quadraticCurveTo(.31,0,.73,.73);
    c.quadraticCurveTo(0,.31,-.73,.73);
    c.quadraticCurveTo(-.31,0,-.73,-.73);c.closePath();
    finish(['#f2dab0','#dca465','#9e603d'][v]);
    for(let j=0;j<18;j++)circle(.39*Math.sin(j*17),.4*Math.cos(j*12),.035+.08*Math.sin(j)**2,'#93532620',null);
   }else if(k==='fishnet'){
    const mesh=['#806039','#39685e','#3a556a'][v];
    netOutline();finish('#4253481e',mesh,.046);c.save();c.clip();
    for(let j=-11;j<=11;j++)for(const s of [-1,1])line(j*.217-s,-1,j*.217+s,1,mesh,.024);
    c.restore();
    for(const p of [[-1.26,-.08],[-.78,-.73],[1.07,-.48],[-.89,.71]])circle(...p,.078,gold);
    for(let i=0;i<4;i++)circle(1.013,.423,.27-i*.068,i===3?dark:gold,ink,.022);
   }
  });
  c.restore();return;
 }
