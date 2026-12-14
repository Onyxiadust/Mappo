# MappoStudio API 0.73.0 · Royal Elevation

This contract extends [0.72.0](../0.72.0/reference.md) on Schema 12. The [complete manifest](manifest.json) includes inherited operations. The standard development editor reports 0.73.0.

## Terrain queries

Check for `world.surface` and `edit.terrain` in `api.capabilities`. Read `api.world.getEntities('terrainBand')` or call `api.world.surface({x,y})` with a point in metres. A surface returns `kind: 'surface'`, `bandId` and `heightMm`. Ground uses null and zero. A point exactly on a cliff returns `kind: 'cliff'`, `bandId`, `parentId`, `bandHeightMm` and `parentHeightMm`. Ask separately on either side when a single height is required.

## Reviewable edits

Pass one operation and all listed fields to `api.edit.preview`. Unknown fields are rejected.

| Operation | Required fields | Effect |
|---|---|---|
| `terrain-create` | parentId, name, deltaMm, polygons | Create a band on empty ground or inside its immediate parent. |
| `terrain-height` | targetId, deltaMm | Set the rise relative to the parent. Descendants inherit the change. |
| `terrain-reshape` | targetId, polygons | Replace the outer ring while preserving all descendants. |
| `terrain-transform` | targetId, pivotX, pivotY, scaleX, scaleY, angleDegrees, dx, dy | Scale, rotate and translate the complete subtree about a shared pivot. |
| `terrain-copy` | targetId, parentId, dx, dy | Duplicate a leaf on the specified support, retaining its relative height. |
| `terrain-retire` | targetId | Remove a leaf with no outstanding policy. |

Use a single polygon with a counterclockwise exterior and empty holes. Omit the repeated closing point. Ground has `parentId: null`. Every child must fit strictly inside its immediate parent. Other bands must remain separate. The maximum chain contains 16 bands. A rise is a nonzero signed integer in millimetres. Both the rise and resulting elevations must stay within ±100,000,000 mm. For an absolute input subtract the parent height first.

Review the complete effect list, including descendants. Apply only after consent with the returned review ID and every effect ID in order. Cancel to discard. A stale review, partial consent, a locked descendant, an occupied footprint or an exhausted budget leaves the accepted project unchanged. Start a fresh review after refusal.

## Portable format

Terrain requires format 9 and `mappo.terrain/1` last in the ordered required domains. Keep other required domains. Removing the last band restores the format required by the remaining project. Older readers refuse format 9. Retain a flat export before testing. No pre-Schema 12 conversion is supported.

## Public methods by namespace

For the inherited parameter and result descriptions see the [base reference](../0.72.0/reference.md).

### world

`world.generate`, `world.reset`, `world.exportArchive`, `world.importArchive`, `world.getSnapshot`, `world.getVertexSnapshot`, `world.getEntities`, `world.getEntity`, `world.getLandCensus`, `world.getAuthorityAudit`, `world.getAdministrativeImpact`, `world.getAssetDefinitions`, `world.exportAssetPack`, `world.getPaletteContract`, `world.inspectStylePack`, `world.inspectPaletteState`, `world.resolvePaletteStyle`, `world.resolvePaletteJunction`, `world.getScatterContract`, `world.inspectScatter`, `world.getCanvasAppearanceContract`, `world.inspectCanvasAppearance`, `world.getArtworkCatalogueContract`, `world.inspectArtworkCatalogue`, `world.getArtworkMatchingContract`, `world.inspectArtworkMatching`, `world.explainArtworkMatch`, `world.getCanvasPresetUpdateContract`, `world.inspectCanvasPresetUpdate`, `world.getArtworkUpdateContract`, `world.inspectArtworkUpdate`, `world.getThemeContract`, `world.inspectTheme`, `world.getScatterPresetContract`, `world.inspectScatterPreset`, `world.getThemeUpdateContract`, `world.inspectThemeUpdate`, `world.surface`

### edit

`edit.vertexReference`, `edit.lastFault`, `edit.diagnosticJournal`, `edit.clearDiagnosticJournal`, `edit.preview`, `edit.apply`, `edit.cancel`, `edit.history`, `edit.lastAttempt`, `edit.undo`, `edit.redo`, `edit.connectivityPolicy`, `edit.previewLaw`, `edit.previewScatter`, `edit.previewScatterConversion`, `edit.previewCanvasAppearance`, `edit.previewArtworkCatalogue`, `edit.previewArtworkMatching`, `edit.previewCanvasPresetUpdate`, `edit.previewCanvasPresetTracking`, `edit.previewArtworkUpdate`, `edit.previewArtworkTracking`, `edit.previewThemeImport`, `edit.previewThemeUpdate`

### events

`events.on`
