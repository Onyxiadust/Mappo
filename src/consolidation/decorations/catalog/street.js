// catalog · street
import {
  dailyField,
} from "./daily.js";

export const streetSizes={...dailyField(1),bench:[2.15,.72],lantern:[.85,.85],signpost:[1.64,1.12],fountain:[3.8,3.8],urn:[.94,.94],stall:[3.25,2.42],hitch:[2.55,.52],trough:[2.45,1.02],notice:[1.86,.86]};

export const streetNames={...dailyField(0),bench:'Bench',lantern:'Street lantern',signpost:'Signpost',fountain:'Stone fountain',urn:'Flower urn',stall:'Market stall',hitch:'Hitching rail',trough:'Water trough',notice:'Noticeboard'};
