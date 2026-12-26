# Batch 10 · Preserve road connections and automatic crossings

The offline editor checks the completed geometry during both Review and Apply. It checks changed junctions, touched centerlines and building footprints in either direction, including shared endpoints, rotated footprints and holes. Existing maps open without a network rewrite. A loose point belongs beside the road until the user makes an actual connection with a split or weld.

Road fragments have a temporary parent lookup. Inheritance stops at the first segment that existed before the edit, so repainting and recutting a tail uses its current paving and wear. A new crossing road receives none of the old road’s finish. No generated build step or persistent ID was added.

On water removal, the editor compares the old automatic fit with the actual deck before moving its ends. This preserves intentional extensions. An exact match within the existing construction tolerance is treated as automatic, even if entered by hand. Schema 12, presets, history format and clearance rules are unchanged.

## Reproduce

From the checkout or extracted Source folder, use Node 24.24.0 and Playwright 1.62.1 with Firefox and Chromium installed. CHROMIUM can point to a local Chromium binary.

```sh
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-BATCH-10.html
pin=$(node -p 'require("./tests/batch10/reference.json").sha256')
node --expose-internals tests/batch10/world.cjs "$app" "$pin"
node --expose-internals tests/batch10/browser.cjs "$app" "$pin" firefox
node --expose-internals tests/batch10/browser.cjs "$app" "$pin" chromium
```

The browser suites run offline through the editor API. They compare refused edits with the prior revision, entities and history, then apply valid operations, undo, redo and reopen.

| Finding | Acceptance |
| --- | --- |
| GEO-09 | Refuse a loose point on an unsplit road, then split at (70, 0) with two incident segments. |
| GEO-10 | Reject coincident independent nodes at (25, 40). Weld an incident road to a second endpoint. |
| GEO-11 | Refuse junction and building conflicts in both directions. Connect a neighboring site. |
| GEO-04 | Keep dressed stone at 62% wear on both halves after direct split, crossing and plateau landing. A separately repainted tail keeps 9% after recutting. |
| GEO-16 | Refit 64.48 m to 12.48 m, restore both rivers on Undo, follow the remaining river after reopen, remove the last crossing and preserve a manual 80 m deck. |

## Related checks in the checkout

The Old Trails shoreline probe previously counted 1,384 placements on first conversion. Batch 09 stabilized 310 companion poses on that raw grove. Its first conversion now has 1,376 placements, matching Batch 10 byte for byte. The full placement digest covers all 416 saved plants and the derived understory. The pre-Batch 09 poses also reconstruct the prior planted save for a separate 1,384-row digest check. Both retain ten shoreline groups. The editor’s planting code is unchanged in Batch 10.

The three new direct jobs are batch10-sites, batch10-roads-firefox and batch10-roads-chromium. Physical changes require full qualification on a separately authorized submission.
