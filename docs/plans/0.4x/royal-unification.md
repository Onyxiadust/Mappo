# Royal Unification · RU-01 · The Royal Inventory

Approved December 15, 2026 Pacific. Source baseline **d7c12ef0**, MappoStudio 0.4.0-dev, Schema 12, API 0.75.0. This batch records behavior and dependencies. The unified generator and its persistence format remain proposals.

## Findings that change the design

1. **Share the plan before placing streets.** Both generators already produce editable native archives. The town pipeline lays out a network and then fits development to it. The mountain pipeline first solves a grade-constrained route on known land. Combining completed maps would leave no way to reroute a street that runs through a cliff. Share support, water, reservations and capacity before either planner chooses a site.
2. **Preserve distinct quantities.** A town target counts main buildings. Landscape target counts 10 × 10 m planning squares. Landscape homes counts properties, including estates. Buildings, auxiliary structures, parcels and access bindings have separate counts. Never copy target between formats.
3. **Budget before expansion.** Crownreach Max leaves only 65 entity slots and 120 relationships. Terrain, junctions, approaches and any bridges compete for these slots. Keep the existing flat target and report constrained capacity separately. Never silently shrink a requested town, omit required access, raise limits or flatten the site.
4. **Lock intent explicitly.** A seed lock fixes randomness, while region protections prevent writes to land. A promise to preserve existing streets requires keeping actual geometry and relationships. Changing upstream constraints can make a retained street illegal. Refuse the conflicting change and show the affected area.

## Current paths and dependencies

| Entry point | Source under src/native | What is accepted |
|---|---|---|
| Classic | engine/preview-host.js, public-api.js | Small, medium or large. City or roads-only. Record seed and name. Keep the original generation path available. |
| Town Studio | preview-generation.js · nwCheckStudioPreset, nwStudioTown → engine/town-generator.js · nwGenerateCrownTown | Settings, registry, pack and stamp choices feed sites, streets, parcels, buildings, ownership, access and presentation. Admission uses the archive encoder and a fresh native host. |
| Landscapes | mountains.js · nwMountainRecipe, nwMountainWorld → natural-order.js, mountain-pass.js, high-ground.js, terraces.js, hill-lords.js | Nested terrain supports water and ramps. Safe approaches support districts. Districts support properties. Reopen and check descent, grades, placement and survey. |
| Settle current map | preview-domain.js → domain.js · nwDomainPlan, nwSuggestStreet | Detached copy of the actual open project. The source is essential. A seed cannot reconstruct hand edits. |
| Shared editor | engine/world-geometry.js, world-relationships.js and world-archive.js under engine, preview-app.js, preview-architecture.js, preview-pitched-roof.js | Native records, physical and relationship checks, policy, ownership, presentation, import and history. Preserve the single offline HTML build. |
| Integrations | public-api.js, preview-api-playground.js and docs/api/0.75.0 | Keep feature detection, exact parameters, consent, current revision and reset. Match the manifest with the runtime. |

## Town preset ledger

Dispatch on **format and version**. For mappo-generation-preset, v1–3 use generator 2 and v4–18 use generator 3. Version identifies the required feature shape. Later recipes can omit earlier optional groups. Preserve actual contents, including omissions. Each row has a matching Town-NN sample in the RU-01 collection.

| Version | Behavior to retain | Integration owner |
|---|---|---|
| 1 | Hearth, village, trade and court starts. Name, seed, six section locks, reroll and shuffle, labels, stamp assignments. Basic target 1–192. | RU-02, RU-10 |
| 2 | Embedded generation pack, validated data-only registry selections and custom starts. Keep imported definitions and imagery. | RU-02, RU-08 |
| 3 | Advanced target up to 2,048, natural, circular, elongated, crescent, clustered, sprawling or drawn bounds, compactness, scale, form and district weights, street mix. | RU-03, RU-06 |
| 4 | One to three hearts. Market, crossroads, green, temple, hall or castle. Automatic or percentage positions and strength 25–200. | RU-04 |
| 5 | Distinct north, east, south and west exits, highway alignment and approach hierarchy. | RU-05 |
| 6 | Local circulation, alleys, footpaths, trimming and legal dead ends. | RU-05 |
| 7 | Frontier taper, outlying clusters, grouped gaps and intentional open sites. | RU-06 |
| 8 | Street influence, lot contrast, subdivision and corner treatment. | RU-07 |
| 9 | Setback, alignment, variety and fill respond to the parcel and road. | RU-07, RU-08 |
| 10 | Quarter identity, transition and workshop lanes. | RU-06 |
| 11 | Complexity, variety and 18 masonry families. Keep explicit choices and automatic mixtures. | RU-08 |
| 12 | Legacy connected outbuildings, share, type and labels. Keep their paths on replay. | RU-08 |
| 13 | Decorative outbuildings without required entrances or driveways. The main building must remain served. | RU-08 |
| 14 | Automatic, L, yard and enclosed layouts with optional auxiliary access. | RU-08 |
| 15 | Smithy, merchant, inn, farm, manor and temple trades or automatic selection. | RU-08, RU-09 |
| 16 | Three growth stages, clearance, preserved earlier wings and label exclusions. | RU-08 |
| 17 | Per-district architecture charter import/export, family, weight, complexity, wealth, compound share, material, profile and trade. | RU-08, RU-10 |
| 18 | Expanded charter, individual roof bindings and larger compound populations. Respect existing appearance and archive budgets. | RU-08, RU-11 |

The six town sections are settlement, roads, parcels, buildings, districts and landmarks. Preserve target, centers, density, open percentage, direction, loops, curvature, frontage, depth and variation. Keep organic, grid, radial, concentric, branching, linear and hybrid street strategies. Keep the original mixed, L, T, U, courtyard and irregular choices alongside masonry families. Preserve mixed districts and merchant, outskirts, noble, artisan and residential identities. Keep hall, castle, church, manor, temple, market, plaza, park and green choices, including public open spaces.

Preserve detailed pitched roofs derived from accepted footprints, cap lines, courses, dormers, chimneys, light and weathering. Respect imported imagery, explicit flat overrides and physical view. Preserve the label switch and existing saved labels. Keep automatic exclusions for stables, smith’s houses, merchant houses, charcoal stores and counting rooms. Auxiliary access remains optional and defaults off for new compounds.

## Landscape preset ledger

| mappo-mountain-preset | Behavior to retain | Integration owner |
|---|---|---|
| 1 | Range, ridge and plateau. Length 240–2,400 m, bearing, 3–6 levels, 1–100 m step, roughness and 2–4 summits for ranges. | RU-02, RU-03 |
| 2 | Valley, basin, ravine, canyon, mesa and depression. Interior 15–80%. Preserve negative drops. | RU-03 |
| 3 | Alpine, catchment, estuary and fjord. Supported lakes, oceans, banks, downhill rivers and falls. Width 6–24 m/km, pool 40–80%, coastal setback 1–8%. | RU-03, RU-05 |
| 4 | Climb or pass by road or foot. Full-width corridors, landings, ramps and switchbacks. Grade limit 5–25% road, 5–50% foot. Current search avoids water. | RU-05 |
| 5 | 1–200 planning squares. Lowland, highland, defensive, waterfront, valley, mountainside, summit or distributed siting. Up to six districts. | RU-03, RU-04, RU-06 |
| 6 | 1–60 terrace properties. Compact, village or spacious. Clear entrances, level support, shortfall reporting. | RU-07 |
| 7 | 1–6 estates within the property count. Eight explicit types including keep and cloister, or automatic. Shared guild definitions, separate placement logic. | RU-08, RU-09 |
| 8 | Base version 1–7, terrain, water and civilization seeds, boolean locks and active-only rerolls. Coastline and cliff share land geometry. | RU-02, RU-10 |

**Survey and authored land.** Keep the bounded suitability survey for rims, water, occupation, support, connected patches, distance to access and defensive sites. Keep pan, zoom, terrain views, trace, district, entrance, estate and fall inspection. Preserve RT-09 additive placement, site and district selection, up to twelve reserve boxes, automatic or drawn separate starter street of at least 24 m, and protected regions by default. Current survey considers up to 16 eligible public roads and a 90 m site radius. Selective replacement may remove edited records still marked generated. Refuse authored, locked, denied, shared or protected holdings. Preserve original and copy downloads, comparison and explicit replacement with reset history.

## Compatibility boundaries

| Boundary | Required behavior in the proposed shared pipeline |
|---|---|
| Flat vs authored | Explicitly distinguish flat, newly generated terrain and an existing native project. Never treat an empty height field as consent to clear the map. |
| Networks and bridges | Terrain roads currently avoid water. The editor already supports bridge spans. An integrated crossing must use that same native validation and retain editable approaches, ramps, junctions and bridge relationships. Automatic terrain-aware town crossings remain future work. |
| Locks and replays | Keep town section seed overrides distinct from landscape booleans. Preserve Classic, both recipe readers, pack/stamp references, and the independent architecture charter. No migration of older schemas. Never reinterpret an existing recipe with the new solver. |
| API | Retain getGenerationContract, inspectGenerationPreset, randomizeGenerationPreset, previewGeneration, getLandscapeContract, inspectLandscapePreset, rerollLandscapePreset and previewLandscape. Keep one revision-bound preview, applyGeneration, cancelGeneration, getGenerationPreset, generate, reset, importArchive and exportArchive. Require explicit replacement and preserve failures atomically. |
| Editor | Keep independent editing, ownership, policy, undo and redo after opening. Save manual edits in native archives. Keep preview and final geometry identical. Carry labels, Canvas styles, scatter and user assets separately from the structural plan. |
| Constraints | Count required frontage, slope, support, wet crossings, structures, access paths, ownership, entities, relationships and work. Give a reason for every unmet request. Surface conflicts before replacement. |

## Reproduction and evidence

Use the RU-01 collection with Node 24. From the repository root run `node /absolute/path/to/verify.mjs` using the extracted file. It reads the fixtures next to the script and modules from the working tree. The included Inventory.json holds per-map counts and normalized SHA-256 values. Regeneration hashes cover project, canvas and scatter with 32-hex namespaces normalized. Archive timestamps and document IDs are outside the comparison. Native save/reopen checks compare the project directly.

| Witness | Observed at d7c12ef0 |
|---|---|
| 96 native archives | Two Classic modes, 18 town versions, one additional capacity town and all 75 topography maps. |
| 86 fresh generations | Two Classic runs, 19 town recipes and 65 mountain recipes. Ten edited or source-dependent examples have map-only coverage. |
| Access and roofs | 8,032 building records. All 4,909 access-required buildings have bindings. No fallback reported by the pitched roof geometry routine. This does not certify every rendered pixel. |
| RT-09 default trial on 18 flat towns | 13 full, four partial and one safe refusal. 184 of 216 requested properties fitted. Existing entities retained and original views unchanged. Briar Lane v9 had no suitable clear entrance. |
| Willowford v12 and v13 | 265 buildings with 265 bindings vs 274 buildings with 192 bindings. Preserve both contracts. |
| Crownreach Max v18 | 2,048 main buildings, 1,923 auxiliaries, 2,048 parcels, 2,048 access paths, 640 roads, 438 junctions, five regions and one settlement. 9,151 of 9,216 entities and 10,120 of 10,240 relationships. |

The atlas includes the 95 ordinary worlds. The capacity fixture ships separately in the collection to keep the atlas responsive. Named recipes demonstrate compatibility, not a randomized success rate. This audit does not prove large elevated towns, arbitrary packs, browser performance or the future mixed pipeline.

## RU-02 proposal · The Common Foundation

Start with a read-only description of each input, its source revision, tiered seed values, protected IDs, native geometry, requested counts and remaining capacity. Test identical flat replay, negative terrain, a wet edge, a user-edited region, a stale preview and the near-capacity town. Reject a request that cannot fit before changing any record. Keep the two original readers and generators callable throughout the transition. Proceed to suitability in RU-03 only after those comparisons pass. No later batch is authorized by this inventory.

## RU-02 · The Common Foundation

Approved December 15, 2026 Pacific. Studio now shares a planning boundary across flat towns, fresh landscapes and additions to the open map. The current town and terrain solvers retain their placement algorithms. Classic remains a separate compatibility path.

### Inputs and dependencies

- Resolve town seed overrides for settlement, roads, parcels, buildings, districts and landmarks, including zero. Preserve the legacy shared seed or independent landscape seeds. A fixed seed does not freeze a road or building. Actual locked records and reserved regions are separate from seed choices.
- Keep main-building targets, planning squares, property counts and estate subsets distinct. Carry that intent through native admission without storing it in map files.
- Prepare the ground before selecting a pass. Reuse its support index for frontage surveys and terrace placement. Keep source band order for route tie breaking. Treat wet boundaries as water and cliff rims as separate from either adjacent elevation.
- On an existing map, account for protected policy targets and dependencies, unselected regions, new reserves and a starter street. Only credit actual removals after the selected district passes the existing rebuild checks. Bind the resulting preview to the original editor view, including across editors at the same numeric revision.
- Check lower bounds before placement and exact records before admission. Check terrain property wings at placement. Reject over-budget candidates on detached data. Open the encoded archive in a fresh native host before exposing a preview. Leave native validation, work meters and normal replacement consent in force.

### Capacity assessment

Keep the 9,216 entity and 10,240 relationship ceilings. An ordinary terrace property consumes three entities and four links. Each decorative wing adds one of each. A new settlement with one region adds two entities and one link. The two junctions and one road of a starter street add three entities. Count reservations and further districts separately. This arithmetic gives an upper bound, never a placement guarantee.

Crownreach Max still has 65 free entities and 120 free relationships. At most 21 simple properties fit those record counts with no extra infrastructure. With a new settlement and a starter street the upper bound becomes 20. In the collection test, default outside-region requests for 22 and 60 properties are refused before surveying roads. The source stays current. A lack of suitable land can cause a separate partial result or refusal.

For a future capacity experiment, 10,240 entities and 12,288 relationships would leave 1,089 and 2,168 slots respectively on the unchanged fixture. These are comparison values only. Test elevated metropolitan archives, history, editor work, browser memory and rendering before adopting any increase. No change to structural, archive, computation or history limits in RU-02.

### Qualification

Run the original RU-01 verifier from the collection against this checkout. It compares 96 native worlds, including 86 reproducible generations, with the source baseline. Run the additional capacity script for both sides of the arithmetic boundary on every world. The browser checks exercise all three Studio capacity panels. The next proposed stage is RU-03 land suitability. Mixed town routing and new persistence remain deferred.

## RU-03 · The Surveyor’s Compass

Approved December 15, 2026 Pacific. All three Generation Studio previews use the same on-demand suitability function on an admitted, reopened project. Reports live outside archive state. A new preview clears the previous survey. The original landscape and current-map district planners now consume their existing frontage score from the shared survey module, preserving preference weights, seed ordering and all prior replay. Town placement and future center selection remain separate work.

### Survey contract

The overview samples 24 × 24 squares around the plan bounds, each at least 10 m across. The detail window centers on the selected point at 10 m resolution, clamped to the world. Both use RT-01 polygon contact, closed rims, full road widths, connected patches and graded crossing estimates. All regions and protected settlement or terrain polygons are reserved for these default expansion estimates. Only eligible ordinary public roads seed reach. The flood stays on the same support and crosses free cells by shared sides. Distance to water and rims counts grid steps irrespective of obstacles. An absent distance is local to this window.

Center score adds twice the matching patch count in a 5 × 5 neighborhood, up to 15 connected squares, up to 12 points of rim setback, up to 7 for nearby water with a penalty at the bank, and up to 14 for nearby access. Narrow passes lose 18 points. High ground requires positive elevation and adds up to 40 points relative to the greatest absolute clear height. Expansion requires road reach and adds 60 divided by road steps, rounded. Break ties by distance to the window center and then row order. Keep at most three suggestions at least four squares apart. Scores compare sites within one mode and window only.

### Evidence and boundaries

The workbench exercises budgets, deterministic separation, masks, negative support, grade and private, locked or denied roads. The elevation browser lane opens and drills into all three preview surveys. Run complete native qualification and the 96-source replay plus four expansion samples. The atlas includes 100 overview surveys and the collection records the local sample counts. Survey results never authorize a placement or override polygon checks, authored boundaries, rights, capacity, history or access validation. Coarse windows may miss narrow buildable areas. No new preset, archive, API, schema or limit. RU-04 will address settlement hearts.

## RU-04 · The Heart of the Kingdom

Approved December 15, 2026 Pacific. Bring the six town heart choices, 25–200 influence and optional percentage preferences to landscape generation and current-map planning. Preserve flat town placement and replay. No road regeneration, new map schema, deployment or release.

### Selection and growth

Use the RU-03 rating kernel on the existing 10 m road surveys. Retain only cells on the matching level sharing a side with a dry approach. Existing plans use the original masks, road selection, region containment and access guards. Resolve pinned choices first against the bounding box of eligible frontages. Score room, reach, bank and edge proximity, local relief, type preference, prior siting bias and separation. Try up to twelve leading candidates per heart. Grow connected polygons with the original boundary rules. Leave a one-cell buffer. Divide planning squares by remaining strength and apply the existing 40-square district and six-district limits. Assign additional districts by distance-weighted pull. Fill available home plots by influence relative to properties already served.

A green occupies an independent 8 m square parcel. Other civic plots use hill-estate silhouettes with individual access, including compact variants without wings. Reserve these plots before separate estate requests and ordinary properties. Accept only after native relationship checks and reopen. No new labels or access obligation for decorative wings. Influence and role are preview information. Future routing can use the selected centers.

### Persistence and coverage

Only a heart-enabled landscape uses preset v9, wrapping v6, v7 or independent-seed v8 with heartBase and hearts. Keep previous recipes, 4 KiB import bound, seed locks, public API consent, history and map formats. Existing-world plans remain detached until explicit replacement.

Verify typed input rejection, masks, influence, pinning, multiple elevations, access, open space, API reset and independent controls in the workbench. Exercise preview, reset, save, reload and district focus in both hosted browsers. Replay the previous collection and compare the physical terrain and roads within each new pair. Complete native qualification applies. Editor markers do not propagate through future manual edits. Route synthesis remains RU-05.

## RU-05 · The King’s Roads

Approved December 15, 2026 Pacific. Extend a grade-checked climb, pass or public network with heart-directed branches before district growth. Existing approaches retains earlier behavior. The new mode builds a branching network with legal dead ends. It does not rebuild authored roads or implement a complete urban alley network.

### Network design

Use an ordinary road approach for each heart and a separate 3.6 m local street with shared junction identity. Influence changes road width and street length. Survey each local street for dry, level frontage and require its own civic entrance there unless the heart is a green. Use one public connected component on current maps. Respect locks, denials, existing holdings, path widths, reserves and region containment. Directions name outgoing bearings, not fixed municipal boundary points.

Screen 24 bearings at bounded distances using terrain and bank edges. Score height, role, pin preference, separation, seed variation and route length. Try up to 96 ranked choices per connection and up to three detached layouts on siting misses. Native resource or admission failures cannot trigger a retry. Every staged road passes corridor and geometry checks including the existing support and water law. No grade increase or ramp over water. Use a straight level carrier for a bridge. Locate the first and last full-width wet contact by interval subdivision and add two meters at each end. Require dry approaches and at most 120 m of deck per carrier. Automatic allows bridges, dry prohibits them, bridge requires one on the first routed heart. No new water records or authority exceptions.

### Compatibility and qualification

Version 10 wraps the landscape v9 contract with arteries containing layout, water and distinct cardinal exits. The former formats still replay. The map uses existing ordinary junctions, roads, ramp classes and bridgeSpan intervals. No map migration, new schema or limit change. Exercise strict access, public graph traversal, directional exits, physical deck overlap, deck customization and undo, region masks, stale source safety, dry layouts, seed and pin replay, browser save, reset and load. Complete native qualification applies. Further district growth is RU-06. No merge or publication in this stage.

## RU-06 · The Living Kingdom

Approved December 15, 2026 Pacific. Share the flat town silhouette function with connected high-ground growth. Sample in the local frontage frame with a seeded edge preference, compactness, density and shore pressure. Allow a district to depart from its guide to follow support and remain connected. Preserve native region geometry, one clear square of separation, ordinary accessible roads, the six-district limit, and the current 200-square and 60-property budgets. Custom drawn town outlines remain a flat-town control.

Offer up to three satellite requests. Reserve up to 40 percent of the requested area, leaving founding hearts priority. Prefer dry sites at least 80 m from all earlier centers with six or more squares. Give satellites an early turn for property placement. Count an occupied satellite only when it has a property. Failed requests do not authorize road changes or clearance.

Quarter character influences candidate order and native footprints. Commercial frontage favors short approaches, workshops favor yard depth, and outer plots transition to houses. Preserve functional entrances, civic roles, estates and decorative access exemptions. A voluntary gap excludes a vacant plot and crossing access paths for this preview only. It creates no archive records. Adjacent frontage spacing tapers with distance. A low density can reduce placement.

Wrap property-bearing landscape versions 6 through 10 in version 11 only with explicit growth controls. Validate closed settings, nested recipe replay, locked layers, admission, geometry, independent reopening, current-map protection, API reset and editor controls in both browsers. Retain prior preset and native save formats. Full native qualification applies. No merge or release.

## RU-07 · The Royal Surveyors

Approved December 15, 2026 Pacific. Survey ordinary properties on new terrain or a detached current map. Preserve civic and estate priority, green plots, protected records, open gaps and street eligibility. Keep previous recipes on the original candidate sequence. Version 12 landscape presets wrap property-bearing versions 6–11 only with plot controls enabled. Native map format and limits stay unchanged.

Divide usable frontage into seeded widths in each road segment’s local frame. Test additional offsets and narrower cuts for irregular strips. Rank frontage by access, street width, lot preference and proximity to actual bends and shared junctions. Preserve the existing full-strip district test. Choose a door setback subject to remaining lot depth. Fit the footprint around the entry port and rotate up to 0.15 radians from the street tangent. Provide an elbow for angled doors so both terminals are perpendicular. Check all access segments. Outbuildings retain their existing exemption.

After occupancy, test each rear corner independently for extra room. Require containment in the district, applicable region and clearance from other plots, access routes, protected land and roads. Preserve the original envelope if there is no room. Report widths at the original front line, realized setbacks, area and footprint coverage. Net area compares completed polygons against their initial rectangular envelopes.

Witness recipe rejection and replay, strict access, exact containment and clearance, projected entrances, partial capacity, protected maps, API reset, editor inspection, download and reload. Full native qualification applies. RU-08 owns the wider architectural catalogue and compound choices. No merge or release.

## RU-08 · The Grand Architects

Approved December 15, 2026 Pacific. Offer the same optional architecture controls in landscape creation and planning on open maps. Add landscape recipe 13 over home recipes 6–12. Keep the existing map archive and Town recipes. Landscape files can hold up to 144 KiB including the optional generation pack.

Fit the 18 masonry families or pack outlines in the local entrance frame. Keep civic and estate footprints first. Assign styles by district character or explicit controls. Reserve the mature yard before growing up to six decorative wings. On cramped plots allow a small store or omit the compound. Reject contact or escape from the parcel. Preserve one access binding per property. Bind pitched styles through the existing Canvas records and remove obsolete records when replacing generated buildings.

Verify all families on real terrain, stages, charter and pack replay, a bridged town, native reopen and browser inspection of both workflows. Preserve previous atlas entries and compare paired designs on identical terrain. No merge or release.

## RU-09 · The Great Estates

Approved December 15, 2026 Pacific. Offer landscape v14 over estate-bearing bases 7–13 and an opt-in on current maps. Keep classic estate designs unchanged. Give farms, hill keeps, cloisters, smithies and trading halls different plans, clipped forecourts, ground colors and roof defaults. Preserve explicit RU-08 roof choices. Manors, inns and chapels retain their existing plans with ground treatments. Keep civic plots first and use the specialized designs for requested estates.

Rank existing legal frontage by elevation, sampled drops and level ground, width of the street, approach length, proximity to a bank and workshop district. Measure bank distance from the door to the nearest edge, including islands. Probe ground ten metres beyond each flank and approximately ten metres past the rear. Report what was found. A preferred site may be unavailable. Verify containment, clearance, native reload and strict access. Preserve one path per property and no required doors or labels on service buildings. Reuse native parcel, building and Canvas records.

## RU-10 · The Royal Commission

Approved December 16, 2026 Pacific. The shared entry dispatches by format, then delegates version validation to the original reader. The two ledgers above remain the version inventory. No archive, API or version change.

| Workspace and control | Recipe fields and dependencies | Reset or preservation |
|---|---|---|
| Town identity and starters | name, seed, labels, pack and stamps by target | Choosing a named start replaces the town, including locks. Loading a validated landscape leaves it alone. |
| Settlement | settings.target, centers, density, openPercent, direction. advanced shape, outline, scale and compactness. hearts and frontier govern civic sites and edge growth | Reroll changes the common seed. Locks store the section seed, including zero. Shuffle changes unlocked basic controls. Direct edits remain possible. |
| Roads | settings.pattern, loops and curvature where supported, advanced.streets, highways and forgotten with hearts | Street edits can reposition all served properties. |
| Parcels | settings.frontage, depth, variation and landholders | Fitted on the new street network even if the section seed stays fixed. |
| Buildings | settings.form, advanced.forms, builders, masons, household, expansion, stamps | Keep explicit shapes and weights. Household options depend on a suitable principal lot. |
| Districts and landmarks | settings.mode, advanced.districts, quarters, charter and places | Weighted mixes override the basic selector. Landmark buildings consume target. Charter imports require the same district keys. |
| Landscape land and water | name, seed, form, span, levels, rise, peaks, roughness, bearing, interior for cuts or mesas, flow and pool for wet forms, beach on coasts | Restore defaults clears optional groups. Independent streams use waterSeed, civilizationSeed and boolean locks. Switching streams can change results. Restore previous seeds reverses one roll. |
| Route and settlement | travel, journey, grade then siting and target in survey squares | Route follows ground. Turning off the route removes dependent settlement controls. |
| Properties and estates | lots, homes, estate, estates, grounds. hearts require lots, arteries require hearts. growth and plots use the RU-06 and RU-07 fields | Removing lots clears dependent designs. Civic and estate plots consume property count. |
| Landscape and open-map architecture | architecture family, complexity, variety, share, layout, trade, stage, material, profile, labels, pack and charter | Reset designs clears imported rules. Pack load replaces charter. District material and profile take precedence. Great Estates keep specialized roofs. |
| Open map only | Source revision, region, rebuild consent, site anchor, reserves, starter street, seed and planning inputs. No portable source substitute | Clear marks removes drawings. Back retains marks within this visit and revokes consent. Close discards marks. Replacement requires a fresh preview, confirmation and unchanged source. |
| Preview only | Survey, overlays, camera, inspection, original comparison and navigation | No recipe fields. Export a copy to retain an uncommitted plan. |

No arbitrary geometry freeze or district-only reroll on a generated map. The existing district replan may remove edited generated properties. Use the detached preview and preserve the original.

## RU-10B · River towns

December 16, 2026 Pacific. Jeremy clarified that a shared launcher did not meet the goal. Generation Studio must generate a town and landscape together.

The default world plan reserves a corridor in the full town graph before the site search. It considers gaps between junctions and bends and separates the banks before stations, parcel frames, driveways and architecture are resolved. The frontage retries carry the same corridor. Terrain and water fit the resulting network. Carrier intervals refer to the final road IDs, including changes to roads from town options. The archive gate rechecks the entire project together. No reduced building target or flat fallback.

Town preset 19 stores townVersion (1–18), the normal town fields and landscape (form, axis, width, levels, rise and seed). Dispatch on format and version, then validate the underlying town independently. The existing terrain planner and earlier presets remain available. No new map format. The world is coupled. Section locks hold town draws, and edits to town extent can move terrain even for a fixed land seed. The three settings currently build on the valley floor between ridges. Mountain routes, elevation-specific terrace estates and planning on existing terrain still use the specialist tools.
