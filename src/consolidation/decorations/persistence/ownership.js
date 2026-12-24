// persistence · ownership


export const freeYard='independent:0';

export function yardScope(id){return id===freeYard?'decorations':'object:'+id;}
