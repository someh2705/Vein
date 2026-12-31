# Building with Vein `v4.5.0`

Practical guide to structuring, simulating, rendering, and testing projects with Vein on **Blood `0.0.28`**.

See also: [README](../README.md) · [`examples/glass_room`](../examples/glass_room/) · [`examples/ocean_balls`](../examples/ocean_balls/) · [`pkg/`](../pkg/) · [Website](https://someh2705.github.io/Vein/)

## 1. Separate Simulation (`caps: []`) from Host Effects

Keep simulation, physics, rendering, and AI packages pure (`caps: []` in `package.blood`). Only your executable entry point declares `[.Clock, .Fs, .Scheduler, .Stdio]` and provides concrete handlers.

```text
my_game/
  package.blood       # caps: [.Clock, .Fs, .Stdio], depends on vein_app + pure vein_* packages
  main.blood          # binds real clock / filesystem / stdio handlers with provide { ... }
  game_tests.blood    # runs headless tests under HeadlessRig / TestSpyRig
```

## 2. Effect-Driven Dependency Injection (`vein_app/effects_di.blood`)

Declare subsystem dependencies via Blood `needs { ... }` effect rows instead of passing mutable handles through every call or using global state:

```blood
fn tick_step(tag: str) needs { vein_app.GameTime, vein_app.AudioCue, vein_app.Renderer } {
    let snap = vein_app.GameTime.snapshot()
    vein_app.AudioCue.play_sfx(tag, 0.75f32)
    vein_app.Renderer.submit_frame(snap.frame_count, "${tag}:${snap.delta_secs}")
}

provide { vein_app.HeadlessRig, vein_app.CountRenderer } {
    vein_app.GameTimeCtrl.tick()
    tick_step("step")
    assert vein_app.FrameMetrics.submitted() == 1u64
}
```

Use `vein_app.TestSpyRig` in tests to assert submitted frames and emitted audio cues without opening a window or touching disk.

## 3. Portable ECS, Observers & Parallel Stages (`vein_ecs`)

Vein's ECS modules have distinct responsibilities:

- `entity.blood` / `column.blood`: generational handles and component storage.
- `archetype.blood`: dense `ArchetypeStore` tables.
- `frame_arena.blood`: zero-allocation `ScratchArena<T>` and word-skipping `BitSet`.
- `query.blood` / `query_builder.blood`: `EntityFilter` and `QueryFilter`.
- `events.blood`: portable `ObserverRegistry` using `handler_id: u32` (no function pointers).
- `schedule.blood`: DAG scheduler with `Schedule.parallel_stages()` for conflict-free concurrent batches.
- `snapshot.blood`: `WorldCheckpoint` and `World.rollback_to`.
- `timers.blood`: `Timer`, `Stopwatch`, and `TimerBank`.

```blood
let sched = vein_ecs.Schedule.for_label(.Update)
let s_a = sched.add_system("read_a", vein_ecs.AccessSet.read(1u64))
let s_b = sched.add_system("read_b", vein_ecs.AccessSet.read(1u64))
let s_c = sched.add_system("write_c", vein_ecs.AccessSet.write(1u64))
let stages = sched.parallel_stages()?
// read_a and read_b share stage 0; write_c runs in stage 1
```

## 4. Flagship Examples

### Data-Driven 3D Path Tracing (`examples/glass_room`)

Describe geometry, materials, camera, area lights, and render settings in `GlassRoomSpec`, compile into an `RtBvh`, and trace with NEE + Veach power-heuristic MIS (`vein_render3d/rt_nee.blood`) across deterministic `fork` strips (`vein_render3d/rt_parallel.blood`):

```sh
blood run --release glass_room.main
```

### Multi-Material Ocean Physics & Render (`examples/ocean_balls`)

Simulate 4,096 balls across 10 densities on an 8-octave Gerstner wave field (`vein_math/ocean_wave.blood`) using parallel `SoA` buoyancy (`vein_physics3d/ocean_buoyancy.blood`) and the zero-alloc 2D XZ flat-CSR broadphase (`vein_physics3d/xz_grid.blood`), then render all 4,096 spheres with `vein_render3d/ocean_renderer.blood`:

```sh
blood run --release ocean_balls.main
```

## 5. Physics & 2D Rendering Core

- **2D Physics (`vein_physics`)**: `Bvh2D` dynamic AABB tree, `IslandTracker` union-find sleeping islands, `SiSolver2D` sequential impulse solver, `XpbdSolver2D` sub-stepped distance constraints, `move_and_slide_2d`, `TriggerTracker2D`.
- **3D Physics (`vein_physics3d`)**: `XzCsrGrid`, `ocean_buoyancy`, `Bvh3D`, `Physics3D`/`Body3D`, `move_and_slide_3d`, `RigidBody3D.SoA`, `raycast_3d`.
- **2D Rendering (`vein_render`)**: `RenderGraph` (dead-pass culling, CSR edges, transient aliasing), `TiledLightGrid2D`, 64-bit `batch_sort`, `Canvas2D`, `SpriteAtlas`, SVG snapshots.
- **3D Culling & Voxels**: `Frustum3D` (6-plane cull) in `vein_render3d`, `VoxelChunk` and `greedy_mesh_chunk` in `vein_voxel`.

## 6. CLI Workflow

```sh
blood check                          # fast incremental type-check (~192 ms after 1-line edit)
blood lint                           # workspace lint rules
blood test                           # unit + std.Tape property tests
blood test --seed 42                 # alternate randomized property-test inputs
blood run --release glass_room.main  # run flagship PBR path tracer
blood run --release ocean_balls.main # run 4,096-ball sunlit ocean simulation & render
```

## 7. Next Planned Milestone

- Native GPU rendering, window/input, and OS audio adapters kept strictly outside `caps: []`.
- WebAssembly browser build target.
