// art · garden beds


export const gardenTiles=new Map();

export function drawParcelGarden(ctx,g,{width,height,camera}){
 const z=camera.zoom,x=width/2+(g.center.x-camera.x)*z,y=height/2-(g.center.y-camera.y)*z;
 const span=g.size+2,r=span*z/2;
 if(x+r<0||x-r>width||y+r<0||y-r>height||g.size*z<2)return;
 if(z<4){
  ctx.save();ctx.translate(x,y);ctx.scale(z,-z);
  if(g.style==='potager'){
   ctx.rotate(g.angle);ctx.fillStyle='#825d3a';ctx.fillRect(-g.size/2,-g.size/2,g.size,g.size);
   ctx.fillStyle='#849644';const t=g.size/4;
   for(const i of [-1,1])for(const j of [-1,1])ctx.fillRect(i*t-t*.72,j*t-t*.72,t*1.44,t*1.44);
  }else{
   ctx.beginPath();for(const p of g.path)ctx.lineTo(p.x-g.center.x,p.y-g.center.y);
   ctx.lineCap='round';ctx.lineWidth=.64;ctx.strokeStyle=g.style==='hedge'?'#56672e':'#99935e';ctx.stroke();
  }
  ctx.restore();return;
 }
 let tile=gardenTiles.get(g);
 if(!tile){
  const n=Math.ceil(span*(g.style==='potager'?90:62));
  tile=typeof OffscreenCanvas==='function'?new OffscreenCanvas(n,n):document.createElement('canvas');
  tile.width=tile.height=n;
  const c=tile.getContext('2d');
  c.translate(n/2,n/2);c.scale(n/span,-n/span);
  paintParcelGarden(c,g);
  if(gardenTiles.size>=36)gardenTiles.delete(gardenTiles.keys().next().value);
  gardenTiles.set(g,tile);
 }
 ctx.drawImage(tile,x-r,y-r,r*2,r*2);
}

export function paintParcelGarden(c,g){
 let seed=(g.seed+103)*1777;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const tau=Math.PI*2,pick=arr=>arr[Math.floor(rnd()*arr.length)];
 function leaf(x,y,w,h,a,color){
  c.beginPath();c.ellipse(x,y,w,h,a,0,tau);c.fillStyle=color;c.fill();
 }
 const dot=(x,y,r,color)=>leaf(x,y,r,r,0,color);
 function blossom(x,y,r,color){
  const phase=rnd()*tau;
  dot(x+.016,y-.02,r*1.06,'rgba(53,37,27,.65)');
  for(let k=0;k<5;k++){
   const a=phase+tau*k/5;
   dot(x+r*.53*Math.cos(a),y+r*.53*Math.sin(a),r*.49,color);
  }
  dot(x,y,r*.32,'#b4803a');
 }
 if(g.style==='potager'){
  c.rotate(g.angle);c.scale(g.size/4,g.size/4);
  const rotation=Math.floor(rnd()*4);
  const sx=Math.cos(g.angle)-Math.sin(g.angle),sy=-Math.sin(g.angle)-Math.cos(g.angle);
  function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function line(x,y,X,Y,color,w){
   c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.lineWidth=w;c.strokeStyle=color;c.stroke();
  }
  // Worn walking strips and pegged boards echo the warm timber roofs.
  box(-1.96,-1.96,3.92,3.92,'rgba(143,109,65,.22)');
  for(let i=0;i<160;i++)dot((rnd()-.5)*3.88,(rnd()-.5)*3.88,.008+rnd()*.02,'#ac936b');
  for(let k=0;k<4;k++){
   const style=(k+rotation)%4;
   c.save();c.translate(k%2?1.07:-1.07,k>1?1.07:-1.07);
   box(-.90+sx*.085,-.90+sy*.085,1.8,1.8,'rgba(63,45,28,.25)');
   box(-.91,-.91,1.82,1.82,'#523825');
   box(-.875,-.875,1.75,1.75,'#ab7947');
   box(-.81,-.81,1.62,1.62,'#533823');
   box(-.785+sx*.025,-.785+sy*.025,1.57,1.57,'#816049');
   for(let j=0;j<4;j++){
    c.rotate(tau/4);
    line(-.85,.87,.85,.87,'#d2a567',.018);
    for(let l=0;l<9;l++){
     const x=rnd()*1.45-.75,y=.82+rnd()*.039;
     line(x,y,x+.13,y,'#81542f',.012);
    }
    box(.78,.78,.14,.14,'#4e3221');box(.798,.798,.098,.098,'#c18d53');dot(.847,.847,.021,'#62452b');
   }
   for(let j=0;j<110;j++)dot((rnd()-.5)*1.49,(rnd()-.5)*1.49,.008+rnd()*.021,pick(['#aa8460','#634632','#71533f']));
   const count=style%2?3:2;
   for(let i=0;i<count;i++){
    const col=(i+.5)*1.5/count-.75;
    line(col,-.72,col,.72,'rgba(72,42,25,.29)',.20);
    for(let j=0;j<count;j++){
     const x=col+(rnd()-.5)*.064,y=(j+.5)*1.5/count-.75+(rnd()-.5)*.068;
     const rad=(count===2?.302:.19)*(.89+.16*rnd());
     const colors=[['#39452b','#566238','#848d4a','#b1ad66'],['#454a29','#5b723f','#819549','#aca968'],['#493337','#784c49','#986768','#b78d82'],['#35412d','#52633e','#758456','#999f66']][style];
     dot(x+rad*.24*sx,y+rad*.24*sy,rad,'rgba(48,30,19,.48)');
     const start=tau*rnd(),num=count===2?14:8;
     for(let l=0;l<num;l++){
      const a=start+l*2.4,dx=Math.cos(a),dy=Math.sin(a),r=rad*(1-l/num*.57);
      const X=x+r*dx*.55,Y=y+r*dy*.55,tilt=a+(count===2?1.37:.12),w=r*.55,h=r*(count===2?.43:.23);
      leaf(X,Y,w+.014,h+.014,tilt,colors[0]);
      leaf(X,Y,w,h,tilt,colors[dx*sx+dy*sy>.38?1:2]);
      line(X-w*.52*Math.cos(tilt),Y-w*.52*Math.sin(tilt),X+w*.6*Math.cos(tilt),Y+w*.6*Math.sin(tilt),colors[3],.013);
     }
     dot(x,y,rad*.21,style===1?'#c47c3e':colors[3]);
    }
   }
   c.restore();
  }
  return;
 }
 const hedge=g.style==='hedge',path=g.path.map(p=>({x:p.x-g.center.x,y:p.y-g.center.y}));
 c.lineCap='round';c.lineJoin='round';
 function stroke(w,color,dx,dy){
  c.beginPath();for(const p of path)c.lineTo(p.x+dx,p.y+dy);
  c.lineWidth=w;c.strokeStyle=color;c.stroke();
 }
 if(hedge){
  stroke(.70,'rgba(62,47,24,.22)',.19,-.19);stroke(.72,'#403a26',.024,-.034);
  stroke(.64,'#384521',0,0);stroke(.53,'#56662a',-.035,.035);stroke(.29,'#788836',-.08,.086);
 }else {stroke(.58,'rgba(66,46,30,.22)',.09,-.10);stroke(.46,'#655338',0,0);}
 const palette=pick([['#ead6a4','#bc9d9f','#92819d','#d7a64f'],['#ead9b2','#c97754','#d79944','#b86343'],['#e8d4a9','#c79456','#b3736c','#a09bb7']]);
 const flowers=[];
 for(let j=1;j<path.length;j++){
  const p=path[j-1],q=path[j];
  const span=hedge ? .30+.03*Math.sin(j*.8) : .28+.125*Math.sin(j*.82+g.seed);
  for(let k=0;k<32;k++){
   const a=rnd()*tau,r=span*Math.sqrt(rnd()),t=rnd();
   const x=p.x+(q.x-p.x)*t+r*Math.cos(a),y=p.y+(q.y-p.y)*t+r*Math.sin(a);
   const tone=hedge?['#384529','#506036','#687541','#838c53','#a5a062']:['#44482b','#5e6436','#707b44','#878d52','#a8a36c'];
   const light=Math.max(0,Math.min(4,Math.floor(rnd()*4.7+(Math.sin(a)-Math.cos(a))*.8)));
   const w=.05+rnd()*.061,h=.028+rnd()*.032,angle=rnd()*tau;
   leaf(x+.012,y-.018,w+.009,h+.012,angle,'rgba(48,40,23,.65)');
   leaf(x,y,w,h,angle,tone[light]);
  }
  if(hedge?(j%12===4&&rnd()<.72):j%2===1){
   const color=hedge?'#e4d6a8':pick(palette);
   for(let k=0;k<(hedge?3:6);k++){
    const a=rnd()*tau,d=rnd()*(hedge ? .13 : span*.84);
    flowers.push([p.x+d*Math.cos(a),p.y+d*Math.sin(a),(.055+rnd()*.062)*(hedge?.8:1),color]);
   }
  }
 }
 for(const f of flowers)blossom(...f);
}
