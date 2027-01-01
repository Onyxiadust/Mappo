# Royal Topography

## Condensed constitution

Approved December 15, 2026. These ten principles guide the campaign.

1. Landscape shapes development. The player has final authority.
2. Establish terrain before placing settlement centers, routes, lots and structures.
3. Protect authored terrain by default.
4. Preserve flat worlds and their generation behavior.
5. Survey land, access and capacity before promising population or density. Explain shortfalls.
6. Ascend by legal ramps and switchbacks.
7. Respect elevation and downhill flow when routing water.
8. Fit settlements, parcels, buildings and estates to their supporting land.
9. Make generation transactional and reproducible.
10. Validate results with the native engine and preserve schema compatibility.

## RT-01 · The Surveyors

Survey a bounded window of an admitted project. Candidate squares are closed, including their boundaries. A rim touching or enclosed by a square excludes it. Use absolute native elevation on the remaining squares. Spatially index features into overlapping grid cells, then apply exact native polygon and corridor tests. Count a cell once in priority order of rim, water, physical occupation and clear land. Administrative boundaries do not consume space. Charge one shared structure meter and return no partial result on exhaustion.

Four-way adjacency on the same support defines patches. Distance to rim and water is in grid steps. A road approach travels over clear squares to a dry road square on the same support. Isolation means no such approach within this window. Commercial potential uses up to two steps to roads. Elevated rim neighbors flag potential defensive locations. Rim and water neighbors flag constraints. Passes are one-cell gaps between opposite obstacles with both ends open. Straight ramp estimates check adjacent supports, one or two unobstructed rim cells and 25% road or 50% foot grades. Full corridor validation belongs to routing.

Requested sites divided by clear squares estimates development pressure. This is a one-site-per-square scenario. Population depends on future housing assumptions. The survey never assigns residents or validates a development plan. It changes no generation recipe, archive, history or API version.

## RT-02 · The Mountain Makers

Approved December 15, 2026. The terrain-only branch of Generation Studio builds a new world before settlement planning. A seeded spine and asymmetric flanks form the base. Each child contracts within its parent, retaining interior contour knots. A range splits the second shelf into disjoint summit branches. A ridge keeps one long crest. A plateau preserves a broad top.

The native archive writer and an isolated editor validate the preview. RT-01 surveys a 20 × 20 window scaled to the formation. Only the exact accepted bytes pass through normal map replacement. There is no automatic overlay on an existing city. Generated terrain remains ordinary editable format 9 terrain. A separate mountain preset v1 reproduces geometry across fresh map IDs. Existing town recipes, API contracts and generation remain unchanged.

## RT-03 · The Shattered Earth

Approved December 15, 2026. Valleys, ravines and canyons descend along a winding centerline. Common stations preserve strict containment between the two flanks. Basins and depressions descend around shared radial samples. Mesas rise on angular rims with broad crowns. Generated cuts deepen in color with each step. Existing hand-drawn relief remains unchanged.

Only these six forms use mountain preset v2. Interior controls the final width at shared stations or along the rays, between 15 and 80 percent. The positive step magnitude becomes a negative terrain delta for descending forms. Native format 9 still carries the editable result. The survey counts whole squares on the relevant side of ground level. No water, route, building or settlement is generated.

## RT-04 · The Natural Order

Approved December 15, 2026. Four seeded drainage layouts combine terraced highlands or a sunken basin with enclosing ridges or coastal headlands. Water presets use v3. Keep the v1 and v2 geometry paths and native format 9 unchanged.

The river course starts at the spring lake or enters at the map edge. A straight sector through the nested rims keeps both banks away from vertices. Only the free reach bends. Use native river banks, check downstream heights, admit the complete archive in an isolated editor and verify each derived waterfall and total descent before enabling replacement. Fit the lake inside a single level. Keep ocean geometry outside terrain and reserve ground between the sea and headlands. Royal Waters owns water edits and bridges. The generator adds no roads, bridges or settlements.

## RT-05 · The Mountain Pass

Approved December 15, 2026. Optional v4 terrain presets extend each previous formation with travel mode, journey and maximum grade. Keep earlier terrain recipes unchanged. Take a fresh generated project through the route planner before archive admission. Existing maps and dry or wet terrain stay intact until the user accepts.

A climb reaches one deepest terrace. A pass joins opposite flanks via a dry crossing on the top or floor. Mountain ranges use the shared saddle below the summit branches. The search samples normal crossings and contour traverses, connects adjacent ramps with flat roads, and ranks choices by length, bends, switchback direction and position. A bounded search may miss viable routes. Refuse the preview when no complete candidate qualifies. Never relax the selected grade or automatically flatten terrain.

Run native full-width corridor checks and geometry validation, then encode and reopen the actual archive and survey the result. Roads, foot ramps and landing junctions are ordinary editable records in map format 10. Water remains an obstacle. This stage does not place bridges, settlements or buildings.

## RT-06 · The High Ground

Approved December 15, 2026. A v5 terrain recipe adds a siting preference and a requested area in 10 m squares to the RT-05 route. Rank road frontage, usable area, elevation, water and proximity to the center. Favor separate levels in distributed mode. Route and terrain generation remain independent of settlement scoring.

Survey a 200 m window on the longest segment of each ordinary approach. Require the first clear square to share an edge with a dry, rim-free square touched by that approach. Grow connected, single-level districts without crossing water, roads or rims. Reserve up to six districts of at most forty squares, recording unmet demand. This bounded estimate does not establish building access or exhaustive capacity.

Create one multipart native settlement and owned conceptual regions. The first component is the central district. Numbered points and suggested roles are derived preview information. Preserve the native archive gate and format 10. Defer individual lots and buildings to RT-07.

## RT-07 · The Terraces

Approved December 15, 2026. Optional terrain preset v6 extends v5 with a lot preference and requested home count. Keep all previous recipes, routes, district boundaries and the native map format unchanged. Generate inside fresh previews only.

Clip frontage strips to the entire contour of one dry district, including concave edges. Reserve space between each lot and the district edge. Align buildings with ordinary level segments, including foot approaches. Keep entrances perpendicular to their connected segment. Reject ramps, crossed rims, water, obstructed approaches and overlap. Allocate across districts in rounds. District ownership uses native administrative relations. Building containment in a parcel is spatial.

Run strict native connectivity and physical validation and reopen the archive before offering replacement. Explain a shortfall and refuse an empty result. The bounded search does not guarantee maximum packing or add new roads. Densities and the 60-home target are local generator controls, independent of city limits.

## RT-08 · The Hill Lords

Approved December 15, 2026. Terrain preset v7 extends v6 with estate type and count. Reserve 1–6 of the total requested properties for estate attempts. Keep the original terrain, route, districts and native format 10. Rank dry frontage by area, access distance and suitability. Favor elevation for keeps and proximity to water for trading halls. Try distinct levels before sharing them.

One road-facing main structure and two or three detached wings occupy a single parcel. Main buildings require their own connected entrance. Auxiliary buildings remain decorative with no ports, driveways or generated labels. Each has its own transform. Enclosed courts use native holes. Preserve strict connectivity and native admission, report shortages separately and leave the existing home-only path unchanged.

### RT-09 · The King’s Domain

Use the open native project as the source. Plan in a detached copy, keep existing geography and roads, and validate by encoding and opening the complete result. Survey up to 16 ordinary public roads per plan, optionally within 90 m of a site. Treat unselected regions and up to twelve additional rectangular reserves as occupied. Allow one separate dry starter street. Refuse locked or denied regions and refuse selective demolition of authored, protected or shared holdings. Keep comparison, copy download and replacement consent separate. Native map format and mountain recipes are unchanged. Independent recipe controls remain deferred to RT-10.

### RT-10 · The Landscape Charter

Mountain preset 8 wraps the existing baseVersion 1–7 fields with waterSeed, civilizationSeed and three boolean locks. The original seed controls terrain, including coastlines shared with cliffs. Water varies the free channel while keeping its supported ends. Civilization varies frontage scores, estate selection and building details. Route geometry depends on elevation and water. A failed reroll may require another seed or less demanding settings. Keep locks as seed controls, separate from RT-09 land protections. Reproduce geometry with fresh archive identities. Use the native preview and consent path for the editor and API. No schema, map format or town preset changes.
