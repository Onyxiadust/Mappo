// RT-04 · Landscapes use the same editable ground and water records as the editor.
import {nwConstructRiverBanks} from './engine/world-water.js';

export const NW_NATURAL_FORMS=Object.freeze({
 alpine:['Alpine lakes','An upland lake feeds a cascade and a lowland lake.'],
 catchment:['Basin river','A stream winds between ridges and drops into a sunken lake.'],
 estuary:['Coastal river','A high lake drains through a broad waterfront to the sea.'],
 fjord:['Cliff inlet','A narrow inlet separates high headlands with a lower shoreline.']
});

// Work in a local frame along the river. Map scale and rotation apply equally
// to rims, shorelines and banks. Only the descending reach crosses a rim.
export function nwNaturalOrder(p,makeBands){
 let seed=p.seed;
 function random(){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  return seed/4294967296;
 }
 const rough=p.roughness/100,noise=()=>rough*(2*random()-1);
 const sink=p.form==='catchment',inlet=p.form==='fjord',coast=inlet||p.form==='estuary';
 const angle=p.bearing*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle),scale=p.span/1000;
 const mm=v=>Math.round(v*1000)/1000||0;
 const point=([x,y])=>({x:mm((x*c-y*s)*scale),y:mm((x*s+y*c)*scale)});
 const bands=[],waters=[];
 function band(name,outer,parent,deltaMm,level){
  bands.push({name,outer:outer.map(point),parent,deltaMm,level});
  return bands.length-1;
 }
 function water(name,waterKind,outer){
  waters.push({name,waterKind,geometry:{kind:'area',z:0,polygons:[{outer:outer.map(point),holes:[]}]}});
 }
 // Shared radial samples keep every shelf and lake inside its support.
 // Leave a clear downstream sector for the channel through all the steps.
 const axis=24*noise(),center=sink?296:-296;
 function rim(x,y,rx,ry){
  const phase=random()*Math.PI*2;
  return Array.from({length:30},(_,i)=>{
   const a=(i+.5)*Math.PI/15;
   const r=1+.09*rough*Math.cos(3*a+phase)+.08*noise();
   return [x+rx*r*Math.cos(a),y+ry*r*Math.sin(a)];
  });
 }
 const shrink=(ring,x,y,f)=>ring.map(([u,v])=>[x+(u-x)*f,y+(v-y)*f]);
 const outer=rim(center,axis,176,202).filter(([x,y])=>
  (sink?x>center:x<center)||Math.abs(y-axis)>36);
 let parent=null,inner;
 for(let i=0;i<p.levels;i++){
  const t=i/(p.levels-1);
  inner=shrink(outer,center,axis,1-.57*t);
  parent=band((sink?'Basin ledge ':'Spring terrace ')+(i+1),inner,parent,(sink?-1:1)*p.rise*1000,i+1);
 }
 water(sink?'Basin lake':'Headwater lake','lake',shrink(inner,center,axis,p.pool/100));

 // Fit independent ridge systems between the stream and the survey edge.
 // Use one affine transform per family so all its child contours stay nested.
 function ridge(name,x0,y0,x1,y1,form){
  const local=makeBands({format:p.format,formatVersion:1,form,seed:Math.floor(random()*4294967296),
   name,span:1000,bearing:0,levels:Math.min(p.levels,4),roughness:p.roughness,rise:p.rise,peaks:2});
  const root=local[0].outer,xs=root.map(v=>v.x),ys=root.map(v=>v.y);
  const l=Math.min(...xs),r=Math.max(...xs),b=Math.min(...ys),t=Math.max(...ys),start=bands.length;
  for(const row of local){
   const ring=row.outer.map(v=>[x0+(v.x-l)/(r-l)*(x1-x0),y0+(v.y-b)/(t-b)*(y1-y0)]);
   band(name+' · '+row.name,ring,row.parent===null?null:start+row.parent,row.deltaMm,row.level);
  }
 }
 const phase=random()*Math.PI*2;
 // The coastal phase belongs to the land. Only the free channel bends
 // use the independent water stream. Legacy recipes retain their draws.
 let stream=Math.imul(p.waterSeed,0x9e3779b1);
 function waterRandom(){
  stream=(Math.imul(stream,1664525)+1013904223)>>>0;
  return stream/4294967296;
 }
 const independent=p.waterSeed!==undefined;
 const bend=independent?waterRandom()*Math.PI*2:phase;
 const meander=x=>axis+(26+24*rough)*Math.sin(x/73+bend)+11*(independent?rough*(2*waterRandom()-1):noise());
 let route;
 if(!coast){
  const left=sink?-490:-88,right=sink?88:490;
  ridge('North divide',left+18*random(),118,right-60*random(),256+34*noise(),'range');
  ridge('South divide',left+60*random(),-252+26*noise(),right-15*random(),-122,'ridge');
  if(sink){
   route=[[-494,meander(-494)],...[-432,-366,-308,-239,-171,-108,-47].map(x=>[x,meander(x)]),
    [26,axis],[center,axis]];
  }else{
   // Keep the full lake envelope between the two divides, including
   // the roughest shoreline. Their nearest edge is 118 units away.
   const end=meander(367)*.23;
   water('Lowland lake','lake',rim(367,end,97,78));
   route=[[center,axis],[-26,axis],...[40,97,160,216,281].map(x=>[x,meander(x)]),[367,end]];
  }
 }else{
  // The two headlands share the ocean's exact piecewise shoreline.
  // Positive setbacks leave unraised land between cliff and high water.
  const shore=Array.from({length:33},(_,i)=>{
   const y=(i-16)*19;
   const x=(inlet?74+288*Math.min(1,Math.abs(y)/184):262+38*Math.sin(y/89+phase))+noise()*20;
   return [x,y];
  });
  water('Open sea','ocean',[shore[0],[500,-304],[500,304],...shore.slice(1).reverse()]);
  for(const side of [-1,1]){
   const lo=side<0?1:20,hi=side<0?12:31;
   let base=null;
   const back=shore.map(()=>-61+19*noise());
   const taper=shore.map((row,i)=>Math.pow(Math.sin(Math.PI*(i-lo+1)/(hi-lo+2))**2,.26));
   const offset=shore.map(()=>noise());
   for(let k=0;k<Math.min(p.levels,4);k++){
    const edge=[],inland=[];
    for(let i=lo+k;i<=hi-k;i++){
     const [x,y]=shore[i];
     const front=x-p.beach*10,span=front-back[i];
     const reach=taper[i]*(1-.15*k);
     const center=back[i]+span*(.53+.05*offset[i]);
     edge.push([center+reach*(front-center),y]);inland.push([center-reach*(center-back[i]),y]);
    }
    base=band((side<0?'South':'North')+' headland '+(k+1),edge.concat(inland.reverse()),base,p.rise*1000,k+1);
   }
  }
  route=inlet?[[center,axis],[-30,axis],[30,axis/2+(independent?12*Math.sin(bend):0)],[160,0]]:
   [[center,axis],[-26,axis],[45,meander(45)*.55],[109,meander(109)*.55],[179,meander(179)*.55],[344,axis]];
 }
 // Round only the free reach. Keep the cliff crossing straight and both
 // endpoints anchored in their receiving waters or at the map edge.
 const smooth=[route[0]];
 for(let i=1;i<route.length-1;i++){
  const a=route[i];
  for(const b of [route[i-1],route[i+1]]){
   const f=Math.min(.25,14/Math.hypot(b[0]-a[0],b[1]-a[1]));
   smooth.push(a.map((v,j)=>v+(b[j]-v)*f));
  }
 }
 smooth.push(route.at(-1));
 const path=smooth.map(point),width=p.flow*scale;
 waters.push({name:'Falling river',waterKind:'river',geometry:nwConstructRiverBanks(path,width)});
 return {bands,waters,path,width};
}
