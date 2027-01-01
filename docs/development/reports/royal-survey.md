# Royal Survey · Batch I

December 14, 2026 Pacific · [Constitution](../../plans/0.4x/royal-realism.md) · Offline development measurements only

## RR-01 · Frozen reference

[6228aad](https://github.com/Onyxiadust/Mappo/commit/6228aad12563514294b27684b77eac47843ebca1) produced 2,414,317 bytes of HTML with SHA-256 `8f6df9a5b6c41f702300a593c510f6018511d45386c5f7fb6961b692b3046d36`. The survey reproduced all 288 normalized [Census](royal-census.md) replays across 21,824 buildings. Seeds 0–31 cover seven 72-building groups plus organic 18 and 160. [Frozen group fingerprints and arithmetic means](../metrics/royal-realism.json) use ascending seed order and a separate digest for measurements rounded to five decimals. Runtime, saves and presets are unchanged.

## RR-02 and RR-03 · Measurements

| Layout | Buildings | Projected frontage | Terminal length share | Road m per building | Matching adjacent shapes |
|---|---:|---:|---:|---:|---:|
| Organic | 18 | 14.4% | 17.0% | 46.2 | 1.2% |
| Organic | 72 | 20.3% | 7.4% | 30.0 | 5.3% |
| Organic | 160 | 21.4% | 5.8% | 27.9 | 7.1% |
| Grid | 72 | 16.8% | 2.9% | 34.1 | 6.1% |
| Radial | 72 | 16.1% | 2.7% | 38.1 | 4.9% |
| Concentric | 72 | 11.9% | 0.0% | 52.0 | 4.5% |
| Branching | 72 | 25.1% | 14.9% | 24.2 | 5.3% |
| Linear | 72 | 17.2% | 19.8% | 33.9 | 5.0% |
| Hybrid | 72 | 18.3% | 5.1% | 32.1 | 6.0% |

- Project each world footprint onto the local street tangent at its access station. Clip to the road and union intervals per side. Divide by twice the street length. Remaining frontage includes intersections, side yards, deliberate gaps and parks. This approximation only credits the serving road.
- Count centerline length from each degree-one endpoint to its nearest access station on that segment. Count empty terminal segments once. This flags places to inspect. Do not prune automatically. Concentric towns have no tails here yet use the most road per building.
- At junctions of degree three or higher count successive angular gaps, including wraparound, below 60° and within 10° of 90°. Compactness uses 4π area / perimeter² of the outer boundary. Parcel measurements include mean compactness and population area coefficient of variation.
- Measure nearest neighboring building origin and nearest generated center in meters. Use entrance path length and its population standard deviation as setback proxies. District contrast is buildings per hectare of assigned parcel land in the farthest occupied district minus the nearest, ranked by mean distance to a center. This excludes streets and public land and can be sensitive to small districts.
- Axial variance measures orientation spread modulo 180°. Local alignment compares the building x-axis to the serving tangent. All nine groups aligned at recorded precision. Count repeated local footprints rounded to half meters separately from adjacent shapes normalized to a 9 × 9 grid. Pool matching consecutive pairs on each side of a road across the group. Vertex order matters. Repetition can suit planned districts.
- These measures describe the surveyed range. Nearest-neighbor scans are quadratic and stay outside the editor. Terrain, water, non-default controls and large-city visual quality need separate samples.

## RR-04 · Visual review

The [ten reference JPEG hashes](../metrics/royal-realism-plates.json) identify the [trial 48](https://github.com/Onyxiadust/Mappo/actions/runs/49452906647) Chromium captures. Use the Census evidence archive's renders directory. Preserve 960 × 640, zoom 0.68, 72 buildings and identical settings. The viewer links zoom and focus. Candidate filenames pair layout and seed only. Independently check inputs and camera. The same zoom can crop a larger settlement.

For the next review compare organic seeds 0–3 for center influence, grid against hybrid for similar boundaries, and linear against branching for long approaches. Record desired purpose before classifying a gap as a defect.

| Geographic reference | Question for review |
|---|---|
| [Church Eaton survey, Staffordshire](https://www.staffordshire.gov.uk/environment/Environment-and-countryside/HistoricEnvironment/Documents/ChurchEatonEUSReportFinal.pdf#page=17) | Can narrow, deep holdings support market frontage? |
| [Ogimachi, Japan National Tourism Organization](https://www.japan.travel/en/japans-local-treasures/gifu-prefectures-ogimachi-village/) | Can homes and rice paddies remain neighbors? |
| [Savannah, Historic Savannah Foundation](https://www.myhsf.org/what-we-do/historic-districts/national-historic-landmark-district/) | Do public squares organize surrounding blocks? |
| [East of England rural assessment](https://researchframeworks.org/eoe/resource-assessments/medieval-rural/) | Can farmsteads remain dispersed or face a common green? |

These are qualitative references only. No geographic data or assets were imported.

## RR-05 · Budgets

Retain 6,000,000 generation work units, independent validation, complete functional access and replay agreement, including Classic references. Preserve all existing CI deadlines. Compare matched layouts and seeds on the same host with the same warm-up. Keep core, preview including paint, and archive reopening separate. [Browser reference rows](../metrics/royal-census-browser.json) give organic preview medians across seeds 0, 17 and 42. Three samples do not establish a tail latency guarantee.

| Buildings | Preview goal ms | Chromium median ms | Firefox median ms |
|---:|---:|---:|---:|
| 25 | 100 | 124 | 133 |
| 100 | 250 | 190 | 198 |
| 500 | 1,000 | 663 | 719 |
| 1,000 | 2,000 | 1,262 | 1,319 |
| 2,048 | 5,000 | 2,450 | 2,745 |

Flag a matched median slowdown over 15% for investigation and report absolute goal misses separately. Keep this advisory pending representative runs. The proposed 60% terminal and 50% repetition reductions need style-specific definitions of unnecessary roads and unwanted repetition before adoption.

## Reproduction

Use Node 24 from the repository root. These are opt-in tools. Keep output outside the repository.

```sh
npm run build
c=scripts/development/royal-realism.mjs
node "$c" sample > /tmp/survey-default.jsonl
node --import ./scripts/development/native-current-tests.mjs "$c" sample > /tmp/survey-current.jsonl
node "$c" check /tmp/survey-default.jsonl
node scripts/development/royal-realism-check.mjs /tmp/survey-current.jsonl
node scripts/development/royal-realism-view.mjs /path/to/renders /tmp/Royal-Survey.html
```

Use summary instead of check for a future candidate. Retain the frozen reference and compare matching rows. Reproduce the unchanged-HTML check on the Batch I revision.
