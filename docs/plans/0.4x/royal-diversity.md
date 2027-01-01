# Royal Diversity · A new generation of towns

Owner ratified the revised constitution and authorized Batch I on December 14, 2026. Baseline [5002695](https://github.com/Onyxiadust/Mappo/commit/5002695435dd27d6698fd3c93a8bd6bead3f38b0) on draft PR #165. This is the separate Royal Diversity decision following the [F02 review](royal-stewardship/F02-generation-variety.md). Royal Elevation V and VI are parked until after Diversity. Royal Expansion is shelved, including growth brushes, settlement merging, exclusion zones for expansion, historical development and automated redevelopment.

## Approved decisions

| ID | Scope |
| --- | --- |
| D01 | Preserve the existing generator as Classic. |
| D02 | Version the new generator separately. |
| D03 | Guarantee reproducibility for fixed seeds and settings in a version. |
| D04 | Support multiple road strategies. |
| D05 | Generate irregular polygonal parcels. |
| D06 | Generate complex polygonal buildings. |
| D07 | Allow multiple settlement centers. |
| D08 | Let districts influence generation. |
| D09 | Deferred with Royal Expansion. No historical growth simulation. |
| D10 | Generate landmarks and public spaces. |
| D11 | Integrate user building stamps. |
| D12 | Allow generation layers to be locked independently. |
| D13 | Allow user-defined generation presets. |
| D14 | Preserve Schema 12 and existing saves. |
| D15 | Obtain explicit owner approval before persistence changes. |
| D16 | Require access to every designated functional building. |
| D17 | Keep cul-de-sacs legal. |
| D18 | Permit disconnected settlements only by explicit choice. |
| D19 | Prepare for terrain and water constraints. |
| D20 | Keep generated geometry manually editable. |
| D21 | Preserve single-file HTML distribution. |
| D22 | Keep existing validation and engine authority. |
| D23 | Keep generation independent of continuous simulation. |
| D24 | Require both visual and numerical qualification. |
| D25 | Seek separate approval for each implementation batch. |

## Revised sequence

| Batch | Operation | Deliverable |
| --- | --- | --- |
| I | The Royal Constitution | Classic references, candidate seed system, measurement and budgets |
| II | The Birth of Settlements | Centers, shapes, directional development and density |
| III | The Great Road Revolution | Road strategies and connectivity |
| IV | The Royal Surveyors | Irregular lots, frontage and subdivision |
| V | The Royal Architects | Complex footprints, entrances and stamps |
| VI | The Living Districts | Neighborhood identity |
| VII | The Crown Jewels | Landmarks and public spaces |
| VIII | The King's Cartographer | Controls, locks and presets |
| IX | The Great Census | Integrated qualification, performance and visual review |

## Batch I · RDV-01 through RDV-04

1. **Protect Classic.** Keep the host, public generation and reset on version 1. Reference digests cover the exact canonical project, including geometry, addresses and relationships, for each mode and size over seeds 0–31. Hold name and both namespaces constant. Preserve the order of the five Classic draws per building and the existing Playground bend calculation.
2. **Isolate choices.** Version 2 is an internal candidate. Use unsigned 32-bit seeds and a deterministic word per layer, stable logical key and attribute. A new draw cannot advance another choice. Roads, parcels, buildings and districts have separate key spaces. District generation itself is later work. Fixed input identity and settings reproduce geometry regardless of unrelated draw order. Downstream constraints still apply. The candidate shares the grid, allocator and independent relationship validation with Classic. No editor switch or new version field in an archive. Open reads stored geometry.
3. **Measure variety.** Track distinct projects, street and parcel layouts, ordered endpoint pairs, building width and height sequences, and four-place repeats. Ordered endpoints are a baseline check only. Before road strategy acceptance, compare connectivity independent of numbering and orientation. Require all network nodes reachable and every home bound to a connected street. Inspect matched views at equal zoom. Changing home dimensions cannot satisfy road diversity.
4. **Bound work.** Retain the 6,000,000-unit engine ceiling and meter each additional bounded draw. Refuse exhausted work. No retry loops. Treat proposed generation times as engineering targets pending representative qualification. Aim below 100, 250, 5000 ms at 25, 100 and 2048 buildings respectively, below 1 s at 500 and 2 s at 1000. Measure end-to-end generation separately from Node generation, browser rendering and archive opening. The largest current grid contains 48 homes. No claim about larger towns yet.

Run the focused matrix with `node scripts/development/royal-diversity.mjs` and repeat with `node --import ./scripts/development/native-current-tests.mjs scripts/development/royal-diversity.mjs`. The matrix imports the maintained engine explicitly. Run `node --test tests/native-town-generator.test.js` under both loaders to check the historical and current controls. The existing seed regression also checks layer vectors, extra draws, boundary seeds, version isolation and work exhaustion. Use the full matrix separately when changing generation. Keep it off the ordinary push path.

## Initial evidence

For each version, 192 cases cover two modes, three sizes and 32 seeds. Each project is regenerated and reopened. All 192 Classic digests match the pre-change baseline. Every city size has four width and height sequences in Classic and 32 for the candidate. Across 2,560 homes per version, four-place matches drop from 2,176/2,176 to 285/2,176. Both still have one street layout per city size. Playground has 5, 27 and 32 distinct road shapes in Classic and 5, 29 and 32 for the candidate. Both have one ordered connectivity pattern per size. Maximum observed large city work is 120,275 units in Classic and 120,455 for the candidate.

Release goals remain 32 distinct street layouts and at least 24 connectivity patterns across 32 seeds, 32 building sequences, at least 30 footprint families and variations, full access, reproducibility and compatibility, and a representative 2,048-building trial. Each later batch needs approval. Roll back this batch by restoring the prior generator, inventory and build reference together. No migration, new public API, release, merge or Grand run.

[Focused trial](https://github.com/Onyxiadust/Mappo/actions/runs/49411713583) verified the same 2,289,856-byte standalone in Chromium and Firefox. Both browsers opened large seeds 0, 1 and 4 for both versions at four pixels per metre and reproduced each canonical project. After three warmups per version on one standard GitHub runner, interleaved Node generation with validation across seeds 0–31 took 17.38 ms median for Classic and 17.50 ms for the candidate. These measurements exclude screen rendering. Run-to-run variation can exceed that difference.

## Batch II · The Birth of Settlements

Owner approved RDV-05–08 on December 14, 2026. This is an internal generation candidate with a separate, offline preview. Classic remains the editor default. The generator does not expand existing settlements. Historical growth, Royal Expansion and mountain generation are deferred.

- **RDV-05 · Origins.** Use one to three distinct seeded centers. Snap origins to actual sites, protect their home sites and rank candidates by distance within each catchment. Interleave catchments so a small center participates before a large one fills. A center is a planning location, not a new stored object.
- **RDV-06 · Form.** Place sites on a bounded field of 528 opportunities. Score with deterministic edge variation and a balanced or cardinal preference. Trace a single irregular perimeter around active strips, allowing taper between them. The preview still uses straight local streets connected at a median landing. A site reserve can include both sides of a road. Multi-center settlements share a connected network.
- **RDV-07 · Capacity.** Target 1–192 functional buildings, at least one per center. This measures buildings, not residents. Density 0–100 changes frontage spacing from 32 to 20 metres, street spacing from 64 to 46 metres plus small offsets, and variation at the edge. Preserve clearance at every supported density. Direction weights placement rather than restricting it to a half-plane.
- **RDV-08 · Open land.** Add ceil(target × percentage / (100 − percentage)) potential sites. Reserve a seeded cluster, excluding the centers. Allow 0–40 percent by potential site count. Reserved sites get no building or parcel. This is vacant space, without a permanent easement or edit prohibition. Planning guides are transient. Archives contain ordinary Schema 12 geometry, functional connections and administration only.

To reproduce the extended study run the Batch I matrix commands above. The focused suite includes 32 equal-setting silhouettes and 26 other plans, regeneration, archive replay, boundary containment, open sites, access, direction, density and work refusal. Across 58 plans, 2,880 homes and 822 open sites passed. The highest observed generation charge was 1,847,989 units. A separate sweep generated each target from 1 to 192 once across varied seeds and settings. These trials do not exhaust the seed space. The ordinary regression checks input bounds, work refusal, protected settings and a representative town. Retain the larger matrix as a separate focused check.

The four preview examples hold building count and seed constant. In the separate preview, download a map and open it in the normal editor to edit. No new persisted generator settings, changes to the public API, workflow changes or activation of later batches. Road strategy work requires Batch III approval.

[Focused browser trial](https://github.com/Onyxiadust/Mappo/actions/runs/49414215021) exercised four presets at seed 42, invalid center count, a 192-home export at seed 4294967295 and a reroll in both Chromium and Firefox. Each downloaded map reopened in the standard editor with identical project data.

## Batch III · The Great Road Revolution · approved December 14, 2026 Pacific

The internal road planner builds a connected network first. Grid closes adjacent blocks. Organic warps the lattice and bends streets. Hybrid combines straight and winding sections. Branching keeps a tree. Linear follows a spine with spurs. Radial and Concentric use spokes with partial or complete belts. Road widths vary by role, including narrow alleys on ordinary roads. Loop and curvature preferences apply where the strategy permits. No new road classes.

The planner assigns the Batch II centers to available frontage and rotates each lot and home to face its street. It checks clearances and can stretch the same network once by 50% if too few sites fit. Keep the requested building count or refuse generation. The outer settlement envelope is convex and lots are still rectangular. Classic, standard Generate, public API and save formats stay unchanged. Use the separate Road Studio preview to export ordinary editable maps. No terrain generation or historical expansion.

Run the existing extended study commands above in both environments. The additional 49 cases cover 4,464 homes with a peak charge of 2,221,313 units. At fixed settings, 32 Organic seeds gave 32 distinct coordinate-independent graph signatures using junction degrees and distances. Equal signatures alone cannot prove identical networks. A separate 308-map sweep across all seven strategies passed after the frontage retry was added. These samples do not cover every seed.

The [browser trial](https://github.com/Onyxiadust/Mappo/actions/runs/49416566618) checked every layout at seed 42 in Firefox and Chromium, with matching project hashes after namespace normalization. Each download reopened unchanged in the editor. The trial also exercised invalid input, the maximum seed with 192 homes and rerolling. Batch IV awaits owner approval.

## Batch IV · The Royal Surveyors · approved December 14, 2026 Pacific

The internal parcel generator accepts frontage, depth and variation preferences (integer 0–100). The street planner still selects roads, homes, open sites and access. The survey starts with a street-aligned claim for each home. It trims claims at nearby road corridors and divides competing claims along a common separating line with a small clearance. A protected rectangle keeps each house inside its property. Open sites participate in the subdivision without receiving parcels. Unclaimed gaps remain possible. Lots are convex with straight edges that follow local road segments. This is a frontage subdivision, not a complete land partition.

The separate Parcel Studio preview shows boundaries, pan, zoom and click-to-measure area. Export writes ordinary editable Schema 12 geometry. Planning settings and display overlays are transient. No new public generator, save rules, historic expansion, terrain or building shape changes.

Run the extended study under both loaders as above. The new 21-case comparison covers 1,932 homes with 519 lots of five or more sides and a peak generation charge of 2,508,284 units. It checks replay, archive decoding, connectivity, unchanged non-parcel records, every building corner, pairwise separation, open sites and settlement containment. A separate sweep opened 308 towns in the native editor host. This samples the supported range without exhausting every seed. The ordinary regression adds only the small settings, access and work-limit check. Batch V awaits approval.

The [focused browser trial](https://github.com/Onyxiadust/Mappo/actions/runs/49419186666) exercised all seven street layouts, centre inspection, area selection, overlay controls and editor round trips in Firefox and Chromium. Seed 42 produced matching namespace-normalized projects in both browsers. The seven 72-home examples contain 386 four-sided, 97 five-sided, 19 six-sided and two seven-sided parcels.

## Batch V · The Royal Architects · footprint increment approved December 14, 2026 Pacific

The internal architect planner adds a choice of L, T, U, courtyard, irregular or a seeded mix to the Batch IV settings. The selection is transient. All output uses existing editable local polygons and entrance ports. Mixed draws use the building layer and logical address. Small towns need not include every family. There is no new public API, save format, standard Generate change or user stamp integration in this increment.

The planner expresses each surveyed edge in entrance coordinates and insets it 0.6 m. It measures frontage on either side of the doorway and depth separately at wing endpoints. L and U wings can have different depths. T homes have a street-facing crossbar and a rear stem. Courtyards use a clockwise interior ring. Irregular buildings use a stepped side and angled rear walls. All rounded outer corners must clear every supporting line of the convex property. Refuse invalid geometry without moving a door, shrinking a road or silently replacing a requested family with a rectangle.

The extended study above adds all six modes across seven street strategies. For 42 plans and 1,824 homes, compare all non-building records, building poses, ports, relationships and access against Batch IV. Check actual corner clearance, archive round trips, courtyard voids and deterministic regeneration. The paired study included 356 L, 372 T, 375 U, 361 courtyard and 360 irregular homes. Peak generation work was 3,537,706 units. A separate stress sweep generated and opened 308 plans. These checks sample the domain. Keep the full sweep separate from ordinary CI. The small routine regression checks invalid settings, access and work exhaustion.

The [focused browser trial](https://github.com/Onyxiadust/Mappo/actions/runs/49421757670) opened and reimported the seven seed 42 mixed examples, then selected each family in turn and returned to Mixed on the same Hybrid town. Chromium and Firefox agreed on all thirteen project hashes after namespace normalization. Returning to Mixed restored the original Hybrid hash. The trial also checked invalid settings, maximum seed and building count, reroll and area selection.

## Batch V · The Royal Architects · stamp integration approved December 14, 2026 Pacific

The internal stamp generator consumes native asset pack text and a 0–100 integer chance per address. The separate Stamp Studio can extract stored stamp definitions from a supported Schema 12 save or select a single design from a pack. Source towns and files stay unchanged. The three-design Weavers example is opt-in. Imported names are text. No imports into Classic, automatic adoption of world IDs, new persistence domains or standard Generate changes.

Use the native pack validator before planning. Keep a functional stamp's entrance and choose the longest suitable supporting wall for a functional copy of a decorative design. The door must have at least 0.6 m to either end and a clear approach. Rebase geometry and artwork around the door, preserving proportions, height, holes and shared image data. A recessed or obstructed entrance can make a design ineligible. Test the complete outer footprint at original size against every surveyed edge with a 0.6 m inset. A seeded starting index and cyclic search try alternatives without changing the street plan. With no fit, retain the exact procedural house. Report skipped templates and fallback homes separately. The work meter and final validation still apply to the entire town.

Only used definitions and their images are allocated, with fresh local identities. Stamped output uses the existing format 2 asset domains. Unstamped output stays on format 1. To customize a placed building's footprint or height, detach it in the editor. This does not change other copies.

The paired study adds 14 plans across seven street layouts with 1,008 addresses, 838 placements, independent clearance checks, resource sharing, export and replay. The zero-share and oversized cases reproduce the original layout. The extended checks remain separate from the small routine regression. A separate 308-map sweep exercised all six fallback options and each road family. On all seven 72-home examples, the editor detached a stamp, changed height, restored the initial project by undo and replayed both actions by redo.

The [focused browser trial](https://github.com/Onyxiadust/Mappo/actions/runs/49423764005) tested sample placement, invalid imports, extraction of stored definitions from a generated town, individual pack selection, clearing the pack and editor round trips. Chromium and Firefox agreed on all seven example projects plus the three import and clear comparisons after namespace normalization. Batch VI remains subject to owner approval.

## Batch VI · The Living Districts · approved December 14, 2026 Pacific

The internal planner supports a mixed town or a single district style. For a mix, select up to five anchors from existing homes. Favour connected streets near a centre for merchants, peripheral land for the outskirts and separated sites for the remaining districts. Break ties with keyed district draws. Assign candidate sites by proximity. Retain each district's occupied count, centres and open sites. Rank local frontage for infill or spacing. Where land is scarce, fill deferred sites to keep the requested count. A very small town can have fewer than five districts.

- Merchants cluster near the anchor with shallow setbacks, narrower lots and taller buildings.
- Noble estates favour deeper, wider properties and courtyard homes.
- Artisans favour irregular workshops and narrow eligible local streets. Preserve shared streets and trunk corridors.
- Residential areas mix all five forms with moderate spacing.
- Outskirts favour separated sites and smaller buildings.

A footprint override remains available. Each district can independently use a pack, a single design or a saved town's stored stamps. Keep the Batch V clearance and fallback rules. Namespaced definitions and resources keep pack-local keys independent. Stamps override procedural architecture only where they fit. Regions use conceptual convex envelopes of their member lots. Envelopes can overlap at edges. Native administrative ownership determines membership and is retained on export. Names, tints, local preferences and generation controls live only in District Studio. No new save fields or changes to the standard generator.

The extended paired study covers 21 plans and 1,855 homes with a peak of 3,280,645 generation units. Check ownership, protected centres, open-site counts, containment, access, generation replay, archive replay, isolated stamp assignments and single-style towns. A separate 308-plan sweep generated and reopened all seven road families. The small routine check covers input validation, membership count, access and budget refusal. Extended comparisons stay off the ordinary push path.

At seed 42 across seven 72-home mixed examples, the mean distance to the nearest occupied site was 16.0 m in merchant quarters and 31.9 m on the outskirts. Mean merchant and noble parcel areas were 184.6 and 291.5 m². These are sample observations, not fixed minimums. Batch VII awaits owner approval.

The [focused browser trial](https://github.com/Onyxiadust/Mappo/actions/runs/49426662365) exercised district visits, colour toggling, separate merchant and artisan stamps, pack and save imports, a noble-only town, invalid settings, a 192-building town and rerolling. Chromium and Firefox agreed on seven mixed example projects and six stamp and mode comparisons after namespace normalization. Downloads reopened in the native editor.

## Batch VII · The Crown Jewels · approved December 14, 2026 Pacific

The internal crown generator accepts any subset of the town hall, castle, church, manor, temple, market, plaza, park and village green. An empty selection reproduces Batch VI. The five civic buildings occupy ordinary functional addresses within the requested count. Reject a request for more civic buildings than addresses. Reserve extra street frontage for public spaces without taking open sites or reducing the building count.

Prefer merchant frontage for the hall, market and plaza, noble lots for the castle and manor, residential land for the church and park, workshops for the temple and the outskirts for the green. Protect settlement centres and district anchors. Vacate a site near a destination if another site can house its occupant. Infill favours the civic core and allows more breathing room around estates and greens. Local preferences yield to available land and quotas. The planner budgets additional streets for public sites, favours links near the lattice core and adds gates on the inner concentric belt. Plan clearance at the widest approach before assigning 8 m civic streets. Preserve branching trees.

Castle courtyards are actual voids. Custom landmark packs use the Batch V clearance and entrance checks. A design that cannot fit falls back to the purpose-built footprint. The separate Crown Studio exports ordinary buildings, reserved public parcels, access and administrative relationships. Existing Canvas format 4 saves roof and ground overrides. No new types, save rules, simulated uses or edit restrictions. Names and pins are transient guides. Classic and standard Generate stay unchanged.

The extended study checks 21 plans, 1,855 buildings and 84 public parcels, including tiny towns, maximum-size plans, deterministic replay, access, owner links, custom hall stamps, archive replay and disabling the feature. Peak measured work was 3,401,901 units. A separate stress run opened 308 towns. In seven seed-42 examples, market sites were at most 18.1 m from the hall and plazas at most 26.4 m away, measured between planning sites. These distances describe the examples only. Each example passed an editor castle height change, undo and redo. Keep the large comparison out of the routine regression. Batch VIII requires owner approval.

Existing grid-jitter-2 scatter sources decorate public parcels with market canopies, fountains, trees and shrubs. These decorations persist without counting as functional buildings. The seven examples have five to nine stalls per market and one fountain per plaza.

The [focused browser trial](https://github.com/Onyxiadust/Mappo/actions/runs/49430662507) matched all seven sample projects in Chromium and Firefox. It covered navigation to all nine destinations, custom castle assignment and removal, park selection, invalid input, maximum size, rerolling and reopening the downloaded towns in the standard editor.

## Batch VIII · The King's Cartographer · approved December 14, 2026 Pacific

Generation Studio opens a separate, editable preview in the single-file editor. Classic Generate and the roads-only Playground retain their controls. The dialog offers four starting points, seven street layouts, one to three centers, one to 192 buildings, lot shape controls, district styles, fitted footprints, stamp assignments and nine civic destinations. Optional civic building names use the existing label format. Space markers, guides and district tints stay in the preview.

Reroll seed changes the overall seed. Shuffle settings chooses fresh settings in unlocked sections. Lock records the current seed for that section. A locked section skips shuffle and keeps its random choices when the main seed changes. Deliberate edits remain available. Streets still follow the settlement, lots must fit streets and buildings must fit lots. Lock upstream sections too when the goal is to preserve geometry. A starting point or loaded preset replaces the entire recipe.

The owner authorized portable named presets under D15. A .generation.json file carries mappo-generation-preset version 1, generator 2, the town name, master seed, numerical settings and selections, enabled places, civic label preference, per-layer locked seeds, and stamp assignments. Assignments embed native asset pack text, the one-based chosen design (zero for all), and the district percentage. Export can therefore include imported artwork. Presets contain no editor history, manual map changes or paths to local files. Loading requires a supported version, exact keys, bounded values and validated packs. No local storage, account, remote service or map schema change is required.

Each preview is encoded and opened in an isolated editor host. Use this town passes those same bytes through normal archive admission and the existing replacement prompt. Failed or pending builds cannot replace a project. Opening a preset regenerates the design with fresh identities. To keep later edits, use the editor's ordinary map Save command.

The focused Node study checks preset validation, all six locks, building-only rerolls across seven layouts, selected stamps and civic names in both test environments. Batch IX, terrain generation, settlement expansion and release remain separate decisions.

The [focused browser trial](https://github.com/Onyxiadust/Mappo/actions/runs/49435998916) passed on Chromium and Firefox. It covered rerolls, locks, all starting points, rejection of invalid inputs, single-design stamp selection, preset export and import, preview cancellation, an editable 72-building town with five saved labels, reopening, maximum seed and building count, and a narrow viewport.

## Batch VIII-A · The Royal Embassy · approved December 14, 2026 Pacific

[API 0.75.0](../../api/0.75.0/reference.md) exposes the Studio recipe, validation, reroll and shuffle logic, independent layer seeds, preview, cancellation, installation, direct generation and reset. The API Playground offers a disposable preview example. Studio and the API share the planner, archive writer, admission path and starting recipes. A single staged preview is private to the facade. Acceptance uses the exact admitted bytes and explicit replacement consent. An ordinary map import forgets the starting preset. Classic and roads-only inputs retain their original contract.

The focused API matrix compares all seven layouts under both Node loaders, normalizing fresh identities. It also exercises the maximum 192 buildings at seed 4294967295. No plugin loader, registration system, save changes or release. The Royal Foundry, Royal Guilds and Great Census remain separate decisions.

## Batch VIII-B · The Royal Foundry · approved December 14, 2026 Pacific

Generation Studio and API 0.75.0 now read the same built-in definitions. Existing preset version 1, Classic generation and map formats stay unchanged. The Studio displays the selected footprint and district descriptions and hides street controls when the layout ignores them.

### Adding a built-in choice

Edit the source records passed to `nwCompileTownRegistry` in [town-generator.js](../../../src/native/engine/town-generator.js). Keep IDs stable and preserve order because seeded choices depend on it. Give each entry a unique ID, title and hint. The compiler checks references and freezes the result. A new option can change mixed or shuffled outcomes, so review the reference towns before changing the shipped list.

- Roads select an existing strategy. New street algorithms still require engine code.
- A form with `fit: 'outline'` uses coordinates in the unit square. The first edge runs left to right through the front midpoint at y = 0. Outer rings have positive signed area and holes have negative area. The engine fits the shape to its lot and checks generated geometry.
- Districts reference form IDs and define placement, dimensions, spacing, tone and scatter. Repeating a form gives it more weight.
- A civic building references a district and includes an outline. Open sites use a decoration. Districts and civic buildings automatically become stamp targets.
- Field ranges, defaults and conditional visibility live in `NW_TOWN_CONTROLS`. Optional starting recipes live in [preview-generation.js](../../../src/native/preview-generation.js).

Run `verifyFoundry()` in [royal-diversity.mjs](../../../scripts/development/royal-diversity.mjs) under both Node loaders. It checks invalid records and the VIII-A contract and 46 reference towns after normalizing fresh identities. Royal Guilds (VIII-C) needs separate approval for importing community definitions. This batch accepts no external registry files or executable plugins.

The [offline browser trial](https://github.com/Onyxiadust/Mappo/actions/runs/49442624926) checked ordinary preview and application in Chromium and Firefox. A disposable copy added Avenues, Gable, Weavers, Guild Hall and a starting recipe through records alone. Both browsers produced 71 five-sided homes and one labeled Guild Hall. Those fixtures stay outside the editor.

## Batch VIII-C · The Royal Guilds · approved December 14, 2026 Pacific

The owner approved [community generation pack import](royal-guilds.md) and explicitly approved D15 self-contained generation preset version 2 for pack drafts. Standard drafts keep version 1. The native world remains independent of packs. One local pack at a time adds definitions to a fresh generator instance. No registration in Classic or other API sessions, script execution, new map formats, release or merge.

The [focused trial](https://github.com/Onyxiadust/Mappo/actions/runs/49444912084) exercised both browsers offline, including invalid import, restoration, preset portability, lock retention, agreement with API preview, reset and reopening a generated map. The two-loader Guilds study checks both sample towns, isolation and sixteen rejected inputs. The Census, Mountain Kingdom and settlement expansion remain separate decisions.

## Batches VIII-D through VIII-G · approved December 14, 2026 Pacific

The owner approved the Metropolis, Demographics, Thoroughfares and Silhouette together. D15 separately approves self-contained generation preset version 3 only for an advanced control or a building target above 192. The editor returns to version 1 (standard) or 2 (with pack) when the last such change is removed. Native map formats and Classic stay unchanged. Older builds can refuse the new recipes.

- **Metropolis.** Studio supports 1–2,048 functional buildings, including civic buildings. Above 500, use Refresh to avoid rebuilding at each keystroke. Every generated preview still undergoes independent geometry, access, archive and editor admission. The generator indexes expanded road boxes and nearby sites, preserving source order for exact checks. Large towns use fresh native admission grids. Long outer arcs above 192 split at intermediate junctions. The six-million work ceiling remains in force. Complex combinations can still be refused.
- **Demographics.** Enable weights in Districts or Buildings. The engine divides the target in proportion to positive weights and allocates leftover buildings by largest fractional remainder. Zero excludes a choice. The building mix excludes civic buildings. A successful stamp overrides the underlying form. Size scales ordinary procedural houses from 60% to 120% with a cap at the available lot inset.
- **Thoroughfares.** Set main, secondary and alley widths independently. Civic frontage can widen the adjacent road. In organic, grid, branching and hybrid layouts, the two junction sliders set probabilities for adding eligible links from terminal and other nodes. The connected parent network remains intact. Actual counts appear under the preview.
- **Silhouette.** Select a shape under Settlement or draw 3–32 corners. The outline scales with the requested capacity. The lattice requires space for a complete road corridor and both sides of frontage. Thin parts can remain empty. Widen a narrow neck if the editor cannot connect its two sides. Radial, concentric and linear streets require Natural. Compactness adjusts street spacing down to its construction minimum. The existing Open sites control reserves empty lots.

Run the scale and boundary study with `node --input-type=module -e "import {verifyMetropolis} from './scripts/development/royal-diversity.mjs'; console.log(verifyMetropolis())"`. Repeat under `--import ./scripts/development/native-current-tests.mjs`. Pass a single-element array of layout IDs for independent runs. Keep this study off ordinary pushes. It checks complete road and building access, weights, containment, limits and every layout at 2,048. The Census still needs separate approval.

The [focused browser trial](https://github.com/Onyxiadust/Mappo/actions/runs/49450140240) checked drawn preset round trips and the 2,048-building organic case in the offline editor. From Refresh through a ready preview took 3,169 ms in Chromium and 3,095 ms in Firefox. Including application, save and reopen, the same runs took 11,886 and 11,547 ms. These are single observations. Local Node previews for other street strategies exceeded the five-second aspiration. The focused runs do not certify every setting or replace the Census.

## Batch IX · The Great Census · approved December 14, 2026 Pacific

The [Census report and reproduction steps](../../development/reports/royal-census.md) cover the integrated generation matrix, visual assessment, browser replay correction and performance limits. The approval supersedes the earlier pending Census entries. Gallery, Workshop, Mountain Kingdom and release remain separate.
