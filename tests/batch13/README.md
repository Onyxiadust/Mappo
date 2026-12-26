# Batch 13 · Make appearance imports and reviews match their result

Theme snapshots use the existing untracked library representation. Only explicit installations qualify for combined updates. Older saves retain their recorded status because a previously enrolled snapshot is indistinguishable from an intentional installation. No changes to map or pack formats.

Keep preserves the current effective recipe, including a previously unmodified recipe, while moving the tracked base to the incoming revision. Required removed recipes stay available locally. Superseded images are offered for removal only when the proposed catalogue has no remaining entry that uses them. The user still selects each removal.

## Local checks

Run in the checkout or extracted Source directory with Node 24.24.0. The offline browser tests use Playwright 1.62.1. CHROMIUM can point to a local Chromium executable.

```sh
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-BATCH-13.html
pin=$(node -p 'require("./tests/batch13/reference.json").sha256')
node --expose-internals tests/batch13/world.cjs "$app" "$pin"
node --expose-internals tests/batch13/browser.cjs "$app" "$pin" firefox
node --expose-internals tests/batch13/browser.cjs "$app" "$pin" chromium
```

| Case | Check |
| --- | --- |
| HIS-11 | Install both a theme snapshot and a tracked style. Only the latter appears as an eligible destination after reopen. Reject a forged snapshot destination. |
| HIS-12 | Compare Keep and incoming, with and without prior overrides. Protect referenced removals. Check Undo and Redo. |
| HIS-13 | Fill 256 resource slots, switch between choices, explicitly free a superseded image and reopen. Reject cleanup of shared resources. |
| HIS-14 | Compare the manual user list to the eight IDs shown before and during Review. Inspect 8 m red and 9 m blue pixels, catalogue width and saved state. Test resource-only edits. |
| HIS-15 | Inspect a red 9 m settlement roof within a blue 3 m city. Enabling its height override preserves the resolved appearance. |
| HIS-16 | Reject 31 m, an empty height and an invalid hexadecimal value. Correct both and check the archive. |
| HIS-17 | Check multiline author, license and description in all three downloads, then edit and repeat. Export leaves the city untouched. |
| HIS-18 | Choose valid, rejected and valid files in the same dialog. Check the title and available actions each time. |

The full repository includes the Batch 07 import accounting regression. Direct jobs are batch13-appearance, batch13-themes-firefox and batch13-themes-chromium. Historical reconstruction uses frozen copies of the previous five modules.
