# RCD-02 · Isolated slider previews

From Source use Node 24 and Playwright with Firefox and Chromium.

```bash
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RCD-02.html
node tests/rcd02/browser.cjs firefox "$app"
CHROMIUM=/path/to/chromium node tests/rcd02/browser.cjs chromium "$app"
bash tests/rcd02/regress.sh
```

The browser test opens the same six-settlement preset as RCD-01. It drags Commercial activity, Wealth, Road density and Building density without applying the intervening proposals. It checks the paint operations on the overlay canvas independently of the on-screen count. Only the active control may contribute shop awnings, roof outlines, street markings or changes in home occupancy. No full validation job should start during a drag. Each release checks the pending settings together. The test compares the draft, applies it, checks the four retained settings and undoes the edit.

The regression script runs the prior small RCD-01 and REX-10 worker fixtures from this directory with the new digest, leaving historical test pins unchanged.
