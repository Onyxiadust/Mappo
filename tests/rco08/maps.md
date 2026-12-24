# RCO-08 map and editor qualification

From the full maintained test checkout, run the command once per verified output. Use a distinct report directory for each. The isolated build directories remain independent of all historical inputs. Supply the sealed RRS-05 file with the sealed `MappoStudio-RDA-12J.html` beside it and a verified RCO-08 output. Use the reviewed RCO-08 checkpoint for the same source revision. The harness compares the supplied SHA-256 and the preview bytes with that checkpoint before invoking editor code. Use the same Node and `@napi-rs/canvas` versions as the other consolidation tests.

```sh
pin=$(node -p "require('./docs/development/checkpoints/royal-consolidation-08-v1.json').preview.sha256")
node --expose-internals --expose-gc tests/rco08/maps.cjs \
  "$RRS05" "$PREVIEW" "$pin" "$OUT"
```

- `maps.json` uses the unmodified RCO-05 tests for the 22 pinned maps, all 44 cross-opens, the original document and geometry signature, appearance, placement order, overrides and the Old Trails edited and explicitly cleared landscapes. Fixtures include Westmarch and Suncrest.
- `habitat.json` compares 103 rendered RGBA frames and their placement and habitat checks. `frames.json` retains PNGs keyed by their RGBA digest so repeated frames share one image.
- `capacity.json` checks zero, 9,215 and 9,216 authored rows against RRS-05 and the older overflow control.
- `maps-extra.json` compares three seeded recipes and fresh replays. The editor’s existing clock and namespace callbacks supply identical values to each host. The generated plan and the plan read back from canonical storage can have different orders. Require exact agreement between editors separately at both stages. Include every document member except volatile `savedAt` in comparisons with a live save clock.
- For each recipe, compare Studio handoff at density 0, 35 and 100, row placement, item order, ownership and fresh reads. Exercise a real settlement boundary touching a home, crossing two homes and restoring both to their districts. Move a building, reject an invalid move and a stale apply, undo and redo. The extra cases cross-open 16 documents per direction.
- Exercise seven damaged archives through both validation and open. Require identical diagnostics, accepted revision, saved bytes and history, including a pending redo. The browser suite separately tests live Studio controls and exported PNGs.
