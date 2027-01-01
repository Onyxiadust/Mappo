# MappoStudio developer guide

For New World, start with [the active rules](../../AGENTS.md), [build and qualification commands](ci-guide.md) and [current editor controls](../guides/native-editor.md). The development version is 0.4.0-dev with Schema 12. Use [API 0.75.0](../api/0.75.0/reference.md) and its [examples](../api/0.75.0/quickstart.md).

## Native development branch

Edit the owning module in `src/native/` or `src/consolidation/`. Engine F in `src/native/engine/` owns accepted changes. Preserve existing IDs, portable archives, Undo/Redo and the last accepted project on invalid input. Do not add a builder stage or modify generated HTML. The frozen RRS tree supplies historical checks only.

## Build and automated checks

Use Node 24.24.0 and npm 11.21.3 for `npm run build:preview` followed by `npm run verify:preview`. Open `artifacts/preview/MappoStudio-RST-17.html` offline in Chromium. The [desktop wrapper](../../desktop/README.md) packages these same bytes in Electron. Exercise native file opening, saving, recovery and the standalone round trip separately. The [Rust experiment](../../ROX-LOCAL.md) has its own build and test paths.

For the separate native application use Node 22.23.5 and npm 10.9.9. Run `npm run build` and `npm run verify`, then the affected files with `node --test`. See the [coverage charter](native-coverage-charter.md) for the required scope. Follow [the preview guide](../../tests/rco08/README.md) for direct checks and an independent source rebuild. JS Playwright and Python Playwright use distinct pinned versions of Chromium.

## Feature and release workflow

Work locally on the approved scope. Use [the submission procedure](../../AGENTS.md#5-delivery-and-github-procedures) and [CI policy](ci-policy.md) for an authorized push. Keep PR #165 in draft. Verify the exact submitted revision and all required evidence. Release, merge and publishing actions require separate approval.

## Historical background

The [earlier guide](https://github.com/Onyxiadust/Mappo/blob/f80869f9a104eb05b1380e06704a12f0c9880f4a/docs/contributing/developer-guide.md) records v0.2.0 build and publication procedures, migration coverage and earlier API additions. Legacy `index.html`, `dist/` and old release workflows belong to that history. Keep protected fixtures and earlier compatibility results intact.

## Historical source organization (v0.2.0)

Mappo's runtime is dependency-free and the accepted 2D city is the single source of truth. The canonical desktop workspaces are **Generation / Add / Roads** with a property-first Inspector. The older four-section shell remains an internal compact/fallback, with domain controllers reused rather than reimplemented.

| Area | Responsibility |
| --- | --- |
| `src/core/` | Models, deterministic geometry/topology, validators and version |
| `src/generators/` | Seeded generation of cities, buildings, water, terrain and fortifications |
| `src/data/` | Schema-9 persistence, supported migrations, safe loading and browser recovery |
| `src/editor/` | Non-destructive drafts/previews, independently validated Apply, scoped histories |
| `src/renderer/` | Canvas layers, camera, selection and editing overlays |
| `src/ui/` | Desktop workspace, Inspector, Project/Layers controls and legacy fallback |
| `src/worker/` | Bundled background computation for junction previews |
| `src/app.js` | Application and accepted-city orchestration |
| `styles/app.css`, `index.template.html` | Styling and HTML template sources |
| `scripts/build.mjs` | Deterministic standalone HTML compilation |
| `tests/`, `scripts/*qa*.mjs` | Historical Node and browser verification |

**Modify modular source, never compiled HTML directly.** The build embeds modules and CSS into byte-identical `index.html` and `dist/mappo-<APP_VERSION>.html`. Preserve shipped save migrations, historical distributions, protected data and scoped Undo/Redo. Validate targeted changes before full six-runner CI on the review-ready PR.

For an accurate individual-file listing, consult the [architecture atlas](../architecture/Mappo_Repository_Atlas.md). For the modern desktop workspace, consult the [G3G parity review](https://github.com/Onyxiadust/Mappo/blob/66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9/docs/history/0.2/workspace/g3g-parity-review.md) and [G4 acceptance](https://github.com/Onyxiadust/Mappo/blob/66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9/docs/history/0.2/workspace/g4-acceptance-report.md).

<details>
<summary>Historical 3G–3I implementation notes (retained for original design context)</summary>

Properties are primary selected sites; individual buildings are child records with independent identity. 3G-C extends the transient preview with exact polygon and ownership validation, plot/entrance/access-path reconciliation, and a guarded atomic replacement of the accepted project only after schema-9 saved-project validation and portable round trip. Failed candidates never mutate existing data; after Apply, files.changed() marks the new city for recovery. 3G-D adds a separate, 20-step session-only per-building geometry history. The redo/undo preflight preserves unrelated building identity fields, validates the full candidate and performs a portable document round trip before committing. Rebuild, project load and recovery reset the history; accepted building geometry remains part of schema 9. 3H adds independently validated structural transactions within existing properties, with no new schema fields. Add/replace/delete modify property building membership and building records atomically; structural Undo/Redo history is session-only, reset on load/rebuild. Keep accepted geometry distinct from drafts. Validate restored selections against record existence, parent relationships and layer visibility. 3I adds property-scoped preview and plot reflow, validating convexity, street margins, neighboring property overlap and building containment. Apply reconciles parcel/plot/occupied-plot/open-space facts, checks schema 9 and portable encoding, and commits atomically. Session-only property Undo/Redo is invalidated by accepted building/structural actions and cleared on load/regeneration. Do not reattach identities to potentially reused IDs after regeneration.

</details>
