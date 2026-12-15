# Royal Estates development ledger

RR08 baseline d872b45e. IX-A was developed locally. The owner then requested a return to GitHub for development and qualification.

## IX-A · The Royal Surveyors

Approved December 15, 2026 Pacific. Derive a property from one existing parcel. Exact polygon containment checks respect holes, disconnected parts and rotated buildings. A building belongs only when exactly one parcel fully contains it. The selection contains no unrelated roads, paths, regions or buildings crossing the boundary. Ordinary group editing retains its consent and repair checks.

Rank buildings by presence of bound access, then descending footprint area and stable ID. The first is principal. Others under 30% of the principal area are auxiliary, the rest secondary. This is a derived interpretation of the current map. There are no persistent role overrides or extra ownership records.

Use the final leg of the main approach to orient the front quarter, middle side yards and rear 35% of the parcel depth. Without an approach leave the area unoriented. Sample full cells of at least half a metre across on a grid of at most 64 by 64. Exclude water, corridors, parcel boundaries and a half metre around building footprints. Estimate contiguous space with the largest axis-aligned clear square. These are conservative ground-plan estimates and do not evaluate grade, underground services or structural suitability.

Below 12 m² clear or 2 m clear span, report Constrained. Otherwise classify by total land area using thresholds of 150, 350, 750, 1500 and 4000 m² for Small, Standard, Spacious, Estate, Compound and Exceptional. Treat these as provisional guide values.

New actions include Survey property, individual member selection and whole property selection. Generation, physical relationships, presets, saves and rendering stay unchanged. Local regression coverage includes ownership, holes, boundary conflicts, water, mixed roles, archive replay, translation, undo and redo. Run the quarters and wards checks described in the Royal Realism ledger. The hosted Chromium and Firefox checks exercise the survey and property selection against the standalone build.

## Proposed sequence after IX-A

IX-B The Master Masons, IX-C The Royal Rooftops, IX-D The Royal Roofers, IX-E The Household, IX-F The Inner Court, IX-G The Guilds, IX-H The Growing Estate, IX-I The Architectural Charter, IX-J The Great Expansion and IX-K The Royal Exhibition. These are proposals only.

## IX-B · The Master Masons

Approved December 15, 2026 Pacific. Preset v11 under RR23 stores the opt-in preference, complexity and variety. Reuse the existing inset and the actual door frame after lot fitting and alignment. Keep matching community outlines, civic sites, fixed forms, allocation weights and installed stamps.

Compose contiguous street-to-rear bands of bays. Vary each bay using the building seed, reserve a minimum span, mirror the composition and align the front wall around the entrance. Cancel shared edges and trace the exposed walls. Remove straight intermediate nodes. Enclosed courts become oppositely wound holes. Chamfered pavilions and angled rear walls use clipped corners. Final rounded vertices must clear the parcel inset. Small envelopes fall back to an L or a simple hall. Preview metadata gives the actual family and door for navigation. Roof geometry is deferred to IX-C.

Run the Royal Realism matrix with `masons` and `bays`, including the large cases. Compare `quarters` and `wards` with RR08. Check every family and all 64 option sets in the public API suite. Exercise preview navigation, download, v10 restoration, reload and application in both browser engines.
