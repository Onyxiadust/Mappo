# Batch 14 · Route commands to the active tool

A modal owns Escape. A focused field receives its own editing keys. An active selection uses assigned nudge keys, and a pending review takes its Apply key. Unclaimed navigation keys still operate the camera. Road prompts read the current Apply binding.

Closing Forest leaves Resume forest and Discard draft available. Add brings unfinished forest work back into view. Discard is explicit. Export can be dismissed without canceling the underlying review. The editor checks the destination layer when starting placement and again before accepting creation. Hidden Buildings must be shown before placement. Editing permissions do not change the save format.

## Regression checks

Run in the checkout or the extracted Source directory with Node 24.24.0 and Playwright 1.62.1. CHROMIUM can specify the installed executable. Each browser uses the verified offline editor.

```sh
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-BATCH-14.html
pin=$(node -p 'require("./tests/batch14/reference.json").sha256')
node --expose-internals tests/batch14/world.cjs "$app" "$pin"
node --expose-internals tests/batch14/browser.cjs "$app" "$pin" firefox
node --expose-internals tests/batch14/browser.cjs "$app" "$pin" chromium
```

| Case | Expected outcome |
| --- | --- |
| UI-07 | The first Hipped click after typing The Inn retains both edits. Tab and Enter also work. |
| UI-08 and GEO-14 | Three arrow presses bring height to 4.5 m and slope to 97%. Both controls keep focus and geometry stays fixed. |
| UI-09 | D and Right both nudge selected buildings. M applies a pending move when assigned. Without editing, the minimap and camera pan still work. |
| UI-10 | Verify the road status, live feedback, review label and Apply key after binding K and resetting preferences. |
| UI-14 | Resume or discard a closed draft, including after a failed review. Preserve a painted stroke. |
| UI-15 | Escape closes Export and restores focus. Apply still commits the reviewed 16 plants. |
| UI-06 | A Decor lock blocks individual planting, Add Forest and creating a source through Tools. Verify the unlocked control and Undo. |
| UI-20 | Block creation when locked, hidden or isolated to Roads. A direct creation request cannot bypass the lock. Normal placement selects the ninth building. |

The browser cases use 1440 × 900, 3440 × 1440 and 1100 × 740 viewports. The full checkout also exercises the mixed forest regression. The three direct jobs are batch14-routing, batch14-controls-firefox and batch14-controls-chromium.
