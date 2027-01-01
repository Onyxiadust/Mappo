// persistence · ground
import {
  NW_CANVAS_SCHEMA,
} from "mappo:native";
import {
  yardNumber,
} from "../../decorations/persistence/yard-schema.js";

NW_CANVAS_SCHEMA.properties.groundCoverage=yardNumber(0,100);

NW_CANVAS_SCHEMA.properties.groundDetail=yardNumber(0,100);
