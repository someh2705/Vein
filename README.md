# Vein

**A Bevy-inspired game engine for the Blood language — with blazing-fast, sub-second incremental builds.**

Vein ships 27 library packages (26 pure `caps: []` simulation packages plus `vein_app` for clock, filesystem, and stdio) and 5 runnable game examples targeting **Blood `0.0.28`**.

[Guide](docs/AGENDA.md) · [Create a Game](#create-a-game) · [Examples](#examples) · [Building a Game](#building-a-game) · [Packages](#packages) · [Website](https://someh2705.github.io/Vein/) · [Contributing](CONTRIBUTING.md)

## Create a Game

Requires [Blood `0.0.28`](https://github.com/anomalyco/blood).

### 1. Set up your project

Clone Vein next to your game directory, or point `workspace.blood` at the `pkg/` directories you need:

```blood
// workspace.blood
Workspace {
    members: [
        "my_game",
        "Vein/pkg/vein_math",
        "Vein/pkg/vein_ecs",
        "Vein/pkg/vein_scene",
        "Vein/pkg/vein_app",
        "Vein/pkg/vein_physics",
        "Vein/pkg/vein_render",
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
        Dep { name: "vein_scene" }
        Dep { name: "vein_app", caps: [.Clock, .Fs, .Stdio] }
        Dep { name: "vein_physics" }
        Dep { name: "vein_render" }
    ]
}
```

### 2. Write `my_game/main.blood`

```blood
namespace my_game

pub fn main() needs { std.sys.Stdio } {
    let app = vein_app.App.new().with_fixed_hz(60u32)
    app.add_plugin(vein_app.DefaultPlugins {})

    let player = vein_app.spawn_at(mut app, vein_math.vec2(0.0f32, 0.0f32))
    let world = vein_physics.Physics2D.new()
    let body = world.add(
        vein_physics.Body2D.dynamic_at(vein_math.vec2(0.0f32, 0.0f32))
            .velocity(vein_math.vec2(48.0f32, 0.0f32))
            .mass(1.0f32)
            .bounce(0.8f32),
    )

    for _ in 0..60u64 {
        world.step(1.0f32 / 60.0f32)
    }
    vein_app.step_ticks(mut app, 60u64)
    vein_app.set_position(mut app, player, world.pos(body))

    let svg = vein_render.Canvas2D.new(1280.0f32, 720.0f32)
        .clear(vein_render.Color.rgb(18u8, 22u8, 30u8))
        .circle(world.pos(body), 12.0f32, vein_render.Color.cyan())
        .to_svg()

    provide { vein_app.StdioRenderer } {
        vein_app.Renderer.submit_frame(60u64, svg)
    }
}
```

In loops, chain `Canvas2D` via `canvas = (move canvas).circle(...)`. For one-shot sound effects, build a `Sound` preset and pass it to `vein_audio.play_sound(mut mixer, vein_audio.Sound.tone(440.0f32, 0.15f32).wave(.Square).volume(0.6f32))` (or `play_sound_at` with world/listener positions).

### 3. Run it

```sh
blood run my_game.main
```

## Examples

| Example | Command | What it builds |
|---|---|---|
| `vein_arena` | `blood run vein_arena.main` | 120-tick 2D arena: scene graph, SoA rigid bodies, broadphase + impulse solver, raycast line-of-sight, spatial audio, HUD layout audit, SVG frame output, playtest check |
| `dungeon_crawler` | `blood run dungeon_crawler.main` | Seeded procedural dungeon: room generation, tile connectivity, A* pathfinding, eased hero movement, particle burst, coin SFX, HUD progress bars and hotbar |
| `voxel_scout` | `blood run voxel_scout.main` | 3D scene: falling crate and scout sphere with ground bounce, 3D spatial hash, target raycast, perspective SVG projection, network delta sync and interest culling |
| `quest_world` | `blood run quest_world.main` | Village courier: courtyard tilemap, A* detour, behavior tree and utility AI, branching dialogue audit, quest log, `v1 -> v2` save migration with FNV-1a checksum |
| `orbit_sim` | `blood run orbit_sim.main` | Solar system: parent-child orbital transforms (Sun -> Earth -> Moon, Mars), 96 SoA asteroids, app phase cleanup, checkpoint rollback, ASCII frame output |

## Building a Game

All snippets below use the real APIs from `examples/` and `pkg/`.

### 1. Spawn a scene hierarchy

Define nodes, local positions, tags, and component markers, then spawn them into `app.world` (`examples/vein_arena/main.blood`):

```blood
let player = vein_scene.SceneNode.new("Player")
    .with_xyz(-90.0f32, 0.0f32, 0.0f32)
    .with_tag(1u32)
    .with_component(vein_app.COMPONENT_TRANSFORM)
    .with_component(vein_app.COMPONENT_GLOBAL_TRANSFORM)

let beacon = vein_scene.SceneNode.new("Beacon")
    .with_xyz(0.0f32, -72.0f32, 0.0f32)
    .with_tag(6u32)
    .with_component(vein_app.COMPONENT_TRANSFORM)

let root = vein_scene.SceneNode.new("ArenaRoot")
    .with_xyz(0.0f32, 0.0f32, 0.0f32)
    .with_component(vein_app.COMPONENT_TRANSFORM)
    .with_component(vein_app.COMPONENT_GLOBAL_TRANSFORM)
    .with_child(move player)
    .with_child(move beacon)

let spawned = vein_scene.spawn_scene(mut app.world, vein_scene.Scene.new("VeinArena", move root))
```

Child transforms follow their parent automatically after `app.propagate_transforms()`. In `orbit_sim`, rotating `Earth` orbits its child `Moon` with no extra math.

### 2. Step 2D physics and cast a line-of-sight ray

Store moving bodies in a `RigidBody2D.SoA` bank, run broadphase queries with `SpatialHash2D`, resolve contacts, and check line-of-sight (`examples/vein_arena/main.blood`):

```blood
let rigid = vein_physics.RigidBody2D.SoA.with_capacity(6u64)
rigid.push(vein_physics.RigidBody2D.dynamic(-90.0f32, 0.0f32, 32.0f32, 6.0f32, 2.0f32, 0.85f32))
rigid.push(vein_physics.RigidBody2D.static_body(0.0f32, -140.0f32, 0.90f32))

// Inside your fixed-timestep loop:
vein_physics.step_physics_soa(mut rigid, 1.0f32 / 60.0f32, 0.0f32, 0.01f32)
let contacts = vein_physics.detect_contacts_sorted(bodies.view_of())
for c in contacts.view_of() {
    let _ = vein_physics.resolve_impulse_soa(mut rigid, ia, ib, c)
}

// Line-of-sight raycast:
let los_hit = try {
    vein_physics.raycast_2d(bodies.view_of(), ox, oy, dir.x, dir.y, 500.0f32, LAYER_SOLID)?
} catch {
    vein_physics.PhysicsError.ZeroDirectionRay => .None,
    vein_physics.PhysicsError.InvalidCellSize => .None,
    vein_physics.PhysicsError.NegativeMaxDist => .None,
}
```

### 3. Generate a dungeon, pathfind, and add effects

Create a connected map, verify every room is reachable, compute an A* path, tween movement along waypoints, and emit particles (`examples/dungeon_crawler/main.blood`):

```blood
let (grid, rooms) = vein_procgen.generate_dungeon(2026u64, 32u32, 18u32, 8u32)
let (sx, sy) = rooms[0u64].center()
let (tx, ty) = rooms[rooms.len() - 1u64].center()
let start = vein_nav.GridPos.new(sx, sy)
let goal = vein_nav.GridPos.new(tx, ty)

let reachability = vein_nav.audit_reachability(grid, start, targets.view_of())
let path = vein_nav.find_path_grid(grid, start, goal, false)

let bank = vein_anim.TweenTrack.SoA.new()
bank.push(vein_anim.TweenTrack.new(cur_x, next_x, 0.25f32, .EaseInOutCubic, false))
let _ = vein_anim.step_tweens_soa(mut bank, 0.05f32)

let particles = vein_particles.ParticleBank.new()
particles.emit_burst(px, py, 24u32, 90.0f32, 0.8f32, 4.0f32, 255u8, 215u8, 64u8, 255u8)
let _ = particles.step_soa(0.05f32, 45.0f32)
```

### 4. Handle combat and inventory

`vein_combat` clamps HP, mitigates physical/elemental/true damage, tracks cooldowns, and ticks DoT effects. `vein_inventory` enforces stack limits, weight caps, and all-or-nothing crafting (`pkg/vein_combat/combat.blood`, `pkg/vein_inventory/inventory.blood`):

```blood
let hero = vein_combat.CombatStats.new(100.0f32, 100.0f32, 18.0f32, 6.0f32, 0.25f32, 2.0f32)
let slime = vein_combat.CombatStats.new(60.0f32, 60.0f32, 8.0f32, 4.0f32, 0.05f32, 1.5f32)

let dmg = vein_combat.compute_damage(hero, slime, 12.0f32, .Physical, false)
let _ = slime.apply_damage(dmg)

let inv = vein_inventory.Inventory.new(8u64, 50.0f32)
let _ = inv.add_item(defs.view_of(), 1u32, 4u32)
let crafted = vein_inventory.craft(mut inv, defs.view_of(), potion_recipe)
```

### 5. Wire NPC AI, dialogue, quests, and saves

Drive NPC choices with a flat behavior tree and utility scorer, audit dialogue graphs for dead ends, advance quests, and migrate old save slots (`examples/quest_world/main.blood`):

```blood
let bt = vein_ai.BehaviorTree.new()
let has_quest = bt.add_node("has_quest", .Condition { key: COND_HAS_QUEST })
let deliver = bt.add_node("deliver_relic", .Action { id: ACT_DELIVER_RELIC })
let seq = bt.add_node("deliver_seq", .Sequence { children: seq_children })
bt.set_root(seq)

let dialogue_audit = vein_dialogue.audit_dialogue_graph(dialogue)
let quest_log = vein_dialogue.QuestLog.new()
quest_log.start(QUEST_SHRINE_DELIVERY)
if bt_result.status == .Success && dialogue_audit.is_clean() {
    quest_log.complete(QUEST_SHRINE_DELIVERY)
}

let migrated = try { vein_save.migrate_to_latest(mut legacy_slot)? } catch {
    vein_save.SaveError.ChecksumMismatch => vein_save.SaveSlot.new(0u32),
    vein_save.SaveError.UnsupportedVersion => vein_save.SaveSlot.new(0u32),
    vein_save.SaveError.CorruptJson => vein_save.SaveSlot.new(0u32),
}
let json = vein_save.encode_save_json(migrated)
```

### 6. Mix spatial audio and lay out a HUD

Trigger procedural SFX with stereo panning and inspect the mixed PCM buffer, then build a flex HUD and catch overlaps or clipped boxes (`examples/dungeon_crawler/main.blood`):

```blood
let mixer = vein_audio.AudioMixer.new()
mixer.set_bus_volume(.Master, 0.7f32)?
mixer.set_bus_volume(.Sfx, 0.8f32)?
mixer.play_spatial(vein_audio.sfx_coin(), .Sfx, listener_x, listener_y, tx, ty, 24.0f32, 44100u32)?
let probe = vein_audio.render_samples(mut mixer, 44100u32, 2048u32)?

let tree = vein_ui.UiTree.new()
let root = tree.add_root(1u64, "HUD", .Row, 1280.0f32, 72.0f32, 12.0f32, 16.0f32, 0.0f32)
let _ = vein_ui.add_progress_bar(mut tree, status_panel, 11u64, 12u64, "HP", 240.0f32, 24.0f32, 0.85f32)
let layout = vein_ui.compute_layout(tree, root, 1280.0f32, 720.0f32)
let audit = vein_ui.audit_layout(layout)
```

### 7. Test 3D scenes, voxels, and network deltas

Step 3D rigid bodies, project a perspective SVG frame, and encode entity state deltas (`examples/voxel_scout/main.blood`, `pkg/vein_voxel/voxel.blood`):

```blood
vein_physics3d.step_physics3d_soa(mut bodies, 1.0f32 / 60.0f32, -9.81f32, 0.15f32)
let cam = vein_render3d.Camera3D.new(
    vein_math.Vec3.new(6.5f32, 5.0f32, 9.0f32),
    vein_math.Vec3.new(0.0f32, 2.0f32, -2.5f32),
    1280.0f32,
    720.0f32,
)
let svg = vein_render3d.render_svg_3d(dl, cam, vein_render.Color.rgb(16u8, 22u8, 36u8))

let delta = vein_net.encode_delta(snap_before, snap_after)
let reconstructed = vein_net.apply_delta(snap_before, delta)

let chunk = vein_voxel.VoxelChunk.new()
let _ = chunk.fill_box(0, 0, 0, 15, 2, 15, 1u16)
let faces = chunk.count_exposed_faces()
```

### 8. Run automated playtests without a window

Assert bounds, UI cleanliness, raycast hits, and frame progress after stepping the simulation (`examples/vein_arena/main.blood`):

```blood
let scenario = vein_playtest.PlaytestScenario.new("arena_autonomous_smoke", 1001u64)
    .with_action(.WaitTicks(120u32))
    .with_action(.MoveInput { dx: 1.0f32, dy: 0.0f32 })
    .with_expect(.EntityCountAtLeast(6u64))
    .with_expect(.NoHierarchyCycles)
    .with_expect(.UiAuditClean)
    .with_expect(.BodyInsideBounds {
        index: IDX_PLAYER,
        min_x: -260.0f32,
        max_x: 260.0f32,
        min_y: -160.0f32,
        max_y: 160.0f32,
    })
    .with_expect(.FrameHashChanged)

let report = vein_playtest.evaluate_scenario(scenario, snap)
let json = vein_playtest.to_json(report)
```

## Packages

26 of 27 library packages declare `caps: []` and run without clock, filesystem, or console access. Only `vein_app` holds `[.Clock, .Fs, .Stdio]`.

### Core & App (5)

| Package | Path | Caps | Game-dev use |
|---|---|---|---|
| `vein_math` | `pkg/vein_math` | `[]` | `Vec2`/`Vec3`/`Vec4`, `vec2`/`vec3`, `lerpf`/`clampf`/`move_towards`, `Spring1D`/`Spring2D`, `Quat`, `Mat4`, `Transform`, `BodyState2D.SoA`, `Fixed32`/`FixedVec2`, curves |
| `vein_ecs` | `pkg/vein_ecs` | `[]` | Entities, `BlueprintRegistry`, `Timer`/`Stopwatch`/`TimerBank`, masks, `ChildOf`, `forbid_pair`, schedules, `SparseSet`/`RingBuffer`, checkpoints |
| `vein_scene` | `pkg/vein_scene` | `[]` | `SceneBuilder`, `SceneNode` trees, bottom-up `OnReady`, JSON serialization, `PrefabCatalog` templates |
| `vein_inspect` | `pkg/vein_inspect` | `[]` | JSON-RPC 2.0 queries for world counts, entities, schedules, invariants, and batch calls |
| `vein_app` | `pkg/vein_app` | `[.Clock, .Fs, .Stdio]` | App loop, `spawn_at`/`position_of`/`set_position`/`step_ticks`, `FixedTime`, `AppState<S>`, `DespawnOnExit`, `InputState`, `ActionMap`, `Clock.Test` / `MemFs` |

### 2D (9)

| Package | Path | Caps | Game-dev use |
|---|---|---|---|
| `vein_physics` | `pkg/vein_physics` | `[]` | `Body2D`/`Physics2D`/`BodyHandle`, `RigidBody2D.SoA`, `SpatialHash2D`, contacts, impulse solver, `raycast_2d`, `TriggerTracker2D`, constraints, CCD |
| `vein_render` | `pkg/vein_render` | `[]` | `Canvas2D`, `Camera2D`, `CameraRig2D` (follow/deadzone/shake), z-sorted `DrawList`, `SpriteAtlas`, primitives, 2D lighting, SVG snapshots |
| `vein_ui` | `pkg/vein_ui` | `[]` | `UiBuilder`, flex layout (`UiTree`), hit-testing, widgets, layout overlap audit, WCAG contrast check |
| `vein_audio` | `pkg/vein_audio` | `[]` | `Sound`/`play_sound`/`play_sound_at`, `AudioMixer`, spatial pan/attenuation, `PcmProbe`, ADSR/lowpass/delay/soft-clip DSP, `StepSequencer`/`midi_to_hz` |
| `vein_anim` | `pkg/vein_anim` | `[]` | `TweenTrack.SoA`, easing curves (`EaseKind`), keyframe tracks, animation state machines |
| `vein_tilemap` | `pkg/vein_tilemap` | `[]` | Dense 2D `TileGrid`, `compute_bitmask4`/`compute_bitmask8`, solid flags, rectangular fills, ASCII preview, connectivity check |
| `vein_particles` | `pkg/vein_particles` | `[]` | `ParticleBank` emitter, radial bursts, gravity stepping, `DrawList` integration |
| `vein_nav` | `pkg/vein_nav` | `[]` | 4/8-way A* grid pathfinding (`find_path_grid`), BFS distance fields, `FlowField2D`, reachability checks |
| `vein_procgen` | `pkg/vein_procgen` | `[]` | Seeded PRNG, 2D value/fBM noise, `WfcRules`/`solve_wfc`, weighted tables, dungeon generator, heightmap terrain and biomes |

### 3D (3)

| Package | Path | Caps | Game-dev use |
|---|---|---|---|
| `vein_physics3d` | `pkg/vein_physics3d` | `[]` | `Physics3D`/`Body3D`, `RigidBody3D.SoA`, `SpatialHash3D`, sphere/AABB contacts, `raycast_3d` |
| `vein_render3d` | `pkg/vein_render3d` | `[]` | `Canvas3D`, `Camera3D` perspective projection, frustum culling, depth-sorted `DrawList3D`, 3D SVG snapshots |
| `vein_voxel` | `pkg/vein_voxel` | `[]` | 16x16x16 `VoxelChunk`, `fill_box`, solid count, exposed-face culling, `greedy_mesh_chunk`/`MergedQuad`, 3D air connectivity |

### Gameplay, AI & Tools (10)

| Package | Path | Caps | Game-dev use |
|---|---|---|---|
| `vein_ai` | `pkg/vein_ai` | `[]` | Behavior trees (`BehaviorTree`), utility scoring, `plan_goap`/`GoapAction`, JSON traces, 2D steering/boids |
| `vein_dialogue` | `pkg/vein_dialogue` | `[]` | `DialogueGraph`, `FlagStore`/`ConditionalChoice`, `QuestLog`, reachability/contradiction audit |
| `vein_save` | `pkg/vein_save` | `[]` | Versioned `SaveSlot` key/value storage, FNV-1a checksums, JSON encode/decode, `v1 -> v2` migrations |
| `vein_net` | `pkg/vein_net` | `[]` | `WorldNetSnapshot`, delta packets, snapshot hashing, interest radius culling, `NetInputBuffer`/`check_state_sync` |
| `vein_combat` | `pkg/vein_combat` | `[]` | `CombatStats`, `CombatTimeline`/`AttackFrameData`, `DamageKind` mitigation, crits, DoT `StatusEffect` stepping, `CooldownMap` |
| `vein_inventory` | `pkg/vein_inventory` | `[]` | `ItemDef`, `ItemStack`, `LootTable`, slot/weight-capped `Inventory`, transactional `Recipe` crafting |
| `vein_i18n` | `pkg/vein_i18n` | `[]` | `LocaleCatalog`, fallback lookup, template formatting, missing-key audit |
| `vein_profiler` | `pkg/vein_profiler` | `[]` | `FrameProfiler` ring buffer, p95 frame budget check, `TelemetryRegistry` counters and gauges |
| `vein_console` | `pkg/vein_console` | `[]` | Developer command tokenizer, `ConsoleRegistry`, prefix autocomplete, help JSON |
| `vein_playtest` | `pkg/vein_playtest` | `[]` | Scripted actions, typed expectations, `evaluate_scenario`, multi-scenario `PlaytestSuiteReport` |

## Build Speed

Measured across the 32-member workspace with `./scripts/bench_incremental.sh`:

| Scenario | Command | Time | Result |
|---|---|---|---|
| Cold type-check | `blood check` | `1.474s` | Clean isolated cache |
| 1-line edit type-check | `blood check` | `0.192s` | Edit in `Vec4.truncate` (`7.7x` faster) |
| Full test suite | `blood test` | `20.732s` | `436/436` passed (`0` cached) |
| 1-line edit test suite | `blood test` | `2.841s` | `436/436` passed (`396` cached, `40` executed) |

_Measured on `blood 0.0.28 (#de7e0ab5, store vintage #b6a0044a)`, Intel Xeon Platinum 8581C @ 2.10 GHz (`x86_64`)._

## Contributing & Engine Tests

To run the bundled examples or contribute to Vein itself:

```sh
git clone https://github.com/someh2705/Vein.git
cd Vein

blood check
blood lint
blood test             # pass --seed 42 to vary std.Tape property tests
blood run vein_arena.main
```

## Compatibility & License

Targets **Blood `0.0.28` (pre-alpha)**; upstream compiler updates may require minor changes before Blood 1.0. Released under the [MIT License](LICENSE).
