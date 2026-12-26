# REL-06 · Foundations of Stone

Local experimental planner. Run from the repository root with Node 24.24.0.

```bash
node --test scripts/development/rel0{2,3,4,5,6}/*.test.mjs
node scripts/development/rel06/examples.mjs /tmp/REL-06-Foundations.html
```

Use foundation(mesh, site, limits) for an individual proposal or chooseSite(mesh, world, candidates, limits) to try ordered street lots. The latter uses nwStreetHome on a disposable copy. No seed draws, changes to accepted geometry, application of earthwork, generation activation, UI or persistence. The candidate receives an absolute floor height tied to its entrance and the maximum cut and fill across all triangles in its footprint. padSection samples the proposed level pad including concave corners. Decorative buildings can stand without a path.

The caller supplies tolerances. The examples exercise 1.2 m cut and fill, 25% along the path and 10% across it. These are test inputs only. Production rules remain undecided. Keep native geometric, water, clearance, ownership, road connection and permission checks authoritative. This extra terrain check assumes valid native candidates and conservative interior parcel clearance. Unsupported multipart footprints, holes and cliff crossings are refused. This pass does not grade adjoining properties, alter roofs, create retaining walls or establish a valid road connection. Cloning each candidate is for correctness experiments only.

For the earlier compatibility replay, create a temporary trace directory and run REL-03 capture.mjs with that directory followed by REL-04 verify.mjs with the same argument. Captured files are generated locally. Existing tests under scripts/development are standalone experiments outside the native qualification inventory.
