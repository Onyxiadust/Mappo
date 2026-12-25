## Standing owner requirement · Develop directly in source modules · 24 December 2026 Pacific

**Implement every feature, fix, experiment and optimization directly in the source modules that own the behavior. Never add a build stage.** This rule supersedes any earlier instructions or examples that use staged builds.

- Find the existing implementation in `src/native/` or `src/consolidation/` and edit it there. If a new responsibility needs its own module, place it in the appropriate domain and connect it through the existing imports and module profile. Keep one implementation of each behavior.
- Keep product logic out of build scripts. The existing compiler must assemble the declared sources directly into one offline HTML file with one inline script. Never implement a change by rewriting generated HTML or JavaScript, injecting overrides, replaying patches, chaining builders or consuming an earlier build.
- Keep the 52 historical stages frozen for reproduction and regression testing only. Never extend them or use their outputs as inputs to the current editor. If a change appears to need another stage, resolve the dependency in the source modules before proceeding.
- Before delivery, identify the modules changed and verify that a fresh source export builds the same editor without historical tools or intermediate builds. If it depends on either, stop and fix the source.

## Standing owner requirement · Maintained source and delivery verification · 24 December 2026 Pacific

**Every MappoStudio build must come from the current maintained source and pass verification before delivery.** This applies to local previews, prototypes, demonstrations, hotfixes, intermediate builds, unchanged rebuilds and releases. It takes precedence over any instruction to attach a build when verification is incomplete.

1. **Start from the latest maintained source.** Check the project instructions, source revision, checkpoint and any newer authorized local work. When local work is ahead of GitHub, preserve it and continue from the verified local source. Resolve discrepancies before building. A delivered HTML file, old archive or temporary workspace cannot serve as the next development baseline.
2. **Keep source and verification in sync.** Update the relevant module profiles, dependency declarations, assets, workers, tests and build instructions alongside the implementation. Never rely on a private script, cached output or prebuilt intermediate. Test that missing required inputs stop the build.
3. **Build cleanly and verify the exact deliverable.** Build in a clean output directory using the documented command. Run the matching verifier and relevant regression tests against that build. Independently rebuild from the same source in a fresh directory and require byte equality. For a source handoff, rebuild from the extracted package. Compare the SHA-256 of the actual file being delivered with the verified output after copying or packaging. Repeat affected checks after any change. Never change a reference hash or weaken a check merely to obtain a pass.
4. **Keep reproducible evidence.** Record the source revision and local changes or a source manifest, build and verification commands, output filename, byte count, SHA-256 and actual test outcomes with the maintained source. Preserve a recoverable local source checkpoint before delivery. Identify byte-identical builds and distinguish local verification from hosted qualification.
5. **Stop delivery on failure.** Missing source, missing dependencies, a failed or skipped required check, a stale output or any unexplained mismatch blocks delivery. Do not attach a fallback build, claim completion or treat a successful browser launch as proof. Repair the source or build process and rerun verification. If blocked, report the failed check and what remains.

### RW-15 · Current local editor preview

The [vegetation checkpoint](tests/rw15/README.md) covers `MappoStudio-RW-15.html`. It exercises overlapping shrubs in RW-14 saves, checks that clearing a tree leaves its center empty and verifies independent plant edits in Firefox and Chromium. The worker checks cover maps with and without remaining rock scatter.

### RW-14 · Editable trees

The [tree checkpoint](tests/rw14/README.md) covers `MappoStudio-RW-14.html`. It checks independent tree decorations through World generation, the Forest brush, edits, history and reopening existing maps. High Pass and Fernford have new artwork. Compare redraw behavior with RW-13 and verify the new tree layer between Studio and the editor.

### RW-13 · Water rendering

The [water checkpoint](tests/rw13/README.md) covers `MappoStudio-RW-13.html`. Compare the same settled views with RW-12 in Firefox and Chromium. Check exact shoreline pixels, overlapping water, islands, falls, fractional scaling and style changes. Keep the fallback for nonstandard transforms. Measure release to full detail separately from any instrumented canvas calls.

### RW-12 · Ground and cliff artwork

The [artwork reuse checkpoint](tests/rw12/README.md) covers `MappoStudio-RW-12.html`. Keep map worker caches private to their scene. Check that overview work leaves visible ground tiles intact. Verify cliff stamp reuse and invalidation with the same bounds, pixel phase and road cuts. Compare identical camera gestures in Firefox and Chromium against the previous verified preview, including warm pans, interrupted redraws and map replacement. Time tests separately from concurrent qualification jobs.

### Earlier camera and artwork checks

The [camera priority checkpoint](tests/rw11/README.md) covers `MappoStudio-RW-11.html`. Check the time to full detail while the overview is building and after it finishes. Confirm background caching resumes after movement and that only the latest view appears. Keep the [redraw checkpoint](tests/rw10/README.md) active. Verify interrupted redraws, exact settled pixels, viewport labels, cache reuse and picking in both browsers. Keep the [first movement checkpoint](tests/rw09/README.md) active. Check first movement on High Pass and saved maps in Firefox and Chromium, including wide windows. Keep the [decoration library](tests/rw08/README.md) checks active. Test [valley relief](tests/rw07/README.md) beside real water as well as raised terrain. Verify [contour heights](tests/rw06/README.md) using saved generated and authored maps as well as High Pass. Keep the [layer visibility](tests/rw05/README.md), [startup](tests/rw04/README.md), [river contour](tests/rw03/README.md) and [zoom cache](tests/rw02/README.md) checks active. The earlier timing exceptions apply only to the RCO-08 bytes.

On 24 December 2026 the owner accepted three p95 exceptions for the RCO-08 local preview. They cover switching cards and drawing during zoom in Firefox on Westmarch, and settling after a pan in Chromium on Old Trails. The RCO-08 checkpoint identifies the approved bytes and measurements. All other requirements remain in force. New measurements or builds with different bytes need their own review. The original timing test still reports these results as failures.

Use `npm run build:preview` and `npm run verify:preview` for the current offline editor. Implement changes in the native and consolidation sources under `src/`. Keep the module profiles, required assets, workers and tests in sync. Build a fresh export with `npm run pack:preview -- NEW_DIRECTORY` and verify the same HTML and receipt there. The active compiler may use only its declared source snapshot. Keep previous HTML, Python transforms, Git patch replay and historical builders out of that snapshot. Only the outer verifier may check the protected pre-F rollback hash.

Keep the [preview and qualification guide](tests/rco08/README.md) current. Preserve [historical reproduction](scripts/development/rrs/README.md) separately through `npm run build:history` and `npm run verify:history`. The old `build:rrs` and `verify:rrs` aliases follow the current preview. Preserve native qualification, historical checks and the owner's separate GitHub, merge, activation and release gates.

## Owner requirement · Decoration tags · 22 December 2026 Pacific

Every new decoration must have an explicit entry in the [maintained decoration catalog](src/consolidation/decorations/catalog/tags.js). Supply semantic tags, a physical placement rule and any relevant companion relationships. Declare the appropriate generation mode when activating automatic placement. A manual-only decoration still needs tags. Keep eligibility and prohibitions separate from inherited preferences. Validate catalog coverage against the complete Add menu on every decoration update, including the final standalone build. Keep generated placements editable and check their rotated footprint, access clearance, and save/reopen behavior.

## Owner preference · Decoration library · 24 December 2026 Pacific

Organize the library into the twelve [browsing categories](tests/rw08/README.md). Give each decoration one primary category in the [active Add menu](src/consolidation/landscape/catalog/menu.js) and keep the category test inventory in sync. Treat themes and collections as search terms. Add a category only for a distinct use that would be difficult to find in the existing menu.

## Owner update · Local work and delivery · 21 December 2026 Pacific

- Work locally by default. Only the owner's explicit GitHub authorization for the current submission permits a push, PR update, or Actions trigger. A batch approval alone covers local implementation. One authorized push does not authorize later pushes, including corrections. This supersedes earlier standing push permissions. Preserve the existing qualification, merge, deployment and release gates.
- Include a downloadable standalone MappoStudio HTML build with every development update only after the standing source and verification requirements above pass. Identify a byte-identical build explicitly. Keep research features isolated until activation is approved.
- Lead with what the owner should notice in the playable editor and short steps to test it. For detached engine work, state that the editor has no visible change and supply a separate demonstration when practical. Explain the internal changes in plain English, actual verification, limitations and the next proposed step. Distinguish local results from GitHub qualification.
- Historical scope for this entry was one submission through REL-06. This record grants no future permission.

## RGEO-20A · Settlement minimum · approved December 18, 2026 Pacific

Every generated settlement must have at least one functional building. Count actual administrative ownership through districts. Exclude decorative wings and unrelated rural buildings. Zero density means minimum population when buildings are enabled. Planning-only exports retain unbuilt sites as regions. Refuse a populated World that cannot house every settlement. Protect the last building during editing. No merge, release or advance to RGEO-21.

## RGEO-20 · The Living Civilization · approved December 18, 2026 Pacific

Add optional Living civilization towns with historic cores, satellite growth, roadside holdings and local character. Join neighboring forests into natural editable woods, including the owner's five-stand example. Preserve physical clearance, Town overrides, planning limits, archive verification and the automatic census. Qualify the four new World cases separately and publish the offline build, atlas and UX findings. No merge or release.

## RGEO-19 · The Natural Kingdom · approved December 18, 2026 Pacific

World offers Alpine divide, Wooded watershed and Fjord highlands under Geography. Share a seeded ridge and spur field, graduated elevation steps, sampled downhill drainage and moisture-dependent woodland. An independent Archipelago coast fits irregular island chains inside the coastal water. Keep native bank, terrain, planning and archive checks authoritative. Retain earlier named profiles and Random seed distribution. No schema change, merge or release.

Keep the 1,000 RGEO-18 census recipes separate from new coverage. Require all 1,000 complete. Exercise each new profile with the same full World inputs, inspect the actual maps, check dry and wet terrain identity across water rerolls and verify native save and replay. Publish the offline build, atlas and UX findings.

## RGEO-18 · The Last Frontier · approved December 18, 2026 Pacific

Recover crowded automatic hamlets on fragmented dry land, compare real road access and building occupation, and search for shorter downhill reaches when rivers are missing. Preserve site requests, river widths, locked seeds, pins, manual Town profiles, density choices and native geometry and work limits. Compare with the exact RGEO-17 census. Target at least 990 complete worlds, all 900 ordinary worlds, no unbuilt street lots, fewer vacant centers and no empty worlds. Qualify targeted hamlet regressions separately. No subsequent campaign, merge or release.

## RGEO-17 · The Living Frontier · approved December 18, 2026 Pacific

World adds branching valleys, forked canyons, irregular basins, asymmetric ridges and Living frontier as opt-in land profiles. Use continuous seeded bearings, secondary formations and the same contour, water and archive checks. Preserve the existing Random distribution. Automatic settlements can follow the local bank or shelf, shrink with density, favor central lots, recover narrow frontage and revisit vacant rural approaches. Respect edited profiles, deliberate open space and existing road and property limits. Compare connected sites only for unpinned automatic plans. Show when editor capacity requires wider plots.

Keep the fixed 1,000-world census comparable. Require zero ordinary empty centers, at least 98 of 100 coastal and 99 of 100 regional completions, and occupancy of every generated street lot. Report stressed worlds separately, including shortages and disconnected roads. Qualify the five profiles and density independently, inspect the resulting maps, and deliver a standalone build and atlas. No merge, release or subsequent batch.

## Royal Reformation · Batch VIII · approved December 17, 2026 Pacific

Automatically place editable street-front parcels inside settlement districts in the existing world generator. Preserve upstream geometry, independent rerolls and earlier presets. Keep structures, including rural buildings, for the building stage. Give new checks their own world-parcels shards. No merge or release.

## Royal Reformation · Batch VII · approved December 17, 2026 Pacific

Generate editable districts and local streets automatically after regional highways. Keep earlier terrain, water, settlements and highway records intact. Preserve isolated communities without inventing regional connectivity. Defer lots and structures. Use dedicated world-streets browser shards. No merge or release.

## Royal Reformation · Batch VI · approved December 17, 2026 Pacific

Generate native regional roads after settlement reservations. Preserve geography, water and settlement sites. Verify bridges, grade-limited ramps, switchbacks, connectivity and partial results. Use dedicated world-highways shards. Defer properties and buildings. No merge or release.

## Royal Reformation · Batch V-B · approved December 17, 2026 Pacific

Plan settlement locations, sizes, relative importance and potential connections automatically on surveyed terrain. Preserve manual selection and single-site generation. Reserve ground before roads and lots. Use dedicated world-region browser shards. No merge or release.

## Royal Reformation · Batch V · approved December 17, 2026 Pacific

The First Settlements adds a settlement preview to surveyed terrain drafts. Keep existing terrain, water and the selected point fixed when rerolling civilization. Preserve functional access, editable geometry and earlier presets. Report actual placement and shortfalls. Use the two dedicated world-village shards. No merge or release.

## Royal Reformation · Batch IV · approved December 17, 2026 Pacific

The Great Survey assesses uninhabited terrain drafts. Keep the survey read-only, preserve generation seeds, geometry and saves, expose every qualifying connected area and explain limitations of sampled estimates. Settlement placement remains a later batch. Use the dedicated world-survey shards and a small local sample. No merge or release.

## Standing generator rule · December 17, 2026 Pacific

Do not introduce arbitrary generator caps. Let the user's request, available geography and native engine constraints determine what fits. Keep defaults and sampling parameters distinct from hard limits. Explain shortfalls and preserve editable results. Document the technical basis for any necessary bound.

## Royal Reformation · Batch III-B · approved December 17, 2026 Pacific

Water amounts can be exact or seeded by density. Allow multiple independent river systems, tributaries, inland lakes, bays, peninsulas and offshore islands. Keep terrain stable and preserve earlier preset replay. Use the new dedicated waterways shards. No merge or release.

## Standing CI rule · December 17, 2026 Pacific

Give new CI workloads dedicated new shards. Keep existing shard assignments intact. Compare the exact plan and timing roster against the last qualified batch before pushing. Preserve historical evidence replay.

## Royal Reformation · Batch III · approved December 17, 2026 Pacific

The Great Deluge adds optional seeded water to uninhabited terrain. Retain editable terrain and water, dry preset replay and existing map formats. Use a small local sample and GitHub qualification on dedicated Chromium and Firefox shards. No merge or release.

## Royal Reformation · Batch II · approved December 17, 2026 Pacific

The Formation of Earth adds an independent uninhabited draft in Generation Studio. Preserve editable native bands, previous terrain and town recipes, and map formats. No reserved settlement corridor, water or civilization in this stage. Use a small local sample and GitHub qualification. No merge or release.

## Royal Reformation · Batch I · approved December 17, 2026 Pacific

Simplify Generation Studio and separate land, water and settlement seed controls. Keep historical versions in recipe replay. Leave RGEO-09W through 09Z paused. Preserve native validation and use small local samples with GitHub qualification. No merge or release.

## Royal Geography · RGEO-09V · approved December 17, 2026 Pacific

The Royal Metropolis uses recipe 58. Grow at connected centers and distinguish their main streets. Preserve access, earlier recipes, waterfront settlement and fixed inputs. Small local examples and GitHub qualification only. No merge or release.

## Royal Geography · RGEO-09U · approved December 17, 2026 Pacific

The Riverlands uses recipe 57. Prefer dry, inhabited banks, lake neighborhoods and bridge approaches. Preserve crossing geometry, functional access, fixed inputs and earlier recipes. Keep local comparisons small and run GitHub qualification. No merge or release.

## Royal Geography · RGEO-09T · approved December 17, 2026 Pacific

The Serpentine Roads uses recipe 56. Reshape open street segments and mountain turns. Preserve fixed player work, crossings, access and earlier recipes. Use a small representative local sample and GitHub qualification. No exhaustive local comparisons. No merge or release.

## Royal Geography · RGEO-09S · approved December 17, 2026 Pacific

The Mountain Kingdoms uses recipe 55. Prefer inhabited terraces below summit streets on the same mountain. Compare completed layouts against recipe 54 and preserve player work, earlier recipes, access and placement quotas. Report 64 matched towns and five controls. No merge or release.

## Royal Geography · RGEO-09R · approved December 17, 2026 Pacific

The War on Empty Land uses recipe 54. Find contiguous gaps inside settlements, try existing frontage and new streets, and charge for each newly vacant sample. Protect earlier recipes and player work. Compare 64 matched towns and five controls. No merge or release.

## Royal Geography · RGEO-09Q · approved December 17, 2026 Pacific

The Great Reformation uses recipe 53. Compare finished disposable layouts against recipe 52 after fitting water and architecture. Protect player work, placement quotas, native access and earlier recipes. Report 64 matched towns and five controls. No merge or release.

## Royal Geography · RGEO-09P · approved December 17, 2026 Pacific

The Great Confluence uses recipe 52. Reclaim gaps between hillside and bank districts with coordinated infill. Keep functional access, decorative independence and earlier recipes. Compare 64 towns and five controls with recipe 51. No merge or release.

## Royal Geography · RGEO-09O · approved December 17, 2026 Pacific

The River Kingdom uses recipe 51. Plan mountain streams, connected lakes and occupied waterfront districts together. Preserve earlier recipes, physical admission, access and decorative wing independence. Compare 64 matched towns and five controls with recipe 50. No merge or release.

## Royal Geography · RGEO-09N · approved December 17, 2026 Pacific

Living Watersheds uses recipe 50. Compare shoreline streets, fit coves and native waterfalls near occupied land, protect settlement cohesion and architecture, and retain earlier recipe replay. Compare 64 matched towns and five controls with recipe 49. No merge or release.

## Royal Geography · RGEO-09M · approved December 17, 2026 Pacific

The Great Consolidation uses recipe 49. Bring occupied shelves and valley streets together through surveyed infill and hillside approaches. Keep earlier recipes, civic sites, open space, district quotas and decorative accessories. Compare the 64 matched towns and five extra cases with recipe 48. No merge or release.

## Royal Geography · RGEO-09L · approved December 17, 2026 Pacific

Architectural Reclamation uses recipe 48. Compare curved frontages for usable yards and principal footprints while preserving occupied cliffs, access and decorative wing independence. Keep earlier recipes replayable. Compare 64 matched towns and five extra cases with recipe 47. No merge or release.

## Royal Geography · RGEO-09K · approved December 17, 2026 Pacific

Mountain Architects uses recipe 47. Shape supporting rims from occupied streets and fit useful extra routes between adjacent levels within the approved generation sandbox. Keep grades, physical validation, existing descents and independent decorative accessories. Preserve earlier recipe replay. Compare against 64 matched towns and five additional cases. No merge or release.

## Royal Geography · RGEO-09J · approved December 17, 2026 Pacific

G27 applies to disposable generated worlds only. Living Mountains uses generation preset v46. Protect player work and previous recipe replay. Compare alternate terrain at the same seeds, retain native validation, main quotas, access and decorative accessory semantics. Report 64 survey towns and five additional cases. No merge or release.

## Royal Geography · RGEO-09I · approved December 17, 2026 Pacific

Living Streets uses recipe v45. Keep earlier recipes replayable and all accessory wings decorative. Preserve frontage eligibility, district counts, designated green space, civic sites, user boundaries and descent junctions. Compare the 64 inspection controls and five additional cases with v44. No release or merge.

## Royal Geography · RGEO-09H · approved December 16, 2026 Pacific

The Inhabited Valley uses recipe v44. Preserve v43 replay and the fixed geography of existing maps. Fit lakes before streets. Keep parcel checks, road grades, connected descents and decorative outbuildings. Compare against the 64 inspection requests. No merge or release.

## Royal Geography · RGEO-09G-C · approved December 16, 2026 Pacific

New Organic City recipes use v43. Preserve previous recipes, decorative accessories and the main building quotas. Trace public roads through real junctions to verify mountain access. Do not promote a local street without a route. No merge or release.

## Royal Geography · Decorative accessories · December 16, 2026 Pacific

New Organic City recipes use v42. Outbuildings on all elevations are decorative. Preserve functional access for principal buildings, v41 replay and existing maps. RGEO-09G-C is separate.

## Royal Geography · RGEO-09G-B · approved December 16, 2026 Pacific

The Organic City uses recipe v41. Preserve v40 replay, drawn boundaries, public access and reserved climbs. Keep bends tied to real banks and mountain feet. Local-only upper routes remain for separate review. No release or merge.

## Royal Geography · RGEO-09G-A · approved December 16, 2026 Pacific

The Living Neighborhood uses recipe v40. Keep v39 replay. Compare real street neighbors by road, side and station. Preserve explicit layouts, stamps, landmark roles, access and main building counts. Later 09G work, merge and release remain separate.

## Royal Geography · RGEO-09F-F · approved December 16, 2026 Pacific

The Universal Architect uses recipe v39. Retain v38 replay. Use parcel geometry for compact plans, a common household fitter and real access for all elevations. Preserve civic sites and authored stamps. Merge and release remain separate.

## Royal Geography · RGEO-09F-E · approved December 16, 2026 Pacific

The Great Estates uses recipe v38. Keep v37 replay intact. All ordinary lots including released civic sites get access to the same architecture controls. Preserve custom stamp geometry, independent access and the main count. Merge and release remain separate.

## Royal Geography · RGEO-09F-D · approved December 16, 2026 Pacific

The Living Household uses v37. Preserve v36 replay and the surveyed main count. Wings are separate native buildings with individually bound paths when routed. Estate growth, merge and release remain separate.

## Royal Geography · RGEO-09F-C · approved December 16, 2026 Pacific

The Master Masons uses v36. Keep v35 replay, civic reservations, explicit anchors and fixed footprint precedence. Household compounds, estates, merge and release are separate.

## Royal Geography · RGEO-09F-B · approved December 16, 2026 Pacific

Architecture on the Heights uses v35 for shared footprint fitting. Preserve v34 civic replay. The remaining architecture work, merge and release are separate.

## Royal Geography · RGEO-09F · approved December 16, 2026 Pacific

[The Heart of the Kingdom](docs/plans/0.4x/royal-geography.md#rgeo-09f--the-heart-of-the-kingdom) adds v34 civic placement. Keep v33 replay. RGEO-09G, merge and release remain separate.

## Royal Geography · RGEO-09E · approved December 16, 2026 Pacific

[The Waterfront](docs/plans/0.4x/royal-geography.md#rgeo-09e--the-waterfront) adds v33 valley frontage near banks and crossings. Preserve previous preset replay. RGEO-09F, merge and release remain separate.

## Royal Geography · RGEO-09D · approved December 16, 2026 Pacific

[The Missing Links](docs/plans/0.4x/royal-geography.md#rgeo-09d--the-missing-links) adds v32 provisional street repairs. Keep v31 replay. RGEO-09E, merge and release remain separate.

Owner direction for every Royal Atlas from 09D onward: include a plain-language scene guide and a summary of what the current update added or changed. Explain the selected example, the visual markers and any remaining gaps. Keep the Atlas focused on the current batch.

## Royal Geography · RGEO-09C · approved December 16, 2026 Pacific

[The Contour Streets](docs/plans/0.4x/royal-geography.md#rgeo-09c--the-contour-streets) adds v31 elevated frontage fitting. Preserve v30 replay and show reachability separately from property shape. RGEO-09D, merge and release remain separate.

## Royal Geography · RGEO-09B · approved December 16, 2026 Pacific

[The Climbing City](docs/plans/0.4x/royal-geography.md#rgeo-09b--the-climbing-city) adds v30 shared mountain approaches. Retain v29 replay and distinguish local streets from public valley routes. RGEO-09C, merge and release remain separate.

## Royal Geography · RGEO-09A · approved December 16, 2026 Pacific

[The Royal Reservations](docs/plans/0.4x/royal-geography.md#rgeo-09a--the-royal-reservations) introduces v29 planning before lots. The owner ratified 09A–09G and the revised sequence through 15. Only 09A is authorized for implementation. Keep v28 replay and report placement separately from access. RGEO-09B, merge and release remain separate.

## Royal Geography · RGEO-08 · approved December 16, 2026 Pacific

[The Mountain Roads](docs/plans/0.4x/royal-geography.md#rgeo-08--the-mountain-roads) introduces v28. Preserve native ramp grades, level bridge spans, explicit public reachability and local-only fallback. RGEO-09, merge and release remain separate.

## Royal Geography · RGEO-07 · approved December 16, 2026 Pacific

[The First Settlers](docs/plans/0.4x/royal-geography.md#rgeo-07--the-first-settlers) adds v27 quotas and locally served elevated streets. Preserve explicit shortfalls and separate local access from valley connectivity. RGEO-08, merge and release remain separate.

## Royal Geography · RGEO-06E · approved December 16, 2026 Pacific

[The Royal Microscope](docs/plans/0.4x/royal-geography.md#rgeo-06e--the-royal-microscope) adds local adaptive site discovery. Keep this survey ephemeral, with exact footprint checks, independent whole-world estimates and no implied access. RGEO-07, merge and release remain separate.

## Royal Geography · RGEO-06D · approved December 16, 2026 Pacific

[The Living Landscape](docs/plans/0.4x/royal-geography.md#rgeo-06d--the-living-landscape) introduces v26. Preserve fixed terrain, dry shelf surveys, independent replay and the current-batch Atlas. RGEO-07, merge and release remain separate.

## Royal Geography · RGEO-06C · approved December 16, 2026 Pacific

[The Winding Waters](docs/plans/0.4x/royal-geography.md#rgeo-06c--the-winding-waters) introduces v25. Keep downhill fork validation, projected bridge clearance, earlier replay and the current-batch atlas. RGEO-06D, merge and release remain separate.

## Royal Geography · RGEO-06B · approved December 16, 2026 Pacific

G26 and the revised [Royal Geography campaign](docs/plans/0.4x/royal-geography.md) are ratified. The Untamed Earth introduces v24, seeded relief and explicit valley sizing. Preserve earlier replay and visual qualification. Keep the atlas current-batch only. RGEO-06C, merge and release remain separate.

## Royal Geography · RGEO-06 · approved December 16, 2026 Pacific

[The Royal Land Survey](docs/plans/0.4x/royal-geography.md#rgeo-06--the-royal-land-survey) compares pre-road land with remaining clear groups on fixed worlds. Keep markers optional and approaches advisory. Preserve preset replay and the current-batch-only atlas. Seeded range placement, RGEO-07, merge and release remain separate.

## Royal Geography · RGEO-05 · approved December 16, 2026 Pacific

[The Watershed](docs/plans/0.4x/royal-geography.md#rgeo-05--the-watershed) introduces generation preset v23 with fixed terrain, separately seeded water and native tributaries. Preserve v19–22 replay, dry summit surveys and the current-batch-only atlas. RGEO-06, merge and release remain separate.

## Royal Geography · RGEO-04 · approved December 16, 2026 Pacific

[The Shaping of the Earth](docs/plans/0.4x/royal-geography.md#rgeo-04--the-shaping-of-the-earth) introduces generation preset v22, shaped terrain and summit space previews. Keep earlier preset replay, dry reserved mountain strips and the current-batch-only atlas. The summit check does not establish road access. RGEO-05, merge and release remain separate.

## Royal Geography · RGEO-03 · approved December 16, 2026 Pacific

[The Mountain Gods](docs/plans/0.4x/royal-geography.md#rgeo-03--the-mountain-gods) defaults to editable mountain ranges in generation preset v21. Retain v19 and v20 replay. The owner now wants the Royal Atlas to cover the current batch only. This supersedes earlier cumulative atlas instructions. RGEO-04, merge and release remain separate.

## Royal Geography · RGEO-02 · approved December 16, 2026 Pacific

[The World Forge](docs/plans/0.4x/royal-geography.md#rgeo-02--the-world-forge) defaults to fixed geography in generation preset v20. Preserve v19 replay, independent terrain and town seeds, exact terrain and water across population changes, and existing-map protections. RGEO-03, merge and release remain separate.

## Royal Geography · ratified December 16, 2026 Pacific

The owner ratified [G01–G25 and RGEO-01](docs/plans/0.4x/royal-geography.md). Plan geography before settlements in one World Generator. Preserve preset replay, existing Schema 12 work and protected geometry. Deliver a fresh build, atlas update and UX report with each functional batch. RGEO-01 covers the charter and audit only. Later implementation, merge and release remain separate.

## RU-10B · River towns · December 16, 2026 Pacific

The owner requires town and landscape generation together. Keep the integrated world preview as the default, native access and bridge checks, version 19 joint preset replay and the cumulative atlas. No merge or release.

## Royal Unification RU-10 · approved December 16, 2026 Pacific

[The Royal Commission](docs/plans/0.4x/royal-unification.md#ru-10--the-royal-commission) shares the generator entry and lock summaries. Preserve both preset families, detached planning and cumulative examples. Merge and release remain separate.

## Royal Unification RU-09 · approved December 15, 2026 Pacific

[The Great Estates](docs/plans/0.4x/royal-unification.md#ru-09--the-great-estates) adds terrain-aware specialized grounds. Retain classic replay and decorative wing access exemptions. Verify on new and existing maps and update the cumulative atlas. Defer RU-10, merge and release.

## Royal Unification RU-08 · approved December 15, 2026 Pacific

[The Grand Architects](docs/plans/0.4x/royal-unification.md#ru-08--the-grand-architects) integrates the masonry catalogue, trades, staged compounds, charter and roof styles with terrain property lots. Keep auxiliary buildings decorative, preserve legacy recipes and refresh the cumulative atlas. Defer RU-09, merge and release.

## Royal Unification RU-07 · approved December 15, 2026 Pacific

[The Royal Surveyors](docs/plans/0.4x/royal-unification.md#ru-07--the-royal-surveyors) adds variable subdivision, fitted yards, setbacks, alignment and fill. Preserve older presets and civic priority, verify access and keep the atlas cumulative. Defer RU-08, merge and release.

## Royal Unification RU-06 · approved December 15, 2026 Pacific

[The Living Kingdom](docs/plans/0.4x/royal-unification.md#ru-06--the-living-kingdom) shares town silhouettes, quarter character, density, open frontage and satellite planning with landscapes and current maps. Preserve existing presets and native access, report partial placement and keep the atlas cumulative. Defer RU-07, merge and release.

## Royal Unification RU-05 · approved December 15, 2026 Pacific

[The King’s Roads](docs/plans/0.4x/royal-unification.md#ru-05--the-kings-roads) adds heart-directed approaches, local streets, directional exits and supported native crossings. Preserve the existing route and map laws, keep legacy presets reproducible and include the cumulative atlas. Defer RU-06, merge and release.

## Royal Unification RU-04 · approved December 15, 2026 Pacific

[The Heart of the Kingdom](docs/plans/0.4x/royal-unification.md#ru-04--the-heart-of-the-kingdom) brings terrain-aware hearts to landscapes and current-map plans. Use terrain preset v9 only when enabled. Preserve compatibility, protections, map formats and the cumulative atlas. Defer RU-05, merge and release.

## Royal Unification RU-03 · approved December 15, 2026 Pacific

[The Surveyor’s Compass](docs/plans/0.4x/royal-unification.md#ru-03--the-surveyors-compass) adds shared, advisory land surveys to all Generation Studio previews. Preserve old placement and replay, include the cumulative atlas, and defer RU-04, merge and release.

## Royal Unification RU-02 · approved December 15, 2026 Pacific

[The Common Foundation](docs/plans/0.4x/royal-unification.md#ru-02--the-common-foundation) shares planning, terrain queries, reservations, capacity checks and admission. Preserve Classic and all existing formats, replay baselines and limits. RU-03, limit increases, merge and release remain separate decisions.

## Royal Unification RU-01 · approved December 15, 2026 Pacific

[The Royal Inventory](docs/plans/0.4x/royal-unification.md) records the existing town and landscape dependencies, comparison maps and compatibility boundaries. Inventory only. Defer RU-02 implementation, persistence changes, merge and release.

## Royal Topography RT-10 · approved December 15, 2026 Pacific

The Landscape Charter adds independent seeds, locks, portable landscape presets, reports and public API previews. Preserve earlier presets and map formats. Include the cumulative atlas. Defer later batches, merge and release.

## Royal Topography RT-09 · approved December 15, 2026 Pacific

The King’s Domain settles open native maps with protected regions and explicit consent for district replanning and replacement. Include the cumulative atlas. Defer RT-10, merge and release.

## Royal Topography RT-08 · approved December 15, 2026 Pacific

The Hill Lords adds terrace estates, courtyards and strategic landmarks. Require access for main buildings only. Keep outbuildings decorative and independently editable. Include the cumulative atlas, preserve older presets and defer later batches, merge and release.

## Royal Topography RT-07 · approved December 15, 2026 Pacific

The Terraces places editable parcels and functional homes on served ground. Include the cumulative atlas, maintain native access and geometry checks and retain older recipes. Estates, merge and release remain separate decisions.

## Royal Topography RT-06 · approved December 15, 2026 Pacific

The High Ground adds terrain-aware settlement centers and editable districts. Include the cumulative atlas and retain prior presets. Parcels and buildings, merge and release await separate decisions.

## Royal Topography RT-05 · approved December 15, 2026 Pacific

The Mountain Pass adds optional routes to landscape generation. Include the updated interactive atlas. Preserve exact v1–v3 presets, the native limits and editable ramp records. Further batches, merge and release await separate decisions.

## Royal Topography RT-04 · approved December 15, 2026 Pacific

The Natural Order adds terrain-aware water landscapes. Include an interactive atlas with updates, alongside the editor and sample maps. Preserve dry presets and Royal Waters bridge ownership. Later batches, merge and release remain separate decisions.

## Royal Topography RT-03 · approved December 15, 2026 Pacific

The Shattered Earth adds dry valleys, basins, ravines, canyons, depressions and raised mesas to terrain generation. Preserve the RT-02 recipe path. Further batches, merge and release await separate decisions.

## Royal Topography RT-02 · approved December 15, 2026 Pacific

The Mountain Makers adds terrain-only generation in Generation Studio. Keep town recipes and player-authored land intact. RT-03, merge and release remain separate decisions.

## Royal Topography · December 15, 2026 Pacific

The owner approved the [condensed constitution](docs/plans/0.4x/royal-topography.md) and RT-01 The Surveyors. Survey admitted worlds on demand without writing terrain, replacing settlements or changing generation. Further batches, merge and release remain separate decisions.

## Royal Estates IX-K · approved December 15, 2026 Pacific

The owner approved The Royal Engineers for metropolitan editing and performance. Preserve the work and history limits. Royal Topography, the remaining estate batches, merge and release await separate approval.

## Royal Estates IX-J · approved December 15, 2026 Pacific

The owner approved The Great Expansion. Use generation preset v18 only for expanded charters. Preserve older recipes and native map formats. IX-K, merge and release remain separate decisions.

## Royal Estates IX-I · approved December 15, 2026 Pacific

The owner approved The Architectural Charter. Use generation preset v17 only with district architecture rules and reuse the existing Canvas appearance format. Keep prior recipes, auxiliary access defaults and the IX-H label exclusions. IX-J, merge and release remain separate decisions.

## Royal Estates IX-H · approved December 15, 2026 Pacific

The owner approved The Growing Estate and requested removal of automatic labels for stables, smith’s houses, merchant houses, charcoal stores and counting rooms. Preserve existing saved labels. Use preset v16 only with growth. IX-I, merge and release remain separate decisions.

## Royal Estates IX-G · approved December 15, 2026 Pacific

The owner approved The Guilds. Use generation preset v15 only for specialized properties under standing RR23 authorization. Keep auxiliary access optional and off by default. IX-H, merge and release remain separate decisions.

## Royal Estates IX-F · approved December 15, 2026 Pacific

The owner approved The Inner Court. Keep auxiliary access optional and off by default. Use generation preset v14 for courts under standing RR23 authorization. Keep earlier recipes and native map formats intact. IX-G, merge and release are separate decisions.

## Royal Estates IX-E · approved December 15, 2026 Pacific

The owner approved The Household. Use preset v13 for outbuildings without entrances by default and v12 for connected outbuildings under the standing RR23 authorization. Retain older recipes, native map formats and existing access rules. Merge and release are separate decisions.

## Royal Estates IX-D · approved December 15, 2026 Pacific

The owner approved The Royal Roofers. Keep courses, cap lines, chimneys, dormers, light and weathering in the derived drawing. Preserve map and preset formats, imagery, explicit flat roofs and physical behavior. IX-E, merge and release remain separate decisions.

## Royal Estates IX-C · approved December 15, 2026 Pacific

The owner approved The Royal Rooftops. Derive pitched display geometry from accepted footprints, respect imagery, explicit flat profiles, physical view and existing detail controls. Preserve save formats and editor authority. IX-D materials and detailing, merge and release remain separate decisions. See the [Royal Estates ledger](docs/plans/0.4x/royal-estates.md).

## Royal Estates IX-B · approved December 15, 2026 Pacific

The owner approved The Master Masons with the restored GitHub workflow. Under the standing RR23 authorization, use generation preset v11 only for active Master Masons. Preserve presets v1–v10, current budgets, Classic, stamped artwork and map formats. Keep roof construction, later batches, merge and release separate. See the [Royal Estates ledger](docs/plans/0.4x/royal-estates.md).

## Royal Estates IX-A · GitHub qualification restored December 15, 2026 Pacific

The owner approved The Royal Surveyors and then requested a return to GitHub. Resume the development branch workflow and hosted qualification for approved batches. Keep later batch, merge and release decisions separate. See the [Royal Estates ledger](docs/plans/0.4x/royal-estates.md).

## Royal Realism · Batch VIII approved December 15, 2026 Pacific

The owner approved [The Living Quarters](docs/plans/0.4x/royal-realism.md). Standing RR23 authorization covers generation preset v10 only when Living Quarters is active. Preserve v1–v9, Classic, Schema 12 and current budgets. Batch IX, merge and release each await separate approval.

## Royal Realism · Batch VII approved December 15, 2026 Pacific

The owner approved [The Master Builders](docs/plans/0.4x/royal-realism.md). Standing RR23 authorization covers generation preset v9 when Master Builders is active. Keep v1–v8 reproducible, preserve map formats, budgets and Classic, and leave Batch VIII, merge and release for separate decisions.

## Royal Realism · Batch VI approved December 14, 2026 Pacific

The owner approved [The Landholders](docs/plans/0.4x/royal-realism.md). Under the standing RR23 authorization, use generation preset v8 only with Landholders enabled. Preserve v1–v7, current limits, Classic and Schema 12. Batch VII, merge and release remain separate decisions.

## Royal Realism · Batch V approved December 14, 2026 Pacific

The owner approved [The Organic Frontier](docs/plans/0.4x/royal-realism.md) and gave standing RR23 permission to update saves and presets as needed for Royal Realism. Document changes and preserve prior recipes. This batch needs only generation preset v7 for active Frontier controls. Keep Schema 12, the no-migration rule, budgets and separate batch, merge and release decisions.

## Royal Realism · Batch IV approved December 14, 2026 Pacific

The owner approved [The Forgotten Streets](docs/plans/0.4x/royal-realism.md) and RR23 generation preset v6 only when Forgotten Streets is active, with or without highways. Preserve earlier presets, map formats and limits. Batch V, merge and release remain separate decisions.

## Royal Realism · Batch III approved December 14, 2026 Pacific

The owner approved [The King's Highways](docs/plans/0.4x/royal-realism.md) and RR23 preset v5 exclusively with highways active. Preserve v4 anchors, earlier recipes, Classic and map formats. Batch IV, merge and release are separate decisions.

## Royal Realism · Batch II approved December 14, 2026 Pacific

The owner approved [The Heart of the Realm](docs/plans/0.4x/royal-realism.md) and RR23 generation preset v4 with generator 3 only while Realism anchors are active. Keep versions 1–3 on generator 2, preserve Classic and map formats, and require a separate decision for Batch III.

## Royal Realism · December 14, 2026 Pacific

Owner ratified [RR01–RR25 and authorized Batch I, The Royal Survey](docs/plans/0.4x/royal-realism.md). RR-01 through RR-05 are detached baseline work. Keep Classic, Royal Diversity, Schema 12, the offline app and all validation budgets intact. No activation, persistence change, merge or release. Batch II needs a separate decision.

## Royal Diversity — Batch IX approved December 14, 2026 Pacific

The owner authorized [The Great Census](docs/development/reports/royal-census.md), recovery and integration of the tested corrections, and qualification on draft PR #165. Keep the extended census off ordinary pushes. Preserve Classic, Schema 12, map and recipe formats and existing work limits. No merge or release.

## Royal Diversity — Batches VIII-D through VIII-G approved December 14, 2026 Pacific

The owner approved [Metropolis, Demographics, Thoroughfares and Silhouette](docs/plans/0.4x/royal-diversity.md), including version 3 presets only when advanced controls or more than 192 buildings require them. Preserve v1 and v2 otherwise. Keep the 6,000,000 work ceiling and native map formats. Census, Gallery, Workshop and Mountain Kingdom remain separate decisions.

## Royal Diversity — Batch VIII-C approved December 14, 2026 Pacific

The owner approved [The Royal Guilds](docs/plans/0.4x/royal-guilds.md) and embedding a community generation pack in version 2 generation presets under D15. Keep ordinary presets at version 1. Preserve the built-in contract, Classic and independent map saves. No executable extensions. Batch IX awaits approval.

## Royal Diversity — Batch VIII-B approved December 14, 2026 Pacific

The owner approved [The Royal Foundry](docs/plans/0.4x/royal-diversity.md) for built-in generation registries, derived Studio controls and shared validation. Preserve API 0.75.0, existing seeds and formats. Community generation pack import, the Census and Mountain Kingdom remain separate decisions.

## Royal Diversity — Batch VIII-A approved December 14, 2026 Pacific

The owner authorized [The Royal Embassy](docs/api/0.75.0/reference.md), bringing the public API into parity with Generation Studio. Retain exact preview consent, Classic and portable Schema 12 saves. Registry and mod pack work require separate approval.

## Royal Diversity — Batch VIII approved December 14, 2026 Pacific

The owner approved [The King's Cartographer](docs/plans/0.4x/royal-diversity.md) and portable generation preset files carrying stamps, choices, seeds and locks under D15. Preserve Classic, the public generation API, normal city replacement safeguards and existing map formats. Batch IX requires separate approval.

## Custom building labels · approved December 14, 2026 Pacific

The owner approved individual building labels in the Crown style and Schema 12 format 11 only while at least one building has a label. Require mappo.building-labels/1 exactly with that content. Removing the last label restores the format required by the remaining data. Keep ordinary saves, stamp definitions and Classic generation unchanged. Visibility is a workspace display option. Batch VIII still awaits approval.

## Royal Diversity — Batch VII approved December 14, 2026 Pacific

The owner authorized [The Crown Jewels](docs/plans/0.4x/royal-diversity.md), covering district-aware civic landmarks, public spaces, custom stamps and local road and density effects. Keep Classic, existing save contracts and the public API intact. The integrated studio and later batches await separate approval.

## Royal Diversity — Batch VI approved December 14, 2026 Pacific

The owner authorized [The Living Districts](docs/plans/0.4x/royal-diversity.md) with local architecture, spacing and district-specific stamps. Use existing native region ownership. Keep generation settings transient and Classic unchanged. Batch VII and later await separate approval.

## Royal Diversity — Batch V stamp integration approved December 14, 2026 Pacific

The owner gave the green light to finish [The Royal Architects](docs/plans/0.4x/royal-diversity.md) with user stamps. Preserve functional entrances, use existing native pack and project formats, and keep Classic and the public API unchanged. Batch VI and later await approval.

## Royal Diversity — Batch V footprint work approved December 14, 2026 Pacific

The owner authorized starting [The Royal Architects](docs/plans/0.4x/royal-diversity.md) with L, T, U, courtyard and irregular homes fitted to surveyed properties. Keep existing entrances and street access. This increment covers generated footprints only. Keep stamp integration separate, preserve Classic and existing saves, and leave later batches for separate approval.

## Royal Diversity — Batch IV approved December 14, 2026 Pacific

The owner approved [The Royal Surveyors](docs/plans/0.4x/royal-diversity.md) for irregular parcels, frontage and subdivision. Keep generation internal, preserve roads and functional access, and defer complex buildings to Batch V. Classic, saves and the public API stay unchanged. Further batches require separate approval.

## Royal Diversity — Batch III approved December 14, 2026 Pacific

The owner approved [The Great Road Revolution](docs/plans/0.4x/royal-diversity.md) for connected road strategies and functional frontage. Keep the road generator internal, preserve Classic and existing saves, and leave expansion and mountain generation paused. Batch IV and later require separate approval.

## Royal Diversity — Batch II approved December 14, 2026 Pacific

The owner approved [The Birth of Settlements](docs/plans/0.4x/royal-diversity.md) including seeded centers, silhouettes, building count, density, direction and open sites. Keep Classic as the standard generator and the new planner internal. No settlement expansion, historical growth, terrain generation or new persistence. Batch III and later work require separate approval.

## Royal Diversity — revised constitution and Batch I approved December 14, 2026 Pacific

Owner ratified [Royal Diversity](docs/plans/0.4x/royal-diversity.md) with D09 deferred. Batch I covers RDV-01–04 only. Preserve Classic, keep candidate generation internal and run focused seed and archive checks before qualification. Later batches and persistence changes need separate owner approval. Royal Expansion is shelved and Mountain Kingdom is on hold.

## Qualification scheduling — December 14, 2026 Pacific

Run focused incremental checks before full qualification. For new qualification work, prefer new standard GitHub Actions shards when measured startup, queue and test times predict a shorter end-to-end run. The owner confirms capacity above 100 concurrent jobs. Keep coverage, deadlines and evidence requirements intact. No paid larger runners.

## Royal Elevation — Batch I approved December 14, 2026 Pacific

Owner approved RE-01–02 as written in the [charter](docs/plans/0.4x/royal-elevation.md), including EL01–EL12, proposed terrain contract and interim empty-ground restrictions. [RE-01A checkpoint](docs/development/reports/royal-elevation-re01a.md) is detached and not an activation or completion claim. Continue only within Batch I, preserve existing tests and limits, no terrain activation until full admission/occupancy/history/format proofs, no Grand, merge or release.

## Royal Elevation — E01–E15 ratified December 14, 2026 Pacific

Owner approved every constitutional decision and requested exact Batch I scope only. [Royal Elevation charter and RE-01–02 proposal](docs/plans/0.4x/royal-elevation.md) records decisions and a proposed bounded terrain/persistence/occupancy contract. No runtime implementation approval yet; separate Batch I approval required. Retain standard F, no hybrid/worker, all tests and limits, no schema-11 migration, no Grand, merge, release or deployment.

## Royal Ascendancy — Batch I approved December 13, 2026 Pacific

Owner authorized operations 01–03. [Batch I evidence and census](docs/development/reports/royal-ascendancy-batch-i.md) records Royal Dispatch retirement to archive/royal-dispatch-rd31, the existing bounded Royal Stewardship acceptance, and all 118 historical charter rows with remaining evidence work. This supersedes earlier Dispatch continuation directions: standard RRF-07 engine remains sole production authority, no hybrid routing, no worker activation or further Dispatch push markers. Retain all prior tests and research files; no speculative optimization. Batch II generator work, new formats, Grand, merge, release and deployment require separate authorization.

## Royal Dispatch — revised Batch III approved December 13, 2026 Pacific

RD-12 through RD-15 cover profiling, redundant work, incremental computation and paired benchmarks in the experimental editor. Preserve independent verification, history, authority and standard behavior. Use GitHub Actions. Further parallelism, activation, Grand, merge and release are separate.

## Royal Dispatch — Batch II approved December 13, 2026 Pacific

The owner approved [Batch II](docs/development/reports/royal-dispatch-11.md) for report interruption and experimental parallel edit computation. Keep the authority exclusive, compare on GitHub Actions and retain the standard editor. Further expansion, Grand, activation, merge and release remain separate.

## Royal Dispatch — Batch I approved December 13, 2026 Pacific

The owner approved [RD-05 through RD-08](docs/development/reports/royal-dispatch-08.md) for helper infrastructure and its benchmark checkpoint. Keep editor writes exclusive to the authority. Keep the experimental file separate and use GitHub Actions for all browser and benchmark work. Batch II, Grand, merge, default activation and release remain separate decisions.

## Royal Dispatch — RD-04F through RD-04I approved December 13, 2026 Pacific

The owner approved [the four worker optimizations](docs/development/reports/royal-dispatch-04i.md) together. Compare individual changes and the combination on GitHub Actions. Retain the RD-04E opt-in and release boundaries.

## Royal Dispatch — RD-04E approved December 13, 2026 Pacific

[RD-04E](docs/development/reports/royal-dispatch-04e.md) authorizes the authoritative worker in a separate experimental build of the complete editor. Keep ordinary standalone, public API and limits unchanged. Use GitHub Actions for all browser and timing work. No default activation, Grand, merge or release.

## Royal Dispatch — RD-04D approved December 13, 2026 Pacific

The owner approved [RD-04D](docs/development/reports/royal-dispatch-04d.md) for group work, rotation budgets and rolling recovery. Keep the pilot isolated. Run browser sessions only on GitHub Actions. Retain the RD-04 boundaries.

## Royal Dispatch — RD-04C approved December 13, 2026 Pacific

The owner approved [RD-04C](docs/development/reports/royal-dispatch-04c.md) for incremental display updates, Firefox performance and group building edits. Retain the RD-04 boundaries and GitHub Actions-only comparisons.

## Royal Dispatch — RD-04B approved December 13, 2026 Pacific

The owner approved [RD-04B](docs/development/reports/royal-dispatch-04b.md). Optimize proof creation and drawing and test resize, copy and delete in the isolated worker. Retain the RD-04 boundaries.

## Royal Dispatch — ongoing worker pilot December 13, 2026 Pacific

Continue the isolated worker per owner direction. [RD-04A](docs/development/reports/royal-dispatch-04a.md) measures input and publication costs and extends the pilot to building rotation. Retain the RD-04 boundaries.

## Royal Dispatch — persistent worker approved December 13, 2026 Pacific

The owner authorized one worker to retain the city, validated proposals and history in the isolated [RD-04 pilot](docs/development/reports/royal-dispatch-04.md). This supersedes read-only worker restrictions for this pilot alone. Keep the main thread responsible for input and rendering. GitHub Actions sessions only. No default activation, public API change, Grand, merge or release.

## Operation Royal Dispatch — editing sessions approved December 13, 2026 Pacific

The owner approved [RD-03D](docs/development/reports/royal-dispatch-03d.md) and enabling Apply on worker previews in the detached pilot. Run these sessions on GitHub Actions only. Use the authoritative editor to recheck and commit once. Preserve the standard build, synchronous API, save limits and history. No independent worker writes, automatic activation, Grand, merge or release.

## Operation Royal Dispatch — combined drawing approved December 13, 2026 Pacific

The owner approved [RD-03C](docs/development/reports/royal-dispatch-03c.md) from 1ad4c75e on draft #165. Combine cached repeats with regional drawing for changed proposals and standard drawing for unsupported views. Benchmark against RRF-07, RD-03A and RD-03B. Preserve one read-only worker, standard application, save limits and synchronous authority. Activation, Group B, Grand, merge and release remain separate.

## Operation Royal Dispatch — partial redraw approved December 13, 2026 Pacific

The owner approved [RD-03B](docs/development/reports/royal-dispatch-03b.md) from d98f7771 on draft #165. Compare partial drawing with the standard editor and RD-03A in the detached read-only pilot. Preserve full drawing for unsupported views, the current default, authority and save limits. Activation, extra workers, Group B, Grand, merge and release remain separate.

## Operation Royal Dispatch — follow-up approved December 13, 2026 Pacific

The owner approved [RD-03A](docs/development/reports/royal-dispatch-03a.md) from c33dd0f8 on draft #165. Reduce display transfer and repeated drawing in the detached Review experiment. Compare with both RRF-07 and RD-03. Keep one worker, existing limits and the standard editor. No worker writes, activation, Group B, Grand, merge or release.

## Operation Royal Dispatch — approved December 13, 2026 Pacific

The owner approved [revised Batch A](docs/plans/0.4x/royal-dispatch.md) from d1c110b5 on draft #165. Inherit RRF-07 instead of a standalone RD-01. RD-02 and RD-03 cover a detached offline scheduler, one Review worker and comparative probes. Preserve the current default, synchronous API, limits and save formats. No background commit authority. Group B, extra workers, activation, Grand, merge and release remain separate.

## Operation Royal Reflex — qualification approved December 13, 2026 Pacific

The owner approved [RRF-07 comparative qualification](docs/development/reports/royal-reflex-qualification.md) on draft #165. Compare the RV-07 entry directly with afa0b491. Preserve the RRF-06 application and current limits. Grand, merge and release remain separate.

## Operation Royal Reflex — second approval December 13, 2026 Pacific

The owner approved RRF-04 through RRF-06 together on draft #165 from 3c9f56f3. Combine [Apply, sparse copy and history replay](docs/development/reports/royal-reflex-history.md) in one candidate. Retain independent verification, exact output, all existing limits and Scout. RRF-07, Grand, merge and release remain separate.

## Operation Royal Reflex — owner approved December 13, 2026 Pacific

RRF-01 through RRF-03 cover [editing baselines, profiling and Review optimization](docs/development/reports/royal-reflex.md) from 5e8f6d21 on draft #165. Preserve exact canonical output, work budgets and qualification. Apply optimization, copy efficiency, history optimization, broader qualification, Grand, merge and release remain separate.

## Operation Royal Velocity — owner ratified December 13, 2026 Pacific

RV-01 through RV-06 are approved in sequence on draft PR #165. Follow the [campaign contract](docs/plans/0.4x/royal-velocity.md). Two bounded correction rounds per reproduced issue within the active batch only. Require a verified same-head Scout and Security Sentinel per batch. Stop for unexplained crashes, repeatable regressions or failed gates. No merge, release, Grand displacement or artistic sign-off.

## Royal Canvas RCV-12A — owner approved December 12, 2026 Pacific

The [Grand Exhibition](docs/plans/0.4x/royal-canvas-contract.md) held acceptance at 1f04c3a1. The owner authorized bounded edge compositing, stable road and building drawing order and repeat comparisons on draft PR #165. See [correction and checks](docs/development/reports/royal-canvas-rcv12a.md). Owner artistic review, final acceptance, Grand displacement, merge and release remain separate.

## Royal Canvas RCV-11 — owner approved December 12, 2026 Pacific

The owner approved [The Gilded Horizon](docs/plans/0.4x/royal-canvas-contract.md) on draft PR #165. Scope covers clean PNG export, visual polish and detached rendering and storage measurements. See [results and recommendations](docs/development/reports/royal-canvas-rcv11.md). GPU activation, save changes, capacity increases, owner visual acceptance, RCV-12, Grand, merge and release remain separate decisions.

## Royal Canvas RCV-10 — owner approved December 12, 2026 Pacific

On draft PR #165 the owner approved [The Eye of the Kingdom](docs/plans/0.4x/royal-canvas-contract.md) after 09D. Scope covers measured Canvas 2D display optimizations, session quality, bounded caching and diagnostics. See [measurements](docs/development/reports/royal-canvas-rcv10.md). GD12 visual decisions remain unrecorded. No capacity, API, save, GPU, Grand, merge or release approval is implied.

## Royal Canvas RCV-09D — owner approved December 12, 2026 Pacific

The owner accepted Royal Stewardship on 222985fa with the documented limits and approved [Creator Desk and Demonstrations](docs/plans/0.4x/royal-canvas-rcv09d.md), three optional themes and GD01–12 on draft PR #165. Retain the existing schedule and protections. GD12 is owner visual review. Whole-theme ownership, RCV-10, Grand, merge and release remain separate.

## Royal Stewardship RS-14D — owner approval 2026-12-12

On f856a8d5 the owner approved [editing engine optimization and access-only repair](docs/development/reports/royal-stewardship-rs14d.md) with full Scout on draft PR #165. Further batches, final acceptance, Grand, merge and release remain separate.

## Royal Express III RE-16 — owner approval 2026-12-12

After RE-15 on 2637108e the owner approved [the Scout blocker optimization](docs/development/reports/royal-express-re16.md). Retain the two-wave schedule and qualify on draft PR #165. Subsequent batches, Grand, merge and release remain separate.

## Royal Express III RE-15 — owner approval 2026-12-12

After RE-14 on 6a0551c5 the owner approved [RE-15 priority dispatch](docs/development/reports/royal-express-re15.md). Qualify on draft PR #165 using standard runners and the same checks. Subsequent batches, Grand, merge and release remain separate.

## Royal Express III RE-14 — owner approval 2026-12-12

After RE-13 on 43791757 the owner approved [RE-14 scheduling and independent references](docs/development/reports/royal-express-re14.md). Verify the 100-worker Scout trial on draft PR #165. Keep Grand, subsequent batches, merge and release separate.

## Royal Express III RE-13 — owner approval 2026-12-12

After RE-12 on 9de2a619 the owner approved [the 100-worker trial](docs/development/reports/royal-express-re13.md). Prioritize elapsed time on standard runners. Preserve the full qualification contract and verify on draft PR #165. RE-14, RS-14D, Grand, merge and release remain separate.

## Royal Express III RE-12 — owner approval 2026-12-12

The owner approved [RE-12 browser journeys](docs/development/reports/royal-express-re12.md) after RE-11 qualified on bee0cc8f. Verify the 49-worker Scout trial on draft PR #165. Retain the complete transaction and cross-browser checks. RE-13, RS-14D, Grand, merge and release remain separate.

## Royal Express III RE-11 — owner approval 2026-12-12

The owner approved [RE-11 dispatch and redundant execution](docs/development/reports/royal-express-re11.md) after the RE-10 qualification on 265b0000. Use one draft push planner. Retain distinct fast and full evidence, independent security checks and the 43-worker Scout schedule. Qualify on PR #165. RE-12, RS-14D, Grand, merge and release remain separate.

## Royal Express III RE-10 — owner approval 2026-12-12

The owner approved [RE-10 redistribution](docs/development/reports/royal-express-re10.md) after RE-09 on 770d4b33. Qualify the selected 43-worker layout on draft PR #165. Preserve all prior checks and deadlines. RE-11, RS-14D, Grand, merge and release remain separate.

## Royal Express III RE-09 — owner approval 2026-12-12

The owner approved [RE-09 timing and inventory](docs/development/reports/royal-express-re09.md) after RS-14C on 34cd104b. Keep the RE-08 execution matrix and every qualification check. The 100-worker planning ceiling does not activate additional workers. Redistribution, RS-14D, Grand, merge and release remain separate.

## Royal Stewardship RS-14C — owner approval 2026-12-12

The owner approved [water and interaction repairs](docs/development/reports/royal-stewardship-rs14c.md) for S09, S16–S18 and S22–S24 after RS-14B. Qualify the completed batch on draft PR #165. S01 optimization, Grand, merge and release remain separate.

## Royal Stewardship RS-14B — owner approval 2026-12-12

The owner approved [editing integrity](docs/development/reports/royal-stewardship-rs14b.md) for Siege S10, S12–S15 and S21 on 05a36534. Qualify the completed batch on draft PR #165. No further batch, Grand, merge or release.

## Royal Stewardship RS-14A — owner approval 2026-12-12

The owner approved the [six preservation fixes](docs/development/reports/royal-stewardship-rs14a.md) after RS-10A qualified on 3cef6dc8. Keep archive and validation limits, qualify the completed batch on draft PR #165 and leave performance work and RS-14 sign-off separate. No Grand, merge or release.

## Royal Stewardship RS-10A — owner approval 2026-12-12

The owner approved [RS-10A](docs/development/reports/royal-stewardship-rs10a.md) after the RS-14 reassessment held sign-off on b44573f6. Restore illustrated movement after Open under existing limits and qualify on the current PR branch. Independent reassessment, other repairs, Grand, merge and release remain separate.

## Royal Stewardship RS-11A — owner approval 2026-12-12

The owner approved [RS-11A](docs/development/reports/royal-stewardship-rs11a.md) after independent RS-14 testing held sign-off on 77e20f22. Correct redraw behavior, optimize close views and 2K editor refresh, and preserve the image, camera, history and work limits. Qualify the completed batch on the published PR branch. Independent reassessment, further batches, Grand, merge and release remain separate.

## Royal Stewardship RS-13 — owner approval 2026-12-12

The owner approved [RS-13](docs/development/reports/royal-stewardship-rs13.md) after 8ef9356e qualified 33/33 on draft PR #165. Isolate replacement decisions, Visual detail drafts and the production host profile. Preserve one publication authority and qualify the completed batch on the published branch. RS-14, Grand, merge and release require separate approval.

## Royal Stewardship RS-12 — owner approval 2026-12-12

The owner approved [RS-12](docs/development/reports/royal-stewardship-rs12.md) after dfef2457 qualified 33/33 on draft PR #165. Separate shared projection and data limits from rendering and archive orchestration. Preserve validation, pixels, work charges and compatibility. Qualify the completed batch on the published branch. RS-13, Grand, merge and release require separate approval.

## Royal Stewardship RS-11 — owner approval 2026-12-12

The owner approved [RS-11](docs/development/reports/royal-stewardship-rs11.md) after 293a2de7 qualified 33/33 on draft PR #165. Optimize navigation and bound viewport backing surfaces while preserving picking, overlays, saved cameras and settled detail. Qualify the completed batch on the published branch. RS-12, Grand, merge and release require separate approval.

## Royal Stewardship RS-10 — owner approval 2026-12-12

The owner approved [RS-10](docs/development/reports/royal-stewardship-rs10.md) after 97ee7ddb qualified 33/33 on draft PR #165. Optimize direct movement of served buildings under the existing budgets and permissions. Verify the completed batch on the published branch SHA. RS-11, Grand, merge and release require separate approval.

## Royal Stewardship RS-09 — owner approval 2026-12-12

The owner approved [RS-09](docs/development/reports/royal-stewardship-rs09.md) after 37625e56 qualified 33/33 on draft PR #165. Reduce work for distant water and access without changing budgets, geometry laws or save formats. Verify completed-batch qualification on the published SHA. RS-10, Grand, merge and release require separate approval.

## Royal Stewardship RS-08 — owner approval 2026-12-12

The owner approved [RS-08](docs/development/reports/royal-stewardship-rs08.md) after c3f1d28 qualified on PR #165. Use shared Linux Xeon 8573C for repeatable comparisons. Desktop targets remain advisory. Retain the original timed series and compare like-for-like before attributing a change to the application. Never schedule the benchmark suite on every push. RS-09, scheduling changes, Grand, merge and release require separate approval.

## Royal Stewardship RS-07 — owner approval 2026-12-11

The owner approved [RS-07](docs/development/reports/royal-stewardship-rs07.md) on PR #165 after 12a2928 passed 33/33. Verify the compiled graph, distinguish historical controls and bind named browser claims to the qualified build. Keep the existing compiler, workflow and lanes. Confirm completed-batch CI on the published SHA. RS-08, Grand, merge and release remain separate. Royal Express stays paused.

## Royal Stewardship RS-06 — owner approval 2026-12-11

The owner approved [RS-06](docs/development/reports/royal-stewardship-rs06.md) on PR #165 after f494662 passed 33/33. Explain road width contact without changing admission. Keep current limits and historical guides intact. Verify full qualification on the published commit. RS-07, merge and release require separate approval. Royal Express remains paused.

## Royal Stewardship RS-05 — owner approval 2026-12-11

The owner approved [RS-05](docs/development/reports/royal-stewardship-rs05.md) after b6be529 passed 33/33. Fix warped stamp visibility on all sources. Use corrected placement only on new sources and preserve existing sources through edits. Older builds may reject new sources. Check full qualification on PR #165. RS-06, merge and release remain separate. Royal Express remains paused.

## Royal Stewardship RS-04 — owner approval 2026-12-11

The owner approved [RS-04](docs/development/reports/royal-stewardship-rs04.md) on PR #165 after ae7cb4b passed 33/33. Preserve supported Schema 12 archives and report the missing water declaration on Open. Check full qualification against the published commit. RS-05, merge and release need separate approval. Royal Express remains paused.

## Royal Stewardship RS-03 — owner approval 2026-12-11

The owner approved [RS-03](docs/development/reports/royal-stewardship-rs03.md) on PR #165 after b734daf passed 33/33. Preserve unfinished Visual detail work across reviews and same-city revisions. Check full qualification against the published commit. RS-04, merge and release need separate approval. Royal Express remains paused.

## Royal Stewardship RS-02 — owner approval 2026-12-11

The owner resumed Stewardship for [RS-02](docs/development/reports/royal-stewardship-rs02.md) after the green RE-08 rerun at e49e70b. Keep local recovery opt-in, both existing generations and the 1 MiB payload limit. Verify full qualification on the published PR #165 commit. Royal Express is paused. RS-03, merge and release require separate approval.

## Royal Express II RE-08 — owner approval 2026-12-11

Run the [paired Scout trial](docs/development/reports/royal-express-re08.md). Keep 16 logical Node shards and independent reports in eight jobs, plus 23 browser jobs. Preserve every test, engine, deadline and aggregate requirement. Grand stays separate. Measure normal qualifications before accepting performance results. Later changes, merge and release require separate approval.

## Royal Express II RE-07 — owner approval 2026-12-11

[RE-07](docs/development/reports/royal-express-re07.md) models allocation choices offline. Keep 16 Node jobs and 23 browser workers live. The paired trial, expanded moves, later work, merge and release require separate approval.

## Royal Express RE-06 — owner approval 2026-12-11

Read [the qualification comparison and evidence](docs/development/reports/royal-express-re06.md). Use ordinary completed batches for measurements. Preserve the focused local testing guide, full hosted gate and all failure evidence. Later work, merge and release remain separate decisions.

## Royal Express RE-05 — owner approval 2026-12-11

Follow [the focused local testing guide](docs/development/reports/royal-express-re05.md) for native changes. Keep direct reproductions, relevant large fixtures and exact planner checks for CI changes. Completed batches still require full hosted qualification. RE-06 and later work require separate approval.

## Royal Express RE-04 — owner approval 2026-12-11

Approved overhead measurement and optimization after RE-03 at e4b3281. Read [the measurements, independent verification change and rollback](docs/development/reports/royal-express-re04.md). Two reference threads use the existing final runner. Retain all jobs, independent checks and failure evidence. Later batches, merge and release require separate approval.

## Royal Express RE-03 — owner approval 2026-12-11

Approved after RE-02 qualified at 2abd282. See [the draft browser routing and evidence rules](docs/development/reports/royal-express-re03.md). Full qualification remains mandatory for completed batches. Measure ordinary fast runs separately. Later batches, release and merge require separate approval.

## Royal Express RE-02 — owner approval 2026-12-11

The owner approved the 39-worker redistribution after RE-01 qualified at 336e7d0. Read [the schedule, checks and rollback](docs/development/reports/royal-express-re02.md). Use the actual run for qualification, then normal subsequent batches for repeatability and cost. No later batch, merge or release is authorized here.

## Royal Express RE-01 — owner approval 2026-12-11

Begin with measurement only. Read [the plan](docs/plans/0.4x/royal-express/README.md) and [the baseline](docs/development/reports/royal-express-re01.md). Keep every worker assignment, deadline and product safeguard. The preceding RS-01 test correction and the timer share one branch qualification. Check its result before claiming either is qualified. No merge, release or later batch is approved here.

## Royal Stewardship RS-01 — owner approval 2026-12-11

The owner ratified the balanced contract in docs/plans/0.4x/royal-stewardship/README.md. Implementation and branch CI cover RS-01 only. See docs/development/reports/royal-stewardship-rs01.md and verify qualification on the current PR #165 head. RS-02 awaits separate approval. Preserve the synchronous API 0.72.0 replacement contract, Schema 12 and all earlier qualification controls.

## Royal Canvas RCV-09C3A — owner approved 2026-12-11

Implemented checkpoint: docs/development/checkpoints/royal-canvas-rcv09c3a.json.109 focused Node cases,24 CT01–CT12 mounted cases and16 retained09B4/09C2 API cases pass on the same final HTML.56 active engine modules and every current observer/reference advance together; frozen09B4 and all earlier seals remain exact.105 Node files/39 workers, every test and limit remain. Royal Stewardship documentation-only parentb241bd44 is carried forward unchanged. Exact published-source full qualification remains pending.


Owner approved the focused09C3A scope/matrix as written: update-bundle1/API0.72.0, existing tracked material/appearance/artwork updates only,4 packs/64 recipes/32 material resources/256 material comparison rows per target, CT01–CT12 and additive existing API/Law/Supplement placement. Reuse each native conflict/ownership law, one atomic theme delta/history and one shared meter; no new saved root/domain/envelope, adoption, whole-theme ownership, matching/scatter updates or later work. Preserve every test/limit,105 Node files/39 workers and frozen seals. Focused local checks, exact routing preflight, authorized feature-branch push/full qualification launch without waiting. Per standing owner instruction, reversible local work proceeds while09B4's final lane finishes; verify its exact aggregate before dependent publication and resolve any failure first. Entryf66633a8/48879070992 independently verified41/41 successful including aggregate before publication. No merge/release/deployment.

## Royal Canvas RCV-09B4 — owner approved 2026-12-11

Implemented checkpoint: docs/development/checkpoints/royal-canvas-rcv09b4.json. All24 BT01–BT12 mounted cases and16 retained09B2/09B3 API cases pass on final HTML; 95 focused Node contract/gate/seal cases pass. Exact published-source full qualification remains pending.55 active modules;105 Node files/39 workers, every test/limit and frozen historical seal remain.


Owner approved focused09B4 as written: theme2/API0.71.0, four profiles/eight aggregate prop slots, BT01–BT12 and additive existing API/Law/Supplement placement. Reuse scatter-preset1 with explicit per-profile Skip/Add empty and destination prop mappings; one atomic theme Review/Apply accepts ordinary empty sources, painting stays a later ordinary edit. Preserve theme1, all saved formats/envelopes, independent validation, every test/limit,105 Node files/39 workers and immutable seals. Include hidden dirty-scatter guards, complete API docs/tutorial/link checks and graph-consumer audit. Focused local checks; exact routing preflight; authorized feature-branch push and full hosted qualification launch without waiting.09D/RCV10+, combined update ownership, optimization/GPU, individual scatter movement, merge/release/deployment stay deferred. Entry48a3f193 independently verified41/41 in48870309016.

## Royal Canvas RCV-09B3 — owner approved 2026-12-11

09B3 corrective pass: initial published46d0bda3/run48865742487 finished39/41 successful jobs: all23 browser lanes and15 Node shards passed; shard9 correctly failed because0.70.0/quickstart.md was omitted, and the aggregate correctly blocked. Restore the quickstart and linked integration guide with0.70.0 examples; strengthen existing API documentation closure checks. Runtime HTML remains byte-identical. Preserve all tests/limits39 workers; focused checks and exact-range corrective completed-batch push, launch qualification without waiting. No acceptance until the corrected exact-source run passes.


Implemented checkpoint: docs/development/checkpoints/royal-canvas-rcv09b3.json.79 focused Node cases,24 SP01–SP12 browser cases and8 retained09B2 API cases passed on the same final HTML. Exact published-source full qualification remains pending.55 active modules; all historical seals,105 Node files/39 workers, tests and limits remain. Scatter uses fresh combined visual checks after same-operation independent physical canonical admission; no work-limit increase.


Owner approved the focused scatter-preset1 proposal and SP01–SP12 as written, with API0.70.0 and additive existing API/Law/Supplement placement. Implement settings-only accepted-source export, explicit temporary prop-slot mapping and fresh unpainted ordinary scatter drafts through existing painting/Review/Apply. No saved preset root, theme1 extension, automatic assets or existing-source replacement. Preserve every test/limit,105 Node files/39 workers and immutable seals; measure accumulated lane time, use focused local checks, exact routing preflight, authorized feature-branch push and full hosted qualification launch without waiting. Later combined scatter-theme exchange/09D/RCV10+, optimization/GPU, individual scatter movement, merge/release/deployment remain deferred. Entryb8a57cd6 independently verified green in48857859862.

## Royal Canvas RCV-09B2 — owner approved 2026-12-11

Implemented checkpoint: docs/development/checkpoints/royal-canvas-rcv09b2.json.56 focused Node cases,24 TB01–TB12 browser cases and16 retained09C1/09C2 API cases pass on the same HTML. Exact published-source qualification remains pending; do not claim acceptance until it passes. Active54-module graph and all frozen seals,105 Node files/39 workers, tests and limits are retained.


Owner approved focused09B2 as written: theme1/API0.69.0, TB01–TB12 and additive existing API/Law/Supplement placement. Implement fresh snapshot copies and explicit per-item selection, matching off by default, one atomic multi-domain Review/Apply/history, existing local preset pins and unchanged artwork ownership. No new city format/tracker. Preserve every test/limit,105 Node files/39 workers and frozen seals; focused local checks, exact routing preflight, authorized feature-branch push and full hosted qualification launch without waiting. Later scatter presets/09D/RCV10+, optimization/GPU, merge/release/deployment remain deferred. Entry507e830d independently verified41/41 in48846443241.

## Royal Canvas RCV-09C2 — owner approved 2026-12-11

Implemented checkpoint: docs/development/checkpoints/royal-canvas-rcv09c2.json.46 focused Node cases, all24 AU01–AU12 browser cases and8 retained09C1 API cases passed on the same HTML. Exact published-source full qualification remains pending; do not claim acceptance until that run passes. All105 Node files/39 workers, tests, limits and historical seals remain.

Owner explicitly approved the focused09C2 proposal: artwork-pack2, compact SHA256 baseline/no old-pixel reset or complete historical-pack export, artwork-updates1/root artworkUpdates, envelope8/API0.68.0, one32-entry/32-resource family, whole-entry pins/tombstones, explicit orphan cleanup and2+E+R+O accounting; AU01–AU12 in existing lanes. Preserve every test/limit,105 Node files/39 workers and all historical seals. Verify all active graph observers and current-UI seal consumers. Focused local checks; exact routing preflight, authorized feature-branch push and full qualification launch without waiting. Later themes/09D/RCV10+, GPU/optimization, scatter movement, merge/release/deployment remain deferred. Baselinea4fecae3 independently passed41/41 in48837417213.

## Royal Canvas RCV-09C1 — owner approved 2026-12-11

Implemented checkpoint: docs/development/checkpoints/royal-canvas-rcv09c1.json. Initial run48832503546 failed on missed RP-10 observer inventory/current-UI seal references; corrective qualification is required. Runtime HTML is unchanged by that correction. Same-build U01–U12 passed in both browsers plus35 focused Node cases and retained09B1 API groups. Full published-source qualification remains pending; check the exact [native-batch] run before claiming acceptance. Active graph now50 modules; all prior frozen graphs/seals and105 Node files/39 workers remain.

Owner ratified09C1 canvas-preset2, preset-updates1/root presetUpdates, envelope7/API0.67.0, one tracked installation/50 paths and exact2+B+O record accounting, pin-aware local-preserving rules, U01–U12 and additive existing API/Law/Supplement placement. Implement all archive/host/history/API/UI/census consumers under this exact bounded scope. Baselinec88a3f04 independently qualified41/41 jobs in48727145733. Preserve every test/limit,105 Node files/39 workers and immutable seals; focused local checks, actual routing preflight, authorized feature branch push and full qualification launch without waiting. Combined themes/scatter persistence, artwork updates,09D/RCV10+, GPU/optimization, individual scatter movement, merge/release/deployment remain deferred.

## Royal Canvas RCV-09B1 — owner approved 2026-12-10

Owner explicitly approved09B1 canvas-preset1, P01–P12 and existing API/Law/Supplement placement. Implement clean accepted authored-default export and absence-aware per-leaf Keep/Use import through existing canvas Review/Apply with truthful masking/file-only metadata disclosure. Preserve Schema12/canvas1/artwork-pack1/catalogue1/matching1/envelopes1–6/API0.66.0, every test/limit,105 Node files and39 workers. Focused local checks, exact routing preflight, authorized feature branch push and full qualification launch without waiting. Exact09A57e5639d independently qualified41/41 jobs in48723862650 during implementation; preserve its frozen baseline. Combined themes/scatter preset persistence/09C/09D/RCV10+, GPU/optimization, scatter movement, merge/release/deployment remain deferred.

## Royal Canvas RCV-09A — owner approved 2026-12-10

Owner approved focused09A, artwork-pack1 and its schema/example, G01–G12 and existing API/Law/Supplement placement. Implement selected accepted-catalogue export with exact resource closure and one atomic unassigned import, fresh collision-safe keys and existing catalogue Review/Apply. Keep Schema12/catalogue1/matching1/envelopes1–6/API0.66.0, every test/limit,105 Node files and39 workers. Focused local checks only; exact-range routing preflight, authorized feature branch push and launch full qualification without waiting.08E exact6ab9b3dc passed41/41 jobs in48720095755 independently verified.09B–09D/later campaigns, update provenance, bulk replacement/assignment/deletion, folder imports, GPU/optimization, scatter movement, merge/release/deployment remain deferred.

## Royal Canvas RCV-08E — owner approved 2026-12-10

Owner approved focused08E exactly as docs/plans/0.4x/royal-canvas-rcv08e.md and E01–E10 in the existing API/Law/Supplement lanes. Implement up to32 explicitly selected files, detached sequential staging and per-row preview/settings, one atomic existing catalogue transaction, truthful inclusion/errors/accounting and stale ownership guards. Keep catalogue1/matching1/envelopes1–6/API0.66.0, every test/seal/limit,105 Node files and39 workers. Use focused local checks, preflight actual ordinary/completed routing, push only the authorized feature branch and launch qualification without waiting. No folder import, bulk replacement/assignment/deletion, RCV09+, scatter movement, GPU/optimization, merge/release/deployment.08D exact93acb4b3 independently passed41/41 jobs in48714093701 during implementation; preserve its frozen baseline.

## Royal Canvas RCV-08D — owner approved 2026-12-10

Owner approved08D implementation and separately ratified docs/plans/0.4x/royal-canvas-rcv08d.md: matching1/root matching/envelope6/API0.66.0 and D01–D12. Implement deterministic city-wide rectangle-only matching, weighted variants, per-building Auto/Procedural, saved policy and exact lifecycle. Preserve catalogue1/canvas1, every test/seal/limit,105 Node files and39 workers. Use focused local checks only; preflight actual routing, push the authorized feature branch and launch qualification without waiting.08E/RCV09+, regional/tag rules, GPU/optimization, scatter movement, merge/release/deployment remain deferred. 08C exact02d8f5a3 qualified41/41 jobs in48708704618; independently verified during implementation.

## Royal Canvas RCV-08C — owner approved 2026-12-10

Owner explicitly approved catalogue1, envelope5, API0.65.0 and C01–C12 (the08C test checklist), preserving all tests/limits39 workers and later-batch deferrals. Baseline25397b81 passed41/41 jobs including aggregate in48699593051; draft PR165 remains open on the expected branch. Implement the exact ratified catalogue contract/schema and scope under docs/plans/0.4x/royal-canvas-rcv08c*. Single-file import, reusable entries, native-size clipped manual assignment, reference-safe removal and full history/save/physical lifecycle only. No matching/bulk import/pack exchange/08D/E/RCV09+, merge/release/deployment or capacity increase. Use focused local checks; do not duplicate full hosted CI locally. Preserve immutable seals,105 existing Node files,16 Node+23 browser lanes, all application/history/work/image limits and deadlines. Preflight exact ordinary/completed routing; push the authorized feature branch and launch required qualification without waiting for hosted completion. Keep owner updated in plain language; C01–C12 means the12-part08C test checklist, not extra feature batches.

## Royal Canvas RCV-08A/08B — owner approved 2026-12-10

Owner ratified the exact08A saved-appearance contract/schema and approved08B against docs/plans/0.4x/royal-canvas-rcv08b.md, B01–B14 and the named additive API/Law/Supplement placement within39 workers. RCV05 corrective head43b00ff4 passed41/41 jobs in48687301409. Implement customization only: canvas1/envelope4/API0.64.0, existing Palette1/Schema12/scatter1 retained, authored city/region/object settings, session-only viewing, exact history/save/physical metadata lifecycle and mandatory same-source receipts. Preserve every test, immutable historical seal,39 workers, all application/storage/work limits and deadlines. No catalogue, matching, bulk import, individual scatter movement,08C/D/E or later batches, merge/release/deployment. Ordinary routing stays change-relevant; sensitive saved-data/history work retains required full qualification. Launch required CI without waiting for hosted completion; keep owner updated.

## Royal Canvas RCV-05 — owner approved 2026-12-10

Owner approved the RCV05 scope and S01–S10 scene/action matrix as written, with worn-stone roads and packed-earth paths as initial built-in defaults. Resume this previously deferred batch on qualified RCV07 controls head ec85357c7a770c1205ecebd1e4e690b1303c72d5 (run48674585177,41/41 success). Implement bounded presentation-only road/path/wood-stone-iron bridge surfaces, inward edges, bends and coherent built-in junctions; preserve custom Palette compositing and precedence, road detail-off and Physical fallback, exact physical city/edit/history rules and all prior tests/limits. Session-only Road detail control; no schema/pack/physical-law/capacity changes, GPU, RCV08+, merge or release. Add mandatory exact-source RCV05 receipts in existing API lanes, retain39 workers and unchanged deadlines, register all tests/UI modules and preflight ordinary/completed exact-range planners. Launch completed qualification without waiting for hosted completion.

## RCV-07 drawing controls — owner approved 2026-12-10

Owner requested and explicitly selected filled live polygon previews with a cursor-following segment, E to finish drawing only (Review/Apply stay separate), persistent overlays for all pending shapes until Apply/Cancel/reload, and north-up built-in pines in existing and new groves with other decorations unchanged. Implement as local presentation/tool state; preserve source records, deterministic instance identities, strict validation, physical placement, save formats and every test/limit. Cancel returns to accepted sources and clears pending overlays. Retain39 workers and immutable historical builds; qualify exact source without waiting for hosted completion. No later Canvas batch, merge or release authority.

## Royal Canvas RCV-07 — owner approved 2026-12-10

Owner approved the exact persistent scatter proposal in docs/plans/0.4x/royal-canvas-rcv07-format-proposal.md after compatibility discussion. Implement envelope3 with scatter1/domain mappo.canvas-scatter/1, API0.63.0, deterministic painted distributions, variants, exclusions, stable suppression and explicit decorative-stamp conversion through existing physical validation. Schema12 and Palette1 stay unchanged. One portable save; current-schema envelope1/2 support retained, old builds refuse3 safely. New ceilings64 sources/8192 derived instances are proposed bounds to qualify, never grounds to raise existing record/work/archive/image/history limits. Preserve all existing tests, immutable historical seals,39 workers and deadlines; source metadata registration and ordinary/full planner checks mandatory. No RCV05 implementation, RCV08/09, merge/release or unapproved capacity increase.

## Royal Canvas RCV-06 — owner approved 2026-12-10

Owner explicitly approved RCV-06. Exact RCV-04 corrective source5c79c95 passed all41 required jobs in run48645530769. RCV-05 is not implemented in this checkout and remains pending; do not silently include roads in RCV-06. Implement derived procedural flat/gabled/hipped roofs, deterministic materials, session-only light/visual-height/shadow controls and existing attached-art precedence. No new accepted fields or saved formats: per-building authored roof settings await separate format approval. Preserve physical geometry, picking, editing/stamps/history, every existing test, immutable seals,39 workers and all limits. Add mandatory same-source roof evidence to existing API lanes; register new cases/UI modules in fast catalog and check ordinary and batch routing. No later batches, merge or release authority.

## Royal Canvas RCV-04 — owner approved 2026-12-10

RCV-03 exact head7f4318bc passed all41 required jobs in run48637367141. Owner approved RCV-04, paused for reported fires, then resumed with green. Implement static built-in water variation, shoreline gradients/banks and compositing only. Water detail is session-local and Physical/technical fallback remain original. Explicit Palette water styles retain their complete original compositor (including regional opacity); no authored format, capacities, physical rules, animation/GPU or later batch authority. Preserve every test,39 workers,30-minute qualification wall caps and900-second RP-10 scenario guards. Add same-source water evidence to existing API lanes; legacy pixel witnesses use the public Water detail-off control where needed.

## Qualification wall-time amendment — owner requested 2026-12-10

The owner requested lifting the CI time window. Native qualification Node/browser jobs now have30-minute wall-time caps (Grand remains30); planner/aggregate remain5. Preserve all39 test workers, every existing test and strict same-source/run/attempt receipts. RP-10 per-scenario900-second guards, individual browser action timeouts, application capacities and Review/Apply/history work limits remain unchanged. This supersedes older15-minute job-cap preservation statements only for these qualification jobs; it does not approve later Canvas batches.

## Royal Canvas RCV-03 — owner approved 2026-12-10

The owner approved RCV-03: built-in procedural ground, deterministic world anchoring, inward transitions, and paint/region integration. Ground detail is optional/session-local; Physical view and the technical fallback retain their original appearance. New authored save fields, capacity increases, physical-world changes, GPU/animation and later batches remain excluded. Preserve all existing tests, immutable historical hashes,39 workers and900-second browser deadline. Legacy renderer parity explicitly exercises the public Ground detail-off control; new ground gets its own additive same-source browser receipts in the existing API lanes.

## Royal Canvas RCV-02 — owner approved 2026-12-10

The owner approved RCV-02: extract read-only scene/presentation interfaces, preserve the existing Artistic fallback, add Hybrid/Physical inspection views, and qualify same-world/gesture/pixel parity plus measured overhead. RCV-01 exact head02a16805 passed all41 required jobs. No Engine F physical changes, new saved formats, capacity increases, GPU activation, animation, later Canvas batches, merge or publication authority. Preserve every existing test/limit and the39-worker/900-second completed-batch gate. New mode witnesses run additively in the two existing API lanes, with strict aggregate receipt checks; no worker or deadline changes.

## Royal Canvas RCV-01 — owner approved 2026-12-10

The owner explicitly approved RCV-01: renderer/resource/contract audit, reproducible13/100/1,000/2,000-building baseline fixtures and measurement tooling, proposed presentation interfaces and numerical budgets. No visual runtime, schema/pack format, limit, backend or workflow changes. Later Canvas batches require separate approval. This supersedes older blanket Canvas-pause statements only for this bounded audit/measurement batch. Preserve all tests, limits,39-worker completed qualification and the15-minute routine browser deadline. See `docs/development/reports/royal-canvas-rcv01.md` and its checkpoint for actual evidence and outstanding decisions.

## RP-10 qualification concurrency — owner approved 2026-12-09

Completed native qualification retains all16 Node shards and the13 original browser lanes, and adds10 dedicated RP-10 browser lanes:23 browser workers,39 concurrent test workers in total. Every existing witness, limit, same-run/source/build/attempt gate and the15-minute routine browser deadline remains. Older13-lane statements below describe the preceding gate. Royal Canvas implementation remains paused.

## Current engine ownership — owner approved 2026-12-07

**Engine F** is the name used in current documentation and user-facing updates; `F` remains its internal shorthand. Engine F is the single maintained development engine under `src/native/engine/`. `npm run build` and the standalone CLI select F; `native-playable.mjs` verifies its entire graph and the active build sidecar. See [F activation and retirement ledger](docs/development/checkpoints/royal-f-activation.md). Keep the frozen pre-F rollback and historical regression controls as test evidence, not competing live engines. The former E graph is resolved from immutable Git history only for historical tests. Completed activation batches require the full native gate with the five current-F browser workers, unchanged limits and all retained tests. This is not merge, release or publication authority.

# MappoStudio — Agent Instructions

> **Latest owner decree: native-only cutover.** On the current development branch, the native root package and `src/native/` are authoritative. Legacy runtime, historical distributions, old tests and research live in the pinned archive and pre-cutover history. Historical build/version/retention/routing instructions below apply to archived Mappo, not the native draft. Ordinary pushes use exact change-relevant fast checks and Security Sentinel. Completed batches use `[native-batch]` for the complete native qualification suite (16 Node shards, all required browser workers and exact same-run aggregate). Activation/release reviews use `[native-activation]` / `[native-release]` and also require complete qualification. Do not stamp qualification markers on incremental pushes. Fast evidence never earns activation/release or full acceptance credit; unknown/sensitive routing falls back to complete qualification. Deeper Grand remains opt-in. Do not migrate old saves, modify main/archive, merge or publish. Review-ready promotion is blocked until the separate native release gate is approved.


> **Owner-approved Mappo agent instructions.** Effective once the separately reviewed documentation PR is merged. No code, data schema, CI, release or Pages changes are authorized by adopting this policy.

**Read first:** [Detailed Development & Communication Policy](docs/contributing/development-rules.md). It is the complete catalog of owner-selected **51 development rules** and **48 output rules**, including statuses, exceptions, reporting templates and reconciliation notes. This file is intentionally short rather than a second competing rulebook.

## How to interpret the rules

1. Obey applicable platform/tool safety and permission requirements. The owner's current, explicit request controls the task within those constraints; do not infer broad approval from a past plan.
2. Treat **ON** rules in the detailed policy as standing Mappo preferences. Treat **OFF** rules as *not required*, not as an instruction to delete existing code, history, tests or protection.
3. Apply the **Adaptive reporting** policy: meet every relevant reporting obligation; omit irrelevant sections instead of manufacturing data or writing “N/A” boilerplate.
4. Existing GitHub documentation and workflow contracts remain operative until changed by an expressly approved repository change. Historical milestone notes are evidence, not evergreen instructions; verify current `main` before stating the state of the project.
5. When a new request conflicts with existing code/CI/repository safeguards, explain the conflict and obtain explicit implementation approval. **Do not secretly alter tests or guards to make a preferred policy appear implemented.**

6. **Proactively surface restrictive rules.** When a standing project rule materially constrains development speed, cost, architecture or capability, stop before substantial workaround effort. Explain its purpose, current trade-off, measurable cost and safe alternatives, recommend a path, and obtain owner approval before changing the restriction. Preserve safety, coverage and authorization gates; never silently bypass them.

## Active New World context (owner update, 2026-12-02 Pacific)

Application name MappoStudio, internal shorthand Mappo; continue in `Onyxiadust/Mappo`. The independent-repository transfer is superseded by [Operation Housekeeping](docs/plans/0.4x/operation-housekeeping.md). Qualified native runtime is Schema 12, API 0.35.0, development version 0.4.0-dev, isolated under `src/native/` and built by `scripts/development/native-standalone.mjs`. Legacy build/version/schema/UI instructions below apply to the historical legacy runtime, not to New World. Do not migrate older saves, change legacy main, delete historical releases or snapshots, or publish 0.4.0 before the whole New World roadmap completes. Existing qualification/merge/publishing safeguards remain; cleanup must establish dependency and test coverage before relocating or retiring legacy paths. Owner-approved branch pushes remain limited to the current development branch.

**Housekeeping archive amendment (owner approved 2026-12-02):** legacy Mappo is preserved at [archive/mappo-0.3.0](https://github.com/Onyxiadust/Mappo/tree/archive/mappo-0.3.0), pinned `66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9`. Do not move/delete it. The development branch may prepare bounded, dependency- and reference-audited retirements under the [retention amendment](docs/maintenance/BUILD_RETENTION_POLICY.md), after qualifying a successor native gate. Preserve legacy main and historical evidence, obtain bounded retirement approval, and do not equate archived legacy tests with current native coverage. No merge, release, deployment or history rewriting.

## Development work-cycle policy

Use the [DEV-OPT bounded work-cycle policy](docs/contributing/dev-opt-work-cycle.md) for risk-based batching, explicitly bounded approvals, versioned development checkpoints and measured performance. Before resuming a paused milestone, locate its checkpoint in `docs/development/checkpoints/` and independently verify the branch, PR, CI evidence and artifact identity against GitHub. A checkpoint is historical evidence, never new authority. Preserve the existing explicit approval, full CI, merge and publishing gates. Where a checkpoint format does not support the current state, stop relying on it and reconstruct from live evidence instead.

## Permission and GitHub boundaries

- **Analysis, planning, audits, and document drafts are read-only by default.** Do not create branches, commits, PRs, issues or releases unless the request authorizes that work.
- **Before new feature implementation:** discuss the scope, benefits, technical path, meaningful trade-offs and acceptance criteria; obtain approval to proceed.
- **Implementation:** use a focused branch from current `main`; preserve modular source, compile the standalone and present a reviewable PR.
- **Current New World branch pushes:** require explicit authorization for the current submission as specified above. Verify the branch and head before writing. Only use `feature/new-world-native-foundation` for approved New World pushes. Merge, release, tag and deployment remain separate.
- **Merge:** wait for separate, explicit approval of that PR, even if CI is green. An explicit “merge PR #...” or equivalent is approval for that identified merge only.
- **Release and Pages:** merging is not permission to tag, publish a GitHub Release, or deploy Pages. Each publishing action needs its own explicit owner authorization and must follow verified, guarded workflows. Never invent a completed action or bypass connection/tool limits.
- **Completion reporting:** link the PR/CI when available; accurately report merge/release status and explain user-experience changes, test evidence, limitations and next action.

## Engineering invariants

- **One authoritative accepted city.** Drafts, previews and cancel/reset are non-destructive. Validate geometry/dependencies independently before Apply; accepted edits are atomic and use appropriately scoped Undo/Redo.
- **Preserve authorship.** Protect IDs, custom metadata, buildings, parcels, road/access relationships and protected infrastructure. Do not silently regenerate or destroy customized work.
- **Architecture.** Work in `src/`, `styles/`, `index.template.html` and build tooling; reuse existing modules and validators. Do not hand-edit generated `index.html` or `dist/` in place of source. Keep the modular, dependency-free offline single-HTML distribution.
- **Version/build.** Keep `src/core/version.js` and `package.json` aligned, with a deterministic build generating identical `index.html` and `dist/mappo-<version>.html`.
- **Save integrity.** At the 0.2.0 baseline, project schema is **9**, portable envelope format **1**, workspace schema **1**. Data-contract changes require a separate owner-approved decision. Reject invalid/unsupported imports safely and retain supported unknown metadata.
- **Legacy compatibility exception: OFF.** Future versions are **not required** to support all older save formats. Existing shipped migrations, regression fixtures and archives remain in place until a separately approved change says otherwise. Any incompatible new schema needs a clear save/upgrade policy, not silent data loss.
- **Preservation.** Retain historical compiled distributions, frozen save fixtures and archival refs under the current retention policy. Do not rewrite releases/tags or delete snapshots without a specific approved plan.
- **Browser/UX.** Target desktop/laptop/ultrawide Firefox and Chromium, with mouse/trackpad/keyboard and numeric controls. Use the Generation/Add/Roads workspace; no forced onboarding. Phone/tablet QA is not a routine requirement. Do not put competitor names in shipped Mappo builds.
- **Testing.** Use targeted tests during implementation; full twenty-runner CI (16 measured Node shards and four browser suites) and the required aggregate gate apply to review-ready PRs and `main`. Check the exact candidate SHA, offline `file://` and compiled parity. Explicit `[full-ci]` and `[full-ci-benchmark]` PR head commit markers can request full draft validation without changing review readiness. Draft head markers `[benchmark-f4]` and `[benchmark-c7]` independently request focused diagnostic benchmark jobs (may be combined), retaining Fast Checks and leaving full review/main gates unchanged. Heavy C7 performance runs remain opt-in (benchmark marker or manual dispatch). Historical regression expectations may be changed only through an approved CI/data-policy update, not by masking failures.
- **3D direction.** Preserve the 2D city as the trusted source of truth; derive future 3D representations rather than creating a second incompatible editor.

## Communication contract — Adaptive

**Routine planning:** concise summary and status → problem/outcome → proposed approach/architecture → meaningful options and recommendation → relative complexity/risks → acceptance criteria → approval boundary.

**Completed development pass:** status and summary → concise change table → **user-facing before/after** (or “No user-facing changes”) → relevant technical detail → verified tests and CI link/duration → limits/issues → one next recommended action.

**Merge/release:** result and actual status → PR/release link → exact relevant CI evidence → what users receive → any pending publishing/deployment gates.

**Short questions:** answer directly; do not force a full report. Never invent a test, metric, CI duration, screenshot, approval or success state. If CI is still running, say so. Distinguish automated from hands-on verification.

**Do not require by default:** executive-summary boxes; listing every changed file; screenshots; branch/SHA in ordinary reports; a ranked roadmap in every update; speculative feature suggestions after routine work; or a changelog entry for each PR. Supply any of these when the owner expressly requests them or they are needed for evidence.

## Current references (verify state before relying on historical labels)

- [Mappo Developer Guide](docs/contributing/developer-guide.md)
- [CI Test Policy](docs/contributing/ci-policy.md) · [CI Guide](docs/contributing/ci-guide.md)
- [Project Format Contract](docs/reference/PROJECT_FORMAT.md)
- [Build Retention Policy](docs/maintenance/BUILD_RETENTION_POLICY.md)
- [Road Preservation Contract](docs/reference/road-edit-contract.md)
- [Current release notes](docs/releases/v0.2.0.md)

**Documentation reconciliation:** current-facing guides now identify published v0.2.0. Future legacy-save support is optional while current v0.2.0 migrations/tests remain supported. Existing workflow guards, archival distributions and historical acceptance reports are preserved.

## Current ARES policy amendment
[Project Deregulation](docs/plans/0.3x/ares-project-deregulation.md) is owner-approved on PR164 for R01–R04/R06–R09. R05/Schema 12 is separate and excluded. Refer to this amendment for bounded generated-content reconstruction, early strategy scheduling, experimental budgets, cohesive batching, staged CI/evidence and isolated experimental integration. Keep SAFE-01–15, authored/hard infrastructure protection, exact intent, independent verification, full review-ready/main gates and separate production/merge/publication authorization. New tooling is not active until independently qualified.


**Royal Guard (owner approved):** read [Operation Royal Guard](docs/plans/0.4x/operation-royal-guard.md) before CI/retirement changes. Candidate-owned verification is not a substitute for protected repository settings. No skipped/TODO successor qualification credit, no routine Grand, preserve full acceptance and review coverage before deleting historical files. Report unverified protection explicitly.


**Coverage Charter (RG-05):** apply [Native Coverage Charter](docs/contributing/native-coverage-charter.md) before selecting qualification and claiming affected capability complete. Review scope, invariants, actual witnesses and unresolved coverage; use the smallest sufficient existing tier. No automatic full/Grand; no premature retirement or production gate substitution. This is procedural, not a substitute for protected independent review.
