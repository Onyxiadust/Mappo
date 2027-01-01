# The Great Census · Royal Diversity IX

December 14, 2026 · Draft #165 · Base 7a66f80 · [Constitution](../../plans/0.4x/royal-diversity.md)

## What changed

[Trial 46](https://github.com/Onyxiadust/Mappo/actions/runs/49452359933) completed, but normalized Firefox and Chromium replays disagreed on organic seed 0 at 1,000 and 2,048 buildings. [Trial 47](https://github.com/Onyxiadust/Mappo/actions/runs/49452652491) localized geometric differences. The candidate computes street segment length in a fixed order to avoid engine-dependent rounding at snapped frontages. It also uses the existing spatial index above 150 entity specifications during verification and above 40 requested buildings during Studio encoding, retaining the version 3 path.

[Trial 48](https://github.com/Onyxiadust/Mappo/actions/runs/49452906647) and the integrated build produced identical offline HTML before test instrumentation, SHA-256 `8f6df9a5b6c41f702300a593c510f6018511d45386c5f7fb6961b692b3046d36`. All 25 paired replays matched Node after namespace normalization. [Browser observations](../metrics/royal-census-browser.json) cover seven layouts at 72 buildings, three further organic seeds and 15 organic scale cases. Existing maps retain their geometry. Regenerating a previously affected recipe may place a frontage slightly differently.

## Population and variety

Each group uses seeds 0–31. Both Node loader paths agreed on all non-timing fields. Across 288 maps, all 21,824 buildings had access to connected roads. All junctions were reachable across the 8,606 roads. Every group produced 32 distinct road geometries and 32 building shape sequences. Counts below are within groups.

| Layout | Buildings per map | Distinct network graphs | Coarse footprint signatures |
|---|---:|---:|---:|
| Organic | 18 | 31 | 73 |
| Organic | 72 | 32 | 121 |
| Organic | 160 | 32 | 134 |
| Grid | 72 | 32 | 115 |
| Radial | 72 | 32 | 112 |
| Concentric | 72 | 28 | 119 |
| Branching | 72 | 32 | 119 |
| Linear | 72 | 32 | 111 |
| Hybrid | 72 | 32 | 114 |

Graph comparison ignores junction numbering and road direction. Different geometry can share one connection pattern. Footprint signatures quantize local vertices and holes of ordinary buildings. They do not count architectural styles. The separate Metropolis checks covered all seven layouts at 2,048, six boundary cases with weighted settings, six rejected inputs and two advanced preset round trips under both loaders.

## Performance

Median milliseconds for organic seeds 0, 17 and 42. The Node column times core generation with validation on a shared host under concurrent load. Browser previews include Studio preparation and painting at 960 × 640. Separate archive reopening is excluded.

| Buildings | Goal | Node core | Chromium preview | Firefox preview |
|---:|---:|---:|---:|---:|
| 25 | 100 | 46 | 124 | 133 |
| 100 | 250 | 71 | 190 | 198 |
| 500 | 1,000 | 318 | 663 | 719 |
| 1,000 | 2,000 | 704 | 1,262 | 1,319 |
| 2,048 | 5,000 | 1,539 | 2,450 | 2,745 |

Browser previews missed the 25-building goal in all six observations. One 100-building Firefox preview took 277 ms. The three largest sizes met their goals in every browser observation. Peak organic core work was 3,735,127 of 6,000,000. Separate 2,048-building Node Studio checks ranged from 3.60 to 6.74 seconds. Other layouts still need browser scale measurements before making a general five-second claim.

## Visual review

Ten equal-zoom Chromium renders from trial 48 show clear ring, spoke and corridor structures. Organic seeds 0–3 shift the settlement axis and the location of dense clusters. Grid and hybrid share similar outer silhouettes at seed 0. Linear leaves long stretches of road with little frontage near both ends. At this zoom the district fill and roads have low contrast. Prioritize frontage distribution and road legibility in a follow-up review. These samples cover one size and do not establish visual quality across all settings.

## Reproduce from the repository root

Run the following separately from regular CI. Compare requires a full matrix from each loader. Browser-check verifies the committed observations against newly generated results.

```sh
c=scripts/development/royal-census.mjs
node "$c" matrix > default.jsonl
node --import ./scripts/development/native-current-tests.mjs "$c" matrix > current.jsonl
node "$c" compare default.jsonl current.jsonl
node "$c" scale > scale.jsonl
node "$c" core
node "$c" browser-check default.jsonl scale.jsonl docs/development/metrics/royal-census-browser.json
node --input-type=module -e "import {verifyMetropolis,verifyAdvancedPresets} from './scripts/development/royal-diversity.mjs'; console.log(verifyMetropolis(),await verifyAdvancedPresets())"
```

For a fresh browser run, build with `npm run build`, copy the playable HTML to a disposable directory and call the exported `censusBrowser(page,engine,directory)` with a fresh offline Playwright page for each engine. Concatenate both returned arrays into one JSON file for browser-check. The hook exists only in the disposable copies.
