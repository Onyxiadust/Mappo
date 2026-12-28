# Privacy and bug reports

**You decide what to share.** MappoStudio runs locally. It does not submit a bug report or upload your map automatically. Downloads stay wherever your browser saves them. Review the file before sharing, especially if that folder syncs to another device.

## Report a rejected move

1. Leave **Settings → Diagnostics → Monitor lag spikes and activity** on. After the error, stay in the same tab and map. Open **Settings → Report a bug…** before making another edit.
2. Describe what happened, how to repeat it and what you expected. For example, “On High Pass I held Q and dragged a house across the road. The editor refused the move on level ground.” Leave private details out of your notes.
3. For a fuller reproduction, choose **Include failed actions** and check that the latest entry matches the error. If comfortable sharing that earlier map, select **Attach map at last failure**.
4. Choose **Download report**. Inspect the JSON file and send it privately through your testing contact if you want to share it. **Copy summary** copies only the build and notes. Closing the form discards your notes.

The separate **Copy error report** button beside an editor error copies technical details about the failed request. Paste into a private document first and review it for sensitive content.

For slowdowns, use **Settings → Diagnostics → Export diagnostics** in the same tab. For a slow Studio preview, return to the editor first. Both downloads offer the same optional attachments. Large requests may be incomplete. Warnings without an edit, Studio failures and crashes do not produce replayable commands. They may still appear in diagnostics.

## What does a report contain?

**Default diagnostics** include build details, browser and operating system families, browser major version, display size and scaling, map counts, timestamps, recent action names, error codes and timings. They exclude the map, typed text, raw error messages and seeds. A bug report adds the notes you enter.

**Optional attachments** start unchecked. Permission resets after use or closing the panel.

- **Include failed actions** can expose up to 12 rejected requests, including private text, IDs, coordinates, geometry and error details.
- **Attach map at last failure** adds the map at the most recent recorded rejection. It may contain content you later removed. Only this latest failure has a historical map available.
- **Attach current map** adds the map with applied changes instead. Either map can reveal names, labels, artwork and the saved view. Choose only one.
- **Include generation seeds** shares available numeric seeds from the latest Studio preview or accepted generation. A preview can differ from the open map.

## What stays on this device?

Monitoring starts on by default. The normal threshold is 50 ms. **Record detailed timings** starts off and can slow the editor. Browser storage can retain monitoring preferences, timing summaries and up to 500 lag spikes across maps and sessions. Saved shortcuts, favorites and other editor preferences can also persist.

The tab holds up to 48 recent actions, 20 error summaries, 120 draw measurements, 32 qualifying Studio runs and the latest available seeds. Detailed failed actions and the most recent failure map stay in tab memory. Replacing a map resets its failure history.

**To stop recording**, turn off monitoring. **To remove recorded diagnostics**, use **Clear** in Diagnostics. To delete both recovery copies, use **Settings → Map recovery → Clear checkpoints** and confirm. These controls leave downloaded files alone. Delete unwanted downloads separately.
