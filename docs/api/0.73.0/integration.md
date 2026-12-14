# Royal Sculptor integration

Use the [inherited integration guide](../0.72.0/integration.md) with the [0.73.0 contract](reference.md). Require both terrain capabilities. The standard development build includes terrain.

Choose **Terrain → Terrain view**. Relief shows shaded walls and shadows. Cartographic keeps outlines flat for precision work. Elevation colours surfaces by absolute height. Switching views leaves the project and history unchanged. The view resets to Relief on reload.

1. Open Terrain and choose Ground or a supporting band. Enter an absolute elevation or a signed rise in metres with at most three decimal places.
2. Draw a simple outline on unoccupied ground. Backspace removes the last point. Press E to review, inspect the affected IDs, then press E to apply. Escape cancels.
3. Select a band and choose **Use selection as support** to nest another band. Use the Terrain filter to pick through regions. The deepest visible band wins.
4. Use Q and drag, or enter offsets and positive scale factors. Rotation and resize use the center of the selected outline’s bounds. Descendants move together. Vertex edits must leave every child inside.
5. To duplicate a leaf, choose the destination support and enter the offset. Its relative rise stays the same. Delete children individually before removing a parent.

Buildings, parcels, roads, paths, junctions, water and bridge decks must stay off the entire terrain footprint, including edges. This restriction applies even to a nested surface whose absolute elevation returns to zero. Regions and settlements may overlap terrain.

A project that can open within the preparation allowance can still exceed the smaller Review allowance. Preserve the saved project on refusal. Recovery remains opt-in with a 1 MiB checkpoint limit.
