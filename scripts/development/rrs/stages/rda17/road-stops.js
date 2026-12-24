// The dusty apron is derived from a complete watering stop, never serialized.
// Its three functional pieces are separate, selectable records. A removed or
// displaced station releases the apron without changing any other object.
function roadsideStops(rows){
 const result=[];
 for(let i=0;i+2<rows.length;i++){
  const t=rows[i];
  if(t.kind!=='trough')continue;
  const h=rows[i+1],b=rows[i+2];
  if(h.kind!=='hitch'||b.kind!=='bench')continue;
  const a=h.turn*Math.PI/180,u=Math.cos(a),v=Math.sin(a);
  const x=h.x-.51*u+1.44*v,y=h.y-.51*v-1.44*u;
  if(Math.hypot(t.x-x+2.9*u+.04*v,t.y-y+2.9*v-.04*u)>.8||
     Math.hypot(b.x-x-.53*u-1.04*v,b.y-y-.53*v+1.04*u)>.8)continue;
  result.push({x,y,turn:h.turn});
 }
 return result;
}
