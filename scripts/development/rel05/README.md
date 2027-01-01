# REL-05 · The Earthshaper

Local research, 21 December 2026. The prototype accepts empty rectangular test land only. It has no connection to the live document, editor UI, generator or storage. The standalone MappoStudio build was rebuilt and verified byte-identical to REL-04. The companion HTML figures come from the accepted experimental meshes.

## Rules for intersecting edits

Each operation uses whole-metre bounds and integer millimetre heights. Process edits in order. Raise and lower add a rounded dome. A signed ridge follows the long side of the rectangle, with a negative value cutting a valley. Flatten sets the absolute height of interior vertices and leaves a one-cell transition to the existing perimeter. Blend moves each interior vertex toward its four original neighbours by the specified percentage. All these operations preserve the boundary. Two metres is the narrowest smooth span because the one-metre lattice needs an interior point.

A cliff adds a signed step across the entire rectangle, preserving independent heights at the rim. Cliffs may nest or remain separate. Smooth edits strictly inside a cliff are allowed. Touching or crossing an existing rim is refused. This deliberate restriction prevents accidental smoothing across a drop. Empty selections, no-ops, invalid heights and nonempty entity lists are rejected. There is no support for importing an existing map with occupancy or attachments.

The accepted state retains separate vertex changes and per-cell steps. Preview builds an immutable mesh. Apply recomputes from the accepted state and compares every coordinate and support before replacing the state. Cancel discards the draft. Undo rebuilds from earlier operations and redo reapplies them. A different accepted edit removes redo. A stale or foreign draft cannot be applied.

## Historical evidence and limits

Nine new tests and 27 prior test executions passed. The REL-04 replay matched its 32,217 recorded comparisons and 29,137 edit and restore samples. Those earlier recordings cover flat and stepped World terrain. The new tests cover a narrow valley beside a plateau, road and foundation queries, overlap, smoothing, nested cliffs, cancellation, failed requests, mutation, and exact history replay. All six illustrated cases individually checked preview, Apply, Undo and Redo. Firefox opened the standard build and all six figures without page errors. No CI, live integration or GitHub submission.

This is a small-fixture implementation. The entire triangle index is rebuilt after each edit. Undo replays prior operations. The 16 MiB raw coordinate estimate bounds fixture allocation only and excludes object and index overhead. No production speed or memory guarantee follows from that check. Arbitrary contours, partial-metre control spacing, large-map incremental rebuilds, operation history limits and occupancy validation require future design.

## Reproduce

For a new browser check, open the generated figures in Chromium and retain the browser version with the results. The original browser observation above belongs to the December 2026 run.

Use the included development files in a scratch copy of Mappo at the current New World worktree, based on e4197266. The code imports the native coordinate limit and native reference geometry. From scripts/development/rel05 in that copy, run with Node 24.24.0.

~~~bash
node --test ../rel02/ground.test.mjs ../rel03/bands.test.mjs ../rel04/*.test.mjs earth.test.mjs
node ../rel04/verify.mjs ../../../rel03-traces > check.json
cmp check.json ../rel04/verification.json
node examples.mjs terrain-examples.html
~~~

## Storage decision for later review

No format change is authorized or implemented. The prototype refuses to save. Keep REL-06 in memory. Before integration, consider an optional versioned list of ordered sculpt operations attached to an identified base surface. Freeze operation semantics and bind the record to the base revision so changes to generator output cannot silently move an old edit. A sketch of the payload follows.

~~~json
{"format":"mappo.sculpt","version":1,"spacingMm":1000,"ops":[{"op":"raise","area":{"x":2,"y":1,"w":12,"h":10},"amountMm":4000},{"op":"flatten","area":{"x":4,"y":3,"w":8,"h":6},"heightMm":3000}]}
~~~

The compact payload is 128 UTF-8 bytes for the first edit and 194 bytes for both. Storing both payloads as before and after history would cost 322 bytes before production metadata, base identity, references and archive overhead. The second operation alone is 65 bytes. Actual host history costs remain unmeasured. Never serialize indexes or generated triangles.

Require separate D15 approval before any change. Preserve existing Schema 12 documents without this feature byte-for-byte. Require explicit reader capability for sculpted terrain. Fail closed on unsupported versions, invalid operations, excessive replay work, missing base identity and geometry mismatches. Test stable reopen, rejection atomicity, undo/redo, archive limits and replay across builds. Keep the original file available for rollback and refuse any attempted downgrade that would lose work. No older schema migration.
