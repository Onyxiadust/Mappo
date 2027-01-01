# Royal Character

RCH-01 through RCH-03 cover the main editor's cosmetic membership, inheritance and distribution engine. Building counts are visible in the settlement and region cards. RCH-04 adds the first appearance control, Roof color.

## Membership

Count every building by the center of its transformed footprint bounds, including accessory buildings. Include edges and exclude hole interiors. Count each building once per qualifying territory regardless of administrative ownership. Derive membership from the current geometry on load and after edits, Undo and Redo. Never change ownership, regenerate buildings or store membership lists.

## Appearance

A settlement or region can carry an optional `settings.character` in its canvas object row. An omitted property inherits. One choice is uniform, multiple choices use relative weights, and omitted weights count as one. Zero disables a choice. Duplicate entries and all-zero lists are invalid. An optional visual height variation is a symmetric range in metres. Neither height nor any other appearance value modifies physical geometry.

For example, this settlement uses a uniform material, two roof colors, variable visual height and inherited roof style.

```json
{
  "character": {
    "material": [{"value":"tile"}],
    "color": [{"value":"#af5034ff","weight":3},{"value":"#547556ff","weight":1}],
    "visualHeightMetres": {"value":7,"variation":2}
  }
}
```

Each field uses the individual edit first, then region, settlement and original appearance. Equal-level overlaps use the last canonical target ID that defines that field. A house has the same deterministic draw for each field and option across zones. Changing one weight only moves houses into or out of that option. Weights represent probabilities, not exact quotas.

New generated roofs mark fallback fields using `generatedRoofFields`. An individual edit removes only its field from the list. Unmarked values in earlier saves are preserved as explicit choices because their authorship is unknown. Use the updated build to open files containing these extensions.

## RCH-04 · Roof color

Select a settlement or region and open Roof color. Inherit clears that scope’s color only. Uniform offers one preset or custom color. Weighted starts with a five-color mix. Choose Equal weights to distribute colors evenly without setting percentages. Selecting a color chip opens the color picker. Add or remove colors individually. A drag holds the chosen share fixed and redistributes the rest proportionally. Rounded percentages sum to 100. Weight edits preview on the map and commit on release in one appearance transaction.

## RCH-05 · Roof style and material

The main editor shows Roof style and Material alongside Roof color. Open one row to change only that category. Inherit clears its local value. Uniform previews choices on hover and saves on click. Styles include Gabled, Hipped and Flat. Materials include Tile, Slate, Thatch and Stone. Weighted starts with equal odds. A weight of zero excludes an option. Equal weights restores an even distribution. A partial mix in an existing save displays omitted options at zero until edited.

## RCH-06 · Visual height

The fourth row controls shadows only. Inherit uses the underlying appearance, Uniform applies one visual height and Varied adds a symmetric variation slider. New settings start at 6 m with an optional ±2 m spread. The live range stays within 0–30 m. The spread contracts at the limits. Each building keeps its relative position within the range as the controls move. Explicit building height overrides take priority. The distribution targets the chosen average and the actual mean can differ on small samples.

## RCH-07 · Appearance menu

The four rows summarize the current scope. Hover over a weighted summary for percentages. Open one row at a time. Back or Esc returns to the same row. Inherit all clears the four local settings in a single undoable appearance edit and leaves other scopes and individual building settings intact.

## RCH-08 · Regional influence

The regional slider appears when at least one local category is active. Its default is 100%. For a fixed membership, rank building IDs deterministically within each region and take the nearest whole number for the chosen percentage. The selected buildings use all locally configured categories together. Others continue inheriting. Counts include individually customized buildings, whose explicit overrides still win. When regions overlap, only active contributions participate in the normal per-field priority order.

Zero preserves the local choices but pauses their effect. Inherit all removes both local choices and influence. The optional canvas character field `influence` stores the percentage for regions only. Existing saves without this field retain full influence.

## RCH-09 · Architectural presets

Open Appearance → Presets on a settlement or region. Hover to preview one of six built-in looks or Randomize, then click to apply roof color, profile, material and visual height together. One Undo restores the previous combination. Regional influence and individual building overrides stay in place.

My presets → Save current stores a named combination in browser storage for this editor URL. Inherited fields remain inherited. Map saves contain the applied settings and reopen independently of the browser library.

## RCH-10 · Redraw and archive qualification

Resolve weighted roof choices once per building in a canvas context. Redraws reuse the result and still return independent roof objects. A different project, canvas or palette receives a new context. The cache stays out of archives and history.

The 3,261-building synthetic regression combines a settlement with a 50% regional overlay. It checks the 1,631 affected homes, repeated lookups, influence changes and a moved footprint. A separate large generated town test checks Undo, Redo and loading into a fresh host with a 37% regional overlay and hand-edited color and zero visual height. The reopened physical project and every resolved roof must match.

All appearance options default to inheritance. Density, regeneration, physical height and property editing are outside this expedition.

## Browser coverage

The default editor opens with the compact rail and selection cards. The World Studio browser journey exercises this layout in both engines. For workflows that still require the complete tool set, append `?layout=full-controls` to the standalone file URL before opening it. This selects the full workbench for that page only. Both layouts use the same map, commands, renderer and archive format. The explicit query allows a fresh navigation on repeated loads of the same file.
