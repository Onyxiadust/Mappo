# RW-08 · Decoration library

Open **+ → Decorations**. Browse shows twelve groups in four rows at desktop size. The count on each tile is the number of distinct decorations. Choose a tile and switch groups with the category picker, or return to Browse with Back. Search covers all categories, even when one is open.

| Group | Items | Scope |
| --- | ---: | --- |
| Trees & shrubs | 11 | Trees, bushes and hedges |
| Flowers & gardens | 14 | Flower borders, formal gardens, planters and vegetable beds |
| Wild terrain | 15 | Rocks, forest ground cover, fallen wood and animal traces |
| Water & shores | 14 | Ponds, aquatic plants, shorelines, fishing and irrigation |
| Farms & livestock | 15 | Animals, feed, field crops and equipment |
| Home & yard | 13 | Seating, tables, cooking and household supplies |
| Streets & markets | 15 | Stalls, cargo, lighting, signs and public fixtures |
| Workshops | 23 | Smithing, timber, stone, textiles, pottery and tools |
| Fences & forts | 15 | Borders, gates, towers, fortifications and ruins |
| Camps & weapons | 13 | Tents, camp supplies, armaments and training |
| Royal court | 12 | Palace furniture, ceremonial architecture and formal fountains |
| Faith & monuments | 8 | Shrines, tombs, statues and memorials |

## Maintained sources

The active menu in `src/consolidation/landscape/catalog/menu.js` owns the order and single location of each item. The first item supplies the tile artwork. Labels, hints and preference recovery live in `src/consolidation/decorations/catalog/choices.js`. The grid, picker and search live in `src/consolidation/decorations/editor/library.js`. Keep the independent expected groups in `tests/rw08/categories.json` current when adding decorations.

Old Plants and Everyday preferences open the category overview because their contents now span several groups. Fences opens Fences & forts. Earlier orchard and woodland tabs open Trees & shrubs. Cottage and kitchen tabs open Flowers & gardens. Item IDs, names, style choices, recent lists, favorites, generation rules and project data stay intact.

## Checks

Follow the [preview guide](../rco08/README.md) for dependencies. Run from the source root with a verified RW-07 preview as the first input, or use the sealed RRS-05 editor from the complete checkout. The previous editor is for comparison only.

```sh
set -eu
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RW-09.html
node --expose-internals tests/rw08/catalog.cjs "$PREVIOUS" "$app" catalog.json
node --expose-internals tests/rw08/preferences.cjs "$PREVIOUS" "$app" preferences.json
for browser in firefox chromium
do
  python3 -Bu tests/rw08/browser.py "$browser" "$app" "decor-$browser"
  python3 -Bu tests/rw05/layers.py "$browser" "$app" "layers-$browser"
done
```

The reports include the order of every item, all 472 style selections checked in both menu orders, rotated placement and access checks, preference recovery and rejection of malformed menus. Browser checks cover all tiles, counts, item previews, global search, navigation, favorites, recent choices, a rotated placement, saving and reopening. The 390 × 670 view scrolls slightly to reach the bottom of the grid. To replay the archived [RW-08 build](reference.json), add `--rw08` to the catalog, preferences and decoration browser commands. From the extracted RW-08 archive root run `python3 -B Evidence/views/compare.py a` to verify all 168 original and current names and thumbnail pixel hashes separately for each browser.
