# Vein Architectural Manifesto & Agenda

> **Core thesis:** A modern systems game engine should feel as fast to iterate on as a scripting language, as explicit about side effects as a pure functional core, and as predictable in memory layout as a C data-oriented simulation.

This document captures the architectural reasoning behind **Vein** (`v0.1`), why it is built natively on **Blood `0.0.28`**, which lessons from Bevy `0.1–0.20` it adopts or deliberately leaves behind, and what gates future milestones.

---

## 1. The Compile-Time Tax Problem

Modern ECS game engines proved that data-oriented design, modular plugins, and ergonomic APIs can coexist. Yet in practice, many Rust-based game engines impose a steep **compile-time tax** during everyday iteration:

- **Proc-macro expansion walls:** Every derive, system-set marker, and query helper expands syntax trees at compile time, inflating both cold builds and incremental rebuilds.
- **Monolithic re-linking:** Even small gameplay edits frequently cascade through deep generic instantiations and heavy engine dependency graphs.
- **Slow feedback loops for testing:** When every test must link against heavy runtime state or ambient I/O, teams write fewer deterministic simulation tests and rely more on manual playtesting.

Game development is disproportionately sensitive to iteration latency. Changing a damping constant, tweaking a hierarchy rule, or adjusting a schedule edge should cost **milliseconds**, not a coffee break.

Blood addresses this at the toolchain level:
- `blood check` performs fine-grained incremental checking.
- `blood test` tracks dependencies and skips tests whose results cannot have changed.
- First-party capabilities and generics avoid proc-macro sprawl while keeping runtime code native and fast.

Vein's architecture is designed to **preserve** that advantage as the engine grows: pure, narrowly scoped packages (`caps: []`), small dependency fan-in, and zero premature mega-crates.

---

## 2. Design Principles

### 2.1 Data-Oriented by Default
Simulation state belongs in contiguous, cache-friendly memory — not scattered pointer graphs. Vein models component columns densely, uses generational handles instead of raw pointers, and relies on compiler-generated Structure-of-Arrays layouts (`@derive(std.SoA)`) where tight numeric loops matter.

### 2.2 Zero-Debt Bevy 0.20 Distillation
We have the benefit of hindsight. Rather than cloning Bevy's entire historical surface area, Vein starts directly at the distilled conceptual model Bevy converged on by `0.20`: required components, first-class relationships, clear separation between observers and buffered messages, per-column summary ticks, weak ordering edges, schedule randomization, bulk despawning, and flat pointer events.

### 2.3 Pure, Effect-Typed Core
Simulation code should not reach into global clocks, random seeds, or the file system behind the caller's back. In Vein:
- `vein_math`, `vein_ecs`, and `vein_scene` carry **`caps: []`** — they are mathematically pure at the package boundary.
- `vein_app` and executable leaves carry **`caps: [.Clock, .Fs, .Stdio]`** and wire concrete implementations at the root via `provide`.

This makes capability creep a compile-time error rather than a code-review hope.

### 2.4 Hermetic, Deterministic Testing
Every core subsystem must run headless, deterministically, and without sleeps or flaky host state:
- Replace live time with fixed time (`Clock.Live` → `Clock.Fixed`).
- Replace host disk access with in-memory storage (`Fs` → `MemFs`).
- Replace hand-picked edge cases with property-based tests (`std.Tape`) that automatically shrink failures.
- Stress-test system graphs with deterministic `shuffle_seed` ordering rather than assuming insertion order is stable.

### 2.5 No Premature Rendering Monolith
Rendering pipelines, windowing backends, and shader toolchains are the fastest way to bloat compile times and couple simulation logic to platform quirks. Vein v0.1 proves out the **math, ECS, scheduling, scene, and app loop** first using a headless-friendly simulation and an ASCII renderer (`orbit_sim`). GPU/WESL rendering and native UI arrive in v0.2 as separate packages layered cleanly on top.

---

## 3. What We Left Behind from Bevy 0.1–0.19

Starting clean is only valuable if you are disciplined about what you **do not** rebuild.

| Legacy Pattern | Why We Left It Behind | Vein Replacement |
|---|---|---|
| **`Bundle` boilerplate & nested tuple spawns** | Deep tuple ergonomics produced verbose compiler errors and duplicated implicit component invariants across call sites. | **Required Components** declared once as transitive dependency edges (with cycle protection). |
| **Special-cased hierarchy plumbing (`Parent` / `Children` magic)** | Treating scene trees as an engine exception blocked general entity relationship patterns and complicated lifecycle hooks. | **First-Class Relationships** (`ChildOf` / `Children`) maintained bidirectionally with safe ancestor/descendant traversals. |
| **Unified/ambiguous event channels** | Mixing immediate reactive hooks with polled frame streams caused subtle one-frame misses and unclear ordering semantics. | Immediate **Observers** (including bottom-up `OnReady`) vs. double-buffered frame **Messages** (`MessageQueue<T>`). |
| **Always-scanning change filters** | Iterating rows just to discover nothing mutated wastes cache bandwidth on mostly-static worlds. | **Per-column `summary_tick`** for O(1) skips of unchanged columns. |
| **Rigid over-constrained `.chain()` everywhere** | Hard edges serialize independent systems purely because they appeared next to each other in setup code. | **`chain_weak`** keeps ordering edges only on real data conflicts (including transitive, exclusive, and command conflicts). |
| **Insertion-order luck in schedules** | Unspecified parallel ties often look deterministic until an unrelated plugin shifts registration order. | **`shuffle_seed`** randomization + explicit ambiguity reporting expose latent ordering bugs early. |
| **Repeated single-entity despawn overhead** | Clearing thousands of entities one by one wastes bookkeeping and fragments command application. | First-class **`despawn_batch`** operations across `World` and `CommandBuffer`. |
| **Deeply nested pointer event wrappers** | High-ceremony input enums slowed down simple games and tooling without helping early architecture. | Flat **`PointerPress`**, **`PointerRelease`**, **`PointerMove`** events. |
| **Global mutable services / ambient I/O** | Reading system clocks or disk directly inside systems breaks determinism and headless testability. | Explicit Blood **typed effects** (`needs` / `fails` / `provide`) injected at app/test roots. |
| **Proc-macro heavy APIs** | Massive compile-time AST rewrites erode the fast iteration loop we want most. | Static generics and built-in compiler derives. |

---

## 4. Mapping Blood Features to Engine Subsystems

Vein does not try to imitate Rust idioms inside Blood. Each core Blood language feature maps directly to a concrete engine responsibility:

| Blood Feature | Vein Subsystem | Architectural Payoff |
|---|---|---|
| **`@derive(std.SoA)`** | `vein_math` (`Transform2D`, `Velocity2D`, `BodyState2D`), future physics & particles | Zero-boilerplate Structure-of-Arrays column layout and disjoint mutable views for cache-local batch updates. |
| **`std.SlotMap<T>`** | `vein_ecs` (`Entity`, `EntityAllocator`), `vein_app` (asset handles) | O(1) allocation/free with generational tags preventing ABA bugs and stale-entity aliasing without GC. |
| **Lifetime-free ownership & Zero-RC buffers** | `vein_ecs` (`ComponentColumn<T>`, `MessageQueue<T>`, `CommandBuffer`), `vein_scene` | Contiguous owned buffers passed by borrow or `mut` view with no reference-counting churn and no lifetime annotations polluting API signatures. |
| **Typed effects (`needs` / `fails` / `provide`)** | `vein_app` (Time, Assets, Fs, Stdio) & package `caps` budgets | Pure simulation core (`caps: []`), explicit failure paths, and drop-in test doubles (`Clock.Fixed`, `MemFs`). |
| **Property-based testing (`std.Tape`)** | `vein_math` & `vein_ecs` test suites | Automated fuzzing and shrinking for quaternion math, SoA/AoS parity, ABA safety, hierarchy acyclicity, and schedule conflict invariants across random seeds. |
| **Incremental compiler & verdict cache** | Whole workspace (`blood check`, `blood test`) | Fast edit-check-test loops that keep design exploration cheap as packages multiply. |

---

## 5. Contribution Agenda & Milestone Criteria

Contributions should preserve Vein's core invariants: keep packages small, keep `caps` honest, prefer pure logic over ambient state, and pair every structural invariant with a deterministic or property-based test.

### v0.2 Exit Criteria — GPU Rendering & Native UI
1. **Rendering package (`vein_render`)** built on Blood's `pkg/gpu` and WESL shaders, keeping `vein_math`, `vein_ecs`, and `vein_scene` at `caps: []`.
2. **One-way extraction boundary** mirroring world state (transforms, hierarchy, camera, renderables) into GPU buffers without leaking GPU handles into gameplay simulation types.
3. **Native window & UI integration (`vein_ui`)** built on Blood's `pkg/ui`, dispatching flat pointer events (`PointerPress`, `PointerRelease`, `PointerMove`) into `vein_app`.
4. **Visual + headless verification:** core rendering extraction logic remains unit-testable without requiring a live GPU context; at least one runnable interactive example replaces ASCII-only output.
5. **Incremental build discipline:** a one-line gameplay edit outside `vein_render` must still check and test cleanly without forcing shader or windowing rebuilds.

### v0.3 Exit Criteria — Audio, Physics, Hot-Reload & Inspector
1. **Spatial audio (`vein_audio`)** layered on Blood's `pkg/audio`, driven by `GlobalTransform` and explicit capability boundaries.
2. **SoA physics module (`vein_physics`)** operating directly on `@derive(std.SoA)` component storage with deterministic fixed-timestep stepping (`FixedUpdate`) verified via `std.Tape`.
3. **Hot-reloadable scenes & assets** built over effect-typed `Fs` so reload logic is testable in memory using `MemFs` before touching OS file watchers.
4. **Runtime inspector** built with `vein_ui` exposing live `Entity` generations, `ChildOf`/`Children` graphs, column `summary_tick` freshness, and `Schedule` conflict/ambiguity views.
5. **Tracked benchmarks:** reproducible incremental `blood check`, `blood test`, and ECS throughput numbers recorded via `scripts/` on every major milestone.

---

*Vein v0.1 is an active exploration targeting Blood `0.0.28` (pre-alpha). Treat APIs as provisional until Blood approaches 1.0.*
