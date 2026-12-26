# RW-16 · Generation Studio draft recovery

Repair batch 01 covers GEN-09, GEN-10, GEN-12, GEN-13, GEN-16 and GEN-20. It changes only how Studio handles previews, controls, and replacement. Saved documents remain at Schema 12 and portable preset formats are unchanged.

## Try it

Generate the default seed 42 world. Inspect Settlement 3, set local density to 0% and apply the preview. Expect 111 parcels and 173 buildings. With a separate unsaved city open, choose **Use world**. Save a copy, cancel, or press Escape. Each exit should retain the edited draft, its local Undo and the original city. Confirming replacement should close Studio only after installation succeeds.

Enter 4294967296 as the building seed. The previous world stays visible, but Use world and Save are unavailable. Correct the seed to 42 or select **Restore last preview**. The local edit and its Undo should still work. **Reset draft** deliberately reloads the opening settings. Choosing terrain and water starts a different stage and removes incompatible local Undo entries.

## Reproduce

From the project root or the delivered Source directory, use Node 24.24.0. The build and recipe tests run offline. The two browser tests need Playwright with the Firefox and Chromium executables installed. CHROMIUM may point to a compatible local executable. Each browser runs in its own process.

```sh
set -eu
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RW-16.html
pin=$(node -p 'require("./tests/rw16/reference.json").sha256')
node --test tests/rw16/recipe.test.mjs
node --expose-internals tests/rw16/studio.cjs "$app" "$pin" firefox
node --expose-internals tests/rw16/studio.cjs "$app" "$pin" chromium
```

Each browser checks the local edit, the old city and its downloaded copy, correction and recovery, Undo, terrain-only installation and an intentional return to regional editing. It compares all six assigned seeds to the completed preview and exported recipe for an immediate and a subsequent reroll. For the available land, water and plan locks it checks the new assignments, cancels the pending generation and checks the restored seeds and lock. It also enters invalid fields, exercises disabled rerolls, corrects the fields, and fails on uncaught browser errors or network requests. Run the two browser commands one at a time on memory-constrained hosts.

The full workflow runs rw16-studio-firefox and rw16-studio-chromium in separate jobs. The package check for the older RDG-06 export is independent. This batch does not change older groves, history budgets or the file-open workflow.
