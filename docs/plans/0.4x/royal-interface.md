# Royal Interface

## RI-02 · The Royal Navigator

In the main editor, use the following controls with the map focused.

| Control | Action |
| --- | --- |
| Wheel or trackpad | Zoom around the pointer. Reduced motion skips easing. |
| W A S D | Pan the view. Diagonal motion keeps the same speed. |
| Middle drag or Space and left drag | Pan without selecting an object. |
| Double-click an object | Focus the object. Double-clicking a custom pivot still resets it. |
| F or the target button | Fit the selection. |
| 0 or Fit world | Fit the map. |
| [ and ] or the camera arrows | Visit the previous or next view. |
| M or the folded map button | Show or hide the overview. Click or drag inside it to recenter. |
| Arrow keys | Nudge a selection or a selected vertex. |

The full-controls layout retains its existing keyboard preferences. The compact editor keeps up to 100 previous views per open map. Continuous key holds, drag gestures and wheel bursts each take one history entry. Moving after going back starts a new path. Replacing the document clears view history. Map Undo and Redo are independent.

The overview draws a simplified version of the accepted map. Its base image is cached for the current render plan. Camera movement updates the viewport outline without rebuilding the geometry. Camera history and the minimap are local to the open editor and add no fields to saved files.

## RI-03 · Delayed cursor tooltip

Pause over an object in Edit mode for 450 ms to see its type and, when available, its label or name. The tooltip uses the existing hover target and ignores pointer input. Movement, navigation and editing dismiss it. Selection priority, overlap cycling and filters are unchanged.

## RI-04A · Add to map

Open **＋ Add** in the left toolbar to choose from nine illustrated tools grouped under Structures, Land, Infrastructure and Nature. Hover or focus a choice for a description. Escape or a click outside dismisses the menu.

Forest opens Vegetation and props for visual tree painting. Road is the only Infrastructure choice. Keep paths and junctions outside the Add menu and its future placement features. Their separate editing tools remain available.

## RI-04B · Live placement

Functional buildings, decorative buildings, parcels, settlements and regions follow the pointer after selection from Add. Amber indicates a pending check, green indicates valid placement and red explains a conflict. Shift-drag sets a rectangle. Escape discards the draft.

A separate worker checks the latest footprint against a copy of the map. A click checks the actual position in the editor before committing new records in one undoable edit. Changes to existing records retain explicit review. If background checks are unavailable, the hint explains that clicking checks the position. Right-click insertion keeps its review workflow.

## RI-04C · Continuous placement

Enable **Keep placing** to reuse the footprint, dimensions, height, frontage and orientation for another placement. Each Add session starts with the checkbox off. Each successful creation is one Undo step. Undo and Redo keep the current settings while repeat placement is active. Escape ends the session and leaves accepted placements on the map.

With the map focused, R turns the footprint 90° and Shift+R turns it 15°. Shift-drag resizes along the current axes. Buildings use their existing rotation and land uses its polygon outline. The editor checks each new position against the latest accepted map. An invalid click keeps the draft available to reposition.

## RI-04D · Skipped

No recents or automatic last-used settings.

## RI-04E · Building appearance during placement

Both building choices in Add use a single panel with dimension, orientation and visual height sliders, roof style, material, color swatches, and Keep placing. Physical height stays at 3 m and functional frontage is automatic. Visual height affects shadows only. The building preview uses the roof renderer, with a colored placement outline. Inherit uses settlement and region character for each untouched field after the background check. A new session starts with no overrides.

A successful placement commits the footprint, any automatic access and explicit roof settings together. The existing canvas appearance format stores only the overrides. Undo and Redo restore them with the building.

## RI-05A · Live building checks

Moving a selected building, rotating it or dragging its resize handles in the compact editor shows an amber outline while checking, green for a valid edit and red with a reason for an invalid one. The building popup stays open. A background check on an isolated map copy cannot commit the change. Release checks the final position again. Strict single-building edits follow the Commit routine drags setting. Connected changes and edits requiring additional approval remain in review. Escape cancels the drag without an Undo entry.

## RI-05B · Transform handles and vertex insertion

Axis arrows move the selection, the circular arrow rotates it and the bullseye marks the pivot. Resize cursors follow the visible edges and corners. Hovering briefly explains each handle.

In the compact main editor, press V to edit vertices. Only then can hovering over an editable edge reveal the insertion plus. Press V again or Escape to leave vertex mode. Ordinary selection and transforms cannot add a vertex.

## RI-05C · Smart snap trial

The compact building popup has one Smart snap checkbox for the session. It starts on. Hold Alt before or during a drag to bypass it. Moving a single building aligns the outer bounds or center with nearby buildings, up to four pixels or 0.75 m. Rotation aligns the longest edge to 15° increments or to nearby roads within 2°. Dashed guides and the live hint identify the alignment. Explicit grid, geometry and angle settings take priority. Placement, resizing, vertex edits and saved data formats are unchanged.

## RI-05D · Quick duplication

Ctrl-drag a building to place a copy, or select a building, parcel, region or settlement and press Ctrl+D, then click. Escape cancels. A failed click leaves the preview ready to reposition. A failed drag ends without a copy. Alt bypasses building alignment. Copying a territory copies its boundary without copying its contents.

Quick duplication leaves the clipboard alone. The editor captures the building's resolved roof for the new ID. The copy uses the existing replication and appearance history so one Undo removes the new footprint, its appearance and any new access records together.

## RI-07A · Layers

Open Layers in the map toolbar. Each row shows the number of objects in that layer. The eye hides or shows them. The padlock keeps objects visible and lets clicks pass through to other layers. A locked object cannot be selected or changed by a connected geometry edit. Hidden layers are excluded from picking and snapping.

The focus icon temporarily isolates one layer. Switch directly to another row, or exit using the same icon, the toolbar chip or Exit isolation. The previous visibility choices and locks return. Escape closes the panel without changing the view. Layer choices belong to the current editing session and reset on map replacement. They never enter map history or saved files.

## Main editor · Floating Add button

The map fills the space formerly used by the left toolbar. The large plus beside the camera controls opens the same nine Add choices. The tool search and collapse control are gone. Existing keyboard shortcuts and contextual actions remain available.

## Firefox · Placement preview cancellation

Rapidly canceling Add tools could terminate Firefox's page process while a placement worker was starting. Escape now drops the preview and its queued work immediately. One worker finishes any in-flight message, ignores superseded results and processes only the latest request. It reloads the isolated host when the accepted document changes and shuts down after 15 seconds of inactivity.

Regression check in Firefox — choose Road, Lake, River, Parcel, Settlement, Region, Functional building and Decorative building in order, pressing Escape after 250 ms each time. Repeat four times. Check that the map still accepts a building, flags an overlapping copy and allows placement again after Undo.

## RI-07B · Map display

Display sits beside Layers. Artistic shows map artwork, Hybrid adds geometry outlines and Physical shows the geometry alone. Toggle building labels, roof detail, vegetation and props, or built-in road, water and ground textures. Physical view temporarily disables artistic controls. Isolation hides vegetation until the previous layers return.

Shadows, light direction, intensity and color update the view without overriding custom roofs. Reset display restores Artistic, enables detail and returns to the map’s own lighting. These settings reset on map replacement and stay out of the save and Undo history.
