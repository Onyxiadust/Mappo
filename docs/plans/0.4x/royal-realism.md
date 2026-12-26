# Royal Realism

Ratified December 14, 2026 Pacific. The owner approved RR01–RR25 and Batch I only. The [Royal Survey](../../development/reports/royal-survey.md) freezes the [Great Census](../../development/reports/royal-census.md) reference on draft #165.

## Constitution

| Decision | Approved principle |
|---|---|
| RR01 | Keep Classic generation available indefinitely. |
| RR02 | Preserve Royal Diversity generation for reproducible recipes. |
| RR03 | Version the new realism generator separately. |
| RR04 | Preserve Schema 12 and existing map saves. |
| RR05 | Maintain deterministic seed-based generation. |
| RR06 | Every functional building must retain valid access. |
| RR07 | Cul-de-sacs remain legal. |
| RR08 | Give irregularity a geographic or architectural justification. |
| RR09 | Make road hierarchy and purpose recognizable. |
| RR10 | Buildings respond to their streets and parcels. |
| RR11 | Districts influence the physical settlement. |
| RR12 | Permit naturally irregular settlement boundaries. |
| RR13 | Give empty land an identifiable purpose where practical. |
| RR14 | Retain complete manual editing authority for users. |
| RR15 | Allow independent realism adjustments where dependencies permit. |
| RR16 | Support planned and unplanned styles. |
| RR17 | Preserve single-file offline distribution. |
| RR18 | Preserve computation and safety limits unless separately approved. |
| RR19 | Require visual and numerical qualification. |
| RR20 | Avoid continuous or mandatory historical simulation. |
| RR21 | Prepare for future elevation and water integration. |
| RR22 | Preserve user assets, stamps and generation packs. |
| RR23 | Require explicit owner approval for persistence changes. |
| RR24 | Require separate approval for each implementation batch. |
| RR25 | Let users deliberately depart from conventional realism in fantasy settlements. |

## Sequence

| Batch | Work | Scope |
|---|---|---|
| I · The Royal Survey | RR-01–05 | Freeze references, geographic and architectural measurements, visual comparisons and budgets |
| II · The Heart of the Realm | RR-06–10 | Anchors, spatial influence, density falloff, competing centers and user placement |
| III · The King's Highways | RR-11–16 | Regional approaches and primary routes |
| IV · The Forgotten Streets | RR-17–22 | Local circulation, alleys and road ends |
| V · The Organic Frontier | RR-23–27 | Perimeters, gaps, clusters and drawn limits |
| VI · The Landholders | RR-28–34 | Frontage, subdivision and property relationships |
| VII · The Master Builders | RR-35–41 | Placement, setbacks and architectural variation |
| VIII · The Living Quarters | RR-42–47 | Physical district identity and transitions |
| IX · [The Royal Estates](royal-estates.md) | IX-A–K | Property composition and architecture |
| X · The Common Lands | RR-48–53 | Public space and landscape |
| XI · The Weight of Ages | RR-54–59 | Static development layers |
| XII · The Royal Cartographer | RR-60–66 | Controls, presets, API and documentation |
| XIII · The Second Great Census | RR-67–75 | Integrated performance, visual and numerical comparisons |

The proposed styles, improvement percentages, future recipe format and future generator activation are still open. The survey does not grant approval for them.

## Batch II · The Heart of the Realm

Owner approved RR-06 through RR-10 on December 14, 2026 Pacific and separately approved generation preset version 4 for active generator 3 anchors under RR23. This supersedes the initial Batch I scope above. [Studio guide](../../guides/native-editor.md) · [Preset fields](../../api/0.75.0/reference.md)

- RR-06 introduces market, crossroads, village green, religious, administrative and castle centers. Matching selected landmarks prefer the first relevant center. Actual landmark selection stays independent.
- RR-07 uses existing legal street sites, street width and junction degree. A requested pin takes precedence over an automatic origin. Each center occupies a distinct protected site.
- RR-08 ranks sites by distance or distance from a preferred ring, with deterministic scatter and growth direction. Green and castle sites favor a clear inner precinct. Actual availability, open-site settings and the requested building total constrain the result.
- RR-09 assigns each site to its lowest-cost center. Influence scales the cost. Reserve open sites proportionally among catchments using largest remainders and stable ties. This avoids charging the whole town's vacancy allowance to one center. Counts represent buildings, not residents.
- RR-10 provides explicit placement, Auto, strength, type, count and numbered preview guides. Requested positions are relative to the candidate frontage bounds, so changing the street plan can shift the snapped location. No generation state enters native map saves.

The street graph still comes from the selected layout. Crossroads favors existing intersections and does not construct new ones. Batch III requires separate approval.

### Reproduction

Run `node scripts/development/royal-hearts.mjs` for all six types, seven layouts, shared pin locations, size boundaries, shaped towns and a community pack. Add `large` for seven 2,048-building cases and `legacy` for the 288-map Royal Survey. Repeat with `node --import ./scripts/development/native-current-tests.mjs` and compare the ordered outputs. The previous survey's standalone HTML checksum applies to its frozen revision only.

The public API regression covers invalid input, competition, exact consent, reroll, shuffle and reset. The offline Chromium and Firefox journey uses Studio to pin a castle, download the preset, remove the pin, disable anchors, reload the file and compare the applied map with the API preview and reset.

## Batch III · The King's Highways

Approved December 14, 2026 Pacific. RR23 authorizes [generator 3 preset v5](../../api/0.75.0/reference.md) for highways only. The [Studio guide](../../guides/native-editor.md) covers the control sequence. Batch IV remains separate.

- RR-11 adds zero to four ordinary approach roads at extremal junctions. Ties favor lower degree, then proximity to the axis. Natural approaches start at 56 m and constrained approaches at 32 m. The existing bounded second spacing pass can scale the entire layout. Approaches stay clear of development.
- RR-12 connects the first center street to every other center street and approach. All endpoints are existing network junctions or new terminal junctions. No claim of regional routing beyond the generated town.
- RR-13 keeps incoming direction in each shortest-path state. A stable heap orders equal costs by insertion order. The first street is shared by every route. The union defines the primary network.
- RR-14 reserves eight-meter clearance before placing sites. Promote primary streets to the main width, cap other streets at local width and retain civic frontage requirements. Apply independent parcel, access, geometry and archive validation.
- RR-15 adds a turn cost to length in millimeters. Each turn and internal bend contributes the alignment weight times the rounded value of 1,000 × (1 − cosine). Approach bends ease incoming headings toward the cardinal direction while bounding lateral displacement. Routing reuses legal intersections. It can select a longer route to reduce sharp turns.
- RR-16 compares each displayed road against archived geometry, checks continuity and center frontage, verifies exit bearing, terminal degree, boundary placement, width and building access. The mounted browser journey checks controls, preview visibility, v5 download, downgrade to v4, reload, application and reset.

Run `node scripts/development/royal-highways.mjs` and repeat with the `large` argument for 2,048 buildings. Run both again with `--import ./scripts/development/native-current-tests.mjs` before the script name. Compare the resulting JSON lines. Use `royal-hearts.mjs` with its default, large and legacy modes for v4 and Royal Survey controls. No schema or map archive changes.

## Batch IV · The Forgotten Streets

Approved December 14, 2026 Pacific, including RR23 preset v6 only with Forgotten Streets enabled. The independent highway option remains available.

- RR-17 uses frontage demand from homes, open sites and civic spaces. Preserve centers and primary routes.
- RR-18 joins components using spare streets ranked by adjacent demand per meter, with stable source order for ties.
- RR-19 narrows lightly served streets to alleys and offers 1.5 m public walking links on optional cycles. These are ordinary editable roads.
- RR-20 peels vacant terminal branches. For occupied local ends, keep 14 m past the last site and 20 m on the outer segment when trimming. Rebase start-side access stations while preserving world-space frontage.
- RR-21 retains a selectable share of remaining redundant links between surviving nodes. Required streets may themselves form loops. No cul-de-sac ban.
- RR-22 validates the archived graph, access chains, unchanged primary geometry and frontage, and connectivity with all optional links excluded. The original structure meter and native admission still apply.

Run `node scripts/development/royal-highways.mjs "" streets` and `node scripts/development/royal-highways.mjs "" local`. Replace the empty argument with `large` for the 2,048-building cases. Omit the variant for the v5 control. The public API regression covers validation, both presets with and without highways, off switches, application and reset. The browser journey exercises highlights, controls and saved recipe reload.

## Batch V · The Organic Frontier

Approved December 14, 2026 Pacific. The owner gave standing permission under RR23 for necessary persistence changes during Royal Realism. Document the scope of each change. This batch adds v7 only for active Frontier recipes. No map changes or migrations are required. The next batch still requires approval.

- RR-23 sweeps buffered street segments along the longer axis after road refinement. Each slab covers its frontage at both ends. Outward smoothing is capped at 24 m beyond the 26 m buffer. Natural approaches remain outside at their terminal points. The ring uses at most 122 vertices.
- RR-24 groups a requested share of open frontage around the first preferred vacancy per catchment. Preserve total vacancies and never select a center or reserved cluster home.
- RR-25 reserves three to 32 nearby legal sites per outlying group. Select distant seeds in stable order, at least 55 m from centers and prior seeds. At most four groups fit within the building budget. Protect them during civic placement.
- RR-26 varies ranks using street-scale and site-scale seed draws weighted by distance to the nearest center. The center assignment and strength model remain in force.
- RR-27 preserves shaped and drawn boundaries and weighs proximity to their actual segments inside a 110 m band. The existing broad-neck and compatible-layout requirements still apply.

Run `node scripts/development/royal-highways.mjs "" frontier` and repeat with `rim` in place of `frontier` to exercise towns without highways. Replace the empty argument with `large` for the 2,048-building cases. Both variants exercise optional local streets. Verify parcel corners, archive boundary, access, open totals, outpost seeds, primary routes and approaches. The browser journey checks v7 download, v6 restoration, reload and application. The public API test covers all four combinations of road options and reset.

## Batch VI · The Landholders

Approved December 14, 2026 Pacific. Standing RR23 authorization covers v8 only for active Landholders. No changes to map saves, migration rules or budgets.

- RR-28 responds to the final road width after highway and local refinement. Preserve each station and street side.
- RR-29 subdivides occupied frontage using paired cuts. Adjacent properties on one face of a segment can share a tilted division with a clearance gap. Recompute both protected supports before accepting the tilt.
- RR-30 mixes one rear-depth draw per road side with separate draws for each rear corner. Clip competing claims, open sites, nearby street corridors and the earlier convex town perimeter.
- RR-31 checks the first occupied or reserved site on each side, within 33 m of a junction with three or more arms. A side street must face that parcel. Apply a diagonal setback and allow extra width on that end.
- RR-32 accounts for neighboring occupied sites within 46 m and proximity to a center. Quiet outskirts have room for larger claims where clearance permits.
- RR-33 provides preview measurements from the final snapped parcel, corner highlights and hover inspection. Applied parcels retain independent geometry.
- RR-34 checks archive IDs, area, frontage, building containment, parcel separation, boundary containment and road access. Compare all eight combinations of prior optional layers in the API tests. The browser scenario verifies measurements, controls, v8 download, downgrade to v7, reload and application.

Run `node scripts/development/royal-highways.mjs "" lots` for anchor-only streets and `node scripts/development/royal-highways.mjs "" holdings` with the Frontier and highways. Replace the empty argument with `large` to include 2,048-building plans. Both modes include community pack coverage in their ordinary run.

## Batch VII · The Master Builders

Approved December 15, 2026 Pacific. Under the standing RR23 authorization, preset v9 is used only for active Master Builders. All prior versions remain available. No schema or map format changes.

- RR-35 plans after subdivision and retains each lot, street station and side. Reserve landmark and stamp-request sites for the existing fitters.
- RR-36 combines district preference, final road width and seeded variation with front setback. Keep the centerline target between 5.85 and 8.65 m.
- RR-37 favors footprint families fitting the rear cross-section in mixed mode. Preserve explicit forms, allocation quotas and community choices.
- RR-38 aims toward the middle of the lot at 14 m from the road centerline. Limit turns to 0.105 radians and ignore deviations below 0.004 radians. A bent path leaves the entrance and meets the street perpendicularly.
- RR-39 groups sites by road and side in station order. Blend recesses within 32 m and avoid repeating the preceding mixed footprint where alternatives exist.
- RR-40 adjusts fitted dimensions for area, size and coverage preference. Fit inside the existing inset. Wide lots can retain more yard.
- RR-41 checks archived footprints, door and path geometry, road connections, deterministic reset, prior versions and all 16 combinations of earlier optional features. The mounted browser test exercises the overlay, v9 download, v8 restoration, reload and application.

Run `node scripts/development/royal-highways.mjs "" builders` for Landholders, Frontier and highways, and repeat with `houses` for anchors alone. Replace the empty argument with `large` for seven 2,048-building cases. Compare `holdings` and `lots` with the v8 controls.

## Batch VIII · The Living Quarters

Approved December 15, 2026 Pacific. Generation preset v10 applies only to active Living Quarters under standing RR23 permission. Existing project formats stay unchanged.

- RR-42 favors narrow merchant frontages, short setbacks, taller buildings and fuller lots.
- RR-43 gives noble estates wider claims, deeper grounds and courtyard preferences within the existing parcel limits.
- RR-44 favors irregular workshops and wings. Workshop lanes cap existing artisan-majority local streets at alley width. Protect primary routes, exits, wide streets and roads serving civic, custom district or stamp requests.
- RR-45 groups residential shapes by street side and station. Outskirts use smaller buildings with more open land.
- RR-46 blends built-in preferences after allocation, before subdivision. Weight occupied non-civic sites within 56 m by squared radius minus squared distance, doubling same-road weights. Retain each site's own vote, district assignment, explicit form and preset quotas.
- RR-47 checks all 32 feature combinations, zero character with lanes off, explicit allocations, border influence, workshop widths, connected access, download, reload, apply and reset.

Run `node scripts/development/royal-highways.mjs "" quarters` for combined features and repeat with `wards` for anchors alone. Use `large` instead of the empty argument for 2,048 buildings. Compare `builders` and `houses` against Batch VII.
