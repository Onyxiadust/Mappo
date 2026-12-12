# RS-14A | Protect pending work and saved cities

Six approved repairs follow RS-10A on 3cef6dc8. The [standalone identities](../metrics/royal-stewardship-rs14a-candidate.json) cover the candidate and its comparison renderer. The API, Schema 12, archive formats, work budgets and opt-in recovery limit are unchanged. No migration or release.

## Evidence on the offline standalone

| Entry failure | Change | Verification in Firefox 153 and Chromium 141 |
| --- | --- | --- |
| Generate replaced a positioned functional stamp after Save | The collection reports armed and positioned placement as pending. The replacement dialog owns Escape. Save still exports accepted content only. | Rotate, scale, position and save. Check the exclusion notice, cancel replacement with Escape and with the button, then explicitly discard. |
| Changing the access-loss option erased eight road nodes | Invalidate a pending review while retaining unsubmitted points. Return keyboard focus to the map when drawing. | Toggle the option after eight clicks. Review with E, apply with E, then undo. |
| A bad radius invalidated earlier marks | Check the displayed 0.1–100 m range at pointer down and retain that radius for the entire stroke. | Valid marks survive negative, blank, zero and oversized input. Apply includes only the two valid radii. |
| Delete during image footprint drawing targeted the old selection | Keep drawing and placement keys with their tools and block the selection deletion command. | Delete produces no review. E reviews the footprint and the original building survives cancellation. |
| A new island overwrote the redrawn exterior | Complete the selected ring once, then extend the resulting polygons on the correct part. | Redraw part one, add an island, preserve part two and compare geometry across Undo, Redo, Save and Open. |
| Fit with a collapsed map cleared the saved camera | Defer fitting until layout has dimensions. Keep the current camera or save a valid fallback with fit on load. | Save immediately at zero map height and again after restoring the viewport. |
| A valid 851,480-byte checkpoint failed the standalone decoder | Verify each generation through normal Open on an isolated editor host. The current editor never adopts a verification copy. | Restore the previous 360-building and latest 400-building city. Compare each complete exported project by SHA-256. |

The original Siege S04 also exercises the open river tool. It builds banks for one route. Starting an extra part or hole discarded the first route. Both unsupported continuation buttons are now disabled for this tool. Completing the route still creates the original banks. Use another river for a separate route. Shoreline and island controls remain available for polygon drawing.

Road and brush failures were one draft-preservation item. The [offline regression](../../../scripts/development/royal-stewardship-rs14a.mjs) separates them and checks the river variant for a total of eight scenarios. After building, run it with chromium and firefox separately. The existing RS-01, RS-02, RS-03 and RS-13 checks also cover replacement, two-generation storage, interrupted drawing, cross-browser reopen and lifecycle behavior.

Recovery uses a fresh editor for each verification. This adds work for opted-in users and does not promise that every file below 1 MiB is valid. Both generations still require full admission. Revert this batch and its build identities together to roll back. Keep RS-14 sign-off open for reassessment. Separate observations about clockwise image footprints and small-screen menu focus remain outside this batch.
