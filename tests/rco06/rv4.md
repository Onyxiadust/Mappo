# Camera regression probes

Use Node 24 with the same pinned parser and canvas dependencies as RCO-05. These tests execute the selected local editor in memory. Supply only trusted, independently verified files.

Run from the repository root. Set `RDA20` and `REF` to the sealed RDA-20 and RRS-05 editors. Keep the verified MappoStudio-RRS-05.html beside RDA-20. Set `C` to the camera build or the selected preview, `H` to its verified SHA-256 and `E` to a fresh evidence directory. Run one editor at a time.

```sh
REFERENCE_SHA=f8be4c1dd4c07d184eadee434c4930d78d689b631f0cb132e5098388513df81a
node --expose-internals tests/rco06/rv4.cjs "$RDA20" "$REF" "$REFERENCE_SHA" "$E/rv4-reference.json"
node --expose-internals tests/rco06/rv4.cjs "$RDA20" "$C" "$H" "$E/rv4-candidate.json"
```

The first report calibrates the test adapter. The second exercises the direct build. Both reports must produce the same frozen transcript. The active report additionally identifies eleven live probes and two historical controls. The runner rejects any other historical stage and refuses to overwrite evidence.

## Why an adapter is necessary

The thirteen RV4 probes in the maintained performance regression suite use old comment markers, whitespace and a single function wrapper to extract the code under test. Those boundaries disappear during consolidation. The adapter resolves actual declarations by scope and name in the inline editor. Navigation and cliff rendering still execute inside the application factory with its original startup order. Historical layer code must match the complete syntax tree of the old fixture before it runs. The current editor has no such layer. Its movement probe observes real foreground and background document copies. The two absent controls, boundary-check and layer, run only on the separately authenticated RRS-05 file. The report labels those observations as historical.

Each original probe runs in a separate process. The adapter selects the relevant code and binds the document-copy observer in memory. The tests verify the suite digest and every assertion expression. The RV4 transcript must match the original RDA-20 versus RRS-05 output byte for byte, including conditional checks. To reproduce that transcript, run `node tests/rrs/performance/regression.cjs "$RDA20" "$REF"` and take the bytes from the start of the `rv4/spike-check` line up to the start of the `rv5/compare-ink` line. The two RV5 probes are outside this stage.

## Additional checks

- Render Hearthwick from an existing fixture. Require a cold atlas capture and an identical cache hit. Compare four fallback paths against fresh full renders with matching options. Verify that a later pan supersedes the 64 ms ground job and a full paint cancels it.
- Run the editor's worker source through a message queue with transferable buffers. Request 192 distinct ground tiles. The newest region must stay warm and exactly the first 32 keys must be requested again. This exercises the 160-tile ground cache independently of the 192-entry camera atlas.

The simulated worker checks are deterministic. The [browser suite](live.md) covers actual worker lifecycle and canvas behavior. The [performance comparison](perf.md) measures elapsed time and process memory separately.

## Zoom and cache identity

```sh
node --expose-internals tests/rco06/zoom-key.cjs "$C" "$H" "$E/zoom-key.json"
```

This independent check renders Hearthwick with the real application camera and atlas. It requires a cache hit when independent wheel sequences finish within eight machine epsilons of the original zoom. All overlapping pixels must match after an eight-pixel pan. A quarter-pixel phase shift, a 1% zoom change at fixed projected origin and a newly opened scene each require fresh captures. The test also crosses the 1.25 cascade detail boundary by eight machine epsilons and requires a fresh capture even at that tiny difference.
