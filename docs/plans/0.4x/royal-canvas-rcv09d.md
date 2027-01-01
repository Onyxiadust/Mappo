# MappoStudio · Return to Royal Canvas

**Owner decision recorded here** — Royal Stewardship accepted on `222985fa5b4d4e63340a90484be4e1d168284219` with the RS-14 performance and operating limits. The owner approved **RCV-09D · Creator Desk and Demonstrations**. Owner visual review of the Gallery remains open.

[Draft PR 165](https://github.com/Onyxiadust/Mappo/pull/165) · [Royal Canvas contract](https://github.com/Onyxiadust/Mappo/blob/222985fa5b4d4e63340a90484be4e1d168284219/docs/plans/0.4x/royal-canvas-contract.md) · [Gallery split](https://github.com/Onyxiadust/Mappo/blob/222985fa5b4d4e63340a90484be4e1d168284219/docs/plans/0.4x/royal-canvas-rcv09a.md) · [Update boundary](https://github.com/Onyxiadust/Mappo/blob/222985fa5b4d4e63340a90484be4e1d168284219/docs/plans/0.4x/royal-canvas-rcv09c3a.md)

## What is already working

The [same-commit Scout run](https://github.com/Onyxiadust/Mappo/actions/runs/49053125156) contains 12 observations per batch per browser in Firefox and Chromium. The 192 observations cover these eight slices.

| Slice | Delivered behavior | Boundary to preserve |
|---|---|---|
| 09A | Portable artwork with required image resources | Import adds catalogue entries without assigning buildings |
| 09B1 | Exchange procedural appearance defaults | Destination-specific overrides remain local |
| 09B2 | Theme 1 bundles selected materials, appearance, building artwork and optional matching | Snapshot copies with explicit choices |
| 09B3 | Reusable scatter settings | Bring settings without painted areas or physical stamp placement |
| 09B4 | Theme 2 combines the above with scatter profiles in one reversible edit | Matching and grove additions start skipped. Accepted new groves start empty |
| 09C1 | Update a tracked appearance preset | Keep or resolve local changes |
| 09C2 | Update a tracked artwork family | Preserve local edits and show affected dependencies |
| 09C3A | One review, Apply and Undo for existing tracked materials, appearance and artwork | Requires existing tracking. No whole-theme identity or automatic adoption |

Additional read-only checks on this commit validated the 14 reference schemas against their declared dialects and checked 14 example inputs against their schemas and native validators. The examples include Palette 1, artwork 1/2, appearance 1/2, scatter 1, themes 1/2 and update bundle 1. The validators rejected all 28 mutations adding an unexpected cityGeometry field or changing the format version to 999. These checks cover the selected examples. They do not establish visual quality or exhaustive import safety.

## Decision on the remaining scope

**Keep whole-theme tracking deferred.** An imported theme is a snapshot. A creator can distribute a revised snapshot, but Mappo cannot infer which installed copies, matching rules or painted groves belong to it. An update bundle can coordinate only the three supported component families already tracked. Never bind by display name, matching pixels or similar settings.

A future ownership proposal must settle adoption, collisions, binding identity, local edits, removed components, untracking, matching and scatter behavior, history and save compatibility. Reopen this decision if a user needs to install an entire theme once and keep receiving revisions as one product. The 09C3A agreement explicitly deferred that decision. No automatic 09C3B is scheduled.

**Finish the creator experience.** The existing handbook covers sixteen surface slots, a diagnostic starter and general AI instructions. Theme 1 and 2 examples are technical fixtures. The one-pixel reference roof cannot demonstrate the graphical result. Keep those fixtures unchanged. C50, C51, C73 and C79 need the following creator-facing work and review.

## Approved RCV-09D

Extend the existing offline Palette handbook. Keep the approved exchange formats, existing import dialogs, API 0.72.0, Schema 12, limits and default city appearance. Provide a clear path from choosing an asset type through downloading its brief, checking the result, previewing a theme and sharing it.

- Export editable plain-text briefs for surfaces and edge strips, individual building artwork, appearance settings, scatter presets and combined themes. Distinguish an image request from a request to assemble structured data. Include scale, alpha, orientation, intended footprint, repeat where relevant, metadata, licensing and validation instructions. Exclude city IDs, coordinates, history, painted areas and private pixels.
- Organize the existing schemas and examples by creator task. Add minimal valid examples, a deliberately invalid example with a repair explanation for each supported family, and guidance for when local destination choices are required. Use existing native validation. No new file grammar or external service.
- Offer three optional, lightweight, original demonstration themes as downloadable files from the creator desk. Preview and apply them using the normal theme workflow. No automatic installation. Provide matched screenshots using the same city and camera. Measure the byte difference in the standalone and decoded resource use before sign-off.
- **Harbor Slate** demonstrates slate roofs, weathered stone, cool water and a shoreline strip. **Sunbaked Borough** demonstrates terracotta roof variants, pale stone and packed earth. **Pine March** demonstrates timber roofs, darker ground and an optional unpainted woodland preset. Include real repeatable textures and usable building artwork. Check bends, junctions, small buildings and partial fallback. A procedural-only variant should still read clearly.
- Correct the contradictory API 0.69.0 sentence in the editor guide. Leave unrelated CI documentation and engine work separate.

## Proposed checks and placement

| Check | Required observation |
|---|---|
| GD01 | Brief download works offline without changing the project, selection, drafts or history |
| GD02 | Surface and edge dimensions, orientation and repeat examples agree with the native slot table |
| GD03 | Building imagery, appearance and scatter instructions distinguish physical shape, pixels and settings |
| GD04 | Every positive sample parses. Each malformed sample fails for the intended reason with a practical repair |
| GD05 | Three distinct demonstration files validate and preview with accurate metadata and attribution |
| GD06 | Partial import and Cancel preserve the current city. Unselected sections stay unchanged |
| GD07 | Apply, Undo, Redo and Save/Open preserve physical identity, manual images and local choices |
| GD08 | Matching and scatter default to Skip. Explicit grove import starts empty. Existing paint stays intact |
| GD09 | A snapshot never acquires update tracking implicitly. Existing tracked updates retain conflict handling |
| GD10 | Stale, invalid and over-limit inputs leave state and history intact. No network requests or script content |
| GD11 | Exercise 13, 100, 1,000 and 2,048 buildings. Compare identical views in both browsers, including cross-browser reopening. Capture resource costs and visible fallbacks |
| GD12 | Owner reviews the default and all three themes at Fit and close zoom. Record appearance defects and a decision on each |

Propose GD01–04 for existing current-canvas browser work, GD05–09 for current-canvas-law, GD10–11 for an existing supplement assignment after checking observed wall times. GD12 is manual. Before implementation, recheck actual routing and available headroom on the live PR. Keep the current worker schedule, existing deadlines and all predecessor checks. If the placement does not fit, bring back measured alternatives. Use focused checks locally and a completed-batch Scout on the authorized draft branch. No Grand or publish operation.

## Handoff to RCV-10

Once Gallery review is complete, start with an interleaved roof-detail on/off comparison at matched camera, browser, scene, zoom and load. The accepted RS-14 sample showed illustrated Fit two-frame p95 of 188 → 121 ms in Chromium and 245 → 153 ms in Firefox with roof detail disabled. Those timings suggest a profiling target. They do not measure the isolated cost of roof drawing.

Measure visible roof count, geometry preparation, drawing cost, cache rebuilds and active frame work separately. Preserve close-up roof quality, manual artwork precedence, picking, physical inspection and export. Compare selective detail, culling and bounded caching before backend decisions. Keep synchronous editing latency and the 95.58% sparse-copy Apply charge on a separate engineering list.

**Owner approved December 12, 2026 Pacific** — RCV-09D only, including the creator tools, three optional original themes, guidance correction, GD01–12 and existing-lane preflight above. Whole-theme ownership, performance implementation, capacity changes, GPU activation, merge and release remain separate decisions.
