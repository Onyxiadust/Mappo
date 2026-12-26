// art · trade
import {
  threadColors,
} from "../catalog/trade.js";

export function paintTradeDecoration(box, c, circle, cream, dark, finish, gold, h, ink, iron, k, line, path, plane, record, stone, tau, v, w, wood){
  const shade='#45291640',steel='#78818a',brass='#da9f4c',brick='#b45632',rust='#813c28',coal='#343237';
  const timber=[wood,'#dfac69','#935532'][v],tint=record?.fabric??threadColors(k,v),metal=[steel,'#bc673e',brass][v];
  const oval=(x,y,a,b,col,edge=ink,t=0)=>{c.beginPath();c.ellipse(x,y,a,b,t,0,tau);finish(col,edge,.021)};
  function beam(x,y,a,b,col,d=.11){
   line(x,y,a,b,ink,d+.04);line(x,y,a,b,col,d);
   if(d>.07)line(x,y-.015,a,b-.015,'#fff2bb70',.014);
  }
  function rim(r,n,col){
   for(let j=0;j<n;j++){
    const a=j*tau/n,b=a+tau/n;
    c.beginPath();c.arc(0,0,r,a,b);c.arc(0,0,r*.74,b,a,true);c.closePath();finish(col[j%col.length],ink,.015);
   }
  }
  function fire(r){
   circle(0,0,r,iron);
   for(let j=0;j<47;j++){
    const a=2.4*j,d=r*.86*Math.sqrt(j/47);
    circle(Math.cos(a)*d,Math.sin(a)*d,r*.147,v?['#4a4849','#5f5851','#292628'][j%3]:['#ffb33c','#e35613','#ffdd61','#af3417'][j%4],v?iron:'#963811',.011);
   }
  }
  function basket(r,col){
   circle(0,0,r,iron);rim(r*.94,16,[wood,gold,dark]);circle(0,0,r*.8,col);
   c.beginPath();c.arc(0,0,r*.73,3.47,5.44);finish(null,'#fff7c976',.025);
  }
  function boards(a,b,n,col){
   for(let j=0;j<n;j++){
    const y=-b/2+j*b/n;
    box(-a/2,y,a,b/n,col);
    line(-a*.48,y+.034,a*.47,y+.034,'#ffebbc99',.018);
    line(-a*.41+j%2*.3,y+b/n*.64,a*.26,y+b/n*.56,'#68391355',.015);
   }
  }
  function bolt(x,y){circle(x,y,.037,brass,iron,.015)}
  function frame(){
   for(const s of [-1,1]){
    beam(s*(w/2-.16),.06-h/2,s*(w/2-.16),h/2-.06,dark,.14);
    beam(.08-w/2,s*(h/2-.2),w/2-.08,s*(h/2-.2),wood,.106);
    for(const t of [-1,1])bolt(s*(w/2-.16),t*(h/2-.2));
   }
  }
  function pot(x,y,r,col){
   circle(x,y,r,col);circle(x,y,r*.75,'#efb27b');circle(x,y,r*.58,'#532e21');
   c.beginPath();c.arc(x,y,r*.84,3.7,5.3);finish(null,cream,.02);
  }
  function outline(col){
   if(k==='hammer'){line(-.41,0,.32,0,col,.085);box(.17,-.2,.25,.4,col,null)}
   else if(k==='tongs')for(const s of [-1,1])line(-.43,s*.14,.42,-s*.1,col,.05);
   else if(k==='sawbench'){box(-1.42,-.37,2.84,.74,col,null);for(const s of [-1,1])box(s-.09,-.67,.18,1.34,col,null)}
   else if(k==='bellows')path([[-.68,0],[.31,-.38],[.64,-.29],[.64,.29],[.31,.38]],col,null);
   else if(k==='ingots')for(let j=-1;j<=1;j++)box(j*.34-.14,-.35,.28,.7,col,null);
   else if(['anvil','potwheel','kiln','oreheap','grindstone','quench','dyevat','yarn','cask'].includes(k))oval(0,0,k==='anvil'?.49:w*.48,h*.47,col,null);
   else box(-w*.48,-h*.47,w*.96,h*.94,col,null);
  }
  plane(0,()=>outline(shade),['hammer','tongs','ingots'].includes(k)?.045:k==='kiln'?.26:.13);
  plane(0,()=>{
   if(k==='hearthforge'){
    box(-.98,-.88,1.96,1.76,iron);
    for(const s of [-1,1]){
     for(let j=0;j<4;j++)box(-.98+j*.49,s*.73-.15,.49,.3,j%2?stone:'#afa388',ink,.05);
     for(let j=0;j<3;j++)box(s*.81-.17,-.58+j*.387,.34,.387,stone,ink,.05);
    }
    fire(.573);
    for(let j=-2;j<=2;j++)beam(j*.22,-.59,j*.22,.59,'#554f4b',.048);
    for(const s of [-1,1])beam(-.6,s*.34,.6,s*.34,'#554f4b',.044);
   }else if(k==='bellows'){
    path([[-.69,0],[-.28,-.095],[-.28,.095]],steel);
    c.beginPath();c.moveTo(-.4,-.085);c.bezierCurveTo(.25,-.34,.38,-.56,.56,-.18);c.lineTo(.56,.18);c.bezierCurveTo(.38,.56,.25,.34,-.4,.085);c.closePath();finish([rust,wood,coal][v],ink,.038);
    for(const s of [-1,1]){line(-.34,.08*s,.27,.316*s,gold,.025);for(let i=0;i<5;i++)circle(-.22+.135*i,s*(.09+i*.05),.021,gold,null)}
    box(-.4,-.125,.12,.25,brass);box(.51,-.38,.14,.76,wood);circle(.27,0,.09,brass);circle(.27,0,.049,ink);
   }else if(k==='anvil'){
    circle(-.105,0,.51,dark);circle(-.105,0,.455,'#d19858');
    for(let j=1;j<6;j++)oval(-.12,0,.076*j,.071*j,null,'#a76a36');
    path([[-.65,-.18],[.28,-.18],[.65,0],[.28,.18],[-.65,.18]],v?'#41464c':steel);
    box(-.62,-.14,.89,.28,v?'#565b60':'#969ea1');box(-.54,-.065,.12,.13,iron);
    line(-.58,-.13,.25,-.13,cream,.019);line(.29,-.14,.57,0,cream,.018);
   }else if(k==='hammer'){
    beam(-.38,0,.32,0,wood,.081);box(.16,-.2,.24,.4,v?dark:steel);line(.19,-.17,.19,.17,gold,.016);bolt(.28,0);
   }else if(k==='tongs'){
    for(const s of [-1,1])for(const [col,d] of [[ink,.068],[v?steel:'#484444',.041]]){
     path([[-.43,s*.135],[.11,0],[.24,-s*.129],[.35,-s*.13],[.44,-s*.052]],null,col,d);
    }
    bolt(.11,0);
   }else if(k==='quench'){
    c.scale(1.16,.96);basket(.51,['#487f89','#403535','#825332'][v]);
   }else if(k==='oreheap'){
    for(let j=20;j>=0;j--){
     const a=2.4*j,x=.66*Math.cos(a)*Math.sqrt(j/20),y=.46*Math.sin(a)*Math.sqrt(j/20);
     const pts=Array.from({length:6},(_,i)=>[x+.205*Math.cos(i*1.047+a),y+.169*Math.sin(i*1.047+a)]);
     path(pts,[coal,'#a25131','#68717b'][v]);path([pts[1],pts[2],[x,y],pts[5]],['#5f5c60','#d78a52','#9ba5ad'][v],null);
    }
   }else if(k==='ingots'){
    for(let j=-1;j<=1;j++){
     box(j*.34-.14,-.35,.28,.7,iron);box(j*.34-.113,-.326,.226,.636,metal);line(j*.34-.083,-.28,j*.34-.083,.275,cream,.016);
    }
   }else if(k==='logstack'){
    for(let i=-2;i<=2;i++){
     const y=i*.288,dx=i%2*.048;
     box(-1.63+dx,y-.14,3.26,.28,['#8c502d','#e2cea3','#b4763e'][v],ink,.082);
     for(let j=0;j<12;j++){
      const a=-1.55+j*.25,b=y+.08*Math.sin(j*3+i);
      line(a,b,a+(v===1?.086:.21),b+.024,j%3?dark:gold,.022);
     }
    }
    for(const s of [-1,1]){box(s-.073,-.747,.146,1.494,gold);for(let j=0;j<14;j++)line(s-.063,j*.1-.71,s+.063,j*.1-.63,dark,.018)}
   }else if(k==='lumber'){
    boards(3.02,1.3,5,'#e5af66');
    if(v===1)boards(2.86,.88,3,wood);
    if(v===2)for(const s of [-1,1])beam(s*.95,-.63,s*.95,.63,dark,.2);
   }else if(k==='sawbench'){
    for(const s of [-1,1])beam(s,-.56,s,.56,dark,.21);
    boards(2.84,.73,2,timber);
    c.rotate(-.12);path([[-.46,-.115],[.91,-.033],[.91,.044],[-.46,.113]],'#afb2b0');
    for(let i=0;i<16;i++){const x=i*.08-.41,y=.105-i*.004;path([[x,y],[x+.04,y+.053],[x+.08,y]],iron,null)}
    box(-.87,-.185,.47,.37,rust,ink,.09);box(-.79,-.102,.26,.204,timber,ink,.06);
   }else if(k==='cutstone'){
    for(let j=0;j<2;j++)for(let i=0;i<3;i++){
     const x=i*.695-1.04,y=j*.69-.69;box(x,y,.69,.68,['#d9cdb0','#cc975f','#676d71'][v],ink,.052);
     path([[x+.05,y+.6],[x+.05,y+.045],[x+.62,y+.045]],null,'#fff8daac',.036);
     line(x+.12,y+.63,x+.61,y+.63,'#49352577',.044);
    }
   }else if(k==='grindstone'){
    circle(0,0,.625,v?'#d4a973':'#a69d8d');
    for(let i=1;i<4;i++)circle(0,0,i*.15,null,'#74614e',.017);
    circle(0,0,.124,brass);beam(0,0,.54,0,dark,.066);circle(.54,0,.089,wood);bolt(0,0);
   }else if(k==='loom'){
    for(let j=0;j<31;j++)line(-.9+j*.06,-1,-.9+j*.06,.99,cream,.026);
    for(let j=0;j<10;j++)for(let i=0;i<24;i++){
     const a=Math.abs(i%8-3.5)+Math.abs(j-4.5);
     const index=v===0?(a<2?1:a<4?2:0):v===1?Math.floor(j/2)%3:(Math.floor(i/3)+Math.floor(j/3))%3;
     c.fillStyle=tint[index];c.fillRect(-.9+.075*i,.17+.081*j,.078,.085);
    }
    for(let j=0;j<10;j++)line(-.9,.17+.081*j,.9,.17+.081*j,'#3b251c55',.012);
    oval(.25,-.12,.354,.088,wood);oval(.25,-.12,.193,.053,cream);frame();
   }else if(k==='dyevat'){
    basket(.575,tint[0]);beam(.12,.05,.48,-.4,wood,.069);
   }else if(k==='clothrack'){
    frame();
    for(let j=0;j<3;j++){
     const y=j*.49-.728;box(-1.025,y,2.05,.51,tint[j]);
     for(let s of [-1,1]){
      line(s*.938,y+.03,s*.938,y+.48,'#ffe9bcaa',.025);
      path([[s*.81,y],[s*.56,y+.43],[s*.74,y]],'#30171737',null);
     }
    }
   }else if(k==='yarn'){
    basket(.47,dark);
    for(let j=-1;j<=1;j++){
     c.save();c.translate(j*.195,0);c.rotate(.31);
     oval(0,0,.106,.298,v===0?cream:v===1?['#344e69','#a23c26',gold][j+1]:[stone,cream,wood][j+1]);
     for(let i=0;i<6;i++)line(-.08,-.21+i*.071,.08,-.14+i*.071,'#65432799',.015);
     c.restore();
    }
   }else if(k==='kiln'){
    for(let i=0;i<4;i++)rim(1.192*.74**i,24-i*4,[brick,'#c8703b',rust,'#ce713d']);
    fire(.36);box(-.35,.823,.7,.378,ink);
    for(const s of [-1,1])box(s*.314-.074,.823,.148,.38,brick);
    box(-.217,.941,.434,.137,v?coal:'#ff952a');
   }else if(k==='potshelf'){
    boards(2.37,.99,4,wood);frame();
    for(const s of [-1,1])for(let i=-2;i<=2;i++)pot(i*.433,s*.226,.195-.017*(i%2),v===0?brick:v===1?'#428588':[brick,'#50817a',gold][(i+2)%3]);
   }else if(k==='potwheel'){
    boards(1.41,.86,4,wood);circle(-.121,0,.59,stone);circle(-.121,0,.482,'#aa9175');circle(-.121,0,.394,'#c3ab8b');
    if(v)pot(-.121,0,v===1?.344:.229,brick);else oval(-.121,0,.189,.16,brick);
    pot(.567,.095,.145,gold);
   }else if(k==='crate'){
    boards(1,1,4,timber);
    for(const s of [-1,1]){beam(s*.47,-.47,s*.47,.47,timber,.094);beam(-.47,s*.47,.47,s*.47,timber,.094)}
    beam(-.39,.39,.39,-.39,timber,.115);
    if(v===2)beam(-.39,-.39,.39,.39,timber,.108);
    for(const s of [-1,1])for(const t of [-1,1])bolt(s*.47,t*.47);
   }else if(k==='cask'){
    circle(0,0,.448,iron);circle(0,0,.402,timber);
    for(let i=-2;i<=2;i++){const x=i*.14,b=Math.sqrt(.154-x*x);line(x,-b,x,b,dark,.018)}
    circle(0,0,.34,null,ink,.025);circle(.19,.142,.048,dark);
   }else if(k==='fishrack'){
    for(let j=-3;j<=3;j++)beam(-1,j*.118,1,j*.118,wood,.055);
    for(let i=-3;i<=3;i++){
     const x=i*.268,col=['#9ca8a7','#cb7756','#a26d3b'][v];
     path([[x,.19],[x-.088,.346],[x+.088,.346]],col);
     oval(x,-.051,.091,.287,col);circle(x,-.239,.026,iron,null);line(x-.04,-.14,x-.03,.127,cream,.017);
    }
    frame();
   }
  });
  c.restore();return;
 }
