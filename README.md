# MappoStudio

Native Schema 12 city generation and editing, version 0.4.0-dev. This is a development branch, not a public release.

## Current local editor preview

The [desktop wrapper](desktop/README.md) packages the same verified HTML and adds native map files. The [current preview selector](tests/current-preview.json) identifies the shared editor.

Run `npm run build:preview` and `npm run verify:preview` using Node 24.24.0. Open the HTML named by the verifier in `artifacts/preview/` offline. [RDG-11](tests/rdg11/README.md) keeps large-city decoration edits and Redo within budget and centralizes preview identification. [RDG-10](tests/rdg10/README.md) fixes large-map decoration edits, brush history, scenery and copy capacity. [RDG-08](tests/rdg08/README.md) shares unchanged decoration data across Undo steps. [RDG-07](tests/rdg07/README.md) saves individual scenery changes and keeps untouched placements automatic. [RDG-06B](tests/rdg06b/README.md) preserves rock and stamp positions in new mixed forests and shows the applied cost before committing a brush. [RDG-06](tests/rdg06/README.md) fixes direct building moves on large flat cities and keeps more Undo steps when appearance stays unchanged. [RW-15](tests/rw15/README.md) lets you select and edit forest shrubs just like Shrub from Add, including in existing maps. [RW-14](tests/rw14/README.md) makes generated forest trees individually editable. Click a tree to change it just like a Tree or Blue spruce from Add. See [RW-13](tests/rw13/README.md) for shoreline masks and water texture reuse. See [RW-12](tests/rw12/README.md) for ground artwork and cliff shadow reuse. See [RW-11](tests/rw11/README.md) for camera priority during background caching. See [RW-10](tests/rw10/README.md) for interruptible full-detail redraws. See [RW-09](tests/rw09/README.md) for the camera preview used on the first pan or zoom. See [RW-08](tests/rw08/README.md) for the twelve decoration categories. See [RW-07](tests/rw07/README.md) for natural valley floors and banks. See [RW-06](tests/rw06/README.md) for contour lines and height labels on loaded maps. See [RW-05](tests/rw05/README.md) for independent Decor, Parcels and elevation annotations. See [RW-04](tests/rw04/README.md) for startup and precaching. The [RW-03 checkpoint](tests/rw03/README.md) covers river elevation continuity. See [RW-02](tests/rw02/README.md) for the whole-map zoom cache. The [preview guide](tests/rco08/README.md) covers source packaging, isolation and qualification. The active build reads maintained JavaScript and JSON. It needs neither previous previews, Git patches nor Python transforms. Use `npm run build:history` and `npm run verify:history` for the separate [52-stage record](scripts/development/rrs/README.md).

## Native development

- `npm run build` produces `artifacts/native-preview/mappo-new-world.html`.
- `npm run verify` verifies the exact deterministic offline artifact.
- Open the HTML in Firefox or Chromium. The hosted [native qualification](https://github.com/Onyxiadust/Mappo/actions/workflows/native-successor.yml) provides the exact-head playable artifact and combined Node/browser evidence.
- [Creator’s Handbook](docs/reference/palette/1/creator/README.md) · [Palette specification](docs/reference/PALETTE_FORMAT.md)
- [Native source](src/native/) · [Native editor handbook](docs/guides/native-editor.md) · [Manual QA](docs/guides/native-inspection.md) · [Public API 0.72.0](docs/api/0.72.0/reference.md) · [Renaissance](docs/plans/0.4x/royal-renaissance.md) · [Housekeeping](docs/plans/0.4x/operation-housekeeping.md)

Routine pushes use change-relevant Fast Change Checks and Security Sentinel, with automatic full escalation for sensitive or unaccounted changes. Completed batches use `[native-batch]` for [RE-08 Scout](docs/development/reports/royal-express-re08.md). Eight jobs run all 16 logical Node shards in pairs alongside 23 browser jobs. The final verifier requires all 16 reports and every browser lane from the same run and attempt. Per-job timeouts remain unchanged. Grand remains separately opt-in. The [capacity study](docs/development/reports/royal-express-scale.md) is a proposal.

## Archive and release boundaries

The legacy 0.3.0 engine, builds, tests, fixtures and research are archived at [archive/mappo-0.3.0](https://github.com/Onyxiadust/Mappo/tree/66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9). [Pre-cutover development history](https://github.com/Onyxiadust/Mappo/tree/18870b60646b8e50bd46416c8da13737544b3904) preserves later work as well. Schema 11 and older saves are not migrated. Main, releases and Pages are untouched. No merge or release is authorized; new native release and publishing contracts must be qualified separately. Draft routing fails closed on review-ready promotion.

Internal shorthand: Mappo.

Functional stamps can be exported individually or together with decorative stamps and imported into another city. Copies obtain their own verified destination access. RFS-03 adds cumulative connected, sparse and irregular2K qualification without increasing any limits. See the [approved contract](docs/plans/0.4x/royal-functional-stamps.md).

RI-01 adds static PNG/JPEG/WebP image facades to existing buildings or newly drawn physical polygons. Artwork can overhang a completely different footprint; only that footprint governs world interaction. Pixels travel in ordinary offline city saves. [Royal Imagery contract](docs/plans/0.4x/royal-imagery.md).

RCV-09C1 adds tracked procedural appearance presets. Open Palette → Appearance for Install tracked preset, Update tracked preset, Manage tracked preset and Export updateable preset. Updates show installed/current/incoming values and preserve local pins by default; Review and Apply accept one reversible change. Manage can reset selected owned fields or untrack while keeping appearance. Save retains the installed base/pins in envelope7; earlier builds safely refuse these saves. Ordinary v1 presets remain available and untracked. See the [tracked preset guide](docs/guides/tracked-appearance-presets.md).
