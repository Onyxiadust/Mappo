// catalog · sizes
import {
  gardenSizes,
} from "../art/garden.js";
import {
  streetSizes,
} from "./street.js";

export const lifeSizes={...streetSizes,...gardenSizes,firewood:[3.25,1],laundry:[3.85,1.36],well:[3.25,1.75],cart:[4.15,1.65]};
