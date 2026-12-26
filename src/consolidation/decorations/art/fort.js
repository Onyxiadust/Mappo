// art · fort
import {
  fortTower, stoneTones, woodTones,
} from "../catalog/fortifications.js";

export function paintFortDecoration(angle, box, c, circle, cream, dark, finish, gold, h, ink, iron, k, line, path, plane, post, record, stone, tau, v, w, wood){
  const sh='#40280e42',tile=stoneTones[v],oak=woodTones[v],pale='#f1d9ad',red='#9c3733',teal='#235550',slate='#505965';
  const [cloth,band,crest]=record?.fabric??[red,pale,'#e5ae48'];
  function oval(x,y,a,b,col,e=ink,t=0){c.beginPath();c.ellipse(x,y,a,b,t,0,tau);finish(col,e,.021)}
  function polygon(x,y,r,n,col,e=ink,t=0,b=r){
   path(Array.from({length:n},(_,j)=>[x+(j%2?b:r)*Math.cos(t+j*tau/n),y+(j%2?b:r)*Math.sin(t+j*tau/n)]),col,e);
  }
  function beam(x,y,a,b,col,d=.12){
   line(x,y,a,b,ink,d+.05);line(x,y,a,b,col,d);line(x,y-.018,a,b-.018,'#fff4c075',.018);
  }
  function symbol(x,y,r,col){
   c.save();c.translate(x,y);c.scale(r,r);
   if(v===0){path([[-1,-.5],[-.45,-.21],[0,-.96],[.46,-.21],[1,-.5],[.71,.46],[-.71,.46]],col,ink,.05);line(-.66,.72,.66,.72,col,.17)}
   if(v===1)polygon(0,0,1,10,col,ink,-tau/4,.465);
   if(v===2)polygon(0,0,.96,4,col);
   c.restore();
  }
  function deck(s){
   box(-s,-s,2*s,2*s,wood);
   for(let j=0;j<10;j++){const y=s*(j/5-1);box(-s,y,2*s,s/5,j%2?'#b77943':'#c99158');line(-s+.05,y+.046,s-.05,y+.046,'#f1c383',.02)}
  }
  function turret(round){
   if(round){circle(0,0,2.27,tile);circle(0,0,1.72,lime);c.save();c.clip();deck(1.74);c.restore()}
   else{box(-2.27,-2.27,4.54,4.54,tile);deck(1.68)}
   const count=round?12:4;
   for(let j=0;j<count;j++){
    c.save();c.rotate(j*tau/count);
    if(round)line(0,-1.73,0,-2.23,edge,.023);
    for(const u of round?[0]:[-2,-1,0,1]){
     box(u-.28,-2.27,.56,.5,tile);line(u-.22,-2.21,u+.22,-2.21,cream,.044);
     line(u-.26,-1.71,u+.26,-1.71,'#56382077',.083);
    }
    c.restore();
   }
  }
  function fire(){
   circle(0,0,.746,iron);
   for(let j=0;j<10;j++){c.save();c.rotate(j*tau/10);if(k==='firepit'){oval(.75,0,.149,.236,j%2?stone:'#b09d7e');beam(.13,0,.56,0,dark,.088)}else box(-.117,-.89,.234,.227,slate);c.restore()}
   if(k==='beacon'){circle(0,0,.82,slate);circle(0,0,.7,iron);circle(0,0,.75,null,gold,.034)}
   for(let j=0;j<25;j++){
    const r=Math.sqrt(j)*(k==='beacon'?.109:.067);
    circle(r*Math.cos(j*2.4),r*Math.sin(j*2.4),.129,v?['#504b44','#3f3831'][j%2]:['#e6490c','#fa8b23','#ffdb64'][j%3],ink,.015);
   }
  }
  const lime='#cdb798',edge='#77523a';
  const tower=fortTower(k),height=tower?.78:k==='pavilion'?.52:.21;
  plane(0,()=>{
   if(['pavilion','firepit','beacon','turret'].includes(k))circle(0,0,w*(k==='pavilion'?.385:.48),sh,null);
   else if(k==='sparring'){box(-.86,-.092,1.72,.184,sh,null);circle(0,0,.46,sh,null)}
   else if(k==='bullseye')oval(0,0,.69,.463,sh,null);
   else if(k==='supplycart')box(-2.14,-.96,3.18,1.92,sh,null);
   else if(k==='barricade'||k==='portcullis')box(-w/2,-.21,w,.42,sh,null);
   else if(k==='gatehouse'){for(const s of [-1,1])circle(s*3.85,0,1.31,sh,null)}
   else box(-w*.48,-h*.46,w*.96,h*.92,sh,null);
  },height);
  plane(0,()=>{
   if(k==='turret'||k==='bastion')turret(k==='turret');
   else if(k==='lookout'){
    deck(1.85);
    for(let j=0;j<4;j++){
     c.save();c.rotate(j*tau/4);
     path([[0,0],[-1.77,-1.77],[1.77,-1.77]],['#b35b36',slate,'#568377'][v]);
     for(let n=1;n<8;n++){const q=n*.22;line(-q,-q,q,-q,'#43241477',.021);for(let i=-n+1;i<n;i++)line(.22*i,-q,.22*i,-q-.22,'#40231e6b',.018)}
     path([[0,0],[-1.77,-1.77],[1.77,-1.77]],'rgba(255,234,182,'+(.145+.14*Math.cos(j*tau/4+angle))+')',null);
     beam(0,0,1.77,-1.77,dark,.087);post(1.74,-1.74,.141);c.restore();
    }
    circle(0,0,.126,gold);
   }else if(k==='gatehouse'||k==='portcullis'){
    const col=k==='gatehouse'||v===0?slate:v===1?'#a56a39':wood;
    c.save();if(k==='gatehouse')c.scale(1.74,1);
    for(let i=-7;i<=7;i++){
     const x=i*.218;box(x-.048,-.35,.096,.65,col);path([[x-.079,.25],[x,.49],[x+.079,.25]],col);
    }
    box(-1.93,-.136,3.86,.272,col);
    for(let i=-6;i<=6;i++)circle(i*.253,0,.041,gold);
    c.restore();
    for(const s of [-1,1]){
     if(k==='gatehouse'){c.save();c.translate(s*3.85,0);c.scale(.586,.586);turret(true);c.restore()}
     else post(1.85*s,0,.227);
    }
   }else if(k==='barricade'){
    for(let i=-3;i<=3;i++){const x=i*.438;box(x-.08,-.46,.16,1.08,oak);path([[x-.084,-.46],[x,-.738],[x+.084,-.46]],pale)}
    box(-1.56,-.128,3.12,.256,oak);for(let j=-3;j<=3;j++)circle(j*.438,0,.041,iron);
   }else if(k==='beacon'||k==='firepit')fire();
   else if(k==='pavilion'){
    for(let j=0;j<12;j++){
     const a=j*tau/12,b=(j+1)*tau/12;
     const point=t=>[Math.cos(t)*2.31,Math.sin(t)*2.31];
     if(j%2===0){line(...point(a),2.91*Math.cos(a),2.91*Math.sin(a),dark,.04);circle(2.91*Math.cos(a),2.91*Math.sin(a),.076,gold)}
     path([[0,0],point(a),point(b)],j%2?band:cloth);
     path([[0,0],point(a),point(b)],'rgba(55,23,4,'+(.088+.083*Math.sin(a+angle+1))+')',null);
     circle(...point(a),.065,gold);
     if(j%2===0){c.save();c.rotate(a+tau/24+tau/4);symbol(0,-1.68,.264,crest);c.restore()}
    }
    circle(0,0,.206,crest);circle(-.04,-.04,.089,cream,null);
   }else if(k==='ridgecamp'){
    for(const s of [-1,1]){
     path([[-1.61,0],[1.61,0],[1.7,1.035*s],[-1.7,1.035*s]],[pale,red,'#526443'][v]);
     path([[-1.61,0],[1.61,0],[1.7,1.035*s],[-1.7,1.035*s]],s*Math.cos(angle)>0?'#54260f38':'#fffde328',null);
     for(const t of [-1,1]){line(1.61*t,0,1.746*t,1.09*s,dark,.033);circle(1.746*t,1.09*s,.073,gold)}
    }
    beam(-1.62,0,1.62,0,wood,.061);
   }else if(k==='supplycart'){
    for(const s of [-1,1]){
     beam(.73,.49*s,2.09,.112*s,dark,.097);
     for(const x of [-1.92,.032])box(x,s*.976-.108,.84,.216,dark);
    }
    circle(2.09,0,.141,gold);box(-2.21,-.92,3.37,1.84,wood);
    box(-2.08,-.87,3.1,1.74,[pale,gold,'#8e9c6f'][v],ink,.24);
    box(-2.08,.433,3.1,.27,'#542f1840',null);box(-2.08,-.38,3.1,.26,'#fff7cf66',null);
    for(let i=0;i<3;i++)beam(-1.6+i*1.07,-.91,-1.6+i*1.07,.91,dark,.039);
   }else if(k==='logseat'){
    for(const s of [-1,1])box(.806*s-.154,-.322,.308,.644,dark);
    box(-1.148,-.254,2.296,.508,[wood,pale,'#be8d5b'][v],ink,.072);
    for(let j=-1;j<=1;j++)line(-1.08,j*.12,1.08,j*.128,j===-1?cream:dark,.021);
   }else if(k==='bullseye'){
    for(const s of [-1,1])beam(.41*s,-.5,.63*s,.581,dark,.104);
    oval(0,-.073,.739,.461,wood);oval(0,.016,.74,.456,gold);
    for(let i=5;i>=1;i--)oval(0,.04,i*.124,i*.079,i%2?[red,teal,iron][v]:cream,null);
    for(let j=-6;j<=6;j++)line(j*.093,-.41+Math.abs(j)*.021,j*.093,-.352+Math.abs(j)*.021,dark,.017);
   }else if(k==='sparring'){
    beam(-.875,0,.875,0,dark,.123);
    for(const s of [-1,1]){box(.605*s-.183,-.148,.366,.296,wood);for(const t of [-1,1])line(.605*s-.095,t*.074,.605*s+.095,-t*.074,cream,.021)}
    circle(0,0,.445,gold);
    for(let i=0;i<31;i++)line(.279*Math.cos(i*.203),.279*Math.sin(i*.203),.435*Math.cos(i*.203),.435*Math.sin(i*.203),dark,.02);
    circle(0,0,.308,[slate,pale,dark][v]);beam(0,-.287,0,.287,[stone,wood,gold][v],.037);line(-.209,.185,.209,.185,iron,.064);
   }else if(k==='shields'||k==='spears'){
    for(const s of [-1,1])beam(.426*w*s,-.635,.426*w*s,.635,dark,.112);
    for(let j=-1;j<=1;j++)box(.02-w/2,j*.39-.13,w-.04,.26,wood);
    if(k==='shields'){
     for(let i=-1;i<=1;i++){
      c.save();c.translate(.795*i,0);c.beginPath();c.moveTo(-.369,-.573);c.lineTo(.369,-.573);c.quadraticCurveTo(.413,.344,0,.635);c.quadraticCurveTo(-.413,.344,-.369,-.573);c.closePath();finish(i?cloth:band,ink,.083);finish(null,crest,.045);symbol(0,-.09,.241,crest);c.restore();
     }
    }else for(let i=-1;i<=1;i++){
     c.save();c.translate(0,i*.429);beam(-1.23,0,1.393,0,dark,.058);
     if(v===0)path([[-1.514,0],[-1.106,-.106],[-.976,0],[-1.106,.106]],stone);
     if(v===1){path([[-1.49,0],[-1.22,-.083],[.662,-.083],[.662,.083],[-1.22,.083]],'#b7bec0');beam(.676,-.154,.676,.154,gold,.049)}
     if(v===2)path([[-1.23,0],[-1.368,-.184],[-.841,-.184],[-.99,0],[-.841,.184],[-1.368,.184]],slate);
     c.restore();
    }
   }else if(k==='drillshade'){
    for(let j=0;j<7;j++){
     const x=-1.82+.52*j;const fy=t=>1.24-.168*Math.cos(t*.841);
     path([[x,-fy(x)],[x+.52,-fy(x+.52)],[x+.52,fy(x+.52)],[x,fy(x)]],j%2?cream:[teal,red,'#bf8b37'][v]);
    }
    for(const s of [-1,1])for(const t of [-1,1])circle(1.835*s,1.233*t,.117,gold);
   }
  });
  c.restore();return;
 }
