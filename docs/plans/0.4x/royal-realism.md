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
| IX · The Common Lands | RR-48–53 | Public space and landscape |
| X · The Weight of Ages | RR-54–59 | Static development layers |
| XI · The Royal Cartographer | RR-60–66 | Controls, presets, API and documentation |
| XII · The Second Great Census | RR-67–75 | Integrated performance, visual and numerical comparisons |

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
