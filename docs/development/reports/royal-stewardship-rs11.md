# RS-11 · Responsive camera and bounded viewport surfaces

Approved 12 December 2026 on [draft PR #165](https://github.com/Onyxiadust/Mappo/pull/165). Entry 293a2de79bb6e8c827b56052afbe7c0a1476c262 passed [33/33](https://github.com/Onyxiadust/Mappo/actions/runs/49006515408). Entry HTML SHA-256 b4a1480c6ff0498aec84496195d0941184361c54a218a5838472ca620d9b18e0. Retain the [RS-08 measurements](royal-stewardship-rs08.md).

Scope B1, R2 and R3. Coalesce redraws with synchronous camera math in the editor, profile and adapt only temporary overview decoration, and bound the main canvas and intermediate surfaces. Preserve masks, selection, artwork, hit tests, final pixels, gestures, user preferences and accepted state. Cover Q06, Q08, Q10 and Q12. Risks include a lost final event, stale redraw after replacement, reduced idle detail, transient allocation spikes and backing scale leaking into CSS coordinates. Preserve Schema 12, API 0.72.0, budgets, browser lanes and deadlines. Use the completed-batch Scout on the PR branch. Revert this batch together to recover the entry. No GPU, worker, migration, RS-12, Grand, merge or release.

## Entry measurements and backing proposal

At 1600 × 1000 CSS viewport the actual drawing area is 1600 × 660 in Chromium and 1600 × 671 in Firefox. The original illustrated Fit exercise had three full-size canvases in each browser. Summing observed 2D surfaces including tiles and the swatch at four bytes per backing pixel gives 13.3 / 13.5 MiB at DPR 1 and 49.6 / 50.4 MiB at DPR 2. These are RGBA8 estimates. The browser does not expose exact resident or GPU allocation. A 7680 × 2160 CSS workspace at DPR 2 could require 253.1 MiB for just one full-window canvas.

Use a per-surface ceiling of 8,388,608 pixels (32 MiB of RGBA8) and 8,192 per edge. This covers both measured DPR 2 cases and 3840 × 2160 at native resolution. Above it reduce only backing density uniformly, signal the fallback in the UI and retain CSS-space coordinates. Resize shrinking dimensions first to bound transient cross-aspect sizes. This is independent of file and artwork admission.

## What changed

The editor applies every wheel delta immediately, in order, with the existing unit conversion, exponential clamp and pointer anchor. Center zoom and pan share a single pending animation callback. The next click and Save see the latest camera even if the map has yet to redraw. A pointer move during that window contributes its highlight to the same frame. Fit, full paint, layout changes, hiding the tab and replacing the project invalidate pending work. Restoring visibility schedules a fresh draw. A zero-size map waits for space.

The first experiment queued a complete scene. It cut five submissions to one, but the illustrative Fit frame still took 370.5 ms in Chromium and 234 ms in Firefox. At less than half a CSS pixel per metre, movement now defers fine ground, water, road, bridge and roof decoration, including carrier and shore textures. Two metres then occupy less than one pixel. The scene keeps physical shapes, bridge spans, authored ground, masks, scatter, building imagery, selection and interaction cues. Physical mode remains physical. No detail preference changes. A full frame is requested after 160 ms of quiet following the last reduced submission. This leaves several input frames for a continuing gesture and avoids restoring during a slow draw. Restoration itself can still be expensive.

For tiny overview edges a reusable 128 × 128 transfer canvas copies the finished rectangle from the original drawing buffer before compositing. This avoids repeatedly passing a large source canvas to the destination. The used area is cleared and recopied on each transfer. A trial rasterizing the strokes inside a translated tile changed pixels and was discarded. Drawing in the original coordinates preserved them. No rendered image cache was introduced.

## Navigation evidence

The [candidate and reference digests](../metrics/royal-stewardship-rs11-candidate.json) identify the 2,154,362-byte offline HTML, SHA-256 13d7c8b416697cd1108404d1ee59a6053167f6059be23634a373dd448de5bab7. [Raw observations](../metrics/royal-stewardship-rs11-observations.json) include file hashes, input tuples, derived pointer anchors, actual camera, paint counts and durations, separate readback time, RGBA digests, backing sizes, interruption results, full-detail pairs and timed rows. Shared Xeon 8573C Linux host, headless Chromium 141.0.7390.37 and Firefox 153.0. RS-08 illustrated Q10 has 2,048 served buildings, 8,248 entities, 8,448 relations, four water bodies and six bridge spans, regional imagery, paint, scatter and a warped roof. The same file starts at (13, 12), zoom 4.

### Mixed bursts

Dispatch five wheel events back to back at alternating screen coordinates, using −60 pixels, +2 lines, −0.05 pages, +72 pixels and −36 pixels. At DPR 1 and 2 check Artistic close, Fit, Physical Fit and a Fit with ground, road and roof detail switched off. Also compare the flat roof at DPR 1 close and Fit. All 20 cases matched entry and the queue-only trial on the final camera, derived anchor sequence and settled RGBA hash within each browser. The independent sequential camera calculation allows 0.001 per component. Pixel tolerance was zero. All five camera changes survived. Five synchronous draws became one active draw, with one extra idle draw only for artistic overviews. History remained empty.

Diagnostic milliseconds, one burst per row. Entry includes all five synchronous submissions. The next two columns measure one drawing callback. Readback measures the separate forced read after settling. The burst probes ran with other checks and have no percentile interpretation.

| Engine, view and image at DPR 1 | Entry dispatch | Queue alone | Final active draw | Final readback |
|---|---:|---:|---:|---:|
| Chromium close warped | 327.4 | 109.5 | 168.7 | 10.9 |
| Chromium close flat | 350.9 | 138.4 | 156.6 | 6.7 |
| Chromium Fit warped | 1,595.6 | 370.5 | 76.4 | 5.3 |
| Chromium Fit flat | 1,099.1 | 245.1 | 62.1 | 4.4 |
| Firefox close warped | 407 | 58 | 92 | 79 |
| Firefox close flat | 241 | 67 | 102 | 19 |
| Firefox Fit warped | 1,712 | 234 | 89 | 11 |
| Firefox Fit flat | 925 | 380 | 63 | 14 |

These end-to-end comparisons give insufficient evidence to cache warped roofs. The flat and warped difference varies with view, engine and load.

### Full-detail artwork stress

The separate citywide 16-slot pack uses the same 2K workload. Alternate execution order across four pairs of entry and candidate pages. Time the synchronous Fit command, then separately wait two frames and read the pixels. Every pair matched byte for byte.

| Engine | Entry Fit, ms in pair order | Candidate Fit, ms in pair order |
|---|---|---|
| Chromium | 10,332 / 12,417 / 9,726 / 9,177 | 679 / 686 / 528 / 518 |
| Firefox | 297 / 552 / 566 / 253 | 314 / 462 / 575 / 619 |

This isolated trial shows a major Chromium improvement. Firefox took longer in three of four pairs. Repeat on desktop before attributing a speedup in Firefox. Six further paired zoom bursts on the citywide file returned both cameras and every pixel to their starting values. The final restoration draw alone cost 542 ms in Chromium and 263 ms in Firefox. A new gesture arriving during that work can still wait.

## Memory and interruption checks

The main canvas, shared paint/edge/shore buffer, water ground snapshot, procedural shoreline buffer and color and alpha warp buffers each fit the viewport ceiling. At six simultaneous maximum surfaces the RGBA8 estimate is 192 MiB. Two temporary warp readback arrays could add another 64 MiB. The transfer canvas adds 64 KiB. Decoded source images, material tiles, palette swatch, browser copies, allocator overhead and GPU resources are separate. This bounds viewport backing requests, with no claim about total browser memory. The instrumented citywide surface list and dimensions stayed identical across the six bursts. The observer retains canvas references, so this does not establish garbage collection behavior.

In both engines, the DPR 4 → 2 → 1 override produced the expected warning at 4 alone. Backings were 4509 × 1860, 3200 × 1320 and 1600 × 660 in Chromium, 4472 × 1875, 3200 × 1342 and 1600 × 671 in Firefox. Building 72 remained selectable at the same CSS point. These are simulated transitions in addition to real browser contexts at DPR 1 and 2. The fallback can soften detail on very large displays.

Both engines passed wheel followed by immediate Save, click at a point missed by the old camera, selected-image round trip, Enter and Space zoom, middle pan with a rejected wheel and loss of capture, Fit supersession, synthetic hide/show, zero-size recovery, replacing the project with work pending, cancellation and Undo. A wheel followed by pointer motion initially caused a duplicate draw. The retained regression now requires one draw and the correct building hover. The replacement still has its own camera, an unchanged image after idle, the original building transform after Undo and one Redo.

## Cross-system controls

Q06 and Q10 passed on both engines. The RS-05 probe covered white and transparent warp samples, panning past the prior cutoff, rotation, legacy and corrected placement, exclusion of forest-west:42:-2:1, Undo, Redo and reciprocal reopen. The illustrated run picked roof 72, fitted the city and verified saved content. Single startup and Open observations were 4,606 and 3,619 ms respectively for Chromium and Firefox. Q12 passed continuous access, water, imagery, painted grove, cancellation of replacement, export, Undo/Redo and cross-browser reopen. The existing conflict and missing-stamp controls retained their expected outcomes.

All 31 host controls matched the entry input, action, effects, deterministic work, replay and refusal status, including distant lakes and direct movement. All Q08 sparse actions succeeded and reopened. These are single host measurements in milliseconds, measured separately from browser navigation. Effect IDs show suffixes in the fixture namespace. Review and Apply limits remain 2,000,000 and 4,000,000.

| Action | Effects | Review units | Apply units | Review / Apply ms | Undo / Redo / reopen ms |
|---|---|---:|---:|---|---|
| Move | 100, 72, 73 | 1,292,484 | 3,515,927 | 1,505 / 1,386 | 1,651 / 993 / 1,333 |
| Copy | 16704–16708 | 936,517 | 3,823,004 | 1,747 / 1,308 | 1,361 / 856 / 1,601 |
| Split | 70, 16704, 16705, 104, 112 | 1,456,793 | 3,555,711 | 861 / 949 | 1,057 / 724 / 1,091 |
| Rotate | 71 | 1,452,539 | 3,593,811 | 1,252 / 815 | 768 / 1,004 / 1,050 |

Copy still uses 95.6% of Apply. The sparse measurements exceed 500 ms and support no routine editing speed claim.

## Trusted wheel results

Follow the RS-08 illustrated DPR 1 center wheel sequence, alternating −60 and +60 pixels, in three fresh sessions per engine. Each opens the saved close view, then uses Fit. Per view and session, retain the cold event and three warmups at indices −4 to −1 outside the 100 measured events. One-minute load averages at session start were 1.38, 1.96 and 2.03. A preliminary 100-event-per-view check was separate from this 300-event series. All 1,200 measured events were trusted and handled, with one active paint each and zero missing, refused or timed-out observations. Every sequence returned to the original camera. A pre-final trial counted an unrelated preceding idle draw while waiting for event delivery. The probe now starts counting at event capture.

Milliseconds, nearest rank. Work adds event handling and the map drawing callback. RS-08 submitted drawing synchronously. The two-frame proxy spans capture to a second animation callback. It excludes time waiting for event delivery and cannot measure physical display, sustainable frame rate or the later idle redraw. The comparison is historical and shared-host load differs. The close-view deltas deserve a paired check before attributing a cause.

| Engine and view | RS-08 work p95 | Handler p95 | Work median / p95 / max | RS-08 proxy p95 | Proxy median / p95 / max |
|---|---:|---:|---|---:|---|
| Chromium close | 168 | 0.3 | 74.8 / 107.7 / 148.3 | 188 | 82.4 / 113.7 / 155.5 |
| Chromium Fit | 466 | 0.4 | 22.6 / 37.8 / 86.3 | 557 | 42.5 / 69.9 / 131.3 |
| Firefox close | 119 | 1 | 51 / 71 / 87 | 131 | 64 / 89 / 103 |
| Firefox Fit | 456 | 1 | 48 / 72 / 142 | 466 | 64 / 86 / 160 |

All four active-work p95s still exceed 33 ms. The proxy is under 100 ms except for Chromium close. A visible response within 100 ms remains unproven. Desktop performance stays advisory. No worker or GPU conclusion follows from these measurements.

## Reproduction and qualification

Repeat build, independent graph and HTML comparison passed. The focused suites passed 8/8 and 38/38 with no skips, including stale callback and extreme backing regressions and the frozen RS-10 and RP-10 controls. An intermediate run crossed an edit and rejected the changed HTML. The final run used the single digest above throughout. Use Node 24 with the repository dependencies, historical commits, Chromium and Firefox installed.

~~~bash
npm run build && npm run verify
node --experimental-vm-modules scripts/development/royal-stewardship-rs07-graph.mjs
node --import ./scripts/development/native-current-tests.mjs --test --test-name-pattern='^Default F is the exact qualified candidate|^RP-10 renderer parity requires immutable reference|^RS-0[78]|^RS-11' tests/native-{current-engine,palette-rp10,successor-regression,responsiveness}.test.js
node --test --test-name-pattern='^RS-05|^RCV-02 |^RCV-03 |^RCV-04 |^RCV-05 |^RCV-06 |^RCV-07 ' tests/native-{palette,workbench}.test.js
node scripts/development/royal-stewardship-rs05.mjs
node scripts/development/royal-stewardship-rs03.mjs
out=$(mktemp -d)
node scripts/development/royal-stewardship-rs08-fixtures.mjs "$out"
node scripts/development/royal-stewardship-rs08-controls.mjs "$out"
node --input-type=module -e 'import {buildRoyalStewardship10Baseline} from "./scripts/development/royal-hands-on.mjs";process.stdout.write(await buildRoyalStewardship10Baseline())' > "$out/entry.html"
html=artifacts/native-preview/mappo-new-world.html
probe=scripts/development/royal-stewardship-rs11.mjs
for engine in chromium firefox; do
  node "$probe" "$out" "$out/entry.html" "$engine" "$out/entry-$engine.jsonl" entry
  for mode in check interrupt stress compare; do
    node "$probe" "$out" "$html" "$engine" "$out/$mode-$engine.jsonl" "$mode" "$out/entry.html"
  done
done
for n in 0 1 2; do
  node "$probe" "$out" "$html" chromium "$out/profile-chromium-$n.jsonl" profile "$n" &
  pid=$!
  node "$probe" "$out" "$html" firefox "$out/profile-firefox-$n.jsonl" profile "$n"
  wait "$pid"
done
~~~

Compare entry and check by scene, view and DPR in each engine. Match the input tuples, before and after camera, anchors and pixel hash. The intermediate queue-only build is a diagnostic recorded in the observations. The completed-batch commit and hosted qualification are tracked in the [PR checks](https://github.com/Onyxiadust/Mappo/pull/165/checks) and owner handoff. No hosted credit is inferred from local checks.
