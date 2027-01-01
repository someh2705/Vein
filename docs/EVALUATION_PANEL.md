# Vein v1.0 Feature Evaluation Panel

> Historical planning document. See [current architecture](architecture.md) for the packages and capabilities in this checkout.

To decide what belongs in **Vein v1.0.0** without inheriting unnecessary bloat, three independent evaluators audited classic game-engine features strictly from first principles — **with zero comparisons to other engines**.

Each feature was classified through a three-way filter:

| Verdict | Meaning |
|---|---|
| **`MUST HAVE v1.0`** | Self-evident, foundational primitive required to ship real small-to-medium games cleanly. |
| **`AGENT SUPERPOWER`** | Pure `caps: []` capability that multiplies autonomous AI coding-agent productivity, verification, and iteration speed. |
| **`REJECT (HUMAN-ONLY)`** | Heavy visual/GUI/authoring baggage that slows iteration, obscures text diffs, or violates capability isolation. |

---

## Evaluators

1. **Indie Craft (`eval-indie`)** — Minimalist shipping discipline: minimum complete primitives for real games without framework sprawl.
2. **Agent Productivity (`eval-agent`)** — Autonomous build/playtest/debug throughput: zero manual clicking, fewer hallucinations, structured diagnostics.
3. **Blood Systems (`eval-systems`)** — Language-native soundness: `caps: []` purity, `@derive(Copy, std.SoA)`, Zero-RC ownership, `std.SlotMap<T>`, typed effects, `std.Tape`, and ~200 ms incremental checks.

---

## Consensus Matrix

| Feature / Subsystem | Indie Craft | Agent Productivity | Blood Systems | Final Decision |
|---|---|---|---|---|
| Math, ECS, Relationships, Scene Trees (`vein_math`, `vein_ecs`, `vein_scene`) | `MUST HAVE v1.0` | `MUST HAVE v1.0` | `MUST HAVE v1.0` | **Shipped (v0.1–v0.2)** |
| Guardrails & Safe Undo (`forbid_pair`, `WorldCheckpoint`, `rollback_to`) | `MUST HAVE v1.0` | `AGENT SUPERPOWER` | `MUST HAVE v1.0` | **Shipped (v0.2)** |
| Live Introspection (`vein_inspect` JSON-RPC 2.0) | `AGENT SUPERPOWER` | `AGENT SUPERPOWER` | `AGENT SUPERPOWER` | **Shipped (v0.2)** |
| 2D Physics (`RigidBody2D` SoA, colliders, `SpatialHash2D`, `raycast_2d`) | `MUST HAVE v1.0` | `MUST HAVE v1.0` | `MUST HAVE v1.0` | **Build in v0.5 (`caps: []`)** |
| 2D Rendering (`Camera2D`, sorted `DrawList`, `HeadlessRenderBackend`) | `MUST HAVE v1.0` | `MUST HAVE v1.0` | `MUST HAVE v1.0` | **Build in v0.5 (`caps: []`)** |
| SVG Frame Snapshots (`SvgSnapshotBackend`) | `AGENT SUPERPOWER` | `AGENT SUPERPOWER` | `AGENT SUPERPOWER` | **Build in v0.5 (`caps: []`)** |
| Layout UI (`Row`/`Column`, padding, gap, `hit_test`) | `MUST HAVE v1.0` | `MUST HAVE v1.0` | `MUST HAVE v1.0` | **Build in v0.8 (`caps: []`)** |
| Automated UI Audit (`audit_layout`: overlap/clip/off-screen) | `AGENT SUPERPOWER` | `AGENT SUPERPOWER` | `AGENT SUPERPOWER` | **Build in v0.8 (`caps: []`)** |
| Spatial Audio (`AudioMixer`, buses, pan/attenuation) | `MUST HAVE v1.0` | `MUST HAVE v1.0` | `MUST HAVE v1.0` | **Build in v0.8 (`caps: []`)** |
| Deterministic PCM Probe (`render_samples`, peak/RMS/clipping) | `AGENT SUPERPOWER` | `AGENT SUPERPOWER` | `AGENT SUPERPOWER` | **Build in v0.8 (`caps: []`)** |
| Autonomous Playtest Harness (`vein_playtest`, JSON-RPC 2.0 report) | `AGENT SUPERPOWER` | `MUST HAVE v1.0` | `AGENT SUPERPOWER` | **Build in v0.8 (`caps: []`)** |
| Node-graph visual scripting & visual shader graphs | `REJECT` | `REJECT` | `REJECT` | **Excluded from v1.0** |
| WYSIWYG terrain/material editors & drag-and-drop prefabs | `REJECT` | `REJECT` | `REJECT` | **Excluded from v1.0** |
| Cinematic timeline sequencers & GUI-only gizmos | `REJECT` | `REJECT` | `REJECT` | **Excluded from v1.0** |
| Built-in storefront/analytics SDKs | `REJECT` | `REJECT` | `REJECT` | **Excluded from v1.0** |
| Mutable globals, ambient I/O, C-FFI in core packages | `REJECT` | `REJECT` | `REJECT` | **Forbidden (`caps: []`)** |

---

## Key Architecture Contracts Adopted

### `vein_physics` (v0.5, `caps: []`)
- Flat `@derive(Copy, std.SoA)` `RigidBody2D` stepped via `view_of_mut()` disjoint column loops.
- `SpatialHash2D` broadphase + circle/AABB narrowphase + deterministic sorted contact log.
- `raycast_2d` returning `Option<RayHit { entity: u64, point, normal, dist }>` with typed error handling for degenerate rays.
- `std.Tape` property tests covering overlap symmetry, raycast distance bounds, and integration finiteness.

### `vein_render` (v0.5, `caps: []`)
- `Camera2D` with `world_to_screen` / `screen_to_world` round-trips and AABB visibility culling.
- Flat `@derive(Copy)` `DrawList` sorted deterministically by z-layer.
- `SvgSnapshotBackend` emitting valid standalone `<svg>` with `data-entity` and `data-layer` attributes so agents can inspect geometry and hierarchy without pixels or GPUs.
- `HeadlessRenderBackend` reporting draw-call count and deterministic `frame_hash`.

### `vein_ui` (v0.8, `caps: []`)
- Zero-RC flat `std.SlotMap<UiNode>` storage (no recursive pointer trees) supporting `Row`/`Column`, padding, gap, and `flex_grow`.
- Pure `compute_layout` + deepest-match `hit_test(px, py) -> Option<u64>`.
- Pure `audit_layout` emitting structured `LayoutIssue` records (`Offscreen`, `Clipped`, `Overlap`, `ZeroSize`) with exact overflow pixels and optional JSON export.

### `vein_audio` (v0.8, `caps: []`)
- Explicit sample-stepped `@derive(Copy, std.SoA)` voice bank (`phase`, `freq`, `gain`, `pan`, `remaining_samples`) — zero ambient clock, zero OS device handles.
- Named buses (`Master`, `Sfx`, `Music`, `Ui`) with volume/mute controls and 2D spatial distance attenuation + stereo pan.
- Pure `PcmProbe` returning `{ samples, peak_amplitude, rms, clipped_count, silent, hash }`.

### `vein_playtest` (v0.8, `caps: []`)
- Tick-indexed `PlaytestAction` scripts + typed `PlaytestExpect` assertions (`EntityCountAtLeast`, `NoHierarchyCycles`, `UiAuditClean`, `RaycastHits`, `BodyInsideBounds`).
- JSON-RPC 2.0 `PlaytestReport` with exact failure tick, expected/actual diagnostics, and clean pass/fail summary for autonomous agent loops.

---

## Non-Negotiable Core Guardrails

1. Every simulation, physics, render-list, UI, audio-mix, scene, inspection, and playtest package MUST remain **`caps: []`**.
2. Host adapters (`Clock`, `Fs`, `Stdio`, future window/GPU/audio drivers) stay strictly isolated at the outer boundary.
3. No mutable global singletons, no ambient wall-clock reads, no cyclic RC graphs, and no raw pointer trees inside core packages.
