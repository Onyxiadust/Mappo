# Royal Handbook — MappoStudio native editor

Development build 0.4.0-dev · Schema 12 · API 0.75.0.
Historical handbook baseline: qualified Royal Lexicon 61e56e739c3d00b592b8cae4d00b0a6b1cb8c3ad, Native Qualification [47423014261](https://github.com/xbwtyz/Mappo/actions/runs/47423014261). Not a release or deployment.

[Manual inspection checklist](native-inspection.md) · [Developer API](../api/0.75.0/reference.md) · [Campaign](../plans/0.4x/royal-renovations.md)

## Place settlement anchors

Open **Generation Studio → Settlement** and enable **Realism · Settlement anchors**. The default stays on Royal Diversity. Set **Centers** to one, two or three. Each center needs at least one building. The numbered circles show the actual frontage chosen for each anchor. Use **Centers & sites** to hide or show them.

- **Market** favors wider streets. **Crossroads** favors connected junctions. **Administrative center** concentrates buildings near a public core.
- **Religious center** favors a smaller ring. **Village green** and **Castle** favor larger rings and nearby open sites when space allows. Choose corresponding civic buildings or spaces separately in **Landmarks**.
- Adjust **Influence** from 25% to 200%. The building count under each control shows how many buildings the anchor attracted. A higher value gives it a stronger claim on surrounding sites. This is a weight, not a population quota.
- Select **Place on map**, then click or tap the preview. The requested location snaps to a distinct eligible site. The percentages run from west to east and north to south across available frontage. **Auto** restores automatic positioning. For towns above 500 buildings choose **Refresh preview** after making changes.
- Choose **Save preset** to keep the anchors in a version 4 recipe. Older builds may reject it. Turn Realism off to remove anchors and return to the applicable earlier preset version. **Use this town** applies the actual preview after normal replacement consent. A saved map contains editable results. Keep the preset separately for future generation.

## Connect settlement centers

Open **Generation Studio → Roads → King’s Highways · Realism**. This turns on settlement anchors. Put your main destination at Center 1. Use **Settlement → Place on map** to move each center. The primary network links their actual street frontage.

1. Choose any combination of north, east, south and west. East and west start selected. Clear all four to link only the centers. With one center and no exits, the center's street alone becomes primary.
2. Move **Prefer smoother turns** toward 0% to favor distance or toward 100% to favor straighter approaches. A network with only one path may keep the same route.
3. Use **Customize road hierarchy** to adjust widths. A civic building may require a wider approach. Use **Refresh preview** above 500 buildings.
4. Use **Show on preview** to trace all primary roads, one center or exit, or hide the overlay. The lettered circles mark exit endpoints. Hide Landmarks if a label obscures the line.
5. Save a preset to reproduce the plan. Choose **Use this town** to apply the preview. Roads and junctions remain editable, including the approach stubs. The guide lines and letters are preview aids. Connect another road to an exit manually to continue beyond it.

Natural layouts extend approaches beyond the town envelope. Shaped layouts keep them inside the chosen boundary. Disabling highways retains the anchors. Disabling Realism removes both features. Older builds may reject v5 recipes.

## Draw a plateau or basin

Open **Terrain** and choose a supporting surface. For a first plateau, use Ground and enter a rise of 25 metres. Choose **Draw elevation band**, then click at least three points on unoccupied ground. Press **E** to review and **E** again to apply. Backspace removes a point and Escape cancels the drawing.

Select the plateau, click **Use selection as support** and draw a smaller outline entirely inside it. A rise of 35 metres puts the new surface at 60 metres. A negative rise cuts into its support. Absolute elevation lets you enter the final height directly. Keep boundaries separate and clear of buildings, parcels, roads, paths, junctions, water and bridges.

**Terrain view** switches between Relief for shaded cliff faces, Cartographic for precise outlines and Elevation for absolute height colours. Labels show the final height followed by the change from the supporting surface. The editor starts in Relief each time you open it. The views share the same coordinates and history.

Keep a separate copy of an existing city before adding terrain. Terrain uses format 9. Cities with ramps use format 10, which older versions cannot open. See [terrain editing and compatibility](../api/0.75.0/integration.md).

## Build a mountaintop town

1. Draw the terraces before placing structures. Leave room for roads and paths.
2. Draw a road entirely on one level. Keep both shoulders and the ends clear of the cliff.
3. Place a functional building near the road. Review the proposed base elevation, entrance and access path before applying. Select an object to see its supporting surface. Use the Terrain filter to select the ground underneath.
4. To build on another level, start a separate road there. Connect it to the first road with a ramp.

A building cannot overhang a cliff. A parcel cannot enclose a different surface in its filled area. Use this build to reopen towns on terraces. Older Royal Relief builds reject occupied terrain.

## Connect two levels

Place one junction on each side of a cliff. In **Terrain**, choose Road or Foot and set the width in metres. Choose **Draw ramp**, click the first junction, click any bends and finish on the other junction. Use Backspace to remove a bend or Escape to cancel. Check the grade and press **E** to apply. Uphill chevrons mark road climbs in amber and foot climbs in teal. To change bends, select the ramp and edit the road interior points.

Connect one parent and child at a time. A road needs at least four metres of horizontal route per metre of rise. A foot ramp needs two. To climb 20 m, draw at least 80 m of road or 40 m of foot route. Keep bends and landings clear of the rim and cross it exactly once. Use a level street for building access.

Review a height change or a translation to move a band with its descendants, buildings, parcels, junctions, roads and access paths. Check every affected record before Apply. If one ramp endpoint moves, its bends and opposite endpoint stay fixed. The edit fails if the resulting climb or access is invalid. Occupied terrain cannot be rotated, resized, reshaped or deleted.

## Mountain water and terrain artwork

1. Draw the levels first. Choose **Terrain → Draw elevated lake** and trace a shoreline that stays on one surface. Use **E** to review and **E** again to apply. A basin below ground works too.
2. Set the river width in **Royal Waters**. Choose **Terrain → Draw cascading river**. Click a route from the source across one or more nested cliffs. End below the last drop. Cross each rim once with both banks clear of corners. Review the number of waterfalls and their drops in metres. Redrawing a bank updates the falls.
3. Draw a level road or path across the water to create a bridge. Keep the full deck and landings clear of the cliff. Use a separate ramp for a change in road elevation.
4. In **Relief**, imported city and regional ground fills also cover terrace tops. They keep their world alignment and blend with the height shading. Use ground paint for details. Elevation and Cartographic keep their map colours.

Height edits include affected waterways and decks. A translation carries water wholly on the moving terrain, including its nested shelves. If a river crosses the moving outer boundary, reroute it clear first. A river spanning cliffs needs a single channel without islands, with consecutive drops in one downhill direction. Oceans remain outside terrain.

Keep an earlier backup for older builds. Water, bridge, terrain and ramp records retain their existing Schema 12 formats. Earlier readers can reject mountain waterways. Waterfalls are derived from the banks and height changes. They have no separate save record or fluid simulation.

## Export a map image (RCV-11)

Open **Export PNG** on the top bar. The preview starts at 1,920 × 1,080 pixels. Choose **City and vegetation** to fit the accepted city and scattered objects with a margin. **Current view** keeps your map center and includes the full canvas area. A different aspect ratio can reveal extra map along one axis.

Change the pixel dimensions, choose **Preview**, then **Download PNG**. Each side can be 64–4,096 pixels with up to 8,388,608 pixels overall. For 4K, enter 3,840 × 2,160. To frame a square, try 2,048 × 2,048.

The PNG uses full artistic detail and all accepted layers, including layers hidden in the editor. It excludes pending edits, selections, handles, warning symbols and session display overrides. Apply artwork changes first if you want them included. If the accepted city changes during export, close and reopen Export PNG. Use Save native for an editable project.

## Adaptive navigation (Royal Velocity)

Open **Workspace → Adaptive navigation**. It starts on for each session. After eight camera frames the editor can temporarily simplify surface textures during slow pans and zooms, then reduce decorative roofs and shadows if needed. Artistic and Hybrid views return to your chosen quality when you stop. Physical view, your saved map and PNG exports keep their existing behavior.

Turn it off to use the original zoom-based overview. Distant maps can still simplify while moving. This setting affects only the open session.

## Render quality (RCV-10)

Open **Workspace → Render quality**. In All controls, look beside the Display settings. Quality is a session preference. It does not change your city, history, artwork files or physical picking.

- **Balanced** is the default. Procedural roofs smaller than 6 CSS pixels across use a single lit base color without ridges or shadows.
- **Performance** uses the same shortcut below 16 CSS pixels. Try it while navigating a crowded city.
- **Maximum quality** retains full procedural shading, shadows and terrain transitions at every settled zoom, subject to your individual detail controls.

Zoom in to restore the detail. Attached and matched images keep their existing precedence. On parcels without an appearance layer, Balanced skips edge fades thinner than half a device pixel and Performance skips them below one device pixel. The normal ground tile, parcel outline and paint remain visible. Physical mode uses the original inspection view.

Turn on **Show roof diagnostics** to see the most recent scene draw time, detailed and simplified roof counts, culling and cache reuse. Scene draw measures synchronous work submitted to Canvas. It excludes the remaining editor overlays and the browser’s final display work. Counts exclude image-covered buildings. Uncached entries still render. The cache is discarded when its scene or lighting inputs change.

## Try the Creator Desk (RCV-09D)

Open **Style Packs → Creator Desk**. Choose a theme and download its JSON file. Close Style Packs, then open **Palette → Themes → Import theme**. Select the file, review the proposed changes and choose Apply. Undo reverses the import in one step. Downloading alone leaves your city untouched.

For illustrated roofs, enable the matching rule during import. It starts on Skip. The samples target rectangular buildings near 8 × 8 metres. Other shapes can still use the theme’s procedural colors. Local images and manual choices take priority. Pine March also offers an empty woodland source. Choose Add empty and then paint the area yourself. Themes are snapshots. Use **Export theme** to share a revised copy.

To commission a texture or roof, download the corresponding brief and edit the art direction. For structured files, choose the matching format, download its schema and valid example, and use the importer listed beside them. The invalid example deliberately includes an extra `cityGeometry` field. Remove it before retrying. Imported appearance files never need your map coordinates or project history.

## Update tracked theme parts together (RCV-09C3A)

Open **Palette → Themes → Update tracked theme parts** and choose one update-bundle1 JSON file. Materials, appearance and artwork start at **Skip**. Choose **Update existing** for wanted parts; choose each material destination explicitly. Only already installed/tracked matching families with strictly newer incoming revisions qualify. A snapshot theme's appearance/artwork is not automatically enrolled; native tracked installation remains in the individual controls.

Use **Focused part**, **Focused change** and **Decision** to review base/current/incoming values. Existing local recipes, appearance pins and artwork deletion choices keep their native rules. Palette Keep preserves customizations/required removed recipes; untouched base recipes can still refresh. Artwork cleanup starts off and only lists superseded unused images eligible for removal. Existing manual users, matching references and shared images remain protected.

**Review selected updates → Apply updates** accepts every selected part together, with one Undo. A failed final part accepts nothing. Selected base revisions can advance even when you keep all visible local values. Matching rules and groves stay unchanged, though updated artwork can change matches or fallbacks. Cancel releases the file and preview without accepting changes. Apply or Reload a pending scatter draft first, even if its panel is closed; Close retains that draft.

Keep original update files: this route provides no complete bundle export or old-pixel reset. A wrapper adds no saved theme identity, ownership or city format. Existing individual updaters and portable saves remain available.

## Combined themes with scatter settings (RCV-09B4)

Open **Palette → Themes → Export theme**. Select up to four accepted vegetation/prop sources to include their settings. Selecting none exports the existing theme1 file; selecting sources exports theme2. Painted areas, custom masks, suppressions, city identities and prop images stay out of those profiles. Their nested author/description/license fields are empty because the city does not retain those claims.

In **Import theme**, each profile starts at **Skip**. Choose **Add empty source** for the profiles you want. For each custom prop slot, use the shared slot picker and destination list to choose an existing decorative stamp or a built-in prop; install custom props separately first. Switching a profile to Skip clears its mappings. The single preview can show an appearance sample, which does not predict placement.

**Review → Apply** accepts all selected theme parts and new empty sources together, with one Undo. Existing groves and the physical city stay intact. The result lists the added source names. **Open Vegetation and props** selects the first new source and leaves drawing off. Paint, draw polygons (E finishes drawing), erase or exclude areas, then Review and Apply that distribution as a separate edit. Undo paint returns to empty sources; Undo theme removes those sources and reverses the other theme changes.

Apply or Reload any pending scatter draft before opening Themes, even if its panel is closed. Close retains that draft. Ordinary theme exchange does not update a tracked combined theme or replace existing groves. All saved formats and limits remain unchanged; applied cities still open in09B3, which safely refuses the detached theme2 file itself.

## Scatter settings presets (RCV-09B3)

Open **Visual detail → Vegetation and props**. **Export selected source preset** copies the selected accepted source's seed, density, cell size, spacing, complete variant weights/ranges and ordinary clearance settings. Apply or Reload any pending draft first. The file excludes painted areas, custom exclusion masks, hidden identities, city coordinates, physical stamps and image pixels. Name and supplied author/description/license are file-only claims. Keep original artwork and stamp files separately.

**Import scatter preset** reads one settings file, shows every setting and gives one appearance-only sample. For each custom prop slot, explicitly choose an existing decorative stamp or a built-in prop. Matching names never choose a stamp automatically. The slot picker reuses one destination list even with many stamps. No asset is installed, and the sample does not predict where objects will fit.

Click **Add as new draft source**, then **Paint → Review distribution → Apply reviewed detail**. Adding alone changes no accepted data and arms no drawing tool. Profile and painted area become one ordinary scatter edit/Undo action. Or Review and Apply without painting to save an empty source's settings; it consumes one of64 source slots and creates no instances. A new source identity, destination obstacles and mapped stamp size can change placement even with the same seed. Minimum spacing remains within each source; overlapping groves can overlap each other.

Cancel before Add releases the file and mappings without changing the painter. After Add, **Reload saved sources** or **Cancel review** discards the ordinary draft; **Close** hides it and retains its work. Save includes accepted state only. Apply or Reload the draft before another preset exchange. Changed/replaced cities invalidate an open import, and an already staged stale draft requires explicit Reload. Built-in pines still point north without rewriting stored rotation ranges; filled live polygons, E to finish drawing only, persistent pending areas and separate Review/Apply remain.

The file is an independent whole profile for a new source. There is no preset shelf, tracked family, update operation, existing-source replacement or tracked combined-theme ownership. Combined theme2 exchange is described above. Schema12/scatter1 and portable envelopes1–8 stay unchanged. Applied cities open in the preceding09B2 build; that build safely refuses detached preset files. Schema11 migration remains excluded.

## Combined theme snapshots (RCV-09B2)

Open **Palette → Themes → Export theme / Import theme**. A theme bundles selected material collections and city slots, authored procedural defaults, catalogue artwork and optional rectangle-only matching rules. It is an independent snapshot; importing again creates another copy.

Export from accepted state: select collections and their current city slots, choose artwork, optionally include authored appearance and rules, and enter theme name/claimed metadata. **Include selected dependencies** explicitly adds collections/artwork needed by selected bindings/rules. No physical city data, painted areas, scatter, building assignments, regional/object overrides or update-tracking bases travel with it.

Import: choose one theme file. Include/exclude collections and artwork; Keep current or Use incoming for supplied material slots and individual appearance fields. Unmentioned settings stay. Matching starts **Skip**; explicitly Add disabled or Add enabled only after reviewing its dependencies and destination matches/fallbacks. Existing custom overrides, attached images, manual artwork and per-building Procedural modes retain priority. **Include required dependencies** resolves visible selection requirements; it never silently chooses existing art by name.

Preview the whole choice on the map, **Review theme**, then **Apply theme** once. Undo/Redo reverses/replays the complete transaction, including any newly pinned owned procedural settings. Existing artwork update ownership remains; imported art is untracked. Save/Open uses the usual single city file with existing formats1–8. Theme name/metadata are file-only; retain source files. The example is a tiny technical fixture, not a finished demonstration theme. Reusable scatter presets and combined-theme updates remain deferred.

## Tracked artwork updates (RCV-09C2)

Open **Palette → Artwork catalogue** for **Install tracked artwork**, **Update tracked artwork**, **Manage tracked artwork** and **Export updateable artwork**.

1. Export selected accepted catalogue entries as a new artwork family at revision1, or choose an externally authored artwork-pack2 file to install. Installation adds unassigned entries; existing assignments and rules do not change.
2. For an update, choose a strictly newer revision of the same family. Compare installed base, current and incoming entry definitions. Local edits, local deletion and explicit Keep choices stay pinned; Use incoming explicitly replaces the complete entry and clears its pin. New entries require explicit selection. Removed source entries are kept as ordinary local artwork unless explicitly deleted; referenced entries cannot be deleted.
3. Preview current/incoming swatches and the map. Superseded unused images stay by default; optionally select eligible images for removal to save capacity. Shared images still used elsewhere are protected. Read affected manual/automatic users and fallback counts, then Review and Apply one reversible edit.
4. Save the city normally to retain tracking, current images, assignments and rules in the same file. Manage → Untrack removes only comparison metadata. Undo/Redo uses the existing bounded session history.

One family may track32 entries/32 resources. Keep the original pack: the saved comparison baseline contains image fingerprints and definitions, **no historical pixels**. There is no Reset to old artwork or complete historical-pack export. Exporting current artwork creates a new family, not a new release attributed to the original author. Author/license text is a supplied claim. Ordinary artwork-pack1 imports/exports remain available without acquiring tracking ownership. Envelope8 saves require this build; older builds safely refuse them. There is still one portable city save. Later combined themes and scatter settings remain deferred.

## Start safely

Download the standalone HTML from the exact successful Native Qualification browser artifact, extract it and open in Firefox or Chromium. It runs offline. Use a disposable city or a backup for experiments. Generate a seeded city or enable the roads-only playground. Generate and Open native replace the current world; save important work first. Use Save native to export the accepted project as JSON. Open native accepts only Schema 12; no older-save migration. Undo/redo is bounded session history, not a substitute for portable backups.

## Editing model

Single-click an object to select it. Shift-click to adjust a selection; C cycles overlapping objects at the hovered location. Right-click for contextual commands and overlap selection. The inspector shows object facts and eligible primary actions; More commands and Advanced tools expose additional controls. Zoom with the wheel, drag unoccupied space to pan, use Fit city or Focus selection to frame objects.

A LIVE gesture is a detached, unvalidated drawing. Release or finish drawing to request a verified REVIEW; the accepted city is unchanged until Apply. Read all effects, particularly access changes and retirements. E applies the current review; Escape cancels. Some drawing modes use E first to review, then E to apply. Optional routine gesture auto-commit only applies to eligible strict root-only operations; dependent edits, topology changes and other consent-bound changes still require review. Refusal leaves accepted geometry intact. Save exports accepted state, not an unfinished draft.

## Default keyboard shortcuts

Bindings Q/E/C/X/Y/WASD/arrows/V/P can be customized in editor preferences. Click the map to focus it first. Text entry, modal targeting and pending-review guards take precedence.

| Input | Behavior |
| --- | --- |
| Q + left drag | Move selected objects in eligible editing tools |
| W/A/S/D or arrow keys | Nudge by configured metres; E applies reviewed movement |
| X / Y | Toggle world-axis movement constraint |
| E | Apply current review; finish/review eligible drawing or placement |
| Escape | Cancel current gesture, review or targeting; exit vertex mode when idle |
| V | Enter/exit vertex mode on one eligible selected object |
| P | Restore selection-center pivot in ordinary Edit |
| C | Cycle objects overlapping the hovered map location |
| Delete | Review object deletion; in vertex point mode, review selected point deletion |
| Backspace | Remove the latest point during eligible drawing drafts |
| Ctrl/Cmd+C | Capture reusable selection clipboard |
| Ctrl/Cmd+V | Start mouse-positioned paste |
| Ctrl/Cmd+Shift+V | Preview numeric-offset paste |
| Ctrl/Cmd+Z / Shift+Ctrl/Cmd+Z | Undo / redo accepted edits |

## Move, rotate and resize

Select one or more eligible objects, hold Q and drag, or use numeric offsets. Geographic containment or administrative membership does not implicitly add objects to a group. Rotation uses the top-right circular grip; drag the pivot to set a custom center, or press P to reset. Transform handles track the selected geometry. Local building axes follow its rotation.

Ordinary boundary grips move supporting exterior sides; a corner moves two adjacent supported sides. Non-box exterior edges have their own physical grips that move the selected edge perpendicular to itself; zoom in for short or crowded edges. Unsupported corner combinations may omit corner grips; use vertex controls or numeric scale instead. **Holed buildings are the exception:** side and corner resize grips scale all rings and entrance points together about the opposite side/corner, using the rotated local frame when applicable. Territory boundary grips and independent vertex edits do not automatically scale holes. A hole can still be edited separately in vertex mode. Strict access recovery may refuse a transform if no valid connection is found.

## Create and replicate

Right-click open map space, Insert → Building (decorative or functional), Parcel, Region or Settlement. Set available dimensions and initial building orientation, then position the draft and click or E to review. Decorative buildings have no required entrance; functional insertion requires verified service. A valid-looking ghost is not proof of legal placement.

Select eligible buildings, parcels, regions or settlements. There is no separate eight-object limit; replication is subject to native world capacity and measured Review/Apply work budgets. Ctrl/Cmd+C captures the source; Ctrl/Cmd+V begins a mouse stamp. Click or E to review, E to apply. Repeat paste without copying again. Numeric paste and reflected-copy options are available under the copy controls. Copy offsets use the native coordinate envelope (up to 200,000 m per axis between legal positions); actual destination geometry must remain within ±100,000 m. Changing or deleting captured source records or their access companions invalidates the clipboard; opening or generating a world clears it. Copied disconnected buildings stay disconnected. Connected copies require legal service. Selected parent/child administrative links remap to the new copies; external parents stay linked to originals, and unselected contents are not recursively copied. In-place territory mirror is not supported.

## Vertices, holes and polygon parts

Select a single area, road or access path; V enters eligible vertex editing without refitting the camera. Click a different selectable object to exit vertex mode and select it normally. Empty-space clicks and panning preserve vertex mode, and vertex controls take priority. Pending reviews must be applied or canceled first; selection dropdown, overlap cycle and context selection remain guarded until exit. Pan and zoom remain available. Choose Control points, Polygon edges or Insert on edge / segment. Click a control; Shift-click toggles multiple points or area edges. Drag any selected control to move the selected endpoints together; shared vertices move once. Road/path endpoints use dedicated topology tools, not arbitrary vertex deletion. Right-click within the 14 CSS-pixel capture zone of an unambiguous eligible edge in vertex mode and choose Insert vertex here. The point is projected onto the edge; endpoint/ambiguity checks prevent unintended insertions. Numeric insertion fraction remains available. Review and apply before further editing.

For a selected building, parcel, region or settlement, right-click that object and choose Add hole or Add separate polygon part when available. Click the new ring's vertices; E reviews, E applies, Escape cancels. Backspace removes the last draft vertex. The original rings remain intact. For multipart holes, the clicked polygon determines the target; Advanced tools → Land Liberation also allows explicit polygon number. Geometry and existing access must remain valid. Do not confuse Add hole with full Replace selected boundary.

## Roads and access

Right-click Start road here where available, or use Create road. Click positions or existing junctions to draw a network segment; finish and review with E. Separate networks are allowed. Drag a selected junction toward another to review a weld; inspect resulting topology before Apply. Road shape controls manipulate interior points. Right-click a road and choose Split road here to review a cut at the mouse position projected onto its nearest centerline segment. Click within 9 screen pixels of an unambiguous interior vertex to promote that exact point. E applies and creates a shared junction between the two connected pieces, preserving remaining vertices. Existing access stations are preserved/remapped by the native engine. Road endpoints, ambiguous targets and invalid or protected cuts are refused. Numeric split distances are cumulative from the start. Topology controls also handle numeric split, merge and retirement when eligible. Not every crossing or junction width change is supported.

For an eligible functional building, Frontage → Pick exterior edge on map allows explicit entrance selection. Existing access must either remain valid or be recovered under the chosen permitted operation. Use explicit disconnect/reconnect/regenerate commands when intended. Strict is the default: no automatic disconnection or demolition without the appropriate verified authorization. Disconnected functional buildings are valid editor state, not connected service.

## Administration, deletion and diagnostics

Land tools expose explicit administrative links, eligible parcel consolidation and an occupant census. Spatial occupation is not ownership. Moving or copying territory boundaries does not automatically move their contents. Select a region/settlement and Delete or Review deletion: its boundary and eligible administrative links are retired, not its member objects. Mixed territory group deletion remains unsupported. Protect records with the existing rule/lock tools; permissions are not a bypass of structural integrity.

On refusal, inspect the exact diagnostic code, plain-language guidance, listed involved records and per-strategy causes. Focus involved records highlights accepted positions, not a fabricated failed destination. Some checks cannot identify a specific record. Expand Exact failed request (copy for bug report) and copy the JSON. Save the native archive, record the build commit, tool, selection and gesture, and include a screenshot. A failed candidate is not proof that all possible edits are impossible.

See the [inspection checklist](native-inspection.md) for manual verification. Automated qualification covers representative behavior, not every possible city or edit.


## Create and share styles

Open **Style Packs → The Creator’s Handbook** for offline authoring instructions, clean surface/edge PNG templates, a labeled guide and starter recipes for all sixteen supported surfaces. Selected export name and authorship lets you set metadata and create a new pack family. See the [public Creator’s Handbook](../reference/palette/1/creator/README.md) for the complete no-code authoring/export/import path, independent examples and AI handoff.

After installing a style pack, select it in **Style Packs → Apply pack to city defaults** to review all surface assignments together. Surfaces with multiple recipes require a choice. Missing surfaces, regional/object overrides and existing ground paint retain their settings. Apply is one Undo/Redo action.

### The Forgotten Streets

Open **Generation Studio → Roads → Forgotten Streets · Realism**. This enables settlement anchors. King’s Highways is optional.

- **Keep extra local links** controls the percentage of eligible spare links to keep after connecting occupied streets. Zero still permits loops formed by required frontages. Even 100% lets empty branches disappear. A branching plan can have no spare links.
- **Narrow quiet streets into alleys** applies the alley width to local streets with at most two frontage sites. Center, landmark and highway roads are protected. Turning this off retains any narrow roads from the original layout.
- **Use 1.5 m walking shortcuts** narrows extra links. They remain editable public roads, with no pedestrian-only restriction.
- **Shorten unused street ends** cuts excess length past the last site where space allows. A street serving a single building can remain a dead end.

Teal shows alleys and violet shows extra links. The count below the controls reports the changes. Use **Refresh preview** for towns above 500 buildings. Disabling Forgotten Streets keeps anchors and any highways. Save a v6 preset to reproduce these choices. Older builds may reject it.

### The Organic Frontier

Open **Generation Studio → Settlement → Organic Frontier · Realism**. This enables anchors and works with either road option. Start with **Natural** for a perimeter that follows the streets. To keep a specific outline, choose **Draw a boundary** with organic, grid, branching or hybrid streets.

- **Edge taper** varies density toward the outskirts. Higher values also favor sites farther inside shaped boundaries. At zero, placement retains the original anchor ranking before any requested clusters and grouping.
- **Outlying clusters** requests up to four groups of at least three buildings each. The counter reports how many fit. Small settlements and closely spaced centers can leave too little room.
- **Group open sites** concentrates a share of each center’s existing allowance around a common. Set **Open sites** above zero to see an effect. A common is a group of vacant sites. It adds no park object.

Blue rings mark cluster origins and green rings mark commons. **Centers & sites** shows the border and individual vacancies. Refresh the preview after changing towns above 500 buildings. The same seed and controls reproduce the result. Save a v7 preset to retain the controls. Switching off Organic Frontier keeps the anchors and selected road options. Earlier builds may reject v7.

### The Landholders

Open **Generation Studio → Parcels → The Landholders · Realism**. This enables anchors and shows **Lots**. You can combine the feature with any of the Realism road and boundary options.

- **Street influence** favors narrower frontage on wider streets and more width on quiet lanes.
- **Density contrast** gives less crowded properties more room. The generator counts nearby occupied sites and considers distance to a center.
- **Division variation** shifts and angles the dividing lines between adjoining plots. Low values favor even divisions. The original lot frontage, depth and variation controls still apply.
- **Set back intersection corners** reserves space along the corner facing the side street. Gold highlights eligible lots. A vacant site at the junction can prevent the next property from qualifying.

Hover over a lot for street frontage, maximum depth and area. The panel reports the number of parcels, including public spaces, and their average area. Above 500 buildings, choose **Refresh preview** after changes. Houses fit their revised lots, so building footprints can change. Roads, addresses and entrance locations stay fixed for the same underlying plan. Save a v8 preset to reproduce the settings. All parcels remain independently editable.

### The Master Builders

Open **Generation Studio → Buildings → The Master Builders · Realism**. It enables settlement anchors and works with or without The Landholders. For a direct comparison, keep the same seed and change one control at a time.

- **Front setback** moves entrances farther back at higher values. Street width and district preferences affect the final distance.
- **Street alignment** at 100% keeps fronts parallel to their street segment and blends the setback with nearby homes on that side. At 0%, a front may turn about six degrees toward the usable rear of its lot.
- **Architectural variety** gives mixed designs more chances to use a different footprint from the previous neighbor. Explicit shape and form mix choices keep priority. Variety also affects size.
- **Lot coverage preference** adjusts how much of the usable space a building occupies. The resulting area depends on parcel shape, size settings and required clearances.
- **Show entrances and paths** marks doors with light dots. Teal paths connect aligned fronts. Rust paths include a bend for angled fronts.

Civic landmarks and properties selected for stamps keep the original fitting rules. Above 500 buildings choose **Refresh preview**. Save a v9 recipe to reproduce the settings. Disabling the feature keeps the other Realism options. Older builds may reject v9.

### The Living Quarters

Open **Generation Studio → Districts → The Living Quarters**. Start with Mixed districts and Mixed footprints. Raise **District character** for narrower shops, estates with courtyards, workshop wings, repeated housing patterns and smaller outlying homes. Explicit footprint choices and district weights still apply.

Set **Neighbor influence** to zero for sharp boundaries. Increase it to blend proportions, height, setback and mixed shapes within 56 m of nearby districts. Purple circles indicate influenced sites. Larger circles show greater influence. Turn off the markers and district tints to compare the buildings directly.

**Narrow eligible workshop streets** marks artisan-majority local streets in orange and limits their width to the alley setting (2.5 m by default). These remain editable roads. Turning it off keeps any alleys from other generation settings. The checkbox works independently of character. To compare with the original geometry, turn it off and set character to zero.

Save the recipe as a v10 preset while this feature is active. Disable it to save using the earlier version required by the remaining controls. Applied towns use the existing map format.

### Survey a property

Right-click one building or parcel and choose **Survey property**. The same action is under **More commands** in the selection inspector. The plan shows the main building in dark green, its access route in orange and estimated free space in blue (front), gold (side) and green (rear). The approach from the road determines orientation. Lots without a bound path show one undivided estimate.

Select a building by role or choose **Parcel** to edit just the land. **Select property** groups the parcel and its uniquely contained buildings. Use the normal movement preview and review any access repairs before applying. Roads and paths stay out of the group selection. A building crossing a boundary or contained by multiple parcels is excluded. Survey again after editing to see its current association.

The survey uses the current geometry. Moving a building out of its lot changes membership. Roles are estimates and a clear patch still requires normal placement checks. The survey makes no changes to your save.

### The Master Masons

Open **Generation Studio → Buildings**. Choose **Mixed** for Footprint, clear any custom footprint weights, then enable **The Master Masons**. Existing fixed shapes, weights, civic designs, custom outlines and placed stamps take priority.

Use **Automatic** for a neighborhood mix. **Architectural complexity** unlocks more elaborate families where they fit. At zero, automatic designs are simple halls. **Footprint variety** controls the spread of proportions and how often the generator explores other families. Pick a specific design to request it everywhere it fits. A small property can receive a simpler design to preserve the entrance or keep wings usable.

Click a family name in the results to zoom to an example. Click again to visit the next one. Applied buildings remain editable with the normal vertex tools. Courts are openings through the footprint. The recipe uses generation preset v11 while enabled. Map formats and roof rendering are unchanged.

### Pitched roofs on existing maps and new buildings

In the artistic view, turn on **Building detail** and choose **Auto** under **Roof profile**. Zoom in to see the roof planes. Auto uses gables on elongated rectangles and hipped slopes on other shapes. Light ridges and hips mark crests. Dark valleys show where wings meet. Courtyards stay open.

Use **Temporary roof/light preview override** to compare profiles over saved styles. Gabled opens suitable ends on right-angled wings. Angled buildings keep hips. A very detailed outline (over 48 vertices per polygon including holes) or an unstable fit gets a simpler gable clipped to its shape. **Flat** remains available, and attached roof images take priority.

Move a wall, add an opening or rotate the building to change the roof. The drawing follows the footprint automatically. No roof vertices are added to the building or its save. PNG export uses saved styles and full detail. Temporary overrides are session previews.

### Roof materials and close-up details

With **Building detail** on in artistic view, zoom in and try **Tile**, **Slate**, **Thatch** and **Stone**. The patterns follow the direction of each slope. Tile has curved edges, slate has staggered joints, thatch has long fibres and stone uses broad slabs. At close range you can see individual worn pieces. Choose **Auto** for a mix across buildings.

Ridge caps, eaves and occasional chimneys and dormers appear before the fine texture as you zoom in. Fittings need enough space on a single slope. Narrow wings and simplified roofs may have none. Change the light direction to move the shadows, or switch roof shadows off. These details are drawn automatically and cannot be moved or selected individually. Existing maps use them without conversion.

### Generate a household

In **Generation Studio → Buildings**, enable **The Household**. Start with **Automatic** for a district mix or choose a storage shed, workshop, stable or secondary cottage. Set **Share of lots to try** to 100% for the most attempts. Increase frontage and depth if few pairs fit. Applied stamps and landmarks keep their own lots.

The building target counts main buildings. A main building can narrow to leave space for one detached building. The preview shows the total and detached counts. Click a type in the results to visit each example. Turn off outbuilding labels to omit their names from the map. New outbuildings have no required entrance or driveway. Check **Add entrances and driveways to outbuildings** to connect them. The default uses preset v13. Connected households use v12. Disabling The Household restores the earlier applicable preset version.

Both buildings remain editable and appear in the property survey. The main building always keeps street access. With the driveway option enabled, separate paths share the approach at the road. Moving one path does not automatically move the other. Use **Survey property** on either building to inspect both or select the parcel and buildings together. At high counts the map may reach capacity. Reduce the target to leave room for edits.

### The Inner Court

Go to **Generation Studio → Buildings → The Household** and enable **The Inner Court**. The main house sits behind the yard. Choose **L-shaped** for two outbuildings down one side or **U-shaped** for wings on opposite sides. **Enclosed** adds a gate lodge and shed at the street, with a passage between them. **Automatic** mixes these layouts. The detached building preference applies to the first wing.

Select a layout in the results to visit each court. The green overlay shows space between buildings, including the pedestrian route. Switch off **Highlight open court space** to hide it. Increase lot frontage and depth or try a smaller outbuilding if few compounds fit. Narrow sites can keep a single building or a pair.

Only the main house needs an entrance. Use **Add entrances and driveways to outbuildings** for inward-facing doors with connecting footpaths. A court is a group of separately editable buildings on one parcel. Use **Survey property** to select the group. Save the recipe as preset v14 to reproduce the layout. Turning off The Inner Court returns to v12 with paths or v13 without them.

### The Guilds

In **Generation Studio → Buildings → The Household**, enable **The Guilds**. Choose automatic district mix or a single property type. Click a result repeatedly to tour matching properties. Use wide, deep parcels and turn on **The Inner Court** to fit a second wing.

| Main building | Detached building | Extra court building |
| --- | --- | --- |
| Smith’s house | Smithy | Charcoal store |
| Merchant house | Warehouse | Counting room |
| Inn | Stable | Carriage shed |
| Farmhouse | Barn | Granary |
| Manor house | Servants’ quarters | Coach house |
| Chapel | Meeting hall | Vestry |

A lot too small for a pair keeps its original house. Only the main building needs an entrance. Names are optional map labels. These combinations describe architecture and do not simulate trade. Save a generation preset to replay the trade settings. Guilds uses preset v15 and existing map saves stay compatible.

### The Growing Estate

Under **Generation Studio → Buildings → The Household**, enable **The Growing Estate**. Choose a stage to preview how a property changes over time. The same seed keeps earlier additions. Select a stage result repeatedly to visit examples. Turn off **Highlight additions** to see the finished outlines.

| Stage | Highlight | What can grow |
| --- | --- | --- |
| 1 | Orange | A rear addition to the house |
| 2 | Blue | A workshop or other detached building |
| 3 | Purple | A second court wing or another bay on the house |

Each addition needs available space. A later wing can fit even when the main house has no room to expand. A detached side building without a driveway can turn slightly. Apply keeps ordinary editable footprints. Save a v16 preset to revisit the phases.

New generation omits automatic labels for stables, smith’s houses, merchant houses, charcoal stores and counting rooms even with household labels enabled. Opening an existing map preserves its labels.

### The Architectural Charter

Open **Generation Studio → Buildings → The Architectural Charter**. Select a district. Choose a preferred footprint and the percentage of sites where it should be tried. Use Mixed footprints with no fixed weights. Small lots can simplify a design. Complexity governs the other automatic designs. Wealth changes size and height. Set a district roof profile and material. Click a district result to tour examples.

With **The Household** enabled, the district percentage replaces the global share of lots to try. With **The Guilds**, choose a trade for the district or keep the global setting. Civic sites and custom stamps keep their designs. With expansion disabled, some properties can use default roofs when appearance capacity runs out. Check the preview count.

**Copy to all districts** applies the current rule everywhere. **Reset district** restores one district. **Save charter** exports only the rules. Enable the charter in another town and choose **Load charter** to reuse them. **Save preset** keeps the whole recipe including the charter in v17 or v18. The map retains editable buildings and roof settings.

### The Great Expansion

New charters enable **The Great Expansion** by default. Leave it checked for district roofs on every eligible building. Enable **The Household** and choose enclosed courts on wide, deep lots to see up to seven buildings on one plot. Driveways remain optional. Turn expansion off for v17 presets.

For a large settlement, use the standard coordinated move with clearance and reconstruction off. Crownreach Max supports moving individual buildings with Undo and Redo. Complex operations can still exceed work limits. Earlier builds may reject maps that exceed their appearance allowance.

### Survey land

Open **Terrain**, choose a 6, 12, 24 or 48 metre square and optionally enter the number of sites you want. Click **Survey visible land**. The overlay covers up to 24 × 16 whole squares near the center. Pan and survey again to sample another area. The grid stays attached to the land until cleared, replaced or invalidated by an edit.

Green squares are clear of mapped obstacles. Rust marks cliff edges, blue marks water and gray marks occupied land. Touching an obstacle counts. The count assumes one site per green square. Smaller squares can reveal narrow strips. A road approach or ramp estimate still needs route and placement checks. **Clear survey** removes the overlay. Surveying does not edit the map or save anything.

### Generate mountains

Open **Generation Studio → Terrain**. Choose a range with two to four summits, a long ridge or a broad plateau. The length controls the spine in metres. Adjust roughness, angle, seed and three to six levels. Five levels with a 20 m rise reach 100 m. Compare Relief, Cartographic and Elevation in the preview. Elevation shows all band heights. Selecting a generated band also reveals its height in Relief.

**Use this terrain** opens the preview as a new editable map. Save any work you want to keep before replacing a city. **Town** goes back to your town draft. **Close** leaves the open map alone.

Use **Save preset** and **Load preset** in Terrain to replay the starting landscape. A mountain preset records controls and seed. Use the ordinary map save to preserve later edits. Existing town presets still produce flat towns. Terrain-aware settlement and road placement come later.

### Generate valleys and mesas

Choose **Valley** for wide shoulders, **Ravine** for a narrow winding cut or **Canyon** for steep walls and bends. **Basin** makes a broad enclosed floor. **Depression** makes a smaller irregular hollow. **Mesa** raises a flat crown.

For a cut, enter a positive **Drop** per level. Five levels of 12 m put the floor 60 m below ground. Teal marks lower land, which stays dry. **Interior** sets the approximate floor or crown width as a percentage of the formation. Increase it for more level space. Narrow ravines can show zero whole squares on the preview grid. Use **Terrain → Survey visible land** at 6 m to check a smaller site.

New forms save as terrain preset v2. Existing mountain, plateau and ridge presets keep v1.

### Generate rivers, lakes and coasts

Open **Generation Studio → Terrain** and choose a formation.

- **Alpine lakes** connects a high lake to a second lake on the plain.
- **Basin river** descends between ridges into a sunken lake.
- **Coastal river** connects an upland lake to the sea across a low waterfront.
- **Cliff inlet** brings the sea inland between stepped headlands.

**River** sets metres of channel width per kilometre of map length. At 1,500 m, a value of 16 produces a 24 m channel. **Lake** scales the lake inside its supporting shelf. **Shore** reserves a low strip along coastal cliffs. Larger values leave more waterfront. **Levels** and **Step** determine the number and size of the drops. The preview reports the two endpoint elevations and actual width.

**Use this terrain** replaces the map. Royal Waters controls remain available for the generated water. Build roads across the river to create bridges. A clear survey square still needs an access check. Use a terrain preset to replay the initial landscape and a map save for later edits.

### Route a mountain pass

Open **Generation Studio → Terrain → Mountain route**. Terrain only preserves the previous landscape generator. Choose a road or foot route to reach the top or floor, or cross to the other side. A range crossing uses the saddle between summits. A basin route descends.

Roads are 3.6 m wide and default to an 18% grade limit. Foot routes are 1.6 m wide and default to 30%. Choose a limit of 5–25% for roads or 5–50% for foot ramps. Lower limits need longer runs. The generator follows contours and tries switchbacks where the ledges allow them. It leaves a level road between ramps. Routes avoid water.

Red highlights mark ramps and dark teal marks flat sections. Toggle the highlight to see the ordinary map. Check distance and steepest grade below the preview. If no route fits, try less rise per level, a larger landscape or a different seed. The open project stays unchanged until you use the terrain.

Save a terrain preset to repeat the route, or save the map to keep subsequent edits.

### The High Ground

In Generation Studio → Terrain, choose a Settlement plan. Choosing one on bare terrain adds a road climb. Change Mountain route to use a foot route or cross a pass instead. Terrain only clears the plan.

Lowland and highland favor lower and higher approaches. Valley rewards a broad floor. Defensive favors raised rims. Mountainside favors intermediate terraces. Summit seeks the highest reachable land, which may be a saddle. Waterfront requires water and warns when the central district is far from shore. Distributed spreads growth across elevations.

Choose 1–200 planning squares of 100 m² each. Gold marks the central district and teal marks other districts. The numbers match the district list. Up to six districts can reserve forty squares each. If space runs short, try a different route, a wider formation or fewer squares. These squares measure land area only.

Use this terrain replaces the open map with the preview, including the settlement and editable regions. Save the v5 terrain preset to recreate the planning markers and proposed roles. Existing map saves use their normal formats. Buildings and lots are a later step.

### The Terraces

Open Generation Studio → Terrain and choose Terrace homes. Compact, Village and Spacious set the preferred lot size. Choosing homes on bare terrain selects a distributed settlement and a road climb. You can change the settlement preference and use a pass or foot route. Select Districts only to return to planning.

Request 1–60 homes. Each home has a separate editable parcel, an entrance and a path to a level stretch of road or trail. The builder adapts lot depth to the available terrace and reserves space along its edges. Some districts may stay empty. The preview reports the number placed and any shortage. Try a smaller lot size, a longer route or a different district plan if space runs out.

Choose Inspect district, then Next district to examine pitched roofs and entrances before accepting. Full map returns to the landscape. Save terrain preset records these choices in v6. Use this terrain replaces the open map. Save the map itself to retain subsequent edits.

### The Hill Lords

In Generation Studio → Terrain, choose Estates and landmarks. Terrain mix draws from the landscape and seed. You can instead request hill keeps, cloisters, manors, courtyard inns, chapels, farmsteads, trading halls or smithies. A keep prefers a high, reachable terrace. Trading halls favor the water.

Request up to six estates within the property total. Each uses one parcel for the main building and its detached outbuildings. Only the main building needs a path. The ordinary lot selection applies to the remaining homes. If an estate needs more room than the available frontage offers, the preview reports the shortage and may fill the space with ordinary homes.

Inspect estate cycles through the compounds. Inspect district shows the neighborhood. Full map restores the landscape. Save terrain preset records the selection in v7. Save the map to preserve edits to individual buildings. No estates restores the previous terrace controls.

### The King’s Domain (RT-09)

Choose **Generation Studio → Current map**. Save the original first. The planner uses nearby public roads on level ground. On empty terrain, try **Suggest street** or drag a starter street at least 24 m long. This creates a separate road. It does not join the existing network automatically.

Red regions stay clear. Select an unlocked region to build inside it, or drag a reserve to protect another rectangle. New reserves become editable regions in the copy. Choose a site near the desired road to narrow the survey. Preview, inspect districts and switch between original and plan. Placement totals can fall short when land is scarce.

**Replan** can remove generated properties and their access paths in a selected generated district, including manual edits to records still marked generated. Lock important holdings first. **Save plan as copy** leaves your open project intact. Opening the plan requires explicit confirmation and resets history.

### The Landscape Charter (RT-10)

Open **Generation Studio → Terrain** and turn on **Independent seeds and locks**. Choose a water formation for the water control and a settlement for the civilization control. Lock terrain and roll water to compare river bends on the same ground. Lock both to vary district placement and architecture. Reroll unlocked skips inactive seeds. Locks protect seed values during rerolls. Changing the formation, grade or supporting land can still change downstream results. Switching to independent generation can change the initial river and settlement.

Use **Save preset** to preserve all three seeds and locks in a v8 .mountain.json file. Load the preset to reproduce the plan. With independent seeds off, saves use v1–v7 as before. Save edited worlds separately as native maps. A generation reset rebuilds the original recipe and discards later edits after replacement consent.

### Map capacity in Generation Studio

Expand **Map capacity** in a successful town, landscape or **Current map** preview. The report shows effective seeds, requested units, whole-map counts and remaining entity and relationship slots. An entity is a map object such as a road or building. Relationships record connections, ownership and access. The heading changes to **Low capacity** when either pool has less than 5% free. This warning does not change the limits.

The estimate for extra simple terrace properties assumes three objects and four links apiece. It excludes new districts, streets and outbuildings. Ground conditions and the editor’s work limits can lower the usable number. An existing-map request that cannot fit its minimum records is refused before placement. Reduce the requested count or choose a different source. The open map stays unchanged.

Flat towns, Terrain and Current map keep their existing controls and preset formats.

### Survey land in Generation Studio

After a successful town, landscape or current-map preview, open **Survey land** below Map capacity. The grid shows the proposed world with north at the top. Choose **Centers** for room to grow, **High ground** for elevated sites, or **Expansion** for ground reachable from an unlocked public road on the same level. Numbered squares mark up to three alternatives.

Select a site or another square to read its coordinates, elevation and local distances or see what blocks it. **Inspect 240 m** surveys the neighborhood in 10 m squares. Use **Overview** to return. The grid can include open land beyond the current development. Estimates reserve all regions, including the proposed districts. A missing road or water distance refers only to the displayed window. A promising square still needs a legal footprint and access. Surveying leaves the open map unchanged.

### Settlement hearts on terrain

In Generation Studio, choose **Terrain → Settlement hearts**. Select one to three hearts. Starting from terrain alone enables a climbing road, distributed districts and village lots. Switch back to terrain only or districts only to clear hearts. **Current map** offers the same controls for an additive plan. It needs a public approach or a starter street. Use Preview plan after changing settings.

| Heart | Site preference | Civic plot |
|---|---|---|
| Market | Broad frontage and water nearby | Trading hall |
| Castle | Elevated land and defensible edges | Keep |
| Religious center | Elevated ground with room away from edges | Temple |
| Administrative center | Broad approach and open core | Civic hall |
| Crossroads | Nearby road coverage | Courtyard inn |
| Village green | Open ground away from edges | Empty 8 × 8 m parcel |

Influence ranges from 25 to 200. Stronger hearts attract more planning squares and nearby growth when space allows. Automatic siting scores surveyed approaches. For a manual preference, enter percentages measured from the west and north edges of eligible frontage. A pin can move to a suitable site. It cannot force a building onto water, a cliff or a protected holding. A crossroads can use a busy stretch without a junction.

Numbered plots and matching district outlines show each area of influence in the preview. Use Inspect district for a closer look. Each civic building counts toward the property target. Requested estates count separately within that same target. A green uses a parcel without consuming a home. Small civic plots may omit outbuildings. Unsuitable layouts can return fewer homes or refuse a heart request. Try a larger planning area, a longer approach or fewer hearts.

Terrain with hearts use terrain preset v9. Save the terrain preset to reproduce the controls and district influences. Map saves keep the actual editable features. Influence colors and numbers appear only in the preview. Current-map plans use the existing map-copy workflow.

### The King’s Roads

In Generation Studio, open **Terrain** or **Current map**. Under **The King’s Roads**, choose Direct or Organic approaches. Starting without hearts adds a market heart. Choose up to three hearts and adjust their strength and positions. Choose any combination of north, east, south and west exits. These are outgoing road directions within the landscape. They do not mark a fixed map border.

The planner attaches each heart to a level approach and a local street. Stronger hearts get wider approaches and longer streets. Direct uses straight approaches. Organic tries a bend and variations in street angle. A requested crossing uses a straight approach between dry banks. Travel between levels still uses the existing climb or pass, including foot ramps if you chose a walking route. An existing map needs an eligible public junction or a starter street. A chosen site limits the search to nearby junctions.

- **Automatic bridges** allows either dry ground or a supported crossing.
- **Keep roads dry** rules out water crossings for new roads.
- **Require a bridge** needs a supported crossing for the first heart. A narrow ledge or a broad lake can make this impossible. Try another water seed or Automatic bridges.

On a landscape, look for orange approaches, teal streets, violet exits and gold bridge spans. Select **Inspect bridge** to cycle through the actual decks or hide the route highlight to see the map artwork. Use **Full map** to return. After opening a plan you can select and edit its native bridge spans. Check the property and estate counts for shortfalls.

The planner may decline a request when it cannot connect every heart or exit safely. Reducing the number of exits, moving a pin or changing the layout can help. Existing approaches restores earlier placement. A network-enabled landscape uses preset v10. Earlier terrain presets and native map formats stay unchanged. Current-map plans still require explicit acceptance or a separate copy.

### The Living Kingdom

In Generation Studio, choose **Terrain** or **Current map**, then select a shape under **The Living Kingdom**. Existing growth keeps the earlier generator. Natural, Circular, Elongated, Crescent, Clustered and Sprawling guide each district along its road. Terrain, dry frontage and protected areas can interrupt the outline.

* Raise **Compactness** to pull the district boundary inward. Raise **Frontage density** to favor road access and narrow the space between neighboring properties. Your lot size still applies.
* **Mixed quarters** favors trade by markets and crossroads, homes around other hearts, and workshops in outlying districts. Choose a single character to emphasize it throughout the plan. Civic plots and requested estates keep their own designs. Teal outlines mark residential districts, orange marks commercial districts and purple marks workshop districts.
* Request up to three **Outlying districts**. Their centers need at least 80 m of separation from earlier centers. The report distinguishes land set aside from satellites that received a property.
* **Leave open lots where possible** holds a free frontage plot after the first ordinary property in each district. Green outlines indicate gaps. They stay empty for this plan and remain available for later editing or development.

A smaller or steeper site can fall short of the property or satellite target. Try a longer street, more planning squares or smaller lots. Landscape preset v11 stores the growth settings. Saving a map keeps its editable geometry. District colors and gap markers are preview aids.

### The Royal Surveyors

In Generation Studio, open **Terrain** or **Current map**. Choose **Balanced frontage**, **Narrow rows** or **Broad plots** under **The Royal Surveyors**. Existing parcels preserves older behavior. The survey applies to ordinary properties, including shop and workshop lots. Hearts, greens and dedicated estates keep their own layout rules.

* Raise **Lot contrast** for more variation in frontage. Raise **Street influence** to prefer shorter paths to wider roads. Narrow rows can fit more buildings. Broad plots favor larger holdings.
* **Front setback** measures from the front parcel line to the door. A shallow lot can reduce the requested 1–5 m depth. **Road alignment** at 100 keeps the facade parallel to the local road segment. Lower values allow small turns, with a bend in the entrance path when needed.
* **Building fill** adjusts the building inside the available envelope. It is a relative setting. Inspect lot reports the actual footprint percentage.
* **Favor and clip corners** gives sites near junctions and bends priority and cuts back the exposed front corner. The survey can also widen the back of a lot where there is dry land clear of boundaries, neighbors and driveways.

Choose **Inspect lot** and **Next lot** for individual widths, setbacks, areas and coverage. Teal lines show ordinary boundaries, rust marks lots near road turns or junctions and gold traces paths. Save a landscape preset to retain the controls. Open a map save to edit the actual buildings, paths and parcels.

### The Grand Architects

In a new landscape or a plan on your open map, choose **The Grand Architects → Design properties**. Try spacious lots, broad subdivision and an enclosed court with compound chance at 100. Switch growth stages to see the first wing, service yard and mature property. Inspect property steps through the results. A small lot may get only a store or a single house. The report counts successful compounds and simplified footprints. Only the main building needs public access. Trade labels start off and auxiliary buildings remain unlabeled.

Choose **District charter** to set family preference, weight, complexity, wealth, compound chance, trade and roof style by district character. Save or load the same charter in Town Studio. Load a generation pack for custom building forms and district mixes. Town-specific routes, places and starting presets stay in Town Studio. Load the matching pack before importing a charter that uses extra districts.

Save the landscape preset to reproduce your design, including imported rules. Architecture uses version 13. Existing architecture keeps the previous preset format. A saved map keeps editable buildings with their individual roof settings.

### The Great Estates

Choose an estate and set **Estate grounds → The Great Estates**. On an existing map set Estates to at least one first. Choose **Terrain mix** to let each site suggest its use. Inspect estate steps through the properties and reports the level sides, nearby drops, road width and straight-line distance from the entrance to the nearest bank when water exists.

Farmsteads have a barn, granary and threshing yard. Hill keeps face a central bailey with towers and a rear donjon. Cloisters enclose a garden beside a chapel and vestry. Smithies separate the forge and charcoal store. Trading halls flank a loading court with warehouses. Service buildings can be edited separately without adding driveways. Ground colors and roofs are saved with the map. Grand Architects roof settings take priority when enabled.

Save a landscape preset to reproduce the site and layout. Specialized grounds use version 14. Classic retains the earlier recipe format. Estates count toward the requested properties and the report shows how many fit.

## Generation Studio · Quick start

Use the navigation across the top of Generation Studio. Switch directly between drafts without applying a preview.

| Workspace | Use it for | What is counted |
|---|---|---|
| World | Generate geography, settlements, routes, architecture and scenery together. Use **Go to** to find a stage. | Settlements and the actual parcels and buildings they support |
| Town | Design one settlement with detailed district, street, stamp and building controls. | Main buildings |
| Terrain | Build a mountain pass or place a settlement on selected terraces. | Planning squares and properties |
| Current map | Preview development on the map that was open when Studio launched. | Available sites on the source map |

Choose **Load preset** in any workspace. The file contents select the correct controls even if you renamed the file. Choose **Save preset** to keep those settings. Current map requires the source and offers **Save original** and **Save plan as copy** instead. Switching away clears replacement consent. Closing Studio discards temporary map marks.

### Town controls

In **Town**, choose **Randomize town** to preview a new river valley, alpine lake district or coastal estuary. **Use this world** installs the finished preview. **Close** keeps the open map. For a town without terrain, choose **Flat town only** and use the Town reroll.

- **World size** sets valley dimensions. Random generation can enlarge an unlocked valley to fit the requested town. The preview shows the resulting dimensions in metres.
- **Terrain** sets mountain density and ruggedness. **Water** adjusts river width, mountain sources and outlet lake size where available. Custom means the detailed values differ from these presets.
- **Settlement** offers starting points, number of main buildings and street pattern. The starting point replaces town settings, including section locks.
- **Seeds** lets you roll land, water or town separately. The adjacent locks apply to random rolls in this session. Lock land to keep the landscape type, dimensions and seed. A seed preserves the input. Changing other stages can still affect final placement.
- **Advanced settings** contains terrain and water details, survey, community packs, stamps, section locks and detailed town controls.
- **Save preset** stores resolved seeds and section locks. **Load preset** restores the recipe, including its original generator version. Loading clears the three session locks.

### Terrain and settlements

**Generation Studio** opens one world preview. **Generate world** rerolls the unlocked seeds. Adjust terrain and water directly in the sidebar. Settlements, roads and districts update on that same landscape. Turn off **Settlements** for an uninhabited map or to survey sites manually. Turn it back on to restore automatic planning.

**Save preset** and **Load preset** work across those stages. **Use world** applies the preview. For earlier town recipes with buildings, choose **Town**. **World** restores the world draft.

Choose Random, Plains, Rolling hills, Mountains, Plateaus, Mixed or Flat. Change world size or select Custom for width and height from 240 to 6000 metres. The dashed line shows the generation area. Elevation intensity changes step heights. Ruggedness changes the shape of the contours. Lock seed keeps the current number while you compare settings. Flat creates empty ground with no bands.

Leave **Water** at None for dry land. Choose **Coast, lakes and rivers** for all controls. With **Exact counts**, enter the desired number of channels, lakes and coasts. Zero omits a feature. Width sets the main channel width in metres. A narrower tributary counts as one channel. Independent outlets and tributaries can coexist. **Coast shape** offers natural bays, peninsulas and offshore islands. Islands are dry holes in editable ocean polygons.

For seeded counts choose **Water amounts** from Arid through Flooded. Arid gives dry terrain. The other options scale target counts with world size and vary them with the water seed. Flooded asks for dense water coverage without submerging raised land. **Reroll water** preserves the terrain. Lock water keeps the water seed fixed. Changing the land can change the routes.

The preview shows placed and requested counts. Springs favor high ground. Channels can descend across cliffs or stay level. Lakes prefer depressions and use clear shelves. Coasts stay outside the contour bands. The search can fall short when it cannot find safe sites or when native geometry, work or map capacity limits apply. Try another seed, more space or narrower channels.

**Save preset** records dry settings in version 15 and new water settings in version 17. Earlier version 16 water presets replay their original layout until you change the water controls for amounts, coast shape, mode or width. **Load preset** replays this kind of draft. The main Load preset button accepts older recipes too. **Use world** opens the generated geometry for editing. Save the resulting map to keep manual changes.

### Settlement survey

Open **Generation Studio** with **Settlements** unchecked. Choose a **Settlement survey** preference above the map. The survey is a read-only overlay on your current draft. You can switch it off at any time. It does not place a settlement, change the terrain or add fields to your preset or saved map.

- **Balanced** favors wide clear ground, a large connected area and a shorter level walk to water. Narrow passes receive a lower score.
- **Waterfront** sorts by the fewest grid steps to a water square on the same surface. A cliff, even one facing a river, can prevent a level approach.
- **High ground** shows clear squares above 0 m, highest first.
- **Open space** favors the widest clear square, then the largest connected area.

Enter a minimum clear width in metres to filter candidate centers. Zero includes every width. Green marks qualifying connected areas. Previous and Next move between their best matching centers. Click any square to inspect it, including water and cliff edges. The dashed outline is the largest centered square of whole, clear grid cells. Connected area includes the whole adjoining dry patch on the same surface. The overall clear area includes all clear squares, even outside your filter.

Grid spacing is shown beneath the map. Partial strips at the edges do not count. A narrow feature can rule out a whole square. Water distance is an estimate to a water-intersecting square along the grid. A survey is not a building count, road route or construction guarantee.

### First settlements

In **Generation Studio** with **Settlements** unchecked, generate a landscape or load a terrain preset. Choose **Find a settlement site** to use the balanced recommendation. To choose another site, change the survey preference, browse the matching areas or click a clear square. The minimum width filters recommendations. You can still choose a smaller clear square manually.

Choose **Settle here** to preview a settlement. Enter the number of buildings you want. The preview shows the number placed and the number of street segments. Use **Show whole map** to see the settlement in context. **Reroll settlement** keeps the site, terrain and water fixed. Lock the settlement seed to keep the same random input as you change the requested size. **Back to survey** discards the preview and returns to the site. **Use world** opens the result in the editor after the usual replacement check.

The street network grows on one continuous surface. It can stop at a bank, cliff or world edge. If the search runs out of frontage, try a different settlement seed or site. A shortfall describes this layout's result. It does not establish the maximum population the area could support. The streets do not automatically cross water or climb to other shelves.

**Save settlement preset** records the underlying terrain preset, survey coordinates, building target, settlement seed and seed lock in landscape version 18. Load the preset to regenerate the preview. Save the native map separately to retain later edits. Previously saved terrain and water presets remain supported.

### Earlier generator versions

The following notes describe the historical recipes. Load a saved preset to replay its version. Earlier instructions referring to named Geography options describe the old interface. Generation Studio now shows landscape types in Geography.

## Generation Studio · The World Forge

Open **Generation Studio** for a complete river town. Choose River valley, Alpine lake district or Coastal estuary, then choose a town starting point or set the building count and streets. **Terrain and water** controls direction, river width, elevation steps and the land seed. **Generate world** builds with the displayed settings. **Reroll world** draws new seeds. **Use this world** opens the preview as a single editable project. Save preset records both halves.
Open **Royal Land Survey** in Generation Studio with a fixed landscape. Compare **Before streets** with **Open now**, then select Summits, Terraces, Valley or Depressions and a minimum connected size. **Inspect site** zooms to the ranked group. Gold squares show 20 m footprints. A blue ring marks the estimated entry. Close the survey to hide them. Whole-world totals include all ground types. Pre-street sites may overlap the town in the preview. The estimate leaves roads, lot layout and verified access to later planning. It does not place buildings or change saved maps.

**The Royal Microscope** is inside **Royal Land Survey**. Pan to a location, then choose **Scan here**, or choose **Nearest cliff** to center on the closest rim. The scan covers a 160 × 160 m square and uses the selected survey phase. Before streets ignores development. Open now also excludes occupied plots, paths and roads. Switch test sizes to rescan the same area. The ground and minimum-square filters above apply only to the coarse survey.

Green, blue, violet and amber indicate clear 20, 10, 5 and 2 m cells in patches with fits. White outlines show tested rectangles. The dark rectangle is the top fit in the selected patch. Browse patches to zoom. A patch without a coarse center contains no earlier sample center on the same elevation inside this local group. The street length estimate projects the footprint parallel to a nearby road. A fit leaves ownership, frontage, access, ramps and final placement unresolved. Clear scan, close the survey or regenerate to dismiss. No survey overlay is saved.

**The Organic City** is the default under **Terrain and water → Geography**. New towns use decorative outbuildings. They have no entrance or driveway requirement. The main building keeps its own street access. Older presets retain their original behavior. To use the new rule with a v41 recipe, select **The Organic City** and review the geography settings before regenerating. Saved maps are unchanged.

In a new Organic City town, **Trace to valley** cycles through connected elevated streets and highlights each public route, including any shared ramps. The readout gives the height, main building count and number of ramps. Use **Fit map** to clear the highlight. The valley access count still reports local-only streets if no checked route fits. Version 43 can choose another site on the requested type of ground during generation. Existing saves remain in place. Select **The Organic City · v42** for the earlier planner.

Generate a town, then choose **Visit contour street** to cycle through streets following riverbanks, lake shores or mountain feet. The readout counts principal buildings along that street. Some streets serve only a public space. The button stays disabled when no safe bend fits. User-drawn perimeters keep their street layout. Choose **The Living Neighborhood** for the previous geography.

Use **Compare neighbors** to frame adjacent properties along one street. The summary distinguishes one-wing pairs, courts and open yards. An open yard is space left around a smaller house. No vegetation or extra object is added.

Automatic generation keeps each district’s number of candidates within each elevation group and favors wider streets and civic destinations. Neighboring homes can share a trade while using different layouts. Single homes can turn, step back or leave room for a garden. Set **Household candidates (%)** to 100 to try wings everywhere, or lower it for more single homes. Explicit layouts override automatic layout choices. Older recipes and saved maps keep their original behavior.

**The Universal Architect** remains available as recipe v39. Start with **Mixed** and try **Household candidates (%)** at 60 or 100. The preview reports fitted properties, courts, detached wings and additions separately for the valley and heights. Visit both groups to compare street layouts. The target counts main buildings. A high candidate share can produce several times that number once detached wings are counted.

The same fitter tries full, standard and compact designs on eligible properties after landmark placement. It can shift the house, mirror the yard, rotate a side entrance and fit a smaller plan. Some tight lots retain a single house. New ordinary valley lots can request a deeper rear yard during subdivision. Authored stamps, civic buildings and previously saved maps keep their designs.

**The Great Estates** remains available as recipe v38. Valley, terrace and summit properties share district architecture, stamp packs and household controls. Select **Mixed** to let district rules choose shapes. Use **Visit valley household** and **Visit upper household** to compare fitted examples.

**Household candidates (%)** starts at 60. Set it to 100 to try every eligible lot. **Estate growth stage** goes from 0 (original buildings) to 1 (main house) through 2 and 3 (wing additions). A stage can add nothing on a tight lot. These are generation options. Loading a saved town leaves existing buildings alone. Explicit Household settings override the geographic candidate percentage and growth stage when specified. A custom district charter controls its own share and trade. Landmarks and successful functional stamps keep their own designs. A stamp that cannot fit at its original scale falls back to a generated property.

**The Living Household** remains available as recipe v37. Household candidates (%) selects a seeded share of ordinary terrace and summit homes. Try 100 to test every lot, or 0 to keep single homes. The summary shows actual fits. Use **Visit upper household** to see the buildings sharing a parcel.

The default adds functional wings. They share a road entrance, with a separate editable path for each building. The main house may move back on the parcel to clear a yard. Narrow lots can keep one wing or remain unchanged. Enabling **Buildings → The Household** uses the town share and settings instead, including decorative wings when driveways are off. This also enables town anchors. District charter shares take precedence when present. A main building target counts the original homes, and the total includes detached wings. The geography preset is v37.

**The Master Masons** remains available under **Terrain and water → Geography**. With Mixed footprints and no fixed form shares, upper streets automatically use district designs at 85% complexity and 95% variety. To customize, enable **The Master Masons** in Buildings. That also activates town anchors, which preserve civic assignments. Use Automatic to adjust complexity. Variety changes the choice and proportions of wings. A named family requests that plan wherever it fits. The upper summary counts the plans actually placed, including simplifications. District rules can override family and complexity. New geography recipes use v36.

**Architecture on the Heights** remains available under **Terrain and water → Geography**. Under **Buildings**, change **Footprint** to shape everyday homes on terraces and summits too. Mixed keeps some local designs. A custom mix distributes its shares separately among upper properties. Scale stops at parcel boundaries. Check the upper property counts and reserved landmarks in the terrain summary. Saving this recipe uses version 35.

**The Heart of the Kingdom** remains available under **Terrain and water → Geography**. Pick **Auto**, **Summit**, **Riverside** or **Mountain pass** under **Town center**. Summit and pass sites need a connected descent. The generator reports a fallback when no route fits. **Visit civic sites** cycles through selected landmark doors, the market and the plaza. Explicit town hearts, packs and stamp assignments keep their existing placements. Save a v34 recipe to repeat the choice.

**The Waterfront** remains available. In v33 the planner looks for dry street extensions, favors frontage near banks and mountain approaches, and places a requested plaza near a bridge when space permits. **Visit waterfront** cycles through valley building entrances within 35 m of water, including civic buildings. This measures straight-line distance to the nearest bank. Remote lakes can stay undeveloped.

**The Missing Links** remains available. This v32 recipe tries to reconnect isolated neighborhoods before assigning lots. **Valley access** compares the original draft with the chosen proposal. Use **Visit repair** to focus on each new street in blue. A repair may move proposed homes to another suitable site of the same ground type. Existing maps stay unchanged.

**Local only** means the home has a street but no public descent. **Missing** counts homes absent from their requested level. A window without a matching footprint describes only the area surveyed. A search limit means a connection may still be possible. Hard cases take longer to generate.

Choose **The Contour Streets** for the earlier layout. This v31 recipe fits tapered lots and buildings along bends in elevated streets. **Visit property** steps through fitted homes, centers the camera on a doorway and shows its plan, frontage and distance to the road edge. The plan name describes the building shape. It does not assign a civic role. The approach overlay switches off when you visit a property.

Choose **The Climbing City** to replay the previous layout. The v30 planner grows from the public valley network, then looks for nearby sites along the climb. Select **Visit shared climb** to focus on a ramp and see the number of streets and homes it serves. Violet marks shared ramps and circles mark forks in the reservation overlay. Several ramps may serve the same homes. The total counts each home once. Local-only streets have entrances but still need a valley connection. Generation may take longer while the planner compares alternative routes.

Choose **The Royal Reservations** to replay the earlier layout. The v29 generator sets aside mountain streets, turns, landings and bridge approaches before choosing lots. Use **Show reservations and rejected approaches** for a preview. Teal shows streets and level links, copper shows climbs, blue shows bridge approaches and crosses mark unsuccessful route searches. **Visit rejected approach** cycles through those searches. A site can later host local-only housing. Compare the number placed with the number linked. The overlay is temporary and the resulting roads and properties remain editable.

**The Mountain Roads** remains available as v28. Set **Maximum road grade** to a whole percent from 5 to 25. The default is 24. Lower grades need longer approaches. **Valley links** counts elevated streets and homes reachable through public junctions, plus ramps, switchbacks, low passes and new bridges. **Visit ramp** shows the run and measured grade. **Visit elevated street** reports whether that street reaches the valley. Local-only streets keep their homes. Try another land seed or raise the grade ceiling to look for more routes.

**The First Settlers** remains available as v27. Set **Hillside homes** and **Summit homes** to whole percentages totaling at most 100. The rest stay in the valley. The generator keeps space for a valley core of up to six homes or more if required for centers and civic buildings. Compare placed and requested counts. A shortage can mean a larger valley core or too little surveyed room. **Visit elevated street** cycles through local roads. Each group has local access. Version 27 leaves these streets separate.

**The Living Landscape** remains available as v26. Raise **Valley enclosure** to bring ridges and low spurs closer. Lower it to open more land. Automatic river direction follows the longer dimension and uses the land seed for square valleys. The survey counts dry elevated groups of at least four adjoining 20 m squares with a grid approach of at most 120 m from roads. Inspect terraces or summits under **Royal Land Survey**. The estimate cannot guarantee ramps or legal access. Houses still occupy the valley floor. If cliffs crowd a road, use **Fit valley to town**, lower enclosure or increase the valley dimensions. Fit and reroll world regenerate land. Other town changes retain the existing terrain.

**The Winding Waters** remains available as v25. Both versions share these controls. Choose one or two mountain sources. Next water feature visits each source, waterfall and confluence before the valley river and lakes. Small lakes called tarns appear around springs with enough shelf space. River bends controls the winding of the valley channel. Changing the bend setting can shift streets and lots to make room. Outlet lake size adjusts the requested shoreline on inland maps. The lake can shrink to clear cliffs. A coast ends in a bay. Reroll water only changes the water seed while retaining terrain. Streets reserve the bend allowance. Lots, buildings and crossing spans can change when the new shoreline alters frontage clearance. Fit valley to town regenerates the landscape for the measured town dimensions.

Select **The Untamed Earth** for v24 terrain and its original river. Reroll land only changes the land seed. Automatic river direction may turn with that seed. Set a river direction first to keep the same axis. Mountain density changes the number of ridge origins. Branching controls the chance of spurs. Summit breadth and ruggedness shape the crests and flanks. Fit valley to town measures the town and regenerates the terrain around a newly sized clearing. Reroll world also fits the new clearing. Reroll town only keeps the current dimensions. If the new town is too large, fit the valley or increase its width or height. Presets save as v24. The main river, bridges and lakes remain available. The town stays on low ground.

Choose **Watershed** under **Terrain and water → Geography** for the v23 tributaries and basins. Try **Next water feature** to follow the river from its source down the waterfalls to the outlet. Keep clicking to visit tributaries, their confluences and the lakes. **Fit map** returns to the whole world.

**Brooks per range** accepts 0, 1 or 2. One connects a mountain spring above town. Two also adds a downstream tributary. Coastal worlds have one range. Other worlds have two. **Basin fill** scales lakes on the lowest shelves in Mixed highlands and Sunken basins. A value of 0 leaves those depressions dry. The percentage controls horizontal lake size, not water depth. Headwater lakes and the main outlet remain.

**Reroll water only** varies bends in the channels while retaining terrain and town settings. The streams follow the same spring sites. **Reroll town only** preserves the whole watershed. **Reroll world** changes all three seeds. **Show 20 m squares** marks temporary level sites clear of water. These overlays disappear when you apply the world. Road access is a separate check.

Watershed presets save as v23. Choose **Shaped terrain** for the earlier v22 water layout. Choose a landform. Mixed highlands opens a pass through each ridge and includes hills, sunken basins and winding canyons. Broad plateaus concentrate level ground at the top. Stepped terraces reserve more width for intermediate shelves. Rolling foothills adds small raised bands beside the valley. Mountain pass opens a low crossing. Winding canyon and Sunken basins create editable ground below the valley floor.

Change **Summit breadth** to adjust the flat tops within the range width. **Show 20 m squares** highlights one candidate per qualifying summit. **Next level site** zooms to each in turn. Each square has a one-metre margin. The check tries up to five positions on each summit. A missing square means none was found in that sample. This preview assesses level space only. Roads and buildings still occupy the valley. Squares are temporary overlays. Shaped terrain presets use v22 and the map saves native terrain.

**Mountain ranges** reproduces the v21 relief. Choose 2–6 peaks per range, a range width of 120–900 m and ruggedness from 0 to 100%. A higher value increases the bends in the crest. River and alpine valleys have two ranges. Coastal estuaries have one. Peaks share lower slopes, then separate above their saddles. The tallest summit on each range reaches **Levels × Step**. Select the individual bands in the editor to change them. Town buildings still occupy the valley floor.

Choose Mountain ranges to save a v21 preset. Use **Fixed valley · World Forge** for the earlier v20 relief. Both modes hold terrain fixed when the town changes. Set the width and height under **Terrain and water**. The initial 1,080 × 1,080 m area reserves space for development. Ridges, headwaters and the outlet extend beyond it. Try 72, 96 and 160 buildings or **Reroll town only**. Roads, lots and crossings can change while the land and water stay in place. If a layout exceeds the valley, enlarge the affected dimension or reduce demand. Changing dimensions rebuilds the geography. This stage places buildings on the valley floor.

Fixed worlds save as generation preset version 20. **Fit to streets · legacy** replays version 19. In that mode town size can move the shore or hills even with the same land seed. Switching to fixed geography creates a new layout.

Choose **Flat town only** for a town without water or terrain. **Terrain** opens the earlier landscape tools for mountain passes and terrace estates. **Current map** previews a copy. **Load preset** accepts either town or landscape recipes. Use the editor’s Open command for a map. A town target counts buildings. Landscape planning squares measure land, and requested properties include civic sites and estates.

In Terrain, choose a wet formation, route, settlement and lots. Enable independent seeds before deciding on the river. Choose **Keep land and water**, leave civilization unlocked and reroll. If a new road cannot reach a civic site, use **Restore previous seeds**. Locked seeds still respond to edits upstream. A town lock keeps section settings during shuffle and the section seed during reroll. It cannot keep a particular street in place.

For a roof comparison, keep seeds and lot controls unchanged. In **Architecture and districts**, select Design properties to change global roof material or pitch. In charter mode edit the district rule instead. Load a generation pack before its matching charter. Great Estates have separate roof treatments. On the open map, check **Show original** and save a copy before choosing any destructive replan.

### The Inhabited Valley · RGEO-09H

Choose **The Inhabited Valley** in World Generator → Geography for new recipe 44. Where the summit is large enough, a seeded lake can form before streets are surveyed. Look for houses facing bent streets beside high lakes and longer valley streets reaching toward inhabited slopes. Use **Trace to valley** to inspect the public road down. The small accessory buildings still need no driveway. An outlined town retains its street boundary. Existing maps keep their geometry. For the earlier layout choose **The Organic City · v43** or load its recipe.

### Living Streets · RGEO-09I

New worlds start with **Living Streets** in World Generator → Geography. Look for riverfront lots, groups of homes between existing neighborhoods and curved residential streets above the valley. In a tight yard a decorative building can sit closer to the main walk. Only the main building requires access. Households still use your selected share and layout. A drawn boundary or an explicit set of settlement centers keeps the previous lot selection rules for the final gap pass. Choose **The Inhabited Valley · v44** to use the previous generator.

### Living Mountains · RGEO-09J

In **World Generator → Geography**, Living Mountains generates a first town, then tries a second layout with rebuilt relief. Allow extra generation time. The placement summary tells you whether Mappo chose rebuilt slopes, original terrain or a fixed layout. Compare river crossings, the outer rows of houses and paths from elevated streets down to the valley. Up to two new glacial lakes may form beside occupied shelves. Only the principal building requires access.

Choose **Living Streets · v45** for the earlier generator. Recipe 46 keeps the initial layout for targets over 192, a zero valley inset, locked layers, drawn outlines, explicit hearts, imported packs or stamps. The comparison runs on new drafts only. Opening a town never rebuilds it.

### Mountain Architects · RGEO-09K

World Generator → Geography starts in Mountain Architects. Follow the upper roads through shorter bends and look for a shelf edge shaped to the row of homes. Where two occupied levels are close enough, an extra public ramp can shorten the trip. Existing routes remain available. The placement summary reports shaped rims and extra climbs. A zero means the corresponding change did not fit or was discarded.

Choose Living Mountains · v46 for the previous behavior. The same fixed-layout exceptions apply. The extra fitting pass can take longer. Older recipes and existing maps retain their saved behavior.

### Architectural Reclamation · RGEO-09L

World Generator → Geography starts in Architectural Reclamation. Look along a hillside street for varied homes with sheds, workshops and shared yards. The generator tries different curves between the same two junctions. Deeper yards give the main house and decorative wings more room together. A main entrance still needs public access. Decorative buildings have no driveway requirement.

Choose Mountain Architects · v47 to replay the previous rules. Recipe 48 preserves the earlier fixed-layout exceptions. Existing map files remain editable without regeneration.

### The Great Consolidation · RGEO-09M

Open World Generator → Geography. The Great Consolidation compares vacant dry frontage and tries short branches toward occupied slopes. Main homes can move between candidate parcels before building shapes are fitted. The generator considers the widest gap, clusters of nearby entrances and access to water. An unbuildable gap may remain where the hillside is steep, wet or already reserved for a climb.

Choose Architectural Reclamation · v48 for the previous rules. The new recipe is version 49. Opening saved maps never moves houses. The large and fixed layout exceptions still apply.

### Living Watersheds

Choose Living Watersheds under Geography to compare curved residential streets along shores. Look for Cove 1 and Cove 2 near developed streets, including elevated streets. With mountain sources enabled, Mill Falls can appear as an additional short stream at an inhabited cliff. Use the water tour to visit new features. Available land, spacing and editing limits can prevent additions. Fixed plans and targets above 192 keep the existing layout. Choose The Great Consolidation for the previous recipe.

### The River Kingdom

Choose The River Kingdom in Geography. Use Next water feature to follow Crown Brook from its high spring to Kingswater on the main river. When only a river lake fits, the town can keep Kingswater without the brook. Mountain forks still follow the source setting. A separate lake feeder can form when sources are enabled. The small coves and Mill Falls can remain separate. Choose Living Watersheds to replay recipe 50.

### The Great Confluence

Select The Great Confluence under Geography and generate a seeded alpine town. The planner can move several homes together to fill a gap between inhabited streets. Look for longer rows near uphill approaches and more yard buildings behind homes. The target counts main buildings. Decorative additions need no separate driveway. Fixed and large layouts have fewer opportunities for changes. Choose The River Kingdom for recipe 51 or reopen a saved recipe to retain its rules.

### The Great Reformation

Choose The Great Reformation under Geography. With the same settings and seeds, the generator starts with the Great Confluence town. Where neighborhoods are separated, it can replace whole districts and reshape the surrounding slopes. It compares finished layouts using entrance spacing, occupied shoreline streets, water near elevation changes and building variety. The earlier town can still win. Expect a longer preview while candidates are checked.

Choose The Great Confluence for the previous search. Saved recipes keep their original version. Fixed outlines, locked layers, custom stamps, packs, fixed centers, zero valley inset and towns above 192 main buildings keep the protected generation path. Generating a preview never authorizes reconstruction of a player's existing map.

While the preview says Comparing, the map shows the current leader. Changes to settings cancel outstanding work. Use this world and Save preset become available when the comparison finishes. The preview lists the winner and the before and after counts of entrance groups at 60 m.

### The War on Empty Land (RGEO-09R)

Generate an organic city with recipe 54. After comparing district layouts the generator tests groups of houses along empty streets and, where deeper gaps remain, short new lanes. The review counts locations that gained or lost a main entrance within 32 m. Both are measured on the same 10 m grid inside the original town. A gap is a search hint. Every actual home still needs a valid site and access. Decorative outbuildings need no driveway. Import a saved recipe 53 to reproduce the prior layout.

### The Mountain Kingdoms (RGEO-09S)

Choose The Mountain Kingdoms under Geography. Request both hillside and summit buildings to activate the comparison on eligible towns. The generator compares the finished town with up to two new plans that start with a summit and follow its underlying terrain bands. The preview reports the longest run of consecutive inhabited levels and how many main buildings occupy levels directly above or below another inhabited level. The second count includes all mountains. A shared hillside does not require a direct ramp between the two streets. Valley access is checked separately. The War on Empty Land remains available as recipe 54.

Use Next mountain neighborhood to highlight a connected set of occupied terrain bands. The readout lists the number of main buildings at each height. Fit map clears the highlight.

### The Serpentine Roads (RGEO-09T)

Choose The Serpentine Roads in Geography. After choosing a settlement, Studio bends open stretches of road around obstructions and eases turns on eligible mountain ramps. Next reshaped road visits each changed street and displays the old and new lengths and attached entrance count. Fit map restores the full view. A protected layout or a tight map can keep its existing roads. Select The Mountain Kingdoms v55 for the previous recipe.

### The Riverlands (RGEO-09U)

Choose **The Riverlands** under Geography. **Next waterfront neighborhood** visits groups of three or more main buildings. The circles mark the building origins at the front of each property. Each origin must be within 35 m of the same nearest water body. Neighbors can be up to 44 m apart along a dry straight line. The count near bridge approaches uses a 45 m radius from span ends. **Fit map** clears the tour. **Visit waterfront** remains available for individual sites.

The preview shows how many main buildings belonged to groups before and after the comparison. Equal counts mean Studio retained the original layout. A candidate can be rejected for lost access, altered bridge geometry, open gaps or a poorer overall town. This search uses vacant surveyed street frontage and keeps the population target. It does not add bridges. Towns over 192 buildings, locked layers, drawn outlines, custom packs or stamps, explicit hearts and zero valley inset follow the existing protected route. Recipe 56 is still available as **The Serpentine Roads**. Map saves are unchanged.

### The Royal Metropolis · recipe 58

Choose **The Royal Metropolis** under Geography. **Next city center** cycles through busy junctions. Rings mark the center and buildings that grew taller. A line traces the route from a secondary center to the core. Zoom out to follow longer routes. The count includes main buildings within a 95 m walk, with overlapping areas assigned to the nearer center.

Centers sets an upper bound. A sparse village may have none. Density controls how far growth reaches and whether low buildings at the core can gain a second extra storey. The number of addresses stays fixed. Main streets may widen by a metre where access permits. Choose **The Riverlands · v57** for the previous layout without these changes.

### Automatic settlement planning

Enable **Settlements** to automatically reserve sites on the current terrain. To fix a primary center, turn off **Settlements**, use **Find a settlement site**, choose a clear square and click **Plan around selection**.

Settlement boundaries grow outward from their centers on clear ground. The plan seed varies orientation, proportions and inlets. Growth stops at occupied cells, water and changes in elevation. Districts and streets follow the actual boundary. Loading an older regional preset regenerates its settlements with these shapes. Open a native map save to preserve the original outlines.

Leave the settlement count empty for Automatic, or enter a positive count. The default estimates one center per 30 hectares of clear land. Rerolling the plan keeps terrain, water and any pin fixed. The numbered list gives the actual width and elevation of each reserve. The first center is the regional center. Other roles reflect relative reserve size. Solid lines trace potential links on level survey squares. Dashed lines indicate unresolved connections. Neither commits a road.

**Save preset** preserves the inputs for replay, including the proposed network. **Use world** applies the terrain and editable settlement boundaries. A native save retains those boundaries. Roads, lots and buildings are later steps. For an individual developed settlement, choose **Settle here** in the survey instead.

### Automatic regional highways

Choose **Generation Studio → Generate world** to draw new land, water and settlements and generate public roads in one preview. Turn off **Regional roads** to see settlement reservations alone. To route an existing regional preset, load it and turn on **Regional roads**. Toggle the option off to inspect the underlying plan. Changing this setting preserves all seeds, the pinned center and settlement locations.

In the road preview, teal shows roads, gold shows bridge decks and purple shows ramps. Red markers identify reserves outside the network of center 1. Check the connected count before applying. A single reserve needs no regional road. A partial network can still be applied and edited. **Use world** opens the validated result. Save your existing map before confirming replacement.

**Save preset** writes landscape version 20 with roads enabled and version 19 when disabled. Use a native map save to keep later edits. The planner works on sampled terrain. Narrow routes can be missed, and a dashed planning link does not guarantee an admissible crossing. This stage creates no parcels or buildings.

### Districts and local streets

Choose **Generation Studio → Generate world** to continue through the local street stage automatically. Choose a settlement in **Inspect** to see its districts and streets. Return to **Whole region** to check regional connectivity. Brown lines show local streets, teal lines show highways, purple lines mark ramps and gold lines mark bridges. District colors distinguish adjacent areas in the preview and do not assign land uses.

**Reroll local streets** changes only the local seed. Enter a previous local street seed to reproduce that layout. **Reroll plan** changes the upstream settlement plan. An isolated settlement can have its own streets while remaining disconnected from center 1.

Load an earlier regional preset and enable **Regional roads** and **Districts and local streets** to add this stage. Turn off local streets for highways alone, or turn off regional roads for reservations alone. With parcels off, **Save preset** stores the selected stage in landscape version 21, 20 or 19 respectively. **Use world** installs the validated result. Save the editable map separately to keep manual changes. No parcels or buildings are added by this stage.

### Street-front parcels

**Generation Studio** includes **Street-front parcels** by default. Select a settlement under **Inspect** to see individual lots. **Reroll parcels** changes the parcel seed while preserving the terrain, water, settlements, highways, district boundaries and local streets. Enter a previous seed to reproduce the lot layout.

Each parcel belongs to a district and faces a local street or a level section of regional road inside the settlement. The generator checks both sides again for gaps that can fit smaller lots. Ramps and bridge carriers are excluded from frontage. Tight corners and sites without enough clear ground can stay empty. If native editing limits prevent placing all suitable lots, the preview reports the shortfall. **Use world** installs the editable lots. With buildings off and default density, **Save preset** records version 22. Use a native map save to preserve manual changes. Older presets stop at the stage they originally saved. Turn on the additional layers to extend one.

### Buildings and rural homes

New worlds automatically place homes on selected lots and occasional rural buildings along suitable regional roads. Each has an entrance and a pedestrian path connected to a road. **Inspect** shows the settlement totals. The preview reports when native editing limits leave lots vacant.

Use **Reroll buildings** to change footprints, heights and rural locations while keeping the street and parcel layout. Restore the **Building seed** to replay. Turn off **Buildings and rural homes** for vacant lots. With buildings enabled, **Save preset** uses landscape preset 24. Use a native map save to keep individual edits.

### Settlement density

With **Street-front parcels** enabled, use the slider next to **Inspect**. Select **Whole region** to change the default density. Choose a numbered settlement to give it a different density. **Use default** removes that settlement’s override. The other settlements retain their settings.

The percentage controls the share of eligible lots kept in each settlement, rounded to the nearest whole lot. At 0% the settlement keeps its streets and districts. At 100% it keeps every lot that fits the editor’s capacity. With buildings enabled, each selected lot is a home site. Rural buildings are independent of settlement density. The percentage does not represent a resident count.

With buildings disabled, **Save preset** stores density choices in landscape preset version 23. Overrides follow settlement numbers if the regional plan is rerolled. The unchanged 100% default without overrides uses version 22. A native map save keeps the resulting geometry.

### Large populated maps

The editor reserves additional space for surveyed lots. Each parcel adds room for its footprint and one relationship, up to 9,216 additional pairs. The base allowances remain 9,216 entities and 10,240 relationships. The archive still has a 20 MiB limit. High density, complicated shorelines and very large edits can still exhaust the available space or validation work. The preview reports the number of buildings placed.

### Design properties in the World Generator

With buildings enabled, choose **Design properties** under **The Grand Architects**. New worlds start with a 35% compound chance. This requests a trade property. The actual number of wings depends on frontage, depth, growth stage and layout. At lower settlement densities, a compound can grow into unused frontage in the same district if the wider lot passes the survey. Rural holdings can include farmyards. The main building has road access and its outbuildings are independently editable decorative buildings.

Choose **District charter** to control trade, wealth, roofs and footprint preferences by district. Use **Inspect** and **Preview trade signs when inspecting** to see the labels before applying. The preview toggle only changes the view. The label checkbox controls which names go into the map. In the editor, survey a property from a building or parcel to find its other buildings.

**Save preset** uses version 25 for these designs. Loading a version 24 preset restores the earlier homes. Select **Existing architecture** to generate them again. Save the native map to keep manual edits.

Large surveyed worlds also get space for decorative buildings and their relationships, up to one additional pair per parcel within the combined 9,216-pair allowance. The editor scales validation work with world size and allows 40 MiB of undo history for expanded worlds. The 20 MiB archive limit still applies.

For a **Hill keep** or **Cloister**, choose the trade under **Design properties**, leave the footprint and layout on automatic, and select the mature growth stage. Wide sites can fit towers or a chapel court. Narrower sites use the related manor or chapel design. The district mix can also choose keeps and cloisters on high ground.

### Regional hubs and connecting routes

New worlds enable this option under **Settlements**. Turn on regional roads to use it. The planner tests additional crossings and routes where the original highway tree leaves a gap or a long detour. Native terrain, grade, bridge and road validation can still reject a route.

A gold ring marks the capital of the largest connected group. Brown markers show service centers and red markers identify settlements outside center 1’s network. A pinned settlement keeps its location even when another town becomes the capital. Each separate network chooses its own centers. Select a village under **Inspect** to see the nearest center and the inter-town road distance. Hubs and satellite towns influence street spacing and district character. These roles describe the generated plan and do not recalculate during manual editing.

Save a version 26 landscape preset to reproduce the plan. Loading older regional presets leaves the option off. Switching it on keeps the same survey and reserves while rebuilding roads and downstream development. Native map saves keep the editable results.

### The Civilized World

In World Generator, keep **Regional hubs and connecting routes**, **Buildings and rural homes** and **Design properties** enabled. **Local architecture and civic landmarks** is on in new worlds. Open an older regional preset and turn it on to try the new styles. With regional hubs enabled, switching local architecture off restores version 26 planning.

Inspect a settlement to see its district mix and civic buildings. Brown signs identify landmarks. Enable **Preview trade signs when inspecting** for the rest. The building label control determines which names are saved. The generators use shoreline distance, elevation, main streets, settlement role and district character to choose trades, roofs and footprints. A civic site occupies an accessible property and counts toward density. Small communities can keep ordinary homes when no suitable civic site fits.

Custom charters, packs and explicit trade, layout or footprint selections take priority over automatic civic placement. Roof choices can be changed independently. Version 27 stores this plan. Save the native map to preserve actual buildings, labels, entrances and roofs. District descriptions and wealth preferences guide generation and are not a live economy.

### The Wild Kingdom

In World Generator, **Wilderness and farmland** is on for new regional plans. Turn it on when opening an older plan. **Wild cover** controls woodland, highland pines, rocks, meadows and shoreline vegetation. **Farmland** favors fields, pastures and orchards on low ground near roads. These are placement preferences. The amount that fits depends on clear land, terrain and the native artwork limits.

Use **Reroll countryside** to try another arrangement while keeping town layouts and buildings fixed. Save a version 28 preset to repeat the result. After applying the map, use the existing scatter and paint tools to edit the scenery. A grove is a scatter source and its underlying color is a separate paint operation. The artwork adds no physical barriers, property owners or access requirements.

### The Sculptors

In World Generator, enable **Ease steep ramps by reshaping terrain** to adjust the rise of existing generated contours. Set the desired road grade, the maximum vertical change in metres and the total affected area in square metres. Zero area or height leaves the land alone. A grade is a target. The preview counts remaining steep ramps and lists the changed contours.

Choose **Inspect contour** to highlight one outline. **Protect this contour** preserves its absolute elevation by also protecting the supporting contours. Choose **Show changed contours** to see all accepted adjustments. Wet contours are excluded unless you enable **Allow changes under water and recalculate falls**. Water outlines stay fixed. The surface heights, waterfall drops and ramps are recalculated and validated.

Under **Wilderness and farmland**, choose a local scenery patch and use **Reroll selected grove**. This changes the scatter seed within the highlighted footprint. **Clear local rerolls** restores the original pattern. Global generation changes can move or remove the selected sites. Save a preset to retain these local choices.

These tools work on the generator preview. **Use world** follows the usual map replacement flow. Save manual work before replacing a map. Use Terrain and Scatter for direct changes to an open map. A protected contour is a generation preference, not a permanent editor lock.

## Mountain towns in Generation Studio

Load a mountain town preset in **Generation Studio → Load preset**. Town now checks that valley streets and their widths fit beside the cliffs before placing lots. Where possible, the planner shifts a branch, fits the streets along the valley or rebuilds around a crossing. Check **Valley links** for the selected repair and the number of elevated homes with a route down.

When the civic center is on a summit or most homes are requested above the valley, the planner also looks for separate occupied elevations for hillside and summit homes. A second layout can take longer to compare. It must retain the home counts and access of the first layout. If only one upper elevation works, that layout can still be used.

This applies to automatically planned mountain towns from Living Streets onward. Custom settlement anchors, explicit outlines and locked sections keep their existing planning rules. Existing maps are unchanged. Generating again from the same settings can produce different street and building layouts.
