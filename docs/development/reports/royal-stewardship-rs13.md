# RS-13 · Ownership of replacement and Visual detail drafts

Approved 12 December 2026 for implementation, publication on the existing [draft PR #165](https://github.com/Onyxiadust/Mappo/pull/165) and full Scout. Entry 8ef9356eb04e1d2589d6c561c4815d018ada2329 passed [33/33](https://github.com/Onyxiadust/Mappo/actions/runs/49013984367). The entry offline HTML has SHA-256 4747dbef94b5276f748f6ad6930071d84cd10ce9aec612a013782f78a9bd0536.

Scope A2. Extract the replacement decision from preview-app, then isolate one drawing lifecycle in Visual detail. Keep the editor host the sole publisher. Verify the fixed production profile and the separate research paths. Preserve the API, controls, Schema 12, geometry, work and history budgets, 16 logical shards, 23 browser workers and existing deadlines. Cover fresh edits Q01, competing replacements Q02, retained drawings Q04 and continuous replay Q12. Risks include late reads, lost strokes, stale receipt reuse and duplicate listeners. Revert this batch as a unit to recover the entry. Other tools, RS-14, Grand, merge and release are outside this approval.

## Ownership at entry and required transitions

The editor host owns the accepted document, revision, internal review and history. The public API pairs an opaque review ID with the exact view and review and checks affected-record consent. The mounted editor sends commands and presents errors. File reads and replacement decisions need one request owner. Scatter needs one owner for the draft base and authored collection, with separate transient overlays and a revocable review handle.

| Event | Decision and view | Pending work and visible result |
|---|---|---|
| Initial Generate | Seed and form checked, host creates first city | Remember clean view. Moving the camera leaves edits and history unchanged. |
| Generate or playground | Capture request and current view before dispatch | Protect changes and drafts. Default to Cancel. Successful later generation stays protected. |
| Open | Latest live request only. Bound size, decode UTF-8, preflight protected files before discard | Failed or superseded read retains current work. Host admits bytes again on actual Open. Successful file Open starts clean. |
| Restore latest or previous | Check consent, generation, source and bytes at decision time | Pause a competing write. Refusal retains work. Restored content remains protected. |
| Cancel or Save a copy | End only that decision | Save accepted data alone. Keep city, history and unfinished work. |
| Open, paint, hide, reopen | A source belongs to a particular session, document and revision | Panel visibility changes independently of drawing ownership. Retain masks. |
| Review succeeds | Bind receipt to actual host review and base | Enable Apply for this receipt alone. History stays unchanged. |
| Refusal or cancellation | Release invalid receipt, preserve the drawing | Explain the problem. Reject stale or incorrect consent. |
| Same document changes | Mark the draft stale. Explicitly revalidate against current sources and stamp definitions | Keep the authored work. Conflicting sources require recovery or explicit discard. |
| Successful Apply | Only host approval publishes a revision | Reload only after matching ownership and accepted scatter content. Add one Undo entry. |
| Undo, Redo, replacement | Host publishes the resulting view | Reconcile same-city drafts. New sessions lose old overlays and receipts even on same-file Open. |

## What changed

- Generate, Open and both Restore choices share one DOM-free replacement coordinator in preview-editor-commands. It borrows the last clean document and the immutable view captured for each request. The adapter owns the picker, focus, recovery storage, timer and download. One decision can dispatch once. Intervening input invalidates a read even if the user later undoes it. A bad archive fails before discard. Explicit API replacement still needs the public replacement flag and host admission.
- Visual detail has a separate draft object in preview-scatter-editor. It owns the editable source collection, its base, the list of completed masks to draw and the revocable review receipt. The panel handles controls, uncompleted strokes, cursor, selection and drawing to the canvas. A stale review releases only its receipt. Revalidation checks the saved collection and any stamp references before advancing the base. Only the matching accepted scatter edit reloads that drawing.
- The production host keeps its 26 settings, qualified limits, private authority and geometry mode together. The four alternative geometry controls and the raw reference host still work independently. The common engine remains in the verified module inventory. Moving research code to another distribution would require a separate build decision.

### One observable correction

An interrupted brush stroke was being added on pointer release. On the entry HTML, finish one stroke, start a second, release its pointer capture before lifting the button and draw another. Both browsers counted two masks after interruption and three at the end. The panel now drops the unfinished stroke for that pointer just as it does on pointer cancellation. Both browsers counted one and then two masks. Neither version added history before Apply. The retained browser probe checks both counts, actual capture loss and the ability to resume.

## Evidence

The [build record](../metrics/royal-stewardship-rs13-candidate.json) pins the entry, candidate and renderer control. The candidate is MappoStudio 0.4.0-dev, API 0.72.0, 2,157,264 bytes (+2,497). SHA-256 f86a397242fa917f888c78b8b0f11968b9578a2a01150434e263da5a681cc401. The publishing commit identifies this tree. The [observations](../metrics/royal-stewardship-rs13-observations.json) record the matched checkpoints once per browser, the differing capture counts and the measured samples.

**Q01 and Q04.** Chromium 141.0.7390.37 and Firefox 153.0 ran the offline file at 1600 × 950. The comparison probe fixed entropy only in disposable test pages. The starting authored document digest was 283b0b1908b5abc0900bbb75cf518f864f39259b0a7954bbb7ece9aaa7b2558c after removing timestamps and workspace. All 20 checkpoints matched per browser against the entry. The camera made zero edits. Six panel cycles followed by held Right and held E moved building 49 once, from x=10 to x=11. Escape restored keyboard focus to Generate. Undo and Redo returned the expected content. Typing ewasdv and an arrow in the name field stayed in the field.

With one painted shape hidden, two access previews had distinct receipts and identical ordered consent for records 1, 25, 49 and 73. Empty consent returned CONSENT_REQUIRED, the cancelled ID and replay of the used ID returned STALE_REVIEW. The valid Apply alone took Undo from one to two. Stale scatter Review kept the shape, revalidation and cancellation kept history unchanged, and the next Apply added one source and one Undo. Undo and Redo restored the corresponding authored digests. Save a copy retained the city, while explicit discard changed document and cleared history.

**Q02 and Q12.** The replacement-only build passed both RS-01 journeys before the panel extraction. The final browser sequence also checked invalid input, older reads completing after a newer edit or another Open, and a checkpoint disappearing during confirmation. Recovery in real disposable profiles covered downloads of 214,227, 2,136,719 and 4,296,091 bytes. Cross-browser exchange covered missing archive declarations and valid formats 2 and 8. The continuous session opened a file, disconnected access at building 49, created and moved lake 189, edited artwork, closed and reopened a polygon mid-draw, cancelled replacement, downloaded before and after Apply, replayed history and reopened in the other browser. Pending paint stayed out of the first file. The final project, artwork and scatter survived in both directions.

**Earlier controls.** The independent linker found 112 modules, 628 directed pairs, a largest cycle of 22 and no domain imports of preview code. The 31 host controls matched RS-12 for inputs, actions, ordered effects, measured work, refusals and replay results. They included 20 Applies and 16 round trips. Sparse replication still took 3,823,004 of 4,000,000 Apply units (95.6%). Keep that case under observation. No budget changed.

Both browsers passed cancellation and replacement on the 2,048-building waterfront (input f5248c847a8bad66dc87418fd80d8da3bac0ddafea5477f8a2ee4b4516bcd518), including the city after adding water record 16704. The RS-10 move and refusal journeys passed. All ten settled navigation images per browser had identical cameras and pixel hashes to RS-12 at the tested densities. The comparison is within the same browser. Chromium and Firefox round pointer coordinates differently.

## Timing check

The first 13 samples were taken at the end of each separate trace. Opening and closing the panel rose from 6.3 to 7.9 ms median in Chromium and from 40 to 50 ms in Firefox. Generate plus Cancel rose from 4.9 to 5.9 and from 11 to 15 ms respectively. Those runs were unpaired. The first trace comparison also exposed a harness mismatch between an absent JSON field and an undefined DOM value. Serializing both sides consistently fixed the comparison. The unchanged entry and candidate each repeated their complete behavioral traces.

For a closer comparison, the shared Xeon Platinum 8573C Linux host ran the builds in alternating order with other local suites finished. Two independent browser launches each used eight foreground pages in ABBA BAAB order, A = RS-12, B = RS-13. Three warmups per page were retained separately. Each page measured 15 open/close and protected Generate/Cancel pairs on a fresh generated city. The clock covers synchronous command work in the page, excluding driver transport and later frame presentation. The paired city is simpler than the end of the trace. Compare builds within this sample only. These measurements are advisory and do not establish desktop frame rates.

| Browser and action | RS-12 median / p95 (ms) | RS-13 median / p95 (ms) |
|---|---:|---:|
| Chromium panel | 7.00 / 13.0 | 7.05 / 13.6 |
| Chromium Generate + Cancel | 1.80 / 3.2 | 1.85 / 3.9 |
| Firefox panel | 37 / 45 | 36 / 46 |
| Firefox Generate + Cancel | 3 / 5 | 3 / 6 |

Across 120 measured pairs per build per browser, median panel time moved in opposite directions between launches. The increase at the 95th percentile was at most 1 ms. The worst Firefox cancellation was 40 ms on the candidate and 30 ms on entry. The focused comparison shows no consistent material slowdown or speedup. Keep the tail visible in final qualification.

## Reproduction and decision

The current-engine filter passed 36 checks, the additional road and structure filter passed three, and the routing and command suites passed 32 including two also selected by the first filter. Zero failures or skips in those final runs. The five new registrations are in the fast catalog. The retained probe is opt-in. No workflow, tier, runner count, timeout or budget changed.

~~~bash
npm run build && npm run verify
node --import ./scripts/development/native-current-tests.mjs --test --test-concurrency=3 --test-name-pattern='^Default F is the exact qualified candidate|^RP-10 renderer parity requires immutable reference|^RS-0[456789]|^RS-1[0123]|^Royal Ratification:' tests/native-{current-engine,palette-rp10,successor-regression,responsiveness,waters,palette,public-api-history-capacity,public-api-editor-profile,editor-commands}.test.js
node --import ./scripts/development/native-current-tests.mjs --test --test-name-pattern='^RS-06' tests/native-{public-api-roads,world-structure}.test.js
node --test tests/native-browser-tiers.test.js tests/native-editor-commands.test.js
out=$(mktemp -d)
html=artifacts/native-preview/mappo-new-world.html
node --input-type=module -e 'import {buildRoyalStewardship12Baseline} from "./scripts/development/royal-hands-on.mjs";process.stdout.write(await buildRoyalStewardship12Baseline())' > "$out/entry.html"
probe=scripts/development/royal-stewardship-rs13.mjs
node "$probe" "$out/entry.html" "$out/entry.json"
node "$probe" "$html" "$out/current.json" "$out/entry.json"
for n in 1 2; do node "$probe" "$out/entry.html" "$out/pair$n.json" --pair "$html"; done
for n in 01 01-2k 02 03 04 05 10; do node scripts/development/royal-stewardship-rs$n.mjs; done
node scripts/development/royal-stewardship-rs08-fixtures.mjs "$out"
node scripts/development/royal-stewardship-rs08-controls.mjs "$out"
for engine in chromium firefox; do
  for file in "$out/entry.html" "$html"; do
    node scripts/development/royal-stewardship-rs11.mjs "$out" "$file" "$engine" "$out/$engine-$(basename "$file").jsonl" check
  done
done
node --experimental-vm-modules scripts/development/royal-stewardship-rs12.mjs
~~~

Ready for review subject to full Scout on the publication commit. Use the commit checks on PR #165 for hosted status. A skipped workflow supplies no credit. The next independent assessment, RS-14, needs separate owner authorization.
