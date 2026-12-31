# Vein

**A Bevy-inspired game engine for the Blood language — with blazing-fast, sub-second incremental builds.**

Vein `v4.5.0` ships 24 core library packages (23 pure `caps: []` simulation packages plus `vein_app` for clock, filesystem, and stdio) and 2 flagship examples on **Blood `0.0.28`**: **`glass_room`** (PBR path tracer) and **`ocean_balls`** (4,096-ball sunlit Gerstner ocean physics + render).

| `examples/glass_room` | `examples/ocean_balls` |
|---|---|
| ![Glass Room rendered by Vein's pure Blood PBR path tracer](site/assets/glass_room_render.png) | ![Sunlit ocean with 4,096 multi-material floating and sinking balls rendered in pure Blood](site/assets/ocean_balls_render.png) |

[Guide](docs/AGENDA.md) · [Flagship Examples](#flagship-examples) · [Create a Project](#create-a-project) · [Core Code](#core-code) · [Packages](#packages) · [Website](https://someh2705.github.io/Vein/) · [Contributing](CONTRIBUTING.md)

## Flagship Examples

```sh
git clone https://github.com/someh2705/Vein.git
cd Vein

blood run --release glass_room.main
blood run --release ocean_balls.main
```

### `glass_room` — PBR Path Tracer

Data-driven 3D room (`GlassRoomSpec`) with 7 spheres, 92 boxes, 115 `RtBvh` nodes, 17 PBR materials (chrome, polished gold, brushed titanium, copper, dielectric glass panes, crystal lens cube), and 3 area lights. Renders with NEE + Veach power-heuristic MIS (`rt_nee.blood`) across deterministic multi-threaded `fork` strips (`rt_parallel.blood`) to `/tmp/vein_glass_room.ppm`.

| Resolution | SPP | Max Depth | Primitives / BVH | Workers | Total Rays | Time | Throughput |
|---|---|---|---|---|---|---|---|
| `640x360` | `32` | `12` | `99` / `115` (`3` area lights) | `4` (auto, zero-merge `par_for_chunks_mut`) | `48,178,297` (`7,372,800` primary + `40,805,497` bounce/shadow) | `6,499.75 ms` | **`7.41 Mrays/sec`** |

_Measured on `blood 0.0.28` with `std.tasks.PoolTasks` (4 OS threads, `worker_count: 0u32` auto-detect). Pre-`v4.0.0` single-threaded baseline (`v3.26.0`, no NEE): `480x270 @ 16 SPP`, `max_depth 12`, `10,797,294` rays in `5,085.34 ms` (`2.12 Mrays/sec`) — **`3.50x` speedup**._

### `ocean_balls` — 4,096-Ball Sunlit Ocean Simulation & Render

Data-driven simulation (`OceanDemoSpec`) of **4,096 balls** across 10 canonical densities (`HollowPlastic` `50` through `Iron` `7870 kg/m³`) on an 8-octave Gerstner wave field (`OceanWaveField.sunlit_swell()`), simulated for `180` ticks × `2` substeps = `360` substeps (`3.00 s`) on 4 OS threads via `std.tasks.PoolTasks`, then rendered to `/tmp/vein_ocean_balls.ppm` with all 4,096 spheres in `RtBvh` (`4,825` nodes).

| Workload | Configuration | Directly Timed | Notes | Throughput |
|---|---|---|---|---|
| **Physics** (`4,096` balls) | `180` ticks × `2` substeps (`3.00 s`), `8` Gerstner octaves, `4` OS threads | `wave_buoyancy`: `244.98 ms` · `contacts_stage`: `101.42 ms` (`broadphase`: `90.07 ms` est, `solve`: `11.35 ms` est) · **total `346.40 ms`** (`1.92 ms/tick`) | `peak_accel = 1.74 g` | **`4.26M` ball-substeps/sec** |
| **Broadphase** (`4,096` balls) | Exact sphere-pair parity `256 == 256` | `XzCsrGrid`: `0.25 ms/step` vs `Bvh3D`: `4.65 ms/step` | Cold from-scratch `Bvh3D` rebuild | **`18.57x` faster** |
| **Render** (`640x360 @ 8 SPP`) | `4,096` spheres / `4,825` BVH nodes, `4` OS threads | `4,209,983` total rays in **`2,418.72 ms`** | Sunlit ocean + Beer-Lambert refraction | **`1.74 Mrays/sec`** |

Density stratification at `t = 3.00 s` (mean Y): `HollowPlastic` (`+0.34 m`, `608/614` floating) -> `Cork` (`+0.11 m`) -> `Pine` (`-0.12 m`) -> `Oak` (`-0.72 m`) -> `Ice` (`-1.58 m`) -> `Rubber` (`-2.69 m`) -> `Glass` (`-6.89 m`) -> `Aluminum` (`-7.19 m`) -> `Steel` (`-7.53 m`) -> `Iron` (`-7.60 m`, `0/203` floating).

## Create a Project

Requires [Blood `0.0.28`](https://github.com/anomalyco/blood). Add Vein's `pkg/` directories you need to your `workspace.blood` and depend on them from `package.blood`:

```blood
// workspace.blood
Workspace {
    members: [
        "my_game",
        "Vein/pkg/vein_math",
        "Vein/pkg/vein_ecs",
        "Vein/pkg/vein_app",
        "Vein/pkg/vein_render",
        "Vein/pkg/vein_render3d",
    ]
    toolchain: "0.0.28"
}
```

```blood
// my_game/package.blood
Package {
    name: "my_game"
    version: "0.1.0"
    src: "."
    entry: "my_game.main"
    caps: [.Clock, .Fs, .Stdio]
    deps: [
        Dep { name: "vein_math" }
        Dep { name: "vein_ecs" }
        Dep { name: "vein_app", caps: [.Clock, .Fs, .Stdio] }
        Dep { name: "vein_render" }
        Dep { name: "vein_render3d" }
    ]
}
```

## Core Code

### 1. Effect-Driven Dependency Injection (`vein_app/effects_di.blood`)

Declare what a gameplay step needs via Blood algebraic effect rows instead of threading mutable subsystem parameters or global singletons. Swap real clock/audio/rendering for deterministic headless rigs with one `provide` block:

```blood
fn run_gameplay_step(tag: str) needs { vein_app.GameTime, vein_app.AudioCue, vein_app.Renderer } {
    let snap = vein_app.GameTime.snapshot()
    vein_app.AudioCue.play_sfx(tag, 0.75f32)
    vein_app.Renderer.submit_frame(snap.frame_count, "${tag}:${snap.delta_secs}")
}

// Deterministic 60 Hz headless run — no window, clock, or audio device:
provide { vein_app.HeadlessRig, vein_app.CountRenderer } {
    vein_app.GameTimeCtrl.tick()
    run_gameplay_step("jump")
    assert vein_app.FrameMetrics.submitted() == 1u64
}

// Custom fixed timestep or spy rig for assertions:
provide { vein_app.TestSpyRig } {
    vein_app.GameTimeCtrl.tick()
    run_gameplay_step("land")
    assert vein_app.RenderSpy.frame_count() == 1u64
}
```

### 2. Portable ECS, Observers & Parallel Stages (`vein_ecs`)

`ObserverRegistry` stores portable `handler_id: u32` entries (zero function pointers), keeping `World` and `App` cleanly `std.Portable`. `Schedule.parallel_stages()` groups conflict-free systems into concurrent batches over read/write access masks:

```blood
let world = vein_ecs.World.new()
let e = world.spawn()
let _ = world.observers.observe_ready(101u32)

let sched = vein_ecs.Schedule.for_label(.Update)
let s_a = sched.add_system("read_physics_a", vein_ecs.AccessSet.read(1u64))
let s_b = sched.add_system("read_physics_b", vein_ecs.AccessSet.read(1u64))
let s_c = sched.add_system("write_physics", vein_ecs.AccessSet.write(1u64))

// read_physics_a and read_physics_b share stage 0; write_physics runs in stage 1
let stages = sched.parallel_stages()?
```

### 3. Next-Event Estimation + MIS Path Tracing (`vein_render3d/rt_nee.blood`)

Direct area-light sampling with scale-normalized Veach power-heuristic MIS eliminates double-counting and handles extreme PDF magnitudes without overflow:

```blood
let ceil_light = vein_render3d.RtAreaLight.new(
    vein_math.Vec3.new(-2.0f32, 4.0f32, -1.0f32),
    vein_math.Vec3.new(2.0f32, 4.2f32, 1.0f32),
    vein_math.Vec3.new(0.0f32, -1.0f32, 0.0f32),
    vein_math.Vec3.splat(10.0f32),
    light_prim_id,
)

let w_nee = vein_render3d.power_heuristic(pdf_light, pdf_bsdf)
let w_bsdf = vein_render3d.power_heuristic(pdf_bsdf, pdf_light)
// w_nee + w_bsdf == 1.0
```

See `examples/glass_room/main.blood` for `GlassRoomSpec`, `compile_glass_room_scene`, `render_glass_room`, and P6 PPM output.

### 4. Physics & Rendering Core (`vein_physics`, `vein_render`)

- **`vein_physics`**: `Bvh2D` dynamic AABB tree with fat margins, `IslandTracker` union-find sleeping islands, `SiSolver2D` warm-started sequential impulses with Coulomb friction, `XpbdSolver2D` sub-stepped distance constraints, and `move_and_slide_2d`.
- **`vein_render`**: `RenderGraph` with dead-pass culling, flat CSR edges, and transient resource aliasing; `TiledLightGrid2D` CSR tile culling; 64-bit `batch_sort` draw keys; `Canvas2D` and SVG snapshots.

## Packages

23 of 24 core library packages declare `caps: []` and run without clock, filesystem, or console access. Only `vein_app` holds `[.Clock, .Fs, .Stdio]`.

### Core & App (5)

| Package | Path | Caps | Purpose |
|---|---|---|---|
| `vein_math` | `pkg/vein_math` | `[]` | `Vec2`/`Vec3`/`Vec4`, `vec2`/`vec3`, `Spring1D`/`Spring2D`, `ocean_wave` (Gerstner), `noise`, `Quat`, `Mat4`, `Fixed32`/`FixedVec2`, curves |
| `vein_ecs` | `pkg/vein_ecs` | `[]` | `World`, `ArchetypeStore`, `ScratchArena`/`BitSet`, `BlueprintRegistry`, `QueryFilter`, `Timer`/`TimerBank`, `ObserverRegistry`, `Schedule.parallel_stages`, checkpoints |
| `vein_scene` | `pkg/vein_scene` | `[]` | `SceneBuilder`, `SceneNode` trees, bottom-up `OnReady`, JSON serialization, `PrefabCatalog` templates |
| `vein_inspect` | `pkg/vein_inspect` | `[]` | JSON-RPC 2.0 queries for world counts, entities, schedules, invariants, and batch calls |
| `vein_app` | `pkg/vein_app` | `[.Clock, .Fs, .Stdio]` | `App`, `effects_di` (`AppCtx`, `AppCtxCtrl`, `GameTime`, `AudioCue`, `Renderer`, `HeadlessRig`, `TestSpyRig`), `FixedTime`, `AppState<S>`, `InputState`, `ActionMap` |

### 2D (9)

| Package | Path | Caps | Purpose |
|---|---|---|---|
| `vein_physics` | `pkg/vein_physics` | `[]` | `Bvh2D`, `IslandTracker`, `SiSolver2D`, `XpbdSolver2D`, `Body2D`/`Physics2D`, `move_and_slide_2d`, `RigidBody2D.SoA`, `SpatialHash2D`, `raycast_2d`, `TriggerTracker2D`, CCD |
| `vein_render` | `pkg/vein_render` | `[]` | `RenderGraph`, `TiledLightGrid2D`, `batch_sort`, `Canvas2D`, `Camera2D`, `CameraRig2D`, `TileColorPalette`, `DrawList`, `SpriteAtlas`, SVG snapshots |
| `vein_ui` | `pkg/vein_ui` | `[]` | `UiBuilder`, `GridLayout`, flex layout (`UiTree`), hit-testing, widgets, layout overlap audit, WCAG contrast check |
| `vein_audio` | `pkg/vein_audio` | `[]` | `Sound`/`play_sound`/`play_sound_at`, `BusController`, `AudioMixer`, spatial pan, `PcmProbe`, ADSR/DSP, `StepSequencer`/`midi_to_hz` |
| `vein_anim` | `pkg/vein_anim` | `[]` | `Tween`/`Animator`, `TweenTrack.SoA`, easing curves (`EaseKind`), keyframe tracks, animation state machines |
| `vein_tilemap` | `pkg/vein_tilemap` | `[]` | Dense 2D `TileGrid`, `compute_bitmask4`/`compute_bitmask8`, solid flags, rectangular fills, ASCII preview, connectivity check |
| `vein_particles` | `pkg/vein_particles` | `[]` | `Burst`/`emit_burst_spec`, `ParticleBank` emitter, gravity stepping, `DrawList` integration |
| `vein_nav` | `pkg/vein_nav` | `[]` | 4/8-way A* pathfinding, BFS distance fields, `FlowField2D`, `PatrolRoute`/`PatrolAgent`, reachability checks |
| `vein_procgen` | `pkg/vein_procgen` | `[]` | Seeded PRNG, 2D value/fBM noise, `WfcRules`/`solve_wfc`, weighted tables, dungeon generator, heightmap terrain and biomes |

### 3D (3)

| Package | Path | Caps | Purpose |
|---|---|---|---|
| `vein_physics3d` | `pkg/vein_physics3d` | `[]` | `XzCsrGrid`, `ocean_buoyancy`, `Bvh3D`, `Physics3D`/`Body3D`, `move_and_slide_3d`, `RigidBody3D.SoA`, `SpatialHash3D`, `raycast_3d` |
| `vein_render3d` | `pkg/vein_render3d` | `[]` | `RtBvh`, PBR `raytracer`, `rt_nee` (NEE + MIS), `rt_parallel` (`fork`), `ocean_renderer`, `Frustum3D`, `Canvas3D`, `Camera3D`, `DrawList3D`, 3D SVG |
| `vein_voxel` | `pkg/vein_voxel` | `[]` | 16x16x16 `VoxelChunk`, `fill_box`, solid count, exposed-face culling, `greedy_mesh_chunk`/`MergedQuad`, 3D air connectivity |

### AI, Networking & Tools (7)

| Package | Path | Caps | Purpose |
|---|---|---|---|
| `vein_ai` | `pkg/vein_ai` | `[]` | `BtBuilder`, `BehaviorTree`, utility scoring, `plan_goap`/`GoapAction`, JSON traces, 2D steering/boids |
| `vein_save` | `pkg/vein_save` | `[]` | Versioned `SaveSlot`, `AutoSaveRing`, FNV-1a checksums, JSON encode/decode, `v1 -> v2` migrations |
| `vein_net` | `pkg/vein_net` | `[]` | `WorldNetSnapshot`, delta packets, snapshot hashing, interest radius culling, `NetInputBuffer`/`check_state_sync` |
| `vein_i18n` | `pkg/vein_i18n` | `[]` | `LocaleCatalog`, `select_plural`/`translate_plural`, fallback lookup, template formatting, missing-key audit |
| `vein_profiler` | `pkg/vein_profiler` | `[]` | `FrameProfiler` ring buffer, `FrameBudgetTracker`, p95 budget check, `TelemetryRegistry` counters and gauges |
| `vein_console` | `pkg/vein_console` | `[]` | Command tokenizer, `ArgParser`, `ConsoleRegistry`, prefix autocomplete, help JSON |
| `vein_playtest` | `pkg/vein_playtest` | `[]` | Scripted actions, typed expectations, `evaluate_scenario`, multi-scenario `PlaytestSuiteReport` |

## Build Speed

Measured on the workspace with `./scripts/bench_incremental.sh` (prior 32-member baseline):

| Scenario | Command | Time | Result |
|---|---|---|---|
| Cold type-check | `blood check` | `1.474s` | Clean isolated cache |
| 1-line edit type-check | `blood check` | `0.192s` | Edit in `Vec4.truncate` (`7.7x` faster) |
| Full test suite | `blood test` | `20.732s` | `436/436` passed (`0` cached) |
| 1-line edit test suite | `blood test` | `2.841s` | `436/436` passed (`396` cached, `40` executed) |

_Measured on `blood 0.0.28 (#de7e0ab5, store vintage #b6a0044a)`, Intel Xeon Platinum 8581C @ 2.10 GHz (`x86_64`)._

## Contributing & Engine Tests

```sh
git clone https://github.com/someh2705/Vein.git
cd Vein

blood check
blood lint
blood test             # pass --seed 42 to vary std.Tape property tests
blood run --release glass_room.main
```

## Compatibility & License

Targets **Blood `0.0.28` (pre-alpha)**; upstream compiler updates may require minor changes before Blood 1.0. Released under the [MIT License](LICENSE).
