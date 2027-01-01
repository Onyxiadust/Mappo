# Royal Geography · RGEO-01 · The Great Cartographic Charter

Owner ratification, December 16, 2026 Pacific. All 25 original decisions passed. The owner subsequently ratified G26 and the revised delivery order on December 16, 2026. The first batch establishes the engineering contract and baseline. Subsequent batches describe planned work.

## Ratified decisions

| ID | Decision | First applicable batch |
|---|---|---|
| G01 | Establish one primary World Generator incorporating terrain and civilization. | 02 |
| G02 | Authorize replacement or substantial rewriting of either existing generator. | 02 |
| G03 | Retain earlier preset replay through compatibility readers. | 02 |
| G04 | Generate geographical constraints before final settlement placement. | 02 |
| G05 | Generate continuous elevation fields internally and convert them into native editable elevation bands. | 03 |
| G06 | Support interconnected mountain ranges, irregular peaks and multiple terrain formations. | 03 |
| G07 | Permit settlements on any physically suitable elevation. | 06 |
| G08 | Permit individual settlements to occupy multiple elevation levels. | 07 |
| G09 | Allow the player to control desired elevated building distribution. | 07 |
| G10 | Support multiple independent settlements within one world. | 10 |
| G11 | Generate terrain-aware roads, ramps, bridges and switchbacks automatically. | 08 |
| G12 | Allow geographic features to influence settlement character and architecture. | 07 |
| G13 | Introduce genuine geometry preservation alongside existing seed locks. | 02 |
| G14 | Allow generation around manually constructed and protected geography. | 02 |
| G15 | Allow the generator to modify its own unprotected terrain to accommodate development within configurable limits. | 13 |
| G16 | Allow the player to prohibit all automatic terrain modification. | 02 |
| G17 | Preserve every existing architectural, property and district customization capability where applicable. | 11 |
| G18 | Introduce automatic environmental generation and vegetation. | 12 |
| G19 | Authorize necessary preset and save format updates while preserving existing Schema 12 work. | 02 |
| G20 | Permit evidence-based capacity increases after performance qualification. | 02 |
| G21 | Require explicit reporting of partial placement and unsatisfied requests. | 02 |
| G22 | Require all generated physical objects to remain independently editable. | 02 |
| G23 | Retire redundant generator interfaces once capability parity is established. | 14 |
| G24 | Require a fresh downloadable MappoStudio build, updated atlas and user-experience report after every functional batch. | 02 |
| G25 | Require the Great Geographical Census before declaring the campaign complete. | 15 |
| G26 | The Doctrine of Organic Unity. All procedurally generated geographical, environmental and civil features shall be developed as interdependent components of a continuous world. Settlement morphology shall emerge from the geography, and geographical features shall actively influence the location, character, connectivity and development of civilization. | 06B onward |

### Visual qualification

Keep the owner's December 16 mountain-town reference as a benchmark for integration. Look for streets following contours, inhabited terraces linked to lowlands, water near properties, a distinct summit center and vegetation filling interstitial space. Do not impose concentric rings. Review varied seeds at landscape and neighborhood scales. Record repetitive layouts, unexplained gaps, water and cliff proximity, elevated principal shares, route readability and visual failures alongside technical results. A pass in geometry alone cannot qualify organic unity.

## Baseline and reproducible findings

Audited RU-10B at e5751c59ee6a439d8cb941761b893801eb8c8bfe on feature/new-world-native-foundation, draft PR #165. The [Royal Unification inventory](royal-unification.md) remains the version-by-version capability checklist. Runtime stays MappoStudio 0.4.0-dev, Schema 12, API 0.75.0, one offline HTML.

River-Towns.zip contains 212 maps and 196 recipes. For each access-required building, check for an access-binding source and sample the native terrain at its transform origin. Multi-level counts maps with at least two distinct occupied heights, including negative heights. These are descriptive samples. Footprint support, paths and settlement membership require separate proof.

| Corpus | Maps | All buildings | Access required | Above zero among required | Multi-level maps | Bridge spans |
|---|---:|---:|---:|---:|---:|---:|
| Cumulative | 212 | 12,527 | 7,827 | 1,185 | 113 | 113 |
| RU-09 | 26 | 561 | 306 | 195 | 20 | 12 |
| RU-10B | 8 | 1,677 | 1,114 | 0 | 0 | 38 |

All 1,114 required buildings in River Towns occupy zero elevation. Change only Hearthvale's target to 72, 96 and 160 while keeping seeds fixed. Each produces distinct ordered geometry digests for bands, water and roads. This motivates a stable geographic boundary and independent terrain streams.

## Dependency audit

Paths are relative to src/native. Preserve usable components behind a single planning sequence.

| Path | Current order and constraint | Integration responsibility |
|---|---|---|
| preview-generation.js, engine/town-generator.js, river-town.js | nwStudioTown → nwRouteTown → nwRiverTownPlan.route fits river banks into a street gap. Dry sites feed lots. land.finish fits relief, water and crossings to the resulting network. | Keep street morphology, lots and architectural choices. Supply terrain, flood exclusions and reserved approaches before routing. Remove dependence of terrain extent on final streets in the new path. |
| mountains.js, natural-order.js, mountain-pass.js | nwMountainBands and water precede a grade-limited spine. Current recipes expose 3–6 levels, road grades 5–25% and foot grades 5–50%. | Feed native support surfaces from an independent field. Reuse grade and descent checks for each approach. |
| generation-foundation.js, kings-roads.js, high-ground.js, terraces.js, hill-lords.js | Settlement uses roads first. nwHighGround samples a 20 × 20 grid of 10 m squares near ordinary roads. | Split intrinsic suitability from final frontage. Keep property, estate and access checks after routing. |
| planning-ground.js, land-survey.js, topography.js | Height and wetness queries, a 24 × 24 overview and bounded topographic queries (768 samples per call). | Use indexed coarse surveys to rank cells. Check actual polygons and route segments on the materialized surface. |
| preview-domain.js, domain.js | Existing-map planning uses detached source, masks, consent and revision checks. | Carry authored objects, protected regions and incident relationships into every planning stage. |
| generation-foundation.js, engine/world-terrain.js, engine/world-relationships.js, engine/world-archive.js | nwStartGeneration handles flat, world, landscape and existing sources. Native validation, encoding and reopen guard admission. | Share reservations and admission across all stages. Validate again after serialization. |

### Compatibility boundary

Dispatch by format and version before reading settings. Replay classic starts, roads-only, mappo-generation-preset v1–3 (generator 2), v4–18 (generator 3), v19 (nested townVersion 1–18 plus landscape) and mappo-mountain-preset v1–14. Preserve legacy seeds, missing options, locks, pack and stamp data, labels, drawn bounds and import limits including the 144 KiB mountain reader. Keep v19 valley, alpine and coast forms, axis, width 6–32, levels 3–6, rise 1–60 and landscape seed. Unknown or malformed recipes must fail before mutation.

Town targets count 1–2,048 principal buildings. Mountain targets count 1–200 planning squares. Homes count 1–60 properties including estates. Keep these units distinct from wings, parcels and bindings. Existing-map replay needs its source. Preserve API feature detection, consent, history and reset. Introduce a new version only with reader, writer, round-trip and rejection fixtures. Keep Schema 12 documents editable. No migration of Schema 11 or older. Retain both interfaces until control-by-control parity, replay and editor tests pass.

## Shared world contract

Plan on a detached revision. Intermediate records below belong to the planner. Native objects remain the editable output.

| Record | Contents | Consumers |
|---|---|---|
| Request | Version, source revision, fixed boundary in metres, world seed, section seeds, user constraints, settlement IDs and quotas, protection and modification policy | All stages |
| Ground | Continuous field sampled at world x,y in metres, absolute heights in mm, parent-relative band deltas, water coverage, support IDs and slope | Survey, routes, environmental placement |
| Survey | Indexed cells with dry area, slope, headroom, support, feasible approach costs and exclusion reasons | Settlement and route selection |
| Settlement | Stable ID, preferred sites, character, total principal target, desired elevation shares, reserved corridors and reachable levels | Street graph, districts, lots |
| Reservation | Owner, footprint or corridor, support, conflicts, dependency IDs, entity and relationship cost | Every writer |
| Result | Native candidate, source revision, changes by ID, per-settlement counts, unmet requests, refusal reasons, work and capacity ledger | Preview, apply, replay and tests |

1. Freeze boundary and protected geometry. Derive stable random streams by seed, subsystem, feature ID and attempt. Resolve ties by stable ID. Population edits invalidate settlements and downstream dependents. They leave the base field, bands and drainage unchanged under fixed geography.
2. Build ridges, valleys and drainage. Convert the sampled field to valid nested contours. Check parent containment, relative heights and water against native surfaces. Report unrepresentable relief. Never silently flatten a mountain.
3. Survey dry buildable polygons before roads. Estimate approach feasibility and reserve corridors before committing lots. Allocate requested shares by largest remainder with stable ties. Report principal counts by support level and absolute height, including lowland, hillside and summit. Count auxiliary structures separately.
4. Connect candidate sites with grade-aware routes. Reserve switchback turns, ramp landings and bridge approaches. Verify actual frontage, whole footprint support, water clearance, parcel ownership, access and descent to the relevant network. Permit independent settlements with their own networks. Check requested inter-town connections explicitly.
5. If access fails, try another approach or site within the work budget. Only explicit permission permits reshaping generator-owned, unprotected ground within area and height limits. Invalidate intersecting water, survey, routes and properties, then revalidate all dependencies. With modification disabled, skip this branch entirely. Unknown provenance defaults to protected.
6. Fill remaining permitted areas with environmental features. Compare retained geometry and relationships by ID. Reject stale revisions, conflicts and invalid candidates. Encode, reopen, check strict connectivity and expose requested, placed and missing counts by reason. Offer partial previews only when valid and clearly identified. Apply with consent as one undoable operation. Cancel or failure leaves the source untouched.

## Capacity and performance

Keep engine/world-primitives.js limits of ±100,000 world coordinates, 9,216 entities, 10,240 relationships and 6,000,000 work units. Respect 128 vertices, 16 rings, 8 polygons and 128 path points, archive 20 MiB, depth 64 and 1.2 million values. Native terrain permits 16 nested levels including the root. Independent ranges can share depth. Qualify any increase against adversarial nesting, save/load, undo and both browsers first.

Reserve source counts plus mandatory terrain, water, route nodes, spans and links before housing. A simple terrace property reserves three entities and four relationships via nwReserveProperties. Add actual wings and links separately. Crownreach Max leaves 65 entities and 120 relationships. Even before roads that allows at most 21 such additional properties. Keep capacity refusals visible.

Local Node 24.24.0 medians in milliseconds, three sequential trials per recipe. Generation includes preview work. Reopen measures fresh host creation and open separately. All 18 replays matched saved project, canvas and scatter after normalizing 32-hex strings and passed strict relationship validation. These timings exclude interactive browser drawing.

| Example | Generate | Reopen |
|---|---:|---:|
| Orchard Falls | 172 | 56 |
| Hearthvale | 205 | 127 |
| Guild Harbor | 494 | 152 |
| Kestrel Watch | 507 | 54 |
| Cloudrest Citadel | 676 | 83 |
| Tideward West | 1,156 | 93 |

Proposed engineering budgets for RGEO-02, subject to measurement. Start with at most 65,536 coarse field samples per plan, 768 per topography query, three approach candidates per site and two local repair passes per region. Charge retries to the same total work ledger. Stop deterministically on exhaustion and report the stage. Track time separately from seed decisions. Compare each legacy case to a same-machine baseline over at least ten paired trials. Investigate median regressions above 20% for generation or reopen. Target p95 below 2 s preview and 500 ms reopen for comparable small worlds over at least 30 trials per browser. Record peak memory, archive bytes and stage work separately for 2K and extreme worlds. These targets have yet to be qualified.

## Delivery order

| RGEO | Milestone | Exit evidence |
|---|---|---|
| 01 | The Great Cartographic Charter | Ratification, audit, model, budgets and baseline |
| 02 | The World Forge | Shared dimensions, boundary, streams and reservations. Same geography across population changes |
| 03 | The Mountain Gods | Irregular connected ridges, peaks and editable contours |
| 04 | The Shaping of the Earth | Buildable folds, plateaus, terraces, hills, valleys, canyons and basins |
| 05 | The Watershed | Drainage, tributaries, lakes and seas |
| 06 | The Royal Land Survey | Dry capacity, elevation suitability and potential access before roads |
| 06B | The Untamed Earth | Seeded origins, branching ridges, isolated relief and irregular clearings |
| 06C | The Winding Waters | Terrain-driven rivers, lakes and drainage |
| 06D | The Living Landscape | Natural valleys, habitable shelves and geographical proximity |
| 06E | The Royal Microscope | Adaptive local surveys and rotated footprint feasibility |
| 07 | The First Settlers | Geography-driven settlement placement and elevation allocations with unmet counts |
| 08 | The Mountain Roads | Contour-following streets, passes, switchbacks, ramps, bridges and verified grades |
| 09A | The Royal Reservations | Reserve full-width climbs, landings, turns and bridgeheads before assigning lots |
| 09B | The Climbing City | Branch from the valley along contours using shared climbs and intermediate landings |
| 09C | The Terraced Boroughs | Variable frontage, irregular properties and buildings along bends |
| 09D | The Great Reconciliation | Repair gaps by retrying approaches and relocating provisional development |
| 09E | The Waterfronts | Integrate riverfront streets, safe crossings, lakeside properties and terraces |
| 09F | The Crown Districts | Civic destinations, markets, summit landmarks and estates responsive to geography |
| 09G | The Hanging Cities | Technical and visual qualification of one connected town before regional expansion |
| 10 | The United Kingdom | Organically connected towns, satellites, highways and wilderness |
| 11 | The Civilized World | Geography-responsive architecture and districts with property and estate parity |
| 12 | The Wild Kingdom | Vegetation, forests and farms respecting occupied land |
| 13 | The Sculptors | Protected edits, bounded reshaping and selective regeneration |
| 14 | The Great Unification | One interface, replay and parity proof before retirement |
| 15 | The Great Geographical Census | Technical and visual qualification of 1,000 worlds with published results and failures |

Each functional batch must be usable in the offline build, with a current-batch atlas, editable examples, UX changes and limitations. Census strata each contain 100 worlds covering flat, hills, mountain valleys, summit, multi-level mountain cities, river, coastal, canyon/basin, multiple settlements and extreme/adversarial inputs. Report complete, partial, refused, invalid and timed-out outcomes separately. Publish coverage gaps, placement ratios, connectivity, preservation, replay, timings and capacity by stratum. Never count missing evidence as success.

## Checkpoint

RGEO-01 changes documentation only. No user controls, saves, API, capacity or runtime changed. Reverting the charter and its AGENTS entry restores the prior documentation. Branch qualification is tracked on the exact batch commit. No merge or release.

Next proposal for RGEO-02: fix the same world extent, seed and protected source, vary Hearthvale demand across 72, 96 and 160, and assert identical field samples and native band and water geometry in the new path. Repeat with different terrain seeds to prove variation. Keep the original v19 replay fixture unchanged. Add conflict, stale source, budget exhaustion, undo and round-trip cases.

## RGEO-02 · The World Forge

Owner approved December 16, 2026 Pacific. Source 55bb3c6d on the native development branch. The first functional increment adds a fixed development rectangle and an independently seeded geographic plan. The UI defaults to a square 1,080 m valley. The limits of 240 to 6,000 m on each dimension apply to development. Surrounding relief and source and outlet waters occupy additional space.

Generation preset v20 extends v19 with required integer landscape.spanX and landscape.spanY in metres. Both wrap townVersion 1–18. The earlier v19 reader keeps the original street-relative layout. Existing Schema 12 maps and API entry points keep their formats.

The land seed determines the river axis in automatic mode. Build native band and water geometry before routing. Align the street gap to the reserved river corridor, apply the same limits to the spacing retry and verify finished footprints. Reserve records for geography and crossings before optional wings. Refuse overflow with a sizing hint. Keep land unchanged on town reroll. Existing-map admission compares retained records and incident links by ID and content, including authored objects, water and terrain.

Hearthvale at 72, 96 and 160 principal buildings is the regression fixture. Compare band and water geometry and a 31 × 31 native support survey. Check road variation, land-seed variation, bounds refusals, protected content, strict connectivity and reopen. Preserve version 19 replay in the browser and exercise version 20 through the public preview.

This batch uses the existing valley, alpine and coastal formations. The town still occupies the valley floor. Continuous fields and new ridgelines begin in RGEO-03. Settlement elevation allocation, switchbacks and multi-level villages follow in RGEO-06 through 09. Reverting the batch restores v19 as the default and removes v20 preset import. Native maps remain independent of their recipe.

## RGEO-03 · The Mountain Gods

Approved December 16, 2026 Pacific, starting from 8d267395. The Royal Atlas now covers only the current batch per owner direction. Keep old downloads independent.

Version 21 extends the v20 landscape with required integer peaks (2–6 per side), rangeWidth (120–900 m envelope) and ruggedness (0–100). The offline generator defaults to four peaks, 300 m width and 65% ruggedness. Earlier recipes use their original planners. Schema 12 and API 0.75.0 are unchanged.

Build a continuous piecewise planar height field in normalized range coordinates from seeded crest positions, asymmetric flank slopes, variable summits and intervening saddles. Intersect each flank with integer level planes. Split contours at saddles and link each resulting ring to the enclosing band one step below. Native coordinates are rounded to millimetres. At most 49 stations per range keep a contour below 128 vertices. Levels times step gives the highest editable summit. A station field is ephemeral. Only the resulting editable bands persist.

Check heights at contour vertices and edge midpoints, tree topology, seed independence, formation variants, capacity, strict connectivity, save and reopen, version dispatch and browser preset round trips. Preserve the v20 valley rectangle and drainage. This increment reshapes the flanking ranges. The headwater shelves and valley-floor placement remain as before. Reverting removes v21 preset support while native maps remain editable. RGEO-04 proposes shaping buildable landforms.

## RGEO-04 · The Shaping of the Earth

Approved December 16, 2026 Pacific. Source 1d1456aa on the development branch. Generation preset v22 adds a required formation and integer breadth from 0 to 100. The new default uses mixed highlands, breadth 60 and a 460 m range envelope. Keep presets 19–21 on the previous paths. No save, API version or capacity changes.

A flat crest extends each cross section while the slopes interpolate to the next contour. The plateau profile widens summit shelves. The terrace profile trades top width for wider intermediate steps. Pass and mixed profiles drop a saddle below the first contour so the two roots separate. Hills, canyons and basins occupy an independent strip within the range envelope. Canyons and basins use nested negative steps. None of these operations modifies the reserved valley, river or water seed. Native admission still validates containment and clearance.

The preview checks up to five pairs of matching flank vertices per summit in the reserved dry strips. At each midpoint it tests full containment of a 22 m square before displaying a 20 m square. A single successful example is sufficient. This bounded search can miss other positions. The overlay is transient. No road, access, district or housing capacity is inferred. RGEO-06 is the broader land survey.

The local matrix crosses seven profiles with three land settings and demands of 72, 96 and 160 on a 1,440 m square valley. Compare geometry per population trio, strict connectivity, archive reopening, signed heights and older recipe replay. Browser witnesses check preview selection, site inspection, earlier versions and v22 import. Rolling back removes the new preset reader while maps remain native. RGEO-05 proposes watershed generation.

## RGEO-05 · The Watershed

Approved December 16, 2026 Pacific. Source 6ba478f9. Default v23 wraps town versions 1–18 and extends v22 with unsigned waterSeed, integer streams (0–2 per range) and fill (0–90% linear basin scale). Keep earlier generation and mountain readers. No map schema, API version or capacity changes.

Use the terminal peaks of the actual sampled ridge as springs. Follow descending stations to the dry valley floor. Reserve collector channels beyond the development rectangle and join the main channel above and below town. The trunk reaches the low lake or coastal bay. Each channel is a native river polygon. Confluences are wet overlaps. Confirm that both banks cross each rim once, through a consecutive chain, using the native waterfall predicate. Try five bounded widths for narrow crests, then refuse an invalid route. Retain natural closed basin lakes on negative shelves. Exclude wet summit squares from preview. Count the new geometry before allocating optional wings.

This is directed procedural drainage. It does not simulate rainfall, flow volume or erosion. Basin fill contracts the floor footprint. Springs and outlet locations depend on geography. Water seed changes channel bends without moving the terrain. Tributaries avoid town lots by construction. The town remains on the valley floor.

Check the full elevation drop at each mouth, containment of each water join, basin depth, negative and missing presets, overlay exclusions, independent seeds, native strict connectivity and replay. A prior coastal trial exposed a collector passing through an unrelated hill. Keep the upper collector beyond the apron until clear. Atlas evidence covers this batch only. Reverting would remove v23 preset support while native maps remain editable. RGEO-06 proposes the land survey.

## RGEO-06 · The Royal Land Survey

Approved December 16, 2026 Pacific. Source 75dcd3be. For fixed worlds v20–23, survey reserved shells before the street planner runs. Repeat with the town footprint excluded. Keep results ephemeral and preserve presets, archives and API versions. The one-shell, parent-first reservation convention is specific to generated worlds. Existing-map planning keeps its local survey and protection rules.

Start at 24 m pitch and widen in 2 m increments to cap work at 65,536 cells. Mark inclusive edge contacts and fill scan lines. Count one 20 m square per wholly clear tile inside the fixed valley or a band. Exclude water, contour edges, then occupied space in that order. Count zero-capacity supports too. Group by shared side and support. Rank by count times (1 + bounding rectangle fill) / 2, divided by (1 + estimated cost / 500 m). Break ties by larger group then scan order. A dry grid search from valley tiles or later road tiles may cross cliffs and undeveloped aprons. Cost is the larger of grid distance and net elevation change divided by an assumed 12% grade. A missing approach scores zero. Internal rises, turns, landing space, legal access and route geometry are unresolved. Group size is a planning estimate. The overlay does not write to the world.

Verify narrow water exclusions, signed parent heights, unchanged pre-road capacity across demand, support corners, earlier recipes, browser inspection and strict connectivity. Rollback removes preview calculations and controls only. Owner feedback on empty space exposes the fixed ridge strips. Before First Settlers, propose a separate seeded layout revision with variable range origins, branching, bends and valley widths, preserving fixed-world replay. Placement, quotas and road construction remain pending.


## RGEO-06B · The Untamed Earth

Approved December 16, 2026 Pacific alongside G26. Baseline 84f97650. Generation preset v24 adds an independent seeded terrain field. Earlier fixed and legacy worlds retain their readers. The terrain seed, form and dimensions determine irregular ridge origins, termination, spurs and summit extent. Sweep variable-height peaks over a warped field. Trace directed triangle crossings, retain external contours, simplify to at most 128 vertices and validate native nesting before allocating the map. Tiny loops are omitted and enclosed hollows are filled. Retry at most six deterministic land candidates with a shared native validation meter. The water seed and population leave a fixed land request intact.

The current planner needs a protected central clearing. Fit valley to town sizes a new request using a detached fixed-valley measurement. Reroll world also requests that fit. Ordinary edits keep dimensions and may report insufficient space. Preserve the default trunk, lake or estuary and bridges. Tributaries and closed basin controls remain available in Watershed. The spring terraces and stream corridor remain constrained until the drainage work. Elevated neighborhoods and connected roads remain outstanding.

Verify strict geometry, crossover seeds, world replay, earlier formats, user-controlled fitting, v24 import and export, and visual silhouettes. The atlas contains this batch alone. Reverting the feature removes the v24 reader while leaving native saves editable. Next is RGEO-06C, The Winding Waters.

## RGEO-06C · The Winding Waters

Approved December 16, 2026 Pacific. Baseline 484b8ef4. Default generation preset v25 extends v24 with winding (0–100), sources (1 or 2) and lakeSize (0–100). Preserve earlier generation and mountain readers, Schema 12 and API 0.75.0. Reverting v25 removes its reader while admitted native maps remain editable.

Grow two upstream high points within the shared ridge field. Survey 24 rays on each side of the upstream junction. Stop at the first exit from a chain of nested contours. Rank shelf candidates by drop, available width and approach distance. Try up to 32 per side with curved and straight descents. Require each fork to start on the correct surface, cross both banks once per consecutive rim and terminate inside the valley river. A spring tarn needs at least 6 m of buffered radius clear of every rim. Keep its footprint out of summit previews. Refuse a missing requested source.

Use relative foothill distance, the water seed and bend setting to steer a monotone valley channel. Reserve its envelope before distributing frontage. Intersect the rendered bank polygon with the swept crossing strip and project the wet extent onto each carrier, allowing for the road radius at both abutments. All native water, access, bridge and terrain rules remain active. The outlet is a lobed ground-level lake contracted away from cliffs or an estuary with a seeded shoreline. All channels, tarns, outlets and bridge spans remain editable. Tour forks first in the preview.

The central clearing and a common confluence are still reserved. This is directed procedural drainage with a level valley floor. No rainfall, erosion, flow rates, free basin search or uphill settlement placement is simulated. Verify source heights, complete drops, confluences, outlet overlap, replay, water-only variation and crossing clearance across seeds and both axes. Compare current-batch maps visually against G26. Next is RGEO-06D, The Living Landscape.

During local post-generation review, moving water on the six-step Cloudrush map and the 320-building Thousand Steps exhausted the two-million-unit review allowance. Keep that allowance. Reduce v25 shoreline vertices and simplify the least significant terrain bends more aggressively, particularly when the field pitch exceeds 14 m. Retain the v24 contour tolerance. Recheck containment, actual water edits, undo, redo, save and reopen.

A paired study of 32 land seeds showed a universal corridor reducing the buildings within 50 m of water from 585 to 459. Use a street allowance for the maximum bend and a separate 12 m clearance from every actual shoreline at prospective lot centres. Reject points inside wet polygons too. Apply normal native verification to the chosen sites. V25 water changes can move buildings and lots as well as bridge spans. The corrected run produced 722 of 2,304 buildings within 50 m and 296 within 25 m. All towns still occupy low ground.

## RGEO-06D · The Living Landscape

Approved December 16, 2026 Pacific. Baseline 55f0de09. Preset 26 adds integer valleyInset (0–100, default 90). Keep the earlier readers, API 0.75.0 and Schema 12. Reverting v26 leaves native maps editable but removes this recipe reader.

Sample seeded spurs along the banks and on either side of the valley ends. Vary clearance by position and delay the second contour according to shelf breadth. Leave a channel to the map edge so the exterior loop tracer cannot fill the valley. The last two of six land attempts reduce warp for dense contours. Retain native containment, drop checks and the shared validation limit. Reserve lower source candidates within the existing 32-descent shortlist.

Auto orients the river along the longer dimension. Recenter streets longitudinally and favor central crossings. Reject candidate centers within 15 m of actual shorelines and root cliffs. Fit measures the same axis with enclosure allowance. Town seed, population and water rerolls preserve the fixed terrain. Unsuitable streets may still require an explicit refit. No terrain moves to accommodate a failed plan.

Count remaining dry groups above valley height with at least four contiguous 20 m survey squares and a grid approach up to 120 m from roads. This is a proximity estimate. Grade, access and residence are unresolved. Compare matched seeds for cliff and water distances. Check both axes, retained land, earlier recipes, preview, save, reset and edits. The visual benchmark remains open. Next is RGEO-07, The First Settlers.

## RGEO-06E · The Royal Microscope

Approved December 16, 2026 Pacific. Baseline 01d6e9fd. Preserve the coarse world survey, preset 26, Schema 12 and API 0.75.0. Keep local results in the preview. Rollback removes the optional inspection and associated tests only.

Scan 160 m around the camera or nearest cliff projection. Start with 20 m tiles, split near edges at 10 m, then use 5 m cells near clear boundaries and 2 m cells at intersected tiles. At most 6,720 cell visits. Reject rim and water contacts, undeveloped floor outside the valley, and after building also occupied footprints and swept corridors. Connect shared edges on one support. Sample 8 × 6, 12 × 9 or 18 × 12 m rectangles oriented along nearby edges and cardinal axes. Centers score proximity to water and cliffs, nearby roads and available clearance. Verify whole rings against native geometry. Stop at eight disjoint examples or 32 probes per patch and 512 probes per scan. Keep native work budgets. Missing fits may reflect sampling limits. Local area is conservative. Counts establish neither capacity nor a right of access.

Test a 14 m rotated ledge, thin water, roads and small occupied polygons. Compare occupied and pre-street phases, repeated scans, actual maps, before and after archive bytes, performance, editor controls and preset replay. Retain current-update-only Atlas evidence. RGEO-07 will address settlement placement.

## RGEO-07 · The First Settlers

Approved December 16, 2026 Pacific. New v27 geography presets request 20% hillside and 10% summit by default. Round combined high ground and summit separately. Give the difference to hillsides. Reserve six valley buildings within the target, or more if centers or civic functions need them. Prorate available elevated capacity after that reservation. Report actual counts, shortfalls and excess retained in the valley. Preserve v26 and earlier recipes and native map formats.

Use up to eight local estate surveys around the nearest raised approaches. A summit is a terminal band. Extend rim-aligned streets only inside clear envelopes. Use the same settlement, separate regions, native parcels, varied functional buildings and entrance paths to public streets. Verify deterministic placement, occupied ground, local binding and archive replay. Unfilled slots remain visible. Elevated streets are independent components. RGEO-08 owns links between levels. The organic town benchmark remains open.

## RGEO-08 · The Mountain Roads

Approved December 16, 2026 Pacific. The v28 generator adds a maximum road grade of 5–25%, default 24%. Keep v27 local-only behavior available. Survey the occupied bands and their parents. Sample low gaps between facing sibling ridges, level approaches along contours, one-step inclines with opposing legs or switchbacks, and level bridge approaches to public junctions. Keep existing terrain, water, street layouts and buildings intact. Rank by distance with a penalty for bridges and extra road sections. Admit each proposed chain through native geometry and relationship checks.

Count only streets linked by public road junction IDs to the original valley component. Expose the number of linked homes, maximum grade, ramps, switchbacks, passes and additional bridges. Limit search to two passes and 32 street attempts in total. An unsuccessful street retains local access. Final archive admission remains mandatory. Check grade from measured length and elevation, partial outcomes, replay and native editing. RGEO-09 owns coordinated placement and network repair to close remaining gaps. Merge and release remain separate.

## RGEO-09A · The Royal Reservations

Revised campaign ratified December 16, 2026 Pacific. G01–G26 remain in effect. The owner approved implementation of 09A. Target for 09G on the fixed 64 requests is at least 95% of requested elevated homes both on their requested ground type and connected, and at least 52 of 64 worlds with every quota met and all upper streets linked. Count partial outcomes, refusals and timeouts in the denominator. Check seed-matched and difficult cases including Juniper Heights, Snowcap, Fox Terrace, Wren Inlet and Slate Market. Evaluate visual quality separately, including empty space, proximity to water, repeated rows, reachability, elevation use and street curvature.

v29 uses a detached valley street graph before frontage selection. Reserve upper streets, future lot envelopes, entrances and validated road chains. Give summit candidates priority within each survey window. Protect turns and bridge approaches, veto competing valley lots and regenerate reservations on expansion. Bind to the final junctions and verify parcel clearance, relationships, grades and archive replay. Count rejected approaches separately from unmet homes. Local-only fallback can use remaining clear ground when the search is exhausted. Keep v28 behavior available. No terrain alteration, schema migration, capacity increase or release.

## RGEO-09B · The Climbing City

Approved December 16, 2026 Pacific. Grow a public network rooted at the valley. Connect contour streets to the reachable component and favor sites near new ramp landings. Offer junctions on long dry shelf traverses and allow unequal ramp runs on cramped ground. Maintain grade limits, clearances, protected frontage and native geometry checks. Search up to twelve windows and 32 sites in the climbing proposal. Compare a detached v29 proposal if incomplete or if several streets share no ramp. Prefer complete placement, then linked homes, then homes using shared ramps. Counts in the editor describe the selected proposal.

Report shared ramp use by tracing real road endpoints. Count homes once even if their route uses multiple shared ramps. Distinguish local-only streets and verify the public graph again from reopened examples. Preserve v29 recipe behavior, native saves and the existing renderer. Irregular lots and frontage are scheduled for 09C.

## RGEO-09C · The Contour Streets

Approved December 16, 2026 Pacific. Fit variable parcels, entrances and home designs to upper street bends. Keep the chosen public junctions, bridge carriers and ramps fixed. Use the supporting rim and a seeded arc inside each cleared shelf. Fit tapered lots on both sides where available. Compute each entrance along the actual polyline with a perpendicular connection at a native road station. Reuse building silhouettes and preserve courtyard holes when fitting a house into its convex parcel. Keep the original row if a bend cannot safely fit.

Check whole footprints and entrance bindings after reopening. Compare repeated rows, setbacks, parcel areas, ground type and valley access against the same 64 requests. New recipes use v31. Replay earlier presets without changing their streets. The save schema, limits and approval boundaries stay unchanged.

## RGEO-09D · The Missing Links

Approved December 16, 2026 Pacific. From this update onward, every Royal Atlas should explain what the viewer is looking at and what changed in the current update. Include orientation, highlighted features, measured effects and remaining limitations. Omit the running history of earlier updates.

The v32 generator retains the v31 draft and replays the chosen proposal before placing isolated groups. Try nearby ground on connected supports, turn the street, revisit public landings and sample previously overlooked summits. Alternate ramp approaches may reach farther along the valley. Accept a replacement only if the number of upper homes with valley access increases and neither elevated quota loses placed homes. Keep all work provisional. No edits to an open map, terrain reshaping, save changes, capacity changes or promotion.

Bound repairs to 56 extra street trials and 18 extra survey windows, at most two trials per neighboring block across up to 20 blocks, and six consecutive failed approaches per support in the window search. Show windows without suitable footprints separately from routing limits, local-only access and unfilled requests. Validate geometry, grade, replay, native editing and reachability by public junction ID after reopening. Keep the 09G qualification decision separate.

## RGEO-09E · The Waterfront

Approved December 16, 2026 Pacific. The v33 generation recipe requires waterfront=true alongside the v32 fields. Editor saves stay unchanged. The detached mountain plan reserves its approaches first. For an unconstrained street network the generator considers up to 24 nearby junctions and ten directions per junction. Up to two public links can extend along a bank. They must stay inside the valley and clear water, cliffs, existing roads and reserved approaches. The normal frontage, parcel and access tests still apply.

The planner scores dry frontage near banks, bridge ends and valley junctions that lead to high ground. A requested plaza gets priority within 45 m of a crossing end. Keep explicit heart assignments and district counts. No new channel cuts or synthetic water. An outlet lake outside the buildable valley may have no nearby lots.

Count valley doors within 35 m of the nearest water polygon, including civic entrances. Measure footprint and lot clearance separately. Compare matched seeds, check public access after reopening, and explain each Atlas scene and its changes. RGEO-09F remains separate.

## RGEO-09F · The Heart of the Kingdom

Approved December 16, 2026 Pacific. Version 34 requires a civicCenter choice in addition to the v33 landscape fields. Keep archive formats and all prior recipes unchanged.

Trace public junctions from the valley. Auto selects a connected pass when present. Otherwise even land seeds favor a connected summit and odd seeds favor a river center. A missing upper route falls back to the river or valley. A pass requires a recorded saddle on the actual descent. Rank the highest connected summit first. A riverside center uses the bridgehead plaza or the nearest waterfront entrance.

Fit the selected hall, castle and temple to the chosen street. Keep the market on a valley public site near the main approach, the church near the market and the manor near the foot of the climb. Reassign only stock properties whose shapes fit both receiving parcels. Preserve the door, road station, parcel, ownership and public approaches at each location. Transfer the civic roof, height and optional label with its function. Retain explicit hearts, packs and stamp assignments. Public spaces use their existing parcel and decoration model. They have no building entrance.

Check matched geography and roads, reopening, access chains, saved landmark identity, edit history and real pass evidence. Count elevated buildings by occupied site, including civic buildings. Keep full campaign judgment in RGEO-09G.

## RGEO-09F-B · Architecture on the Heights

The default v35 recipe extends v34 with upperArchitecture set to true. After civic assignments, group occupied upper parcels by region and match each door to its parcel. Reserve every civic site. Use the active town registry, form weights and scale for the remaining fronts. Unweighted Mixed gives each eligible lot a seeded two-in-five chance to retain its local silhouette. Upper streets use their existing 0.16 m clearance and measure the available core depth. Reject any footprint that extends outside its lot. Keep access, elevation and street geometry intact.

Reopen U and courtyard recipes with river and summit centers. Compare infrastructure and civic geometry between forms and check upper polygons against the reported counts. Older recipes retain their original fitting path. Archive format stays unchanged. Master Masons, household compounds and estate placement remain separate work.

## RGEO-09F-C · The Master Masons

Version 36 requires upperMasons and every v35 geography flag. Fit eligible upper properties after civic placement with the existing Master Masons polygon builder. Automatic uses 85 complexity and 95 variety on upper streets. Explicit settings override those defaults. Existing realism anchors still pin civic assignments. Fixed forms and nonempty form shares take precedence. Keep v35 and earlier replay and the existing map format.

Assign a deterministic district per street in Mixed. A selected district applies across streets. For weighted districts, cluster shares by distance between entries. Use the district theme and honor charter preference, weight, complexity and mass. Preserve the entrance, parcel, road and supporting level. Use 70% bay dimensions on upper lots, keeping a minimum 1.5 m bay and 0.8 m of entry wall on each side when centering a narrow front. Unsuitable requests simplify to an ell or rectangle. Report actual families and simplifications in the upper summary and include upper examples in family visits.

Verify simple and varied settings, court geometry, district rules, fixed-form priority, anchor behavior, native archive reopening and existing civic reservations. Household groups and compound placement remain separate.

## RGEO-09F-D · The Living Household

Use geography recipe 37 with an integer upperHouseholds percentage and the v36 flags. The default selects 60% of eligible lots by seed. Preserve v36 and earlier replay. Keep native map format and existing town household settings. Respect district household shares, guild preferences, named detached uses and the decorative switch.

Fit the full plan on the original parcel before allocating records. Reserve civic buildings. Keep the parcel, road station and main entrance axis. Move the principal door back only on a successful fit and shorten the footprint to the available rear depth. Test side wings and optional gate lodges for containment and mutual separation. An enclosed request can step down to a yard or a pair. Leave an unsuitable site untouched. Allow space for editing. Each functional wing has its own entrance, path and road connection. Shared driveway segments terminate at the original station. Decorative wings have no bindings.

Report candidates, fitted households, courts and wings separately. Verify support, access and editing on reopened archives. Keep multistage estate growth and imported compounds for later work.

## RGEO-09F-E · The Great Estates

Approved December 16, 2026. The v38 landscape adds estateStage (integer 0–3) and applies the existing household share across elevations. District charters, wealth, roof materials, guilds and functional stamps now reach the heights. Valley properties use the same defaults, including sites released by uphill civic moves. Masonry follows mixed form selection. An explicit form keeps priority. Stamps use the original entrance and scale and remain exempt from procedural growth. Compact upper bays use the existing growth fitter with parcel, neighbour and driveway checks. Household targets count principal buildings separately from detached wings. The two fitters account for different parcel geometry. Recipe v37 and earlier retain their rules. No archive format change, merge or release.

## RGEO-09F-F · The Universal Architect

Approved December 16, 2026. Geography v39 requires universal=true. Main plans use measured compact parcels (under 120 m² or shallow entrance clearance). Valley sites defer household construction until civic exchanges finish. Carry the actual parcel ID and seed key into the shared fitter. Eligible lots on every level try the same full, standard and compact plans, mirrored yards, angled side entrances and growth stages. Keep the existing road station, optional approach bend and access binding. Standard valley subdivision requests additional rear space within its clipping limits. Respect landholder layouts, existing fixed forms, imported stamps and charter share. Test both zero and full shares and inspect every zone. No save schema change, merge or release.

## RGEO-09G-A · The Living Neighborhood

Approved December 16, 2026. Recipe v40 requires neighborhood=true. Plan ordinary households after civic placement, grouping actual road connections by side and ordering by station. Use neighbors under 36 m apart to discourage repetition. Mix single homes, domestic and trade wings, open, L-shaped and enclosed courts. Automatic candidate ranking uses civic proximity and street width, with district and wealth influences. Try variations in setbacks, entrance angles and building mass within surveyed lots. Retain the same public street endpoint. Open yards are unbuilt space. No new decoration layer or road edits. Preserve v39 replay, explicit layouts, authored stamps and civic landmarks. Validate across the fixed seeds, inspect matched streets, and report repetitions and remaining access limits. This batch does not qualify 09G as a whole.

### RGEO-09G-B · The Organic City

Version 41 samples the nearest segments of actual water and basal elevation polygons, ranks short connected bends, rejects blocked corridors and removes unused branches after lot selection. Existing public spaces can retain a branch. The planner also rewards dry sites near these features. Where bounds permit, the settlement perimeter follows the network. Drawn limits remain authoritative. Keep v40 selectable and retain the existing map format. This pass does not rebuild high routes or guarantee a lake street on every map.

### Decorative accessories · owner correction after RGEO-09G-B

Use the native decorative class for accessory buildings on valley, terrace and summit properties. Recipe v42 sets driveway off in the common household options, including custom trades. Principal entrances remain functional. Existing maps and v41 recipes retain their earlier access arrangements.

### RGEO-09G-C · Mountain connections

Recipe v43 reserves a share of the extended route search for each ancestor rim when the ordinary repair plan still lacks connected lots. Retry the pending street locations first. Then test additional strips on the requested kind of land, starting with supports already served. Preserve the original road grade, physical support, water, corridor and access checks. Keep the local-only fallback explicit for unresolved requests. A trace follows actual public junction IDs down to the valley. Keep v42 replay and the decorative outbuilding rule.

### RGEO-09H · The Inhabited Valley

Approved December 16, 2026. Recipe 44 adds inhabitedValley. Select up to two separated summit basins using the actual parent hierarchy and seeded shoreline polygons. Require complete containment on a single summit and exclude existing water before street generation. Preserve the catchment, ridge geometry and older recipes.

For unconstrained valley networks, target housing on nearby hills. Sample longer approaches, require progress toward the occupied slope and test each bend against water, basal contours, other streets, reserved climbs and the valley boundary. Remove unoccupied proposals. Rank lots for shore and rim proximity and continuity with occupied slopes. Use contour displacement to bend elevated streets inside the reserved lot envelope while keeping descent junctions fixed. Fall back to the original fit if the wider curve fails. Retain decorative outbuildings, functional principal access and explicit reporting of partial placement.

Compare identical land and settlement controls with the RGEO-09G-D inspection. Record lake exposure, joint rim and water proximity, street curvature and maximum spacing alongside placement and route checks. The distance measures are diagnostic. Long gaps and the absence of woodland still require visual judgment.

Coastal regression at valley inset 80, hillside 25 and grade 18. A flared valley yard extended beyond its surveyed core. Clip the conflicting corner against the nearest point on the reserved approach before fitting architecture. Retain the independent final parcel check and the full browser gesture sequence.

### RGEO-09I · Living Streets

Approved December 17, 2026. Recipe 45 adds livingStreets. Prefer dry frontage beside rivers during district allocation. After civic reservation, link valley sites and occupied upper street centers by a Euclidean minimum spanning tree. Use the longer gaps to rank unused sites. For an eligible gap, exchange one redundant leaf in the same district for an intermediate lot. Preserve landmarks, primary centers, open sites, reserved approaches and selected riverbank sites during exchanges. A drawn boundary or explicit heart plan bypasses the exchange. Limit the search to 144 homes, 36 upper centers, 480 available sites and ten exchanges. This spacing heuristic does not create roads or assert that a gap is buildable.

Use local rim displacement and a seeded asymmetric bend within the upper street envelope. Keep both ends fixed. The common household fitter tries an additional compact decorative placement before simplifying the requested layout. Preserve the path to the principal door, independent editing, and zero driveway bindings for accessories. Retain recipe 44 replay. Compare the same 64 requests and the five named cases against 09H.

Where dry, aim for a river street approximately 26 m from the shore to leave frontage on both sides. Allow one additional candidate when the street budget is full without any riverside bend. Retain the normal exclusions and remove unoccupied extensions.

## RGEO-09J · Living Mountains · G27

Approved December 17, 2026. Exercise reconstruction authority on new generation drafts only. Preserve existing maps, authored constraints, physical checks and prior recipe replay. Recipe 46 compares two full towns at the same input seeds. The second uses distance to the first town's valley road segments to carve a corridor into new shoulders. Recompute the catchment, waterfront sites, neighborhoods, climbs, civic placements and households. Try up to two additional lakes on occupied high ground, each beside at least three entrances previously farther than 35 m from water. Require native admission of the complete result.

For an eligible layout require at least the original number of primary buildings per elevation category and civic placements, with every elevated home served. Allow at most one extra connected component at 60 m and 20 m of additional maximum spacing. Prefer the original in ties. Score 12 points per entrance within 35 m of both water and a rim, two per rim entrance, three per river entrance and two per upper street bending 2 m. Deduct nine per component and 0.65 per meter of maximum spacing, rounded. Distances use straight lines between entrance origins or to polygon edges. This reward is a design choice. Report its individual outcomes on the 64 matched towns and five extra cases.

The bounded first implementation skips a second full world above 192 requested buildings, with no inset, or with explicit outlines, hearts, locks, packs or stamps. Keep the first admitted world on a rejected alternative. No automatic reconstruction on loading, changing or saving accepted towns. No change to the native map format.

The second proposal runs shared climbs and frontage repair together. Reuse support lookups only for the lifespan of one unchanged terrain proposal. Route candidates retain their original tie order. For a rebuilt proposal with an uphill outbuilding, run a trial 10 cm move, undo and redo on a separate editor host before selection. If the probe fails, keep the initial layout. This test samples one outbuilding and cannot guarantee every edit will fit.

## RGEO-09K · The Mountain Architects

Approved December 17, 2026. Recipe 47 coordinates street profiles, occupied shelf contours and links between levels. Keep v46 available for replay. Reuse the two-draft selection, grade limits and authored-work protections from G27. In the eligible drafts, fit shorter curves as well as long contour streets. Keep the two existing junctions. Check parcel clearances, building footprints and driveway access before keeping a frontage. Accessory buildings remain decorative.

Trace three stations along the frontage to shape an eligible supporting rim. Reject obstructions in the swept area. Limit each world to six shaped rims and three new ramps. Try direct and bent routes between neighboring occupied levels, including ordinary approach junctions within 80 m. The current shortest public route between the proposed endpoints must be at least 1.18 times the new length. Keep the old descents. Use the final support polygons for the land survey. Retain native admission and detached edit checks. If a draft fails, retry without the optional shelf and link changes. If necessary use the v46 layout.

Compare 64 matched towns and five extra cases. Check inserted contour points, ramp grades, public connectivity and route lengths on reopened geometry. Report water proximity and spacing alongside street curvature.

## RGEO-09L · Architectural Reclamation

Approved December 17, 2026. Recipe 48 evaluates up to four winding rows on two-sided shelves and up to two inward rows on one-sided shelves. Score usable depth across both shoulders of each door and the fitted footprint envelope. Keep existing junctions and reject corridor conflicts. Fit the upper main outline at its new entrance against parcel edges at four widths for a proposed decorative court. Preserve minimum remaining depth and check final containment and collisions. Valley households keep their rules.

Compare the 64 matched requests and five special cases with recipe 47. Report curved streets, ramps, occupied rims, entrances near water and elevation, forms, outbuildings and functional access. Verify current and prior recipe replay, native editing, browser generation and independent accessory semantics.

## RGEO-09M · The Great Consolidation

Approved December 17, 2026. Recipe 49 ranks neighboring shelves against the valley network on the competing terrain. Test dry bends from existing street nodes toward occupied hillsides and discard branches without a selected site. Keep the native corridor and grade checks.

Compare bounded substitutions of vacant frontage for movable homes before architecture. Retain the original household district, landmarks, centers and reserved open plots. Use predicted entrance locations and occupied upper street endpoints and centers to score the spanning tree after each substitution. Penalize nonlocal gaps, disconnected proximity groups and lost river frontage. Recheck final entrances after fitting. Physical road connectivity is a separate requirement. If the new draft fails admission, retry with recipe 48.

Report the 64 matched requests and five additional controls, including gap regressions and water, architecture and access tradeoffs. No saved map migration.

Seed 44 exposed sensitivity to rolling history chunk boundaries near the edit limit. Use fixed-width repeatable metadata only on the detached recipe 49 edit probe, with 12,000 work units of reserve for variations in real history packing. Admit the actual unique archive independently. Keep all native work limits unchanged. Check repeated recipe generation with distinct real identities and exercise real archive edits across the survey.

## RGEO-09N · Living Watersheds

Start from the recipe 49 winner. When fewer than three main buildings occupy river or lake contour streets, compare a street plan on the same terrain using bank tangent error and shoreline distance at bends. Require a gain in occupied water frontage or nearby homes. Protect district counts, occupied upper access, civic count, upper form count, accessory count, river and combined rim proximity, and the number of 60 m groups. Allow at most three extra metres in the longest spanning link (rounded to tenths).

Search both shoulders of roads for curved lake basins on a single level. Require three newly water-adjacent main buildings per basin and 115 m between basin centers. Test a short downhill stream at a populated cliff using native bank crossing checks when mountain sources are enabled. These separate streams do not model discharge. Admit the changed map and exercise editing before accepting additional water. Keep the selected streets if admission fails. Preserve recipes 1–49 and fixed-layout exclusions.

## RGEO-09O · The River Kingdom

Recipe 51 samples the river between existing crossing reservations. Rank inlet sites by nearby streets and room for a lake. Search both flanks for an uphill route from Kingswater. Fit a spring entirely on one level and a descending channel crossing each intervening rim once. Add the lake even without a feeder if only the river junction fits. Respect a zero mountain source setting. Reserve these polygons before the climb survey and valley lot assignment.

Fit residential bends using distance to the shore and alignment with its tangent. Prefer occupied bank streets in the available site pool and retain the compact infill pass. Check the older layout when the longest entrance link exceeds 120 m, proximity groups exceed six, or the new town has an access or placement shortfall. Keep native geometry and edit limits. Fixed plans and targets above 192 retain their protected behavior. The water graph is geometric and does not model discharge.

### RGEO-09P · The Great Confluence

Recipe 52 explores short chains of vacant lots and moves up to three households jointly. Protect occupied bank streets and civic reservations, try additional hillside approaches within the road budget and favor layouts with fewer separated groups. Test projected positions during search and measure actual entrances separately after generation. A 60 m neighborhood is a connected component of entrance pairs within that radius. It measures spacing only. Check native access independently. Compare the widest link needed to connect all entrances, shoreline occupancy and decorative buildings against the same 69 recipes in version 51. Retain the earlier layout where generation safeguards require it.

### RGEO-09Q · The Great Reformation

Recipe 53 compares the completed recipe 52 town with up to two seeded rebuilds. The original valley streets guide the new slopes. A changed terrain field can displace existing generated districts. Each challenger fits roads, buildings, optional wings, water and crossings and passes native admission before comparison. Skip the search for one proximity group. Stop after the first challenger if the leader has at most three groups and a widest gap of at most 90 m.

Use 60 m steps between main entrances to measure proximity separately from road connectivity. Reward a larger continuous group, fewer disconnected groups, fewer entrances with at most one neighbor, a shorter longest link, occupied bank streets and architectural variety. Preserve placement by elevation, civic count, uphill service and an existing Crown Brook. Against the starting town, allow no extra groups, at most 5 m of additional gap and at most eight fewer members of the largest group. Retain at least 40% of dedicated bank addresses. Cap losses at six entrances near water, six near both water and a rim, two upper forms and ten decorative buildings. A strict score increase breaks the tie in favor of a challenger. Record decisions in transient generation diagnostics. Keep map serialization unchanged.

### RGEO-09R · The War on Empty Land

Recipe 54 adds infillLand to 53. Screen valley sites between entrances within 85 m, 8–56 m from ordinary lowland streets, outside water and terrain bands with edge buffers. Use four-neighbour patches of at least three vacant samples. Compare up to two more complete layouts against the recipe 53 winner. Require positive net coverage at 32 m and a positive combined gain (16 per net sample plus the change in town score). Keep the higher qualifying gain. Preserve placement, civic count, access, brook and group count guarantees. Allow bounded local losses in spacing, waterfront proximity and architecture. Report those tradeoffs separately. Earlier recipes retain their behavior.

### RGEO-09S · The Mountain Kingdoms

Recipe 55 adds kingdoms to recipe 54. Survey summits and prioritize the chain of supports beneath a chosen peak. The first challenger spreads terrace capacity across the slope. A second can favor a nearer summit with a larger street. Rank the admitted plans by occupied levels in sequence, homes on adjacent occupied levels, summit homes directly over occupied terraces and upper street geometry. Require no decline in the first three measures. Keep target placement and native access, retain existing brooks and bound losses to spacing, valley coverage, water and architecture. A separate combined test charges for declines in town quality and interior coverage. Protected inputs bypass the search.

### RGEO-09T · The Serpentine Roads

Recipe 56 adds serpentine. Reshape a detached copy of the winning town. Preserve junctions, bridge carriers, direct inter-shelf shortcuts and building positions. Reserve straight segments around access stations and adjust downstream station distances for the new length. Test bends against nearby geometry. Extend ramp runs before trimming corners. Admit the complete candidate with native validation and the usual edit check. If needed, retry without ramps, then on unoccupied approaches only, then retain the original. The routine local sample covers valley, coast and alpine terrain.

### RGEO-09U · The Riverlands

Recipe 57 replays the winning street plan once, including its branch and mountain choices. Move up to eight ordinary households to vacant dry frontage, favoring lakes, established streets and bridge approaches. Keep civic sites, dedicated bank lots and the last house on a street. Charge for coverage lost at the original site. Compare main buildings only on the admitted map. A group needs at least three buildings within 35 m of one nearest water body linked by dry segments of at most 44 m. Count bridge proximity within 45 m of a span end.

Require growth in grouped buildings without losses to total waterfront, lake or bridgehead counts, mountain occupation, placement, access or civic count. Preserve bridge intervals and carrier lines, the brook if present and the number of settlement groups or better. Limit additional widest spacing to 6 m and net lost interior coverage to six 10 m samples or 10% of prior net infill if larger, capped at ten samples. Limit losses to one upper form and eight decorative buildings. Require a positive combined gain after charging for changes to town quality and coverage. Keep the previous candidate on refusal, then apply the existing Serpentine Roads step. Report the comparison in the preview only. Earlier presets and the map save format remain unchanged.

### RGEO-09V · The Royal Metropolis

After the final bends, rank public junctions with at least three arms by newly served main entrances. Count approach path length and distance along streets up to 95 m. Require four fresh addresses and separate centers by at least 130 m of street and 85 m in plan. Select up to four within the requested count. Assign shared doors once to the nearest center. Add height to low buildings within the density radius, excluding civic landmarks. Preserve footprints and all addresses.

Use shortest public routes from the core as main streets. Widen eligible generated roads by 1 m, preserving bridge carriers and narrow climbs. Refit approach ends without changing the entrance direction. Admit a detached candidate with the regular archive and edit checks. On refusal retry heights alone, then keep the original. The preview reports measured changes. Recipe 58 retains the earlier fixed-input fallback and changes no save format.

### Royal Reformation I · The Great Simplification

The owner approved Batch I. Keep the combined native world preview. Hide historical recipe selection and test earlier versions through the real preset importer. Show one-click generation, landscape type, size, terrain, water, settlement, building count and street pattern. Move inspections, planning and detailed controls under Advanced settings.

Use existing land, water and town seeds. Choose a landscape type and draw each unlocked seed once per random attempt. Respect per-section town locks. Fit only when land is unlocked. A failed initial candidate may try two more combinations. Explicit rerolls affect one seed only. Preserve the existing portable recipe and archive formats. Land and water still interact with placement. Independent terrain and drainage generation remain later batches.

### Royal Reformation II · The Formation of Earth

The owner approved independent terrain. Use landscape preset 15 to store only terrain settings. The town draft stays separate. Trace signed elevation contours across the full generation area without a reserved centerline. Build editable native bands, test strict containment and separation, and retain whole-map admission. No map format changes. The existing integrated town recipes keep their original layout rules until later stages can settle arbitrary land.

Compare the terrain recipe and normalized project with no settlement and alongside 20 and 500 building drafts. Verify history, archive reopening, seed locks and custom dimensions. Keep an atlas of representative outcomes. Water and settlement generation are separate future work.

### Royal Reformation III · The Great Deluge

Land is generated first from the same version 15 inputs. Version 16 adds a water seed and lock, water mode, channel count and width. Sample clear springs from actual contours, reject routes that cross unrelated cliffs or reenter a rim, and let native geometry derive falls. Fit one lake to an available shelf and project a coast onto one of four edges. A second channel can join the main channel. This bounded search may return fewer channels than requested. It models stepped relief without simulating runoff. Settlement placement remains separate.

Scout adds current-law-deluge-chromium and current-law-deluge-firefox. Retain the previous 122 browser assignments and 33 Node shards. Verify saved geometry, independent rerolls, locks, preset replay and native admission on the two new shards.

### Royal Reformation III-B · Waterways

Landscape recipe 17 removes the fixed three-channel, single-lake and single-coast limits from new drafts. Exact counts accept whole nonnegative inputs. Random density scales with world area or length. Multiple outlets, joining tributaries and inland lakes compete for clear terrain. Contour projections constrain each bay. Peninsulas recess the shoreline and islands are dry ocean holes. The terrain recipe and map format stay unchanged.

Native edge length determines maximum shoreline sampling resolution. Shared work accounting bounds placement and the native entity limit bounds total objects. If archive or survey validation runs out of work, retry with a shorter prefix that preserves tributary parents. Distinguish placement shortfalls from budget exhaustion in the preview.

Scout adds current-law-waterways-chromium and current-law-waterways-firefox. All preceding 124 browser assignments and 33 Node shards remain in place.

### Royal Reformation IV · The Great Survey

Inspect the admitted uninhabited draft within the requested dimensions, including empty ground. Reuse the editor's whole-square collision tests and connected terrain patches. Keep the existing editor window contract intact. Sample at 12 m or the longer dimension divided by 96 and rounded up, whichever is larger. This keeps the preview readable. Retry more coarsely only on native work exhaustion. Show the spacing and exclude partial perimeter strips.

Compute square clearance with eight-neighbor distance from obstructions and the boundary. Compute water approaches with four-neighbor travel across the same support, excluding rim cells. Rank one center per qualifying patch, expose all qualifying patches and allow point inspection independent of rank. Keep preferences and filters transient. No new save format, seed, entity, route or settlement.

Add current-law-world-survey-chromium and current-law-world-survey-firefox for the survey checks. Preserve all 126 browser assignments, 33 Node shards and the independent reference job.

### Royal Reformation V · The First Settlements

Landscape version 18 wraps the original terrain recipe (15–17) with a clear survey coordinate and settlement choices. Rebuild and validate the uninhabited draft before growing streets. Keep its physical geometry intact. Check full road and parcel envelopes against water, contour edges and map bounds. Create a connected set of ordinary streets and reuse the terrace entrance, parcel, pedestrian path and access binding machinery. A settlement is an administrative envelope. Its bounds do not certify the buildability of the enclosed ground.

Grow until the requested count, the available connected frontage or a native resource limit is reached. Report the result. A shorter validated prefix can survive archive work exhaustion. Each preview covers a single site and surface. Later work can connect separate settlements. The map format remains unchanged.

Scout adds current-law-world-village-chromium and current-law-world-village-firefox. Keep the previous 128 browser assignments and 33 Node shards stable.

### Royal Reformation V-B · Autonomous Settlement Planning

Generate terrain, drainage and a survey before reserving settlement land. Version 19 wraps an independent version 15–17 terrain recipe with a plan seed, lock, count (zero means automatic) and optional pinned center. No change to the native map format. Preserve version 18 for a single developed settlement.

Rank all clear cells using space, patch area, shoreline access, passes and seeded variation. Automatic density targets one center per 30 hectares of clear land, rounded with at least one when feasible. This is a heuristic. Let explicit requests override it. Relax spacing to use available clear squares. Reserve disjoint whole squares of variable width on their own surfaces. Rank centers by size unless the player pins the primary center. Report any native or survey shortfall.

Expand simultaneous four-neighbor searches from all centers on clear same-surface ground. Connect neighboring regions using a minimum spanning forest. Mark unconnected components as unresolved relationships. A line does not establish road width, grade or crossing feasibility. Batch VI must verify approaches and reserve actual transport geometry before assigning lots. Preserve plan metadata in the preset and editable settlement boundaries in the map.

### Royal Reformation VI · Highways and Roads

Landscape version 20 uses the same inputs as version 19 and adds the regional transport stage. Keep the reservation plan fixed. Charge greater travel cost for ramps and water crossings. Search the shared survey from every center and join the least-cost neighboring networks. Preserve junctions at forks, grade transitions, bridge ends and centers. Respect the native 25% road ramp grade limit and require full-width clearance. Try both sides of a switchback and test against adjacent approaches. Retain validated branches when some fail. Report centers outside the main network. Preserve prior preset replay. Buildings and lots remain separate later stages.

Use two dedicated world-highways browser shards for the plateau and river regression cases. Check native connectivity by junction identity, archive round trips, unchanged reserves and the absence of premature development.

### Royal Reformation VII · Districts and Local Streets

Version 21 adds an independent street seed to version 20 regional planning. Reproduce all earlier geography and transportation before adding local roads. Preserve version 19 and 20 replay. Keep the native map format unchanged.

Use the main approach for orientation and a seeded direction where no highway reaches the settlement. Vary block spacing by role and elevation, distribute junction candidates inside the clear reserve and grow a connected network from the center. Check full road corridors, including shared junctions, before adding alternate connections. Partition the reserve around reachable junctions with clipped Voronoi cells. Each native region has an administrative link to its settlement. These are geographic districts. Assigning land uses, lots and buildings remains later work.

Expose local rerolls and settlement inspection in the preview. Retain valid regional geometry when native limits require coarser spacing or partial placement. Report any unserved centers. Verify preservation, connectivity, district coverage, preset replay and editor integration on two new world-streets shards.

### Royal Reformation VIII · Street-front parcels

Landscape preset 22 adds a parcel seed. Generate parcels automatically after local streets, on both sides of usable frontage. Keep each independent lot inside one district with an administrative owner. Retain a clear approach, avoid road corridors and other lots, and leave tight corners open. Use native archive and editing checks on a detached draft. When editor capacity is tight, distribute lots across settlements in rounds. Report both the number found and the number placed. Earlier versions replay their original stages. No buildings or access paths are created here.

Verify ownership, frontage, upstream preservation, rerolls, preset replay, editor history and reopening on dedicated world-parcels shards for Firefox and Chromium.

### Reformation backlog · Scattered rural buildings

- [x] During building generation, automatically place occasional buildings outside settlement boundaries to break up empty stretches while preserving open countryside. Use the same world preview and seed. Once settlement sites, roads and developed lots are known, look for suitable dry ground with practical access. Favor scattered farmsteads, cottages and roadside inns, with natural gaps between them. Keep footprints clear of settlement reserves, water, steep drops, roads and other buildings. Check that rerunning the same seed reproduces the placement and leaves existing settlements and routes intact.

### Settlement density · Batch VIII follow-up

Use the existing Inspect selection to control a region default and independent settlement overrides. Keep stable lot IDs and geometry as density changes. Determine available frontage and native capacity before applying percentages. Preserve the selected lots as the sites for future building placement. Use dedicated world-density shards in both browsers.

### Royal Reformation IX · Functional buildings

The owner approved Batch IX on December 17, 2026. Continue the same World Generator after parcel selection. Use a separate seed in landscape preset 24 for footprints, heights and isolated roadside sites. Retain existing map formats. Keep lots when the editor cannot accept every building and report the shortfall. Validate actual entrance bindings, road connections, settlement exclusion, building rerolls, editing, history and archive reopening on dedicated Chromium and Firefox shards.

### Great Divide capacity correction before X

Owner approved expanding capacity for the populated map. Verify 3,261 lots, 3,261 houses, 61 rural buildings, 3,322 distinct road connections, an applied edit, history and archive reopening on dedicated Chromium and Firefox workers. Keep the original vacant-lot regression. Charge parcels to separate survey space up to the existing city size, with one extra relationship slot per parcel. Keep the base entity, asset pack, pixel and archive byte limits. Index water candidates and rule out entirely dry boxes before exact overlap tests. Scale physical edit work for terrain and expanded maps from the accepted record counts with bounded review and replay.

### Batch X · unified properties (approved)

Bring the existing property features into the World Generator together. Feed surveyed lots and site conditions into the existing architecture, trade, household and estate planners. Use adjacent compatible frontage where a multi-building property needs more room. Preserve the entrance and road connection when fitting the main building, auxiliary wings, yards and grounds. Reuse the trade labels for signs, district rules, roof materials, property inspection and existing save domains. Keep smaller homes on tight sites. Check rural estates and dense towns together, including density changes, deterministic rerolls, access, editing, history and save reopening. Keep one preview and one set of controls. No separate setup or approval per property type.

Version 25 uses the existing property architects and street survey. A mature trade estate can use vacant adjoining frontage when the combined lot passes the same ward, road, access and neighbor checks. Occupied lots retain priority. The Great Divide seed 42 full-density trial produced 3,261 urban principals and 61 rural principals with 865 auxiliary buildings. Dedicated world-properties Chromium and Firefox workers exercise the property controls and exported map. Version 24 retains its populated-world qualification.

## RGEO-10 · The United Kingdom

Owner approved RGEO-10. Continue from Reformation X using the existing regional survey. Version 26 records the requested development stage (20 through 25). Older regional recipes replay unchanged. Preserve the accepted primary network and test alternate survey corridors for unreachable pairs or detours costing more than twice the direct candidate, including the original crossing penalties. Verify every added branch with native admission. Rank markets by actual reserve area and road approaches. Use road distance to separate market catchments, assign satellites and show the nearest hub. Keep the pinned site independent of capital selection. Use regional roles for local street spacing and core district preferences.

Dedicated world-kingdom workers check a five-settlement offshore fixture, independent road distance reconstruction, a single town, earlier recipe replay, and applying and reopening an editable map. Keep RGEO-11 district and property reconciliation separate.

## RGEO-11 · The Civilized World

Owner approved regional architecture and civic integration. Retain the regional survey, network and density controls in the same World Generator. Version 27 uses the fully developed stage of version 26. Assign local roof, trade, footprint and wealth preferences from district and entrance conditions. Select public buildings on suitable occupied frontage and retain their ordinary access, inspection and editing paths. Respect explicit custom design settings and older recipe replay.

The dedicated world-civil browser pair checks the offshore capital, shoreline exchanges, local architecture controls, upstream geometry, access and native archive reopening. Compare full-density Offshore, Forty Towns and Great Divide examples with their RGEO-10 maps. Vegetation and field generation remain in RGEO-12.

## RGEO-12 · The Wild Kingdom

Owner approved countryside generation. Wrap a regional preset from versions 19 through 27 in version 28 with an independent seed, wild cover and farmland controls. Survey after the selected physical stage, including settlement reserves and rural lots. Use dry level patches for native paint and scatter. Keep the physical project and property canvas unchanged. Keep older recipes opt-in and preserve native archive admission. Show the admitted count if the artwork budget shortens the planned sequence.

Dedicated world-wild Chromium and Firefox jobs cover scenery, farming, clearance, independent rerolls, preset replay and reopening. Compare the populated examples to RGEO-11 and check building, parcel and road history on the Great Divide.

## RGEO-13 · The Sculptors

Owner approved protections, bounded adjustments and local regeneration. Version 29 wraps a regional recipe from versions 19–28. Both modification limits default to inactive until the user opts in. Plan against a detached generated draft, retain native identifiers, relationships and horizontal geometry, then re-admit and reopen the complete result. No migration or release.

Rank contours crossed by steep ramps by descending grade and smaller area. Use each footprint at most once, skip overlapping ancestor and descendant changes, and retain nonzero rises. Protect named elevations and their support chains. Separate permission is required to alter wet ground. Recalculate dependent surface heights and reject any increase in ramp grade. Local regeneration replaces only selected scatter seeds. This pass improves existing climbs and preserves existing routes. It cannot bridge a disconnected gap or regenerate an entire edited settlement in place.

Dedicated world-sculpt Chromium and Firefox workers cover bounds, protection, local regeneration and versioned replay. Compare Offshore, Forty Towns and the Great Divide to their RGEO-12 archives and include coverage of flat land, water, unchanged geometry, unmet targets and history.

## RGEO-14 · The Great Unification

Owner approved one Generation Studio with direct navigation, a single file reader and shared preset downloads. Preserve the existing physical planners, older version readers and editor replacement checks. World stays the default. World and terrain drafts survive town pack changes. Current map preserves marks during a visit and revokes permission on exit. Route a preset by format first, then by its validated version. Loading another workspace never converts property, planning square and main building counts into each other.

| Capability | Studio destination | Evidence |
|---|---|---|
| World geography, water and manual survey | World | Existing survey, waterways and settlement workers |
| Regional roads, streets, density, buildings, architecture, scenery and grade changes | World | Existing regional workers through world-sculpt |
| Town recipes, packs, stamps, section locks and detailed distributions | Town | Existing town and elevation workers |
| Earlier landscape recipes 1–14, passes and estates | Terrain | Existing terrain and estate replay |
| Protected growth, regions, consent and source identity | Current map | Existing open-map and replacement checks |
| Cross-workspace imports, draft retention, malformed input and closing without applying | Shared studio | Dedicated world-studio Chromium and Firefox workers |

Retire the separate navigation and file import paths. Keep distinct planners and native map loading. The preset and archive formats are unchanged. The 1,000-world census remains RGEO-15.

## RGEO-16 · Mountain Reclamation

Approved all four corrections. In the Town pipeline, test the complete street corridor against fixed cliffs before reserving climbs. Move the affected branches first. If necessary, refit the graph along the valley, then try a connected crossing with frontage on both banks. Recompute streets, climbs, switchbacks, parcels, buildings and access through the existing planners. Preserve fixed dimensions, terrain seeds and placement requests. The independent native archive checks remain authoritative.

For a summit civic center or a majority of homes above the valley, compare an alternative connected arrangement when terrace and summit homes share one elevation. Require no reduction in any placement category or the number of connected upper homes. Keep valley-led waterfront priorities, user boundaries, anchors and section locks. No new preset or archive format.

Run the exact RGEO-15 mountain requests with the original generation, replay and archive checks on 150 dedicated shards. The Mountain Reclamation workflow runs on relevant branch changes marked `[mountain-replay]`. Report timeouts and failed attempts separately, including every case that changed from complete to partial. Targets are at least 95 complete cases per group, no road/cliff rejections and at most five valley refusals.
## RGEO-17 · The Living Frontier · approved December 18, 2026 Pacific

World adds branching valleys, forked canyons, irregular basins, asymmetric ridges and Living frontier as opt-in land profiles. Use continuous seeded bearings, secondary formations and the same contour, water and archive checks. Preserve the existing Random distribution. Automatic settlements can follow the local bank or shelf, shrink with density, favor central lots, recover narrow frontage and revisit vacant rural approaches. Respect edited profiles, deliberate open space and existing road and property limits. Compare connected sites only for unpinned automatic plans. Show when editor capacity requires wider plots.

Keep the fixed 1,000-world census comparable. Require zero ordinary empty centers, at least 98 of 100 coastal and 99 of 100 regional completions, and occupancy of every generated street lot. Report stressed worlds separately, including shortages and disconnected roads. Qualify the five profiles and density independently, inspect the resulting maps, and deliver a standalone build and atlas. No merge, release or subsequent batch.

## RGEO-18 · The Last Frontier · approved December 18, 2026 Pacific

Recover crowded automatic hamlets on fragmented dry land, compare real road access and building occupation, and search for shorter downhill reaches when rivers are missing. Preserve site requests, river widths, locked seeds, pins, manual Town profiles, density choices and native geometry and work limits. Compare with the exact RGEO-17 census. Target at least 990 complete worlds, all 900 ordinary worlds, no unbuilt street lots, fewer vacant centers and no empty worlds. Qualify targeted hamlet regressions separately. No subsequent campaign, merge or release.

## RGEO-19 · The Natural Kingdom · approved December 18, 2026 Pacific

World offers Alpine divide, Wooded watershed and Fjord highlands under Geography. Share a seeded ridge and spur field, graduated elevation steps, sampled downhill drainage and moisture-dependent woodland. An independent Archipelago coast fits irregular island chains inside the coastal water. Keep native bank, terrain, planning and archive checks authoritative. Retain earlier named profiles and Random seed distribution. No schema change, merge or release.

Keep the 1,000 RGEO-18 census recipes separate from new coverage. Require all 1,000 complete. Exercise each new profile with the same full World inputs, inspect the actual maps, check dry and wet terrain identity across water rerolls and verify native save and replay. Publish the offline build, atlas and UX findings.

## RGEO-20 · The Living Civilization

Select Living civilization in World to specialize automatic centers by elevation, shore access and road service. The Town planner tries the founding core first. Local roads and clear frontage accommodate later growth, with separate roadside farms. Satellite layouts follow their approach. Character describes a planning preference. A constrained site can use ordinary housing when the keep, market or quay does not fit.

On wild drafts, nearby lowland woods and highland stands of the same kind can share one irregular paint and scatter mask. Verify each contour against the clear survey and neighboring plots. Keep separate stands across barriers. Regenerating a preset can change woodland. Opening an existing map preserves its stored masks. A seed edit affects the whole joined wood. A saved edit to its surviving key takes precedence over other member seeds.

Keep the original 1,000 automatic recipes. Exercise four Living regions independently with deterministic replay, native reopening, occupied lots, regional access, forest joins and the five-stand barrier fixture.

## RGEO-20A · Settlement minimum · approved December 18, 2026 Pacific

Every generated settlement must have at least one functional building. Count actual administrative ownership through districts. Exclude decorative wings and unrelated rural buildings. Zero density means minimum population when buildings are enabled. Planning-only exports retain unbuilt sites as regions. Refuse a populated World that cannot house every settlement. Protect the last building during editing. No merge, release or advance to RGEO-21.

The first building must also reach the settlement on the map. Reject a Town attachment whose functional doorsteps all fall outside the boundary. Try other junctions and the existing local frontage fallback. Audit building footprints against their administrative settlement in the census and minimum-density fixtures.

## RGEO-21B · Generation Studio · December 18, 2026

Quick setup keeps geography, waterways, settlement count and Build through together. The six stops are terrain and water, planned regions, regional roads, districts and streets, parcels, and buildings. Density applies from parcels onward. At zero density populated settlements still need a functional building. Selecting a settlement changes the scope of density. Use default removes its override.

World holds size and land seed. Terrain and Water tune physical features. Nature controls woodland, farms and individual groves. Civilization contains regional hubs, Town profile, architecture and results. Advanced holds plan and layer seeds and road grading. Town profile copies a snapshot only on request. Reroll world respects seed locks. Reset draft restores the recipe from opening World or loading a preset. Use world remains the explicit commit.

Use ranges with readings for visual proportions. Pair ranges with exact entry for target grade and architecture values. Keep dimensions, physical limits, counts and seeds numeric. Use menus for exclusive choices and checkboxes for independent flags. Hide settings expands the preview across all three workflows. Drag and wheel navigate World. Fit restores the frame for the current focus. Town and Current map retain their detailed layouts, existing preset formats and replacement safeguards.

## RGEO-21C · Town and Current map · December 18, 2026

Town keeps geography, size, relief, water, recipe, building count and street layout in quick setup. Terrain and water contains physical controls and tours. Land survey contains the results, capacity and site finder. Town layout groups settlement and roads. Properties groups parcels, buildings and stamps. Districts includes landmarks. Seeds and presets collects temporary holds, shuffle, saved section lock summaries, naming and packs. A single Refresh preview action covers large towns. Temporary holds clear on preset import. Section locks continue to travel with the recipe.

Current map keeps build area, map gestures, property count and seed at hand. Open Land survey for squares and capacity, Settlement centers for siting, Roads for approaches, Growth for density, Parcels for lots and Buildings for architecture and estates. Saving a copy stays available beside the explicit replacement controls. Comparing against the original disables replacement. Changing a plan clears consent.

Use linked sliders and exact input for landscape percentages, relative mix weights, influence, growth and parcel proportions. Keep seeds, counts, dimensions and precise positions numeric. The controls write the same recipes. No change to geometry, preset or archive formats.

## RGEO-21D · Generation Studio help and reset · December 19, 2026

Hover or focus a supported control for a short hint. Help lists reasons for unavailable actions in the visible workspace. Escape dismisses the hint or help first. Ranges keep their exact entry fields. Architecture, land seed locks, individual grove edits and the default density action use explicit labels.

Reset draft affects only the active workflow. World and Town restore the session’s opening recipe or the last preset loaded into that workflow, including its saved locks. Switching tabs does not establish a new reset point. Resetting Town clears temporary seed holds. Current map restores initial settings and removes proposed marks, preview and replacement consent. Clear marks remains available separately. Reset never installs a map, edits history or changes an archive format.

## RGEO-22 · The Royal Cartographers · World controls

The advanced groups in Terrain, Water, Nature and Civilization start at zero. A reading is a relative preference, not a meter or a percentage. Adjust peak frequency, elevation steps, slopes and clustering in Terrain. Water offers reach, winding, branching, lake size and location bias for the current water layout. Nature separates tree density, grove size and merging from the existing cover slider. Civilization controls reserve spacing and size distribution, extra regional shortcuts and crossing preference. Use Default density and per-site density to adjust occupation. Existing clearance, terrain, route, capacity and minimum occupancy checks remain authoritative.

Reset each group independently or use Reset draft.

The owner approved D15 for World preset 30 only when needed. Save preset, Use world, reroll and reset carry nonzero adjustments with the original World version in tuningBase. Neutral settings use the original format. The adjustments object accepts only the sixteen named controls, with integer steps of 5 from −100 to +100 excluding zero. Readers validate the underlying v15–29 recipe separately and reject nested wrappers. Use Save preset to reproduce a tuned draft or save the resulting editable map. Project save formats are unchanged.

## RGEO-22B · The Bounded Kingdom · December 19, 2026

Newly generated World layouts must respect the requested rectangle. Check projected buildings, parcels, districts, bridges, road and path widths, water and painted ground. Cut diagonal river banks at the frame. Remove unused local road exits or shorten straight terminal segments when connections remain valid. Retry unsuitable placements before smaller layouts. An invalid final world cannot be offered as a successful generation.

Generated settlement outlines expand around the full footprints of owned buildings, parcels and local streets when necessary. Rural buildings stay independent. Keep neighboring settlements separate. Restrict distant hillside proposals to the vicinity of their settlement. Right-click regeneration respects the edited boundary. No changes to existing saves, schema, preset versions or the one-functional-building minimum.

Local verification reopened 18 generated worlds covering 80 settlements. The audit checked 8,726 owned building and parcel footprints, 977 roads and 16,841 scatter instances. No out-of-frame objects, overlapping settlement interiors, empty settlements, missing functional access bindings or outside owned footprints were found. To reproduce, run `node scripts/development/region-bounds-audit.mjs default small medium mountains large wooded stress` and run the same command with 17, 77 and 12 in place of default, using small, medium, mountains and wooded for each. Both Firefox and Chromium completed the offline Small, Medium and Stress runs. All 14 targeted tests passed.

Previously accepted out-of-bounds layouts may produce different counts or fallback designs from the same recipe. A generated envelope may include open ground between occupied sites. Existing hand-edited outlines are never expanded during local regeneration.

## RGEO-22C · Shallow regional lots

On the default Stress recipe, the earlier 1,139 buildings comprised 716 principal buildings and 423 secondary structures. RGEO-22B had 734 and 27 respectively. After the earlier property pass hit its work budget, the simpler layout sent 660 properties through roadside fitting. A wide parcel lacked the assumed 6.5 m depth behind its entrance. Projecting past the rear boundary produced a negative span, rejecting the entire roadside pass.

Regional fitting now checks available depth at the door and uses the existing shallow-lot calculation when needed. No work limits, validation rules, density inputs or settlement boundaries changed. The resulting layout has 734 principal buildings and 464 secondary structures, including 437 wings from the recovered roadside pass. The hillside request still has 60 unmet terrace sites.

The valley regression test checks the Stress world through save and reopen. Both offline browsers produced 1,198 buildings in 20 settlements. The RGEO-22B audit repeated across 18 worlds and 80 settlements with 9,163 owned footprints, 977 roads and 16,844 scatter instances passing.

## RGEO-22D · Connected hillside frontage

The Stress recipe filled 28 summit sites but missed 60 terrace sites. The existing survey and center-based retries found no eligible terrace approach within settlement reach. After those passes, World now samples along the inside of terrain rims, prioritizing low approaches near junctions. It uses the remaining route budget, caps samples at 2,048 and retains the ordinary terrain, water, reach, street, access and archive checks. If fitting the larger layout fails, retry the original plan. No change to manual outlines or saved formats.

On the default Stress recipe all 60 terrace homes survived save and reopen. Their access paths connected through roads to the existing network. Settlements 8, 15, 16 and 19 received 12, 17, 28 and 3 homes respectively. Both offline browsers produced 794 principal buildings and 492 secondary structures in total, with the 28 summit sites retained. Other seeds may have unsuitable ground or no valid route.

The RGEO-22B audit across 18 worlds checked 80 settlements, 9,362 owned building and parcel footprints, 1,029 roads and 16,744 scatter instances. All checks passed. The Stress and seed 12 Wooded cases changed counts. The other 16 retained their recorded audit counts.

## RGEO-23 · Natural settlement outlines

Fit a single editable outline only after population and road placement. For generated populated settlements, reduce a padded convex hull toward ten corners and cut at most four broad wedges on long sides. Reject bends shallower than 10 metres. Validate the actual footprints, local streets including hillside lanes, founding center, neighboring settlements and world frame. Use a closer fit if needed. Keep a smaller existing outline when it already meets the limit. Refuse a layout if no valid outline fits 16 vertices. Existing saves, user-edited outlines and planning-only maps are unchanged.

No new controls. The Stress recipe kept 20 settlements, 1,286 buildings and 196 roads in Firefox and Chromium. Planting follows the revised boundaries, so tree positions and counts may change. Run the RGEO-22B census to inspect per-settlement handle counts and the valley tests for the L-shaped case.

## RGEO-24A · Local settlement settings

Select a populated settlement marker or outline to focus it and open a nonmodal card. Its controls stage changes until Regenerate settlement. Local regeneration validates the existing outline, regional connections, complete lots, ownership and at least one functional home. The card reopens after success or a refused layout. Undo restores the prior draft. Right-click regeneration reuses the applied settings.

The size control caps new principal lots from 1 to 300 or Auto. The actual count depends on eligible frontage and density. Road density changes spacing. Hamlet, Village, Town and City influence district use and civic preferences independently of the lot cap. Agricultural and commercial values are relative preferences. Wealth influences footprint and height. Existing custom architectural rules can take precedence. Planning-only sites do not open this card. Older recipes without architecture retain the applicable layout controls.

The Studio name and settings belong to the current draft. Use world transfers the resulting geometry and buildings. Neither presets nor native archives add settings fields. A private intermediate draft that loses its final styled or labelled object recomputes its archive capabilities before admission.

Offline Firefox and Chromium checks select a settlement, stage the fields, request eight new lots, regenerate, reset controls, dismiss and undo. The fixed-seed Small test also checks equal hamlet and city lot counts, distinct district mixes, the minimum household and archive reopening.

## RGEO-24B · Local forest settings

Select a forest in Generation Studio to stage plant density, tree size and the pine share of trees. Regenerate forest replants the selected grove within its edited outline. A vertex edit keeps the staged values. Right-click regeneration uses the last applied settings. Use world retains the resulting scatter source in the existing map format. World presets stay unchanged.

Tree size scales from the original grove each time. Tree mix adjusts relative pine and oak weights, leaving shrub and rock weights intact. Rounded weights, available space and random placement affect actual counts. Reset to defaults stages the original settings. Undo restores the previous layout.

Firefox and Chromium checks cover selection, staging, vertex movement, regeneration, reset, dismissal and undo. The forest draft test checks neighboring groves, zero density, pure pine and oak settings, repeated scaling, invalid input, reset and archive reopening.

## RGEO-24C · Local lake settings

Select a lake to stage size and shoreline irregularity. Apply shoreline checks the new shape in the Studio worker. Size scales both dimensions from 50% to 150%, including island positions and outlines. Irregularity smooths the outer shore below 50% and adds bays and headlands above 50%. The midpoint preserves the starting shape. The vertex count stays fixed.

The starting shape is the generated lake or the latest manually edited shoreline. Applying settings repeatedly uses that same baseline. Editing a vertex establishes a new baseline and keeps pending slider changes. Reset to defaults stages 100% size and 50% irregularity. Undo outline restores the previous draft.

Slider changes that leave the map or change contact with another water body are refused. Existing automatic crossing checks can resize, create or retire bridges while keeping roads fixed. Use world saves the geometry through the existing archive format. Slider baselines live only in the Studio draft. Reroll world discards local edits.

Firefox and Chromium checks cover opening, staging without generation, vertex movement, applying, reset, dismissal and undo. The shoreline regression also checks native reopening, stable scaling, manual edits, water contact, frame bounds, flooding and road crossings.

## RGEO-24D · Local river settings

Select a generated river or tributary. Width scales the original channel from 50% to 150% and shows nominal meters. Meandering straightens reaches below 50% and exaggerates bends above 50%. Bank irregularity adds variation to each side from 0% to 100%. Sliders stage settings until Apply river. Reset to defaults stages the original channel. Undo river edit restores the previous draft.

The Studio keeps the generated centerline and original polygon in the draft so successive changes use the same route before bank clipping. Springs, outlets and tributary joins stay anchored. The native crossing transaction checks revised banks and bridges. Reject edits that change water contact, map edge contact or the number of bridge intervals on a road. Use world keeps the resulting geometry. Presets and archive formats stay unchanged.

Firefox and Chromium exercised selection, staging without worker requests, apply, readback, reset, dismissal and undo. The shoreline test covers a tributary, an outlet, independent river edits, reset, invalid settings, a bridged road and archive reopening. A flat 1200 × 960 survey across water seeds 1–10 requested four rivers and four lakes at width 8 m. Of 200 edits on 40 rivers, 187 applied and reset exactly. Four would change water contact, four would change outlet edges and five exceeded the river clipping rules. All refusals preserved draft bytes. The five width, meandering and bank settings were (90,55,30), (125,50,0), (90,0,0), (150,100,100) and (50,0,100).

## RGEO-24E · Local road settings

Select a road in Generation Studio to focus the segment between two junctions. Apply road commits the staged settings as one draft edit. Reset to defaults stages the original width, geometry, type and surface. Undo road edit restores the previous draft. The existing map format stores the resulting road and appearance. Reroll world clears the local edits.

Level roads use Lane (3 m), Street (6 m), Avenue (10 m) and custom width. These are sizing presets for ordinary roads. On inclines the dropdown switches between the native road and foot ramp classes, subject to terrain grade and clearance checks. Foot ramps inherit the path surface. Other segments can inherit the map style or use Sand, Earth, Stone or Slate solid palette colors. Bridge materials stay independent.

Curvature adjusts the original interior points around the line between the junctions. Originally straight segments start at zero. Existing bends start at 50%. The private draft uses the editor's road review to check width, geometry, access and bridge repairs. Reject edits that change other roads, junctions or bridge identities. Keep manually adjusted segments when regenerating a settlement. Each accepted change rechecks the map and vegetation before publication.

The generated Small regression covers a bend, width, road surface, archive reopening, junction and relationship identity, reset and ramp conversion. The bridge fixture covers map edge and deck width refusals. Firefox and Chromium checks exercise selection, the size dropdown, sliders, swatches, staging, application, reset, dismissal and undo.

## RGEO-24F · Settlement-wide density

Build the full street network and fit each settlement to its usable land before applying population density. Select a repeatable sequence of sites spread across that network. Round the occupied share per settlement, retaining at least one principal building even at 0%. Increasing density fills intervening sites, preserving earlier homes. Keep each home's lot, access and accessory buildings together. Rural homes remain independent.

A density-only edit reuses the fitted layout and restores reserved sites from the draft. An edited boundary or an explicit regeneration can require a new layout. Apply the same distribution to the rebuilt sites. Terrain, access, collision and containment checks still apply. The initial sparse layout pays the cost of fitting a full settlement. Reuse the capacity plan for subsequent density changes. Draft reserves stay out of map saves.

For the default Medium world, the first settlement has 21, 43 and 85 homes at 25%, 50% and 100%. The second keeps its 73 homes during local edits. The stress identity fixture verifies identical output across both namespaces, fixed roads and outlines, and a reduction from 1,286 to 1,270 total buildings when the last settlement changes to 70%.

## RGEO-25 · The Living Canvas · December 20, 2026

Generation Studio offers Preview changes for settlements, forests, lakes, rivers and roads. The existing direct actions remain available. A preview runs the local edit through its normal geometry checks and renders a separate result at the current camera. Show current and Show proposed switch between layouts. The settings describe the proposal while the map totals describe the committed draft.

Apply preview publishes the checked result without rerolling and records one Studio undo. Discard restores the original settings. Changing a field invalidates the proposal. Closing the settings or leaving the selection drops unapplied edits. The editor, recipes and Schema 12 remain unchanged until their usual explicit actions. Automatic slider updates are deferred.

The World Studio browser scenario exercises comparison, discard, Escape, Apply and undo against the default second settlement. Local Firefox review also covered a 25% first settlement, 15% forest density, 82% lake size, 92% river width and Earth road surface.

## RGEO-26 · Living Settlements · December 20, 2026

Editing a settlement in Generation Studio automatically stages its local settings after 180 ms without another change. New input cancels an outdated request. Slider focus stays in the panel and Apply remains disabled while checking. Discard, Escape, switching targets or leaving Studio invalidate queued work. One seed per panel session makes successive layout previews comparable. The source is always the applied draft.

For an unchanged outline, density and lot cap edits reuse existing sites. A name-only edit preserves the physical layout. Other layout settings can rebuild local streets and properties. Compare and Apply reuse the checked result. Undo restores the prior draft. Other panels retain manual preview. No persistence changes.

The default Medium settlement 1 shows 1, 21, 43, 64 and 85 homes at 0, 25, 50, 75 and 100 percent. Firefox review also covered a 12-home cap, street density, wealth, commerce, farming, settlement type, rapid replacement, discard and undo. The browser scenario exercises settlement 2 and verifies the last request, keyboard focus, unchanged editor and map restoration.

## RGEO-27 · Living Wilderness · December 20, 2026

Forest density, tree size, pine share, lake size and shoreline irregularity now use the same 180 ms preview delay and cancellation behavior as settlement controls. The current grove seed is reused during automatic adjustments. Explicit forest regeneration still rolls a seed. A rejected shoreline leaves the draft untouched, keeps Discard available and disables Apply until a valid preview is ready. Roads and rivers retain manual previews.

In the Firefox Medium world with seed 42, Forest 1 went from 130 plants and rocks to 21 at 15% density and zero at 0%. Lake 4 was checked at 82% and 120% size and at 15% and 85% irregularity. A different lake rejected expansion over a building and accepted the subsequent 92% preview. Both panels passed comparison, repeatability, discard, reset, apply and undo checks. The Studio browser test covers both panels, and the forest draft test checks seed retention and adjacent forest independence. No save or preset changes.

## RGEO-28 · Living Networks · December 20, 2026

Road width, curvature, type and surface and river width, meandering and bank irregularity now use the shared automatic preview queue. After 180 ms without a newer input, the existing road or water transaction checks the proposed change. Apply compares the controls with the original panel values so a previewed width cannot be mistaken for the applied width. Invalid previews leave Apply disabled and Discard available. No save or preset changes.

Local Firefox review used the default Medium world. Road 33 accepted a 4 m width and a 6 m street with an earth surface. A 24 m width and driveway conflicts were rejected. Road 16 accepted a 12% bend, and Road 13 accepted a foot ramp. River 2 was tested with 92% and 145% width, 65% and 100% meandering, and 85% bank irregularity. The Studio browser scenario includes rapid changes, rejection recovery, comparison, discard, exact application and undo. The atlas compares these features at matching camera positions.

## RGEO-29 · The Responsive World · December 20, 2026

All five settings panels share a one-entry cache for the previous validated automatic preview. Reuse requires the same panel target, source draft and complete settings. Manual regeneration stays independent. The cached frame follows the same camera, display mode and dimensions checks as other close-ups. Leaving or reopening a panel releases its cached result. New automatic requests wait 120 ms after input and avoid a second scheduling delay. Unseen values retain the existing validation and cancellation path.

A local Firefox comparison at 1600 × 1000 used the default Medium world, seed 42. One run per build measured the time from slider input until comparison controls were visible. Across the five selections median first preview time changed from 889 to 791 ms. Two returns to the same setting per panel gave a pooled median of 804 versus 7 ms. These are local observations, not timing guarantees. The cached views matched the first results pixel for pixel. The same workflow also passed with workers disabled.

The integrated review applied settlement 1 at 25%, forest 1 at 15%, lake 4 at 82%, road 33 at 4 m and river 2 at 92%. The five settings were retained when revisiting their panels. The native save opened with 475 entities and 458 relationships and matched after saving again except for the timestamp. The browser regression also checks the five undo steps and original map. No schema or preset changes.

## Deferred proposals after RGEO-29C · December 20, 2026

The owner paused Royal Geography to focus on the main editor’s interface and navigation. These five proposals are parked for later review. Their numbers reserve the sequence and do not imply implementation approval.

| Batch | Proposal | Intended behavior in Generation Studio |
|---|---|---|
| RGEO-30 | The Living Rivers | Drag river control points, insert and remove vertices, reshape courses and update affected crossings. |
| RGEO-31 | The Living Roads | Drag roads and junctions and reconcile driveways and bridges. |
| RGEO-32 | The Moving Kingdom | Move entire settlements, forests and lakes and reconnect affected infrastructure. |
| RGEO-33 | The Cartographer’s Brush | Draw new settlements, forests, lakes, rivers and roads directly on the generated map. |
| RGEO-34 | The Adaptive World | Reconcile nearby geography, vegetation, properties and infrastructure after local edits. |

Preview the change before applying it. Highlight conflicts in red, preserve unaffected geography and provide undo. Never silently destroy authored work, leave a settlement empty or disconnect infrastructure. Preserve performance and validation budgets.

Resume from the qualified RGEO-29C checkpoint at 11897ae2998979158e67c6528fce420387e6f713, taking subsequent editor changes into account.
