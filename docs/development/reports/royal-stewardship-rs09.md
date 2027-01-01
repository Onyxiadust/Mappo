# RS-09 · Water and access in a connected city

Approved 12 December 2026 on [PR #165](https://github.com/Onyxiadust/Mappo/pull/165). Entry 37625e56c06c48161999a5c98a00094372bedf2d passed [33/33](https://github.com/Onyxiadust/Mappo/actions/runs/48999083076). The [RS-08 measurements](royal-stewardship-rs08.md) and exact fixture manifest are the comparison. Entry HTML SHA-256 dccbb408ca00583262c98795e60500448003a8de4fadfae32960bf696aef98e3.

Scope is G1. Reduce repeated footprint preparation and irrelevant water, deck and carrier comparisons in the active engine. Exercise Q08, Q09, Q10 and Q12. Preserve ownership, exact geometry, ordered conflict IDs, independent final validation and history. Keep 2M Review, 4M Apply, the existing access lease and reserve, Schema 12, API 0.72.0, historical seals, browser lanes and deadlines. Risks are stale geometry, missed contacts and transferring work into Apply. Use focused checks and the completed-batch Scout on the existing branch. Roll back the batch as a unit to the entry build. No migration, RS-10, merge or release.

## Implementation

Geometry already prepares every world-space building footprint and an ordered spatial grid. A private single-use token lets the water law borrow those exact rows during the same validation on the same project and meter. Standalone checks and automatic bridge preflight build their own rows. Each invocation charges preparation, lookup and contact work to its existing meter. Only the normal geometry index lifecycle can retain cell membership. No token or prepared water row survives validation.

Full-width checks retain separate outer bounds for each water component. A combined envelope quickly rejects distant groups. Nearby roads and paths still require exact swept-disc coverage, including caps, holes, gaps and bridge stations. A declared deck keeps its own width. Grid overflow returns to an ordered scan. The original conflict ordering, clearance, junction, authority and exact contact rules still decide the outcome.

The first experiment fixed creation and removal but the move still exhausted its search lease. Any water had disabled local access validation. The existing immutable district now retains water component and deck bounds plus the set of bridged carriers. It first proves the original city and checks all identity restrictions. A move can use local validation only when the new building and the full access route are provably separate from water and decks. Changed water or deck records, a bridged route, any possible contact or a water-city copy take the full path. Apply retains independent validation.

## Q09 · Distant lakes

Replayed all 31 [RS-08 controls](../metrics/royal-stewardship-rs08-fixtures.json) with matching input and request hashes. The connected city starts with 2,048 served buildings, 8,191 entities and 8,448 relations. Create ten-metre lakes at (90000 + 20k, 90000) in sequence. Separately open and save each externally composed file with 0, 3, 4 or 5 lakes on a fresh host. Move #88 by 0.1 m on X with clearance and reconstruction disabled, retire the last lake or review a decorative building at (85000,85000) to (85010,85010), height 4. Cancel diagnostic building previews. Numeric suffixes below share the fixture namespace.

The expanded diagnostic also applied the legal moves and removals. The entry run discovered two extra refusals when following successful removal Reviews with Apply. For a refusal the elapsed time includes only the failed attempt, with no success credit. Each time is a single observation in ms on a shared Xeon Platinum 8573C, Node 24.24.0. Other work overlapped. Compare work units and results, not wall-clock speed.

| Operation | Entry outcome | Entry Review / Apply ms | RS-09 Review / Apply ms | RS-09 Review free | Apply free | Search free | Effects |
|---|---|---|---|---:|---:|---:|---|
| Access with 0 | Applied | 1049 / 1060 | 1057 / 1017 | 676,403 | 615,048 | 405,683 | 120, 88, 89 |
| Building with 0 | Reviewed | 674 / — | 813 / — | 775,931 | — | — | 16704 |
| Access with 3 | Review exhausted | 764 / — | 877 / 916 | 676,112 | 570,786 | 405,455 | 120, 88, 89 |
| Building with 3 | Reviewed | 600 / — | 715 / — | 753,888 | — | — | 16707 |
| Retire with 3 | Apply exhausted | 953 / 977 | 724 / 936 | 294,744 | 225,165 | — | 16706 |
| Access with 4 | Review exhausted | 893 / — | 1034 / 893 | 676,018 | 570,533 | 405,381 | 120, 88, 89 |
| Building with 4 | Reviewed | 672 / — | 734 / — | 753,791 | — | — | 16708 |
| Retire with 4 | Apply exhausted | 854 / 821 | 890 / 876 | 294,592 | 224,859 | — | 16707 |
| Access with 5 | Review exhausted | 801 / — | 981 / 915 | 675,924 | 570,280 | 405,307 | 120, 88, 89 |
| Building with 5 | Reviewed | 689 / — | 703 / — | 753,694 | — | — | 16709 |
| Retire with 5 | Review exhausted | 653 / — | 907 / 876 | 294,439 | 224,552 | — | 16708 |
| Create 1 | Applied | 652 / 735 | 790 / 1038 | 425,405 | 479,371 | — | 16704 |
| Create 2 | Applied | 583 / 804 | 665 / 774 | 437,538 | 510,392 | — | 16705 |
| Create 3 | Applied | 552 / 754 | 520 / 824 | 437,387 | 510,098 | — | 16706 |
| Create 4 | Review exhausted | 489 / — | 517 / 931 | 437,236 | 509,809 | — | 16707 |

Review and Apply headroom are relative to 2,000,000 and 4,000,000. Search headroom uses the actual nonrenewable child allowance after reserving verification work. The three-lake entry consumed 1,376,705 search units plus 23,295 preceding units. The candidate used 971,250 search units. The parent Review total fell to 1,323,888, only 291 above dry. Successful required edits each survived Undo, Redo, Save and reopen. Undo retains monotone allocation. A refusal retained the accepted revision and history.

A temporary Node load observer counted water-specific calls to transform a building, exact building-water classifications and search lease snapshots. Original controls without observation confirmed the candidate work charges. For the fourth lake Review, 32,768 footprint preparations fell to 6,144 across three separate preflights. For the fifth removal, 24,576 fell to 4,096. The three-lake move fell from 18,432 to zero **additional** water transforms. All three had zero exact building-water candidates in both runs. The first three lake creations entered at revisions 1–3, the fourth at 4. All fresh-host controls entered at revision 1.

### Continuous waterfront

Each browser ran the eleven original actions on one evolving waterfront, with the prescribed intermediate save and reopen. The [RS-08 hosted comparison](https://github.com/Onyxiadust/Mappo/actions/runs/48943635054) and local candidate have identical per-step project digests within each engine, including spans, provider bindings and geometry. Each local step also matched the independent Node project. All values below are remaining units in Chromium / Firefox order. Independent admission has a separate 6M limit.

| Action | Review free | Apply free | Independent free |
|---|---:|---:|---:|
| water-under-road | 285,613 / 286,139 | 382,464 / 383,501 | 3,651,642 / 3,651,646 |
| road-over-water | 161,669 / 162,174 | 327,365 / 328,394 | 3,645,543 / 3,645,547 |
| path-over-water | 545,219 / 545,728 | 575,030 / 575,850 | 3,639,568 / 3,639,575 |
| appearance | 720,718 / 721,215 | 686,317 / 687,337 | 3,639,561 / 3,639,568 |
| width | 720,721 / 721,224 | 701,653 / 702,677 | 3,639,561 / 3,639,568 |
| length | 720,763 / 721,266 | 701,679 / 702,703 | 3,639,561 / 3,639,568 |
| island | 372,014 / 372,535 | 439,591 / 440,624 | 3,639,416 / 3,639,423 |
| banks | 270,950 / 372,519 | 371,977 / 440,517 | 3,639,416 / 3,639,419 |
| carrier-bend | 351,473 / 351,976 | 402,493 / 403,504 | 3,639,329 / 3,639,332 |
| wet-split | 382,623 / 383,121 | 387,168 / 388,141 | 3,633,433 / 3,633,436 |
| water-away | 178,722 / 179,233 | 260,349 / 261,437 | 3,666,429 / 3,666,432 |

A lake drawn over a building refused with GEOMETRIC_CONFLICT and 1,889,659 / 1,889,663 Review units left. Both runs recovered, moved the water away, retired newly dry decks, replayed history and reopened. Water-away Apply previously left just 11,852 / 12,940 units. Its cost fell by 248,497 units in each browser.

## Q08 · Sparse controls and remaining limits

All sparse operations preserved effects and work charges against RS-08. Each completed Undo, Redo and reopen. The copy still exceeds 95% of Apply. Direct Review on the separate connected dry comparison still exhausts at 512, 1,024, 2,048 and 2,304 buildings. Coordinated Review and Apply passed at each size. Preserve these direct failures for RS-10.

| Operation | Effects | Review / Apply ms | Review free | Apply free |
|---|---|---|---:|---:|
| previewCoordinated | 100, 72, 73 | 1811 / 1186 | 707,516 | 484,073 |
| previewReplication | 16704, 16705, 16706, 16707, 16708 | 1599 / 1354 | 1,063,483 | 176,996 |
| previewRoad | 70, 16704, 16705, 104, 112 | 1044 / 1520 | 543,207 | 444,289 |
| previewRotation | 71 | 1074 / 1219 | 547,461 | 406,189 |

## Q10 and Q12 · Browser checks

Chromium 141.0.7390.37 and Firefox 153.0 used the same [offline candidate and reference seals](../metrics/royal-stewardship-rs09-candidate.json). A short Q10 pass used one session, four warmup/cold events and two measured wheel events per condition per engine. All 26 cases returned to the initial camera without history changes. Both picked warped roof #72 and reopened the same authored data. Reopening took 1,686 / 1,368 ms. Startup ranges across 13 pages were 571–2,780 / 785–1,869 ms. Chromium reported up to 11.9 MB of sampled JS heap. Firefox did not expose this counter. This does not establish desktop speed, sustained navigation performance or memory stability. Q12 access, water, artwork, paint, replacement cancellation, Save, Undo, Redo and reciprocal offline reopen passed.

## Regression checks

- The new 2K regression failed on the entry build at the fourth lake. Exhaustive area checks exercise 48 rotated and axis-aligned targets, multipart shores, an island, tangency and a scan fallback. Additional tests cover long carriers, deck width, foreign scope data, local validation and nearby refusal.
- A separate comparison on four connected tiles matched the entry implementation in 29/29 cases. All 24 accepted cases matched effects, complete projects after Apply, Undo, Redo and reopen. Five refusals matched codes, messages and record IDs without modifying accepted state or history. Cases included moving #88 toward building and path contacts and adding water across roads, paths and occupied land.
- Water suite 103/103. Bridge lifecycle, responsiveness and geometry suites 36/36. Build, reference and RS-07/08 checks 6/6. No skips. A preliminary run that redirected the whole water suite through the active loader failed one historical Format 2 rejection assertion on both entry and candidate. That test targets the older reader. The ordinary suite exercised the intended historical reader and the explicit active imports without altering its assertion.
- Use the completed-batch qualification on the published commit for hosted status. These local diagnostics cannot replace it.

~~~sh
npm run build && npm run verify
node --test tests/native-waters.test.js
node --import ./scripts/development/native-current-tests.mjs --test tests/native-{bridge-lifecycle-matrix,world-geometry,responsiveness}.test.js
node --import ./scripts/development/native-current-tests.mjs --test --test-name-pattern='^Default F is the exact qualified candidate|^RP-10 renderer parity requires immutable reference|^RS-0[78]' tests/native-{current-engine,palette-rp10,successor-regression}.test.js
out=$(mktemp -d)
node scripts/development/royal-stewardship-rs08-fixtures.mjs "$out"
cmp "$out/fixtures.json" docs/development/metrics/royal-stewardship-rs08-fixtures.json
node scripts/development/royal-stewardship-rs08-controls.mjs "$out"
for browser in chromium firefox; do
  node scripts/development/royal-stewardship-rs08-browser.mjs "$out" "$browser" nav 0 2
  node --input-type=module - "$browser" <<'JS'
import {qualifyWaters2kBrowser} from './scripts/development/royal-waters-2k-browser.mjs';
const engine=process.argv[2],browser=await (await import('playwright'))[engine].launch();
try {await qualifyWaters2kBrowser(browser,engine);} finally {await browser.close();}
JS
done
node scripts/development/royal-stewardship-rs03.mjs
~~~
