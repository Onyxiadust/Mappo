# Operation Royal Elevation — The Kingdom Rises

Owner ratified E01–E15 on 14 December 2026 Pacific and explicitly requested recording the decisions and preparing exact Batch I scope. The entry below records the original baseline. The updated campaign records subsequent approvals. Entry [f73120ed](https://github.com/Onyxiadust/Mappo/commit/f73120ed3c5d3701c24cbf9c9a0287cc1d24debb) on draft [PR #165](https://github.com/Onyxiadust/Mappo/pull/165), app 0.4.0-dev, API 0.72.0, Schema 12, standard Royal F. Entry [Native Qualification](https://github.com/Onyxiadust/Mappo/actions/runs/49211092655) and [Security Sentinel](https://github.com/Onyxiadust/Mappo/actions/runs/49211092624) completed successfully. Dispatch archived; no hybrid or worker architecture. Use qualified standard RRF-07 as rollback. Retain prior evidence and all tests.

## Ratified constitution

| ID | Owner decision | Status |
| --- | --- | --- |
| E01 | Hierarchical terrain: elevation bands can be nested to create progressively higher terrain. | Approved |
| E02 | Height control: relative or absolute height entry. | Approved |
| E03 | Physical terrain: buildings and infrastructure can occupy elevated ground. | Approved |
| E04 | Objects derive base elevation from supporting terrain. | Approved |
| E05 | Separate or fully nested bands initially; ambiguous partial overlaps refused. | Approved |
| E06 | Vertical cliffs form automatically at elevation boundaries. | Approved |
| E07 | Roads require valid ramps or other explicit elevation connections. | Approved |
| E08 | Raising occupied terrain requires Review and consent for affected objects. | Approved |
| E09 | Negative elevation: depressions, excavations and valleys. | Approved |
| E10 | Existing native cities without terrain stay flat and unchanged. | Approved |
| E11 | Canvas 2D, elevation-aware graphics and display modes. | Approved |
| E12 | Explicitly versioned format/API changes; retain Schema 12 if compatible. | Approved |
| E13 | Manual and generated terrain share one authoritative model. | Approved |
| E14 | Independent validation, history, permissions and work-budget guarantees. | Approved |
| E15 | No full 3D, erosion, fluid dynamics or new worker architecture. | Approved |

E12 is approval of versioning discipline, not blanket approval of an exact wire grammar or a schema change. Proposed choices below require the Batch I authorization. RE-01–10 are local labels in this charter, unrelated to Royal Express; use qualified names in commit messages, not historical benchmark markers.

## Campaign sequence

| Group | Operation | Exit |
| --- | --- | --- |
| I | RE-01 Foundation of Stone; RE-02 Royal Sculptor | Manual nested terrain, exact terrain semantics, persistence, history and basic top-down cliff/height rendering; empty affected physical ground only. |
| I-B | Royal Relief | Enable 0.73.0 in the standard build after [Batch I admission](https://github.com/Onyxiadust/Mappo/actions/runs/49377835579). Relief by default, Cartographic and Elevation as display-only choices. Retain the empty-ground guard. |
| II | Kingdom Above | Build on flat terraces, including nested shelves and depressions. Check complete footprints and corridors, support, access, rendering and selection. Preserve replay and qualify a representative 2K city. |
| III | Royal Ascension | Explicit ramps, transitions, slopes and reconciliation of occupied terrain changes with consent and access checks. |
| IV | Royal Landscape | Waterfalls, elevated lakes, bridge support, environmental graphics and custom terrain artwork. |
| V | Mountain Kingdom | Seeded landforms and terrain-aware settlement generation. |
| VI | Grand Highland Trial | Integrated candidate, both browsers, representative 2K and owner QA. Separate release authority. |

On 14 December 2026 the owner approved the revised sequence and the next batch, Royal Relief. Batch I-B retains the Batch I limits and record grammar. Test the actual standalone in both browsers and compare against an independently closed reader. Every mode must preserve world coordinates, queries, selection and history. Keep a pre-terrain backup because older editors reject format 9.

Royal Diversity precedes terrain-dependent generation; it is still separately authorized. Manual terrain foundation may proceed independently once Group I is approved; preserve version-1 generator and avoid duplicated generation work. Generation remains outside the manual terrain batches.

# Proposed exact Batch I scope (RE-01–02)

## Batch II · Kingdom Above

Approved 14 December 2026 after the [Royal Relief qualification](https://github.com/Onyxiadust/Mappo/actions/runs/49383160655). This supersedes the interim Batch I exclusion for construction. Preserve that exclusion on terrain edits until the occupied-ground review contract in Batch III.

- RE-03A–C derive one supporting band for each physical footprint and require matching support across access relations. Accept buildings, parcels, junctions and full-width roads and paths.
- RE-03D–F reject cliff contact, including enclosed boundaries and disconnected components. Show the supporting height in selection and Review. Check the actual map in each display mode.
- RE-03G–H verify copy, move, replay and portable round trips. Keep the flat controls and distant-band 2K case. Add a connected 2,048-building town on an 80 m shelf, then construct another building, save, undo, redo and reopen.

No new stored height field, schema migration, ramp, change to occupied terrain, elevated water, bridge or generator change. Keep all work budgets and CI deadlines.

## RE-01: Foundation of Stone

The current engine has strict closed entity grammar and first-slice z=0 for point, path, area and transforms (world-structure.js), planar corridor and water law (world-geometry.js), and portable formats 1–8 with requiredDomains (world-archive.js). Do not loosen these globally. Use a new first-party world-terrain module inside the maintained engine graph, never the old historical/reference engine. Reuse exact ring/orientation/segment predicates, ordinary allocator, transaction/delta/authority and canonical writer; no second authoritative world.

### Proposed wire contract

A terrainBand native entity with ordinary immutable id, origin, area geometry (z remains 0), and closed payload {name,parentId,deltaMm}. parentId null means datum ground at 0; otherwise references a terrainBand in the same project, not inferred admin ownership or arbitrary metadata. deltaMm is a signed nonzero safe integer in millimetres; absolute elevation is the exact sum along parent chain. Bound each absolute height and signed rise to +/-100,000 m (existing coordinate envelope, 100,000,000 mm); depth at most 16 bands; no overflow, nonfinite, coercion or silent rounding. Height input accepts decimal metres with at most three fractional digits; absolute input subtracts the parent height exactly. Negative rise is supported. These are proposed new terrain-specific conservative limits, not increases to existing budgets. Band count uses existing entity cap; no uncapped auxiliary collection.

First slice one simple exterior ring per band, no holes/multipart; nested bands create terraces, including lower nested depressions. Strict containment of the entire child polygon inside its declared direct parent; parent is the immediate containing band, siblings and unrelated bands strictly disjoint (no touching, overlap, crossing, coincident boundary or implicit reparent). Reject cycles, missing/self/wrong-kind parents, inconsistent nesting, noncanonical/invalid geometry; exact geometric containment rather than bounding boxes or vertices alone. Reuse existing ring floors, vertex and coordinate limits. Surface query returns a unique deepest containing band and exact height; an edge is explicitly classified as a cliff boundary, not silently assigned to either surface. Ground outside bands is zero. Cliff height is signed child-minus-parent, with visible magnitude; no slope or 3D occupancy claim. Geometry queries and every candidate/edge visit charged on existing work meters; indexes only conservative candidate selection and not an admission authority.

Preferred Schema 12 additive extension: introduce required domain mappo.terrain/1 and proposed portable format 9 when terrain exists, with all old visual domains and their exact checks retained. Terrain-free documents continue using the same formats 1–8 and same canonical ordering/bytes with timestamps/workspace fixed. Removing final terrain returns to the minimum existing supported envelope for the remaining actual domains. Format 9 must require actual terrain and matching required domain; reject hidden terrain, empty declaration, unknown version, malformed parent/height, missing/duplicate or incorrectly ordered domains, and old format with terrain. Older builds reject terrain archives without altering the open city. No schema 11 or older migration; if the additive approach cannot preserve strict existing schema/fixtures, stop and propose Schema 13 separately. Do not emit actual format 9 or change the production version in RE-01 detached proof; RE-02 integration is conditional on proving the wire contract.

Propose API 0.73.0 for mounted RE-02, subject to verified current version and contract review. Add capability discovery for terrain, bounded read-only surface query (x,y; result surface kind, band ID or null, heightMm and boundary witnesses), strict terrain-create, terrain-height, terrain-reshape, terrain-transform, terrain-copy, terrain-retire intents through existing edit.preview/apply/cancel. Normalized intent explicitly names parent or target, proposed polygon/height, transform and mode; UI metres normalized to integer mm before request. Exact schemas, diagnostics, manifest, reference, changelog and executable examples accompany capability, no parallel API or promise conversion. Unknown properties and invalid inputs refuse. Existing methods and capabilities keep meaning.

### RE-01 exit

Detached model, independent exhaustive containment/surface oracle on bounded fixtures, exact wire/round-trip proofs, hierarchy and invalid input tests. No mounted feature, generated elevation or activation until RE-02 passes admission. Check current engine inventory, build bindings, archive/recovery/history canonicalization and local/scoped validation assumptions before integration.

## RE-02: Royal Sculptor

Terrain panel and map gestures reuse existing polygon drawing and selection tools. Draw -> select parent or ground -> click outline points -> enter signed rise or absolute height -> E Review -> inspect effects/height -> E Apply; Escape Cancel; Backspace removes last point; preserve draft on refused Review. Inspector shows parent, relative height, absolute height, descendant count and cliff magnitude; selection filtering and simple distinct fill, outline and contour/height labels, including depressions. Basic rendering is mandatory here; artistic textures, snow, shadows and special modes remain RE-07.

Manual create, height edit, move (including Q drag/numeric), rotate, resize, polygon reshape, leaf copy and leaf delete. Transform selected band and its descendants together for move/rotate/positive scale, preserving relative heights. Reshape affects only target outline and refuses if any child no longer fits. Height edit changes descendants' absolute heights by inherited difference, does not change their relative rise; Review names every affected band and validates all absolute limits. No implicit reparent, merging, overlap repair, auto-retirement or automatic demolition. Copy a leaf with fresh ID, explicitly choose a valid separate destination/parent; parent-copy with descendants and parent retirement deferred rather than silently copying/deleting only part. A parent may be removed only after explicit child retirement. All actual band changes require existing authority/locks, exact revision-bound Review/effect consent, independent reconstruction and final admission; allocation monotonicity and history unchanged. Stale, forged, partial-consent, locked descendant, work exhaustion or Cancel cannot alter accepted project or history. Preserve pending draft/replace safeguards.

### Interim occupancy rule (critical)

Do not ship a terrain feature that the unchanged planar engine can invalidate. In Batch I, physical bands may be created/changed only on empty affected physical ground. Existing buildings, parcels, junctions, full-width road/access corridors, water bodies and bridge decks remain on datum ground, outside any band footprint/cliff. Terrain creation under an occupied object, moving/creating/copying a physical object into a band, crossing a band boundary, or importing an unsupported occupied terrain document must refuse atomically with a terrain-support diagnostic. Validate whole physical footprint/corridor, not centroid; conservatively fail closed for unsupported entity operations. Administrative regions/settlements may overlay terrain without implying support; nonphysical art not claimed terrain-conforming, no asset definition itself is a physical footprint; placed decorative buildings are. No hidden raising/teleporting or loss of authored content. Generation replacement remains normal protected replacement, not generation on terrain.

Enforce interim rule at actual full-world admission and independently at Apply and replay/Open/Restore, across every relevant physical path including scoped fast paths; no UI-only or new terrain-intent-only guard. Use existing validated current engine paths with unchanged behavior for terrain-free worlds; terrain-bearing candidate shortcuts must prove invariant or take metered full check/refuse. Inventory all new domain consumers (facts, picking, rendering, policies, history, archive writer, recovery, API and public examples). If coverage or resource bounds cannot be guaranteed, keep RE-02 detached and report missing gate, not production activation. This restriction expires only when RE-03–05 qualify support and reconciliation. No claim buildings can inhabit plateaus in Batch I.

## Acceptance matrix

| ID | Exact witness |
| --- | --- |
| EL01 | Flat native fixture, all previously admitted archive/domain versions: unchanged project, stable canonical bytes with fixed timestamp/workspace, no synthetic datum record, generator-v1 reference unchanged. |
| EL02 | Draw +25 m root, +35 m child, -20 m grandchild; query exterior, each surface, cliff edge: 0/25/60/40 m and explicit edge classification. Absolute entry 60 m on 25 m parent normalizes to +35 m. |
| EL03 | Separate depression -10 m, nested +5 m rise, exact negative/zero absolute levels; precision ±0.001 m, invalid 4th decimal, NaN/Infinity, zero delta, beyond height bounds refused. |
| EL04 | Five nested bands and exact depth16/overdepth17; cycle, dangling/wrong-kind parent, self, false immediate parent, coincident/touching/partially overlapping siblings, child escaping a concave parent, invalid ring, nonfinite coordinates refuse. Exhaustive independent query parity; no centroid-only shortcut. |
| EL05 | Actual pointer draw, inspector height edit, Review/Cancel, apply, Q move, rotate/resize, vertex reshape, copy leaf and delete leaf; parent with child retirement/copy refuses; parent transform preserves subtree and height edit propagates exact heights. |
| EL06 | Review/Apply consent, stale/forged/duplicate request, locked descendant, unauthorized policy, exact accepted project/history before refusal, fresh valid edit after refusal. |
| EL07 | Terrain on existing building/parcel/junction/full-width road/path/water/bridge refuses; opposite order placement/move/copy/import likewise; crossing/edge touches and unrelated distant control. Exercise public API and mounted paths and actual replay, scoped/full checker parity. |
| EL08 | Canonical format9 Save/Open and cross-browser exchange; parent IDs, heights, policies, geometry, allocation and visual domains survive; terrain-free outputs unchanged; old reader rejects new format, missing/mismatched/unknown domains refuse without replacement. |
| EL09 | Undo/Redo after height change, subtree transform, leaf copy and retirement; monotone allocation and exact replay; cancellation and dirty/pending-draft replacement protect work; recovery opts in at unchanged bounds. |
| EL10 | Real Firefox and Chromium offline file, terrain filter/height inspector, hit tests, pan/zoom/Fit, basic contours/cliffs and depression labels; compare same-browser render semantics; existing flat render witnesses retained. |
| EL11 | Entity/vertex/archive/history and work boundaries, deterministic exhaustion and atomic refusal; stress empty terrain hierarchy and separate representative 2,048-building flat reference with distant empty band (not claim occupied 2K). Record actual counts and work, no fabricated admission or timing claim. |
| EL12 | Build reproducibility, current Royal F source/inventory identity, every prior test retained, actual same-head native aggregate and Sentinel; no historical reference re-baselining. |

## Limits, execution, rollback

Preserve current entity 9,216, relation 10,240, coordinates +/-100 km, vertices 128/ring, 16 rings, 8 polygons, existing floors 0.01 m and 0.0001 m², Review 2M, Apply/replay 4M, preparation 6M, search subleases unchanged, history 32 entries/16 MiB, archive 20 MiB/depth64/1.2M values/token4096, recovery and artwork limits. No per-band meter reset, hidden work, bypass, CI policy/count/deadline change or paid runners. Use existing normal local focused tests and complete native qualification marker for integrated format/history/geometry changes; actual browser work on GitHub Actions, both engines, retain all former witnesses. Inspect exact routing when applicable. No Grand, merge, release, production or deployment. If a necessary compatibility or safety choice exceeds approved scope, stop the affected integration and return evidence. Revert integrated change as one reviewable unit; new terrain files may not open on old rollback, so advise retaining pre-terrain exports and never silently strip terrain. No migration of older schemas.

## Entry points (inspect, not an exhaustive change list)

src/native/engine/world-structure.js, world-geometry.js, world-primitives.js, world-land.js, world-transaction-delta.js, world-authority.js, world-archive.js, preview-host.js; new world-terrain.js in maintained graph; src/native/public-api.js, version.js, preview-app.js, preview-tools.js, preview-vertices.js, preview-scene.js, preview-renderer.js; native-playable build graph/inventory, current-engine tests, archive/history/authority and mounted witnesses; docs/api and handbook. Preserve historical immutable engine graphs and manifests. Exact paths depend on bounded dependency census.

**Original approval request (approved):** RE-01 and RE-02 as written, including proposed terrain domain/format, mm semantics, initial depth, temporary empty-ground guard and exact tests. No code, runtime, build, API, format or workflow change by this documentation commit. Group II is separately authorized after Group I qualifies.

## Batch III · Royal Ascension

Approved 14 December 2026. Under E12 the owner authorized format 10 and `mappo.ramps/1` only for cities with ramps, preserving formats 1–9 otherwise. Road classes `ramp` and `footRamp` reuse junctions and editable road bends. The initial design limits road grade to 25% and foot grade to 50% over plan length. Require one adjacent-level crossing per connection. See [API 0.74.0](../../api/0.74.0/reference.md).

Review a height change or a translation to move a band with its descendants, buildings, parcels, junctions, roads and access paths. Check every affected record before Apply. If one ramp endpoint moves, its bends and opposite endpoint stay fixed. The edit fails if the resulting climb or access is invalid. Occupied terrain cannot be rotated, resized, reshaped or deleted. Water on terraces remains outside this batch.

## Batch IV · Royal Landscape

Approved 14 December 2026. Derive waterfall crests and drop heights from river banks and terrain. Use the existing water, bridge and ground artwork contracts. Keep separate bridge clearance, full corridor validation, permission checks, consent, undo and replay. No new stored field, domain or format. A previous build can refuse a newly admitted combination of water and terrain. [Editing guide](../../guides/native-editor.md#mountain-water-and-terrain-artwork). Generation remains Batch V.
