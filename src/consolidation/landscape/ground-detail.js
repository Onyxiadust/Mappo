// The saved row's identity drives variation. Position, camera and slider
// history must not change its relative strength. Keep the UTF-16 key order,
// 32-bit products and final rounding of RDA-13C.
export function automaticGround(parcelId, index, kind, mapSetting) {
  const key = parcelId + ':' + index + ':' + kind;
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  }
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  const u = ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  return Math.round(mapSetting * (0.08 + 0.82 * u * u));
}

// Clearing the saved override restores Auto. An explicit zero hides detail.
export function resolveGroundDetail(parcelId, index, kind, mapSetting, override) {
  return override ?? automaticGround(parcelId, index, kind, mapSetting);
}
