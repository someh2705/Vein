<div align="center">

```text
██╗   ██╗███████╗██╗███╗   ██╗
██║   ██║██╔════╝██║████╗  ██║
██║   ██║█████╗  ██║██╔██╗ ██║
╚██╗ ██╔╝██╔══╝  ██║██║╚██╗██║
 ╚████╔╝ ███████╗██║██║ ╚████║
  ╚═══╝  ╚══════╝╚═╝╚═╝  ╚═══╝
```

**A Bevy-inspired game engine for the Blood language — with blazing-fast, sub-second incremental builds.**

`v2.0.0` · `MIT License` · `Blood 0.0.28` · `26/27 Pure Core Packages (caps: [])` · `5 Showcases`

[Website](site/index.html) · [Evaluation Panel](docs/EVALUATION_PANEL.md) · [Vision](docs/AGENDA.md) · [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md) · [Agent Guide](AGENTS.md) · [Architecture](#architecture) · [Packages](#packages) · [Quickstart](#quickstart) · [Benchmarks](#measured-build-speed) · [Roadmap](#roadmap)

</div>

---

Just as veins carry blood, **Vein v2.0.0** is an **agent-native 2D/3D game development platform** built natively for [Blood](https://github.com/anomalyco/blood) (`v0.0.28`). It is engineered to maximize autonomous AI coding-agent productivity with a pure `caps: []` core — letting agents write, simulate, playtest, inspect, audit, and roll back games in tight, deterministic loops without a GUI window or manual clicking.

> [!NOTE]
> **Status:** **Vein v2.0.0** ships the complete pure-core 2D/3D & autonomous-world stack (**27 library packages**, **26/27 strictly `caps: []`**), **5 runnable showcases** (`orbit_sim`, `vein_arena`, `dungeon_crawler`, `voxel_scout`, `quest_world`), full open-source CI/Pages workflows (`.github/workflows/ci.yml`, `.github/workflows/pages.yml`), contributor/agent guides (`CONTRIBUTING.md`, `AGENTS.md`), zero lint findings / zero advice, and the zero-CDN [Promotional Website](site/index.html). It targets **Blood `0.0.28` (pre-alpha)**; native GPU/windowing adapters, live OS audio output, and Wasm web exports arrive as outer-edge adapters in **v2.1+**.

---

## Built for Autonomous Game Creation

Six tangible outcomes power autonomous AI coding workflows and reliable human play:

### 1. 200 ms Agent Feedback Loop
AI coding agents edit gameplay logic and receive compile-time truth in `0.192s` with `90.8%` of tests cached automatically (baseline measured on the v1.0.0 workspace; v2.0.0 refresh runs via `./scripts/bench_incremental.sh`).
> *Powered by:* `blood check` & `blood test`

### 2. Headless Autonomous Playtesting (`vein_playtest`)
Agents boot the full game, script tick-indexed inputs and assertions, aggregate multi-scenario runs into `PlaytestSuiteReport` suites, swap clocks and filesystems in memory, and emit structured **JSON-RPC 2.0** diagnostics (`"method":"vein/playtest_report"`) with zero GUI window.
> *Powered by:* `vein_playtest.evaluate_scenario`, `PlaytestSuiteReport`, `to_json`, `Clock.Test`, `MemFs`, `ActionMap`

### 3. Live World, Frame, 3D, UI, Audio & Narrative Vision
Pure `caps: []` introspection lets agents read exact structured truth across every subsystem instead of guessing from screenshots or log dumps:
- **World, schedule & batch JSON-RPC 2.0 (`vein_inspect`)**: inspect entities, hierarchies, DAG waves, invariants, `vein/version`, and `vein/capabilities` via `dispatch_json` and batch dispatch.
- **2D/3D SVG frame snapshots (`vein_render`, `vein_render3d`)**: `render_svg` (`SvgSnapshotBackend`) emits standalone `<svg>` markup tagged with `data-entity` and `data-layer`, paired with `CameraRig2D`, 2D point lighting/visibility fans, and `Camera3D` depth-sorted 3D SVG projection.
- **Automated layout & contrast audit (`vein_ui`)**: `audit_layout` flags `Offscreen`, `Clipped`, `Overlap`, and `ZeroSize` issues with exact overflow pixels, while `theme.blood` performs WCAG 2.1 contrast audits across `Base`, `Elevated`, and `Floating` contexts.
- **Deterministic PCM probe & DSP (`vein_audio`)**: `render_samples` steps the SoA mixer explicitly (with ADSR, lowpass/delay/soft-clip DSP, and procedural SFX presets) and reports `peak_amplitude`, `rms`, `clipped_count`, `silent`, and `hash`.
- **World & runtime audits**: reachability/dead-end audits (`vein_dialogue`, `vein_tilemap`, `vein_nav`), exposed-face culling & 3D air connectivity (`vein_voxel`), missing-key checks (`vein_i18n`), p95 budget & JSON telemetry snapshots (`vein_profiler`), and structured command completion (`vein_console`).

### 4. Safe Autonomous Experimentation & Instant Undo
Agents (and creators) can capture a world snapshot, attempt speculative mutations, and snap cleanly back with zero residual state (`structural_complete=true`). Save slots add FNV-1a checksums and forward `v1 -> v2` migrations.
> *Powered by:* `WorldCheckpoint`, `World.rollback_to`, `SaveSlot`, `decode_save_json`

### 5. Automatic Guardrails Against Hallucinated Bugs
Contradictory component combinations, hierarchy cycles, invalid UI layouts, low-contrast palettes, unreachable dialogue/tiles, degenerate physics rays, and unclosed console quotes are caught immediately as structured errors before players ever hit them.
> *Powered by:* `forbid_pair`, `validate_component_set`, `ChildOf`, bottom-up `OnReady`, `PhysicsError`, `audit_layout`, `audit_theme_contrast`, `std.Tape`

### 6. Zero-Boilerplate Smooth Performance
Clean, straightforward Blood structs compile without lifetime gymnastics or garbage-collector pauses, using cache-friendly `@derive(Copy, std.SoA)` columns, `SparseSet<T>` / `RingBuffer<T>` pools, and generational `std.SlotMap<T>` handles across physics, 3D, particles, animation, audio, UI, and ECS.
> *Powered by:* `@derive(Copy, std.SoA)`, `SparseSet<T>`, `RingBuffer<T>`, `vein_physics` / `vein_physics3d`, `vein_voxel`, `vein_particles`, `vein_anim`, `vein_audio`, Zero-RC

Read the full vision and design rules in [The Vein Vision (`docs/AGENDA.md`)](docs/AGENDA.md) and the first-principles scoping decisions in [Evaluation Panel (`docs/EVALUATION_PANEL.md`)](docs/EVALUATION_PANEL.md).

---

## The Autonomous Agent Loop

Every stage of building, checking, playtesting, inspecting, and rolling back a game runs cleanly in a deterministic loop from the command line:

```mermaid
flowchart LR
    edit["Edit Blood"]
    check["192ms blood check"]
    playtest["vein_playtest suites"]
    inspect["JSON-RPC / SVG / UI / Telemetry"]
    ship["Safe Undo or Ship v2.0"]

    edit --> check
    check --> playtest
    playtest --> inspect
    inspect --> ship
    ship -->|"iterate"| edit
```

---

## Architecture

Vein enforces a strict capability boundary between the pure engine core and platform effects. **26 of 27 library packages declare `caps: []`** — core math/ECS/scene, 2D & 3D physics/rendering/voxels, AI, dialogue, save/net, combat/inventory, localization, profiling, console, inspection, and autonomous playtesting run identically inside tests, headless agent loops, CLIs, and future native/web hosts. Clocks, files, and console output enter only through `vein_app` and the 5 runnable showcases.

```mermaid
flowchart TD
    apps["5 Showcases: orbit_sim · vein_arena · dungeon_crawler · voxel_scout · quest_world (caps: .Clock, .Fs, .Stdio)"]
    host["Host Boundary: vein_app (caps: .Clock, .Fs, .Stdio) — lifecycle, input_map, AssetEntityRegistry, Clock.Test, MemFs"]
    world["Autonomous AI & World (caps: [] · 10 pkgs): vein_ai · vein_dialogue · vein_save · vein_net · vein_combat · vein_inventory · vein_i18n · vein_profiler · vein_console · vein_playtest"]
    dim3["3D Stack (caps: [] · 3 pkgs): vein_physics3d · vein_render3d · vein_voxel"]
    dim2["2D Stack (caps: [] · 9 pkgs): vein_physics · vein_render · vein_ui · vein_audio · vein_anim · vein_tilemap · vein_particles · vein_nav · vein_procgen"]
    core["Core Foundation (caps: [] · 4 pkgs): vein_math · vein_ecs · vein_scene · vein_inspect"]
    blood_std["Blood std (SlotMap, SoA, Tape, json, f32)"]

    apps --> host
    apps --> world
    apps --> dim3
    apps --> dim2
    host --> core
    world --> core
    world --> dim2
    dim3 --> core
    dim3 --> dim2
    dim2 --> core
    core --> blood_std
```

---

## Packages

Every workspace member is registered in [`workspace.blood`](workspace.blood) with an explicit capability budget in `package.blood`. **26 of 27 library packages are strictly `caps: []`.**

### Core Foundation (5 packages — 4 pure `caps: []`, 1 host boundary)

| Package | Path | Capability Budget | Purpose |
|---|---|---|---|
| `vein_math` | `pkg/vein_math` | `caps: []` | 2D/3D vectors, quaternions, matrices, transforms, `@derive(Copy, std.SoA)` batch motion (`BodyState2D`), `geom` primitives (`Rect2`, `Circle2`, `Segment2`, `Ray`, `Plane3`, `Aabb3`, `Sphere3`), and `curves` (`CubicBezier2`, `CubicBezier3`, `CatmullRom2`) |
| `vein_ecs` | `pkg/vein_ecs` | `caps: []` | Generational `std.SlotMap` entities, summary-tick component columns, `ChildOf` hierarchies, mutual exclusion (`forbid_pair`, `validate_component_set`), bottom-up `OnReady`, DAG scheduler (`chain_weak`), `query` helpers, `pool` (`SparseSet<T>`, `RingBuffer<T>`), and `snapshot` (`WorldCheckpoint`, `World.rollback_to`) |
| `vein_scene` | `pkg/vein_scene` | `caps: []` | Composable scene trees with bottom-up `OnReady` and transform propagation, lossless JSON `serde`, and reusable `prefab` templates (`PrefabCatalog`) with offset and tag overrides |
| `vein_inspect` | `pkg/vein_inspect` | `caps: []` | Pure JSON-RPC 2.0 introspection (`dispatch_json`, `world_summary`, `list_entities`, `inspect_schedule`, `validate_invariants`, `tools/list`) plus `batch` dispatch, `vein/version`, and `vein/capabilities` |
| `vein_app` | `pkg/vein_app` | `caps: [.Clock, .Fs, .Stdio]` | **Host boundary:** app lifecycle, plugins, game states, `InputState`, declarative `input_map` (`ActionMap`, `axis_1d`), `HeadlessRenderer`, live-reloadable `AssetEntityRegistry`, and swappable `Clock.Test` / `MemFs` services |

### 2D Stack (9 packages — all `caps: []`)

| Package | Path | Capability Budget | Purpose |
|---|---|---|---|
| `vein_physics` | `pkg/vein_physics` | `caps: []` | `@derive(Copy, std.SoA)` `RigidBody2D` physics, `SpatialHash2D` broadphase, circle/AABB narrowphase, impulse solver, `raycast_2d`, and `constraints` (distance, spring-damper, speed clamp, swept circle-AABB CCD) |
| `vein_render` | `pkg/vein_render` | `caps: []` | `Camera2D` culling, z-sorted `DrawList`, `render_headless`, `render_svg` (`SvgSnapshotBackend`), `primitives` (color lerp/HSL, grid, health bar, arrow, AABB, polygon), `camera_rig` (`CameraRig2D` spring follow, deadzone, trauma shake), and `lighting2d` (`PointLight2D`, `OccluderSeg2D`, visibility fan) |
| `vein_ui` | `pkg/vein_ui` | `caps: []` | Zero-RC `std.SlotMap<UiNode>` flex layout, `hit_test`, automated `audit_layout` with JSON export, `widgets` (panel/button/progress/slot-row, `FocusOrder`), and `theme` (`ThemePalette`, `relative_luminance`, `contrast_ratio`, `audit_theme_contrast`) |
| `vein_audio` | `pkg/vein_audio` | `caps: []` | Sample-stepped SoA `Voice` bank, `AudioMixer` bus controls, 2D spatial pan/attenuation, deterministic `PcmProbe` (`render_samples`), and `dsp` (ADSR envelope, lowpass/delay/soft-clip, procedural SFX presets) |
| `vein_anim` | `pkg/vein_anim` | `caps: []` | SoA `TweenTrack` bank (`step_tweens_soa`), `EaseKind` easing curves, `Keyframe` tracks, and animation state machines |
| `vein_tilemap` | `pkg/vein_tilemap` | `caps: []` | Dense 2D `TileGrid` storage, solid/tile flags, rectangular fills, flood-fill reachability, and connectivity auditing |
| `vein_particles` | `pkg/vein_particles` | `caps: []` | SoA 2D `ParticleBank` emitter (`emit`, `emit_burst`), expiry compaction, and `DrawList` rendering integration |
| `vein_nav` | `pkg/vein_nav` | `caps: []` | Deterministic 4/8-way A* pathfinding (`find_path_grid`), BFS distance fields (`compute_distance_field`), and `audit_reachability` |
| `vein_procgen` | `pkg/vein_procgen` | `caps: []` | SplitMix64 `Prng`, 2D value/fBM noise, weighted selection, connected dungeon generator, and `terrain` (`Biome`, `Heightmap`, `generate_heightmap`, `sample_bilinear`, `smooth_pass`) |

### 3D Stack (3 packages — all `caps: []`)

| Package | Path | Capability Budget | Purpose |
|---|---|---|---|
| `vein_physics3d` | `pkg/vein_physics3d` | `caps: []` | Pure SoA `RigidBody3D` stepping (`step_physics3d_soa`), `SpatialHash3D` broadphase, sphere/AABB collisions (`Contact3D`), and typed 3D raycasting (`RayHit3D`) |
| `vein_render3d` | `pkg/vein_render3d` | `caps: []` | `Camera3D` perspective projection and frustum culling, depth-sorted `DrawList3D` (`Primitive3D`, `push_box`), and 3D SVG snapshot rendering |
| `vein_voxel` | `pkg/vein_voxel` | `caps: []` | 16×16×16 `VoxelChunk` storage, `fill_box`, `solid_count`, exposed-face culling metric (`count_exposed_faces`), and 3D air connectivity (`is_air_connected`) |

### Autonomous AI & World Systems (10 packages — all `caps: []`)

| Package | Path | Capability Budget | Purpose |
|---|---|---|---|
| `vein_ai` | `pkg/vein_ai` | `caps: []` | Flat Zero-RC Behavior Trees (`BtStatus`), Utility AI scoring, JSON decision traces, and 2D `steering` / boids (`seek`, `flee`, `arrive`, `separate`, `align`, `cohesion`) |
| `vein_dialogue` | `pkg/vein_dialogue` | `caps: []` | `DialogueGraph` nodes/choices, quest logs, reachability and dead-end auditing, and JSON export |
| `vein_save` | `pkg/vein_save` | `caps: []` | Versioned `SaveSlot` key/value storage, FNV-1a checksums, JSON serde (`encode_save_json`, `decode_save_json`), and forward `v1 -> v2` migrations |
| `vein_net` | `pkg/vein_net` | `caps: []` | Transport-agnostic `WorldNetSnapshot`, `EntityNetState` hashing, `DeltaPacket` delta sync, and spatial interest radius filtering |
| `vein_combat` | `pkg/vein_combat` | `caps: []` | `CombatStats`, `DamageKind` mitigation (`compute_damage`), `StatusEffect` DoT stepping (`step_statuses`), and `CooldownMap` |
| `vein_inventory` | `pkg/vein_inventory` | `caps: []` | `ItemDef`, `ItemStack`, slot/weight-capped `Inventory`, and transactional `Recipe` crafting (`can_craft`, `craft`) |
| `vein_i18n` | `pkg/vein_i18n` | `caps: []` | `LocaleCatalog` with fallback translation, `format_template` interpolation, and `LocaleAuditReport` missing-key audits |
| `vein_profiler` | `pkg/vein_profiler` | `caps: []` | `RingBuffer` `FrameProfiler`, phase timing, p95 percentile & budget audit, and `telemetry` (`TelemetryRegistry`, `inc_counter`, `set_gauge`, `telemetry_to_json`) |
| `vein_console` | `pkg/vein_console` | `caps: []` | Command tokenizer (`tokenize_command`), `ConsoleRegistry` upsert/lookup, sorted `complete_prefix`, `validate_invocation`, and `help_to_json` |
| `vein_playtest` | `pkg/vein_playtest` | `caps: []` | Tick-indexed `PlaytestAction` scripts, typed `PlaytestExpect` checks, JSON-RPC 2.0 `PlaytestReport`, and `suite` aggregation (`PlaytestSuiteReport`) |

### Runnable Showcases (5 examples — `caps: [.Clock, .Fs, .Stdio]`)

| Showcase | Path | Focus |
|---|---|---|
| `orbit_sim` | `examples/orbit_sim` | `ChildOf` orbital hierarchies, 96 SoA asteroids, `forbid_pair` guardrails, checkpoint/rollback undo, and live JSON-RPC 2.0 `vein_inspect` output |
| `vein_arena` | `examples/vein_arena` | Flagship 120-tick 2D arena uniting 10 core packages: ECS, rollback, physics, raycasting, spatial audio PCM probe, UI layout audit, SVG snapshot, playtest, and inspect |
| `dungeon_crawler` | `examples/dungeon_crawler` | Autonomous procedural dungeon uniting `vein_procgen`, `vein_tilemap`, `vein_nav` A*, `vein_anim`, `vein_particles`, `vein_audio`, `vein_ui`, `vein_render`, `vein_playtest`, and `vein_inspect` |
| `voxel_scout` | `examples/voxel_scout` | 3D showcase combining `vein_physics3d`, `vein_render3d` SVG projection, `vein_net` delta sync, `vein_playtest`, and batch `vein_inspect` |
| `quest_world` | `examples/quest_world` | Autonomous AI & narrative showcase combining `vein_ai` BT/utility, `vein_dialogue` reachability audit, `vein_save` migration, `vein_tilemap`, `vein_nav`, and `vein_inspect` |

---

## Quickstart

Install [Blood `0.0.28`](https://github.com/anomalyco/blood), clone Vein, and run from the workspace root:

```sh
git clone https://github.com/someh2705/Vein.git
cd Vein

# Type-check the full 32-member workspace (27 libraries + 5 showcases)
blood check

# Run unit and std.Tape property-based tests (reusing unchanged results automatically)
blood test

# Run all 5 runnable showcases
blood run vein_arena.main
blood run orbit_sim.main
blood run dungeon_crawler.main
blood run voxel_scout.main
blood run quest_world.main
```

To explore the interactive, zero-CDN promotional showcase offline (with live canvas simulation, JSON-RPC 2.0 playground, and 27-package explorer), open [`site/index.html`](site/index.html) directly in your browser:

```sh
# macOS
open site/index.html

# Linux
xdg-open site/index.html
```

> [!TIP]
> Vein keeps its build cache out of your repo (`~/.cache/blood`). Try `blood test --seed 42` to explore randomized scenarios with `std.Tape`, or `blood lint` to confirm zero lint findings across the entire workspace.

### Sample Output (`blood run orbit_sim.main`)

```text
=== Vein orbit_sim (DefaultPlugins, 60Hz FixedUpdate) ===
OnReady (bottom-up): Moon -> Earth -> Mars -> Sun
Summary-tick skip check: updated=0, skipped=true
FixedUpdate order (chain_weak, shuffle_seed=2026): asteroid_soa_step -> orbit_kinematics -> propagate_transforms -> snapshot_telemetry -> render_ascii
Schedule metrics: edges=4, ambiguities=0, waves=3, first_wave=2
Legend: S=Sun  E=Earth  m=Moon  M=Mars  .=Asteroid(SoA x96)

--- Snapshot: t=0 (ticks=0, entities=6, asteroids=96) ---
+-----------------------------------------------+
|                                               |
|                       .                       |
|                 ...... .....                  |
|               ..            ...               |
|              .                ..              |
|             ..                  .             |
|            ..                    .            |
|         M  .          S      E  m.            |
|             .                   ..            |
|             ..                  .             |
|              .                ..              |
|               ..           ....               |
|                 ............                  |
|                        .                      |
|                                               |
+-----------------------------------------------+
Sun=(0.00, 0.00) Earth=(5.20, 0.00) Moon=(6.80, 0.00) Mars=(-9.80, 0.00)

=== Final Summary ===
Phase transitions: SimPhase.Intro -> SimPhase.Running (despawned 3) | SimPhase.Running -> SimPhase.Done (despawned 2)
Final phase: SimPhase.Done (transitions=2)
Entities remaining: 4 (intro_despawned=3, running_despawned=2)
SoA asteroid count invariant: 96/96

=== Live Safety & Inspection Demo ===
No Impossible States: caught MutuallyExclusive(StaticBody=20, DynamicBody=21) before entering world
Safe Undo (checkpoint/rollback_to): before=(entities=4, hash=0x4fcd72c193989863) -> speculative=(entities=5, cmds=1, hash=0x587a3117aff291d4) -> restored=(entities=4, cmds=0, hash=0x4fcd72c193989863, structural_complete=true)
vein/world_summary: {"jsonrpc":"2.0","ok":true,"method":"vein/world_summary","result":{"change_tick":361,"entity_count":4,"parent_links":3,"child_links":3,"observer_count":0,"pending_commands":0,"event_count":0}}
vein/inspect_schedule: {"jsonrpc":"2.0","ok":true,"method":"vein/inspect_schedule","result":{"label":"FixedUpdate","system_count":5,"resolved_edges":4,"ambiguities_count":0,"parallel_waves_count":3,"order":["asteroid_soa_step","orbit_kinematics","propagate_transforms","snapshot_telemetry","render_ascii"],"has_cycle":false}}
```

---

## Measured Build Speed

Fast feedback turns autonomous edit-test-verify cycles from minutes into seconds. Measured across the **full 32-member v2.0.0 workspace** with `./scripts/bench_incremental.sh` in a clean, isolated copy:

| Scenario | Command | Time | Notes |
|---|---|---|---|
| Cold `blood check` | `blood check` | **1.474s** (1474 ms) | Clean isolated cache & store |
| 1-line edit incremental `blood check` | `blood check` | **0.192s** (192 ms) | After 1-line body edit in `Vec4.truncate` (**7.7× faster**) |
| Full `blood test` | `blood test` | **20.732s** (20732 ms) | `passed=436/436` (`executed=436`, `cached=0`, `skipped=0`) |
| 1-line edit incremental `blood test` | `blood test` | **2.841s** (2841 ms) | `passed=436/436` (`executed=40`, `cached=396` — **90.8% reused**) |

_Measured on `blood 0.0.28 (#de7e0ab5, store vintage #b6a0044a)` (`INTEL(R) XEON(R) PLATINUM 8581C CPU @ 2.10GHz`, x86\_64). Reproduce anytime with `./scripts/bench_incremental.sh`._

---

## Open-Source Workflows

- **CI (`.github/workflows/ci.yml`):** type-checks, lints, tests, and executes all 5 showcases on every push and pull request.
- **GitHub Pages (`.github/workflows/pages.yml`):** publishes the zero-CDN promotional site directly from `site/`.
- **Contributor & Agent Guides:** read [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md) before opening a pull request.

---

## Roadmap

- **v2.0.0 — Pure 2D/3D & Autonomous World Stack** _(current)_
  - **27 library packages** (**26/27 strictly `caps: []`**; only `vein_app` holds `[.Clock, .Fs, .Stdio]`) spanning Core, 2D, 3D, and Autonomous AI & World Systems
  - **5 runnable showcases:** `orbit_sim`, `vein_arena`, `dungeon_crawler`, `voxel_scout` (3D), and `quest_world` (AI + narrative)
  - Full open-source infrastructure: CI running all 5 showcases, GitHub Pages, `CONTRIBUTING.md`, `AGENTS.md`, zero lint findings / zero advice
  - Zero-CDN interactive promotional site (`site/index.html`) with 27-package explorer and 5-showcase quickstart
- **v2.1+ — Outer-Edge Adapters & Collaborative Agent Workflows**
  - Native GPU rendering & windowing adapters kept strictly outside the `caps: []` core
  - Live OS audio output backend fed by `vein_audio` mixers & DSP chains
  - WebAssembly (`wasm`) web exports for instant shareable browser builds
  - File-watch hot-reload bridges into `AssetEntityRegistry` and collaborative multi-agent tooling over `vein_inspect` batch RPC, `vein_console`, and `vein_profiler` telemetry

---

## Disclaimer & License

Vein `v2.0.0` targets **Blood `0.0.28` (pre-alpha)**. Upstream compiler changes in pre-alpha Blood may require adjustments before Blood reaches 1.0. Do not use Blood's unaudited cryptography or TLS in production systems.

Released under the [MIT License](LICENSE).
