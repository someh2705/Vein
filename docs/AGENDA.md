# Building Games with Vein

Practical guide to structuring, writing, and testing games with Vein on **Blood `0.0.28`**.

See also: [README](../README.md) · [Examples](../examples/) · [Packages](../pkg/) · [Website](../site/index.html)

## 1. Pick the Closest Starting Example

Run any example from the repository root with `blood run <name>.main`:

| Genre / mechanic | Start from | Packages used |
|---|---|---|
| Top-down 2D arena / arcade | `examples/vein_arena` | `vein_app`, `vein_scene`, `vein_ecs`, `vein_physics`, `vein_audio`, `vein_ui`, `vein_render`, `vein_playtest`, `vein_inspect` |
| Roguelike / dungeon crawler | `examples/dungeon_crawler` | `vein_procgen`, `vein_tilemap`, `vein_nav`, `vein_anim`, `vein_particles`, `vein_audio`, `vein_ui`, `vein_render`, `vein_playtest` |
| 3D physics / voxel / synced state | `examples/voxel_scout` | `vein_physics3d`, `vein_render3d`, `vein_net`, `vein_ecs`, `vein_inspect` |
| RPG / quest / NPC AI | `examples/quest_world` | `vein_tilemap`, `vein_nav`, `vein_ai`, `vein_dialogue`, `vein_save`, `vein_ecs`, `vein_inspect` |
| Physics toy / hierarchical orbits | `examples/orbit_sim` | `vein_app`, `vein_scene`, `vein_ecs`, `vein_math` |

## 2. Separate Game Rules from Platform Effects

Keep gameplay code in a pure package (`caps: []` in `package.blood`). Only your executable entry point should declare clock, filesystem, or stdio capabilities via `vein_app`.

```text
my_game/
  package.blood       # caps: [.Clock, .Fs, .Stdio], depends on vein_app + pure game packages
  main.blood          # runs the fixed-timestep loop and handles I/O
  game_tests.blood    # runs headless scenarios with blood test
```

Pure simulation packages run identically inside `blood test`, CLI scripts, and future native or web backends without opening a window.

## 3. Core Game-Dev Recipes

### Map keyboard and mouse input to actions

Bind physical keys to logical action IDs with `vein_app.ActionMap` (`pkg/vein_app/input_map.blood`):

```blood
const ACT_LEFT: u32 = 1u32
const ACT_RIGHT: u32 = 2u32
const ACT_JUMP: u32 = 3u32

let bindings = vein_app.ActionMap.new()
bindings.bind(ACT_LEFT, .Key(65u32))   // A
bindings.bind(ACT_RIGHT, .Key(68u32))  // D
bindings.bind(ACT_JUMP, .Key(32u32))   // Space

let move_x = bindings.axis_1d(input, ACT_LEFT, ACT_RIGHT)
let jump_pressed = bindings.is_pressed(input, ACT_JUMP)
```

### Run a fixed-timestep loop

Accumulate frame nanoseconds in `vein_app.FixedTime` so physics and movement behave identically regardless of frame rate (`examples/orbit_sim/main.blood`):

```blood
let app = vein_app.App.new().with_fixed_hz(60u32)
let dt = app.fixed_time.fixed_delta_secs
let fixed_due = app.update_with_delta_ns(16_666_667u64)
for _ in 0..fixed_due {
    app.world.increment_tick()
    step_gameplay(mut state, dt)
}
```

### Move groups of entities with SoA columns

Define structs with `@derive(Copy, std.SoA)` (or use `BodyState2D.SoA`, `RigidBody2D.SoA`, `RigidBody3D.SoA`, `TweenTrack.SoA`) to update positions and velocities in flat column loops (`examples/orbit_sim/main.blood`):

```blood
vein_math.step_bodies_soa(mut belt, dt)

let cols = belt.view_of_mut()
for i in 0..cols.x.len() {
    let x = cols.x[i]
    let y = cols.y[i]
    // update each body in place
}
```

### Manage game phases and clean up entities

Track states such as `Intro`, `Running`, and `Done` with `AppState<S>` and register temporary entities with `DespawnOnExit<S>` (`examples/orbit_sim/main.blood`):

```blood
let phase = vein_app.AppState.new<SimPhase>(.Intro)
let cleanup = vein_app.DespawnOnExit.new<SimPhase>()
cleanup.register(.Intro, banner_entity)

phase.set_next(.Running)
match phase.apply_transition() {
    .Some((prev, _)) => {
        let doomed = cleanup.drain_for_state(prev)
        let _ = app.world.despawn_batch(doomed.view_of())
    },
    .None => {},
}
```

### Guard against invalid entity combinations

Declare mutually exclusive components with `forbid_pair` before adding entities (`examples/vein_arena/main.blood`):

```blood
let reg = vein_ecs.ComponentRegistry.new()
let _ = reg.register_with_id(20u32, "StaticBody")
let _ = reg.register_with_id(21u32, "DynamicBody")
reg.forbid_pair(20u32, 21u32)
```

### Undo speculative moves with checkpoints

Snapshot world state before risky mutations or simulation branches and restore it cleanly (`examples/orbit_sim/main.blood`):

```blood
let cp = world.checkpoint()
let _ = world.spawn_child(sun)
world.commands.spawn()
let ok = world.rollback_to(cp)
```

### Check level and dialogue reachability automatically

Catch broken maps and dead-end dialogue nodes in tests instead of discovering them while playing (`examples/dungeon_crawler/main.blood`, `examples/quest_world/main.blood`):

```blood
let (grid, rooms) = vein_procgen.generate_dungeon(2026u64, 32u32, 18u32, 8u32)
assert grid.is_fully_connected()

let report = vein_nav.audit_reachability(grid, start_pos, targets.view_of())
assert report.all_reachable

let dlg_audit = vein_dialogue.audit_dialogue_graph(dialogue)
assert dlg_audit.is_clean()
```

### Track combat cooldowns and status effects

Use `CooldownMap` for ability timers and `step_statuses` for stacked poison/burn damage over time (`pkg/vein_combat/combat.blood`):

```blood
let cooldowns = vein_combat.CooldownMap.new()
if cooldowns.is_ready(SKILL_DASH) {
    let _ = cooldowns.trigger(SKILL_DASH, 1.5f32)
}
cooldowns.step(dt)

let dot_dmg = vein_combat.step_statuses(mut active_statuses, dt)
let _ = target.apply_damage(dot_dmg)
```

### Verify audio output and HUD layout in tests

Check that sound effects render without clipping or silence, and that HUD elements stay inside the viewport without overlapping (`examples/vein_arena/main.blood`):

```blood
let probe = vein_audio.render_samples(mut mixer, 44100u32, 2048u32)?
assert !probe.silent
assert probe.clipped_count == 0u32

let layout = vein_ui.compute_layout(tree, bar, 1280.0f32, 720.0f32)
let audit = vein_ui.audit_layout(layout)
assert audit.is_clean()
```

### Render visual frame snapshots to SVG

Export 2D or 3D draw lists to SVG markup tagged with `data-entity` so you can open frames in a browser or diff them in tests (`examples/vein_arena/main.blood`, `examples/voxel_scout/main.blood`):

```blood
let svg_2d = vein_render.render_svg(draw_list, cam_2d)
let svg_3d = vein_render3d.render_svg_3d(draw_list_3d, cam_3d, bg_color)
```

### Script automated playtests

Combine `vein_playtest.PlaytestScenario` with `PlaytestSnapshot` to verify movement bounds, raycasts, UI layout, and frame changes inside `blood test`:

```blood
let scenario = vein_playtest.PlaytestScenario.new("smoke", 1001u64)
    .with_action(.WaitTicks(120u32))
    .with_expect(.EntityCountAtLeast(6u64))
    .with_expect(.NoHierarchyCycles)
    .with_expect(.UiAuditClean)
    .with_expect(.FrameHashChanged)

let report = vein_playtest.evaluate_scenario(scenario, snap)
assert report.passed
```

## 4. Day-to-Day CLI Workflow

```sh
blood check                # fast incremental type-check (~192 ms after a 1-line edit)
blood lint                 # verify workspace lint rules
blood test                 # run unit + std.Tape property tests (unchanged tests cached)
blood test --seed 42       # explore different random inputs in property tests
blood run vein_arena.main  # run a single example
```

For runtime inspection, pass JSON-RPC 2.0 requests to `vein_inspect.dispatch_json` (for example `vein/world_summary`, `vein/list_entities`, `vein/inspect_schedule`, `vein/validate_invariants`, or `tools/list`).

## 5. Current Scope and Next Additions

The current release covers the pure `caps: []` simulation, 2D, 3D, AI, dialogue, save, net-delta, combat, inventory, UI, audio-mixing, and playtest packages. Planned outer-edge adapters kept outside `caps: []`:

- Native GPU rendering and window/input host adapters feeding `DrawList`, `DrawList3D`, and `InputState`.
- OS audio output driver consuming `vein_audio`'s `AudioMixer` buffers.
- WebAssembly browser build targets for sharing playable builds via a URL.
- File-watch hot reload into `AssetEntityRegistry`.
