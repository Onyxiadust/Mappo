// cards · details · nwMountPreview
import {
  doc, el, gesture, host, insertionDraft, inspectorInfo, landDraft, review, roadDraft, showDetails,
  stampDraft, workbench,
} from "mappo:context";

export const factsDisclosure=el('nw-details').closest('details');

export let pendingFacts=null;

export function revealDetails(){
  if(!factsDisclosure.open||!pendingFacts)return;
  const row=pendingFacts;pendingFacts=null;
  if(row.info!==inspectorInfo||row.view!==host.view())return;
  showDetails(row.info);
  const busy=!!review||!!gesture||!!roadDraft||!!landDraft||!!insertionDraft||!!stampDraft;
  for(const b of el('nw-details').querySelectorAll('[data-nw-access-service]'))b.disabled=busy;
 }

factsDisclosure.addEventListener('toggle',revealDetails);

export function detailsForSelection(info,view){
  pendingFacts=null;
  if(!info||workbench.fullControls||factsDisclosure.open||doc.body.classList.contains('nw-show-all')){
   showDetails(info);return;
  }
  el('nw-details').replaceChildren();
  pendingFacts={info,view};
 }
