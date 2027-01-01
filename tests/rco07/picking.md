# RCO-07 selection checks

Use Node 24 with the RCO-06 parser dependencies. Run from the repository root with trusted builds only. Set `REF` to the sealed RRS-05 editor, `C` to the direct RCO-07 editor, `H` to its independently verified SHA-256 and `E` to a fresh evidence directory.

```sh
node --expose-internals tests/rco07/picking.cjs "$REF" "$C" "$H" "$E/picking.json"
```

The runner rejects historical candidates, verifies both editor hashes before and after execution and refuses to replace an existing report. It exposes actual application bindings inside the editor factory before mounting. The panel fixture supplies DOM fields, an animation queue and a repaint counter. Hit geometry, hover decisions, indexed inspection, edit transactions, undo and persistence run the editor's own functions.

## Calibration

To reproduce the original baseline, set `RDA20` to the sealed RDA-20 HTML and run the historical probes.

```sh
node tests/rrs/performance/picking.cjs "$RDA20" "$REF"
node tests/rrs/performance/rv5/index-check.cjs "$RDA20" "$REF"
```

The direct check pins both probe sources. It replays the original input sequence and assertions against RRS-05 using the scoped adapter. It compares both editors' indexed and full-plan results in order. The calibrated digest includes the coordinates, zoom, kind, ordered targets and settlement hits. The runner also checks the original Studio handoff, save and reopen behavior, permission decisions, isolated lock, authority meter and handle layouts.

## Additional coverage

- The renderer and picker must use the same radius on 750 tapered crowns. On Fernford and Wildmere, 360 picks compare source filtering, centres and boundaries against an independent nearest-centre scan at three coverage settings.
- Twenty-two priority cases include a direct roof over a junction, a competing nameplate, nested regions, strong and weak settlement edges, a hole, a bridge, a parcel, an access path, cycling and a preview-only target.
- A four-metre building move on Old Trails checks accepted, moved, undone, redone and both reopened states. Pointer events queued before the transaction must resolve against the new view. The tests check index identities, handle geometry, stale hover cancellation, coalescing, duplicate hover suppression and unchanged accepted revisions and saves during hover.

Canvas damage and browser pointer handling have separate tests.
