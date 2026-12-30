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

`v0.1.0` · `MIT License` · `Blood 0.0.28`

[Agent-Native Vision](#built-for-autonomous-game-creation) · [Agent Loop](#the-autonomous-agent-loop) · [Architecture](#architecture) · [Packages](#packages) · [Quickstart](#quickstart) · [Build Speed](#measured-build-speed) · [Manifesto](docs/AGENDA.md) · [Roadmap](#roadmap)

</div>

---

Just as veins carry blood, **Vein** is a next-generation, **agent-native game development platform** built natively for [Blood](https://github.com/anomalyco/blood) (`v0.0.28`). It is engineered to maximize Blood's strengths when AI coding agents autonomously build, playtest, and iterate on games — so human creators and players immediately enjoy faster iteration, smoother gameplay, and safer, more polished worlds.

> [!NOTE]
> **Status:** Vein is at **v0.1** and targets **Blood `0.0.28` (early pre-alpha)**. Blood is evolving rapidly without backward compatibility guarantees before 1.0, and Vein v0.1 focuses on its pure core foundations — math, world state, safe undo, live-ready asset tracking, scene hierarchies, app lifecycle, structured JSON world inspection, and a runnable simulation showcase. Native GPU rendering (`pkg/gpu`) and visual editor UI (`pkg/ui`) arrive in v0.2.

---

## Built for Autonomous Game Creation

Six tangible outcomes power both autonomous AI development and joyful human play:

### 1. 200 ms Agent Feedback Loop
AI coding agents edit gameplay logic and get compile-time truth in `0.216s` with `81%` of tests cached automatically.
> *Powered by:* `blood check` & `blood test`

### 2. Headless Autonomous Playtesting
Agents boot the full game, simulate player inputs, swap clocks and filesystems in memory, and verify outcomes with zero GUI window or manual clicking.
> *Powered by:* `Clock.Test`, `MemFs`, `HeadlessRenderer`, `InputState`

### 3. Live Structured World Vision (`vein_inspect`)
A pure `caps: []` MCP-style JSON protocol lets agents inspect entities, hierarchies, schedules, and invariants directly.
> *Powered by:* `vein_inspect.dispatch_json`, `tools/list`

### 4. Safe Autonomous Experimentation & Instant Undo
Agents (and creators) can try speculative world changes and snap cleanly back if anything breaks — zero corrupted state.
> *Powered by:* `WorldCheckpoint`, `World.rollback_to`

### 5. Automatic Guardrails Against Hallucinated Bugs
Contradictory component combinations, hierarchy cycles, and half-loaded assets are caught automatically before players ever hit them.
> *Powered by:* `forbid_pair`, `validate_component_set`, `ChildOf`, bottom-up `OnReady`, `std.Tape`

### 6. Zero-Boilerplate Smooth Performance
Agents write clean, straightforward Blood structs with no lifetime gymnastics and get garbage-collector-free native & WebAssembly performance.
> *Powered by:* `@derive(std.SoA)`, Zero-RC, `std.SlotMap<T>`

Read the full vision and milestone guide in [The Vein Vision (`docs/AGENDA.md`)](docs/AGENDA.md).

---

## The Autonomous Agent Loop

Every stage of building, testing, inspecting, and rolling back a game runs cleanly in a tight loop without leaving the command line:

```mermaid
flowchart LR
    edit["Edit Blood"]
    check["216ms blood check"]
    playtest["Headless Playtest"]
    inspect["vein_inspect JSON"]
    ship["Safe Undo or Ship"]

    edit --> check
    check --> playtest
    playtest --> inspect
    inspect --> ship
    ship -->|"iterate"| edit
```

---

## Architecture

Vein enforces a strict separation between your game's pure core and platform effects. Simulation, scene, and inspection packages stay completely pure (`caps: []`) — they run identically inside tests, headless agent loops, CLIs, and future visual editors. Clocks, files, and console output enter only at `vein_app` and runnable apps like `orbit_sim`.

```mermaid
flowchart TD
    orbit_sim["orbit_sim (caps: .Clock, .Fs, .Stdio)"]
    vein_inspect["vein_inspect (caps: [])"]
    vein_app["vein_app (caps: .Clock, .Fs, .Stdio)"]
    vein_scene["vein_scene (caps: [])"]
    vein_ecs["vein_ecs (caps: [])"]
    vein_math["vein_math (caps: [])"]
    blood_std["Blood std (std.SlotMap, std.SoA, std.Tape, std.f32)"]

    orbit_sim --> vein_scene
    orbit_sim --> vein_app
    orbit_sim --> vein_ecs
    orbit_sim --> vein_math
    orbit_sim --> vein_inspect
    vein_inspect --> vein_scene
    vein_inspect --> vein_ecs
    vein_inspect --> vein_math
    vein_app --> vein_scene
    vein_app --> vein_ecs
    vein_app --> vein_math
    vein_scene --> vein_ecs
    vein_scene --> vein_math
    vein_ecs --> blood_std
    vein_math --> blood_std
```

---

## Packages

Each package has a small, focused job and an explicit capability budget declared in its `package.blood` manifest.

| Package | Path | Capability Budget | Purpose |
|---|---|---|---|
| `vein_math` | `pkg/vein_math` | `caps: []` | Fast 2D/3D math, transforms, and cache-friendly batch motion types (`@derive(std.SoA)`) |
| `vein_ecs` | `pkg/vein_ecs` | `caps: []` | Generational entity handles, component storage, parent-child `ChildOf` hierarchies, rule guardrails (`forbid_pair`, `validate_component_set`), `OnReady` triggers, bulk teardown, and live world snapshots (`WorldCheckpoint`, `World.rollback_to`) |
| `vein_scene` | `pkg/vein_scene` | `caps: []` | Composable scene trees that wake up bottom-up (`OnReady`) and keep child transforms in sync |
| `vein_inspect` | `pkg/vein_inspect` | `caps: []` | Pure MCP-style JSON world inspection (`vein_inspect.dispatch_json`, `world_summary`, `list_entities`, `inspect_schedule`, `validate_invariants`, `tools/list`) for AI agents, CLIs, and editors |
| `vein_app` | `pkg/vein_app` | `caps: [.Clock, .Fs, .Stdio]` | App lifecycle, plugins, game states, `InputState` pointer/key input, `HeadlessRenderer`, live-reloadable asset entities (`AssetEntityRegistry`), and swappable `Clock.Test` / `MemFs` services |
| `orbit_sim` | `examples/orbit_sim` | `caps: [.Clock, .Fs, .Stdio]` | Runnable v0.1 showcase combining orbiting hierarchies, 96 `@derive(std.SoA)` asteroids, invariant checks, checkpoint/rollback undo, and live `vein_inspect` JSON output |

---

## Quickstart

Install [Blood `0.0.28`](https://github.com/anomalyco/blood), clone Vein, and run from the workspace root:

```sh
git clone https://github.com/someh2705/Vein.git
cd Vein

# Type-check the workspace (0.870s cold, 0.216s after a 1-line edit)
blood check

# Run unit and property-based tests (reusing unchanged results automatically)
blood test

# Run the orbital simulation, safety guardrails, and live JSON inspection showcase
blood run orbit_sim.main
```

> [!TIP]
> Vein keeps its build cache out of your repo (`~/.cache/blood`). Try `blood test --seed 42` to explore randomized scenarios with `std.Tape`, or `blood test --engine native` to verify native execution with `Clock.Test`, `MemFs`, and `HeadlessRenderer`.

### Sample Output (`blood run orbit_sim.main`)

```text
=== Vein orbit_sim v0.1.0 (DefaultPlugins, 60Hz FixedUpdate) ===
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
Phase transitions: SimPhase.Intro -> SimPhase.Running (despawned 3) | SimPhase.Running -> SimPhase.Done (despawned 2)

=== Live Safety & Inspection Demo ===
No Impossible States: caught MutuallyExclusive(StaticBody=20, DynamicBody=21) before entering world
Safe Undo (checkpoint/rollback_to): before=(entities=4, hash=0x47f1787becbbbc12) -> speculative=(entities=5, cmds=1, hash=0xea85db3904d0f885) -> restored=(entities=4, cmds=0, hash=0x47f1787becbbbc12, exact=true)
vein/world_summary: {"ok":true,"method":"vein/world_summary","result":{"change_tick":361,"entity_count":4,"parent_links":3,"child_links":3,"observer_count":0,"pending_commands":0,"event_count":0}}
vein/inspect_schedule: {"ok":true,"method":"vein/inspect_schedule","result":{"label":"FixedUpdate","system_count":5,"resolved_edges":4,"ambiguities_count":0,"parallel_waves_count":3,"order":["asteroid_soa_step","orbit_kinematics","propagate_transforms","snapshot_telemetry","render_ascii"],"has_cycle":false}}
```

---

## Measured Build Speed

Fast feedback turns autonomous edit-test-verify cycles from minutes into seconds. Measured with `./scripts/bench_incremental.sh` on this workspace in a clean, isolated copy:

| Scenario | Command | Time | Notes |
|---|---|---|---|
| Cold `blood check` | `blood check` | **0.870s** (870 ms) | Clean isolated cache & store |
| 1-line edit incremental `blood check` | `blood check` | **0.216s** (216 ms) | After 1-line body edit in `Vec4.truncate` |
| Full `blood test` | `blood test` | **4.143s** (4143 ms) | `passed=58/58` (`executed=58`, `cached=0`, `skipped=0`) |
| 1-line edit incremental `blood test` | `blood test` | **1.392s** (1392 ms) | `passed=58/58` (`executed=11`, `cached=47` — **81% reused**) |

_Measured on `blood 0.0.28 (#de7e0ab5, store vintage #b6a0044a)` (`INTEL(R) XEON(R) PLATINUM 8581C CPU @ 2.10GHz`, x86\_64). Reproduce anytime with `./scripts/bench_incremental.sh`._

---

## Roadmap

- **v0.1 — Pure Core Foundations & Agent-Native Showcase** _(current)_
  - Fast 2D/3D math and `@derive(std.SoA)` batch motion types (`vein_math`)
  - Safe entities, `ChildOf` hierarchies, `forbid_pair` / `validate_component_set` guardrails, `OnReady`, and `WorldCheckpoint` / `World.rollback_to` (`vein_ecs`)
  - Composable scene trees (`vein_scene`), headless playtesting (`Clock.Test`, `MemFs`, `HeadlessRenderer`, `InputState`), and live-reloadable asset entities (`vein_app`)
  - Pure `caps: []` MCP-style JSON inspection protocol (`vein_inspect`)
  - Runnable orbital showcase with live safety & inspection output (`orbit_sim`)
- **v0.2 — Native GPU Rendering & Visual Editor UI**
  - Fast native GPU rendering powered by Blood's `pkg/gpu`
  - Visual editor & live scene inspector built on Blood's `pkg/ui`, consuming `vein_inspect` directly
  - Pure simulation boundary preserved so autonomous edit-check-test loops stay sub-second
- **v0.3 — Spatial Audio, Physics & Autonomous Creation Tools**
  - Spatial audio powered by Blood's `pkg/audio`
  - Smooth, cache-friendly 2D/3D physics built straight on `@derive(std.SoA)` data
  - Live hot-reloadable worlds, automated playtest harnesses, and multiplayer rollback built on `WorldCheckpoint` / `World.rollback_to`

---

## Disclaimer & License

Vein is an experimental v0.1 project targeting **Blood `0.0.28` (pre-alpha)**. Expect breaking API changes as both Blood and Vein mature toward 1.0. Do not use Blood's unaudited cryptography or TLS, or Vein v0.1, in production systems.

Released under the [MIT License](LICENSE).
