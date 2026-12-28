# Release notes

**MappoStudio Alpha 1 preview** · 0.4.0-dev · Schema 12 · Editor RL-17

> **Keep an editable copy.** Apply your changes, then choose **File → Save map**. Check your downloads for the new `.mappo.json` file. Before changing builds, reopen a copy with **File → Open map…** and check your latest edit. Keep your original.

## Try a first edit

1. Open the MappoStudio editor HTML in a desktop browser. Start on **High Pass** or choose **File → Sample worlds…** to explore a different map.
2. Click a building. Hold **Q** and drag it to an open, level spot. Release to try the move. Drag without Q to pan. Use the wheel to zoom and **0** to fit the world.
3. Try **Undo** and **Redo**. Save the map under a fresh filename. If a replacement prompt appears, **Save a copy** downloads applied changes and leaves your current map open. Finish any pending edits separately.

## What to explore

- **Generate a world.** Generation Studio opens with a fresh draft. Lock the seeds you want to keep and reroll the others. The Settlement Character seed varies building density, road density, commerce and wealth together. Choose **Use world** to bring the draft into the editor.
- **Reshape the landscape.** Adjust settlement boundaries, local streets, mountains, forests and waterways. In the editor, select a road or outline and press **V** to drag its vertices. Click **+** on an edge to add a point.
- **Edit individual objects.** Select a building or parcel to see its **Property use** tags. Changing the name leaves those tags intact. Choose **Review deletion** to see what else would change before you commit. Right-click an object for its actions. Press **Esc** to close the menu.
- **Check your controls.** Open **Quick start** for help. If the default keys above differ from yours, see **Settings → Keyboard shortcuts**.

## Which file should I keep?

- **Editable map** · **File → Save map** downloads a `.mappo.json` with applied edits and the saved view. Undo history, unfinished gestures and Studio drafts stay out.
- **Generation recipe** · **Save preset** in Studio downloads a `.mountain.json` for reusing settings, seeds and locks. Save the map separately to keep your hand edits.
- **Picture** · Choose **File → Export PNG…**, wait for the preview and select **Download PNG**. The image is for viewing or sharing. Keep the map file for editing.
