# Batch 07 · Make large-map edits and Undo predictable

The editor now derives work from the accepted world when an operation starts. A private weak cache uses frozen world identity. A terrain retirement, Undo, Redo or reopen therefore selects the correct profile. A label change can reuse the immutable canvas after checking all target IDs and types on both Review and Apply. The complete combined archive validation still runs on Apply.

Full land operations on large flat worlds budget 160 units per entity or relation for Review, twice that for Apply and replay. The earlier terrain rate is 256. The flat rate covers the measured 2,531,911 units over 19,271 records with headroom for independent validation. The ordinary floor stays at 2 million and the geometry ceiling stays at 8 million for Review. The corresponding Apply bounds are 4 and 16 million. Moves, copying and decoration changes keep their ordinary paths.

Tracked preset entries charge both tracking records and the surrounding encoded sections. Only identical frozen canvas references share storage. The test performs a fresh count from the actual endpoints and checks both the count and byte ceilings. The normal history window is 32 entries and 16 MiB. Existing expanded survey rules stay unchanged.

Artwork packs show the entry size including tracking data. Review also shows the predicted retained total, change in bytes and older steps evicted. The host runs the same entry construction and retention selection as Apply on a private candidate. Undo, Redo and accepted content stay untouched until Apply.

## Reproduce

Run in the project root or the extracted Source directory using Node 24.24.0. The browser commands use Playwright 1.62.1 with Firefox and Chromium. CHROMIUM may point to a local Chromium executable.

```sh
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-BATCH-07.html
pin=$(node -p 'require("./tests/batch07/reference.json").sha256')
node --expose-internals tests/batch07/crown.cjs "$app" "$pin" small
node --expose-internals tests/batch07/crown.cjs "$app" "$pin" 1024
node --expose-internals tests/batch07/crown.cjs "$app" "$pin" 2048
node --expose-internals tests/batch07/browser.cjs "$app" "$pin" firefox
node --expose-internals tests/batch07/browser.cjs "$app" "$pin" chromium
```

The small control and 1,024-lot city exercise HIS-01, including 32 complete reversals each way, eviction, refusing incorrect consent and branching after Undo. The 2,048-lot case exercises HIS-02, including removal and restoration of the distant terrace, identical reopened data, and a separate copy that exhausts its original meter without losing Redo. Both browser cases exercise HIS-20 through the pack importer with empty and full history.
