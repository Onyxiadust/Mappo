// RDA-18. A stone's upper surface lives in object coordinates. The cast
// shadow and light on its fractured faces always use the map's sun.
const alpineInk=[
 {outline:'#715037',side:'#af7945',toe:'#915f35',glint:'#ffedae',faces:['#e0b677','#d4a667','#e7c48a','#dab477'],grain:'#895d3e',moss:'#b4a044'},
 {outline:'#4f4946',side:'#817873',toe:'#655e5d',glint:'#fff5d6',faces:['#b7b1a6','#a59e98','#c0b9ac','#b0aaa1'],grain:'#625d57',moss:'#cda64b'},
 {outline:'#574f37',side:'#81795c',toe:'#635f49',glint:'#ffecbf',faces:['#b4ad91','#a19e80','#c3bf98','#aea990'],grain:'#655941',moss:'#a1aa4e'}
];
// Coordinates are metres. Successive density bands reveal more of the
// seam without moving its central slab. Extra chips fill out the margins.
const alpineSeams=[
 [.35,.092,[[-1.1,-.65],[-.57,-1.08],[.09,-1.55],[.81,-1.54],[1.3,-1.18],[1.92,-1.32],[2.22,-1.27],[2.01,-.9],[.35,-.21],[-.48,-.19]],[[1.3,-1.18],[.87,-1.04],[.5,-.81],[-.19,-.6]]],
 [.18,.12,[[-.42,1.04],[-.33,.62],[.09,.14],[.61,-.14],[.94,-.19],[1.85,-.62],[2.3,-.51],[2.92,-.16],[2.84,.07],[2.33,.45],[1.81,.59],[1.32,.89],[.61,1.26],[.05,1.23]],[[2.3,-.51],[2.04,-.34],[1.95,-.19],[1.36,.14],[1.26,.32],[.85,.54],[.61,.79],[.11,1.21]]],
 [.52,.073,[[1.28,1.25],[1.38,1.03],[1.83,.64],[2.36,.43],[2.75,.45],[3.07,.69],[2.76,1.03],[2.17,1.39],[1.76,1.48],[1.43,1.38]],[[1.78,1.46],[2.04,1.21],[2.25,1.13],[2.33,.95]]],
 [.76,.072,[[-2.96,-.69],[-2.27,-1.12],[-1.53,-1.27],[-.77,-1.05],[-1.43,-.39],[-2.19,-.28],[-2.8,-.37]],[[-2.3,-1.08],[-2.15,-.84],[-1.94,-.83]]],
 [0,.16,[[-2.91,.19],[-2.56,-.14],[-2.38,-.24],[-2.14,-.54],[-1.18,-1.21],[-.56,-1.35],[-.17,-1.18],[.51,-1.18],[.89,-1.21],[1.51,-.98],[1.65,-.81],[1.47,-.39],[.74,.08],[.45,.11],[-.43,.48],[-1.09,.78],[-1.59,.8],[-1.93,.72],[-2.47,.76],[-2.88,.51]], [[-.17,-1.18],[-.44,-.99],[-.58,-.86],[-1.17,-.67],[-1.52,-.41],[-1.64,-.2],[-1.87,-.04],[-2.06,.28],[-1.88,.54],[-1.94,.72]],[[1.61,-.86],[1.14,-.65],[.61,-.51],[.45,-.32],[.03,-.15],[-.21,-.06],[-.49,.22],[-.79,.37],[-1.06,.76]],[[.45,-.32],[.56,-.19],[.79,.04]],[[-1.52,-.41],[-1.98,-.38],[-2.35,-.24]]]
];
// Stable sorted chip arrays. Never choose a new placement while dragging,
// rotating or scrolling. Avoid tiny triangular chips at overview scale.
const alpineDebris=(()=> {
 let seed=80361;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function piece(x,y,r,t,f){
  const poly=[],n=r>.4?9:r>.16?7:5;
  const start=rand()*6.28;
  for(let i=0;i<n;i++){
   const a=start+(i+rand()*.38)*6.283185/n,d=r*(.78+.22*rand());
   poly.push([x+d*Math.cos(a),y+.9*d*Math.sin(a)]);
  }
  return {x,y,r,t,poly,f};
 }
 const chips=[];
 const small=[[-1.55,1.23,.19],[-2.31,1.38,.1],[1.86,-.84,.1],[-3.03,-.13,.116],[2.45,-.78,.14],[-.79,1.34,.074],[-1.3,1.32,.082],[2.8,-.55,.047],[-2.05,1.14,.068],[-2.78,.99,.058],[.99,1.3,.091]];
 small.forEach(([x,y,r],i)=>chips.push(piece(x,y,r,.04+i*.085,i%4)));
 function makeFan(style){
  const fall=[];
  for(const [x,y,r,t] of [[-.29,-1.18,.84,0],[.45,-.16,.425,0],[-1.28,-1.57,.38,.04],[.91,-1.21,.31,.085],[-1.46,-.62,.33,.09],[-1.14,.21,.26,.14],[1.66,-.55,.29,.24],[-.59,.86,.17,.4],[1.24,.41,.23,.52],[-2.17,.17,.21,.64]]){
   const sign=style===0?-1:1;
   const drift=style===2&&t>.05?.16*(rand()-.5):0;
   fall.push(piece(sign*x+drift,y,r,t,fall.length%4));
  }
  for(let i=0;i<1050&&fall.length<127;i++){
   const d=rand(),y=-1.91+d*3.91;
   const x=(rand()*2-1)*Math.min(2.59,1.28+2.2*d);
   const r=(.037+Math.pow(rand(),2.5)*.22)*(1-.52*d);
   if(Math.abs(x)+r>2.67||Math.abs(y)+r>2.075||fall.some(o=>(o.x-x)**2+(o.y-y)**2<(o.r+r+.048)**2))continue;
   fall.push(piece(x,y,r,.015+rand()*.985,i%4));
  }
  return fall;
 }
 return {fall:[makeFan(0),makeFan(1),makeFan(2)],chips};
})();
function paintAlpineStone(c,k,v,angle,z,density,path,circle){
 const ink=alpineInk[v];
 const sunX=Math.cos(angle)+Math.sin(angle),sunY=Math.cos(angle)-Math.sin(angle);
 const offset=(points,d)=>points.map(([x,y])=>[x+sunX*d,y+sunY*d]);
 function lichen(x,y,size,i){
  const n=v===2?12:5;
  for(let j=0;j<n;j++){
   const a=(i+j)*2.4,b=size*Math.sqrt((j+.12)/n);
   const col=j%4===0?'#f7d66a99':j%4===1?(v===2?'#818a37c5':'#c898455f'):ink.moss+'bd';
   const r=(.047+.148*((i*257+j*103)%29)/29)*size;
   circle(x+Math.cos(a)*b,y+.68*Math.sin(a)*b,r,col,null);
  }
 }
 function fragment({x,y,r,poly:pts,f}){
  if(r*z<.42)return;
  const color=ink.faces[(f+2)%4];
  if(r*z<2.75){
   circle(x+sunX*r*.18,y+sunY*r*.18,r,ink.toe+'a8',null);
   circle(x,y,r*.83,color,null);return;
  }
  const cap=pts.map(([a,b],i)=>{
   const t=.57+i%3*.073;
   return [x+(a-x)*t-sunX*r*.088,y+(b-y)*t-sunY*r*.088];
  });
  path(offset(pts,r*.192),'#52331f47',null);
  path(pts,ink.side,ink.outline,Math.min(.033,.138*r));
  for(let i=0;i<pts.length;i++){
   const j=(i+1)%pts.length;
   const d=((pts[i][0]+pts[j][0]-2*x)*sunX+(pts[i][1]+pts[j][1]-2*y)*sunY)/r;
   path([pts[i],pts[j],cap[j],cap[i]],d>1.55?ink.toe:d>.17?ink.side:d< -1.4?ink.glint:color,null);
  }
  path(cap,color,'#fff4c64f',Math.min(.021,.12*r));
  if(r*z<8)return;
  const a=pts[1],b=cap[1],d=cap[3],m=[x+.14*r,y-.11*r];
  path([a,b,m,d],null,ink.outline+'99',.015);
  if(r*z>19){
   for(let j=0;j<19;j++){
    const d=r*(.08+.38*((j*7)%19)/19),a=j*2.4;
    circle(x+d*Math.cos(a),y+d*Math.sin(a),(.006+j%5*.004)*r,j%3?'#75614450':'#fffce775',null);
   }
  }
  path([b,m,[x-.14*r,y+.29*r]],null,'#fff9e7b0',.018);
  path([cap.at(-2),cap.at(-1),m],ink.glint+'40',null);
  if(v===2&&r*z>10)lichen(x-r*.13,y-r*.1,r*.42,f);
 }
 function slab([t,drop,poly,...breaks],i){
  if(density<t)return;
  const face=ink.faces[(i+1)%4],pts=poly.map(([x,y])=>[x,y*(v===1?.87:1)+x*(v===1?.08:v===2?.043:0)]);
  const foot=offset(pts,drop*.66);
  if(z>=4)path(offset(pts,drop*1.12),'#4e331d40',null);
  path(foot,ink.side,ink.outline,.035);
  if(z>=4)for(let j=0;j<pts.length;j++){
   const b=(j+1)%pts.length,[x,y]=pts[j],dx=pts[b][0]-x,dy=pts[b][1]-y;
   const value=(sunX*dy-sunY*dx)/Math.hypot(dx,dy);
   if(value<0)continue;
   path([pts[j],foot[j],foot[b],pts[b]],value>1.16?ink.toe:ink.side,'#563e303d',.014);
  }
  path(pts,face,ink.outline,.026);
  if(z<3.35)return;
  c.save();c.clip();
  path(offset(pts,.035),null,ink.glint+'bc',.025);
  if(z>8){
   // Short directional striations in the grain of the rock.
   for(let j=0;j<29;j++){
    const x=(j*157%29)/29*5.98-2.99,y=((j*131+i*7)%29)/29*2.94-1.47;
    const d=.09+.17*((j*13)%7);
    path([[x,y],[x+.32*d,y-.092*d],[x+d,y-.31*d],[x+.53*d,y-.123*d]],j%2?'#fff7cf35':ink.grain+'26',null);
    if(z>17)circle(x,y,.008+(j%4)*.004,j%3?ink.grain+'54':'#fffbde88',null);
   }
  }
  for(const line of breaks){
   const seam=line.map(([x,y])=>[x,y*(v===1?.87:1)+x*(v===1?.08:v===2?.043:0)]);
   path(offset(seam,.023),null,ink.glint+'bf',.019);
   path(seam,null,ink.outline+'ba',.016);
  }
  if(z>17){
   const [x0,y0]=pts[1],[x1,y1]=pts[Math.floor(pts.length*.6)];
   const dx=x1-x0,dy=y1-y0;
   for(let j=0;j<63;j++){
    const x=x0+(j*721%97)/97*dx,y=y0+(j*131%79)/79*dy;
    const d=.011+(j%4)*.007;
    path([[x-d,y+d*.15],[x,y-d*.51],[x+d,y-d*.23],[x-.4*d,y+d*.47]],j%3?'#fff6cb66':ink.grain+'49',null);
   }
  }
  if(i===4){
   path([[-2.88,.51],[-2.51,.53],[-2.43,.48],[-2.34,.45]],null,ink.outline+'9c',.014);
   path([[-1.2,-1.2],[-1.22,-1.02],[-1.33,-.92],[-1.33,-.8]],null,ink.outline+'9c',.013);
   const seam=breaks[1].map(([x,y])=>[x,y*(v===1?.87:1)+x*(v===1?.08:v===2?.043:0)]);
   path([...seam,[.72,1.1],[2.1,.22],[2,-.67]],ink.grain+'1f',null);
   if(z>6){
    for(const [x,y,s] of [[-1.06,-.68,.16],[-.38,-.56,.17],[-2.42,.16,.098],[.94,-.88,.16],[.23,.04,.21]])lichen(x,y,v===2?s*1.57:s,i);
   }
  }else if(v===2&&z>6){
   const center=pts.reduce((a,p)=>[a[0]+p[0]/pts.length,a[1]+p[1]/pts.length],[0,0]);
   lichen(center[0],center[1],.28,i);
  }
  c.restore();
 }
 if(k==='rockfall'){
  for(const stone of alpineDebris.fall[v])if(stone.t<=density)fragment(stone);
 }else{
  for(let i=0;i<alpineSeams.length;i++)slab(alpineSeams[i],i);
  for(const stone of alpineDebris.chips)if(stone.t<=density)fragment(stone);
 }
}
