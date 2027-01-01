import {nwStudioOptions,nwOptionMeaning} from './studio-options.js';
// Keep help local to the dialog. Look up the current state on demand so
// imported presets, holds and preview changes do not leave stale hints.
const nwStudioHints={
 "studio-toggle":"Shows or hides the settings panel to change the preview area.",
 "studio-help-toggle":"Explains World generation and why some controls are unavailable.",
 "studio-help-close":"Closes the workspace help panel.",
 "close":"Closes Generation Studio without replacing the open map.",
 "earth-close":"Closes Generation Studio without replacing the open map.",
 "earth-enable-coast":"Adds ocean along the map boundary. Coast shape determines the bays and islands.",
 "earth-enable-lakes":"Adds inland bodies of water where there is enough low ground.",
 "earth-enable-rivers":"Adds river channels from eligible sources to outlets or existing streams.",
 "earth-build":"Determines the last layer generated. Earlier layers are included. Unbuilt sites remain planned regions.",
 "earth-places":"Sets the requested number of settlements. A blank value lets available terrain determine the count.",
 "earth-population":"Spreads homes across the entire street network. Higher density fills gaps without moving the boundary. At 0%, one home remains.",
 "earth-focus":"Sets the area shown in the preview and the scope of density changes.",
 "earth-population-reset":"Restores the regional density for this settlement.",
 "earth-generate":"Changes unlocked terrain, water and settlement seeds. Pins and locked seeds stay fixed.",
 "earth-wild":"Adds woodland, meadows and farmland around roads, water and occupied sites.",
 "earth-grade-goal":"Sets the desired road slope. Protected land and cut limits can prevent a full adjustment.",
 "earth-sculpt":"Reshapes generated contours to ease steep ramps while keeping roads and buildings in place.",
 "earth-cut-height":"Limits the vertical change allowed when grading a road.",
 "earth-cut-area":"Limits the total area of terrain that road grading can alter.",
 "earth-wet-cuts":"Allows road grading under water and recalculates waterfalls on changed terrain.",
 "earth-protect":"Preserves the selected contour’s elevation during grading.",
 "earth-roughness":"Higher values make slopes and contour outlines less regular.",
 "earth-width":"Sets the east–west extent of the new map in meters.",
 "earth-height":"Sets the north–south extent of the new map in meters.",
 "earth-count":"Sets the requested number of river channels, including tributaries.",
 "earth-channel":"Sets the main channel width in meters. Wider rivers require more clearance.",
 "earth-lakes":"Sets the requested number of inland lakes. Dry lowlands limit how many fit.",
 "earth-coasts":"Sets the requested number of coastal sections along the map boundary.",
 "earth-cover":"Controls how much clear land is targeted for wild vegetation.",
 "earth-farms":"Controls how frequently suitable ground near roads becomes farmland.",
 "earth-grove-roll":"Changes the plant arrangement in the selected grove without rerolling other groves.",
 "earth-grove-reset":"Clears all individual grove rerolls, restoring the original countryside pattern.",
 "earth-kingdom":"Adds regional hubs and extra connections where they shorten journeys.",
 "earth-release":"Removes the fixed center so the planner can choose another site.",
 "earth-character":"Gives settlements distinct architectural identities and civic landmarks.",
 "earth-signs":"Shows trade signs on eligible buildings in the focused preview.",
 "earth-homes":"Sets the target number of buildings at the selected site.",
 "earth-overview":"Shows the settlement in the context of the entire landscape.",
 "earth-return":"Returns to the terrain survey without placing the proposed settlement.",
 "earth-minimum":"Filters out sites narrower than the specified clear width in meters.",
 "earth-find":"Finds suitable settlement sites on the current terrain.",
 "earth-pin":"Keeps the selected site fixed while planning surrounding settlements.",
 "earth-found":"Previews the first settlement on the selected site.",
 "earth-cancel":"Stops at the next checkpoint and keeps the last completed preview.",
 "earth-map":"Road and river settings adjust individual segments. Lake, forest and settlement outlines have editable vertices. Water edits check crossings. Use world keeps the edited boundary.",
 "earth-remove-vertex":"Removes the selected corner and connects its neighbors. Each outline needs at least three vertices.",
 "earth-regenerate":"Creates a fresh local street layout and new properties inside this boundary while retaining regional roads.",
 "earth-undo-boundary":"Restores the previous shoreline, forest or settlement, including changes to crossings.",
 "earth-use":"Opens the generated world for editing after replacement review.",
 "earth-reset":"Restores the opening World settings or the last loaded World preset. The open map stays unchanged.",
 "earth-tune-peaks":"Changes the number of peak groups or side ridges in the chosen landscape.",
 "earth-tune-height":"Changes the vertical distance between successive elevation levels.",
 "earth-tune-steepness":"Changes how quickly ground rises toward crests or drops into depressions.",
 "earth-tune-cluster":"Higher values bring neighboring peaks closer together.",
 "earth-tune-length":"Favors nearer or more distant river outlets. Slope and bank clearance limit the final path.",
 "earth-tune-winding":"Changes the size of river bends between the source and outlet.",
 "earth-tune-branching":"Changes how often tributaries join existing rivers instead of seeking separate outlets.",
 "earth-tune-lakeSize":"Scales the preferred lake radius within the available low ground.",
 "earth-tune-lakePosition":"Favors lake sites nearer the center or outer edges of the map.",
 "earth-tune-treeDensity":"Changes how closely trees and shrubs grow inside vegetation patches.",
 "earth-tune-groveSize":"Changes the preferred size of individual wild patches where clear ground permits.",
 "earth-tune-joining":"Changes how far apart compatible groves can be and still merge across clear ground.",
 "earth-tune-spacing":"Changes the preferred distance between settlement centers. Spacing can shrink to fit the requested count.",
 "earth-tune-sizes":"Changes the balance between large settlement reserves and smaller sites.",
 "earth-tune-links":"Changes how much travel a shortcut must save before the planner adds it.",
 "earth-tune-crossings":"Changes how readily a direct route uses bridges or ramps to avoid a detour.",
 "earth-open-world":"Map dimensions and the seed that determines the land layout.",
 "earth-open-terrain":"Elevation, ruggedness, peak spacing and slope profiles.",
 "earth-open-water":"Water amounts, channel shapes, lake placement and coastlines.",
 "earth-open-nature":"Plant cover, farmland and the structure of individual woodlands.",
 "earth-open-civilization":"Settlement patterns, regional roads, building styles and Settlement profiles.",
 "earth-open-advanced":"Independent layout seeds and the limits on terrain changes for roads.",
 "earth-quick":"Returns to the section list and keeps the current draft.",
 "earth-in":"Magnifies the preview around its current focus.",
 "earth-out":"Shows a wider area of the landscape.",
 "earth-fit":"Shows the whole map while keeping your selection.",
 "earth-prev":"Highlights the preceding site that matches the current survey filters.",
 "earth-next":"Highlights the next site that matches the current survey filters.",
 "earth-save":"Downloads a reusable recipe with settings and seeds. The editable map is saved separately.",
 "arch-weight":"Changes the chance of using the preferred footprint when it fits.",
 "arch-complexity":"Higher values favor more elaborate outlines and additional wings.",
 "arch-variety":"Higher values introduce more differences between neighboring buildings.",
 "arch-wealth":"Influences the scale and detail of buildings in this district.",
 "arch-share":"Changes the chance that a suitable property becomes a compound.",
 "arch-labels":"Adds trade names to eligible main buildings.",
 "arch-copy":"Applies the selected district’s design rules to every district.",
 "arch-save":"Downloads the current district design rules as a reusable charter.",
 "arch-load":"Replaces the draft’s design rules with those from a saved charter.",
 "arch-pack":"Makes imported designs available to the generator.",
 "arch-clear":"Restores the default architectural preferences.",
 "Mountain profile":"Controls peak frequency, height, steepness and spacing.",
 "River paths":"Controls river reach, bends and tributary connections.",
 "Lake placement":"Controls preferred lake size and distance from the center.",
 "Forest structure":"Controls tree density, grove size and woodland merging.",
 "Settlement pattern":"Controls spacing and the balance of large and small settlement sites.",
 "Regional roads":"Controls extra connections and the cost of crossing water or slopes.",
};
function nwStudioHint(root,field){
 if(field.id==='earth-regenerate'&&field.textContent==='Regenerate forest')return 'Changes tree placement in this forest only, retaining its outline and vegetation mix.';
 const id=field.id.replace(/-slider$/,''),get=k=>root.getElementById(k);
 if(field.disabled){
  if(['earth-roughness','earth-intensity'].includes(id))return 'Relief applies to geography other than Flat.';
  if(id==='earth-roll'&&get('earth-form').value==='flat')return 'Flat terrain has no land variation to reroll.';
  for(const part of ['','water-','region-','town-']){
   if(['seed','roll'].some(key=>id==='earth-'+part+key)){
    if(get('earth-'+part+'lock').checked)return 'A seed lock keeps this layer fixed.';
    return 'A valid preview is required for a new seed.';
   }
  }
  if(id==='earth-tune-links')return 'Extra shortcuts depend on regional hubs and connecting routes.';
  if(id==='earth-kingdom')return 'Regional hubs require at least the Regional roads stage.';
  if(id==='earth-character'&&!get('earth-kingdom').checked)return 'Local architecture requires regional hubs.';
  if(['earth-character','earth-town-mode'].includes(id))return 'Settlement profiles require Design properties or District charter architecture.';
  if(id==='earth-grove-roll')return 'A local reroll requires a selected grove.';
  if(id==='earth-grove-reset')return 'There are no local grove changes to clear.';
  if(id==='earth-protect')return 'Protection applies to a selected elevation contour.';
  if(id==='earth-prev'||id==='earth-next')return 'No other site meets the current survey filters.';
  if(id==='earth-build'||id==='earth-places')return 'Site planning requires a valid landscape preview.';
  if(id==='earth-found')return 'Settlement placement requires a clear surveyed site.';
  if(['save','use','earth-save','earth-use'].includes(id)){
   return 'A finished preview is required.';
  }
 }
 if(id.endsWith('-arch-load'))return nwStudioHints['arch-load'];
 if(id.endsWith('-load')||id==='preset-browse')return 'Loads a World preset or applies a saved settlement profile to a World with buildings. The open map stays unchanged.';
 if(id.startsWith('earth-default-'))return 'Restores the original '+field.closest('details').querySelector('summary').textContent.toLowerCase()+' preferences without changing other groups.';
 if(field.tagName==='SUMMARY')return nwStudioHints[field.firstChild?.textContent.trim()]||'Shows additional survey details for the current preview.';
 if(field.tagName==='SELECT'&&nwStudioHints[id])return nwStudioHints[id];
 if(field.tagName==='SELECT')return nwOptionMeaning(field,field.selectedOptions[0])||'No matching items are available in this preview.';
 const known=nwStudioHints[id.replace(/^earth-arch-/,'arch-')];
 if(known)return known;
 const layer={
  'earth':'terrain','earth-wild':'countryside','earth-town':'first settlement','earth-region':'regional plan',
  'earth-street':'local streets','earth-parcel':'lot divisions','earth-building':'buildings','earth-water':'water layout',
 };
 if(id==='seed'||id.endsWith('-seed')||id==='world-waterSeed'){
  const name=id==='seed'?'town layout':id==='world-waterSeed'?'water layout':layer[id.slice(0,-5)];
  return 'Determines the '+name+'. The same seed and settings reproduce the same pattern.';
 }
 if(id.endsWith('-lock'))return 'Keeps the '+layer[id.slice(0,-5)]+' seed unchanged when the world is rerolled.';
 if(id.endsWith('-roll')||id==='wild-land')return 'Changes the '+(id==='wild-land'?'valley':layer[id.slice(0,-5)])+' seed. Dependent layers adapt to the new result.';
 return field.dataset.hint;
}

export function nwStudioHelp({root,shell,files,make,button}){
 const closeOptions=nwStudioOptions({root,shell,make,hide});
 const tip=make(shell,'div','studio-tip');
 tip.hidden=true;tip.setAttribute('role','tooltip');
 const help=make(shell,'aside','studio-help');
 help.hidden=true;help.setAttribute('aria-label','Generation help');
 const toggle=button(files,'studio-help-toggle','Help',()=>help.hidden?open():close());
 toggle.setAttribute('aria-controls',help.id);toggle.setAttribute('aria-expanded','false');
 const dismiss=button(help,'studio-help-close','Close help',()=>close());
 const content=make(help,'div');
 let current,timer;
 function hide(){
  clearTimeout(timer);tip.hidden=true;
  if(current?.getAttribute('aria-describedby')===tip.id)current.removeAttribute('aria-describedby');
  current=null;
 }
 function close(focus=true){
  hide();help.hidden=true;toggle.setAttribute('aria-expanded','false');
  if(focus)toggle.focus();
 }
 function open(){
  hide();content.replaceChildren();
  make(content,'strong',null,'World help');
  make(content,'p',null,'Build through sets the final layer. Settlement density affects the selected site. Fit restores the full map view.');
  make(content,'p',null,'Reset draft — '+nwStudioHints['earth-reset']);
  const reasons=new Map();
  for(const field of shell.querySelectorAll('button:disabled,input:disabled,select:disabled')){
   if(!field.getClientRects().length||field.closest('[hidden]')||field.id.endsWith('-slider'))continue;
   const reason=nwStudioHint(root,field);
   if(!reason)continue;
   const label=field.getAttribute('aria-label')||(field.type==='checkbox'?field.labels?.[0]?.textContent:field.labels?.[0]?.firstChild?.textContent)||field.textContent;
   if(!reasons.has(reason))reasons.set(reason,new Set());
   reasons.get(reason).add(label.trim());
  }
  if(reasons.size)make(content,'strong',null,'Unavailable controls');
  for(const [reason,labels] of reasons)make(content,'p',null,[...labels].join(', ')+' — '+reason);
  make(content,'p',null,'Hover or focus a control for tips. Press Esc to dismiss help.','hint');
  toggle.setAttribute('aria-expanded','true');help.hidden=false;help.scrollTop=0;dismiss.focus();
 }
 function show(event){
  hide();
  if(!help.hidden)return;
  if(!root.getElementById('studio-options').hidden)return;
  const field=event.target.closest('button,input,select,summary,canvas')||event.target.closest('label')?.control;
  if(!field||field.type==='file'||event.type==='focusin'&&!field.matches(':focus-visible'))return;
  const message=nwStudioHint(root,field);
  if(!message)return;
  current=field;
  if(!field.hasAttribute('aria-describedby'))field.setAttribute('aria-describedby',tip.id);
  tip.textContent=message;
  timer=setTimeout(()=>{
   const box=field.getBoundingClientRect(),bounds=shell.getBoundingClientRect();
   if(!field.isConnected||!box.width||!bounds.width)return;
   tip.hidden=false;
   const side=field.closest('.side')?.getBoundingClientRect();
   if(side&&side.right+tip.offsetWidth+14<bounds.right){
    tip.style.left=side.right-bounds.left+7+'px';
    tip.style.top=Math.max(6,Math.min(box.top-bounds.top,bounds.height-tip.offsetHeight-6))+'px';
    return;
   }
   tip.style.left=Math.max(6,Math.min(box.left-bounds.left,bounds.width-tip.offsetWidth-6))+'px';
   const y=box.bottom-bounds.top+7;
   tip.style.top=Math.max(6,y+tip.offsetHeight<bounds.height?y:box.top-bounds.top-tip.offsetHeight-7)+'px';
  },event.type==='focusin'?0:480);
 }
 root.addEventListener('pointerover',show);
 root.addEventListener('pointermove',()=>{
  if(current?.id==='earth-map'&&!root.getElementById('earth-selection')?.hidden)hide();
 });
 root.addEventListener('focusin',show);
 for(const event of ['pointerout','focusout','pointerdown','input','scroll'])root.addEventListener(event,hide,true);
 root.addEventListener('pointerdown',e=>{if(!help.hidden&&!help.contains(e.target)&&!toggle.contains(e.target))close(false);},true);
 root.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||help.hidden&&tip.hidden)return;
  e.preventDefault();if(help.hidden)hide();else close();
 },true);
 return ()=>{closeOptions();close(false);};
}
