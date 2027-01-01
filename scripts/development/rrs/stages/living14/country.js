// Render the countryside under the existing terrain, parcels and roads.
// All samples, including the grass and flower positions, use map metres.
const countryDefault=75;
let countryCoverage=countryDefault,syncCountry=()=>{};
const countryHelp='Changes meadow, soil and roadside texture across the map. Off restores the original ground. Objects stay in place.';
function readCountry(input,out){
 input.value=countryCoverage;
 out.textContent=countryCoverage?countryCoverage+'%':'Off';
 input.setAttribute('aria-valuetext',out.textContent);
}
const countryPaint=(()=>{
 const caches=new WeakMap();
 const sat=x=>x<0?0:x>1?1:x,smooth=t=>t*t*(3-2*t),mix=(a,b,t)=>a+(b-a)*t;
 function hash(x,y){let h=Math.imul(x,16379887)^Math.imul(y,2971215073);h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);return ((h^(h>>>16))>>>0)/4294967296}
 function noise(x,y,f){x=x/f+91.7;y=y/f+107.94;const X=Math.floor(x),Y=Math.floor(y),u=smooth(x-X),v=smooth(y-Y);return mix(mix(hash(X,Y),hash(X+1,Y),u),mix(hash(X,Y+1),hash(X+1,Y+1),u),v)}
 const colors=[
  ['b7945e','dac38e','e5d7ab','c6c796','a0b780','788e57'],
  ['b49751','dfc16d','d3cc79','afb768','93a758','728848'],
  ['c99358','ddb071','e1c588','d5c693','b6b47b','949960'],
  ['bc9658','d5b477','d2c486','b5b679','98a764','738a56']
 ].map(p=>p.map(c=>[0,2,4].map(i=>parseInt(c.slice(i,i+2),16))))
 function index(plan){
  const bins=new Map(),large=[];
  function segment(a,b,half,span,lot){
   const r=half+span+2;
   const x0=Math.floor((Math.min(a.x,b.x)-r)/128),x1=Math.floor((Math.max(a.x,b.x)+r)/128);
   const y0=Math.floor((Math.min(a.y,b.y)-r)/128),y1=Math.floor((Math.max(a.y,b.y)+r)/128);
   const s={a,b,half,span,lot};
   if((x1-x0+1)*(y1-y0+1)>128){large.push(s);return}
   for(let i=x0;i<=x1;i++)for(let j=y0;j<=y1;j++){
    const key=i+':'+j;if(!bins.has(key))bins.set(key,[]);bins.get(key).push(s)
   }
  }
  for(const road of plan.roads)for(let i=1;i<road.points.length;i++){
   const w=road.width??3;
   segment(road.points[i-1],road.points[i],w/2,Math.min(4,.95+w*.31),false);
  }
  for(const a of plan.areas)if(a.kind==='parcel'||a.kind==='building')for(const {outer} of a.polygons)
   for(let i=0;i<outer.length;i++)segment(outer[i],outer[(i+1)%outer.length],0,11,true);
  return {bins,large,tiles:new Map()}
 }
 function makeTile(ctx,cache,X,Y,size,res){
  const step=size/res,n=res+2,x0=X*size-step*.5,y0=(Y+1)*size+step*.5;
  const tile=typeof OffscreenCanvas==='function'?new OffscreenCanvas(n,n):ctx.canvas.ownerDocument.createElement('canvas');
  tile.width=tile.height=n;
  const c=tile.getContext('2d'),pic=c.createImageData(n,n),rgb=pic.data;
  const developed=new Float32Array(n*n),road=new Float32Array(n*n);
  const near=new Set(cache.large);
  for(let u=Math.floor((x0-1)/128);u<=Math.floor((x0+size+step+1)/128);u++)
   for(let v=Math.floor((y0-size-step-1)/128);v<=Math.floor((y0+1)/128);v++){
    const group=cache.bins.get(u+':'+v);if(group)for(const s of group)near.add(s)
   }
  for(const {a,b,span,half,lot} of near){
   const r=half+span,dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy||1,target=lot?developed:road;
   const l=Math.max(0,Math.ceil((Math.min(a.x,b.x)-r-x0)/step)),h=Math.min(n-1,Math.floor((Math.max(a.x,b.x)+r-x0)/step));
   const t=Math.max(0,Math.ceil((y0-Math.max(a.y,b.y)-r)/step)),end=Math.min(n-1,Math.floor((y0-Math.min(a.y,b.y)+r)/step));
   for(let j=t;j<=end;j++)for(let i=l;i<=h;i++){
    const k=j*n+i;if(target[k]===1)continue;
    const u=x0+i*step-a.x,v=y0-j*step-a.y,q=sat((dx*u+dy*v)/len);
    const f=sat((r-Math.sqrt((u-q*dx)**2+(v-q*dy)**2))/span);
    if(f>target[k])target[k]=f;
   }
  }
  const detail=size===64,marks=[];
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=x0+i*step,y=y0-j*step,k=j*n+i;
   const a=noise(x,y,20)-.5,b=noise(x+50,y,8)-.5,d=noise(x,y,2.6)-.5,f=noise(x,y,.83)-.5;
   const ripple=noise(x+5*b+1.2*d,y+4*a,37)-.5;
   const edge=smooth(sat(road[k]*(1+.4*f+.26*d))),lot=smooth(developed[k]);
   const wet=sat(.55+.86*ripple+.48*a+.32*b+.2*d+.11*f);
   const meadow=smooth(sat((wet-.43)*3.5))*(1-lot)*(1-edge);
   const dry=Math.max(edge,sat((.41-wet)*2.7)*(1-lot));
   const tone=sat((wet-.09-edge*.49)*1.23)*4.9999,l=tone|0,fract=smooth(tone-l);
   const grain=(hash(Math.floor(x*7),Math.floor(y*7))-.5)*12+f*6;
   for(let ch=0;ch<3;ch++){
    const value=p=>mix(p[l][ch],p[l+1][ch],fract);
    const prairie=mix(value(colors[3]),value(colors[1]),.73*meadow);
    rgb[4*k+ch]=mix(mix(prairie,value(colors[0]),lot),value(colors[2]),dry)+grain;
   }
   rgb[k*4+3]=202-40*lot;
   if(!detail||i===0||j===0||i>res||j>res)continue;
   const pick=hash(x*4+3801,y*4-6701),s=hash(x*4-57,y*4+274);
   if(pick<.042*meadow&&noise(x+18,y-20,4)>.61)marks.push(x,y,s,2);
   else if(edge>.35&&pick<.09)marks.push(x,y,s,3);
   else if(edge<.33&&pick<(.045+.1*meadow)*(1-.67*lot)&&b+d>-.18)marks.push(x,y,s,wet>.44?0:1);
  }
  c.putImageData(pic,0,0);
  return {tile,marks}
 }
 return function paint(ctx,plan,camera,w,h,amount){
  if(!amount||!ctx.drawImage||!(camera.zoom>0))return;
  let cache=caches.get(plan);if(!cache){cache=index(plan);caches.set(plan,cache)}
  const z=camera.zoom;
  let size=z>=4?64:z>=1?128:256;
  while(size*z<Math.max(w,h)/10)size*=2;
  const res=128,span=size*z;
  const ox=w/2-camera.x*z,oy=h/2+camera.y*z;
  const alpha=amount/100,detail=Math.min(1,Math.max(0,(z-4)/6)),visible=[];
  ctx.save();ctx.globalAlpha*=alpha;ctx.imageSmoothingEnabled=true;
  for(let X=Math.floor(-ox/span);X<Math.ceil((w-ox)/span);X++)
   for(let Y=Math.floor((oy-h)/span);Y<Math.ceil(oy/span);Y++){
    const key=size+':'+X+':'+Y;
    let chunk=cache.tiles.get(key);
    if(!chunk)chunk=makeTile(ctx,cache,X,Y,size,res);
    else cache.tiles.delete(key);
    cache.tiles.set(key,chunk);
    if(cache.tiles.size>160)cache.tiles.delete(cache.tiles.keys().next().value);
    // A padded texel on each side lets adjacent tiles share samples.
    const left=ox+X*span,top=oy-(Y+1)*span,x=Math.round(left),y=Math.round(top);
    const dw=Math.round(left+span)-x,dh=Math.round(top+span)-y;
    ctx.drawImage(chunk.tile,1+(x-left)*res/span,1+(y-top)*res/span,dw*res/span,dh*res/span,x,y,dw,dh);
    if(detail)visible.push(chunk.marks)
   }
  ctx.globalAlpha*=detail;ctx.lineCap='round';
  const petals=['#fff3c5','#f1bd47','#bd6942','#a899c6','#fff6d7'];
  for(const marks of visible)for(let i=0;i<marks.length;i+=4){
   const s=marks[i+2],kind=marks[i+3],x=ox+(marks[i]+(hash(marks[i]*4+91,marks[i+1]*4)-.5)*.48)*z,y=oy-(marks[i+1]+(hash(marks[i+1]*4-33,marks[i]*4)-.5)*.48)*z;
   if(x< -z||y< -z||x>w+z||y>h+z)continue;
   const r=(.07+s*.11)*z*(kind===2?1.25:1);
   if(kind<2){
    ctx.lineWidth=Math.max(.5,z*.061);ctx.strokeStyle=s>.58?'#ffefacaa':kind?'#90602a77':'#52642994';
    ctx.beginPath();for(let j=-1;j<2;j++){ctx.moveTo(x+j*r*.38,y);ctx.lineTo(x+(j+.32)*r,y-r*(1.25-j*s*.46))}ctx.stroke();
   }else{
    ctx.fillStyle=kind===2?'#46552488':'#774b2a66';ctx.beginPath();ctx.ellipse(x,y,r,r*.72,.5,0,7);ctx.fill();
    ctx.fillStyle=kind===2?petals[Math.floor(s*5)]:'#edd6a8b0';ctx.beginPath();ctx.arc(x-.22*r,y-.41*r,r*.68,0,7);ctx.fill()
   }
  }
  ctx.restore();
 }
})();
