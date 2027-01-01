import {nwMountPreview} from '../native/preview-app.js';
import {automaticGround, resolveGroundDetail} from './landscape/ground-detail.js';

// Only the private pilot exposes these pure calculations. The native entry
// also dispatches Studio and Placement messages in a dedicated worker.
if (globalThis.document) {
  Object.defineProperty(globalThis, '__rco02', {
    value: Object.freeze({automaticGround, resolveGroundDetail})
  });
}
nwMountPreview();
