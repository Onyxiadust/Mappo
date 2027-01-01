# RS-14C | Water and interaction repairs

Approved after RS-14B on `0ece7c09`. The [build identities](../metrics/royal-stewardship-rs14c-candidate.json) bind the standalone and the reference renderer. The public API, Schema 12, work limits, history format and geometry admission rules stay in place.

| Siege | Behavior | Verification |
|---|---|---|
| S09 | During a water edit, a separate wet span on the same road or path no longer keeps a newly dry single-interval bridge alive. The existing retirement authority, effects and validation still apply. | Merge two roads crossing two lakes. Remove the lakes in each order, then repeat with movement. Only the wet span remains after the first deletion. After the second, the road remains with no spans. Check Undo, Redo, Save/Open, locks, overlapping water and unrelated dry decks. |
| S16 | Toolbar zoom returns keyboard focus to the map during footprint and other active map drawings. | Zoom while drawing an image footprint. E starts Review. Escape cancels. |
| S17 | The context menu measures itself again after Insert expands or collapses. Focus follows the scrollable menu. | At 1366 × 768 navigate with Home, End and Right. Check the active button and the menu stay inside the viewport. |
| S18 | The editor omits the automatic access-loss flag for water translation. Explicit API requests retain their original validation. | With the option checked, use a numeric move and ArrowRight. Check the stored preference and unaffected entities. |
| S22 | The dashed route stays open. The bank outline still closes. | Observe the dashed canvas path on a zigzag, then review and apply the river. |
| S23 | Add island uses the part selected in Water. The advanced Land drawing tool keeps its own polygon field. | Select the second shoreline, draw an island without editing Land, then undo. |
| S24 | Cache a presentation-only ordering of parcel slots by ID. Preserve other slots, picking and saved entities. | Compare canvas hashes before and after reversing parcel input and reopening. Repeat the original illustrated order replay in each browser. |

Run `npm run build`, then `node scripts/development/royal-stewardship-rs14c.mjs chromium` and repeat with `firefox` for S16–S24. S09 adds a shared-carrier regression to `tests/native-waters.test.js`. The browser replays on the original two-lake fixture and the illustrated save are separate local checks. Private project data is excluded.

An additional diagnostic run forcing the current loader across both preview and water suites exposed three pre-existing mismatches. The junction arc count, 1024-copy history comparison and Format2 refusal expectation also fail on unchanged RS-14B in that configuration. The targeted current-engine bridge and connectivity checks pass. No assertions were relaxed.

This does not retroactively remove previously dry bridges on Open. Single-deck movement repair and multi-interval rules remain in force. S01 access-only movement still exhausts Review. Performance sign-off is separate. To roll back, revert this batch with the module and standalone identities.
