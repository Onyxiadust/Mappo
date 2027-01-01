import {doc,el,watchFeedback,win} from 'mappo:context';

export function watchPanel(store,change,report,owner,seedSource,failures,build){
 const settings=el('nw-settings-panel');
 if(!settings)return ()=>{};
 const desktop=win.location.protocol==='mappo:';
 const section=doc.createElement('details');
 section.id='nw-lag';
 section.innerHTML=`<style>
 #nw-lag{margin:12px 0 4px;border-top:1px solid #b7c9be;padding-top:10px}
 #nw-lag [hidden]{display:none!important}
 #nw-lag summary{font-weight:700;cursor:pointer}
 #nw-lag .metrics{display:flex;justify-content:space-between;gap:10px;background:#e1eee7;color:#13463e;padding:10px 12px;border-radius:8px;font-variant-numeric:tabular-nums}
 #nw-lag small{display:block;font:12px/1.4 system-ui;color:#47645b;margin:5px 0 10px}
 #nw-lag input[type=number]{width:74px;padding:4px;margin-left:auto}
 #nw-lag button{display:inline-flex;padding:7px 10px;border-radius:7px;font:600 13px system-ui}
 #nw-lag .share{margin:10px 0 12px;border:1px solid #c8d4c9;border-radius:9px;background:#fffef8;padding:10px 12px}
 #nw-lag .share label{margin:7px 0;align-items:flex-start;cursor:pointer}
 #nw-lag .share input{margin:3px 0 0;flex-shrink:0}
 #nw-lag .share small{margin:4px 0}
 #nw-lag #nw-lag-warning,#nw-bug #nw-bug-warning{color:#873711;font-weight:600}
 #nw-lag-output{font-size:12px;display:block;margin-top:7px;overflow-wrap:anywhere}
 #nw-lag-export{background:#126553;color:white}
 #nw-lag-clear{color:#863f2d;background:#f5e9e1}
 </style><summary>Diagnostics</summary>
 <label><input type="checkbox" id="nw-lag-enabled">Monitor lag spikes and activity</label>
 <div class="metrics"><span><b id="nw-lag-count">0</b> recorded</span><span>Worst <b id="nw-lag-worst">—</b></span></div>
 <label>Record from <input type="number" min="20" max="2000" step="1" id="nw-lag-threshold"> ms</label>
 <label><input type="checkbox" id="nw-lag-intensive">Record detailed timings</label>
 <small>Adds a timeline of measured work. May slow the editor.</small>
 <small id="nw-lag-status"></small>
 <div class="share">
 <strong>Diagnostics · ${build}</strong>
 <small>Includes build, ${desktop?'runtime':'browser'}, OS, display, map counts, recent actions, error codes and timings. Your map, seeds and failed action details are optional.</small>
 </div>
 <button type="button" id="nw-lag-export">Export diagnostics</button>
 <button type="button" id="nw-lag-clear">Clear</button>
 <output id="nw-lag-output" role="status"></output>`;
 settings.append(section);
 const get=id=>section.querySelector('#nw-lag-'+id);
 const state=store.state,enabled=get('enabled'),deep=get('intensive'),threshold=get('threshold');
 enabled.checked=state.enabled;deep.checked=state.intensive;threshold.value=String(state.threshold);
 const output=get('output'),button=get('export');
 if(desktop&&win.mappoFiles?.desktopReport){
  const save=doc.createElement('button'),info=doc.createElement('small');
  save.type='button';save.id='nw-lag-desktop';save.textContent='Save desktop report…';
  info.textContent='Local text file with system, display, memory, save and recovery timings. No map data or file paths. Choose a new filename.';
  output.before(save,info);
  save.onclick=async()=>{
   save.disabled=true;
   try{
    const snapshot=await report({});
    const result=await win.mappoFiles.desktopReport(snapshot.studio?.worker?.count??0);
    output.textContent=result?.ok?'Desktop report saved.':result?.cancelled?'Save cancelled.':'Choose a new filename in a writable folder.';
   }catch{output.textContent='Could not save the desktop report.'}
   finally{save.disabled=false}
  };
 }
 function attachments(box,prefix,notice){
  const id='nw-'+prefix+'-',field=name=>el(id+name);
  box.insertAdjacentHTML('beforeend',`
   <label><input type="checkbox" autocomplete="off" id="${id}history" aria-describedby="${id}details">Include failed actions</label>
   <small id="${id}details"></small>
   <small hidden id="${id}latest"></small>
   <label hidden id="${id}past"><input type="checkbox" autocomplete="off" id="${id}failure-map">Attach map at last failure</label>
   <label><input type="checkbox" autocomplete="off" id="${id}map" aria-describedby="${id}warning">Attach current map</label>
   <small id="${id}warning">Maps include labels, artwork and applied edits. An earlier map can include content since removed.</small>
   <label><input type="checkbox" autocomplete="off" id="${id}seeds" aria-describedby="${id}source">Include generation seeds</label>
   <small id="${id}source"></small>`);
  const seeds=field('seeds'),map=field('map'),history=field('history'),past=field('failure-map');
  let permission=null,version=null;
  function reset(){
   permission=version=null;map.checked=seeds.checked=history.checked=past.checked=false;
   field('past').hidden=field('latest').hidden=true;field('latest').textContent='';notice.textContent='';
  }
  function stale(){
   return permission!==null&&(permission!==owner()||version!==null&&version!==failures.current().sequence);
  }
  function changed(){reset();notice.textContent='The map or failed actions changed. Choose what to include again.';}
  function optIn(e){
   if(stale()){changed();return;}
   if(!history.checked)past.checked=false;
   if(e.target===past&&past.checked)map.checked=false;
   if(e.target===map&&map.checked)past.checked=false;
   field('past').hidden=field('latest').hidden=!history.checked;
   const state=failures.current();
   field('latest').textContent=history.checked?'Latest · '+state.summary+(state.older?' The map has changed since then.':''):'';
   permission=map.checked||seeds.checked||history.checked?owner():null;
   version=history.checked?failures.current().sequence:null;
   notice.textContent='';
  }
  map.onchange=seeds.onchange=history.onchange=past.onchange=optIn;
  function refresh(busy=false){
   if(stale())changed();
   const origin=seedSource(),state=failures.current();
   map.disabled=past.disabled=busy;history.disabled=busy||!state.count;seeds.disabled=busy||!origin;
   const source=!origin?'No generation seeds available in this session.':origin==='accepted'?
    'Original seeds for this map. Later edits and settings are excluded.':'Last completed Studio preview. This may differ from the open map.';
   const details=state.count?state.count+' rejected edit'+(state.count===1?'':'s')+' · May include text, IDs, coordinates and error details.':
    'Up to 12 rejected edits stay in memory for this session while monitoring. None recorded for this map.';
   if(field('details').textContent!==details)field('details').textContent=details;
   if(field('source').textContent!==source)field('source').textContent=source;
  }
  function take(){
   if(stale()||((map.checked||seeds.checked||history.checked)&&permission!==owner())||
      history.checked&&version===null||past.checked&&!history.checked){changed();return null;}
   const options={includeMap:map.checked,includeSeeds:seeds.checked,atFailure:past.checked,
    historyVersion:history.checked?version:undefined};
   reset();return options;
  }
  reset();return {take,reset,refresh};
 }
 const choices=attachments(section.querySelector('.share'),'lag',output),reset=choices.reset;
 win.addEventListener('pageshow',reset);
 settings.addEventListener('beforetoggle',()=>{reset();refresh();});
 section.addEventListener('toggle',()=>{if(!section.open)reset();});
 function refresh(){
  const list=store.history();
  get('count').textContent=String(list.length);
  get('worst').textContent=list.length?Math.round(Math.max(...list.map(r=>r.durationMs)))+' ms':'—';
  get('status').textContent=(store.available()?
   'Up to 500 spikes are saved in this '+(desktop?'desktop profile':'browser')+', including timestamps and recent action names. Exports can include earlier sessions. Choose Clear to remove stored spikes. ':
   'Local storage unavailable. Export before closing. ')+
   'Nothing is uploaded.';
  choices.refresh(button.disabled);
  deep.disabled=threshold.disabled=!state.enabled;
 }
 enabled.onchange=()=>{reset();state.enabled=enabled.checked;change();store.flush();refresh()};
 deep.onchange=()=>{state.intensive=deep.checked;change();store.flush();refresh()};
 threshold.onchange=()=>{
  if(threshold.value&&threshold.validity.valid)state.threshold=threshold.valueAsNumber;
  threshold.value=String(state.threshold);store.flush();
 };
 get('clear').onclick=()=>{reset();store.clear();change();refresh();output.textContent='Diagnostics cleared.';};
 async function exportFile(options){
  const data=await report(options);
  const name='MappoStudio-'+(options.feedback?'bug-report':'diagnostics')+'-'+data.exportedAt+'.json';
  if(desktop){
   const result=await win.mappoFiles.exportAsset('diagnostics',name,new TextEncoder().encode(JSON.stringify(data)));
   if(result?.cancelled)return false;
   if(!result?.ok)throw Error('Report not saved');
   return true;
  }
  const a=doc.createElement('a');
  const url=win.URL.createObjectURL(new win.Blob([JSON.stringify(data)],{type:'application/json'}));
  try{
   a.href=url;a.download=name;
   doc.body.append(a);a.click();
  }finally{a.remove();win.setTimeout(()=>win.URL.revokeObjectURL(url),30000);}
 }
 watchFeedback(settings,attachments,exportFile,build,desktop);
 button.onclick=async()=>{
  if(button.disabled)return;
  const options=choices.take();if(!options)return;
  button.disabled=true;choices.refresh(true);output.textContent='Preparing local file…';
  try{
   const saved=await exportFile(options);
   if(saved===false){output.textContent='Save cancelled.';return}
   const extras=[options.includeSeeds?'seeds':'',options.includeMap?'current map':'',options.atFailure?'map at failure':'',
    options.historyVersion!==undefined?'failed actions':''].filter(Boolean);
   output.textContent=(saved?'Diagnostics saved':'Download prepared')+(extras.length?' with '+extras.join(', '):' without attachments')+'. Share only if you choose.';
  }catch{
   output.textContent='Could not prepare this file. Try again without attachments. Your map is unchanged.';
  }finally{button.disabled=false;refresh();}
 };
 section.ontoggle=refresh;
 refresh();
 return ()=>{if(section.open&&settings.matches(':popover-open'))refresh()};
}
