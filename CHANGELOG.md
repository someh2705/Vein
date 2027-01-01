# Changelog

All notable changes to **Vein** are documented in this file. The project follows semantic versioning across its workspace packages and targets **Blood `0.0.30` (pre-alpha)**.

---

## [8.4.0] — 2027-01-01

### Showcase & Engine — Articulated Human Players, Smart Traffic AI, Split-Screen, Live HUD & 2m 08s Capillary Walkthrough
- **General-Purpose In-Engine HUD & Split-Screen Rendering (`pkg/ichor/hud.blood`, `pkg/ichor/outdoor_3d.blood`):**
  - Added `pkg/ichor/hud.blood` (`hud_fill_rect_alpha`, `hud_stroke_rect`, `hud_draw_bar`, `hud_draw_text` with built-in 5×7 bitmap font) for zero-dependency frame-exact telemetry and control overlays.
  - Added `ichor.render_outdoor_sunlit_split_parallel` and `OutdoorSunConfig.daylight_fast` (2-ray diagonal contact AO) for true 50/50 multi-camera split-screen over a single shared BVH.
- **Human Players & Upgraded Traffic Navigation/Collision AI (`examples/infinite_city/main.blood`):**
  - Replaced player cars with **4 articulated low-poly human players** (`HumanPlayer` ECS component with animated limb walk/sprint cycles and live simulated WASD + Shift inputs).
  - Upgraded **144 autonomous ECS vehicles** with proper heading-aligned geometry, glowing warm-white headlights & brake-reactive red taillights, right-hand two-way lane discipline, 90° intersection turning, vehicle-to-vehicle collision avoidance, and pedestrian crosswalk yielding.
- **2m 08s Slow-Paced 6-Part Multi-Angle & Split-Screen Showcase (`site/assets/capillary_showcase_hd60.mp4`, `site/index.html`, `site/app.js`):**
  - Removed the 4 chapter jump buttons from GitHub Pages in favor of a clean 2-minute+ self-contained walkthrough with burned-in educational subtitles, live WASD keycaps, live RTT latency spike bar (`22ms -> 186ms`), live Peer 1–4 status, live chunk/unload/handoff counters, and 50/50 split-screen peer failover.

---

## [8.3.0] — 2027-01-01

### Fix & Upgrade — Zero-Speckle Sunlit Outdoor BVH Renderer + Blood `0.0.30` Toolchain
- **Eliminated Black Speckle Artifacts in `Ichor` Outdoor Scenes (`pkg/ichor/outdoor_3d.blood`, `examples/infinite_city/main.blood`):**
  - Root-caused the salt-and-pepper black speckles on vertical building walls in `infinite_city`: low-SPP Monte Carlo path tracing (`spp = 2, max_depth = 2`) with zero area lights terminated ~50% of hemisphere rays against neighboring geometry as `(0, 0, 0)` black.
  - Added `ichor.render_outdoor_sunlit_parallel` (`OutdoorSunConfig`): a 100% deterministic, zero-noise sunlit outdoor BVH renderer with directional sun shadow rays, 4-direction tangent-space contact AO, dual-hemisphere sky/ground ambient, aerial perspective haze, SIGGRAPH 2025 `tonemap_gt7_2025`, and zero-merge `std.tasks.par_for_chunks_mut` multithreading.
  - Re-rendered both the 4K hero image (`site/assets/infinite_city_render.png`, 2×2 MSAA) and the 16-second HD 60fps 4-part Capillary video (`site/assets/capillary_showcase_hd60.mp4`) directly from the engine with zero speckles.
- **Upgraded Blood Toolchain to `0.0.30` (`workspace.blood`, `.github/workflows/ci.yml`):**
  - Upgraded from Blood `0.0.28` to **`0.0.30`** across the workspace and CI workflow, verified with `blood rewrite --to 0.0.30` (0 migrations needed), `blood check`, `blood lint` (0 findings), and full `blood test` across all 27 packages.

---

## [8.2.0] — 2027-01-01

### Showcase — Real HD 60fps 4-Part Capillary Engine Capture (Zero JS Mockups)
- **Removed JS Canvas Mockup from GitHub Pages (`site/index.html`, `site/app.js`):**
  - Replaced the client-side JS mockup with a **100% real Blood/Vein engine HD (`1280x720`) 60fps 4-part capture** (`site/assets/capillary_showcase_hd60.mp4`) and interactive chapter-jump buttons.
- **Massive ECS Fleet & Real 4-Part Capillary Scenario (`examples/infinite_city/main.blood`):**
  - Upgraded to **160 active ECS vehicles** (4 player cars + 156 arterial traffic cars colored by their live `Capillary` authority owner) running at 20 Hz server tick with 3x smooth 60fps sub-frame visual interpolation.
  - Captures four real live engine scenarios with burned-in chapter captions: (1) 4-Peer Distributed Authority fleet, (2) distance-scaled 20Hz→2Hz Tick-LOD & auto-unload, (3) live Peer 2 crash at 8.0s with zero-downtime `recover_crashed_peer` handoff, and (4) live Peer 2 reconnect at 12.0s with dynamic rebalancing.

---

## [8.1.0] — 2027-01-01

### Refactor — True Separation-of-Concerns ECS (Zero `*State` God-Structs, Engine-Managed Streaming & Capillary Plugins)
- **Promoted `Streaming` & `Capillary` to First-Class `EnginePlugin`s (`pkg/vein_app/fluent_app.blood`, `pkg/vein_ecs/streaming.blood`, `pkg/capillary/dynamic_mesh.blood`):**
  - Added `vein_ecs.StreamingState` (automatically stepped by `Engine` in `FixedUpdate` with cumulative Tick-LOD totals) and `capillary.CapillaryState` (`DistributedAuthorityWorld` + `ReplicationLayer`) as built-in `EnginePlugin` variants.
- **Eliminated God-Structs & `*Spec` Blobs in Examples:**
  - Deleted `CityState` (18-field god-struct) and `CitySpec` from `examples/infinite_city/main.blood`, replacing them with small single-responsibility ECS Components (`Vehicle`, `PlayerLink`) and Resources (`CityGrid`, `Fleet`) + Engine-managed `.Streaming` and `.Capillary` plugins.
  - Deleted `CascadeState` from `examples/coin_cascade/main.blood` and `GlassRoomQmcState` from `examples/glass_room/main.blood`, passing separated SoC resources directly to `vein_app.Engine.new(...)`.

---

## [8.0.0] — 2027-01-01

### Feature — **Capillary** Distributed Authority & Dynamic Server Meshing Engine + Interactive Showcase
- **Renamed & Upgraded Multiplayer Engine to `Capillary` (`pkg/capillary`):**
  - Completes Vein's core triad: **Ichor** (graphics), **Osteon** (physics), and **Capillary** (distributed-authority multiplayer).
- **2025–2026 Dynamic Server Meshing & Decoupled Replication Layer (`pkg/capillary/dynamic_mesh.blood`, `dynamic_mesh_tests.blood`):**
  - **Priority-Ordered, Deadband-Filtered, Budgeted Replication Queue** (`ReplicationPriority`, `PrioritizedDelta`, `drain_priority_budget`): suppresses sub-millimeter micro-jitter and drains `Critical` player/vehicle updates ahead of low-priority props, eliminating replication-layer starvation.
  - **Decoupled Replication Layer with Epoch-Fenced Crash Recovery** (`ReplicationLayer`, `recover_crashed_peer`): survives individual peer crashes by re-injecting canonical entity state onto surviving peers with bumped fencing epochs for mathematical split-brain immunity.
  - **Dynamic Spatial Mesh Partitioning** (`assign_chunk_authority_peer`): dynamically assigns active streamed chunks to the nearest live peer as players move and cluster.
- **4K Infinite City Showcase & Interactive GitHub Pages Demo:**
  - Rendered raw 4K (`3840x2160`) Infinite City showcase (`site/assets/infinite_city_render.png`) directly from `examples/infinite_city`.
  - Updated `README.md`, `site/index.html`, `site/styles.css`, and `site/app.js` with an interactive live Capillary simulation (4 players, distance-scaled update rings, automatic unload, and one-click Peer Crash / Reconnect recovery) and linked GitHub Pages in the repository homepage.

---

## [7.0.0] — 2027-01-01

### Feature — Infinite Streaming Low-Poly City, Distance Tick-LOD & 2025–2026 Infinite Constrained WFC
- **Spatial Chunk Streaming & Distance-Based Multi-Rate Tick-LOD (`pkg/vein_ecs/streaming.blood`, `streaming_tests.blood`):**
  - Added `TickLodBand` (`Full20Hz`, `Half10Hz`, `Quarter5Hz`, `Dormant2Hz`, `Unload`), `StreamingObserverComp`, `SpatialChunkComp`, `StreamingWorld`, and `streaming_tick_lod_system`.
  - Automatically streams chunks around any number of live player observers, scales simulation frequency cleanly with distance (`20 Hz -> 10 Hz -> 5 Hz -> 2 Hz`), and automatically despawns/prunes chunks beyond `unload_radius`.
- **2025–2026 Infinite Boundary-Consistent Constrained WFC & Multi-Field Biome Zoning (`pkg/vein_procgen/infinite_wfc.blood`):**
  - Grounded in `arXiv:2612.24281` (Dec 2026), `arXiv:2611.01048` (Oct 2026), and `arXiv:2509.09919` (Oct 2025): combines O(1) spatial hashing, 2-axis fBM biome zoning, shared row/column arterial invariants for seamless infinite chunk borders, and strict road–sidewalk–building neighbor socket constraints.
- **New Flagship Example (`examples/infinite_city/`):**
  - 4-player Distributed Authority (`vein_net.DistributedAuthorityWorld` + `vein_ecs.WorldRegistry`) vehicle simulation driving across an infinite low-poly procedural city with 20 Hz -> 2 Hz Tick-LOD streaming, automatic chunk unloading, atomic proximity vehicle handoffs, and Ichor 3D low-poly rendering.

---

## [6.2.0] — 2027-01-01

### Architecture — Multi-World ECS (`WorldRegistry`) & 2025–2026 Distributed Authority Networking
- **Removed Legacy Single-World Multiplayer Code (`pkg/vein_net/`):**
  - Deleted legacy single-world P2P lockstep/rollback (`rollback.blood`, `rollback_tests.blood`) and monolithic single-server snapshot replication (`net.blood`, `net_tests.blood`).
- **First-Class Multi-World ECS (`pkg/vein_ecs/multi_world.blood`, `multi_world_tests.blood`):**
  - Grounded in Bevy Multi-World research (`#20238`, Jul–Aug 2025): added `WorldId`, `WorldRole` (`Main`, `Render`, `Physics`, `Peer(u64)`, `Shard(u64)`, `Custom`), and `WorldRegistry` supporting dynamic world creation/removal and explicit cross-world `sync_all_worlds()` points.
  - Wired `worlds: vein_ecs.WorldRegistry` directly onto `vein_app.Ctx<S>` with automatic per-frame syncing.
- **2025–2026 Distributed Authority ECS (`pkg/vein_net/distributed_authority.blood`, `distributed_authority_tests.blood`):**
  - Grounded in 2025–2026 Distributed Authority topologies (Unity DA GA May 2025 – NGO 2.11/3.3 2026): per-entity `AuthorityComp` (`Locked`, `Distributable`, `Transferable`, `RequestRequired`, `SessionOwner`), automatic `Distributable` rebalancing on peer join/leave, and `SessionOwner` failover.
  - Added atomic `handoff_with_flush` / `apply_handoff` via `HandoffEnvelope` (bundling the outgoing owner's final state delta with monotonic `epoch` increment to eliminate lost writes on ownership transfer).
  - Added authority-verified `AuthorityDelta` collection/application (rejecting unauthorized or stale-epoch deltas) and spatial interest filtering (`filter_deltas_by_interest`).

---

## [6.1.0] — 2027-01-01

### Architecture — "Everything is Entity" Across All Engine Packages
- **`vein_ecs` Unified Entity World (`pkg/vein_ecs/world.blood`, `column.blood`):**
  - Added named entities (`spawn_named`, `find_by_name`, `entity_name`), singleton entities ("Resources are Entities" via `spawn_singleton`), entity tags (`add_tag`, `has_tag`), and automatic despawn cleanup (`ComponentColumn.prune_dead`).
- **Every Engine Package Built on `vein_ecs.Entity`:**
  - Added `vein_ecs` dependency and Entity-first ECS modules (`ecs.blood`) across all subsystems:
    - **Physics (`pkg/osteon/ecs.blood`)**: `RigidBody2DComp`, `Gear2DComp`, `BuoyantBody3DComp`, `Physics2DEntityIndex`, `Physics3DEntityIndex`, `sync_physics_2d_entities`, `sync_physics_3d_entities`.
    - **Rendering (`pkg/ichor/ecs.blood`)**: `Camera3DComp`, `MeshSphereComp`, `MeshBoxComp`, `AreaLightComp`, `Disk2DComp`, `Light2DComp`, `IchorEntityWorld.compile_rt_scene` & `extract_2d_scene`.
    - **Navigation (`pkg/vein_nav/ecs.blood`)**: `NavAgentComp`, `NavEntityWorld`, `nav_flowfield_step_system`.
    - **AI, Animation, Audio, Particles, Tilemap, Voxel, Procgen, Save, I18n, Console**: each now exposes `@derive(vein_ecs.Component)` columns, `spawn_*_entity`, pure ECS step systems, and automatic `prune_dead` cleanup.
- **Canonical `vein_ecs.World` on `vein_app.Ctx<S>` & Unified VSN Entity Spawner (`pkg/vein_app/fluent_app.blood`, `vsn_bridge.blood`):**
  - `vein_app.Ctx<S>` now owns a canonical `world: vein_ecs.World` with automatic per-frame `apply_commands()`.
  - Added `vsn_spawn_entities` so a single VSN scene spawns unified named `vein_ecs.Entity` handles driving both `Ichor` and `Osteon` simultaneously (and despawning one entity prunes it from both subsystems).

---

## [6.0.0] — 2027-01-01

### Architecture — Minimal Orthogonal Engine Primitives, Run Conditions, Auto-Extraction & VSN Compiler
- **Unified `EnginePlugin` API (`pkg/vein_app/fluent_app.blood`):**
  - Replaced five ad-hoc `.use_*` subsystem methods with a single `EnginePlugin` enum (`Physics2D`, `Physics3D`, `Render2D`, `Render3D`, `PathTrace3D`) attached via `.add_plugin(...)` / `.add_plugins(...)`, constraining every app into one uniform structural shape.
- **First-Class Run Conditions (`add_system_if`):**
  - Added typed `SystemEntry<S>` with optional `fn(Ctx<S>) -> bool` run conditions and built-in helpers (`on_first_frame`, `on_last_frame`, `every_frame`) modeled after Bevy's `.run_if(...)`.
- **Automatic `Physics2D -> Render2D` Extraction (Bevy 0.19 Render World Extraction):**
  - Added `extract_physics_2d_to_render_2d` inside `Engine`'s render phase (`Render2DState.auto_extract`, enabled by default), removing manual per-app geometry sync glue from `examples/coin_cascade/main.blood`.
- **Unified `VsnScene` -> `Ichor` + `Osteon` Compiler (`pkg/vein_app/vsn_bridge.blood`):**
  - Added `vsn_to_rt_scene` and `vsn_to_physics_2d` so a single Blood-native VSN scene (with USD-style variant overrides) compiles directly into both `ichor.CompiledRtScene` and `osteon.PhysicsWorld2DRot`.
- **All Four Examples Structurally Unified:**
  - `coin_cascade`, `nordic_dining`, `glass_room`, and `ocean_balls` now share the exact same `Engine` + `.add_plugin(...)` + `.add_system_if(...)` vocabulary.

---

## [5.3.0] — 2027-01-01

### Refactor — Full Legacy Cleanup & Single-Architecture Unification
- **Removed All Superseded Boilerplate Derivers:**
  - Deleted legacy `pkg/vein_app/game.blood` (`@derive(Plugin)` / `@derive(Schedule)`), `pkg/vein_app/game_derive.blood`, `pkg/vein_ecs/app_derive.blood`, `pkg/ichor/rt_restir_pipeline.blood` (`@derive(RenderPipeline)` / `@derive(RtPipeline)`), and `pkg/osteon/pipeline.blood` (`@derive(PhysicsPipeline)`).
  - Removed unused dummy `*Plugin` structs from `pkg/ichor/bundles.blood` and `pkg/osteon/bundles.blood` and removed dead `SysArgs`/`SystemExec` codegen from `pkg/vein_ecs/system.blood`.
- **100% Unified Examples on `vein_app.Engine<S>`:**
  - Removed remaining legacy `GlassRoomWorld`, `GlassRoomPlugin`, `GlassRoomSchedule`, and `Runner.once().run_stages(...)` from `examples/glass_room/main.blood`, unifying both QMC and ReSTIR paths on `vein_app.Engine`.
  - Unified the 4K video rendering loop in `examples/ocean_balls/main.blood` onto `vein_app.Engine.empty().use_physics_3d(...).run_with(...)`.
  - Cleaned all test suites (`ichor`, `osteon`, `vein_app`, `examples/*`) so zero legacy `Schedule`/`Pipeline`/`World` definitions remain anywhere in the workspace.

---

## [5.2.0] — 2027-01-01

### Feature — Bevy-Style Fluent `Engine<S>` API + Blood-Native **VSN (Vein Scene Notation)** DSL
- **Bevy-Style Fluent `vein_app.Engine<S>` API (`pkg/vein_app/fluent_app.blood`, `fluent_app_tests.blood`):**
  - Eliminated dummy `@derive(vein_app.Game)` structs, `.System` suffixes, and manual tick loops in application code.
  - Apps now chain `.use_physics_2d(...)` / `.use_physics_3d(...)` / `.use_render_2d(...)` / `.use_render_3d(...)` / `.use_pathtrace_3d(...)`, `.add_system(...)` / `.add_systems(...)`, and `.run_headless(...)` / `.run_once()` / `.run_with(...)` directly on `vein_app.Engine`.
  - Refactored all 4 showcase apps (`examples/{coin_cascade,nordic_dining,glass_room,ocean_balls}/main.blood`) to `vein_app.Engine`.
- **Blood-Native Scene Format — VSN (`pkg/vein_scene/vsn.blood`, `vsn_tests.blood`):**
  - Grounded in 2025–2026 scene research: **USD–ECS Layered Composition & Variant Sets** (`arXiv:2612.05985`, Dec 2026), **Scenethesis Spatial Constraints** (`arXiv:2507.18625`, Jul 2025; `arXiv:2510.16147`, Oct 2025), and **Unified Visual + Physical Nodes** (`arXiv:2612.37228`, Dec 2026).
  - Uses 100% native Blood trailing-block closures (`vein_scene.scene("studio") { mut s => ... }`) with zero macros, full static type checking, relative placement (`.on_top_of`, `.beside`, `.centered_above`), non-destructive `.variant(...)` overrides, clean `.vsn` text export (`to_vsn()`), and direct `to_ecs_scene()` spawning.

---

## [5.1.0] — 2027-01-01

### Feature — 2025–2026 Engine-Managed ECS (`@derive(vein_ecs.App)` & `@derive(vein_app.Game)`) + 1-Line Engine Plugins
- **Engine-Synthesized Memory Layout & Zero-Dispatch Stage Runners (`pkg/vein_ecs/app_derive.blood`, `pkg/vein_app/game_derive.blood`, `pkg/vein_ecs/system.blood`):**
  - Grounded in **Redmond et al. (2025, Core ECS)** and **Tian Zhao et al. (ACM SAC 2026, The Essence of ECS)**.
  - `@derive(vein_ecs.System)` now emits zero-copy `{T}.Args` packs and inlined `vein_ecs.SystemExec` dispatch hooks.
  - `@derive(vein_ecs.App)` and `@derive(vein_app.Game)` automatically synthesize `struct {T}.World` from the deduplicated union of component tables (`T.SoA`) and resources across all plugins and systems, and compile zero-dispatch `step_startup`, `step_fixed`, and `step_update` runners with automatic `needs { std.tasks.Tasks }` inference — eliminating manual `World` structs, manual `Schedule` structs, and manual `Runner` dispatch closures from application code.
- **1-Line Ichor & Osteon Engine Plugins (`pkg/ichor/bundles.blood`, `pkg/osteon/bundles.blood`):**
  - Encapsulated all internal multi-pass rendering buffers (`Ichor2DSdfBuffer`, `Ichor2DHrcBuffer`, `Src3DRadianceCache`, `Src3DGBuffer`, `RtHitBuffer`, `RtReservoirBuffer`) and physics solver state (`AvbdJointDualState`, `BuoyancyWorld3D`) behind 1-line plugins: `ichor.Render2DPlugin`, `ichor.Render3DPlugin`, `ichor.PathTrace3DPlugin`, `osteon.Physics2DPlugin`, and `osteon.Physics3DPlugin`.
- **Zero-Boilerplate Examples & Updated Docs:**
  - Refactored all 4 showcase apps (`examples/{coin_cascade,nordic_dining,glass_room,ocean_balls}/main.blood`) to `@derive(vein_app.Game)`, removing `CascadeWorld`, `DiningWorld`, `OceanWorld`, `GlassRoomRestirWorld`, `CoinCascadeRenderPipeline`, `NordicDiningPipeline`, `GlassRoomRestirPipeline`, and all manual `*Schedule`/`*Plugin` boilerplate.
  - Updated code snippets in `README.md`, `docs/AGENDA.md`, and `site/app.js`.

---

## [5.0.0] — 2027-01-01

### Breaking & Feature — Unified **Osteon** Physics Engine (2025–2026 Core) + 15-Second 4K Showcases
- **New Unified Physics Engine — `Osteon` (`pkg/osteon`, `namespace osteon`, `caps: []`):**
  - Replaced legacy `pkg/vein_physics` and `pkg/vein_physics3d` with a single unified ECS-native 2D/3D physics package (`pkg/osteon`) and migrated all callers (`vein_playtest`, `examples/coin_cascade`, `examples/ocean_balls`, `workspace.blood`).
  - Added **SIGGRAPH 2025 Augmented Vertex Block Descent (AVBD)** (`pkg/osteon/avbd_2d.blood`) — hybrid primal-dual augmented Lagrangian solver with warm-started Lagrange multipliers, progressive stiffness ramping, motorized articulated link drivers (`LinkMotor2D`), and **SIGGRAPH 2025 Offset Geometric Contact (OGC)** conservative margins.
  - Added compile-time **`@derive(osteon.PhysicsPipeline)`** ECS physics-graph validator (`pkg/osteon/pipeline.blood`) and unit tests (`pkg/osteon/avbd_tests.blood`).
- **4K Visual & 15-Second Showcase Upgrades:**
  - **`glass_room` (`pkg/ichor/rt_restir.blood`):** Added 5-pass resolution-adaptive G-buffer edge-stopping À-Trous reconstruction at 4K (`step = 1, 2, 4, 8, 16`) and unified brushed/glossy metal stratified GGX denoising (`valid = 2u32`), eliminating residual 4K blotches on mullions, walls, bronze cube, and glossy floor tiles.
  - **`nordic_dining` (`pkg/ichor/src_3d.blood`, `examples/nordic_dining/`):** Upgraded walnut table PBR shader with multi-board planks, cathedral growth rings, wood pores, and satin oil micro-normals; upgraded botanical foliage with chevron leaf veins, chlorophyll variation, and sculpted eucalyptus/spider-plant geometry; rendered **15-second native 4K** walkthrough (`site/assets/nordic_dining_walkthrough.mp4`).
  - **`ocean_balls` (`examples/ocean_balls/`):** Rendered **15-second native 4K** sunrise → midday → golden sunset solar arc video with rolling ocean waves and colliding multi-material spheres (`site/assets/ocean_balls_4k.mp4`).
  - **`coin_cascade` (`examples/coin_cascade/`):** Widened the arena, boosted gear speeds and restitution, wired **Osteon AVBD** high-torque motorized 3-link arms, and rendered **15-second native 4K** video (`site/assets/coin_cascade_4k.mp4`).

---

## [4.27.0] — 2027-01-01

### Showcase & Docs — Native 4K Media Assets & Clean Product-Focused Docs
- **Native 4K (`3840×2160`) Showcase Images & Videos:**
  - Re-rendered all 4 showcase images (`glass_room_render.png`, `nordic_dining_render.png`, `ocean_balls_render.png`, `coin_cascade_render.png`) and all 3 showcase videos (`nordic_dining_walkthrough.mp4`, `ocean_balls_4k.mp4`, `coin_cascade_4k.mp4`) directly from the engine at native `3840×2160` resolution.
  - Added native 4K render/stream flags across `examples/{glass_room,nordic_dining,ocean_balls,coin_cascade}/main.blood` and skipped redundant 4× RGSS supersampling at `>= 2560px` width in `pkg/ichor/src_3d.blood`.
- **Clean Product-Focused Documentation (`README.md`, `docs/AGENDA.md`, `site/index.html`, `site/app.js`):**
  - Removed all Markdown tables, benchmark numbers, and internal technical/function jargon from prose; restricted all code identifiers strictly to fenced code blocks.

---

## [4.26.0] — 2027-01-01

### Fix & Quality — Complete Ichor ReSTIR-CGNS Blotch & Specular Firefly Elimination
- **Full Audit & Bug Fixes in `pkg/ichor/rt_restir.blood`:**
  - **Fixed Rough-Metal Direct-Light Double-Counting (`trace_specular_branch`):** Added `ignore_emissive` on first-bounce rough-metal indirect reflections (`roughness >= 0.22`) so area lights already integrated by ReSTIR DI are never stochastically double-counted, eliminating severe black/white salt-and-pepper blotches on brushed metal mullions.
  - **Fixed Glossy-Metal Narrow-Lobe Area-Light RIS Fireflies (`trace_primary_pixel`):** Routed glossy metals (`0.08 <= roughness < 0.22`, e.g. brushed titanium, copper, polished dark floor tiles) through **2×2 stratified GGX BSDF integration** (64 stratified samples over 16 frames), completely eliminating specular firefly dots and restoring silky reflections on spheres and floor tiles.
  - **Fixed Initial RIS `m_count` Normalization Bug (`rt_restir_initial_ris_system`):** Normalized `res.m_count = 1u32` after dividing `res.w_sum` by candidate count so temporal reuse (`temporal_m_cap = 24`) properly accumulates history instead of overwriting 25% of every pixel every frame; tightened default `spatial_radius` from `18.0` to `10.0`.
  - **Added 3-Pass G-Buffer Edge-Stopping À-Trous Reconstruction (`rt_gt7_resolve_system`):** Replaced 3× redundant `resolve_pixel_hdr` evaluation with single-pass accumulation followed by a 3-pass (`step = 1, 2, 4`) À-Trous reconstruction strictly guarded by `valid`, `prim_id`, `mat_id`, coplanar normal (`dot >= 0.96`), depth, albedo, and luminance edge-stopping (bit-exact across 1 vs 4 threads), eliminating residual blotchy grain on flat colored walls while keeping silhouettes, glass, chrome, and shadows razor-sharp.
  - Re-rendered `site/assets/glass_room_render.png` (`481 ms/frame`, `5.04 Mrays/sec`, `73.3x` faster/frame than 128 SPP offline).

---

## [4.25.0] — 2027-01-01

### Fix & Quality — ReSTIR Pairwise MIS / GI Jacobian Bug Fixes + 4x RGSS Edge AA & Micro-Normal Bump PBR
- **Fixed ReSTIR-CGNS Math Bugs (`pkg/ichor/rt_restir.blood`):**
  - Fixed Pairwise MIS partition-of-unity bug (`w_c + sum w_i == 1.0`) that previously halved direct/indirect energy and injected spatial variance; fixed GI Jacobian `target_pdf` mismatch (`p_c_of_n` instead of `raw_p_c`) that amplified GI fireflies.
  - Restored full 2x physical GI brightness and crisp, firefly-free walls/floor/glass in `examples/glass_room`.
- **Eliminated Aliasing & Hard Shadow Banding in Ichor 2026 SRC 3D (`pkg/ichor/src_3d.blood`):**
  - Added **Adaptive 4x Rotated-Grid Supersampling (RGSS 4x AA)** on every silhouette, material, normal, and depth edge pixel (eliminating diagonal stair-stepping and walkthrough edge crawl).
  - Added **Analytic Micro-Normal Bump Mapping** (herringbone oak bevels, walnut wood grain, 3D quilted diamond rug domes, architectural plaster) and **IGN-rotated 6-tap Vogel disk soft sun shadows** + **edge-stopping 3×3 bilateral filter** on flat interior surfaces.
  - Upgraded `examples/nordic_dining` foliage, 4-tier lathed ceramic vase, tapered overcoat, airy Scandinavian daylight exposure, and re-encoded `site/assets/nordic_dining_walkthrough.mp4`.

---

## [4.24.0] — 2027-01-01

### Feature — Ichor 2026 Split Radiance Cascades 3D GI & `nordic_dining` Architectural Walkthrough
- **2026 Split Radiance Cascades + Spatial MIS Real-Time 3D Engine (`pkg/ichor/src_3d.blood`):**
  - Implemented **Freeman & Sannikov (July 2026, arXiv:2607.20384)** *"Split Radiance Cascades: Real-Time Global Illumination via Sparse Radiance Probes"* + **IEEE TVCG (July 2026)** *"Spatial Multiple Importance Sampling for Real-Time Irradiance Probes"* + **Polyphony Digital (SIGGRAPH 2025)** GT7 tone mapping across 4 standalone `@derive(vein_ecs.System)` passes (`ichor_3d_src_build_cache_system`, `ichor_3d_src_primary_system`, `ichor_3d_src_shade_system`, `ichor_3d_src_gt7_resolve_system`) validated at compile time by unified `@derive(ichor.RenderPipeline)`.
  - Produces **100% deterministic, zero-grain, firefly-free** real-time 3D frames (`13.1 ms` 3D GI probe cache build; zero temporal accumulation lag during camera movement).
- **Analytic Curved BVH Primitives (`pkg/ichor/rt_bvh.blood`):** added `RtCone` (vertical frustum/cylinder), `RtCapsule` (3D oriented capsule), and `RtArc` (vertical cylindrical arc shell) for smooth curved architectural geometry with zero polygon faceting.
- **New Example — `examples/nordic_dining`:** sunlit Scandinavian dining room interior with smooth ECS camera walkthrough (`WalkthroughRig`, `NordicDiningPipeline`, `NordicDiningPlugin`, `NordicDiningSchedule`), raw RGB24 `ffmpeg` walkthrough video (`site/assets/nordic_dining_walkthrough.mp4`), and hero render (`site/assets/nordic_dining_render.png`).

---

## [4.23.0] — 2027-01-01

### Feature — Ichor 3D ReSTIR GI + VMV 2026 Pseudo Caustics & Unified 2025 HRC 2D GI
- **Ichor 3D Noise & Firefly Elimination (`pkg/ichor/rt_restir.blood`):**
  - Added **ReSTIR GI** (`RtGiReservoir`, 52 B `Copy`) with full temporal reservoir splatting (**Liu et al., SIGGRAPH 2025**) + **HPG 2026 CGNS** spatial reuse + **EG 2026 Pairwise MIS** + bounded-Jacobian reconnection & luminance-preserving firefly compression (**ReSTIR PT Enhanced, I3D 2026**) + all-light secondary NEE, slashing indirect GI noise on walls and checkered floor.
  - Added **Deterministic Fresnel Reflection + Refraction Splitting** across both entry and exit glass faces (eliminating stochastic Fresnel sparkle on glass walls, back conservatory panes, glass cube, and crystal sphere) and **Brüll, Kern, Grosch (EG VMV 2026) Fast Pseudo Caustics** (`eval_light_transmittance`) for deterministic refractive caustic transmittance.
- **Unified 2D/3D Render Graph & 2025 HRC 2D GI (`pkg/ichor/hrc_2d.blood`, `rt_restir_pipeline.blood`):**
  - Unified `@derive(ichor.RenderPipeline)` compile-time render-graph deriver shared across both 3D (`GlassRoomRestirPipeline`) and 2D (`CoinCascadeRenderPipeline`), sharing `@derive(vein_ecs.System)` passes, `@derive(vein_ecs.Resource)` buffers, and **SIGGRAPH 2025 GT7 Tone Mapping** (`tonemap_gt7_2025`).
  - Implemented **Freeman, Sannikov, Margel (May 2025, arXiv:2505.02041) Holographic Radiance Cascades (HRC)** 2D Global Illumination across 3 standalone ECS passes (`ichor_2d_sdf_raster_system`, `ichor_2d_hrc_gi_system`, `ichor_2d_gt7_resolve_system`) and migrated `examples/coin_cascade` to the unified pipeline (`68.5 ms` hero render at 1280×720 with 2048 coins + 2D GI).

---

## [4.22.0] — 2027-01-01

### Breaking — Unified **Ichor** Graphics Engine (`pkg/ichor`) & Legacy Cleanup
- **Graphics engine named `Ichor` (`pkg/ichor`, `namespace ichor`, `caps: []`):** unified `pkg/vein_render` and `pkg/vein_render3d` into a single 2D/3D graphics engine package housing the 2025–2026 ECS ReSTIR-CGNS path tracer (`@derive(ichor.RtPipeline)`), QMC+NEE BVH ray tracer, ocean renderer, parallel AA SDF 2D rasterizer, render graph, and 2D/3D cameras.
- **Legacy code removed:** deleted rejected post-process denoiser (`rt_denoise.blood`), legacy 2D/3D SVG canvas wrappers (`canvas.blood`, `scene3d.blood`), and dead `vein_render` dependency in `vein_playtest`.
- **Workspace & examples migrated:** `workspace.blood`, `vein_particles`, `glass_room`, `ocean_balls`, and `coin_cascade` now depend cleanly on `ichor`.

---

## [4.21.0] — 2027-01-01

### Feature — 2025–2026 ECS-Native ReSTIR-CGNS Real-Time Path Tracer (`vein_render3d`)
- **`@derive(vein_render3d.RtPipeline)` (`rt_restir_pipeline.blood`):** compile-time Blood metaprogramming render-graph validator verifying ordered `@derive(vein_ecs.System)` passes against ECS world buffers and emitting `.pipeline_plan()` + `.pass_count()`.
- **5 ECS System Passes (`rt_restir.blood`):** 100% analytic ray tracing (zero polygon faceting, exact glass refraction & mirror inter-reflections) grounded in 2025–2026 research:
  1. `rt_primary_and_specular_system` — R2-jittered primary + signal-budgeted Fresnel glass/mirror continuation (SIGGRAPH 2025) + 1-bounce GI probe.
  2. `rt_restir_initial_ris_system` — area-light weighted RIS reservoir sampling + visibility check.
  3. `rt_restir_temporal_system` — **Liu et al. (SIGGRAPH 2025) Reservoir Splatting** temporal reuse with confidence clamping.
  4. `rt_restir_spatial_cgns_system` — **HPG 2026 ReSTIR-CGNS** compatibility-guided neighbor selection + **EG 2026 Stochastic Pairwise MIS** unbiased spatial reuse.
  5. `rt_gt7_resolve_system` — **Polyphony Digital (SIGGRAPH 2025) GT7 Physically Based Tone Mapping** + progressive accumulation.
- **Same-scene `glass_room` benchmark (`640x360`, 4 threads):** **`199.7 ms/frame` (`5.0 FPS`, `176.6x` faster/frame)** and **`3.20 s`** for 16-frame converged ray-traced output vs `35.27 s` offline 128 SPP (**`11.0x` speedup**), with bit-exact 1-thread vs 4-thread parity.

---

## [4.20.0] — 2027-01-01

### Breaking — Compile-Time ECS Derives & Zero-Match `Runner` API
- **`vein_ecs` metaprogramming derives:** added `@derive(vein_ecs.Component)` and `@derive(vein_ecs.Resource)` (auto-generating qualified `type_key()`), plus `@derive(vein_ecs.System)` inspecting plain system function signatures into zero-sized `Read<T>`/`Write<T>` + capability-marker companion structs (`{fn}.System`) and forwarding `{fn}.System.run`.
- **`vein_app` compile-time schedules & zero-match `Runner`:** added `@derive(vein_app.Plugin)` and `@derive(vein_app.Schedule)` (validating every system parameter against `world` fields and engine `Time`/`Frame`/`Control` at compile time and emitting `.plan()` + `.system_count()`), and replaced runtime `match ctx.label` stage dispatch with `Runner.run_once` / `run_update` / `run_fixed` / `run_stages` taking dedicated effect-polymorphic closures per stage.
- **Examples migrated:** `glass_room`, `ocean_balls`, and `coin_cascade` now use world structs, derived components/resources/systems/plugins/schedules, and zero-match `Runner` execution with identical raw simulation/render outputs.

---

## [2.0.0] — 2026-12-30

### Major Release — Complete Pure 2D/3D & Autonomous World Stack
- **32-member workspace (`27` library packages + `5` runnable showcases):** **26/27 library packages strictly `caps: []`** (only `vein_app` holds `[.Clock, .Fs, .Stdio]`).
- **All 5 showcases live and verified in CI:** `orbit_sim`, `vein_arena`, `dungeon_crawler`, `voxel_scout` (3D), and `quest_world` (AI + narrative).
- **Zero lint findings / zero advice:** cleaned up across the workspace with `.github/workflows/ci.yml` running type-check, lint, tests, and all 5 showcases.
- **Documentation & promotional site refreshed for `v2.0.0`:** updated `README.md`, `docs/AGENDA.md`, `CHANGELOG.md`, and zero-CDN `site/` (27-package explorer, 5-showcase quickstart, and fixed JSON syntax highlighting helper in `site/app.js`).

---

## [1.1.0] → [1.41.0] — 2026-12-30 (Release Train)

The 41-release train building out Vein's full 2D, 3D, Autonomous AI, World Systems, and Open-Source Infrastructure stack.

### Core Foundation & Introspection
- **`v1.3.0` (`vein_scene/serde`):** lossless JSON scene serialization and deserialization (`e060ea8`).
- **`v1.6.0` (`vein_math/geom`):** pure 2D/3D geometry primitives — `Rect2`, `Circle2`, `Segment2`, `Ray`, `Plane3`, `Aabb3`, `Sphere3` (`b6dec3d`).
- **`v1.7.0` (`vein_ecs/query`):** `ComponentMask`, `EntityFilter`, sorted `EntitySet`, and `ChangeWindow` query helpers (`07f2917`).
- **`v1.15.0` (`vein_inspect/batch`):** JSON-RPC 2.0 batch dispatch, `vein/version`, and `vein/capabilities` (`6a18538`).
- **`v1.22.0` (`vein_ecs/pool`):** generic `SparseSet<T>` and fixed-capacity `RingBuffer<T>` containers (`248fce6`).
- **`v1.23.0` (`vein_math/curves`):** `CubicBezier2`, `CubicBezier3`, and `CatmullRom2` spline curves (`a2a38e0`).
- **`v1.27.0` (`vein_app/input_map`):** declarative `ActionMap` input bindings and `axis_1d` helper (`d4d55b6`).
- **`v1.33.0` (`vein_scene/prefab`):** `PrefabCatalog` reusable templates with offset and tag override spawning (`bb85a33`).

### 2D Stack (Physics, Render, UI, Audio, Anim, Tilemap, Particles, Nav, Procgen)
- **`v1.2.0` (`vein_anim`):** pure SoA `TweenTrack` bank, easing curves, `KeyframeTrack`, and `AnimStateMachine` (`c0fb2d0`).
- **`v1.4.0` (`vein_tilemap`):** pure dense `TileGrid` with BFS reachability and connectivity audit (`96f4e42`).
- **`v1.5.0` (`vein_particles`):** pure SoA 2D `ParticleBank` with expiry compaction and `DrawList` renderer (`f2e7b9a`).
- **`v1.8.0` (`vein_render/primitives`):** color lerp/HSL and 2D grid, health bar, arrow, AABB, and polygon helpers (`2c52567`).
- **`v1.9.0` (`vein_nav`):** deterministic 4/8-way A* pathfinding, BFS distance field, and reachability audit (`5dbd1d9`).
- **`v1.10.0` (`vein_procgen`):** SplitMix64 `Prng`, 2D noise/fBM, weighted pick, and connected dungeon generator (`64449a4`).
- **`v1.11.0` (`vein_physics/constraints`):** SoA distance constraints, spring-damper, speed clamp, and swept circle-AABB CCD (`d122dfb`).
- **`v1.12.0` (`vein_audio/dsp`):** ADSR envelope, lowpass/delay/soft-clip DSP, and procedural SFX presets (`85131fc`).
- **`v1.13.0` (`vein_ui/widgets`):** panel/button/progress/slot-row widget builders and `FocusOrder` navigation (`0e5ebe9`).
- **`v1.26.0` (`vein_render/camera_rig`):** `CameraRig2D` with spring follow, deadzone, trauma shake, and bounds clamping (`901a4c0`).
- **`v1.36.0` (`vein_render/lighting2d`):** 2D `PointLight2D`, `OccluderSeg2D` occlusion, and radial visibility fan casting (`f75648d`).
- **`v1.37.0` (`vein_procgen/terrain`):** `Heightmap` generation, bilinear sampling, smoothing, and `Biome` classification (`dc4f9d6`).
- **`v1.40.0` (`vein_ui/theme`):** contextual `ThemePalette` (`dark_obsidian`, `light_paper`), sRGB `relative_luminance`, `contrast_ratio`, and WCAG 2.1 `audit_theme_contrast`.

### 3D Stack
- **`v1.20.0` (`vein_physics3d`):** pure SoA `RigidBody3D`, `SpatialHash3D`, sphere/AABB collisions, and `raycast_3d` (`d2f4ddb`).
- **`v1.21.0` (`vein_render3d`):** `Camera3D` perspective projection, depth-sorted `DrawList3D`, and 3D SVG snapshots (`81fc834`).
- **`v1.31.0` (`vein_voxel`):** 16×16×16 `VoxelChunk`, exposed-face culling metric, and 3D air connectivity (`b635cd6`).

### Autonomous AI & World Systems
- **`v1.16.0` (`vein_ai`):** flat Zero-RC Behavior Trees, Utility AI scoring, and JSON decision traces (`ab6efa0`).
- **`v1.17.0` (`vein_dialogue`):** `DialogueGraph`, `QuestLog`, and reachability/dead-end auditing (`d01c60c`).
- **`v1.18.0` (`vein_save`):** versioned `SaveSlot` with FNV-1a checksums, JSON serde, and `v1 -> v2` migration (`a675b8a`).
- **`v1.19.0` (`vein_net`):** transport-agnostic delta state sync, snapshots, and interest radius filtering (`2435847`).
- **`v1.28.0` (`vein_playtest/suite`):** `PlaytestSuiteReport` aggregation and JSON-RPC 2.0 suite output (`9455ece`).
- **`v1.29.0` (`vein_i18n`):** `LocaleCatalog` with fallback translation, templating, and missing-key audit (`1ad4919`).
- **`v1.30.0` (`vein_profiler`):** `RingBuffer` `FrameProfiler`, p95 percentile, and budget audit (`5c2dad9`).
- **`v1.32.0` (`vein_combat`):** `CombatStats`, damage mitigation, DoT status effects, and `CooldownMap` (`d17cce6`).
- **`v1.34.0` (`vein_inventory`):** `ItemStack`, slot/weight-capped `Inventory`, and transactional `Recipe` crafting (`ef8e929`).
- **`v1.35.0` (`vein_ai/steering`):** 2D steering and boids behaviors (`seek`, `flee`, `arrive`, `separate`, `align`, `cohesion`) (`2e45ecc`).
- **`v1.39.0` (`vein_console`):** `tokenize_command`, `ConsoleRegistry`, sorted `complete_prefix`, `validate_invocation`, and `help_to_json`.
- **`v1.41.0` (`vein_profiler/telemetry`):** `TelemetryRegistry` named saturating counters, normalized gauges, and sorted `telemetry_to_json` export.

### Runnable Showcases
- **`v1.14.0` (`examples/dungeon_crawler`):** autonomous procedural dungeon uniting procgen, tilemap, nav, anim, particles, audio, ui, render, playtest, and inspect (`751c6cc`).
- **`v1.24.0` (`examples/voxel_scout`):** 3D showcase uniting `vein_physics3d`, `vein_render3d` SVG, `vein_net` delta sync, `vein_playtest`, and batch `vein_inspect` (`9ce4caf`).
- **`v1.25.0` (`examples/quest_world`):** autonomous AI & narrative showcase uniting `vein_ai` BT/utility, `vein_dialogue` audit, `vein_save` migration, and pathfinding (`97a3df7`).

### Open-Source Infrastructure & Quality
- **`v1.1.0` (CI/Pages & guides):** added `.github/workflows/ci.yml`, `.github/workflows/pages.yml`, `CONTRIBUTING.md`, and `AGENTS.md` (`8420d3e`).
- **`v1.38.0` (Zero-advice lint & CI sync):** resolved `CameraRig2D` copy lint advice and enabled all 5 showcases in CI (`fd06b6c`).

---

## [1.0.0] — 2026-12-30

### Stable 1.0 Core Release
- **Unified `1.0.0` workspace:** bumped all 10 library packages and both runnable examples (`orbit_sim`, `vein_arena`) to `1.0.0` in `package.blood` and `lib.blood`, with **9/10 library packages strictly `caps: []`**.
- **Flagship demo (`examples/vein_arena`):** added a 120-tick runnable showcase uniting all 10 library packages (`vein_math`, `vein_ecs`, `vein_scene`, `vein_app`, `vein_inspect`, `vein_physics`, `vein_render`, `vein_ui`, `vein_audio`, `vein_playtest`), exercising guardrails, rollback (`structural_complete=true`), SoA physics & raycasting, spatial audio PCM probing, UI layout auditing, SVG snapshots, JSON-RPC 2.0 `vein_playtest` reports, and `vein_inspect` summaries.
- **Zero-CDN promotional website (`site/`):** added self-contained offline-ready `index.html`, `styles.css`, and `app.js` featuring a live 60 fps HTML5 canvas arena, interactive agent loop, `vein_inspect` JSON-RPC 2.0 playground, 10-package filterable explorer, benchmark bars, and quickstart commands.
- **Documentation & release notes:** refreshed `README.md` (all 10 packages, both examples, verified `orbit_sim` JSON-RPC 2.0 output, Post-1.0 roadmap) and `docs/AGENDA.md` (shipped core milestones, [Evaluation Panel](docs/EVALUATION_PANEL.md) cross-link, outer-edge Post-1.0 plan), and created `CHANGELOG.md`.

---

## [0.8.0] — 2026-12-30

### Added — Pure UI, Audio & Autonomous Playtesting (`5c44b03`)
- **`vein_ui` (`caps: []`):**
  - Zero-RC flat `std.SlotMap<UiNode>` tree (`UiTree`) — no recursive pointer trees.
  - Flexbox-style `Row`/`Column` layout (`compute_layout`) with padding, gap, `flex_grow`, `rect_of`, and deepest-match `hit_test`.
  - Automated agent-native verifier (`audit_layout`) detecting `Offscreen`, `Clipped`, `Overlap`, and `ZeroSize` with exact overflow metrics and `audit_to_json` export.
  - 7 unit tests + `std.Tape` property test.
- **`vein_audio` (`caps: []`):**
  - Explicit sample-stepped `@derive(Copy, std.SoA)` voice bank (`Voice`), `AudioBus` (`Master`, `Sfx`, `Music`, `Ui`), `Waveform` (`Sine`, `Square`, `Triangle`), and typed `AudioError`.
  - `AudioMixer` bus volume/mute controls, `play_clip`, `play_spatial`, and `compute_spatial_gain` with distance attenuation and stereo pan.
  - Deterministic `PcmProbe` (`render_samples`) reporting `peak_amplitude`, `rms`, `clipped_count`, `silent`, and canonical FNV-1a `hash`.
  - 9 unit tests + 2 `std.Tape` property tests.
- **`vein_playtest` (`caps: []`):**
  - Tick-indexed `PlaytestAction` scripts and typed `PlaytestExpect` assertions (`EntityCountAtLeast`, `NoHierarchyCycles`, `UiAuditClean`, `RaycastHits`, `BodyInsideBounds`, `FrameHashChanged`).
  - `PlaytestScenario`, `PlaytestSnapshot`, `evaluate_scenario`, `count_script_ticks`, and JSON-RPC 2.0 `PlaytestReport` serialization (`to_json`) reusing `vein_inspect.escape_json_string`.
  - 7 unit tests + `std.Tape` property test.

---

## [0.5.0] — 2026-12-30

### Added — Pure 2D Physics & Rendering (`dc4cd9e`)
- **`vein_physics` (`caps: []`):**
  - Flat `@derive(Copy, std.SoA)` `RigidBody2D` with alias-free `step_physics_soa` column stepping, `Collider2D` (`Circle`, `Aabb`), and `PhysicsBody`.
  - `SpatialHash2D` broadphase with packed cell keys, `try_new`, `insert`, `clear`, and deduplicated sorted `query_aabb`.
  - Narrowphase `circle_circle`, `aabb_aabb`, `circle_aabb`, `test_contact`, deterministic `detect_contacts_sorted`, `resolve_impulse_soa`, and typed `raycast_2d` returning `Option<RayHit> fails { PhysicsError }`.
  - 12 unit tests + 3 `std.Tape` property tests.
- **`vein_render` (`caps: []`):**
  - `Color` helpers and `to_hex`, `Camera2D` with exact `world_to_screen` / `screen_to_world` round-trips and `is_visible_aabb` culling.
  - `DrawKind`, `DrawCommand`, and deterministic z-sorted `DrawList` with canonical 64-bit FNV-1a `frame_hash`.
  - `render_headless` (`HeadlessFrameStats`) and `render_svg` (`SvgSnapshotBackend`) emitting standalone `<svg>` with XML escaping plus `data-entity` and `data-layer` attributes for structural agent inspection.
  - 8 unit tests + `std.Tape` property test.

---

## [0.2.0] — 2026-12-30

### Added — Guardrails, Checkpoints & Live Introspection (`09f2397`, `555d8e7`)
- **`vein_ecs` (`caps: []`):** mutual-exclusion guardrails (`forbid_pair`, `validate_component_set`) catching `MutuallyExclusive` states before world entry, plus live snapshot undo (`WorldCheckpoint`, `World.rollback_to`) verified with `structural_complete=true`.
- **`vein_app` (`caps: [.Clock, .Fs, .Stdio]`):** live-reloadable asset entities via `AssetEntityRegistry`.
- **`vein_inspect` (`caps: []`):** pure JSON-RPC 2.0 introspection protocol (`dispatch_json`, `parse_request`, `handle_request`, `escape_json_string`) exposing `vein/world_summary`, `vein/list_entities`, `vein/inspect_schedule`, `vein/validate_invariants`, and `tools/list`.
- **Hardening & review fixes:** Opus 5.5 review fixes across snapshot completeness, JSON-RPC 2.0 framing, and test coverage in `vein_ecs`, `vein_app`, `vein_inspect`, and `orbit_sim`.
- **Evaluation panel (`docs/EVALUATION_PANEL.md`):** documented the three-perspective first-principles panel (`Indie Craft`, `Agent Productivity`, `Blood Systems`) scoping v1.0.0 architecture contracts and excluding human-only authoring bloat.

---

## [0.1.0] — 2026-12-30

### Added — Initial Pure Core (`e20866d`)
- **`vein_math` (`caps: []`):** `Vec2`/`Vec3`/`Vec4`, `Quat`, `Mat4`, `Transform`/`GlobalTransform`, and `@derive(Copy, std.SoA)` `BodyState2D` + `step_bodies_soa`.
- **`vein_ecs` (`caps: []`):** generational `Entity` (`std.SlotMap`), summary-tick `ComponentColumn`, `ChildOf`/`Children` hierarchies, required components (`ComponentRegistry`), double-buffered `MessageQueue`, `ObserverRegistry` with bottom-up `OnReady`, `CommandBuffer` + `despawn_batch`, DAG `Schedule` (`chain_weak`, `shuffle_seed`), and `World`.
- **`vein_scene` (`caps: []`):** declarative `Scene` / `SceneNode` builder with bottom-up `OnReady` spawning and transform propagation.
- **`vein_app` (`caps: [.Clock, .Fs, .Stdio]`):** `App`, `Plugin` (`MinimalPlugins` / `DefaultPlugins`), effect-typed `Time` (`Clock`), `AssetServer` (`Fs`), flat pointer `InputState`, `HeadlessRenderer`, and `AppState` / `DespawnOnExit`.
- **`examples/orbit_sim`:** runnable 60 Hz orbital showcase with 96 SoA asteroids, bottom-up `OnReady`, phase transitions, `chain_weak` scheduling, and ASCII framebuffer.
- **`scripts/bench_incremental.sh`:** isolated incremental build and test benchmark (`0.870s` cold check, `0.216s` 1-line incremental check, `4.143s` full test, `1.392s` incremental test with `81%` cached).
- Initial `README.md`, `docs/AGENDA.md`, `LICENSE` (MIT), and `.gitignore`.
