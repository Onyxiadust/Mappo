import {roxEngine} from "./engine.js";

// The original Studio worker runs the complete, offline, classic script.
// Blob URLs have no page fragment. Pass only a fixed switch from the loader.
export const nwStudioBundle=roxEngine.workerSource(globalThis.document?.currentScript?.textContent);
