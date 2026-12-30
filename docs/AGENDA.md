# The Vein Vision: Built for Autonomous Game Creation

> **Core belief:** The future of game creation pairs human imagination with autonomous AI coding agents. Vein is designed from day one to maximize Blood's strengths when agents build, playtest, inspect, audit, and refine games — delivering faster iteration, smoother gameplay, and safer, more polished worlds for everyone.

This manifesto outlines **Vein v1.0.0**'s six agent-native pillars, explains why **Blood `0.0.28`** makes them effortless by design, documents the `9/10` pure-core (`caps: []`) package boundary, records shipped v1.0.0 milestones alongside the [Evaluation Panel](EVALUATION_PANEL.md), and charts Post-1.0 (`v1.1+`) outer-edge adapters.

> See also: [README](../README.md) · [Evaluation Panel](EVALUATION_PANEL.md) · [Changelog](../CHANGELOG.md) · [Promotional Site](../site/index.html)

---

## 1. Six Pillars of Autonomous Game Creation

When an AI coding agent and a human creator share the same fast, deterministic feedback loop, every iteration moves faster and lands cleaner:

### 1. 200 ms Agent Feedback Loop
AI coding agents edit gameplay logic and receive compile-time truth in `0.202s` with `83%` of tests cached automatically (v0.1 baseline; v1.0.0 full-workspace refresh pending via `scripts/bench_incremental.sh`). Tighter feedback means more experiments, fewer wasted steps, and better-feeling games.
> *Powered by:* `blood check` & `blood test`

### 2. Headless Autonomous Playtesting (`vein_playtest`)
Agents boot the full game, script tick-indexed inputs and typed expectations, swap clocks and filesystems in memory, and receive **JSON-RPC 2.0** `PlaytestReport` diagnostics (`"method":"vein/playtest_report"`) with zero GUI window or manual clicking.
> *Powered by:* `vein_playtest.evaluate_scenario`, `PlaytestScenario`, `PlaytestExpect`, `to_json`, `Clock.Test`, `MemFs`, `InputState`

### 3. Live World, Frame, UI & Audio Vision
Pure `caps: []` introspection gives agents accurate, structured truth across every subsystem in a single call instead of guessing from screenshots or log dumps:
- **World & schedule JSON-RPC 2.0 (`vein_inspect`)**: `dispatch_json` exposes `world_summary`, `list_entities`, `inspect_schedule`, `validate_invariants`, and `tools/list`.
- **SVG frame snapshots (`vein_render`)**: `render_svg` (`SvgSnapshotBackend`) emits standalone `<svg>` tagged with `data-entity` and `data-layer`, paired with `render_headless` (`frame_hash`, `draw_calls`).
- **Automated layout audit (`vein_ui`)**: `audit_layout` flags `Offscreen`, `Clipped`, `Overlap`, and `ZeroSize` with exact overflow pixels and JSON export (`audit_to_json`).
- **Deterministic PCM probe (`vein_audio`)**: `render_samples` outputs `peak_amplitude`, `rms`, `clipped_count`, `silent`, and `hash`.

### 4. Safe Autonomous Experimentation & Instant Undo
Agents (and creators) can try speculative world changes and snap cleanly back if anything breaks — zero residual state (`structural_complete=true`). Bold ideas become cheap to explore when rollback is a single built-in operation.
> *Powered by:* `WorldCheckpoint`, `World.rollback_to`

### 5. Automatic Guardrails Against Hallucinated Bugs
Contradictory component combinations, hierarchy cycles, overlapping UI panels, degenerate physics rays, and half-loaded assets are caught automatically before players ever hit them. Structural rules turn subtle mistakes into immediate, clear feedback.
> *Powered by:* `forbid_pair`, `validate_component_set`, `ChildOf`, bottom-up `OnReady`, `PhysicsError`, `audit_layout`, `std.Tape`

### 6. Zero-Boilerplate Smooth Performance
Agents write clean, straightforward Blood structs with no lifetime gymnastics and get garbage-collector-free native and WebAssembly performance across ECS, physics, UI, and audio.
> *Powered by:* `@derive(Copy, std.SoA)` (`BodyState2D`, `RigidBody2D`, `Voice`), Zero-RC, `std.SlotMap<T>` (`Entity`, `UiNode`)

---

## 2. Why Blood Unlocks Agent-Native Game Development

Great autonomous workflows need three things at once: **instant verification**, **explicit side effects**, and **native runtime speed**. Blood provides all three out of the box:

| Blood Strength | How Vein v1.0.0 Uses It | Why It Matters |
|---|---|---|
| **Incremental checking & cached tests** | `0.202s` 1-line incremental `blood check`; `1.392s` incremental `blood test` with **83%** reused (v0.1 baseline) | Keeps autonomous edit-verify cycles snappy as worlds grow |
| **Explicit capability boundaries (`caps`)** | **9 of 10** library packages declare `caps: []`; I/O enters only through `Clock`, `Fs`, and `Stdio` at `vein_app` and runnable apps | Lets agents swap real time and disk for `Clock.Test`, `MemFs`, `HeadlessRenderer`, `SvgSnapshotBackend`, and `PcmProbe` |
| **Generational handles (`std.SlotMap<T>`)** | Safe, O(1) entity, asset, and flat UI node identifiers in `vein_ecs`, `vein_app`, and `vein_ui` | Eliminates stale-reference crashes, ghost entities, and recursive pointer trees |
| **`@derive(Copy, std.SoA)` & Zero-RC buffers** | Disjoint column loops in `vein_math`, `vein_physics` (`RigidBody2D`), and `vein_audio` (`Voice`) with no GC or RC churn | Smooth, predictable frame pacing with simple, readable code |
| **Built-in property-based testing (`std.Tape`)** | Generates randomized entity graphs, physics contacts, rays, camera projections, UI layouts, spatial gains, and playtest reports | Catches edge cases that scripted happy-path tests miss |
| **Native & WebAssembly compilation** | Direct ahead-of-time builds with minimal runtime overhead | Fast launches and compact deliverables across platforms |

---

## 3. Pure Core Packages (`9/10` Strictly `caps: []`)

Vein keeps its package graph modular and its capability budgets honest so every core subsystem runs cleanly without a window, GPU, or file system:

- **Pure core (`caps: []` — 9 library packages):**
  - `vein_math` — 2D/3D math, transforms, and `@derive(Copy, std.SoA)` batch motion types (`BodyState2D`).
  - `vein_ecs` — safe entity handles, summary-tick component storage, `ChildOf` hierarchies, `forbid_pair` / `validate_component_set` guardrails, bottom-up `OnReady`, DAG scheduling (`chain_weak`), and `WorldCheckpoint` / `World.rollback_to`.
  - `vein_scene` — composable scene trees with bottom-up wake-up and transform propagation.
  - `vein_inspect` — pure JSON-RPC 2.0 introspection (`dispatch_json`, `world_summary`, `list_entities`, `inspect_schedule`, `validate_invariants`, `tools/list`).
  - `vein_physics` — SoA `RigidBody2D` stepping, `SpatialHash2D` broadphase, circle/AABB narrowphase, sorted contact logs, impulse bounce, and typed `raycast_2d`.
  - `vein_render` — `Camera2D` projection/culling, z-sorted `DrawList`, `render_headless` (`frame_hash`), and `render_svg` (`SvgSnapshotBackend`) with `data-entity` / `data-layer`.
  - `vein_ui` — Zero-RC `std.SlotMap<UiNode>` flex layout (`Row`/`Column`, padding, gap, `flex_grow`), deepest-match `hit_test`, and `audit_layout` with JSON export.
  - `vein_audio` — sample-stepped SoA `Voice` bank, `AudioMixer` bus controls, 2D spatial pan/attenuation, and deterministic `PcmProbe` (`render_samples`).
  - `vein_playtest` — tick-indexed `PlaytestAction` scripts, typed `PlaytestExpect` assertions, and JSON-RPC 2.0 `PlaytestReport` evaluation (`evaluate_scenario`, `to_json`).
- **Platform boundary (`caps: [.Clock, .Fs, .Stdio]`):**
  - `vein_app` — app lifecycle, plugins, game states, `InputState`, `HeadlessRenderer`, live-reloadable asset entities (`AssetEntityRegistry`), and swappable `Clock.Test` / `MemFs` services.
  - `vein_arena` — flagship v1.0.0 120-tick arena showcase uniting all 10 library packages.
  - `orbit_sim` — orbital hierarchy showcase with 96 batch-updated asteroids, `forbid_pair` validation, checkpoint/rollback undo, and live JSON-RPC 2.0 `vein_inspect` output.

Because the simulation, physics, rendering, UI, audio, inspection, and playtest core never touches hidden global state, the exact same game logic runs cleanly in automated agent loops, headless servers, native desktop windows, and WebAssembly.

---

## 4. Milestones

All v1.0.0 core milestones defined by the [Evaluation Panel](EVALUATION_PANEL.md) have **shipped**. Post-1.0 work focuses strictly on outer-edge platform adapters and richer autonomous agent workflows — never bloating the `caps: []` core.

### Shipped in v1.0.0 Core (`v0.1.0` → `v1.0.0`)
- **`v0.1.0` — Pure Core Foundations:** `vein_math`, `vein_ecs`, `vein_scene`, `vein_app`, `orbit_sim`, and `scripts/bench_incremental.sh` (`0.202s` incremental check, `83%` tests cached).
- **`v0.2.0` — Guardrails, Checkpoints & Live Introspection:** `forbid_pair` / `validate_component_set`, `WorldCheckpoint` / `World.rollback_to`, `AssetEntityRegistry`, `vein_inspect` JSON-RPC 2.0 protocol, review hardening, and [Evaluation Panel](EVALUATION_PANEL.md).
- **`v0.5.0` — Pure 2D Physics & Rendering:** `vein_physics` (SoA `RigidBody2D`, `SpatialHash2D`, narrowphase, `raycast_2d`) and `vein_render` (`Camera2D`, sorted `DrawList`, `render_headless`, `render_svg` / `SvgSnapshotBackend`).
- **`v0.8.0` — Pure UI, Audio & Autonomous Playtesting:** `vein_ui` (`SlotMap<UiNode>` flex layout, `hit_test`, `audit_layout`), `vein_audio` (SoA `AudioMixer`, buses, `play_spatial`, `PcmProbe`), and `vein_playtest` (JSON-RPC 2.0 `PlaytestReport` harness).
- **`v1.0.0` — Stable 1.0 Core Release:** flagship 10-package `vein_arena` demo, zero-CDN promotional site (`site/index.html`), unified `1.0.0` package manifests, refreshed documentation, and `CHANGELOG.md`.

### Post-1.0 (`v1.1+`) — Outer-Edge Adapters & Autonomous Workflows
All native I/O adapters remain strictly outside the `caps: []` core:
- **Native GPU rendering & windowing (`pkg/gpu`, `pkg/ui`):** Real-time 2D/3D GPU backends consuming `vein_render`'s sorted `DrawList`, paired with native window/input adapters feeding `InputState` and optional live inspector panels backed directly by `vein_inspect`.
- **Live OS audio backend:** Low-latency host audio drivers consuming `vein_audio`'s sample-stepped `AudioMixer` without altering deterministic `PcmProbe` tests.
- **WebAssembly (`wasm`) web exports:** One-command browser bundles compiling the pure core plus lightweight web canvas/audio shims.
- **Autonomous agent workflow tooling:** File-watch hot-reload bridges into `AssetEntityRegistry`, multi-scenario `vein_playtest` regression suites, deterministic replay diffs, and networked rollback built on `WorldCheckpoint` / `World.rollback_to`.

---

## 5. Guiding Rules for Contributors

1. **Protect the feedback loop:** Keep packages focused so everyday edits check and verify in fractions of a second.
2. **Keep the core pure:** Default simulation, physics, render-list, UI, audio-mix, scene, inspection, and playtest packages to `caps: []`; push clocks, files, audio devices, GPUs, and windows to outer-edge adapters.
3. **Turn bugs into rules:** Enforce invariants (`forbid_pair`, cycle-free `ChildOf`, bottom-up `OnReady`, `audit_layout`, typed `PhysicsError` / `AudioError`) in the engine itself instead of relying on caller discipline.
4. **Make every subsystem inspectable and testable:** Expose structured data (JSON-RPC 2.0, SVG attributes, PCM metrics, layout audit issues) and pair every feature with headless unit tests plus randomized `std.Tape` checks.
5. **Say no to human-only authoring bloat:** Apply the [Evaluation Panel](EVALUATION_PANEL.md) filter before adding features — reject node-graph editors, WYSIWYG-only formats, and hidden global singletons that hurt text diffs or agent autonomy.

---

*Vein v1.0.0 targets Blood `0.0.28` (pre-alpha). Keep outer-edge adapters thin as Blood matures toward 1.0.*
