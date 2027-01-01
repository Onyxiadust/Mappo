# Royal Guilds · Making a generation pack

Open **Generation Studio → Import pack** and choose [Weavers.generation-pack.json](Weavers.generation-pack.json). Switch between Spindlewick and Shuttle Court under **Starting point**. Try a different street layout, lock Roads, then reroll. **Use this town** offers the preview through the normal replacement dialog. **Remove pack** restores your earlier standard settings. Switching packs replaces the active pack draft, so save any adjustments you want to keep first.

**Save preset** includes the active pack, stamps, choices and locks. **Load preset** restores them directly. An ordinary map save contains editable, generated objects and needs no pack. Importing a pack does not install it permanently. Only one pack is active in a Studio draft.

## Make a first pack

Save this JSON as a UTF-8 file ending in .json. Change the seed, try a different road strategy or edit the points in the footprint. Coordinates run from 0 to 1 across the available lot. The first edge faces the road and must cross the middle of the front boundary.

```json
{
  "format": "mappo-generation-pack",
  "formatVersion": 1,
  "name": "Lantern Lane",
  "forms": [
    {
      "id": "lantern",
      "title": "Lantern house",
      "hint": "A narrow rear workshop.",
      "fit": "outline",
      "outline": [[0,0],[1,0],[1,0.65],[0.7,1],[0.3,1],[0,0.65]]
    }
  ],
  "presets": [
    {
      "name": "Lantern Lane",
      "settings": {"target": 24, "form": "lantern", "pattern": "linear"},
      "places": ["market"],
      "seed": 21
    }
  ]
}
```

## Format 1

Include a name and one to eight presets. Each preset needs a name, settings object and places array. Seed and labels are optional. Missing settings inherit the standard field defaults. The first preset opens on import. Use the existing API's `world.getGenerationContract()` for built-in IDs and field ranges. Additional choices are local to this pack. Use `world.inspectGenerationPreset({text})` or `world.previewGeneration({text})` with the saved preset text to work with a pack programmatically.

Each optional group accepts up to eight rows with a unique id, title and hint. IDs start with a lowercase letter and contain up to 24 lowercase letters, digits or hyphens. Avoid built-in IDs. Keep names and titles within 48 characters and hints within 256. Order matters for seeded selection.

| Group | What to include |
|---|---|
| roads | Select an existing strategy from organic, grid, branching, radial, concentric, linear or hybrid. |
| forms | Choose an existing fit or use outline with an outer ring and optional holes. Use positive signed area for the outer ring and negative for holes. Omit the repeated closing point. |
| districts | Supply a six-digit hex tone, anchor, scatter, width, depth, spacing, height and a weighted list of form IDs. Repeat a form to make it more common. |
| places | Use a district ID, eight-digit hex color, height, approach and density. Buildings use an outline. Public spaces use zero height and a decoration of stalls, fountain, trees or shrubs. An optional near value points to a civic building. |

See [the built-in records and exact limits](../../../src/native/engine/town-generator.js) for complete examples. Keep the file within 128 KiB, eight levels and 8,192 values. Only data is supported. File imports cannot introduce executable strategies. The engine validates the first generated town before switching drafts. Other combinations still need to fit the available land and pass normal geometry and access checks. Use **Refresh** to rebuild a preview after a refused file.
