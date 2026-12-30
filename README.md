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

[Why Vein?](#why-vein-why-blood) · [Bevy 0.20 → Vein 0.1](#bevy-020--vein-01-keep-the-breakthroughs-drop-the-debt) · [Architecture](#architecture) · [Packages](#packages) · [Quickstart](#quickstart) · [Benchmarks](#incremental-build-speed) · [Agenda](docs/AGENDA.md) · [Roadmap](#roadmap)

</div>

---

Just as veins carry blood, **Vein** is a clean, modular game-engine circulatory system built natively for [Blood](https://github.com/anomalyco/blood) (`v0.0.28`). It distills the hard-won architectural breakthroughs of Bevy through `0.20` into a small, pure, effect-typed core — without carrying years of legacy bundle bloat, proc-macro compile walls, or untestable global state.

> [!NOTE]
> **Status:** Vein is at **v0.1** and targets **Blood `0.0.28` (early pre-alpha)**. Blood is evolving rapidly without backward compatibility guarantees before 1.0, and Vein v0.1 intentionally focuses on rock-solid core foundations (math, ECS, app lifecycle, scene hierarchies, and a runnable headless simulation) before adding GPU rendering and native UI in v0.2.

---

## Why Vein? Why Blood?

Game programming is an iteration loop. When a one-line gameplay tweak triggers a multi-second (or multi-minute) recompile, creativity stalls. Blood removes the friction that normally comes with systems-level game engines:

- **Sub-second incremental checks & smart test skipping.** `blood check` reuses prior analysis and `blood test` skips tests whose inputs cannot have changed. Game iteration should feel like scripting, not coffee breaks.
- **First-class SoA via `@derive(std.SoA)`.** Cache-friendly Structure-of-Arrays column layouts generated directly by the compiler with zero manual boilerplate.
- **Lifetime-free ownership & Zero-RC buffers.** Compile-time memory safety with no garbage collector pauses and no Rust lifetime annotations threading through your queries and resources.
- **Typed effects (`needs` / `fails` / `provide`).** Side effects are explicit in function signatures. Swap `Clock.Live` for `Clock.Fixed` and `Fs` for `MemFs` to run deterministic, headless game simulations in unit tests.
- **Built-in property-based testing (`std.Tape`).** Generate random entity graphs, schedules, and transform chains — and automatically shrink failing cases down to minimal reproducible inputs.
- **Generational handles (`std.SlotMap<T>`).** O(1), ABA-safe entity and asset IDs straight from the standard library.

---

## Bevy 0.20 → Vein 0.1: Keep the Breakthroughs, Drop the Debt

Bevy took years of iteration from `0.1` to `0.20` to discover its cleanest patterns. Starting fresh in Blood lets Vein adopt the winning ideas on day one and leave the transitional layers behind.

| Area | Bevy 0.20 Lineage | Vein 0.1 Design | What We Dropped |
|---|---|---|---|
| Component spawning | **Required Components** | Declarative required-component dependency edges with recursive transitive resolution | Legacy `Bundle` bloat and deeply nested tuple macros |
| Entity hierarchies | **First-Class Relationships** | Bidirectional `ChildOf` / `Children` relations with cycle protection and preorder/postorder walks | Special-cased parent/child plumbing bolted onto `World` |
| Reactivity & events | **Observers, `OnReady`, Messages** | Immediate lifecycle triggers (including bottom-up `OnReady`) separated from double-buffered frame `MessageQueue<T>` streams | Conflated event channels where order and lifetime were ambiguous |
| Change detection | **Per-Column Summary Ticks** | Column-level `summary_tick` enables O(1) skip for unchanged component columns before scanning rows | Per-entity scanning across untouched archetypes/columns |
| System ordering | **Weak Ordering (`chain_weak`)** | Keeps ordering edges only where systems have real data conflicts (including transitive, exclusive, and command conflicts) | Over-constrained hard chains that serialize unrelated systems |
| Ordering verification | **Schedule Randomization** | Deterministic `shuffle_seed` topological tie-breaking and ambiguity detection | Hidden frame-order bugs masked by stable insertion order |
| Entity teardown | **Bulk Despawning** | First-class `despawn_batch` in both `World` and deferred command buffers | Repeated single-entity bookkeeping during mass cleanup |
| Pointer input | **Flat Pointer Events** | Minimal flat events: `PointerPress`, `PointerRelease`, `PointerMove` | Nested, over-engineered pointer event wrappers |
| Runtime services | **Explicit State & Testing** | Pure effect-typed App, Time, and Assets (`caps: []` core; `Clock`, `Fs`, `Stdio` injected at the boundary) | Global mutable singletons and untestable ambient I/O |
| Metaprogramming | **Derives & Query Types** | Native Blood generics and built-in `@derive` (e.g. `@derive(std.SoA)`) | Heavy proc-macro compile walls and slow syn/quote rebuilds |

For the deeper rationale behind each trade-off, see the [Architectural Manifesto (`docs/AGENDA.md`)](docs/AGENDA.md).

---

## Architecture

Vein enforces a strict dependency direction and capability boundary. Core simulation packages stay completely pure (`caps: []`); platform effects enter only at `vein_app` and executable leaves.

```mermaid
flowchart TD
    orbit_sim["orbit_sim (caps: .Clock, .Fs, .Stdio)"]
    vein_scene["vein_scene (caps: [])"]
    vein_app["vein_app (caps: .Clock, .Fs, .Stdio)"]
    vein_ecs["vein_ecs (caps: [])"]
    vein_math["vein_math (caps: [])"]
    blood_std["Blood std (std.SlotMap, std.SoA, std.Tape, std.f32)"]

    orbit_sim --> vein_scene
    orbit_sim --> vein_app
    orbit_sim --> vein_ecs
    orbit_sim --> vein_math
    vein_scene --> vein_ecs
    vein_scene --> vein_math
    vein_app --> vein_scene
    vein_app --> vein_ecs
    vein_app --> vein_math
    vein_ecs --> blood_std
    vein_math --> blood_std
```

---

## Packages

| Package | Path | Capability Budget | Role |
|---|---|---|---|
| `vein_math` | `pkg/vein_math` | `caps: []` (pure) | 2D/3D vectors, quaternions, matrices, `Transform` / `GlobalTransform`, and `@derive(std.SoA)` motion types |
| `vein_ecs` | `pkg/vein_ecs` | `caps: []` (pure) | Generational `Entity` handles, summary-tick columns, `ChildOf`/`Children` relations, required components, observers/`OnReady`, double-buffered messages, `CommandBuffer`, `despawn_batch`, `chain_weak`, and `shuffle_seed` scheduling |
| `vein_app` | `pkg/vein_app` | `caps: [.Clock, .Fs, .Stdio]` | App lifecycle, plugins, state machine, flat pointer input (`PointerPress`, `PointerRelease`, `PointerMove`), assets, and effect-typed services |
| `vein_scene` | `pkg/vein_scene` | `caps: []` (pure) | Declarative, composable scene hierarchies with bottom-up `OnReady` triggers and transform propagation |
| `orbit_sim` | `examples/orbit_sim` | `caps: [.Clock, .Fs, .Stdio]` | Runnable v0.1 showcase combining orbital hierarchies, SoA updates, `FixedUpdate`, `OnReady`, and ASCII rendering |

---

## Quickstart

Install [Blood `0.0.28`](https://github.com/anomalyco/blood), clone Vein, and run from the workspace root:

```sh
git clone https://github.com/someh2705/Vein.git
cd Vein

# Type-check and incrementally verify the whole workspace
blood check

# Run unit and property-based tests (with smart verdict caching)
blood test

# Run the orbital hierarchy showcase
blood run orbit_sim.main
```

> [!TIP]
> Vein uses Blood's external cache (`~/.cache/blood`), keeping the repository clean. Use `blood test --seed 42` to explore deterministic schedules and property-based inputs, and `blood test --engine native` to verify host-effect tests (`Clock.Test`, `MemFs`, `Stdio.Capture`) natively.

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
```

---

## Incremental Build Speed

Blood's incremental compiler and test verdict cache are central to Vein's workflow. Measured via `./scripts/bench_incremental.sh` on this workspace (in an isolated temp copy, cache, and store):

| Scenario | Command | Time | Notes |
|---|---|---|---|
| Cold `blood check` | `blood check` | **0.870s** (870 ms) | Clean isolated cache & store |
| 1-line edit incremental `blood check` | `blood check` | **0.216s** (216 ms) | After 1-line body edit in `Vec4.truncate` |
| Full `blood test` | `blood test` | **4.143s** (4143 ms) | `passed=58/58` (`executed=58`, `cached=0`, `skipped=0`) |
| 1-line edit incremental `blood test` | `blood test` | **1.392s** (1392 ms) | `passed=58/58` (`executed=11`, `cached=47` — **81% reused**) |

_Measured on `blood 0.0.28 (#de7e0ab5, store vintage #b6a0044a)` (`INTEL(R) XEON(R) PLATINUM 8581C CPU @ 2.10GHz`, x86\_64). Reproduce anytime with `./scripts/bench_incremental.sh`._

---

## Roadmap

- **v0.1 — Pure Core Foundation** _(current)_
  - `vein_math`: 2D/3D math, transforms, `@derive(std.SoA)` batch motion types
  - `vein_ecs`: generational entities, summary change ticks, `ChildOf`/`Children`, required components, observers + bottom-up `OnReady`, double-buffered messages, `despawn_batch`, `chain_weak`, `shuffle_seed`
  - `vein_app`: plugin lifecycle, states, flat pointer events, effect-typed time/assets/I/O
  - `vein_scene`: composable scene trees and `orbit_sim` ASCII showcase
- **v0.2 — GPU Rendering & Native UI**
  - GPU/WESL rendering pipeline built on Blood's `pkg/gpu`
  - Native windowing, layout, and tooling UI built on Blood's `pkg/ui`
  - Render-graph extraction reading pure ECS state without breaking `caps: []` in simulation packages
- **v0.3 — Audio, Physics, Hot-Reload & Inspector**
  - Spatial audio built on Blood's `pkg/audio`
  - Modular 2D/3D physics integration operating directly on SoA columns
  - Hot-reloadable scene assets over effect-typed `Fs`
  - Live entity, relationship, and schedule inspector UI

---

## Disclaimer & License

Vein is an experimental v0.1 project targeting **Blood `0.0.28` (pre-alpha)**. Expect breaking API changes as both Blood and Vein mature toward 1.0. Do not use Blood's unaudited cryptography or TLS, or Vein v0.1, in production systems.

Released under the [MIT License](LICENSE).
