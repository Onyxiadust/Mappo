# Royal Estates development ledger

RR08 baseline d872b45e. IX-A was developed locally. The owner then requested a return to GitHub for development and qualification.

## IX-A · The Royal Surveyors

Approved December 15, 2026 Pacific. Derive a property from one existing parcel. Exact polygon containment checks respect holes, disconnected parts and rotated buildings. A building belongs only when exactly one parcel fully contains it. The selection contains no unrelated roads, paths, regions or buildings crossing the boundary. Ordinary group editing retains its consent and repair checks.

Rank buildings by presence of bound access, then descending footprint area and stable ID. The first is principal. Others under 30% of the principal area are auxiliary, the rest secondary. This is a derived interpretation of the current map. There are no persistent role overrides or extra ownership records.

Use the final leg of the main approach to orient the front quarter, middle side yards and rear 35% of the parcel depth. Without an approach leave the area unoriented. Sample full cells of at least half a metre across on a grid of at most 64 by 64. Exclude water, corridors, parcel boundaries and a half metre around building footprints. Estimate contiguous space with the largest axis-aligned clear square. These are conservative ground-plan estimates and do not evaluate grade, underground services or structural suitability.

Below 12 m² clear or 2 m clear span, report Constrained. Otherwise classify by total land area using thresholds of 150, 350, 750, 1500 and 4000 m² for Small, Standard, Spacious, Estate, Compound and Exceptional. Treat these as provisional guide values.

New actions include Survey property, individual member selection and whole property selection. Generation, physical relationships, presets, saves and rendering stay unchanged. Local regression coverage includes ownership, holes, boundary conflicts, water, mixed roles, archive replay, translation, undo and redo. Run the quarters and wards checks described in the Royal Realism ledger. The hosted Chromium and Firefox checks exercise the survey and property selection against the standalone build.

## Proposed sequence after IX-K

Royal Topography RT-01 through RT-09 precedes IX-L The Master Roofers. The Royal Exhibition moves to IX-T. These are proposals.

## IX-B · The Master Masons

Approved December 15, 2026 Pacific. Preset v11 under RR23 stores the opt-in preference, complexity and variety. Reuse the existing inset and the actual door frame after lot fitting and alignment. Keep matching community outlines, civic sites, fixed forms, allocation weights and installed stamps.

Compose contiguous street-to-rear bands of bays. Vary each bay using the building seed, reserve a minimum span, mirror the composition and align the front wall around the entrance. Cancel shared edges and trace the exposed walls. Remove straight intermediate nodes. Enclosed courts become oppositely wound holes. Chamfered pavilions and angled rear walls use clipped corners. Final rounded vertices must clear the parcel inset. Small envelopes fall back to an L or a simple hall. Preview metadata gives the actual family and door for navigation. Roof geometry is deferred to IX-C.

Run the Royal Realism matrix with `masons` and `bays`, including the large cases. Compare `quarters` and `wards` with RR08. Check every family and all 64 option sets in the public API suite. Exercise preview navigation, download, v10 restoration, reload and application in both browser engines.

## IX-C · The Royal Rooftops

Approved December 15, 2026 Pacific. Use the same display pass for the accepted scene, Generation Studio and PNG output. Preserve imported imagery, explicit flat profiles and physical geometry. No map, preset, API or editor history change.

Align the working frame with a long wall. For convex plans, intersect the supporting slope planes. For concave plans and holes, split occupied space into trapezoids and select the nearest wall surface from the segment planes and end caps. The resulting piecewise planar distance field is an approximation on irregular walls. Opposing gradients distinguish valleys, hips and level ridges. Group matching slopes before drawing. Keep the even-odd clip on every physical ring. Beyond 48 boundary vertices per part, or on unstable or excessive subdivision, use a clipped two-plane gable. Gabled requests retain hips on angled plans. Auto favors gables on long rectangles and hips elsewhere.

Reuse geometry on immutable plan objects and compare exact coordinates before sharing across replacement plans. Keep at most 4,096 weak cross-plan references. Recompute after vertex, position, rotation or hole changes. Earlier quality thresholds and navigation simplification stay active.

Run the IX-C workbench cases for all eighteen IX-B families in both profiles, projected area, hole exclusion, seams, multipart edits and fallback. The RCV-06 browser probe additionally compares actual wing pixels in Flat and Auto while retaining imagery, holes, physical, pan, history and export checks.

## IX-D · The Royal Roofers

Approved December 15, 2026 Pacific. Use the shared artistic building pass for the editor, Generation Studio and PNG drawing. Keep physical mode, imported artwork and explicit flat fills unchanged. Reuse existing materials, profile and lighting settings. No new preset, archive, API or selectable entity.

At five screen pixels per metre, draw cap and gutter lines and fit at most one chimney and one dormer per polygon. Require a convex slope patch with at least 16 cm clearance around the footprint. Skip fittings on the simplified fallback. Light and cast local shadows using existing options. At seven pixels per metre add slope-aligned courses. At ten add reflected lips and seeded wear. Limit course work to 3,600 cells per building and coarsen or omit oversized passes. Placement uses building identity and geometry, independent of camera position.

Check rotated gables, narrow strips, fallback, seed repeatability, budget, flat profiles and imagery in the workbench. The hosted RCV-06 probe checks actual pixels within the L-shaped wing on both engines for all four materials.

## IX-E · The Household

Approved December 15, 2026 Pacific. Generator 3 preset v12 reserves the requested principal count before trying a second functional building on eligible lots. Skip civic sites and placed stamps. Use the building seed for candidate sampling and priority. Automatic selection favors workshops near artisans, sheds in commercial districts, stables and cottages on larger estates. The preference is explicit for other runs.

Fit a detached rectangle in a convex side yard. Leave at least 65 cm to the property edge and 1.5 m between buildings (2 m for a cottage). Refit the principal within the remaining frontage. Keep at least 30 m² of occupied principal area and 1.4 times the detached area. Accept only the completed pair. Both independently bound public pedestrian paths meet at the original driveway and terminate at the same road station. The routes share coordinates. Editing one route does not move its neighbour. No path junction or new relationship type is implied.

Survey membership and principal rank remain derived. Labels use the existing optional map capability. Preview reports expose kind, addresses and the capacity stop. A garage or cottage has no economic or occupancy simulation. No change to map schema or existing preset versions.

Run the Household public API and Studio checks. For the independent road and ownership matrix run scripts/development/royal-highways.mjs with an empty first argument or large, then household. Check single parcel containment, functional paths to the road graph and principal ranking.

### IX-E amendment · Optional access

The owner requested optional auxiliary access. Newly enabled households use preset v13 with driveway set to false. Keep the main building served. Detached buildings remain independent native buildings with empty ports and admin ownership. Skip driveway clearance and reserve one entity and one relationship per addition. The parcel inset and building separation still apply. Explicitly enabling access restores the v12 route and recipe. Existing maps and recipes retain their saved behavior. Check both recipes, survey membership, preset reload and reset.

## IX-F · The Inner Court

Approved December 15, 2026 Pacific. Draw the residence back along its original street approach. Arrange two opposing wings for a U or two along one side for an L. Enclosed courts add a gate lodge and a store facing inward around a 2.6 m opening. Fit the gate and house together at different setbacks. Respect the convex parcel inset of 0.66 m, reserve at least 4 by 5 m between buildings for an open yard including circulation and keep at least 1.55 m between structures. The principal has at least 30 m² and 1.4 times the area of the largest auxiliary. Keep placed stamps and civic sites intact.

Reserve capacity for the complete group before changing the principal. Fall back to IX-E pairs or a single if the lot or capacity is insufficient. Reuse the existing road terminal. Auxiliary buildings have no ports or paths unless requested. Connected wings face the central space and their branches overlap the approach to the street. Every path remains independently bound. No new map schema, economic role, navigation simulation or API method.

Verify all layouts with and without paths, parcel ownership, actual world geometry, free space, capacity, save and reset, survey membership, Studio layout navigation and preset restoration. Recheck earlier Household versions.

## IX-G · The Guilds

Approved December 15, 2026 Pacific. A seeded district mix or an explicit trade chooses a principal, working wing and companion. Each trade has its own dimensions, clearances, layout preferences and automatic masonry choices. Retain a fixed masonry preference. Fit a court when requested, then a pair, otherwise keep the original home. Only successful estates receive labels and a preview record. Preserve the existing capacity, street access, ownership, pitched roof and survey rules.

Verify the six types, automatic mix, pairs, optional paths and labels, v15 validation, preview, apply, reset, preset import and navigation. These are editable architectural uses without economic simulation or new map records.

## IX-H · The Growing Estate

Approved December 15, 2026 Pacific. After a pair or court fits, attempt seeded rear extensions to the house, working wing and companion. A pair can grow another bay on the house. Each phase respects the parcel inset, existing approach, separation and principal size. Only unconnected paired auxiliaries may turn slightly after clearance checks. Keep original gate buildings. Show actual added area in the preview. The final polygon uses the normal editable building and roof system. No economy, clock or new map schema.

Check measured area against each phase, previous additions, parcel containment, access, pitched roofs, replay and preset import. Omit the five owner-selected labels on generation across recipes. Old saved maps keep their labels.

## IX-I · The Architectural Charter

Approved December 15, 2026 Pacific. Save district preferences independently or in preset v17. Sample a preferred family before automatic design, respect fixed forms, and let wealth scale building bulk and height. Keep landmarks and placed stamps separate. District share applies with Household and district trades with Guilds. Preserve optional paths and stage controls.

Assign Canvas roof settings to whole properties according to district ownership. District hulls overlap, so geographic roof overrides alone are ambiguous. Reserve civic appearance and scatter, then up to 70% of remaining capacity for principal roof records before adding auxiliaries. Interleave districts when assigning complete groups. Report properties left with default roofs. Check native round trips, replay, malformed settings, browser import and district navigation.

## IX-J · The Great Expansion

Generation preset v18 opts into a roof and binding per building, paid from its unique building slot. All other appearance costs and the existing archive, entity, relationship, work and history limits still apply. New charter recipes opt in by default. Version 17 retains its allocation order. On wide enclosed lots, each front wing can split into a small store and a lodge or shed with a gap between. Narrower plots retain the smaller plans. Auxiliary access remains optional.

On the seed 77 Crownreach recipe at 2,048 main buildings, v17 produced 597 outbuildings and 695 styled roofs. Version 18 produced 1,923 outbuildings and 3,971 styled roofs. Of 615 courts, 118 held six or seven buildings. This is a generation and archive test. Apply exceeded the work limit in the largest city. The editing witness uses 1,536 main buildings plus 1,308 outbuildings and exercises a move, Apply, Undo, Redo, save and reopen.

## IX-K · The Royal Engineers

Crownreach Max reproduces the IX-J failure with 3,971 buildings, 9,151 entities and 10,120 relationships. Use the standard coordinated move with clearance and reconstruction off. A 0.1 m eastward move of an outbuilding previously exhausted Apply. Check the same move on both principal buildings and outbuildings near both ends of the roster.

On large roofed maps the revision preparation builds a private history base. Review computes the changed chunks. Apply independently rebuilds the edit, checks both complete canonical byte streams against the private manifests, admits the combined archive and publishes history atomically. Identical frozen roof state counts once while retained. Full replay checks remain in force. Limits remain 6 million units for preparation, 2 million for Review, 4 million for Apply or replay, 32 history entries and 16 MiB of encoded history.

The repeat trial moved six distinct buildings on seed 77, undid all six changes, redid all six and saved and reopened the result. The history occupied 13,194,401 encoded bytes in that trial. This is a specific workload. Clearance, reconstruction, group edits and other city layouts can still reach their limits.
