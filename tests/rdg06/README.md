# RDG-06 · Predictable building moves and Undo

Move the same outbuilding 10 cm in either direction on Crownreach Max. Its elevation, neighbours and roof must stay unchanged. Once you have made 33 moves, the last 32 should be available for Undo on the three test maps. A new edit after Undo should clear Redo only when the edit succeeds.

## How this works

The canonical writer records the actual UTF-8 end offsets of entities and relationships for the private history codec. The ordered fragment path supplies equivalent offsets. Small records share a block, normally up to the first record end at or above 1 KiB. Long spans split at 2 KiB. An earlier boundary can match a shifted suffix. Every reuse still compares exact bytes, and history owns copied data. Other binary inputs keep their general-purpose chunker. These private hints never enter a save.

History counts a frozen appearance snapshot once by object identity while it is retained. Separate snapshots with equal contents still cost storage. A newest-first pass extends the retained window using the indices of chunks absent from each newer manifest. The indices do not retain evicted data. Unrelated manifests require full inventories. Crossing the byte or count limit ends the pass without recounting the remaining entries. The staged result becomes visible only after validation succeeds.

Direct moves on eligible flat maps use the same spatial preparation and independent checks as coordinated moves. The direct command keeps its own access provider and permissions. Terrain and other ineligible cases retain their full checks. No limit or save format changed. A complex edit may still reach an execution or encoded storage limit.

## Reproduce

Use Node 24.24.0 from the repository or the extracted Source directory. The two browser commands require Playwright and its installed Firefox and Chromium binaries. Set CHROMIUM to a local executable if needed. Development checks can also run in the checkout with the four dedicated undo suites in tests/rco08/ci.sh.

```sh
set -eu
npm run build:preview
npm run verify:preview
app=artifacts/preview/$(node scripts/development/current-preview.cjs filename)
pin=$(node -p 'require("./scripts/development/current-preview.cjs").currentPreview().reference.sha256')
node --test tests/rdg06/accounting.mjs
node --expose-internals tests/rdg06/movement.mjs "$app" "$pin"
node --expose-internals tests/rdg06/depth.mjs "$app" 1536 f
node --expose-internals tests/rdg06/depth.mjs "$app" 2048 0
node --expose-internals tests/rdg06/depth.mjs "$app" 2048 f
node --expose-internals tests/rdg06/browser.cjs "$app" "$pin" firefox
node --expose-internals tests/rdg06/browser.cjs "$app" "$pin" chromium
```

The movement test reports preparation, Review and Apply costs including reconstruction, serialization, geometry registration and history. Scopes overlap. Never add their individual totals to the overall work. Inspect the failed scopes returned by `readAccelerationObservation()` after an observed refusal. The accounting test injects a refusal during retention, checks the stage and replays the original Redo branch.

## Local results on the standalone

| Map | After seven moves | After 33 moves | Encoded history after 33 moves |
| --- | ---: | ---: | ---: |
| 1,536 lots, f prefix | 7 | 32 | 10,463,784 bytes |
| 2,048 lots, 0 prefix | 7 | 32 | 14,308,799 bytes |
| 2,048 lots, f prefix | 7 | 32 | 14,308,799 bytes |

Counts are retained Undo entries. The original 1,536-lot case had six after seven moves. The 2,048-lot cases previously retained 15 and 16 entries after 16 moves. Both now retain 16 at that point. The standard 16 MiB limit measures encoded history. It does not measure browser memory.

Both offline browsers exercised the large movements, then made 33 edits on a newly generated small map, replayed all 32 Undo and Redo steps and checked a new branch after reopening. Work counts can vary slightly with host state. Identical history sizes and correct results are the browser checks. The movement test compares work in isolated hosts.

## Historical controls

The full checkout retains the old engine manifest and the changed original files under `scripts/development/rda12b/frozen` for historical comparisons. Their existing hashes still apply. They are outside the current preview compiler and clean export. The private native build and the playable standalone have separate reference files. Hosted qualification remains a separate step.
