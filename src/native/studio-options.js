// Keys are the displayed choice, scoped to a control where names overlap.
// Live choices (sites, packs, districts) are described from the current option.
const nwChoiceMeanings={
 'Terrain and water':'Builds the landscape without settlements or roads.',
 'Planned regions':'Reserves settlement sites without adding streets or buildings.',
 'Regional roads':'Connects planned sites with roads, ramps and bridges where feasible.',
 'Districts and streets':'Adds street networks inside the planned regions.',
 Parcels:'Divides accessible street frontage into building lots.',
 'Buildings and rural homes':'Populates lots and adds homes outside settlement centers.',
 Random:'The land seed selects plains, hills, mountains, plateaus or mixed terrain.',
 Plains:'Mostly level ground with shallow rises and dips.',
 'Rolling hills':'Frequent low rises divide the land into smaller level areas.',
 Mountains:'Chains of high peaks separate the lower valleys.',
 Plateaus:'Broad, level uplands end in steep edges.',
 Flat:'The entire map starts at one elevation.',
 'Branching valleys':'Side valleys connect to a larger central lowland.',
 'Forked canyons':'Narrow, steep cuts branch through higher ground.',
 'Irregular basins':'Uneven depressions create sheltered lowlands.',
 'Asymmetric ridges':'Off-center crests leave different amounts of land on either side.',
 'Living frontier':'Combines a branching ridge with irregular hills and low ground.',
 'Alpine divide':'A high mountain spine divides drainage between slopes.',
 'Wooded watershed':'Lower ridges create sheltered, moist valleys suited to woodland.',
 'Fjord highlands':'Steep ridges frame long coastal inlets where water is present.',
 Low:'Smaller height differences between terrain levels.',
 High:'Larger height differences between terrain levels.',
 'Exact counts':'Each enabled water feature has a separate target. Space and slope can limit the result.',
 'Random · Arid':'Requests no new water features.',
 'Random · Sparse':'Targets about a third of the usual water features.',
 'Random · Moderate':'Scales river, lake and coast targets to map size.',
 'Random · Wet':'Targets twice the usual number of water features.',
 'Random · Flooded':'Targets four times the usual number of water features.',
 'Natural bays':'An uneven coastline with shallow bays.',
 Peninsulas:'Long fingers of land project into the sea.',
 'Offshore islands':'Separate islands sit beyond the mainland shore.',
 Archipelago:'Groups of small islands break up the coastline.',
 'Living civilization':'Generates local streets and properties with distinct settlement identities.',
 'Saved profile':'Uses the settlement settings embedded in this World preset.',
 'Original World recipe':'Preserves the older settlement layout without a settlement profile.',
 'Existing architecture':'Keeps the original building rules for this plan.',
 'Design properties':'Applies a shared set of building and roof preferences.',
 'District charter':'Gives each district its own architectural preferences.',
 Merchant:'Favors shops, trading houses and commercial properties.',
 Outskirts:'Favors simpler properties at the edge of town.',
 Noble:'Favors large residences and wealthy estates.',
 Artisan:'Favors workshops and craft properties.',
 Residential:'Favors homes and domestic buildings.',
 'Simple hall':'One rectangular building without projecting wings.',
 'L · side wing':'A perpendicular wing shelters one side of a yard.',
 'T · rear wing':'A central rear extension meets a wider front hall.',
 'U · open court':'Two wings frame a courtyard open on one side.',
 'H · linked halls':'A central passage joins two parallel halls.',
 'Z · offset wings':'Opposite wings project in different directions.',
 'E · three wings':'Three parallel wings form two open recesses.',
 Cruciform:'Two intersecting wings form a cross.',
 'Enclosed courtyard':'A continuous building surrounds an open central court.',
 'Double courtyard':'Two enclosed outdoor spaces share a dividing wing.',
 'Stepped house':'Successive wall offsets create a stair-step outline.',
 'Side annex':'A smaller room projects from one side of the main building.',
 'Gallery court':'A narrow gallery wraps around an open court.',
 'Projecting entrance':'A raised section of the footprint extends beyond the front wall.',
 'Unequal wings':'Different wing lengths create an asymmetric plan.',
 'Corner return':'A short wing turns around the corner of the main hall.',
 'Octagonal pavilion':'Eight sides give the building a compact, rounded outline.',
 'Angled rear bays':'Slanted rear extensions break up the back wall.',
 'District mix':'Local district character determines the mix of trades.',
 Blacksmith:'Favors a forge with room for metalwork and service buildings.',
 Inn:'Favors guest accommodation with a service yard.',
 Farmstead:'Groups a rural home with agricultural outbuildings.',
 'Noble estate':'Favors a large main residence with supporting buildings.',
 'Religious house':'Groups worship and residential spaces on one property.',
 'Hill keep':'Favors a fortified residence on elevated ground.',
 Cloister:'Groups buildings around a sheltered religious courtyard.',
 'Trade preference':'The property’s trade determines the preferred yard arrangement.',
 'L · side yard':'Perpendicular buildings shelter a yard on two sides.',
 'Open yard':'Leaves one or more sides of the work yard open.',
 'Enclosed court':'Buildings surround a central outdoor work area.',
 'I · first wing':'Adds an initial extension to the main property.',
 'II · service yard':'Adds working space and supporting structures.',
 'III · mature property':'Allows the most developed compound with additional wings.',
 Tile:'Uses a tiled roof finish.',Slate:'Uses a dark, fine-grained roof finish.',
 Stone:'Uses a heavy masonry roof finish.',Thatch:'Uses a straw or reed roof finish.',
 Gabled:'Two pitched faces meet along a ridge with vertical end walls.',
 Hipped:'The roof slopes down toward every exterior wall.',
 Relief:'Shading highlights the shape of slopes and cliffs.',
 Elevation:'Colors separate terrain by height.',
 Cartographic:'Emphasizes map features, land cover and settlement detail.',
 Balanced:'Ranks sites by a combination of usable land and access.',
 Waterfront:'Favors locations close to the water’s edge.',
 'High ground':'Ranks elevated sites ahead of lowland sites.',
 'Open space':'Favors large uninterrupted stretches of buildable land.',
 'Whole region':'Shows the entire region and its default settlement density.',
 'Terrain mix':'Local terrain influences which estates fit.',
 'Courtyard inn':'Guest buildings surround a central yard.',
 Chapel:'A small place of worship anchors the property.',
 'Trading hall':'A large commercial hall anchors the property.',
 Smithy:'A forge and working yard anchor the property.',
 Classic:'Uses the original estate layouts.',
 'The Great Estates':'Adds specialized grounds and supporting structures for each estate type.'
};

export function nwOptionMeaning(field,option){
 if(!option)return '';
 const id=field.id,text=option.text;
 if(id==='earth-road-type')return {
  custom:'Keeps the current width for manual adjustment.',
  lane:'Sets a narrow 3 m road for compact lanes.',
  street:'Sets a 6 m street for ordinary traffic.',
  avenue:'Sets a broad 10 m road that needs extra clearance.',
  ramp:'Connects adjacent elevations with a road grade of up to 25%.',
  footRamp:'Allows a steeper pedestrian connection with a grade of up to 50%.'
 }[option.value];
 if(id==='earth-local-type')return {
  auto:'Uses the world’s district and landmark preferences.',
  hamlet:'Favors farmsteads and homes without a civic landmark.',
  village:'Mixes farms and homes with a temple where space permits.',
  town:'Favors workshops and commerce around a market hall.',
  city:'Favors merchants and noble properties with a town hall.'
 }[option.value];
 if(text==='Global trade')return 'Inherits the trade preference shared by all districts.';
 if(text.startsWith('Pack · '))return 'Uses the imported '+text.slice(7)+' footprint where it fits the property.';
 if(text.startsWith('District · '))return 'Uses the building preferences from the imported '+text.slice(11)+' district.';
 if(id==='earth-grove')return option.value?'Isolates '+text+' for a local reroll while preserving other groves.':'Leaves individual groves unselected.';
 if(id==='earth-contour')return option.value?'Highlights '+text+' for inspection or protection from road grading.':'Highlights contours altered by road grading.';
 if(id==='earth-focus'&&option.value!=='0')return 'Focuses on '+text+' and its own density override.';
 if(text==='Custom')return id==='earth-size'?'Width and height are independent measurements in meters.':'The current values differ from the standard presets.';
 if(id==='earth-size'||id==='basic-size')return 'Sets the map extent to '+(id==='earth-size'?['720 × 560','1,200 × 960','2,000 × 1,600']:['380 × 700','460 × 840','780 × 1,320'])[option.index]+' meters.';
 if(text==='Medium')return 'Uses the standard height difference between terrain levels.';
 if(text==='Moderate')return id==='basic-water'?'A 14 m river, a medium outlet lake where present and two mountain sources.':'Combines medium mountain density with moderately uneven slopes.';
 if(text==='Off')return id==='earth-survey'?'Hides site rankings from the preview.':'Plans growth without designated neighborhood centers.';
 if(text==='Mixed')return id==='earth-form'?'Combines mountains, hills, plateaus and basins.':id==='mode'?'Allows a blend of district types.':'Varies building outlines across properties.';
 if(text==='Automatic'||text==='Auto'){
  if(id==='earth-town-mode')return 'Adapts the settlement profile to each site’s terrain.';
  if(id.endsWith('material'))return 'The building design determines its roof finish.';
  if(id.endsWith('profile'))return 'The building design determines the direction and shape of its roof slopes.';
  return 'The generator picks a footprint suited to the district and available lot.';
 }
 if(id.endsWith('-trade')&&text==='Merchant')return 'Favors a trading property with space for goods.';
 return nwChoiceMeanings[text]||'Sets '+(field.labels?.[0]?.firstChild?.textContent||'the preview')+' to '+text+'.';
}

// Native option lists live outside the page in several browsers. Keep the
// select as the form value and show a Studio listbox for pointer and key input.
export function nwStudioOptions({root,shell,make,hide}){
 const list=make(shell,'div','studio-options');
 list.hidden=true;list.tabIndex=-1;list.setAttribute('role','listbox');
 const note=make(shell,'div','studio-meaning');
 note.hidden=true;note.setAttribute('role','tooltip');
 let owner,index,search='',stamp=0;
 function close(focus=false){
  if(!owner)return;
  const old=owner;owner=null;hide();
  old.removeAttribute('aria-expanded');old.removeAttribute('aria-controls');
  list.hidden=note.hidden=true;list.replaceChildren();list.removeAttribute('aria-activedescendant');
  if(focus){old.focus({preventScroll:true});hide();}
 }
 function describe(){
  const row=list.children[index];
  if(!row)return;
  const box=row.getBoundingClientRect(),bounds=shell.getBoundingClientRect(),panel=list.getBoundingClientRect();
  if(box.bottom<=panel.top||box.top>=panel.bottom){note.hidden=true;return;}
  note.textContent=nwOptionMeaning(owner,owner.options[index]);
  note.hidden=false;
  const right=panel.right-bounds.left+8,left=panel.left-bounds.left-note.offsetWidth-8;
  const side=right+note.offsetWidth<bounds.width?right:left;
  note.style.left=Math.max(5,side)+'px';
  const y=side<0?(panel.bottom+note.offsetHeight<bounds.bottom?panel.bottom+4:panel.top-note.offsetHeight-4):box.top;
  note.style.top=Math.max(4,Math.min(y-bounds.top,bounds.height-note.offsetHeight-4))+'px';
 }
 function mark(i,scroll=true){
  if(!list.children[i])return;
  list.children[index]?.classList.remove('active');index=i;
  const row=list.children[i];row.classList.add('active');
  list.setAttribute('aria-activedescendant',row.id);
  if(scroll){
   if(row.offsetTop<list.scrollTop)list.scrollTop=row.offsetTop;
   else if(row.offsetTop+row.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=row.offsetTop+row.offsetHeight-list.clientHeight;
  }
  describe();
 }
 function commit(i){
  const field=owner,opt=field?.options[i];
  if(!opt||opt.disabled||field.disabled)return;
  close(true);
  if(field.selectedIndex===i)return;
  field.selectedIndex=i;
  for(const type of ['input','change'])field.dispatchEvent(new Event(type,{bubbles:true}));
 }
 function open(field){
  if(field.disabled||!field.length)return;
  close();hide();owner=field;search='';index=-1;
  list.setAttribute('aria-label',field.getAttribute('aria-label')||field.labels?.[0]?.firstChild?.textContent||'Choices');
  field.setAttribute('aria-expanded','true');field.setAttribute('aria-controls',list.id);
  for(const opt of field.options){
   const row=make(list,'div','studio-choice-'+opt.index,opt.text);
   row.setAttribute('role','option');row.setAttribute('aria-selected',String(opt.selected));
   row.setAttribute('aria-description',nwOptionMeaning(field,opt));
   if(opt.disabled)row.setAttribute('aria-disabled','true');
   row.onpointerenter=()=>mark(opt.index,false);
   row.onclick=()=>commit(opt.index);
  }
  const r=field.getBoundingClientRect(),b=shell.getBoundingClientRect();
  const above=r.top-b.top,below=b.bottom-r.bottom,up=below<250&&above>below;
  list.style.maxHeight=Math.min(350,Math.max(90,(up?above:below)-12))+'px';
  list.style.width=Math.min(b.width-12,Math.max(235,r.width))+'px';
  list.hidden=false;
  list.style.left=Math.max(5,Math.min(r.left-b.left,b.width-list.offsetWidth-6))+'px';
  list.style.top=(up?above-list.offsetHeight-4:r.bottom-b.top+4)+'px';
  list.focus({preventScroll:true});mark(Math.max(0,field.selectedIndex));
 }
 root.addEventListener('pointerdown',e=>{
  if(owner===e.target){e.preventDefault();return;}
  if(owner&&!list.contains(e.target))close();
  if(e.target.tagName==='SELECT'&&e.button===0&&!e.target.disabled){
   e.preventDefault();e.target.focus({preventScroll:true});
  }
 },true);
 root.addEventListener('click',e=>{
  if(e.target.tagName==='SELECT'){e.preventDefault();if(owner===e.target)close(true);else open(e.target);}
 },true);
 root.addEventListener('keydown',e=>{
  if(!owner){
   if(e.target.tagName!=='SELECT'||!['ArrowDown','ArrowUp','Enter',' ','F4'].includes(e.key))return;
   e.preventDefault();e.stopImmediatePropagation();open(e.target);return;
  }
  const key=e.key;
  if(key==='Tab'){close(true);return;}
  if(e.ctrlKey||e.metaKey)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(key==='Escape')return close(true);
  if(key==='Enter'||key===' ')return commit(index);
  if(key==='Home'||key==='End')return mark(key==='Home'?0:owner.length-1);
  if(key==='ArrowDown'||key==='ArrowUp')return mark(index+(key==='ArrowDown'?1:-1));
  if(key.length===1){
   const now=Date.now();search=(now-stamp<800?search:'')+key.toLowerCase();stamp=now;
   mark([...owner.options].findIndex(o=>o.text.toLowerCase().startsWith(search)));
  }
 },true);
 list.onscroll=()=>{if(owner)describe();};
 list.onfocusout=e=>{if(owner&&!list.contains(e.relatedTarget))close();};
 root.addEventListener('scroll',e=>{if(owner&&e.target!==list)close();},true);
 const observer=new ResizeObserver(()=>{if(owner)close();});
 observer.observe(shell);
 return ()=>close();
}
