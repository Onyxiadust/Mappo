# Compatibility

## Where to run the editor

Open the downloaded editor HTML directly in a desktop browser with JavaScript enabled. Use a mouse and keyboard, allow local downloads and work in one editor tab. The editor and built-in examples work offline. No account or installation is required.

**Test coverage.** Automated offline checks on Linux exercised reporting and diagnostics in Firefox 153.0 and Chromium 158.0.8127.0 with editor RL-17. These checks do not establish full platform support. Windows, macOS, branded Chrome and Edge, Safari, mobile devices, touch input and long sessions on physical displays remain unverified for this preview.

## File limits

- **Maps** · Use supported Schema 12 `.mappo.json` files up to 20 MiB. The editor checks content and required features as well as size. Schema 11 and older maps have no import path here. Keep the original editor and files for earlier projects. Future preview builds may change compatibility.
- **PNG images** · Choose whole numbers from 64 to 4,096 pixels on each side, with at most 8,388,608 pixels in total. A 4,096 × 2,048 image fits. A 4,096 × 4,096 image exceeds the total.
- **Sample gallery** · Built-in maps use browser gzip decompression and WebP thumbnails. Storage and clipboard permissions can differ for local files.

## How to use recovery

1. Open **Settings → Map recovery**. Enable **Save automatic checkpoints this session**. After editing, wait for confirmation that your latest change is protected.
2. Save any open work before restoring. In the same browser profile and editor location, check **Replace my open map with a checkpoint** and choose **Restore latest** or **Restore previous**.
3. Check the restored map and use **File → Save map** to keep a portable copy.

The two checkpoints are shared across maps and tabs in the same browser storage area. Newer edits can replace both. Each copy can use up to 20 MiB in IndexedDB, subject to browser quota. The fallback storage limit is 1 MiB per copy. If storage fails, download a map immediately.
