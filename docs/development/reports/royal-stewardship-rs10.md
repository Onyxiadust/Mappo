# RS-10 · Direct movement at city scale

Approved 12 December 2026 on [PR #165](https://github.com/Onyxiadust/Mappo/pull/165). Entry 97ee7ddb65d40a2cbb81cd4765602a171c8749c7 passed [33/33](https://github.com/Onyxiadust/Mappo/actions/runs/49002875699). Entry HTML SHA-256 6988f61c5f8e57c375298c44c1090775154b88a49f309dc1c15c148f7764e0ce.

Scope M1. Share bounded read-only preparation for direct movement of served buildings in the active editor. Preserve the direct resolver, access provider and road connection, consent order, independent validation, replay, Schema 12 and API 0.72.0. Keep the 2M Review, 4M Apply and 6M preparation limits. Risks include stale facts across edits, changed refusals and shifting work to Apply. Compare both modes, Q08, Q09 including the RS-09 water cases, Q11 and Q12. Use focused checks and completed-batch Scout on the existing branch. Revert the batch together to restore the entry build. No migration, RS-11, Grand, merge or release.

With unified, access repair and adaptive movement off, the editor dispatches translate-direct. The public API admits the same operation with targetId, dx and dy. Both call previewMove. The direct builder normalizes the displacement itself. Only previewCoordinated invokes the strategy chooser. Entry direct movement of buildings missed both the infrastructure scope and the qualified coordinated scope. At 128 buildings, relationships alone consumed 794,085 inside the 797,760 candidate units and 842,348 inside the 923,762 canonical units. No Review index or preparation was present. At 512 and 2,048, candidate construction exhausted Review before independent proof.

## What changed

Only the active editor host changes at runtime. During the existing metered lookup it now admits an explicit move of an access-required building to the same spatial checks used by infrastructure. Other targets and profiles keep their old selection rules. The direct call still uses nwBuildTranslation, nwVerifyTranslationDelta and independent connectivity checks. No coordinator, repair, access loss, clearance or reconstruction is enabled. No workflow, runtime export, format, limit or fallback policy changed.

The Review index closes before the independent proof. Route bounds and the relationship grid narrow the candidates for exact tests. The existing local geometry shortcut declines this connected building, so the metered indexed check handles it. One indexed geometry check completed on each cold direct Review. Each Apply rebuilt from the accepted project with four fresh scopes, two completed geometry calls and zero reused indexes. The normal immutable encoding cache is tied to the accepted object. Cancellation resets the index and permits the same base to reuse its prepared fragments. Changes of revision or world cannot reuse that preparation. Setup uses the existing per-base budget, including upgrades to a full movement district. Its exhaustion retains the current bounded fallback. There is no second translation attempt.

## Q09 · Same direct request

Generate 16, 64 and 256 tiles with buildUnitedCityDocument and capacityAudit true. Load identical JSON bytes into fresh editor hosts. Choose the first building in array order, e:00000000000000000000000000000002:72. Request dx 0, dy 1. The coordinated comparator explicitly disables clearance and reconstruction. The two effects in order are translate 72 and reshape access path 73. The building moves from (10, 8) to (10, 9). Its entrance moves from (13, 8) to (13, 9). The opposite end stays at (13, 3). Binding 99, connection 100 to road 70 and every other relation remain unchanged.

The [candidate seal](../metrics/royal-stewardship-rs10-candidate.json) identifies the exact offline build. The comparison uses the [RS-08 observations](../metrics/royal-stewardship-rs08-observations.json.gz) and a fresh entry trace. Counts are work units. The setup column is separate from Review. Entry had no direct setup. Repeating direct Review after Cancel charged the same Review work with no new setup. Both routes produced identical Apply charges on the candidate.

| Buildings | Entry direct Review | Entry direct Apply | New direct setup | New direct Review | Coordinated Review | New Apply |
|---:|---:|---:|---:|---:|---:|---:|
| 128 | 1,731,342 | 2,441,192 | 144,036 | 73,839 | 69,563 | 202,373 |
| 512 | Exhausted | Unreached | 577,684 | 293,789 | 273,003 | 809,327 |
| 2,048 | Exhausted | Unreached | 2,312,750 | 1,173,587 | 1,085,857 | 3,238,469 |

The 128-building reduction is 95.7% for Review alone and 87.4% including first setup. At 2,048, direct Review has 826,413 units left and Apply has 761,531 left. Setup is material. The simplification saves 806,512 setup units compared with the coordinated district at this size. The RS-08 sweep also passed direct and coordinated Apply, Undo, Redo and reopen at 8, 1,024 and 2,304 buildings. At 2,304 direct used 1,320,220 / 3,643,323.

The Royal Ledger records direct normalization and record discovery inside candidate construction. For 2,048 buildings that stage used 949,420 including 891,024 in relationships, of which geometry used 716,279. Independent delta and connectivity proof used 82,739, render planning 65,530 and canonical encoding 75,888. Apply reconstructed in 1,795,937, proved in 82,758 and encoded in 75,888 and 522,557. Nested charges overlap. Host totals also include metering outside those stages.

### Refusals and replay

The four initial tests failed at entry on missing Review setup/index or budget exhaustion. All five final RS-10 tests pass. A one-tile oracle compares the full scan with the active path for 14 displacements on each of eight served buildings. All 46 legal results, 31 relationship conflicts and 35 geometric conflicts agree, including ordered effects and diagnostic evidence. Moving 72 east one metre fails the road approach law. Only the expressly coordinated request can repair it, additionally affecting 100. Moving six metres down in Y intersects a road. Moving (+22, +2) overlaps another building. Direct rejects both.

The offline API checks in Chromium 141.0.7390.37 and Firefox 153.0 cover both modes at all three sizes, cold Review, Cancel, repeat, Apply, Undo, Redo and archive reopen. Compare the entire canonical project to an independent expected edit. Host and mounted work counts are recorded separately. Reversed IDs fail consent. Extra clearance on the direct request is invalid. Canceled, intervening and replaced-world reviews remain stale, including the same local IDs in world 4. The next legal request succeeds. The first browser probe compared timestamped exports across refusals. Saving refreshes savedAt, so the corrected probe compares the full public snapshot, revision and history and checks exported projects separately.

## Q08 · Sparse 2K

All four operations restored through Undo, Redo, save and reopen. Input SHA-256 4a9f66793046d40a947d61e0229fbf02131e7fefbe0e7c858d571dab6717a20f. Milliseconds are individual diagnostics under concurrent load.

| Operation | Effect suffixes in order | Review / Apply units | Review / Apply ms | Undo / Redo / reopen ms |
|---|---|---|---|---|
| Move | 100, 72, 73 | 1,292,484 / 3,515,927 | 1216 / 1377 | 1230 / 1119 / 1199 |
| Copy | 16704–16708 | 936,517 / 3,823,004 | 1092 / 1275 | 1137 / 1038 / 1322 |
| Split | 70, 16704, 16705, 104, 112 | 1,456,793 / 3,555,711 | 954 / 1221 | 1018 / 1118 / 1402 |
| Rotate | 71 | 1,452,539 / 3,593,811 | 1417 / 1302 | 1141 / 1265 / 1293 |

Copy still uses 95.6% of Apply. This existing pressure is unchanged. All 25 controls outside the six direct probes match the RS-09 entry for action, input, work, ordered effects and replay status.

## Q09 water, Q11 and Q12

All 31 host controls passed. Externally composed worlds with 0, 3, 4 and 5 lakes admitted the original access and building Reviews, plus last-lake retirement where present. In the continuous control four lakes were created, applied and reopened. The fourth used 1,562,764 / 3,490,191. The four RS-09 regressions include full replay and true contact refusals. Separate mounted runs in both browsers applied the fourth lake, repaired access with three distant lakes, and retired the fifth, each with Undo, Redo and reopen. These access checks use the original eastward probe independently of the Y movement.

Both mounted waterfront runs passed. All eleven successive project hashes per engine matched the [frozen RS-08 sequence](royal-stewardship-rs08.md) and the Node mirror. Water under road, road and path over water, appearance, width, length, island, banks, carrier bend, wet split and moving water away stayed exact. Both preserved the intentional GEOMETRIC_CONFLICT and recovery. No page errors. Chromium took 225,911 ms and Firefox 224,788 ms on the shared worker.

Q11 passed 33 focused checks, including exact and excessive sizes, history eviction, archive and artwork boundaries. Q12 passed in both engines with the continuous access, water, artwork, paint, canceled replacement and history sequence. Each browser reopened the other browser's export.

## Timing on the shared host

The [observations](../metrics/royal-stewardship-rs10-observations.json) include entry and candidate stages, actual requests, input hashes, browser work and raw trial timings. This is a development sample on the shared Linux Xeon 8573C. For the separate RS-08 timing fixture select building 9998 at (607, 2416), zoom 4, 1600 × 1000, DPR 1. Reimport before each trial. Check movement permissions, effects on 9998 and 9999, accepted displacement and history. Use trusted clicks and two animation frames as an opportunity for presentation. This clock cannot confirm actual display time.

Each mode and browser had one fresh session, one cold trial and two warmups excluded, then 20 measured Review and Apply pairs. Nearest-rank times in ms follow. Background work overlapped and the starting one-minute loads differed, 7.00 for direct and 9.72 for coordinated. RS-08 only timed the coordinated case. Direct previously exhausted Review on the scale controls. No direct timing speedup can be inferred. The 500 ms p95 desktop goals remain advisory and unmet here.

| Engine and mode | Phase | Median / p95 / max, two frames | Handler p95 | Driver p95 | RS-08 coordinated p95, two frames |
|---|---|---|---:|---:|---:|
| Chromium direct | Review | 1044 / 1287 / 1649 | 1258 | 1477 | — |
| Chromium direct | Apply | 992 / 1121 / 1278 | 1095 | 1217 | — |
| Firefox direct | Review | 1088 / 1445 / 1564 | 1437 | 1555 | — |
| Firefox direct | Apply | 1389 / 1745 / 1796 | 1735 | 1830 | — |
| Chromium coordinated | Review | 1082 / 1766 / 2129 | 1738 | 1884 | 1586 |
| Chromium coordinated | Apply | 1183 / 2106 / 2382 | 2085 | 2388 | 1567 |
| Firefox coordinated | Review | 1248 / 2392 / 3977 | 2379 | 2555 | 1871 |
| Firefox coordinated | Apply | 1274 / 2217 / 2274 | 2191 | 2525 | 1760 |

No failed, timed out or missing measured pairs. Coordinated tails were slower in this short run. Work matches RS-08 in both engines. A paired repeat with matched load is needed to attribute any timing change. The same host still spends substantial time in exact geometry and accepted-state validation. The two additional direct smoke trials per engine after tightening the mode checks passed separately and are excluded from the series.

## Reproduction and publication

The active graph, repeat build, immutable historical and renderer checks passed. The RS-07 and RS-08 focused tests passed. No skipped focused cases. Reproduce from the repository root with installed project dependencies and both browser engines.

~~~bash
npm run build && npm run verify
node --experimental-vm-modules scripts/development/royal-stewardship-rs07-graph.mjs
node --import ./scripts/development/native-current-tests.mjs --test --test-name-pattern='^Default F is the exact qualified candidate|^RP-10 renderer parity requires immutable reference|^RS-0[78]|^RS-10' tests/native-{current-engine,palette-rp10,successor-regression,public-api-history-capacity}.test.js
node --test --test-name-pattern='^RS-09' tests/native-waters.test.js
node --test --test-name-pattern='^RS-06|^RS-04|^RP-10 history boundary|^RCV-08D |^RCV-09C3A |^RCV-09A pack preparation|^RI-01 maximum' tests/native-{palette,palette-rp10,world-structure,waters,public-api-roads,imagery,workbench}.test.js
node scripts/development/royal-stewardship-rs03.mjs
node scripts/development/royal-stewardship-rs10.mjs
out=$(mktemp -d)
node scripts/development/royal-stewardship-rs08-fixtures.mjs "$out"
node scripts/development/royal-stewardship-rs08-controls.mjs "$out"
for series in direct edit; do
  for engine in chromium firefox; do
    node scripts/development/royal-stewardship-rs08-browser.mjs "$out" "$engine" "$series" 0 20 &
  done
  wait
done
~~~

The continuous waterfront uses qualifyWaters2kBrowser in the existing browser lanes. This record accompanies the completed-batch commit. Its permanent commit link and hosted Scout result belong in the [PR checks](https://github.com/Onyxiadust/Mappo/pull/165/checks) and owner handoff. Local observations grant no hosted credit.
