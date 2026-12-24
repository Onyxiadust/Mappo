from pathlib import Path
import hashlib
root=Path('rv407e')
src=Path('MappoStudio-RV4-07D.html').read_text()
assert hashlib.sha256(src.encode()).hexdigest()==(root/'base.sha256').read_text().split()[0]
def edit(a,b):
 global src
 assert src.count(a)==1,a
 src=src.replace(a,b)
edit('  const detail=size===64,marks=[];', '''  // Grid-aligned noise shares lattice values all along a scanline.
  // Keep double precision and the original interpolation order.
  function layer(offset,f){
   const grid=new Float64Array(n),weight=new Float64Array(n);
   for(let i=0;i<n;i++){
    const x=(x0+i*step+offset)/f+91.7;
    grid[i]=Math.floor(x);weight[i]=smooth(x-grid[i]);
   }
   const row=new Float64Array(n);
   return y=>{
    const v=y/f+107.94,Y=Math.floor(v),fy=smooth(v-Y);
    let prev=NaN,p,q,r,s;
    for(let i=0;i<n;i++){
     const X=grid[i],u=weight[i];
     if(X!==prev){
      if(X===prev+1){p=q;r=s}
      else{p=hash(X,Y);r=hash(X,Y+1)}
      q=hash(X+1,Y);s=hash(X+1,Y+1);prev=X;
     }
     row[i]=mix(mix(p,q,u),mix(r,s,u),fy)-.5;
    }
    return row;
   };
  }
  const broad=layer(0,20),grass=layer(50,8),soil=layer(0,2.6),fine=layer(0,.83);
  const detail=size===64,marks=[];''')
edit('''  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=x0+i*step,y=y0-j*step,k=j*n+i;
   const a=noise(x,y,20)-.5,b=noise(x+50,y,8)-.5,d=noise(x,y,2.6)-.5,f=noise(x,y,.83)-.5;''','''  for(let j=0;j<n;j++){
   const y=y0-j*step,A=broad(y),B=grass(y),D=soil(y),F=fine(y);
   for(let i=0;i<n;i++){
   const x=x0+i*step,k=j*n+i;
   const a=A[i],b=B[i],d=D[i],f=F[i];''')
edit('  c.putImageData(pic,0,0);\n  return {tile,marks}', '  }\n  c.putImageData(pic,0,0);\n  return {tile,marks}')
edit('''   for(let ch=0;ch<3;ch++){
    const value=p=>mix(p[l][ch],p[l+1][ch],fract);
    const prairie=mix(value(colors[3]),value(colors[1]),.73*meadow);
    rgb[4*k+ch]=mix(mix(prairie,value(colors[0]),lot),value(colors[2]),dry)+grain;
   }''','''   const p=colors[3],q=colors[1],r=colors[0],sandy=colors[2];
   for(let ch=0;ch<3;ch++){
    let tint=mix(p[l][ch],p[l+1][ch],fract);
    if(meadow)tint=mix(tint,mix(q[l][ch],q[l+1][ch],fract),.73*meadow);
    if(lot)tint=mix(tint,mix(r[l][ch],r[l+1][ch],fract),lot);
    if(dry)tint=mix(tint,mix(sandy[l][ch],sandy[l+1][ch],fract),dry);
    rgb[4*k+ch]=tint+grain;
   }''')
edit(''' const l=Math.floor(left*a)-pad,t=Math.floor(top*d)-pad;
 const r=Math.ceil(right*a)+pad,u=Math.ceil(bottom*d)+pad;''',''' // Only the visible rim contributes to the contact shadow. Include
 // the existing pan gutter, blur halo and projected road openings.
 let l=Infinity,t=Infinity,r=-Infinity,u=-Infinity;''')
edit(' const path=toes?toes.flat():points;\n const alpha=ctx.globalAlpha;', ''' const path=toes?toes.flat():points;
 for(let i=0;i<path.length;i++){
  const p=path[i],q=path[(i+1)%path.length];
  const x0=Math.floor(Math.min(p.x,q.x)*a)-pad,x1=Math.ceil(Math.max(p.x,q.x)*a)+pad;
  const y0=Math.floor(Math.min(p.y,q.y)*d)-pad,y1=Math.ceil(Math.max(p.y,q.y)*d)+pad;
  if(x1< -128||x0>W+128||y1< -96||y0>H+96)continue;
  l=Math.min(l,x0);t=Math.min(t,y0);r=Math.max(r,x1);u=Math.max(u,y1);
 }
 if(l===Infinity)return true;
 const alpha=ctx.globalAlpha;''')
Path('MappoStudio-RV4-07E.html').write_text(src)
