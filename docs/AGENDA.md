# The Vein Vision: Built for Autonomous Game Creation

> **Core belief:** The future of game creation pairs human imagination with autonomous AI coding agents. Vein is designed from day one to maximize Blood's strengths when agents build, playtest, inspect, audit, and refine games — delivering faster iteration, smoother gameplay, and safer, more polished worlds for everyone.

This manifesto outlines **Vein v2.0.0**'s six agent-native pillars, explains why **Blood `0.0.28`** makes them effortless by design, documents the `26/27` pure-core (`caps: []`) package boundary across Core, 2D, 3D, and Autonomous World Systems, records the shipped **v1.0.0 → v2.0.0** release train alongside the [Evaluation Panel](EVALUATION_PANEL.md), and charts the next open-source horizon (**v2.1+**).

> See also: [README](../README.md) · [Evaluation Panel](EVALUATION_PANEL.md) · [Changelog](../CHANGELOG.md) · [Contributing](../CONTRIBUTING.md) · [Agent Guide](../AGENTS.md) · [Promotional Site](../site/index.html)

---

## 1. Six Pillars of Autonomous Game Creation

When an AI coding agent and a human creator share the same fast, deterministic feedback loop, every iteration moves faster and lands cleaner:

### 1. 200 ms Agent Feedback Loop
AI coding agents edit gameplay logic and receive compile-time truth in `0.192s` with `90.8%` of tests cached automatically (v1.0.0 baseline; full 32-member v2.0.0 refresh runs via `./scripts/bench_incremental.sh`). Tighter feedback means more experiments, fewer wasted steps, and better-feeling games.
> *Powered by:* `blood check`, `blood lint`, & `blood test`

### 2. Headless Autonomous Playtesting (`vein_playtest`)
Agents boot the full game, script tick-indexed inputs and typed expectations, aggregate multi-scenario runs into `PlaytestSuiteReport`, swap clocks and filesystems in memory, and receive **JSON-RPC 2.0** diagnostics (`"method":"vein/playtest_report"`) with zero GUI window or manual clicking.
> *Powered by:* `vein_playtest.evaluate_scenario`, `PlaytestSuiteReport`, `to_json`, `Clock.Test`, `MemFs`, `ActionMap`

### 3. Live World, Frame, 3D, UI, Audio & Telemetry Vision
Pure `caps: []` introspection gives agents accurate, structured truth across every subsystem in a single call instead of guessing from screenshots or log dumps:
- **World, schedule & batch JSON-RPC 2.0 (`vein_inspect`)**: `dispatch_json` and batch dispatch expose `world_summary`, `list_entities`, `inspect_schedule`, `validate_invariants`, `vein/version`, `vein/capabilities`, and `tools/list`.
- **2D/3D SVG frame snapshots (`vein_render`, `vein_render3d`)**: `render_svg` (`SvgSnapshotBackend`) emits standalone `<svg>` tagged with `data-entity` and `data-layer`, paired with `CameraRig2D`, 2D point lighting/visibility fans, and `Camera3D` depth-sorted 3D SVG projection.
- **Automated layout & contrast audit (`vein_ui`)**: `audit_layout` flags `Offscreen`, `Clipped`, `Overlap`, and `ZeroSize` with exact overflow pixels, while `theme.blood` audits WCAG 2.1 contrast across `Base`, `Elevated`, and `Floating` contexts.
- **Deterministic PCM probe & DSP (`vein_audio`)**: `render_samples` outputs `peak_amplitude`, `rms`, `clipped_count`, `silent`, and `hash` across ADSR/filter/delay/soft-clip DSP chains.
- **Domain audits & telemetry**: dialogue reachability/dead-ends (`vein_dialogue`), tilemap connectivity (`vein_tilemap`, `vein_nav`), 3D voxel face culling and air connectivity (`vein_voxel`), missing-key checks (`vein_i18n`), p95 frame-budget and JSON telemetry (`vein_profiler`), and developer console prefix completion (`vein_console`).

### 4. Safe Autonomous Experimentation & Instant Undo
Agents (and creators) can try speculative world changes and snap cleanly back if anything breaks — zero residual state (`structural_complete=true`). Save slots extend durability with FNV-1a checksums and forward `v1 -> v2` migrations.
> *Powered by:* `WorldCheckpoint`, `World.rollback_to`, `SaveSlot`, `decode_save_json`

### 5. Automatic Guardrails Against Hallucinated Bugs
Contradictory component combinations, hierarchy cycles, overlapping UI panels, low-contrast theme pairs, unreachable quests/tiles, degenerate physics rays, and malformed console commands are caught automatically before players ever hit them. Structural rules turn subtle mistakes into immediate, clear feedback.
> *Powered by:* `forbid_pair`, `validate_component_set`, `ChildOf`, bottom-up `OnReady`, `PhysicsError`, `audit_layout`, `audit_theme_contrast`, `std.Tape`

### 6. Zero-Boilerplate Smooth Performance
Agents write clean, straightforward Blood structs with no lifetime gymnastics and get garbage-collector-free native and WebAssembly performance across ECS, 2D/3D physics, voxels, particles, animation, UI, and audio.
> *Powered by:* `@derive(Copy, std.SoA)` (`BodyState2D`, `RigidBody2D`, `RigidBody3D`, `TweenTrack`, `Particle2D`, `Voice`), `SparseSet<T>`, `RingBuffer<T>`, Zero-RC, `std.SlotMap<T>`

---

## 2. Why Blood Unlocks Agent-Native Game Development

Great autonomous workflows need three things at once: **instant verification**, **explicit side effects**, and **native runtime speed**. Blood provides all three out of the box:

| Blood Strength | How Vein v2.0.0 Uses It | Why It Matters |
|---|---|---|
| **Incremental checking & cached tests** | `0.192s` 1-line incremental `blood check`; `1.953s` incremental `blood test` with **90.8%** reused (v1.0.0 baseline) | Keeps autonomous edit-verify cycles snappy as worlds grow to 32 members |
| **Explicit capability boundaries (`caps`)** | **26 of 27** library packages declare `caps: []`; I/O enters only through `Clock`, `Fs`, and `Stdio` at `vein_app` and the 5 showcases | Lets agents swap real time and disk for `Clock.Test`, `MemFs`, `HeadlessRenderer`, `SvgSnapshotBackend`, and `PcmProbe` |
| **Generational handles (`std.SlotMap<T>`)** | Safe, O(1) entity, asset, and flat UI node identifiers in `vein_ecs`, `vein_app`, and `vein_ui` | Eliminates stale-reference crashes, ghost entities, and recursive pointer trees |
| **`@derive(Copy, std.SoA)` & Zero-RC buffers** | Disjoint column loops across `vein_math`, `vein_physics`, `vein_physics3d`, `vein_anim`, `vein_particles`, and `vein_audio` | Smooth, predictable frame pacing with simple, readable code |
| **Built-in property-based testing (`std.Tape`)** | Fuzzes geometry, curves, ECS queries/pools, 2D/3D physics, rays, lighting, UI contrast, steering, terrain, inventory, console, and telemetry | Catches edge cases that scripted happy-path tests miss |
| **Native & WebAssembly compilation** | Direct ahead-of-time builds with minimal runtime overhead | Fast launches and compact deliverables across platforms |

---

## 3. Pure Core Packages (`26/27` Strictly `caps: []`)

Vein keeps its 27-package graph modular and its capability budgets honest so every core subsystem runs cleanly without a window, GPU, or file system:

- **Core Foundation (`caps: []` — 4 packages):** `vein_math` (`geom`, `curves`), `vein_ecs` (`query`, `pool`, `snapshot`, mutual exclusion), `vein_scene` (`serde`, `prefab`), `vein_inspect` (`batch`, `vein/version`, `vein/capabilities`).
- **2D Stack (`caps: []` — 9 packages):** `vein_physics` (`constraints` CCD), `vein_render` (`primitives`, `camera_rig`, `lighting2d`), `vein_ui` (`widgets`, `theme` WCAG contrast), `vein_audio` (`dsp` & SFX presets), `vein_anim`, `vein_tilemap`, `vein_particles`, `vein_nav`, `vein_procgen` (`terrain` & biomes).
- **3D Stack (`caps: []` — 3 packages):** `vein_physics3d`, `vein_render3d`, `vein_voxel`.
- **Autonomous AI & World Systems (`caps: []` — 10 packages):** `vein_ai` (BT + Utility + `steering`), `vein_dialogue`, `vein_save`, `vein_net`, `vein_combat`, `vein_inventory`, `vein_i18n`, `vein_profiler` (`telemetry`), `vein_console`, `vein_playtest` (`suite`).
- **Platform boundary (`caps: [.Clock, .Fs, .Stdio]`):**
  - `vein_app` — lifecycle, plugins, game states, `InputState`, `input_map`, `AssetEntityRegistry`, `HeadlessRenderer`, and swappable `Clock.Test` / `MemFs`.
  - **5 runnable showcases:** `orbit_sim`, `vein_arena`, `dungeon_crawler`, `voxel_scout`, and `quest_world`.

---

## 4. Milestones

The **v2.0.0** 2D/3D pure-core milestone is **shipped** (`27` library packages, `26/27` `caps: []`, `5` showcases, CI running all 5 showcases, zero lint findings / zero advice).

### Shipped in v1.0.0 Core (`v0.1.0` → `v1.0.0`)
- Pure foundations (`vein_math`, `vein_ecs`, `vein_scene`, `vein_app`, `vein_inspect`), guardrails & rollback (`WorldCheckpoint`, `forbid_pair`), 2D physics & SVG render (`vein_physics`, `vein_render`), UI/audio/playtest (`vein_ui`, `vein_audio`, `vein_playtest`), `orbit_sim`, flagship `vein_arena`, zero-CDN `site/`, and [Evaluation Panel](EVALUATION_PANEL.md).

### Shipped in v2.0.0 Pure 2D/3D & World Systems (`v1.1.0` → `v2.0.0`)
- **Open-Source Infra (`v1.1.0`, `v1.38.0`):** `.github/workflows/ci.yml` (executes all 5 showcases), `.github/workflows/pages.yml`, `CONTRIBUTING.md`, `AGENTS.md`, zero lint findings / zero advice.
- **Core Expansion (`v1.3.0`, `v1.6.0`–`v1.7.0`, `v1.15.0`, `v1.22.0`–`v1.23.0`, `v1.27.0`, `v1.33.0`):** `vein_math` `geom` & `curves`, `vein_ecs` `query` & `pool` (`SparseSet<T>`, `RingBuffer<T>`), `vein_scene` JSON `serde` & `prefab` catalog, `vein_inspect` batch RPC, `vein_app` `input_map`.
- **2D Stack Expansion (`v1.2.0`, `v1.4.0`–`v1.5.0`, `v1.8.0`–`v1.13.0`, `v1.26.0`, `v1.36.0`–`v1.37.0`, `v1.40.0`):** `vein_anim`, `vein_tilemap`, `vein_particles`, `vein_nav`, `vein_procgen` + `terrain` biomes, `vein_physics` constraints/CCD, `vein_render` primitives/`CameraRig2D`/`lighting2d`, `vein_audio` DSP, `vein_ui` widgets & WCAG `theme` audit.
- **3D Stack (`v1.20.0`, `v1.21.0`, `v1.31.0`):** `vein_physics3d`, `vein_render3d`, and `vein_voxel`.
- **Autonomous AI & World Systems (`v1.16.0`–`v1.19.0`, `v1.28.0`–`v1.30.0`, `v1.32.0`, `v1.34.0`–`v1.35.0`, `v1.39.0`, `v1.41.0`):** `vein_ai` (+ `steering`), `vein_dialogue`, `vein_save`, `vein_net`, `vein_playtest` suites, `vein_i18n`, `vein_profiler` (+ `telemetry`), `vein_combat`, `vein_inventory`, and `vein_console`.
- **Three New Showcases (`v1.14.0`, `v1.24.0`, `v1.25.0`):** `dungeon_crawler`, `voxel_scout` (3D), and `quest_world` (AI + narrative).

### Next Open-Source Horizon (`v2.1+`) — Outer-Edge Adapters & Collaborative Agents
All native I/O adapters remain strictly outside the `caps: []` core:
- **Native GPU rendering & windowing adapters:** Real-time 2D/3D GPU backends consuming `vein_render` (`DrawList`) and `vein_render3d` (`DrawList3D`), paired with native window/input adapters feeding `InputState` / `ActionMap` and live inspector views backed by `vein_inspect`.
- **Live OS audio backend:** Low-latency host audio drivers consuming `vein_audio`'s sample-stepped `AudioMixer` and DSP pipeline without altering deterministic `PcmProbe` tests.
- **WebAssembly (`wasm`) web exports:** One-command browser bundles compiling the pure 2D/3D core plus lightweight web canvas/audio shims for instant shareable builds.
- **Collaborative agent tooling:** Shared multi-agent sessions coordinating over `vein_inspect` batch JSON-RPC 2.0, `vein_console` commands, `vein_profiler` telemetry snapshots, file-watch hot-reload bridges into `AssetEntityRegistry`, and `vein_net` / `WorldCheckpoint` replay diffs.

---

## 5. Guiding Rules for Contributors

1. **Protect the feedback loop:** Keep packages focused so everyday edits check and verify in fractions of a second.
2. **Keep the core pure:** Default simulation, 2D/3D physics, render-list, UI, audio-mix, AI, world, inspection, and playtest packages to `caps: []`; push clocks, files, audio devices, GPUs, and windows to outer-edge adapters.
3. **Turn bugs into rules:** Enforce invariants (`forbid_pair`, cycle-free `ChildOf`, bottom-up `OnReady`, `audit_layout`, `audit_theme_contrast`, reachability audits, typed errors) in the engine itself instead of relying on caller discipline.
4. **Make every subsystem inspectable and testable:** Expose structured data (JSON-RPC 2.0, SVG attributes, PCM metrics, telemetry JSON, layout/contrast audits) and pair every feature with headless unit tests plus randomized `std.Tape` checks.
5. **Say no to human-only authoring bloat:** Apply the [Evaluation Panel](EVALUATION_PANEL.md) filter before adding features — reject node-graph editors, WYSIWYG-only formats, and hidden global singletons that hurt text diffs or agent autonomy.

---

*Vein v2.0.0 targets Blood `0.0.28` (pre-alpha). Keep outer-edge adapters thin as Blood matures toward 1.0.*
