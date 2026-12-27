# RVIV-08 · Portable archive creation

Build the standalone editor using the [preview guide](../rco08/README.md). This change targets export on a live editor. The file format, external admission, history codec, recovery slots and offline workflow are unchanged.

The qualified host runs the same fresh archive validation and canonical ordering on every save. The portable writer flushes complete tokens to private blocks after 1,024 parts or 32,768 UTF-16 code units. A single large immutable fragment can form a separate block. A surrogate pair cannot cross a flush. Prepared arrays keep the same work charge using their logical part count. The original encoder remains available for the other native calls and as an independent output comparison.

A byte request writes into a single output array after the size is known. The encoder fallback uses block-sized copies. A text request checks the actual UTF-8 length of non-ASCII blocks and joins the text. The browser integration asks for text directly. Older adapters can still supply bytes through the original callback. Every save owns its buffers, including retries after a failure. Validated canvas JSON entirely within ASCII can be counted without allocating a throwaway byte buffer.

## Local checks

Use Node 24.24.0. Set PRIOR to the absolute path of verified RVIV-07E and CURRENT to this preview. Browser tests require Playwright with Firefox and Chromium. Set CHROMIUM to the Chromium executable if needed. Run the following from the source root.

```sh
set -eu
d=tests/rviv08
node --expose-internals "$d/limits.cjs" "$CURRENT"
node --expose-internals "$d/contract.cjs" "$PRIOR" A
node --expose-internals "$d/contract.cjs" "$CURRENT" B
for browser in firefox chromium; do
  node "$d/download.cjs" "$CURRENT" "$browser"
done
```

Compare the contract rows by name, excluding only side and input digest. The limits probe verifies exact work and failure outcomes, token and UTF-8 boundaries, very large fragments and interrupted writes. The download test saves through the editor and uses a fresh file input in another context. It checks the original normalized bytes including the workspace. Keep profiles separate from the quiet timing comparisons. See the checkpoint README for matched timing and broader regression commands.

For the Chromium zoom comparison, capture the second animation frame and the sharp restore separately. After the editor reads Crownreach, the toolbar command can schedule its moving frame after the historical check's initial readiness observation. The phase probe checks both before and after the background overview completes. Use the checkpoint scripts to compare exact digests at identical phases. This probe measures rendering identity only.
