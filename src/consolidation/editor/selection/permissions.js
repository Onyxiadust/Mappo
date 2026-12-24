// selection · permissions · nwMountPreview
import {
  commandAuthority, editorAuthority, el, host, permissionReasons, permissionSelection, permissionView,
  selectedIds,
} from "mappo:context";
import {
  nwCreateStructureMeter,
} from "mappo:native";

export function refreshAuthority(){
  const targetId=el('nw-policy-target').value;
  if(!targetId){el('nw-policy-result').textContent='Select an entity or relationship';return;}
  try{const d=editorAuthority(host.view(),nwCreateStructureMeter(2000000)).resolve({targetId,actor:el('nw-policy-actor').value,action:el('nw-policy-action').value});el('nw-policy-result').textContent=(d.allowed?'Eligible':'Denied')+' · '+d.reason+(d.sources.length?' · '+d.sources.join(', '):'');}
  catch(e){el('nw-policy-result').textContent=e.message;}
 }

export function permissionReason(action){
  const view=host.view();if(!view)return 'No accepted world';
  if(permissionView!==view||permissionSelection!==selectedIds){permissionView=view;permissionSelection=selectedIds;permissionReasons=new Map();commandAuthority=editorAuthority(view);}
  if(!permissionReasons.has(action)){
   let reason='';try{for(const id of selectedIds){const d=commandAuthority.resolve({targetId:id,actor:'manual',action});if(!d.allowed){reason='Permission denied: '+d.reason;break;}}}catch{reason='Permission check unavailable';}
   permissionReasons.set(action,reason);
  }
  return permissionReasons.get(action);
 }
