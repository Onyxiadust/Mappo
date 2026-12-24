// art · garden


export const gardenSizes={apple:[3.15,3.15],pear:[2.95,2.95],cherry:[3.4,3.4],spruce:[3.6,3.6],birch:[3.1,3.1],hazel:[1.72,1.72],raised:[2.4,1.28],herb:[.78,.78],rain:[1,1]};

export const blooms=['lavender','daisy','rose'];

export const gardenCache=new Map();

export function gardenSprite(k,v){
 const key=k+v;
 if(gardenCache.has(key))return gardenCache.get(key);
 const tile=typeof OffscreenCanvas==='function'?new OffscreenCanvas(320,320):document.createElement('canvas');
 tile.width=tile.height=320;
 const c=tile.getContext('2d'),tau=Math.PI*2;
 c.translate(160,160);c.scale(128,128);c.lineJoin='round';
 let seed=21091+v*2317+k.charCodeAt(0)*731;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const ink='#483526',leaf='#324226';
 function fill(col,edge,w=.028){c.fillStyle=col;c.fill();if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}}
 function dot(x,y,r,col,edge,w){c.beginPath();c.arc(x,y,r,0,tau);fill(col,edge,w)}
 function box(x,y,w,h,col,edge){c.beginPath();c.rect(x,y,w,h);fill(col,edge)}
 function oval(x,y,a,b,t,col,edge,w){c.beginPath();c.ellipse(x,y,a,b,t,0,tau);fill(col,edge,w)}
 function rosette(x,y,r,n,col,inner){
  for(let i=0;i<n;i++){
   const a=i*tau/n;
   oval(x+Math.cos(a)*r*.52,y+Math.sin(a)*r*.52,r*.51,r*.29,a,col,leaf,.014);
  }
  dot(x,y,r*.38,inner);
 }
 if(k==='rain'||k==='herb'){
  const wood=k==='rain';
  dot(0,0,.98,wood?'#996038':'#ac5032',ink,.05);
  if(wood)for(let j=0;j<18;j++){
   const a=j*tau/18;oval(.835*Math.cos(a),.835*Math.sin(a),.136,.018,a,ink);
  }
  dot(-.02,-.025,.83,wood?'#c39057':'#ed9460',ink);
  dot(0,0,.74,wood?['#526b71','#42697a','#34596b'][v]:'#503322',ink,.04);
  if(wood){
   oval(.075,.105,.615,.57,.3,['#779698','#618e99','#497787'][v]);
   for(let j=0;j<=v;j++)oval(-.24+j*.17,.02+j*.14,.19,.023,-.16,'#adc7bf');
  }else{
   rosette(0,0,.94,[7,9,14][v],['#738444','#658a48','#497352'][v],'#b0bb57');
   rosette(-.1,-.1,.6,7,'#92a84c','#d1d680');
  }
 }else if(k==='raised'){
  box(-.99,-.52,1.98,1.04,'#b68045',ink);
  box(-.92,-.45,1.84,.9,'#543726',ink);
  for(let j=0;j<195;j++)dot(rand()*1.78-.89,rand()*.82-.41,.006+rand()*.014,j%2?'#795039':'#3f2b22');
  for(const x of [-.93,.93])for(const y of [-.46,.46])box(x-.054,y-.055,.108,.11,'#e2b477',ink);
  for(let i=0;i<4;i++)for(const y of [-.205,.205]){
   const x=(i-1.5)*.43;
   rosette(x,y,[.109,.177,.19][v],v?7:3,['#8aa743','#67842c','#955162'][v],['#c2d966','#afc756','#dda58d'][v]);
   if(v)rosette(x-.026,y-.03,.101,5,v===1?'#98b04c':'#bb6872','#dfc880');
  }
 }else if(k==='spruce'){
  for(let j=0;j<5;j++){
   const r=[.96,.78,.58,.4,.23][j];
   for(let i=0;i<11;i++){
    c.save();c.rotate(i*tau/11+j*.81+v*.39);
    const len=r*(.86+rand()*.15);
    c.beginPath();c.moveTo(0,0);
    for(const side of [-1,1]){
     for(let m=0;m<4;m++){
      const t=side<0?m:3-m;
      c.lineTo(len*(.29+.15*t),side*r*(.23-.035*t));
      c.lineTo(len*(.39+.15*t),side*r*(.16-.035*t));
     }
     if(side<0)c.lineTo(len,0);
    }
    c.closePath();fill(['#244640','#336059','#447669','#599380','#82aa8e'][j],'#203f37',.015);
    oval(len*.55,0,len*.35,.018,0,'#9dc7a977');c.restore();
   }
  }
 }else{
  const palette=({apple:['#354525','#546629','#748639','#90a744','#bac666'],pear:['#394522','#606f2d','#829337','#a6ac4b','#c6ca6e'],cherry:['#704447','#aa6466','#d88889','#f4adab','#ffdbca'],birch:['#46502a','#788136','#97a849','#b2c456','#d0d778'],hazel:['#374823','#56672d','#798638','#9da54a','#bbb961']})[k]||['#324124','#52602e','#677d39','#849343','#a4ac5b'];
  const clusters=[[0,0,.77]];
  for(let j=0;j<13;j++){
   const t=j*tau/13,d=.59+rand()*.085;
   clusters.push([Math.cos(t)*d,Math.sin(t)*d,.225+rand()*.108]);
  }
  for(const [x,y,r] of clusters)dot(x,y,r+.012,palette[0],leaf,.023);
  for(const [x,y,r] of clusters)dot(x,y,r,palette[1]);
  for(let i=0;i<360;i++){
   const t=rand()*tau,d=Math.sqrt(rand())*.91,x=d*Math.cos(t),y=d*Math.sin(t);
   const b=Math.max(0,Math.min(4,Math.floor(2.8-1.35*d*d-x-y+rand()*2-1)));
   const r=.038+rand()*.091;
   oval(x,y,r,r*.74,t,palette[b],i%5?null:'#372c192e',.009);
   if(i%3===0)dot(x-.018,y-.015,r*.36,palette[Math.min(4,b+1)]);
  }
  if(k==='apple'||k==='pear')for(let j=0;j<5+v*3;j++){
   const a=j*2.4+v,r=.27+.49*rand(),x=r*Math.cos(a),y=r*Math.sin(a);
   oval(x,y,.052,k==='pear'?.073:.055,.2,k==='pear'?'#e3bf49':'#c74b31',ink,.014);
   dot(x-.013,y-.019,.017,'#ffe7aa');
  }
  if(blooms.includes(k))for(let j=0;j<(k==='lavender'?16:8)+v*3;j++){
   const a=j*2.4,d=.75*Math.sqrt(rand()),x=d*Math.cos(a),y=d*Math.sin(a);
   if(k==='lavender'){
    const t=rand()-.5;
    oval(x,y,.066,.24,t,'#58417b',leaf,.015);
    for(let n=-2;n<=2;n++)dot(x-n*.069*Math.sin(t),y+n*.069*Math.cos(t),.056,n%2?'#a089c6':'#8163a7');
   }else if(k==='rose'){
    dot(x,y,.165,'#9e4236',ink,.02);dot(x-.015,y-.027,.123,'#e07152');dot(x+.018,y,.068,'#bb4435');dot(x-.038,y-.068,.04,'#ffbd8d');
   }else rosette(x,y,.17,7,'#fff6dc','#e9ac35');
  }
 }
 gardenCache.set(key,tile);return tile;
}

export function gardenPaint(c,k,v,x,y,w,angle){
 const tile=gardenSprite(k,v),size=w*1.25;
 c.save();c.translate(x,y);c.rotate(angle);
 c.drawImage(tile,-size/2,-size/2,size,size);c.restore();
}

export function gardenObject(c,o,x,y,z){
 const {kind:k,variant:v=1,turn,size}=o.r,w=size*z,a=-turn*Math.PI/180;
 const d=w*(k==='raised'?.045:.14);
 c.save();c.translate(x+d,y+d);c.rotate(a);c.fillStyle='#412d2338';c.beginPath();
 if(k==='raised')c.rect(-w*.49,-w*.26,w*.99,w*.53);else c.arc(0,0,w*.445,0,Math.PI*2);
 c.fill();c.restore();
 gardenPaint(c,k,v,x,y,w,a);
}
