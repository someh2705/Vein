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

`v1.0.0` · `MIT License` · `Blood 0.0.28` · `9/10 Pure Core Packages (caps: [])`

[Website](site/index.html) · [Evaluation Panel](docs/EVALUATION_PANEL.md) · [Vision](docs/AGENDA.md) · [Changelog](CHANGELOG.md) · [Architecture](#architecture) · [Packages](#packages) · [Quickstart](#quickstart) · [Benchmarks](#measured-build-speed) · [Roadmap](#roadmap)

</div>

---

Just as veins carry blood, **Vein v1.0.0** is an **agent-native game development platform** built natively for [Blood](https://github.com/anomalyco/blood) (`v0.0.28`). It is engineered to maximize autonomous AI coding-agent productivity with a pure `caps: []` core — letting agents write, simulate, playtest, inspect, audit, and roll back games in tight, deterministic loops without a GUI window or manual clicking.

> [!NOTE]
> **Status:** **Vein v1.0.0** ships the complete pure-core stack (**10 library packages**, **9/10 strictly `caps: []`**), two runnable showcases (`vein_arena` and `orbit_sim`), the [Feature Evaluation Panel](docs/EVALUATION_PANEL.md), and the zero-CDN [Promotional Website](site/index.html). It targets **Blood `0.0.28` (pre-alpha)**; native GPU/windowing (`pkg/gpu`, `pkg/ui`), live OS audio output, and Wasm web exports arrive as outer-edge adapters in **v1.1+**.

---

## Built for Autonomous Game Creation

Six tangible outcomes power autonomous AI coding workflows and reliable human play:

### 1. 200 ms Agent Feedback Loop
AI coding agents edit gameplay logic and receive compile-time truth in `0.202s` with `83%` of tests cached automatically (baseline measured on the v0.1 core; v1.0.0 refresh pending).
> *Powered by:* `blood check` & `blood test`

### 2. Headless Autonomous Playtesting (`vein_playtest`)
Agents boot the full game, script tick-indexed inputs and assertions, swap clocks and filesystems in memory, and emit structured **JSON-RPC 2.0** `PlaytestReport` diagnostics (`"method":"vein/playtest_report"`) with zero GUI window.
> *Powered by:* `vein_playtest.evaluate_scenario`, `PlaytestReport`, `to_json`, `Clock.Test`, `MemFs`, `InputState`

### 3. Live World, Frame, UI & Audio Vision
Pure `caps: []` introspection lets agents read exact structured truth across every subsystem instead of guessing from screenshots or log dumps:
- **World & schedule JSON-RPC 2.0 (`vein_inspect`)**: inspect entities, hierarchies, DAG waves, and invariants via `dispatch_json`.
- **SVG frame snapshots (`vein_render`)**: `render_svg` (`SvgSnapshotBackend`) emits standalone `<svg>` markup tagged with `data-entity` and `data-layer`, paired with `render_headless` (`frame_hash`, `draw_calls`).
- **Automated layout audit (`vein_ui`)**: `audit_layout` flags `Offscreen`, `Clipped`, `Overlap`, and `ZeroSize` issues with exact overflow pixels and JSON output.
- **Deterministic PCM probe (`vein_audio`)**: `render_samples` steps the SoA mixer explicitly and reports `peak_amplitude`, `rms`, `clipped_count`, `silent`, and `hash`.

### 4. Safe Autonomous Experimentation & Instant Undo
Agents (and creators) can capture a world snapshot, attempt speculative mutations, and snap cleanly back with zero residual state (`structural_complete=true`).
> *Powered by:* `WorldCheckpoint`, `World.rollback_to`

### 5. Automatic Guardrails Against Hallucinated Bugs
Contradictory component combinations, hierarchy cycles, invalid UI layouts, degenerate physics rays, and half-loaded assets are caught immediately as structured errors before players ever hit them.
> *Powered by:* `forbid_pair`, `validate_component_set`, `ChildOf`, bottom-up `OnReady`, `PhysicsError`, `audit_layout`, `std.Tape`

### 6. Zero-Boilerplate Smooth Performance
Clean, straightforward Blood structs compile without lifetime gymnastics or garbage-collector pauses, using cache-friendly `@derive(Copy, std.SoA)` columns and generational `std.SlotMap<T>` handles across physics, audio, UI, and ECS.
> *Powered by:* `@derive(Copy, std.SoA)`, `vein_physics` (`RigidBody2D`, `SpatialHash2D`, `raycast_2d`), `vein_audio` (`Voice`), `vein_ui` (`SlotMap<UiNode>`), Zero-RC

Read the full vision and design rules in [The Vein Vision (`docs/AGENDA.md`)](docs/AGENDA.md) and the first-principles scoping decisions in [Evaluation Panel (`docs/EVALUATION_PANEL.md`)](docs/EVALUATION_PANEL.md).

---

## The Autonomous Agent Loop

Every stage of building, checking, playtesting, inspecting, and rolling back a game runs cleanly in a deterministic loop from the command line:

```mermaid
flowchart LR
    edit["Edit Blood"]
    check["202ms blood check"]
    playtest["vein_playtest JSON-RPC"]
    inspect["vein_inspect / SVG / UI / PCM"]
    ship["Safe Undo or Ship"]

    edit --> check
    check --> playtest
    playtest --> inspect
    inspect --> ship
    ship -->|"iterate"| edit
```

---

## Architecture

Vein enforces a strict capability boundary between the pure engine core and platform effects. **9 of 10 library packages declare `caps: []`** — math, ECS, scene trees, inspection, 2D physics, 2D rendering/SVG snapshots, layout UI/auditing, spatial audio/PCM probing, and autonomous playtesting run identically inside tests, headless agent loops, CLIs, and future native/web hosts. Clocks, files, and console output enter only through `vein_app` and runnable applications (`orbit_sim`, `vein_arena`).

```mermaid
flowchart TD
    vein_arena["vein_arena (caps: .Clock, .Fs, .Stdio)"]
    orbit_sim["orbit_sim (caps: .Clock, .Fs, .Stdio)"]
    vein_playtest["vein_playtest (caps: [])"]
    vein_app["vein_app (caps: .Clock, .Fs, .Stdio)"]
    vein_inspect["vein_inspect (caps: [])"]
    vein_physics["vein_physics (caps: [])"]
    vein_render["vein_render (caps: [])"]
    vein_ui["vein_ui (caps: [])"]
    vein_audio["vein_audio (caps: [])"]
    vein_scene["vein_scene (caps: [])"]
    vein_ecs["vein_ecs (caps: [])"]
    vein_math["vein_math (caps: [])"]
    blood_std["Blood std (SlotMap, SoA, Tape, f32)"]

    vein_arena --> vein_app
    vein_arena --> vein_playtest
    vein_arena --> vein_audio
    orbit_sim --> vein_app
    orbit_sim --> vein_inspect

    vein_playtest --> vein_physics
    vein_playtest --> vein_render
    vein_playtest --> vein_ui
    vein_playtest --> vein_inspect

    vein_app --> vein_scene
    vein_inspect --> vein_scene
    vein_scene --> vein_ecs
    vein_scene --> vein_math
    vein_physics --> vein_ecs
    vein_physics --> vein_math
    vein_render --> vein_ecs
    vein_render --> vein_math
    vein_ui --> vein_ecs
    vein_ui --> vein_math
    vein_audio --> vein_math
    vein_ecs --> blood_std
    vein_math --> blood_std
```

---

## Packages

Every package declares its version (`1.0.0`) and explicit capability budget in `package.blood`. **9 of 10 library packages are strictly `caps: []`.**

| Package | Path | Capability Budget | Purpose |
|---|---|---|---|
| `vein_math` | `pkg/vein_math` | `caps: []` | 2D/3D vectors, quaternions, matrices, transforms, and `@derive(Copy, std.SoA)` batch motion (`BodyState2D`) |
| `vein_ecs` | `pkg/vein_ecs` | `caps: []` | Generational `std.SlotMap` entities, summary-tick component columns, `ChildOf` hierarchies, `forbid_pair` / `validate_component_set` guardrails, bottom-up `OnReady`, DAG scheduler (`chain_weak`), and `WorldCheckpoint` / `World.rollback_to` |
| `vein_scene` | `pkg/vein_scene` | `caps: []` | Composable scene trees that wake up bottom-up (`OnReady`) and propagate child transforms |
| `vein_inspect` | `pkg/vein_inspect` | `caps: []` | Pure JSON-RPC 2.0 introspection (`dispatch_json`, `world_summary`, `list_entities`, `inspect_schedule`, `validate_invariants`, `tools/list`) for AI agents, CLIs, and remote tooling |
| `vein_physics` | `pkg/vein_physics` | `caps: []` | `@derive(Copy, std.SoA)` `RigidBody2D` physics, `SpatialHash2D` broadphase, circle/AABB narrowphase, sorted contact logs, impulse resolution, and typed `raycast_2d` |
| `vein_render` | `pkg/vein_render` | `caps: []` | `Camera2D` projection and culling, deterministic z-sorted `DrawList`, `render_headless` (`frame_hash`, draw stats), and `render_svg` (`SvgSnapshotBackend`) with `data-entity` / `data-layer` metadata |
| `vein_ui` | `pkg/vein_ui` | `caps: []` | Zero-RC `std.SlotMap<UiNode>` flex layout (`Row`/`Column`, padding, gap, `flex_grow`), deepest-match `hit_test`, and automated `audit_layout` (`Offscreen`, `Clipped`, `Overlap`, `ZeroSize`) with JSON export |
| `vein_audio` | `pkg/vein_audio` | `caps: []` | Sample-stepped `@derive(Copy, std.SoA)` voice bank, `AudioMixer` bus controls (`Master`, `Sfx`, `Music`, `Ui`), 2D spatial pan/attenuation, and deterministic `PcmProbe` (`render_samples`) |
| `vein_playtest` | `pkg/vein_playtest` | `caps: []` | Pure autonomous playtesting harness with tick-indexed `PlaytestAction`, typed `PlaytestExpect` checks, and JSON-RPC 2.0 `PlaytestReport` output (`evaluate_scenario`, `to_json`) |
| `vein_app` | `pkg/vein_app` | `caps: [.Clock, .Fs, .Stdio]` | App lifecycle, plugins, game states, `InputState`, `HeadlessRenderer`, live-reloadable asset entities (`AssetEntityRegistry`), and swappable `Clock.Test` / `MemFs` services |
| `vein_arena` | `examples/vein_arena` | `caps: [.Clock, .Fs, .Stdio]` | Flagship v1.0.0 120-tick arena showcase uniting all 10 library packages: ECS, guardrails, rollback, physics, raycasting, spatial audio PCM probe, UI layout audit, SVG snapshot, `vein_playtest`, and `vein_inspect` |
| `orbit_sim` | `examples/orbit_sim` | `caps: [.Clock, .Fs, .Stdio]` | Orbital simulation showcase combining `ChildOf` hierarchies, 96 `@derive(std.SoA)` asteroids, invariant checks, checkpoint/rollback undo, and live JSON-RPC 2.0 `vein_inspect` output |

---

## Quickstart

Install [Blood `0.0.28`](https://github.com/anomalyco/blood), clone Vein, and run from the workspace root:

```sh
git clone https://github.com/someh2705/Vein.git
cd Vein

# Type-check the full 12-member workspace
blood check

# Run unit and std.Tape property-based tests (reusing unchanged results automatically)
blood test

# Run the flagship v1.0.0 arena showcase (exercises all 10 library packages)
blood run vein_arena.main

# Run the orbital hierarchy, SoA asteroid belt, undo, and JSON-RPC inspection showcase
blood run orbit_sim.main
```

To explore the interactive, zero-CDN promotional showcase offline (with live canvas simulation, JSON-RPC 2.0 playground, and 10-package explorer), open [`site/index.html`](site/index.html) directly in your browser:

```sh
# macOS
open site/index.html

# Linux
xdg-open site/index.html
```

> [!TIP]
> Vein keeps its build cache out of your repo (`~/.cache/blood`). Try `blood test --seed 42` to explore randomized scenarios with `std.Tape`, or `blood test --engine native` to verify native execution across the headless stack.

### Sample Output (`blood run orbit_sim.main`)

```text
=== Vein orbit_sim v1.0.0 (DefaultPlugins, 60Hz FixedUpdate) ===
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

Fast feedback turns autonomous edit-test-verify cycles from minutes into seconds. Measured across the **full 12-member v1.0.0 workspace** with `./scripts/bench_incremental.sh` in a clean, isolated copy:

| Scenario | Command | Time | Notes |
|---|---|---|---|
| Cold `blood check` | `blood check` | **1.310s** (1310 ms) | Clean isolated cache & store |
| 1-line edit incremental `blood check` | `blood check` | **0.202s** (202 ms) | After 1-line body edit in `Vec4.truncate` (**6.5× faster**) |
| Full `blood test` | `blood test` | **8.872s** (8872 ms) | `passed=141/141` (`executed=141`, `cached=0`, `skipped=0`) |
| 1-line edit incremental `blood test` | `blood test` | **1.953s** (1953 ms) | `passed=141/141` (`executed=24`, `cached=117` — **83% reused**) |

_Measured on `blood 0.0.28 (#de7e0ab5, store vintage #b6a0044a)` (`INTEL(R) XEON(R) PLATINUM 8581C CPU @ 2.10GHz`, x86\_64). Reproduce anytime with `./scripts/bench_incremental.sh`._

---

## Roadmap

- **v1.0.0 — Core Shipped** _(current)_
  - All 10 library packages (`vein_math`, `vein_ecs`, `vein_scene`, `vein_app`, `vein_inspect`, `vein_physics`, `vein_render`, `vein_ui`, `vein_audio`, `vein_playtest`) at unified `1.0.0` with **9/10 strictly `caps: []`**
  - Two runnable showcases: flagship 10-package `vein_arena` and orbital `orbit_sim`
  - Zero-CDN interactive promotional site (`site/index.html`)
  - First-principles [Evaluation Panel](docs/EVALUATION_PANEL.md), updated [Vision](docs/AGENDA.md), and [Changelog](CHANGELOG.md)
- **Post-1.0 (v1.1+) — Outer-Edge Adapters & Autonomous Workflows**
  - Native GPU rendering & windowing adapters powered by Blood `pkg/gpu` and `pkg/ui`, kept strictly outside the `caps: []` core
  - Live OS audio output backend fed by `vein_audio` mixers
  - WebAssembly (`wasm`) web exports for instant shareable builds
  - File-watch hot-reload bridges feeding `AssetEntityRegistry` and richer multi-scenario `vein_playtest` replay/regression loops

---

## Disclaimer & License

Vein `v1.0.0` targets **Blood `0.0.28` (pre-alpha)**. While Vein's pure-core API contracts are now unified for v1.0.0, upstream compiler changes in pre-alpha Blood may require adjustments before Blood reaches 1.0. Do not use Blood's unaudited cryptography or TLS in production systems.

Released under the [MIT License](LICENSE).
