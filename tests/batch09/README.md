# Batch 09 · Make planting repeatable and faithful to controls

## What changed

Blue spruce brush placements face north. Freely rotating variants retain their own ranges. Review refuses a new or changed spruce distribution above 2.7× and keeps the stroke for correction. A spruce starts at a 2 m radius. The stored diameter of 3.6 m and the maximum decoration scale of 3 allow a 5.4 m radius. The cap applies to brush requests. Existing saved decoration turns, sizes, source records and hidden cells remain readable.

A tiny difference between browser trigonometric results changed an oak coordinate from 58.30421647072673 to 58.30421647072672 on Aurelis. The woodland survey includes the complete coordinate string in the parent ID. That difference selected different fern positions. Studio now rounds newly derived companion coordinates and turns to eight decimal places before they first become saved plants. The same applies on first grove conversion. Opening an already planted map keeps the original coordinates and the RDG-07 source and site checks. An unconverted grove can have a different automatic understory on its first conversion. No map, preset or history format changed.

Batch 04 already fixed the original seed-42 replay by using the Studio source seed for persistent companions. Batch 09 checks the behavior without replacing the seeding rules. Separate random map IDs stay independent.

## Reproduce

Use Node 24.24.0. The browser checks use Playwright 1.62.1 with Firefox and Chromium. CHROMIUM may point to an installed Chromium executable. Run from the project root or the extracted Source directory.

```sh
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-BATCH-09.html
pin=$(node -p 'require("./tests/batch09/reference.json").sha256')
node --expose-internals tests/batch09/world.cjs "$app" "$pin"
node --expose-internals tests/batch09/browser.cjs "$app" "$pin" firefox
node --expose-internals tests/batch09/browser.cjs "$app" "$pin" chromium
```

The world test checks UI-04 and UI-05 at 0.25×, 1× and 2.7×, including spacing, Review refusal, untouched Redo, Apply and history replay. It also checks that a rotated spruce, a moved fern and a removed fern retain their exact identities across saves. An optional final argument supplies the verified Batch 08 editor to construct the earlier edits.

The browser checks exercise the 16-plant stroke and its five spruces. For GEN-08, four fresh Plateaus worlds must agree on species, site, radius and turn. A fifth world must change with the vegetation seed. For UI-18, each browser independently converts Wildmere and reopens a shared Node conversion, comparing sites at 1 mm and source keys exactly. Set MAPPO_AURELIS to the original private Aurelis file to repeat those checks on the owner fixture. The source bundle contains Wildmere only.
