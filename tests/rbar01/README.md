# RBAR-01 · Editor toolbar

The main editor no longer displays the Tools and Export shortcuts. Neither shortcut was relocated. The existing File menu is unchanged. Water and bridge controls retain their inspector references even when the toolbar trigger is detached. The alternate full-controls layout is unchanged.

Build the offline 0.4.0-dev editor with Node 24. The checks use Playwright and its Chromium browser. CHROMIUM can point to a local Chromium executable.

```sh
npm run build:preview
npm run verify:preview
node tests/rbar01/toolbar.cjs "chromium" artifacts/preview/MappoStudio-RBAR-01.html
node tests/rbar01/browser.cjs "chromium" artifacts/preview/MappoStudio-RBAR-01.html
```

The toolbar test checks five widths, visible order, clipping, both removed control IDs, the original File menu and PNG dialog, Water, Bridges and Settings. The browser test checks the release identifier, diagnostics export, recovery, Undo and Redo.
