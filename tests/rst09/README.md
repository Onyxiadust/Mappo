# Royal Steam 06–09 · Desktop file management

MappoStudio 0.4.0-dev uses Schema 12. The standalone HTML keeps browser downloads
and per-session recovery consent. The same editor inside the verified desktop
wrapper uses a restricted preload bridge. See the [Windows guide](../../desktop/START-HERE.txt).

## Storage and recovery

- RST-06 records the last ten admitted or saved destinations in the desktop
  profile. Renderers receive temporary IDs and basenames. The main process
  resolves the ID, rereads the selected file and waits for editor admission
  before binding Save. Forget and Clear history remove paths, never maps.
- RST-07 checks the destination, its identity, modification stamp and digest.
  Save As asks before replacing an existing map. The main process verifies
  a copy of the prior bytes in the profile before the final replacement.
  A failed backup stops the overwrite. A failed final rename attempts to
  restore the earlier backup without overwriting intervening changes.
  The previous copy is indexed by a hash of the canonical map path. Reopening
  it or a checkpoint creates an independent document. Renaming a file does
  not transfer its backup. Keep the original recent entry to use its copy.
- RST-08 turns on desktop checkpoints for applied changes by default. The local
  preference survives restart. Opening the initial example does not rotate
  recovery. A generation marker identifies an unsaved checkpoint at startup.
  Restoration requires the existing consent, generation recheck, validation
  and dirty-work prompt. Settings can disable checkpointing, review either
  generation or clear both. No map, workspace or preset format changed.
- RST-09 provides native dialogs for PNG, World presets and reports. Viewing
  an image or report is read-only. Report text is displayed as an excerpt.
  Presets still use the Studio reader. Export writes reject map destinations,
  incompatible content and unsupported extensions. Export limits are 36 MiB
  for a PNG within the editor pixel budget, 20 MiB for a preset before Studio
  checks, and 64 MiB for diagnostics including optional map snapshots.

Use local folders and a single writer. File checks cannot serialize other
applications racing the final OS rename. Recovery uses two slots shared by
the profile. Previous map files are separate and may consume disk space
until removed manually. Neither history clearing nor clearing checkpoints
deletes those files.

## Verification

Follow the [desktop build instructions](../../desktop/README.md) with the
current preview. Run the file fault cases and packaged smoke and guard
drivers. The native, first, restore, studio and guard cases cover previous
copies, missing files, report privacy, native preset exchange and a forced
renderer crash. Check compatibility with Willowmere and a fresh browser
round trip. Verify interactive dialogs, permissions and recovery on Windows
before wider distribution. Use disposable copies throughout.
