// selection · authority
import {
  NW_AUTH_ACTIONS, nwAuthAncestors, nwAuthFail, nwAuthIndex, nwAuthResult, nwAuthScopes, nwCreateStructureMeter,
} from "mappo:native";

export function nwCreateAuthority(w,m=nwCreateStructureMeter()){
 return nwAuthorityFromIndex(nwAuthIndex(w,m),m);
}

export function nwAuthorityFromIndex(index,m){
 function resolve({targetId,actor,action,defaultAllowed=false,guard=false,recordOverride=null}){
  if(!['manual','automated'].includes(actor)||!Object.hasOwn(NW_AUTH_ACTIONS,action))nwAuthFail('unsupported effect');
  const r=recordOverride||index.records.get(targetId);if(!r)nwAuthFail('unknown target');
  const scopes=nwAuthScopes(index,r,m),ids=[targetId,...scopes],hard=[];
  for(const id of ids)for(const l of index.locks.get(id)||[]){m.spend();if(guard||NW_AUTH_ACTIONS[action].includes(l.aspect))hard.push(id);}
  if(hard.length)return nwAuthResult(false,'hard-lock',new Set(hard));
  const get=id=>index.rules.get(id+'|'+actor+'|'+action);
  const direct=get(targetId);if(direct)return nwAuthResult(direct.decision==='allow','direct-rule',[targetId]);
  const matches=[...scopes].filter(id=>{m.spend();return !!get(id);}),ancestry=new Map();
  for(const id of matches){const set=nwAuthAncestors(index,[id],m);set.delete(id);ancestry.set(id,set);}
  const maximal=matches.filter(id=>!matches.some(other=>{m.spend();return other!==id&&ancestry.get(other).has(id)&&!ancestry.get(id).has(other);}));
  if(maximal.length)return nwAuthResult(!maximal.some(id=>get(id).decision==='deny'),'inherited-rule',maximal);
  return nwAuthResult(defaultAllowed||actor==='manual','profile-default',[]);
 }
 return Object.freeze({resolve,scopesFor(targetId){const r=index.records.get(targetId);if(!r)nwAuthFail('unknown target');return Object.freeze([...nwAuthScopes(index,r,m)].sort());}});
}
