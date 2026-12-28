# Royal Launch 11 · The first five minutes

This local audit covers eight tasks a first-time mapmaker should be able to discover. The assessment used an inspection of the RL-10 interface and scripted walks through the new editor. Real first-time players have yet to try it. No conclusion about how long a beginner will take is implied.

## What to try

Open Quick start beside Generation Studio. The book icon remains available in narrow windows. Dismiss with the X, Escape, or a click outside. No sign-in, blocking tour, stored dismissal flag or map change is involved. The existing High Pass sample tour remains a separate option.

| Task | What a new user could see in RL-10 | RL-11 path |
| --- | --- | --- |
| Generate | The main button was clearly visible. The preview and accepted map were distinct. | Generation Studio → Use world when ready |
| Add a building | The plus opened a menu with two kinds of building. A functional one needs access. | + → Decorative building → click level ground. Choose Functional building for one needing road access. |
| Move | A single building's hover label gave no move shortcut. | Select it, hold Q and drag. Hover now explains the gesture. |
| Edit vertices | The shortcut was buried in keyboard settings and the available commands differed by shape. | Select a road or area, press V, then drag a point or use + on an edge. |
| Context actions | Selecting a building did not explain the right mouse button. | Hover, then right-click the object. Escape closes its menu. |
| Change terrain | The mountain drawing rule appeared after entering the tool. | + → Mountain → draw on one level → click the first point to close. |
| Save and reopen | The save icon and File commands were available. | File → Save map. Reopen the editable download with File → Open map. |
| Export | Export PNG was inside File. Download depends on preview creation. | File → Export PNG → wait for the preview → Download PNG. |

## Interaction limits

The quick guide reads applied key bindings on each opening. Delayed object tips use the same bindings. An overlap, transform handle or add-vertex target keeps its more specific hint. The guide leaves active vertex mode intact when dismissed. No extra toolbar commands for Tools or Export, no changes to the map or preset format, and no change to editing permissions. The release terminology pass belongs to RL-12.

## Repeat the checks

From Source with Node 24.24.0 and Playwright 1.62.1, run the commands below. Set CHROMIUM to the executable if needed. Profiles and downloads are disposable. The default generated world varies. The High Pass interaction coordinates assume the default camera at 1366 × 768.

```bash
set -eu
npm run build:preview
npm run verify:preview
f=artifacts/preview/MappoStudio-RL-11.html
for e in firefox chromium; do
  node tests/rl11/journey.cjs "$f" "$e"
  node tests/rl11/layout.cjs "$f" "$e"
  ENGINE="$e" node tests/rl10/editing.cjs "$f"
done
```

The journey uses visible controls and read-only public state checks. It verifies a moved building, vertex mode and context actions, a new terrain band, an exact project round trip across fresh profiles, a PNG download, remapping Q/V to J/K and using a freshly generated world. Layout coverage spans 390 to 3440 CSS pixels at an emulated 1.25 pixel ratio. Short windows allow vertical scrolling inside the guide. Narrow-window checks cover guide and header access only. The editing suite separately checks cancellation and undo/redo. These were automated Linux checks in Firefox and Chromium.

For an unaided usability study, start with the sample map on a clean profile and ask a new player to make a building, move it, change a road outline, find local actions, raise terrain, and save, reopen and share the map as an image. Then ask them to generate another world. Record the first place they look for each action, when they notice the guide, which tasks they complete in five minutes and where they need a prompt.
