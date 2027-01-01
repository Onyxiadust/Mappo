# RS-14B | Editing integrity

The owner approved six Royal Siege repairs on RS-14A (`05a36534`). The [candidate record](../metrics/royal-stewardship-rs14b-candidate.json) identifies the standalone and comparison renderer. Changes are confined to editor behavior. Schema 12, the public API, bridge deletion policy, geometry validation, work limits and history format are unchanged.

| Finding | Behavior and verification |
| --- | --- |
| S10 | Review names water deletion and counts retiring bridge spans from the actual effects. Check a customized bridge with Delete, cancel, then review from the Water panel, apply and undo. A deletion can still remove the customized span. |
| S12 | Lock catalogue fields and actions during Review. Main Cancel unlocks the draft for a new Review and disables Apply, also covering S20. Check that the second reviewed name and width are saved. |
| S13 | Prefer the selected building when opening the catalogue. Reopen on building 50 after 49 and verify the exported assignment. Explicit target changes inside the desk are still supported. |
| S14 | Normalize image outlines with the land ring helper before computing image placement. Retain rejected points for Backspace. Repair a crossing and apply the clockwise outline. |
| S15 | With the current ring empty, Backspace or the back button restores the last completed ring in click order. Back through a second part, repair the first, redraw the second and apply both. Earlier parts in accepted geometry stay outside the draft stack. |
| S21 | Block source creation, removal and switching during an unfinished stroke. Finish or stop drawing first. Check the exported operations of both groves. |

Run `npm run build`, then `node scripts/development/royal-stewardship-rs14b.mjs chromium` and repeat with `firefox`. The five scenarios combine S12 and S13. Run the RS-14A script in both browsers for preservation coverage. The checks use synthetic cities and the offline standalone.

Eight original findings still require work. S01 and S16 are partial. S09, S17, S18, S22, S23 and S24 remain open. RS-14 performance sign-off remains separate. To roll back, revert the batch with its build identities.
