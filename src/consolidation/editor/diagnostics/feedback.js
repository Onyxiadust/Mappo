import {doc,el,win} from 'mappo:context';

// Both exports use the same attachment controls and one-use consent checks.
export function watchFeedback(settings,attachments,exportFile,build,desktop){
 const trigger=doc.createElement('button');
 trigger.type='button';trigger.id='nw-report-bug';trigger.textContent='Report a bug…';
 trigger.setAttribute('aria-haspopup','dialog');
 trigger.style.cssText='width:100%;padding:9px 12px;border-radius:8px;margin-top:10px;font-weight:600';
 settings.querySelector('strong,h2,h3')?.after(trigger);
 if(!trigger.isConnected)settings.prepend(trigger);
 const panel=doc.createElement('dialog');
 panel.id='nw-bug';panel.setAttribute('aria-labelledby','nw-bug-title');
 panel.innerHTML=`<style>
 #nw-bug{box-sizing:border-box;width:min(620px,96vw);max-height:94dvh;overflow:auto;overscroll-behavior:contain;padding:clamp(15px,3vw,25px);color:#203f35;background:#fbfaf3;border:1px solid #c6cebd;border-radius:16px;font:14px/1.4 system-ui;box-shadow:0 16px 70px #102a2640}
 #nw-bug [hidden]{display:none!important}
 #nw-bug::backdrop{background:#0d29275e}
 #nw-bug h2{font:bold 26px Georgia,serif;margin:0}
 #nw-bug p{margin:5px 0 13px;color:#476155}
 #nw-bug button{font:600 14px system-ui;border-radius:8px;padding:10px 14px}
 #nw-bug #nw-bug-close{float:right;padding:3px 10px;font-size:22px}
 #nw-bug label{display:block;margin:10px 0 0;font-weight:600}
 #nw-bug textarea{display:block;box-sizing:border-box;width:100%;font:14px/1.4 system-ui;background:white;color:#193c34;border:1px solid #afc2b6;border-radius:7px;resize:vertical;padding:8px;margin-top:4px}
 #nw-bug .share{margin:14px 0 12px;padding:11px 14px;background:#ebf1e7;border-radius:9px}
 #nw-bug .share label{margin:7px 0 1px;font-weight:500}
 #nw-bug .share input{vertical-align:middle;margin:0 6px 2px 0;accent-color:#166653}
 #nw-bug small{display:block;font-size:12px;color:#456052}
 #nw-bug footer{display:flex;flex-wrap:wrap;gap:8px;background:transparent;position:static;height:auto;margin:0;padding:0;border:0}
 #nw-bug #nw-bug-download{background:#155843;color:#fff}
 #nw-bug output:empty{display:none}
 #nw-bug output{display:block;font-size:13px;margin-top:8px;overflow-wrap:anywhere}
 </style>
 <button type="button" id="nw-bug-close" aria-label="Close bug report">×</button>
 <h2 id="nw-bug-title">Report a bug</h2>
 <p>Describe the issue, then ${desktop?'save':'download'} a file to share. Nothing is sent automatically.</p>
 <label>What happened?<textarea id="nw-bug-actual" autocomplete="off" autofocus rows="2" maxlength="2000" placeholder="What went wrong, or what did the error say?"></textarea></label>
 <label>Steps to reproduce<textarea id="nw-bug-steps" autocomplete="off" rows="2" maxlength="3000" placeholder="Start with what you selected or moved."></textarea></label>
 <label>What did you expect?<textarea id="nw-bug-expected" autocomplete="off" rows="1" maxlength="1500"></textarea></label>
 <div class="share"><strong>Included · ${build} and diagnostics</strong>
 <small>Includes your notes, ${desktop?'runtime':'browser'}, OS, display, counts, actions, error codes and timings. Stored spikes can include timestamps and action names from earlier sessions.</small></div>
 <footer><button type="button" id="nw-bug-download">${desktop?'Save report…':'Download report'}</button>
 <button type="button" id="nw-bug-copy">Copy summary</button></footer>
 <output id="nw-bug-status" role="status"></output>
 <textarea id="nw-bug-manual" readonly rows="4" aria-label="Summary to copy" hidden></textarea>`;
 doc.body.append(panel);
 const get=key=>el('nw-bug-'+key),status=get('status'),manual=get('manual'),save=get('download');
 const choices=attachments(panel.querySelector('.share'),'bug',status);
 const notes=()=>({actual:get('actual').value.trim(),steps:get('steps').value.trim(),expected:get('expected').value.trim()});
 let epoch=0;
 function reset(){
  epoch++;choices.reset();manual.value='';manual.hidden=true;status.textContent='';
  for(const key of ['actual','steps','expected'])get(key).value='';
 }
 function close(){reset();panel.close();}
 get('close').onclick=close;
 panel.addEventListener('cancel',e=>{e.preventDefault();close();});
 panel.addEventListener('keydown',e=>e.stopPropagation());
 panel.addEventListener('keyup',e=>e.stopPropagation());
 panel.addEventListener('input',()=>{manual.hidden=true;status.textContent='';});
 win.addEventListener('pageshow',reset);
 trigger.onclick=()=>{
  settings.hidePopover();el('nw-settings').focus();
  reset();choices.refresh();panel.showModal();panel.scrollTop=0;
 };
 get('copy').onclick=async()=>{
  const text=['MappoStudio · '+build,...Object.entries(notes()).map(([k,v])=>({actual:'What happened',steps:'Steps to reproduce',expected:'Expected result'})[k]+'\n'+(v||'—'))].join('\n\n');
  const ticket=epoch;
  try{
   await win.navigator.clipboard.writeText(text);
   if(ticket===epoch)status.textContent='Summary copied. Attachments stay out of the clipboard.';
  }catch{
   if(ticket!==epoch)return;
   manual.hidden=false;manual.value=text;manual.focus();manual.select();status.textContent='Press Ctrl+C or ⌘C to copy the selected summary.';
  }
 };
 save.onclick=async()=>{
  const options=choices.take();
  if(!options)return;
  const ticket=epoch;
  save.disabled=true;choices.refresh(true);status.textContent='Preparing report…';
  try{
   const saved=await exportFile({...options,feedback:notes()});
   if(saved===false){if(ticket===epoch)status.textContent='Save cancelled.';return}
   if(ticket===epoch)status.textContent='Report prepared. Review the JSON file before sharing it with the developer.';
  }catch{
   if(ticket===epoch)status.textContent='Could not prepare the report. Try again without attachments or copy the summary.';
  }finally{save.disabled=false;choices.refresh();}
 };
}
