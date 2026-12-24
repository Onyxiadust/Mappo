# Offline worker proof

Run with Python 3.12 and Playwright 1.62.0. Use Playwright's Firefox and Chromium packages or set `FIREFOX` and `CHROMIUM` to their executable paths. Use a fresh report filename for each run. From the project root, repeat the command with `--browser firefox` and a different output path.

```sh
python -Bu tests/rco01/workers/check.py \
  --browser chromium \
  --sha256 f8be4c1dd4c07d184eadee434c4930d78d689b631f0cb132e5098388513df81a \
  --output workers-chromium.json \
  artifacts/rrs/MappoStudio-RRS-05.html
```

For another trusted candidate, supply its own path and the expected digest from the independent build receipt. The check verifies the input, navigates to a byte-identical standalone in a temporary directory, hashes the inline script actually loaded in both pages and checks the file after each run. Chromium also exposes the full navigation body for hashing. The pages have no network access. Each runs in its own fresh browser context.

The browser test observer runs before startup and leaves the source untouched. It records each real Blob worker and matches results to requests. Successful startup alone is insufficient.

- A decorative building placement on High Pass must return a matching preview and show a valid placement.
- A pan on Old Trails, followed by zoom if needed, must deliver a requested ground tile with a populated RGBA buffer and typed marks.
- Wildmere must enable Use world with completed terrain and regional plans for the requested land seed.

A separate test page deliberately refuses only the Placement worker constructor. The editor must show its click-to-check fallback, and the same worker validator must reject the missing worker by name. The report passes only when both the untouched worker path and this negative control behave as expected. No damaged editor is saved. This is a worker-availability check. Camera timing, full drawing equivalence and worker cancellation are covered separately.
