import {nwPropertySurvey} from './property-survey.js';
import {nwGeometryWorldPolygons} from './world-geometry.js';
import {nwCreateStructureMeter} from './world-structure.js';

export function nwShowPropertySurvey(doc,project,id,revision,select){
 const q=nwPropertySurvey(project,id,revision);
 const panel=doc.createElement('dialog');
 panel.id='nw-property-survey';
 panel.style.cssText='width:min(92vw,510px);box-sizing:border-box;padding:22px;border:none;border-radius:14px;background:#f9f7ed;color:#243e34;box-shadow:0 20px 80px #172d2766';
 // Keep application shortcuts out of the modal. Escape retains native behavior.
 panel.onkeydown=e=>e.stopPropagation();
 panel.onclose=()=>panel.remove();
 const add=(tag,text,parent=panel)=>{
  const e=doc.createElement(tag);e.textContent=text;parent.append(e);return e;
 };
 const action=(label,ids,parent)=>{
  const button=add('button',label,parent);
  button.style.cssText='padding:8px 12px;border:1px solid #acb9a9;border-radius:6px;background:#fffefa;color:#20473b;cursor:pointer';
  button.onclick=()=>{panel.close();if(ids)select(ids);};
  return button;
 };
 add('small','ROYAL ESTATES   /   PROPERTY SURVEY').style.letterSpacing='1.5px';
 const title=add('h2',q.status==='surveyed'?q.classification+' · '+q.area+' m²':'No unique property');
 title.id='nw-property-title';panel.setAttribute('aria-labelledby',title.id);
 if(q.status!=='surveyed'){
  add('p',q.status==='ambiguous'?'Several parcels contain this building. Select a parcel to inspect the overlap.':'No parcel contains the entire footprint. Select a nearby parcel to survey it.');
 }else{
  const entities=new Map(project.world.entities.map(e=>[e.id,e]));
  const land=entities.get(q.parcelId).geometry.polygons;
  const canvas=add('canvas','Property plan');
  canvas.width=900;canvas.height=510;canvas.style.cssText='width:100%;height:auto;display:block;border-radius:8px;background:#e7e8dd';
  const g=canvas.getContext('2d'),m=nwCreateStructureMeter();
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
  for(const p of land)for(const {x,y} of p.outer){
   x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
  }
  const scale=Math.min(840/(x1-x0),454/(y1-y0));
  g.translate(450,255);g.scale(scale,-scale);g.translate(-(x0+x1)/2,-(y0+y1)/2);
  function trace(points){
   g.moveTo(points[0].x,points[0].y);
   for(const p of points)g.lineTo(p.x,p.y);
  }
  function area(polys,color){
   g.beginPath();
   for(const poly of polys)for(const ring of [poly.outer,...poly.holes]){trace(ring);g.closePath();}
   g.fillStyle=color;g.fill('evenodd');g.lineWidth=2/scale;g.strokeStyle='#253e32';g.stroke();
  }
  area(land,'#fff6d8');
  const colors={front:'#77b1c4',side:'#cda557',rear:'#80a67a',unoriented:'#80a67a'};
  for(const p of q.cells){
   g.fillStyle=colors[p.zone];g.fillRect(p.x-q.step/2,p.y-q.step/2,q.step,q.step);
  }
  for(const c of q.corridors){
   g.beginPath();trace(c.points);g.lineWidth=c.radius*2;g.lineCap=g.lineJoin='round';
   g.strokeStyle=q.buildings.some(b=>b.pathId===c.id)?'#b85c32':'#9d998b';g.stroke();
  }
  for(const b of [...q.buildings,...q.excluded]){
   area(nwGeometryWorldPolygons(entities.get(b.id),m),b.reason?'#ca8a85':b.role==='principal'?'#244a43':'#547772');
  }
  add('p',q.open+' m² clear · '+q.clearSpan+' m largest clear square side');
  const legend=add('div','');legend.style.cssText='display:flex;gap:12px;flex-wrap:wrap';
  for(const [zone,value] of Object.entries(q.zones)){
   if(zone==='unoriented'?q.front:!q.front)continue;
   add('span',zone+' · '+value+' m²',legend).style.cssText='border-left:9px solid '+colors[zone]+';padding-left:5px';
  }
  add('p','Clear land is an estimate. Roads, bridge decks, access paths, water and a 0.5 m building margin are excluded. '+(q.front?'Orange marks bound paths.':'No bound path to orient the yards.')).style.fontSize='13px';
  if(q.excluded.length)add('p',q.excluded.length+' crossing or ambiguous buildings excluded from selection.').style.color='#873419';
  const list=add('div','');list.style.cssText='display:flex;gap:6px;flex-wrap:wrap;max-height:125px;overflow:auto;margin-bottom:12px';
  for(const b of q.buildings)action([entities.get(b.id).payload.label,b.role,b.area+' m²'].filter(Boolean).join(' · '),[b.id],list);
  if(!q.buildings.length)add('p','No uniquely contained buildings.',list);
  const all=action('Select property ('+q.selection.length+')',q.selection);
  all.id='nw-property-select';all.style.cssText+=';background:#20473b;color:white;margin-right:8px';
  if(q.buildings.length)action('Parcel',[q.parcelId]).style.marginRight='8px';
 }
 action('Close').autofocus=true;
 doc.body.append(panel);panel.showModal();
}
