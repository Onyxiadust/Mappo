// ground · item
import {
  resolveGroundDetail,
} from "../ground-detail.js";
import {
  vergeDensity,
} from "./settings.js";

export function itemGroundDetail(item, record = item.r) {
  return resolveGroundDetail(item.parcelId, item.surveyIndex ?? item.index, item.r.kind, vergeDensity, record.groundDetail);
}
