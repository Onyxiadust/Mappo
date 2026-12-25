# RCO-08 map and editor qualification

From the full maintained test checkout, run the command once per verified output. Use a distinct report directory for each. The isolated build directories remain independent of all historical inputs. Supply the sealed RRS-05 file with the sealed `MappoStudio-RDA-12J.html` beside it and a verified preview. Use the reviewed current checkpoint for the same source revision. The harness compares the supplied SHA-256 and the preview bytes with that checkpoint before invoking editor code. Use the same Node and `@napi-rs/canvas` versions as the other consolidation tests.

```sh
pin=$(node -p "require('./scripts/development/current-preview.cjs').currentPreview().reference.sha256")
node --expose-internals --expose-gc tests/rco08/maps.cjs \
  "$RRS05" "$PREVIEW" "$pin" "$OUT"
```

- `maps.json` uses the RCO-05 suite with the RW-08 category and item checks for the 22 pinned maps, all 44 cross-opens, the original document and geometry signature, appearance, placement order, overrides and the Old Trails edited and explicitly cleared landscapes. For RW-15, derive expected planting sites from the original scatter. Check saved plants, the remaining scatter, parcel ownership and all unrelated document fields. Check both edit histories and cross-open the saved results. Fixtures include Westmarch and Suncrest.
- `habitat.json` checks 103 rendered RGBA frames and their placement and habitat. All 103 must match a fresh read of the new saves. The 83 unchanged views must also match RRS-05 exactly. The other 20 cover the updated vegetation and woodland ground. `frames.json` retains PNGs keyed by their RGBA digest so repeated frames share one image.
- `capacity.json` checks zero, 9,215 and 9,216 authored rows against RRS-05 and the older overflow control.
- `maps-extra.json` compares three seeded recipes and fresh replays. The editor’s existing clock and namespace callbacks supply identical values to each host. The generated plan and the plan read back from canonical storage can have different orders. Require exact agreement between editors separately at both stages. Include every document member except volatile `savedAt` in comparisons with a live save clock.
- For each recipe, compare Studio handoff at density 0, 35 and 100, row placement, item order, ownership and fresh reads. Exercise a real settlement boundary touching a home, crossing two homes and restoring both to their districts. Move a building, reject an invalid move and a stale apply, undo and redo. The extra cases cross-open 16 documents per direction.
- Exercise seven damaged archives through both validation and open. Require identical diagnostics, accepted revision, saved bytes and history, including a pending redo. The browser suite separately tests live Studio controls and exported PNGs.
