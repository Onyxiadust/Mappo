// habitat · paint
import {
  nwGroundHash,
} from "mappo:native";
import {
  placementTags,
} from "../../decorations/catalog/tags.js";
import {
  r19Pens,
} from "../settlement/brushes.js";
import {
  r20Field,
} from "./field.js";
import {
  r20Mark, r20Stain,
} from "./marks.js";
import {
  vergeDensity,
} from "../ground/settings.js";

export function r20Paint(c,plan,view,village,woods,amount,depths,timer=null){
 const pens=r19Pens(c,view),z=pens.z;
 if(z<=.55||!amount)return;
 const survey=timer?.begin('habitat-field');
 let field,priorInk,retired;
 try{
  // One foreground survey per document, even when the terrain renderer
  // swaps backing stores. Background tiles never displace that survey.
  const surveys=r20Paint.surveys??=new WeakMap(),owner=c.canvas?.ownerDocument??c;
  const previous=view.backgroundTile?null:surveys.get(owner);
  field=r20Field(plan,village?.land,woods,previous,timer);
  if(!view.backgroundTile&&previous?.tiles!==field.tiles){
   priorInk=previous?.ink;
   // Detach obsolete tile surfaces before reusing them. A matching
   // immutable row can still transfer its original ink below.
   if(priorInk){
    retired=[];
    const retained=new Set(Array.from(field.tiles.values(),t=>t.rows));
    for(const {rows} of previous.tiles.values())if(!retained.has(rows)){
     const prior=priorInk.get(rows);
     if(prior?.tile){priorInk.delete(rows);retired.push(prior.tile)}
    }
   }
   surveys.set(owner,{tiles:field.tiles,wide:field.wide,bins:field.bins,ink:field.ink??=new WeakMap()});
  }
 }finally{if(survey)timer.end(survey)}
 if(!field.bins.size&&!field.wide.length)return;
 const strength=amount/100,detail=vergeDensity/100;

 const blend=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
 const detailAlpha=blend((z-1.8)/4)*Math.min(1,strength*1.45);
 const fine=detail>0&&detailAlpha>0;
 const brush=strength*blend((z-.55)/1.32);
 if(!brush)return;
 const draw=[],base=c.globalAlpha;
 const key=[brush,detail,fine].join('/');
 const resolution=z*Math.abs(c.getTransform().a||1);
 const cache=field.ink??=new WeakMap();
 let work,hits=0,misses=0;
 function visit(i,j){
  const rows=field.tile(i,j,fine,view.backgroundTile,work);
  if(!rows)return;
  // Only identical sample arrays can cross a plan boundary. Move the
  // paint entry out of the previous owner before it can recycle the tile.
  // The same zoom, cliff, density and context checks still apply.
  let old=cache.get(rows);
  if(!old&&priorInk&&!work.transient){
   old=priorInk.get(rows);
   if(old){priorInk.delete(rows);cache.set(rows,old)}
  }
  // Cliff depths are culled per view. Never reuse the unprojected height
  // of an offscreen edge when it first becomes visible after a pan.
  if(old&&old.key===key&&(!old.rims||old.zoom===z&&old.rims.every(([id,d])=>depths.get(id)===d))&&
     !old.tile?.getContext('2d').isContextLost?.()){
   hits++;
   if(old.tile)c.drawImage(old.tile,i*32-8,j*32-8,48,48);
   if(old.sprites.length)draw.push(old.sprites);
   return;
  }
  // An incompatible foreground image belongs only to this key. Detach
  // before writing so a failed paint cannot publish a partial result.
  if(old&&!view.backgroundTile){
   cache.delete(rows);
   if(old.tile)work.spare=old.tile;
  }
  misses++;
  if(!work.spare&&retired?.length)work.spare=retired.pop();
  let stain=null,rims=null;
  const sprites=[];
  for(const q of rows){
   const {x,y,p,h,major,seed,angle,mix,rock,shore,water,tree,road,path,fork,yard,type}=q;
   if(!major&&!fine)continue;
   const access=Math.min(road,path);
   const nearTrees=blend(1-tree/14);
   const cliff=q.rim?.riseMm>0&&q.foot?blend(1-rock/(8+5*nearTrees)):0;
   const wet=shore?blend(1-water/((shore.wetland?11.6:shore.kind==='river'?7.5:8.4)*(.50+.94*p))):0;
   const farm=type==='farm';
   const home=blend(1-yard/(farm?13:10));
   const crossing=blend(1-fork/10);
   const clearing=Math.max(blend(1-road/8),crossing,blend(1-path/3.2));
   const woodsEdge=nearTrees*Math.max(cliff,wet,home,blend(1-road/14));
   if(q.rim)(rims??=new Map()).set(q.rim.id,depths.get(q.rim.id));
   const fall=(depths.get(q.rim?.id)??0)/z;
   const room=rock-(rock&&fall?Math.max(0,(.38*q.dx-q.dy)/rock)*fall:0)-.11;
   const gap=Math.min(room,access+.1,yard,water);
   if(room<.15)continue;
   if(major){
    const opacity=brush*(.46+.33*mix);
    function wash(ink,r,alpha){
     const span=Math.min(r,room,3.8+yard,1.48+path);
     if(span<.25||alpha<.006)return;
     (stain??=r20Stain(c,i,j,work)).dab(x,y,span,span*(.68+h*.3),angle,ink,opacity*alpha);
    }
    if(home)wash(farm?'hay':p>.38?'wild':'grass',5.4+2.3*mix,.68*home*(1-.76*clearing));
    if(woodsEdge)wash(p>.53?'moss':'edge',5.8+1.9*h,woodsEdge*.56);
    if(clearing)wash(h<.29?'sand':'dust',3.7+1.8*h,clearing*(.16+.57*nearTrees+.48*crossing));
    if(cliff)wash(p>.43?'stony':'gravel',6.7,cliff*(.88+.23*nearTrees));
    if(wet){
     wash(p>.34?'reedy':'moss',6.4+1.2*h,.82*wet);
     wash(p>.41?'marsh':'fen',3.6+1.37*p,wet*wet*.70);
    }
   }
   if(!fine||gap<.4||tree<.21)continue;
   let kind,tag,r,rate;
   // Wet and rocky ground win over meadow. A junction takes priority over
   // shrubs, ensuring the last visible layer at a crossing is low grass.
   if(wet>.14&&water<6.7&&access>1.24){
    const high=wet>.52&&p>.34;
    kind=high?(h>.42&&shore.wetland?'cattails':'rushes'):p>.54?'wildflowers':'tuft';
    tag=high?(shore.wetland?'wetland':shore.kind==='river'?'river':'freshwater'):'rural';
    r=high?1.34+1.12*mix:.72+mix*.69;rate=.04+.81*wet*(.21+p);
   }else if(cliff>.15&&access>.69){
    const exposed=rock<4.9&&p<.62;
    kind=exposed?(h<.5?'rockfall':'pebbles'):nearTrees>.07&&p>.56?'fern':'tuft';
    tag=exposed?'rocky':kind==='fern'?'woodland':'rural';
    r=exposed?1.24+mix*1.17:.72+mix*.89;rate=(.23+.61*nearTrees)*cliff+.05;
   }else if(nearTrees>.07&&(road<14||yard<11||rock<13||water<10)){
    const young=access>2.9+crossing*2.1&&tree<6.3&&p>.39&&yard>1.8;
    kind=young?'fern':p>.53?'wildflowers':'tuft';
    tag=young?'woodland':'verge';
    r=(young?1.0+mix*.86:.79+mix*.78)*(1-.53*clearing);
    rate=(.12+.46*nearTrees)*(.35+p)*(1-.81*clearing);
   }else if(home>.03||crossing>.1||wet>.035||road<6.3){
    kind=access<1.42?'pebbles':p>(farm?.57:.37)?'wildflowers':'tuft';
    tag=access<6.3?'verge':'rural';
    r=.74+mix*.82;
    rate=(.115+.40*home+.33*wet+.22*crossing)*(.29+1.43*p)*(1-.56*clearing);
   }else continue;
   // Group nearby eligible blooms into small, fixed world-space patches.
   // The residential band ends at 10 m. Other habitats keep their own mix.
   if(kind==='wildflowers'&&yard<10&&(type==='cottage'||type==='manor')&&
      nwGroundHash(631,Math.floor(x/4),Math.floor(y/4))>=.15)kind='tuft';
   const rule=placementTags[kind];
   if(!rule||rule.mode==='manual'||!rule.tags.includes(tag))continue;
   if(nwGroundHash(seed,515,862)>rate*detail)continue;
   r=Math.min(r,gap*1.04,tree+.54);

   sprites.push(x,y,r,kind,Math.floor(nwGroundHash(seed,111,53)*4)%4);
  }
  const recycled=work.spare;
  const tile=stain?.finish()??null;
  if(tile&&tile===recycled)timer?.count('habitatRecycled');
  // A background pass at a different scale must not replace the camera's
  // painted tile, even when both passes share the same distance samples.
  if(!work.transient&&(!view.backgroundTile||!old))cache.set(rows,{key,tile,sprites,zoom:z,rims:rims?[...rims]:null});
  if(tile){
   c.drawImage(tile,i*32-8,j*32-8,48,48);
   if(work.transient)work.spare=tile;
  }
  if(sprites.length)draw.push(sprites);
 }
 pens.enter();
 try{
  const x0=Math.floor((pens.x0-10)/32),y0=Math.floor((pens.y0-10)/32);
  const x1=Math.floor((pens.x1+10)/32),y1=Math.floor((pens.y1+10)/32);
  work=field.begin(x0,y0,x1,y1,fine,view.backgroundTile);
  const stain=timer?.begin('habitat-stain');
  try{for(let i=x0;i<=x1;i++)for(let j=y0;j<=y1;j++)visit(i,j)}
  finally{if(stain)timer.end(stain)}
  timer?.count('habitatColumns',work.columns);timer?.count('habitatColumnHits',work.hits);
  timer?.count('habitatColumnMisses',work.columns-work.hits);timer?.count('habitatRowReuse',work.rowReuse);
  timer?.count('habitatSparse',work.sparse);timer?.count('habitatSamples',work.samples);timer?.count('habitatRetained',work.retained);
  timer?.count('habitatHits',hits);timer?.count('habitatMisses',misses);
  c.globalAlpha=base*detailAlpha;
  c.scale(1,-1);
  // Within a pass the same plant and size share a source. Resolve its
  // context once, keeping the original stamp order and exact dimensions.
  const sources=new Map(),marks=timer?.begin('habitat-marks');
  try{for(const sprites of draw)for(let i=0;i<sprites.length;i+=5){
   const x=sprites[i],y=-sprites[i+1],r=sprites[i+2];
   if(r*z<1.6||!pens.near(x,-y,r))continue;
   const radius=r*resolution,kind=sprites[i+3],variant=sprites[i+4];
   const id=kind+variant+(radius<14?'s':radius<31?'m':'l');
   let source=sources.get(id);
   if(!source){source=r20Mark(c,kind,variant,radius);sources.set(id,source)}
   c.drawImage(source,x-r,y-r,2*r,2*r);
  }}finally{if(marks)timer.end(marks)}
 }finally{c.restore()}
}
