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
