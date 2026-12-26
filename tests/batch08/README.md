# Batch 08 · Refresh Studio counts, markers and presets

The Studio counts settlement parcels, rural parcels, functional homes and outbuildings separately. It follows the accepted ownership chain through districts. A parcel can be vacant. A home can have several outbuildings. The numbered marker and Inspect share a point inside the edited outline. An existing interior point stays in place. Otherwise Studio prefers a nearby interior junction, then a point in an interior strip that excludes holes.

The inspector shows the selected settlement’s effective density. Choosing the regional default shows its own value. Local changes stay in the draft until applied to a map. Reset restores the ground detail, ground coverage and decoration density in effect when Studio opened or the preset loaded. Those three session controls stay outside the World preset.

## World preset v31

The owner approved the three water switches under Royal Diversity D15 for GEN-15. Only an exact count that leaves a choice ambiguous needs v31. This covers Mixed with zero channels or zero coasts, and Coast with zero channels. An ordinary preset retains its earlier version. Random subsets are resolved to exact amounts before saving.

A v31 preset keeps the fields of its accepted World recipe at the top level. The integer waterBase identifies the underlying version from 17 through 30. A tuned v30 recipe retains its own tuningBase and adjustments. The waterLayers object must contain exactly three boolean fields named coast, lakes and rivers. Disabled layers must have zero targets. Mixed requires Lakes and at least one of Coast and Rivers. Coast requires Coast with Lakes off. The reader checks the underlying recipe, mode, targets and switches before replacing a draft. Unsupported or contradictory input leaves the previous draft available.

Older ambiguous presets retain their amounts and display a warning. Check the three switches before increasing water. Save a new copy to record the choice. Keep the original for older editors, which cannot open v31. Loading a file never rewrites it. Map saves remain Schema 12.

## Reproduce

Run from the project root or extracted Source directory with Node 24.24.0. Browser checks use Playwright 1.62.1 and its Firefox and Chromium installations. CHROMIUM can point to a local Chromium executable.
```sh
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-BATCH-08.html
pin=$(node -p 'require("./tests/batch08/reference.json").sha256')
node --expose-internals tests/batch08/world.cjs "$app" "$pin" census
node --expose-internals tests/batch08/world.cjs "$app" "$pin" markers
node --expose-internals tests/batch08/world.cjs "$app" "$pin" water
node --expose-internals tests/batch08/browser.cjs "$app" "$pin" firefox
node --expose-internals tests/batch08/browser.cjs "$app" "$pin" chromium
```

The census test covers GEN-11, GEN-17 and GEN-18 on Random, Flat, Fjords and Hills. The markers test checks GEN-22 and GEN-23 on all three settlements, a concave outline and an outline with a hole. The water test checks GEN-15 including tuning, rerolls and invalid combinations. Both browsers exercise the local preview, Undo, GEN-14 Reset, GEN-15 file handling and layout visibility at three viewport sizes.
