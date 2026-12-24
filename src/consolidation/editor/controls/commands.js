// controls · commands
import {
  excludedContextCommands, fitsContext,
} from "mappo:native";

export function nwCreateCommandButtons(doc,parent,prefix,commands,run){
 const buttons=[];
 for(const id of commands.ids){
  if(prefix==='nw-context-'&&excludedContextCommands.has(id))continue;
  if((id.startsWith('insert-')||['edit-settlement-boundary','select-overlap','add-overlap','vertex-insert-context','add-hole-context','add-part-context','split-road-context'].includes(id))&&prefix!=='nw-context-')continue;
  let button=doc.getElementById(prefix+id);
  if(!button){button=doc.createElement('button');button.id=prefix+id;}
  parent.append(button);
  button.dataset.command=id;button.addEventListener('click',()=>run(id));buttons.push(button);
 }
 const reasons=doc.createElement('p');reasons.id=prefix+'reasons';reasons.className='nw-command-reasons';parent.append(reasons);
 return Object.freeze({buttons,
  refresh(kind){
   const unavailable=[];
   for(const button of buttons){
    if(!fitsContext(button.dataset.command,kind)){button.hidden=true;button.disabled=true;continue;}
    const a=commands.describe(button.dataset.command),title=a.reason||a.label;
    if(button.hidden===a.visible)button.hidden=!a.visible;
    if(button.disabled===a.enabled)button.disabled=!a.enabled;
    if(button.textContent!==a.label)button.textContent=a.label;
    if(button.title!==title)button.title=title;
    if(button.getAttribute('aria-describedby')!==reasons.id)button.setAttribute('aria-describedby',reasons.id);
    if(a.visible&&!a.enabled)unavailable.push(a.label+': '+a.reason);
   }
   const text=unavailable.join(' · ');if(reasons.textContent!==text)reasons.textContent=text;reasons.hidden=!text;
  }
 });
}
