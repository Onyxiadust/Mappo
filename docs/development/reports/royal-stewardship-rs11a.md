# RS-11A · One redraw per frame and faster close views

The owner approved the first correction to RS-11 on 12 December 2026. [Draft PR #165](https://github.com/Onyxiadust/Mappo/pull/165) entered at 77e20f224aa1f50049a5afa0e1dbaee5771fe480, [Scout 33/33](https://github.com/Onyxiadust/Mappo/actions/runs/49016969673). The independent RS-14 assessment held combined sign-off after two Chromium draw-count failures. The letter identifies a follow-up to the existing batch. There is no automatic next batch.

Scope covers B1, close-view rendering, and the editor's selection refresh after 2K moves. Protect Q06, Q08, Q09, Q10 and Q12, including hover, masks, picking, history and the exact image after idle. Keep the coordinated and direct operations distinct. No changes to the schema, API, geometry, limits, permissions, runner count, schedules, deadlines or release status. Roll back this batch together to the entry build if an authored view, interaction or accepted result diverges. The existing branch and completed-batch Scout are authorized. Independent reassessment, Grand, merge and release remain separate.

[Build and renderer reference](../metrics/royal-stewardship-rs11a-candidate.json) · [Measured results](../metrics/royal-stewardship-rs11a-results.json) · [Raw local observations](../metrics/royal-stewardship-rs11a-observations.json.gz)

## Two different ways to count two draws

The RS-14 reduced-detail DPR 2 check counted two draws 583 ms apart. Its final pixels were correct. The citywide stress check stopped before its timestamps were saved. Both retries passed. A delayed browser observer can see both the movement and a later draw that restores artwork. The precise cause of the original stress failure remains unknown.

The new offline observer identifies the actual 160 ms timer armed inside a drawing callback and the specific frame requested when it fires. All fills and timestamps are retained. Only a later frame requested by that timer qualifies as restoration. A new wheel can take over a queued restore, which must then arm a fresh timer on the overview. The checks reject synchronous paints, duplicate fills, extra moving frames, stale timers, unexpected restores, missing settled detail and restores on the same frame. The unchanged delay starts after submission.

The separate hover reproduction found a real duplicate. On both browsers the previous build painted the map, then painted it again at the same animation timestamp for the highlight. This happened on tab return and when a pointer moved just after idle scheduled the full drawing. The queued callback now uses the latest pointer under the aligned camera, cancels its redundant callback and draws the highlight with the map. Immediate scene updates keep their existing behavior.

| Offline 2K reproduction in each browser | Entry | Candidate |
| --- | --- | --- |
| Restore visibility, then hover at center | 2 draws in one frame | 1 draw, building hover |
| Three +500 center wheels, then hover after timer fires | 1 moving, 2 settled together | 1 moving, 1 settled, junction hover |
| New wheel between idle timer and restore | Pending ticket reused | New camera and new timer verified |
| Delayed read of DPR 2 reduced detail and final citywide burst | Observer sees 2 draws | Exactly 1 moving and 1 later restore |

All four interleavings matched entry pixels, camera, hover text and empty history in each browser. The new detector failed on the entry artifact for actual duplicate drawing. The ordinary burst series matched all 20 entry images and camera results. The delayed checks matched eight more view cases across both engines. Each citywide run retained six burst traces, returned to the original pixels and camera and kept the same surface dimensions. Immediate Save and pick, keyboard zoom, pan, lost capture, zero-size recovery, simulated DPR 4 → 2 → 1, replacement, cancellation and Undo passed.

## Rendering and 2K editing

- In Chromium, sampling the illustrated close view pointed to procedural shorelines and a ground copy. A body whose entire bank misses the backing surface can skip the two shoreline composites. The conservative bound includes every outer and inner vertex, half the widest round stroke (3 m) and two backing pixels. Unusual transforms and blend modes retain the full path. All bodies remain in water fills, exclusion masks and region logic.
- Palette water still receives its pre-water snapshot for opacity. Procedural water needs no copy. The renderer uses the existing vertices for a single solid footprint instead of allocating the same points again. No new cache or lower detail.
- The selector now avoids clearing and restoring an already valid selection when retaining a view with exactly matching IDs, order and labels. Changing a junction label, inserting or deleting records, reordering rows and replacing a city still reconcile the list. The accepted view still selects the final IDs.
- The separate instrumented picker-only experiment alternated two versions across four pages in each engine. After two warmups per page, 12 measured refreshes per version gave median refresh times of 388.2 → 232.5 ms in Chromium and 383 → 246 ms in Firefox. This measures the editor refresh only. Full Review and Apply include preparation, validation and publication.
- A 2K move of building 9998 with junction choices 10052 and 10053 preserved the project, every picker row and retained DOM node, UI selection, canvas, Undo and Redo. Coordinated Review and Apply work matched entry, 1,152,786 / 3,244,931 units in Chromium and 1,153,708 / 3,243,928 in Firefox.
- The paired water check matched all 192 full RGBA comparisons, including stationary and first moving frames at DPR 1 and 2. It covered holes, overlapping polygons, translucent materials, bank boundaries, a bridge and the illustrated city. Viewport surface limits remain in place.

## Measured navigation

Use the frozen RS-08 illustrated city with 2,048 served buildings, 8,248 entities, 8,448 relations, four water bodies and six spans. Its SHA-256 is d244c89024b76c73542d68d2140c2272da81ac5eb1cbc2dcf85dd3a484c7a649. The standalone is MappoStudio 0.4.0-dev, API 0.72.0, Schema 12. Entry SHA-256 f86a397242fa917f888c78b8b0f11968b9578a2a01150434e263da5a681cc401. Candidate SHA-256 878ae09e3d2991315f3e323c0b8ce91a99cad5115816d2617bf217e6ffbc0e82, 2,159,177 bytes.

Shared Xeon 8573C, Debian 13, Node 24.24.0, headless Chromium 141.0.7390.37 and Firefox 153.0 at 1600 × 1000, DPR 1. Each browser ran three pairs of fresh sessions. The original launcher always ran entry first in Chromium. Firefox ran candidate first in pairs one and three and entry first in pair two. Chromium results may include order effects. The archived timestamps establish this order. The replay below follows those timestamps. Use the saved camera, then Fit. Alternate trusted center wheels of −60 and +60. Check each live camera from the mounted Save control. Exclude one cold and three warmup events per session and view. Use nearest-rank statistics on 300 measured events per view, version and browser.

| Browser and view | Entry work, median / p95 / max (ms) | RS-11A work, median / p95 / max (ms) | Work p95 change | Two-frame p95 (ms) |
| --- | ---: | ---: | ---: | ---: |
| Chromium close | 79.9 / 153.1 / 246.3 | 22.2 / 37.5 / 70.4 | -75.5% | 167.2 → 68.8 |
| Chromium Fit | 22.8 / 48.6 / 227.3 | 22.3 / 47.6 / 100.6 | -2.1% | 78.7 → 84.3 |
| Firefox close | 56 / 94 / 207 | 36 / 69 / 205 | -26.6% | 106 → 82 |
| Firefox Fit | 53 / 111 / 202 | 50 / 94 / 192 | -15.3% | 128 → 107 |

All four p95 values remain above 33 ms. Close views show the clearest improvement. Chromium Fit active work changed little relative to session variation. Its two-frame p95 rose from 78.7 to 84.3 ms.

Active work includes the handler and the drawing callback. The separate two-frame time approximates a presentation opportunity and excludes idle restoration. Milliseconds on this shared host cannot establish physical display latency or desktop frame rate. The 33 ms goal applies to active p95, not median time. Cold, warmup, per-session p95, variance, load and input records accompany the report.

### Checking the effect of run order

A separate run reversed order in the second pair in both browsers. Each cell has two fresh sessions and 200 measured events, with the same cold and warmup exclusions. The first pair started with the candidate in Chromium and the entry in Firefox. Keep these results separate from the three original pairs.

| Browser and view | Active p95 before → after (ms) | Two-frame p95 before → after (ms) |
| --- | ---: | ---: |
| Chromium close | 131.1 → 53.3 | 141 → 95.2 |
| Chromium Fit | 30 → 30.6 | 52.1 → 57 |
| Firefox close | 109 → 55 | 128 → 69 |
| Firefox Fit | 67 → 64 | 84 → 74 |

The reduction at close zoom held in both orders. Fit showed little change in this check. The two-frame result in Chromium Fit was slower in both comparisons.

For end-to-end editing, use the frozen RS-08 browser script in edit mode on the connected 2K city. Each iteration starts from the same file and moves building 9998 by 1 m with coordination enabled. Verify both affected IDs, accepted location and one Undo step. Time Review and Apply separately from click through the second callback. Exclude import, one cold move and two warmups per session.

The first three pairs used 34, 33 and 33 measured moves per build and browser. Chromium always ran the candidate first. Firefox ran entry first in pairs one and three. Some final entry trials overlapped unrelated local checks. Repeat separately with 16 moves per session over two pairs, reversing order in the second pair, starting with entry in Chromium and candidate in Firefox. All 528 measured moves succeeded with the same per-browser work charges.

| Browser and operation | Original median / p95 before → after (ms), 100 per build | Reversed order median / p95 before → after (ms), 32 per build |
| --- | ---: | ---: |
| Chromium Review | 919.4 / 1543.8 → 830.1 / 1213 | 738.4 / 994.2 → 773.2 / 1090.6 |
| Chromium Apply | 978.3 / 1604 → 780.9 / 1151 | 785.6 / 1021.5 → 686.8 / 1041.2 |
| Firefox Review | 1015 / 1532 → 996 / 1569 | 863 / 1295 → 851 / 1329 |
| Firefox Apply | 1090 / 1661 → 948 / 1505 | 944 / 1347 → 834 / 1059 |

Apply medians improved consistently. Review and upper-tail timings varied with order and load. Neither operation reached the 500 ms goal on this host.

## Preservation and coverage

The same 31 host controls reproduced the RS-14 inputs, actions, effects, work, refusal status and 16 round trips. Sparse copy remains close to the Apply limit. The uninterrupted Q12 journey passed both ways. Building 72 and path 73 moved, the river and bridge changed, the roof was realigned, and a stale painted draft survived revalidation, cancelled Review and cancelled replacement. Its pending shape stayed out of Save. Explicit Apply, Undo, Redo and cross-browser reopening reproduced the earlier result. Only savedAt changed in the real final downloads. Applying that first move still consumes 99.42% of the work limit in Chromium and 99.39% in Firefox.

Focused verification included 72 tests across the current engine and editor, plus the historical and active Quickening UI checks. Counts overlap. The RS-03, RS-05, RS-10 and RS-13 controls passed. All 20 mounted lifecycle checkpoints per browser matched RS-13. The first host run stopped because its scratch fixture directory lacked the manifest. The complete rerun used the frozen inputs. A first diagnostic picker trace read an incorrect work property. The corrected replay requires positive bounded charges and exact equality.

The Quickening UI observer now accepts the named legacy and active painter signatures and pins the changed selection helper before replacing it in a private comparison. The separate Grand history control already failed to find its historical codec in the active entry bundle. That mismatch remains outside this UI correction. Preserve the old codec and plan a dedicated comparison before Grand. No Grand run or full-coverage credit is claimed. Use the published commit's Scout status for hosted qualification. Return the changed candidate for independent assessment.

## Scout correction

The published [implementation](https://github.com/Onyxiadust/Mappo/commit/eae0ce49583e096cbe401d7452f054cc52273cea) matches local tree 28d9626516f1e595dc14710696e78c4b46e733dd. The first [Chromium law job](https://github.com/Onyxiadust/Mappo/actions/runs/49022673352/job/150787863103) failed in RCV-09A. The test released a paused file read and polled a completion flag that did not yet exist. This prevented the check for discarded artwork. The owner approved the test and report correction on 12 December 2026.

The test now initializes the flag, asserts a pending read, verifies cancellation before release, waits for the actual native read to finish, then checks after another frame that the desk remains closed, nothing is retained and no artwork was published. The HTML hash, coverage, deadlines and runner policy remain unchanged. The new run must pass all required jobs independently.

The [next Chromium run](https://github.com/Onyxiadust/Mappo/actions/runs/49023630534/job/150791039352) passed G05–G08 and stopped at the corresponding preset cancellation check P08. Its separate completion flag had the same first-poll race. The same pending, cancelled and finished checks now cover the preset read. The test still checks for unchanged project and history, no retained text or choices, replacement and a competing edit. Neither run qualifies the branch.

## Reproducing the navigation and image comparisons

Use a clean checkout with the pinned baseline commit in local history and both Playwright browsers installed. In Bash, run the following from the repository root.

```bash
npm run build && npm run verify
node --experimental-vm-modules scripts/development/royal-stewardship-rs07-graph.mjs
out=$(mktemp -d)
node scripts/development/royal-stewardship-rs08-fixtures.mjs "$out"
node scripts/development/royal-stewardship-rs08-controls.mjs "$out"
node --input-type=module -e 'import {buildRoyalStewardship13Baseline} from "./scripts/development/royal-hands-on.mjs";process.stdout.write(await buildRoyalStewardship13Baseline())' > "$out/entry.html"
html=artifacts/native-preview/mappo-new-world.html
probe=scripts/development/royal-stewardship-rs11.mjs
for e in chromium firefox; do
  for mode in check race late interrupt stress; do
    node "$probe" "$out" "$html" "$e" "$out/$e-$mode.jsonl" "$mode"
  done
  node scripts/development/royal-stewardship-rs11a.mjs "$out" "$out/entry.html" "$html" "$e" "$out/parity-$e.jsonl"
  for mode in check late; do
    node "$probe" "$out" "$out/entry.html" "$e" "$out/entry-$e-$mode.jsonl" "$mode"
  done
  node scripts/development/royal-canvas-rcv09a.mjs "$e" law
  node scripts/development/royal-canvas-rcv09b1.mjs "$e" law
done
node --import ./scripts/development/native-current-tests.mjs --test --test-name-pattern='^RS-11|Quickening accepted options' tests/native-{preview,responsiveness}.test.js
```

For the failing control, run the race probe on the earlier build. Require the specific extra-paint assertion in both engines and inspect the four recorded interleavings in each trace. The earlier build records all four before evaluating the assertion.

```bash
for e in chromium firefox; do
  if node "$probe" "$out" "$out/entry.html" "$e" "$out/entry-$e-race.jsonl" race > "$out/entry-$e.log" 2>&1; then
    echo "Unexpected pass on the entry build"
    exit 1
  fi
  grep -F 'unexpected extra paint' "$out/entry-$e.log" || exit 1
done
```

Run one timing series per engine in parallel after the other checks finish.

```bash
measure_navigation() {
  local e=$1 i build page order
  for i in 0 1 2; do
    order='entry candidate'
    if [[ $e == firefox && $i != 1 ]]; then
      order='candidate entry'
    fi
    for build in $order; do
      page=$html
      if [[ $build == entry ]]; then page="$out/entry.html"; fi
      node "$probe" "$out" "$page" "$e" "$out/profile-$build-$e-$i.jsonl" profile "$i" || return 1
    done
  done
}
measure_navigation chromium & chromium_id=$!
measure_navigation firefox & firefox_id=$!
wait "$chromium_id" && wait "$firefox_id"
```
