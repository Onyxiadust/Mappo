# RS-12 · Shared geometry without a renderer

Owner approval on 12 December 2026 covers implementation, publication on the existing [draft PR #165](https://github.com/Onyxiadust/Mappo/pull/165) and full Scout. Entry dfef24572d501cf54423c2aa3e8b43ad8802038e passed [33/33](https://github.com/Onyxiadust/Mappo/actions/runs/49010387761). The entry offline HTML has SHA-256 13d7c8b416697cd1108404d1ee59a6053167f6059be23634a373dd448de5bab7. Keep that executable and revert this batch as a unit for rollback.

Scope A1. Move the warped-image mesh calculation beside the image frame functions in world-structure. Use it from scatter, vertex preview and the renderer. Separate the water data limits from archive orchestration in world-primitives. Preserve API 0.72.0, Schema 12, portable formats, numeric order, work limits of 2M Review and 4M Apply, CI topology and deadlines. Verify exchange Q05, warped stamps Q06, connected 2K Q09 and illustrated 2K Q10. Watch for changed projection order, work charges, validation errors, lost brushes and duplicate names in the standalone. No change to geometry law, save acceptance, permissions, history or rendering policy. RS-13, Grand, merge and release remain separate.

### Entry and prediction

The previous audit counted 110 modules, 607 directed pairs and a mutually reachable group of 23. Independently linking the RS-11 build found 112 modules, 630 distinct directed pairs and the same group size. On a disposable copy of the graph, deleting only scatter → renderer reduced the group to 22. Removing water → archive alone left it at 23. Removing both predicted 22 with all 112 modules still reachable. The existing scatter → structure and water → primitives edges can carry the same operations. The water law and the geometry validator exchange prepared geometry, indexed obstructions, bridge decks and exact predicates. Cutting that edge by omission would bypass real checks. Leave those calls intact.

## Result

The [independent import check](../../../scripts/development/royal-stewardship-rs12.mjs) resolves the maintained Engine F paths from preview-app, reuses the RS-07 compiler comparison, deduplicates directed pairs and groups modules that can reach each other in both directions. The [observations](../metrics/royal-stewardship-rs12-observations.json) retain all 112 sorted paths with their final imports, both change sets, group membership, renderer reachability, control hashes and work. Reverse the two change sets to recover the entry pairs.

| Standalone | Modules | Directed pairs | Largest mutually reachable group | Domain imports of views | Views reachable from scatter |
|---|---:|---:|---:|---:|---:|
| RS-11 | 112 | 630 | 23 | 1 | 1 |
| After moving the mesh | 112 | 628 | 22 | 0 | 0 |
| After sharing serialized data limits | 112 | 628 | 22 | 0 | 0 |

The renderer left the group. The other 22 members remain coupled. This is an isolation improvement. It establishes no frame-rate or edit-speed gain.

- The moving-least-squares mesh now lives beside its coordinate conversion in world-structure. The renderer delegates its existing public helper to the same calculation used by scatter and vertex previews. The renderer no longer imports the diagnostic module directly. Browser canvases, drawing and image caches stayed in the renderer. The immutable RP-10 comparison renderer retains its own original implementation.
- Water now gets byte, depth, value-count and token ceilings from the dependency-free world-primitives module. The archive uses those same numbers and retains its own zoom range. No import through the archive is needed to read the limits. Other paths to the archive remain through land edits and access recovery.
- All 56 active engine files remain in the inventory. Six changed engine entries have new hashes. The build, loader, workflows, timing gates and frozen source trees are unchanged. The [candidate record](../metrics/royal-stewardship-rs12-candidate.json) identifies the 2,154,767-byte HTML, SHA-256 4747dbef94b5276f748f6ad6930071d84cd10ce9aec612a013782f78a9bd0536. The test chain also rebuilds the previous standalone and its RP-10 comparison from their pinned revisions.

## Observed behavior

**Q05 · Exchange.** At entry, after mesh extraction and after the limits change, use the same generated format 1–8 inputs, lake variants A/B/C and four stored RS-05 fixtures. Compare decode and encode charges and canonical SHA-256 from identical bytes. Reopen and encode again. All matched. Declared A and omitted B converged on the same output. Unknown C refused with UNSUPPORTED_CAPABILITY. Each older scatter file retained its bytes. Both browsers transferred format 2 and 8 downloads in both directions, including the missing-water repair. Refusal preserved the current edit and history. Water accepted 4,094 plain characters plus JSON quotes for 65 work units and rejected one more character after one unit. Depth 64 passed and 65 refused.

**Q06 · Warped stamp.** The first isolated import on RS-11 reached preview-renderer and was blocked as expected. In a fresh process with no document, the candidate can evaluate the original grove with every preview import blocked. Mesh digest, bounds, instance digests and charges matched entry. Stamp bounds cost 1,605 units. Original placement produced 12 stamps at 13,971 units. Corrected placement on a separate copy produced four at 14,574. The saved source kept its algorithm. Browser checks covered signed axes, white and transparent warp samples, rotation, panning past the previous cutoff, excluding forest-west:42:-2:1, Undo/Redo and reopening in the other browser.

**Q09 · Connected city.** All 31 host controls matched RS-11 for input, action, effect order, work, refusal and replay where applicable. Direct and coordinated moves of building 72 by one metre updated access 73 and survived cancel, repeated review, Apply, Undo/Redo, Save and reopen. Both engines passed the 128, 512 and 2,048 building journeys. Controls retained two geometric conflicts, an access conflict, invalid permission, missing consent and three stale reviews before successful recovery. The 0/3/4/5-lake inputs are externally composed. Four successive lake creations were separately applied to one city and reopened. Sparse copy remains near the limit at 3,823,004 of 4,000,000 Apply units.

The 11 cumulative waterfront actions passed in both engines, from putting water below an existing road through automatic crossings, bridge appearance and size changes, island, banks, bend, wet split and moving water away. The tests verified cancellation, conflict highlighting and recovery, GEOMETRIC_CONFLICT for an occupied site, Undo/Redo and reopen. As an additional historical comparison, each project digest, work receipt and refusal matched the retained RS-10 waterfront run on the same input in each engine. The observations name that separate baseline explicitly.

**Q10 · Illustrated city.** Chromium 141.0.7390.37 and Firefox 153.0 used the offline build at 1600 × 1000. The 2K journey selected roof 72, fitted and zoomed the city, saved and reopened. Individual startup plus Open times under concurrent testing were 4,413 ms and 3,483 ms respectively. Compare each browser to itself at RS-11. All 20 local, Fit, Physical and detail-switch comparisons across the illustrated and flat fixtures had identical settled RGBA, camera, anchors, backing dimensions and frame counts. DPR 1 and 2, temporary backing fallback, hover, pending Save, click, replacement, cancel, Undo and resize passed. Six additional zoom pairs in each engine on the citywide pack restored the initial pixels with unchanged canvas inventory.

**Existing limit.** Calling the archive decoder directly without the host's geometry index exhausted the six-million-unit meter on the illustrated, flat and citywide 2K inputs at all three stages. This diagnostic bypasses the normal editor admission context. The actual editor host opened all three, saved each byte-for-byte with a fixed clock and reopened each. No budgets or validation rules were changed.

## Reproduction

Node 24 with both Playwright engines and the historical commits available. The normal five-file run passed all 249 tests. The focused current-engine runs passed 17 and 10 respectively with no skips. An earlier attempt to redirect the entire five-file set through the current loader produced 248 passes and one failure. It replaced the historical reader in the Format2 pre-adoption refusal control with the reader that supports that format. Untouched RS-11 reproduced that same failure with the override and passed without it. Both original test paths and assertions remain intact. The isolation and shared-limit regressions failed before extraction and passed afterward.

~~~bash
npm run build && npm run verify
node --experimental-vm-modules scripts/development/royal-stewardship-rs12.mjs
node scripts/development/royal-stewardship-rs12.mjs scatter
node --test tests/native-{world-archive,world-structure,imagery,waters,palette}.test.js
node --import ./scripts/development/native-current-tests.mjs --test --test-name-pattern='^RS-0[459]|^RS-10' tests/native-{public-api-history-capacity,waters,palette}.test.js
node --import ./scripts/development/native-current-tests.mjs --test --test-name-pattern='^Default F is the exact qualified candidate|^RP-10 renderer parity requires immutable reference|^RS-0[78]|^RS-1[12]' tests/native-{current-engine,palette-rp10,successor-regression,responsiveness}.test.js
for n in 04 05 10; do node scripts/development/royal-stewardship-rs$n.mjs; done
out=$(mktemp -d)
node scripts/development/royal-stewardship-rs08-fixtures.mjs "$out"
node scripts/development/royal-stewardship-rs08-controls.mjs "$out"
node --input-type=module -e 'import {buildRoyalStewardship11Baseline} from "./scripts/development/royal-hands-on.mjs";process.stdout.write(await buildRoyalStewardship11Baseline())' > "$out/entry.html"
for engine in chromium firefox; do
  for mode in check interrupt stress; do
    node scripts/development/royal-stewardship-rs11.mjs "$out" "$out/entry.html" "$engine" "$out/entry-$engine-$mode.jsonl" "$mode"
    node scripts/development/royal-stewardship-rs11.mjs "$out" artifacts/native-preview/mappo-new-world.html "$engine" "$out/current-$engine-$mode.jsonl" "$mode"
  done
  node --input-type=module - "$engine" <<'JS'
import {chromium,firefox} from 'playwright';
import {qualifyWaters2kBrowser} from './scripts/development/royal-waters-2k-browser.mjs';
const engine=process.argv[2],browser=await ({chromium,firefox}[engine]).launch();
try{await qualifyWaters2kBrowser(browser,engine);}finally{await browser.close();}
JS
done
~~~

Compare input hashes first. For generated envelopes take one copy from envelopeCases and lakeVariants and reuse those bytes at each revision. For the graph comparison feed the RS-07 JSON of each checkout to the dependencies function in the RS-12 script. For browser comparisons match scene, view, density, camera, anchors, RGBA hash, paints and surfaces within each engine. The [PR checks](https://github.com/Onyxiadust/Mappo/pull/165/checks) and owner handoff identify the published commit and full hosted result independently of these local runs.

### Qualification correction

The [initial run on c91ef71f](https://github.com/Onyxiadust/Mappo/actions/runs/49013306539/job/150757605361) failed two routing assertions on shard 4. The two new current-engine tests were missing from the fast catalog. The classifier escalated ordinary pushes to complete qualification because the registrations were incomplete. Reproduced both failures locally, registered both cases in the existing fast suite and reran all 23 tests in tests/native-browser-tiers.test.js successfully. The only correction is catalog registration and this record. Test bodies, workflows, budgets, shard assignments, thresholds and standalone bytes remain unchanged. The corrected commit requires its own complete run.
