// An accepted brush can consume the tree variants and add independent rows.
// Match both sections against the same reviewed base before clearing the draft.
import {base, pending, sameCity} from "mappo:context";

export function matchesAcceptance(review,result){
 if(!pending||pending.review!==review||pending.base!==base||!sameCity(result)||review.intent.operation!=='scatter-edit')return false;
 const expected=review.grove;
 return JSON.stringify(expected.scatter??null)===JSON.stringify(result.document.scatter??null)&&
  JSON.stringify(expected.canvas?.decorations??[])===JSON.stringify(result.document.canvas?.decorations??[]);
}
