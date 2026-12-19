// Keep help local to the dialog. Look up the current state on demand so
// imported presets, holds and preview changes do not leave stale hints.
const nwStudioHints={
 'earth-tune-spacing':'The planner relaxes spacing when it needs room to fit your requested count.',
 'earth-tune-sizes':'Larger reserves leave more room for lots. Use Default density to change how many eligible lots receive homes.',
 'earth-tune-links':'Adds shortcuts where a second route saves travel. Terrain and crossing rules still apply.',
 'earth-tune-crossings':'Favor direct routes to reduce the extra cost of bridges and ramps. Safety checks still apply.',
 'earth-tune-joining':'Nearby groves can merge where the gap stays clear of roads, buildings and water.',
 'earth-tune-length':'Favors nearer or more distant outlets. Elevation and bank clearance limit the final path.',
 'earth-tune-branching':'Favor downhill joins where possible. Natural profiles already prefer joins.',
 'earth-build':'Choose the last layer to generate. Earlier layers are included. Sites remain planned regions until you add buildings.',
 'earth-places':'Leave this blank for automatic placement. The terrain may limit how many sites fit.',
 'earth-population':'Whole region sets the default. Inspect a settlement to override it. At 0% each populated settlement still gets a functional building.',
 'earth-focus':'Inspect one settlement to adjust its density. Choose Whole region to edit the default.',
 'earth-population-reset':'Remove only this settlement’s override and use the regional density.',
 'earth-generate':'Reroll unlocked world layers. Locked seeds and pinned sites keep their values.',
 'earth-roll':'Change the land seed. Water and settlements adapt to the new ground.',
 'earth-town-mode':'Automatic follows the terrain. Living adds local character. Copy takes a snapshot of your Town settings.',
 'earth-town-copy':'Replace the copied profile with the current Town settings. Later changes in Town stay separate.',
 'earth-wild':'Place woodland and farmland around existing roads, sites and water.',
 'earth-grade-goal':'Aim for this road slope. Cut limits and protected contours can prevent a full adjustment.',
 'earth-sculpt':'Allow changes to generated contours to ease steep roads. Existing road and building positions stay fixed.',
 'earth-roughness':'Higher values make the terrain more irregular.',
 'earth-density':'Choose a range of water amounts or select Exact counts to enter individual targets.',
 'earth-size':'Select Custom to enter width and height in meters.',
 'earth-map':'Drag to pan. Scroll to zoom. Fit returns to the current focus.',
 'earth-reset':'Restore this session’s opening World or the last loaded World preset. The open map stays unchanged.',
 'town-reset':'Restore this session’s opening Town or the last loaded Town preset. Temporary seed holds clear.',
 'domain-reset-draft':'Clear marks, preview and replacement consent. Restore the starting plan settings without changing the map.',
 'domain-reset':'Remove the proposed street, chosen site and reserves. Keep your plan settings.',
 'domain-agree':'Opening the plan replaces the current map and clears undo history. Save a copy to keep both.',
 'domain-compare':'Switch between the preview and original map. Only the preview can replace the open map.',
 'domain-original':'Download the unchanged map, including the original terrain and roads.',
 'domain-copy':'Download the proposed map without replacing your open map.',
 'domain-preview':'Build a separate plan to compare with the original. Editing any plan setting clears replacement consent.',
 'domain-homes':'Requested properties include civic buildings and estates. Space and access can limit the final count.',
 'domain-hearts':'Centers guide where districts grow. Manual positions snap to eligible road frontage.',
 'domain-region':'Restrict the plan to one region or use land outside existing regions.',
 'domain-tool':'Choose how a click or drag on the map should affect this plan.',
 'domain-seed':'The same seed and inputs repeat the layout on the same map.',
 'domain-use':'Replace the open map with this plan and clear its undo history.',
 recipe:'Start from a town recipe. Your current landscape is kept.',
 target:'Choose the main building target. Above 500, use Refresh preview after editing.',
 roll:'Randomize Town while respecting temporary holds and saved section locks.',
 shuffle:'Shuffle unlocked sections. A locked section can still move when surrounding streets change.',
 'world-generate':'Rebuild the Town preview with the current settings and seeds.',
 'world-hillside':'Set the desired share of homes on slopes. Only accessible sites can be used.',
 'world-summitShare':'Set the desired share of homes on summits. Roads and available space limit placement.',
 'world-roadGrade':'Set the steepest permitted road grade as a percentage.',
 'world-winding':'Higher values add more bends to the river.',
 'world-form':'Choose the landscape for this town. Detailed controls follow the selected geography.',
 'studio-toggle':'Expand the map or bring the settings sidebar back.'
};
function nwStudioHint(root,field){
 const id=field.id.replace(/-slider$/,''),get=k=>root.getElementById(k);
 if(field.disabled){
  if(id==='domain-use'){
   if(get('domain-agree').disabled)return 'Choose Preview plan first. Check the message below the map if the preview failed.';
   if(get('domain-compare').textContent==='Show plan')return 'Choose Show plan to return from the original map.';
   return 'Confirm replacement and the loss of undo history before opening the plan.';
  }
  if(['domain-copy','domain-agree','domain-inspect','domain-compare'].includes(id))return 'Choose Preview plan to create a current proposal first.';
  if(['earth-roughness','earth-intensity'].includes(id))return 'Choose a geography other than Flat to edit relief.';
  if(id==='earth-roll'&&get('earth-form').value==='flat')return 'Flat terrain has no land variation. Choose another geography.';
  for(const part of ['','water-','region-','town-']){
   if(['seed','roll'].some(key=>id==='earth-'+part+key)){
    if(get('earth-'+part+'lock').checked)return 'Clear the seed lock for this layer to edit or reroll it.';
    return 'Wait for a valid preview before rerolling this layer.';
   }
  }
  if(id==='earth-save'&&!get('earth-use').disabled)return 'Reset the advanced adjustments to save a preset, or use the world and save your map.';
  if(id==='earth-tune-links')return 'Enable regional hubs and connecting routes to add shortcuts.';
  if(id==='earth-kingdom')return 'Choose Regional roads or a later stage in Build through.';
  if(id==='earth-character'&&!get('earth-kingdom').checked)return 'Enable regional hubs first.';
  if(['earth-character','earth-town-mode','earth-town-copy'].includes(id))return 'Choose Design properties or District charter under Architecture first.';
  if(id==='earth-grove-roll')return 'Select a grove to edit first.';
  if(id==='earth-grove-reset')return 'There are no local grove changes to clear.';
  if(id==='earth-protect')return 'Select a contour to protect its elevation.';
  if(id==='earth-prev'||id==='earth-next')return 'No other matching site. Try a different survey or a smaller minimum width.';
  if(id==='earth-build'||id==='earth-places')return 'Wait for valid terrain and water settings before planning sites.';
  if(id==='earth-found')return 'Select a clear site in the land survey first.';
  if(id.startsWith('vary-'))return 'Clear this section’s lock to shuffle its settings.';
  if(id==='shuffle')return 'Unlock at least one Town section to shuffle.';
  if(['roll','wild-land','world-water-roll','world-town-roll'].includes(id))return 'Release the corresponding seed hold in Seeds and presets. Town also needs an unlocked section.';
  if(['household-share','mason-family'].includes(id))return 'The district charter sets this value. Turn off the charter to edit it here.';
  if(id==='form'||id==='mode')return 'Clear the custom weights for this group to choose a single option.';
  if(id==='world-upperHouseholds')return 'Household settings control this value. Edit the share under Properties.';
  if(id==='world-estateStage')return 'Household growth determines this stage. Adjust it under Properties.';
  if(id==='clear')return 'Assign a stamp pack before clearing it.';
  if(['save','use','earth-save','earth-use'].includes(id)){
   const msg=get(id.startsWith('earth-')?'earth-message':'message');
   return 'A finished preview is required. '+msg.textContent;
  }
  if(id.startsWith('world-'))return 'This action needs a matching feature in the finished town preview.';
 }
 if(id.startsWith('hold-'))return 'Keep this seed when randomizing. Loading a preset clears temporary holds.';
 if(id.startsWith('lock-'))return 'Save this section’s settings and seed with the preset. Surrounding changes can still affect placement.';
 if(id.endsWith('-load')||id==='preset-browse')return 'Load a generation preset into its matching workflow. Open map saves from the main editor.';
 if(id.endsWith('-arch-share'))return 'The chance that an eligible plot receives a compound. Small sites may need simpler buildings.';
 if(/^(forms|districts)-/.test(id))return 'Relative weight, not a percentage. Zero excludes this option.';
 if(field.type==='range')return nwStudioHints[id]||'Drag or use the arrow keys to adjust. Home and End select the limits.';
 return nwStudioHints[id];
}

export function nwStudioHelp({root,shell,files,make,button}){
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
  const page=root.querySelector('.studio-page:not([hidden])');
  const name=page.getAttribute('aria-label');
  make(content,'strong',null,name+' help');
  const intro={
   earth:'Build through chooses the final layer. Inspect a settlement to change just its density. Fit restores the current view.',
   town:'Hold a seed for this session or lock a section to save it with a preset. Above 500 buildings, choose Refresh preview after editing.',
   domain:'Preview a copy, compare it with the original and save either version. Open plan replaces the map and clears undo history.'
  };
  make(content,'p',null,intro[page.id.slice(7)]);
  make(content,'p',null,'Reset draft — '+nwStudioHints[page.id==='studio-domain'?'domain-reset-draft':page.id==='studio-town'?'town-reset':'earth-reset']);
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
  const field=event.target.closest('button,input,select,canvas');
  if(!field||event.type==='focusin'&&!field.matches(':focus-visible'))return;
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
 root.addEventListener('focusin',show);
 for(const event of ['pointerout','focusout','pointerdown','input','scroll'])root.addEventListener(event,hide,true);
 root.addEventListener('pointerdown',e=>{if(!help.hidden&&!help.contains(e.target)&&!toggle.contains(e.target))close(false);},true);
 root.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||help.hidden&&tip.hidden)return;
  e.preventDefault();if(help.hidden)hide();else close();
 },true);
 return ()=>close(false);
}
