# RDG-11 • Crownreach Max history and preview identification

The flat Crownreach Max fixture starts at 9,152 joint records. The 65th bench crosses 9,216, where the editor checks survey capacity. This world allows 13,187 records. RDG-10 spent almost the entire replay budget on one bench and could refuse a valid Redo at the boundary.

The editor still validates the complete candidate on each Apply, Undo and Redo. It measures the exact byte length, node count and depth of a deeply frozen project once per host and project identity. Each request independently accounts for the other sections, including the current canvas. Unpacked replay may retain an original frozen canvas after exact comparison with the independently validated state. Mixed key order keeps the structural comparison. Packed replay compares the restored bytes. Save and reopen still use the complete archive codec. The 4,000,000 work limit, 32 entries, 16 MiB history budget, Schema 12 and file format are unchanged.

## Reproduce

Run from the source root with Node 24.24.0 and Python 3.12. The editor build itself requires only Node.

```sh
npm run build:preview
npm run verify:preview
app=artifacts/preview/$(node scripts/development/current-preview.cjs filename)
pin=$(node -p 'require("./scripts/development/current-preview.cjs").currentPreview().reference.sha256')
node --test tests/rdg11/*.test.mjs
node --expose-internals tests/rdg10/crown.cjs "$app" "$pin"
node --expose-internals tests/rdg11/crown.cjs "$app" "$pin"
```

The one-bench test reports the matched comparison. The dedicated long test checks 100 additions, both sides of the boundary, all 32 retained Undo and Redo steps, eviction, repeated replay, cancellation, stale review, a new branch, exact saves and a newly opened 64-bench document. Apply must stay below 3.4 million work units and replay below 3.2 million. These are deterministic operation counts. Browser wall time is measured separately.

## Promote a new preview

1. Update the milestone in `tests/current-preview.json`. Use `locatePreview()` from `scripts/development/current-preview.cjs` when building. The compiler has no dependency on the expected result.
2. Review the new output against the frozen source inventory and reference. Add a new pair of `reference.json` and `native.json` under the selected test directory. Preserve all historical pins. Keep test fixture digests independent.
3. Run the verifier, locator tests and affected suites. Consumers use `currentPreview()` for the selected pins. Check that an independent source export produces identical HTML and receipt. Never select the newest directory by date or accept an output as its own proof.

The existing planner worker includes lightweight bounds and locator tests. The long Crownreach Max check has a dedicated worker. Existing jobs and deadlines are preserved. Measure hosted durations before any later consolidation.
