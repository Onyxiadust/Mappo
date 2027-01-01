// placement · automatic decoration identity
// A key describes the candidate, independent of successful placements in
// other slots. The source stays out of the ordinary saved-row format.
export const autoDecorationSources=new WeakMap();

export function markAutoDecoration(row,pass,...parts){
 autoDecorationSources.set(row,'v1:'+pass+':'+parts.join(':')+':'+row.kind);
 return row;
}
