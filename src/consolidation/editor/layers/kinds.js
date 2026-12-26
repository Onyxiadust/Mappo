import {NW_INSPECT_KINDS} from "mappo:native";

// Decor belongs to the view. It has no entity kind in the project or saved map.
export const NW_ADMIN_LAYERS=Object.freeze([...NW_INSPECT_KINDS.slice(1),'decor']);
