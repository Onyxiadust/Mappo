# RDG-08 · Decoration history

An edit keeps two independently restorable canvas states. For a large decoration edit the native history engine splits the encoded states into blocks and reuses blocks only after exact byte comparison. Each state owns references to every block it needs. Removing the oldest step or discarding Redo cannot leave the remaining history dependent on a missing revision.

## Scope and limits

- Movement, rotation, resizing, placement, duplication, deletion, connected lines, planted rows, automatic overrides and yard-only settings are eligible. Eligibility follows the reviewed appearance changes. A change to density, ground detail, landscape mode, another object setting or a tracked preset uses ordinary storage.
- When both endpoints are below 16 KiB, keep ordinary storage. With sufficient Apply work left, compare both retained windows, prefer more steps, then fewer bytes, and use ordinary storage on a tie. The sharing dictionary reads only the most recent eligible Undo pair.
- Count each private block, descriptor, manifest, reference table and pair header in the existing encoded history budget. Ordinary entries continue to share identical frozen objects. A partial Undo transfers entries between stacks without changing the total. A new successful edit drops Redo.
- The existing maximum is 32 steps within 16 MiB or 40 MiB, according to the world. A large replacement can still evict earlier steps. History bytes measure encoded storage. Browser memory and save size are separate measurements.
- Save format, Schema 12 and work limits are unchanged. Reopening starts a new session with empty history. Converted plantings use native save field order for history comparison. Replay checks the live bytes, restores and validates the destination against the current project, verifies its exact encoded bytes and only then publishes. Brush replay also accepts equal scatter content rebuilt as a different frozen object.

## Reproduce the checks

Run from the source root with Node 24.24.0. The two offline browser checks also need Playwright 1.62.0 and its Firefox and Chromium installations. Set CHROMIUM to select an installed Chromium executable if needed.

```sh
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RDG-08.html
pin=$(node -p 'require("./tests/rdg08/reference.json").sha256')
node --test tests/rdg08/accounting.mjs
for test in rdg08/mixed rdg07/storage rdg07/props rdg06b/scatter; do
  node --expose-internals tests/$test.cjs "$app" "$pin"
done
for fixture in dense legacy; do
  node --expose-internals tests/rdg08/depth.cjs "$app" "$pin" "$fixture"
done
for engine in firefox chromium; do
  node --expose-internals tests/rdg08/browser.cjs "$app" "$pin" "$engine"
  node --expose-internals tests/rdg07/browser.cjs "$app" "$pin" "$engine"
done
```

The depth checks move an automatic decoration in a dense Studio world and a saved oak on the RW-14 Wildmere fixture. They test the first Undo before eviction, make 33 changes, check all 32 retained states in each direction, compare fixed-clock archives at selected steps and exercise Cancel, branching and reopen. Steps 2 through 32 must each use less than a tenth of the corresponding full endpoint. Generated map IDs and item counts can vary.

The accounting checks compare optimized retention to an exhaustive recount. Mixed cases include an interrupted history update, failed Undo and Redo, a parcel garden, joined rails, a building move, live rock scatter, planted trees, ordinary controls and a complete replacement.

The browser test resizes a High Pass oak using trusted keyboard input, then clicks Undo and Redo. It checks project, canvas and history after each action. Supply a new directory as the final argument for raw RDG-03 timing reports. Use a quiet host with one browser at a time for timing comparisons. CI checks correctness independently of timing.
