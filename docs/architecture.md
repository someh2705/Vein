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

Run examples from the repository root. The default scenes load glTF 2.0 binary assets directly. Blender is optional and only needed for offline conversion.

| Asset | Placement |
| --- | --- |
| [Dining room](../examples/nordic_dining/assets/room.glb) | The room shell, window, table, storage and picture frames use named material slots. The example maps these names to Ichor shaders. |
| [Vase](../examples/nordic_dining/assets/fluted.glb), [shade](../examples/nordic_dining/assets/pendant.glb), [saucer](../examples/nordic_dining/assets/saucer.glb) | Local Y-up coordinates in meters. Both pendant fixtures reuse one asset. |
| [Cornell blocks](../examples/glass_room/assets/blocks.glb) | One mesh entity contributes 24 triangles to the BVH after analytic primitives and emitters. |

[The GLB reader](../pkg/ichor/glb.blood) accepts a self-contained file up to 64 MB. It reads mesh zero in local space, with at most 256 indexed triangle primitives and one million triangles total. POSITION uses float32 VEC3. Indices use unsigned 8-, 16- or 32-bit values. `load_glb` expects one primitive. `load_glb_parts` retains material names across primitives. Meshes use geometric normals. Scene node transforms, sparse accessors, skins, animations, UV textures and glTF PBR shading are outside this runtime profile.

To bake transformed static objects into a single material slot, run this command with Blender 4.3 and replace the input and output paths. FBX, .gltf and .glb inputs are supported. The converter triangulates evaluated meshes and applies node transforms. It never renders images.

```sh
blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
  --python scripts/import_static.py -- model.fbx model.glb
```

The room is an independent authored GLB. Run `python3 scripts/build_models.py` to regenerate the smaller props and Cornell blocks. The vase source is a binary STL in millimeters. `python3 scripts/make_vase.py` rebuilds that source.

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
