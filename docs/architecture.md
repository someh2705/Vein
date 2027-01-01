# From entity to frame

## Ownership

| Layer | Owns | Example responsibility |
| --- | --- | --- |
| [vein_ecs](../pkg/vein_ecs/world.blood) | Entity generations, component ticks, commands | Define the components that describe a game object |
| [vein_app](../pkg/vein_app/fluent_app.blood) | Plugin installation, stage order, clocks, extraction | Register systems and select a runner |
| [osteon](../pkg/osteon/ecs.blood) | Contact solving and buoyancy, indexed component updates | Choose shape, mass, spawn rate and forces |
| [ichor](../pkg/ichor) | Geometry, sampling, light transport, display conversion | Author materials, place lights and animate cameras |
| [capillary](../pkg/capillary) | Ownership changes, replication budgets and recovery | Script peer behavior and traffic rules |
| [vein_procgen](../pkg/vein_procgen) | Spatial generation | Choose city layout and streaming scale |

The remaining dependencies are math, scenes and tile maps. The eight library packages have empty capability lists. The application and examples own host effects.

## Identity and scheduling

Use `world.spawn_with(mut column, component)` for a new object and `world.attach(entity, mut column, component)` for an additional component. Both take their tick from the world. Attach rejects dead handles and duplicates. Use the same world and columns together. Handles are local to their world.

The runner calls startup once. Every fixed step advances the ECS tick and runs registered gameplay systems before the physics plugins. Osteon writes the latest solved poses into component columns. Pre-update and update run before command application, world synchronization and render extraction. Post-update runs after rendering. The frame callback can encode or stream the completed output.

Use `resource_system` for updates that need only the game resource and frame clock. Use `camera_system` for a read-only resource and a writable camera. The runner skips inactive and despawned cameras. The [walkthrough](../examples/nordic_dining/main.blood) derives its position from the clock so adding a second camera cannot advance the animation twice.

The city and studio plugins each accept a named state type. A plugin for the wrong state fails type checking. The built-in plugins remain runtime choices. A missing 2D solver makes `spawn_disk` return `.None` without allocating an entity.

## Static mesh assets

Run the examples from the repository root. Nordic Dining loads [fluted.stl](../examples/nordic_dining/assets/fluted.stl) once at startup. Replace it with a binary STL exported with Y up, a centered base at the origin, and millimeters as the source units. The included vase is 239 mm tall. Run `python3 scripts/make_vase.py` to regenerate it.

- [vein_app.load_binary_stl](../pkg/vein_app/mesh.blood) owns file access. A missing or invalid file returns `.None`.
- [ichor.StaticMesh.from_binary_stl](../pkg/ichor/stl.blood) accepts up to one million triangles. It checks the facet count and rejects degenerate or non-finite geometry. It derives flat normals from winding.
- [build_dining_room_scene](../examples/nordic_dining/interior.blood) borrows the mesh. Calling `vase.place(mut prims, origin, 0.001f32, p.glossy_white)` converts millimeters to meters and assigns a scene material. Each placement adds triangles to the BVH input. STL has no standard UVs or scene hierarchy.

## City scene streaming

[The authoring pass](../examples/infinite_city/bake.blood) runs the scripted route without rendering. It writes missing 24 m districts as versioned files under `/tmp/vein_city_v1_*.vsp`. A still prepares only the final visible set. Each file carries a spatial key, record count, world-space bounds and material slots. Change the prefix version when authoring rules change.

During playback, [SceneStream](../pkg/vein_app/scene_stream.blood) compares the current ECS chunk entities against resident pages. It releases stale generations, reads missing files, then hands resident bounds to both views. A stationary observer causes no further reads. Reads are synchronous. The engine checks file length, key and finite bounds before inserting each page. The renderer still builds a shared BVH each tick. Navigation and pedestrian clearance use the procedural street layout.

## Current boundaries

- Static path-tracing scenes own a separate registry. Compilation packs geometry into a BVH. Light IDs are assigned after spheres and ordinary boxes, in the same order used by the light sampler.
- Disk, gear and buoyancy components map to append-only solver rows. Despawning hides the component from extraction. The solver still owns the row, so removing a collider during a simulation requires additional work. Links and static colliders remain solver data.
- The interior uses an entity camera and a baked primitive list. Its material patterns use procedural coordinates. The glass filter operates on display RGB and can remove isolated subpixel highlights.
- The ocean samples a prescribed Gerstner field. Bodies respond to water height and velocity. The simulation does not feed displacement back into the wave field.
- The city uses scripted input, simulated peer changes and an illustrative latency display. Network transport and WAN latency are outside the test.
- The older `App` API supports the effects and scene tests. The examples use `Engine<S>`. Runtime systems can still borrow the entire context.

## Reproduction

Run the five release commands in CI, then `python3 scripts/check_frames.py` with FFmpeg installed. It checks PPM dimensions, byte counts, contrast, and mean RGB differences against downsampled gallery frames. It catches large composition and exposure changes. Primitive tests cover local visibility and noise rejection.

For publication, run `python3 scripts/check_frames.py --exact` against the release renders used to create the PNGs. This decodes the PNGs and compares every RGB byte with the engine PPM payload. The default CI comparison allows for platform differences. The Glass Room check also measures local wall variation at two radii on the uncompressed frame. Its tone mapping and edge-aware sampling are part of Ichor.

For motion, run `bash scripts/capture.sh coin_cascade`, `bash scripts/capture.sh ocean_balls` or `bash scripts/capture.sh nordic_dining`. Each command renders RGB frames and verifies the encoded count before replacing the clip. Run captures sequentially, with no other scene flags present in `/tmp`. Run `bash scripts/reel.sh` to capture 2,560 city ticks and add English captions and telemetry with FFmpeg, libass and DejaVu Sans.

Video delivery uses lossy H.264. The city recording uses a 640×360 render, integer pixel doubling and a separate caption and telemetry overlay. New captures store the intermediate frames as lossless RGB.
