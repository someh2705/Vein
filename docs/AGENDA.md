# The Vein Vision: Built for Autonomous Game Creation

> **Core belief:** The future of game creation pairs human imagination with autonomous AI coding agents. Vein is designed from day one to maximize Blood's strengths when agents build, playtest, inspect, and refine games — delivering faster iteration, smoother gameplay, and safer, more polished worlds for everyone.

This manifesto outlines **Vein**'s six agent-native pillars, explains why **Blood `0.0.28`** makes them effortless by design, documents the pure-core package boundary, and maps what players and creators experience in v0.2 and v0.3.

---

## 1. Six Pillars of Autonomous Game Creation

When an AI coding agent and a human creator share the same fast, safe feedback loop, every iteration moves faster and lands cleaner:

### 1. 200 ms Agent Feedback Loop
AI coding agents edit gameplay logic and get compile-time truth in `0.216s` with `81%` of tests cached automatically. Tighter feedback means more experiments, fewer wasted steps, and better-feeling games.
> *Powered by:* `blood check` & `blood test`

### 2. Headless Autonomous Playtesting
Agents boot the full game, simulate player inputs, swap clocks and filesystems in memory, and verify outcomes with zero GUI window or manual clicking. Every gameplay loop can be tested like a pure function before a player ever touches a controller.
> *Powered by:* `Clock.Test`, `MemFs`, `HeadlessRenderer`, `InputState`

### 3. Live Structured World Vision (`vein_inspect`)
A pure `caps: []` MCP-style JSON protocol lets agents inspect entities, hierarchies, schedules, and invariants directly. Instead of guessing what broke from a screenshot or log dump, agents read accurate, structured world state in one call.
> *Powered by:* `vein_inspect.dispatch_json`, `tools/list`

### 4. Safe Autonomous Experimentation & Instant Undo
Agents (and creators) can try speculative world changes and snap cleanly back if anything breaks — zero corrupted state. Bold ideas become cheap to explore when rollback is a single built-in operation.
> *Powered by:* `WorldCheckpoint`, `World.rollback_to`

### 5. Automatic Guardrails Against Hallucinated Bugs
Contradictory component combinations, hierarchy cycles, and half-loaded assets are caught automatically before players ever hit them. Structural rules turn subtle mistakes into immediate, clear feedback.
> *Powered by:* `forbid_pair`, `validate_component_set`, `ChildOf`, bottom-up `OnReady`, `std.Tape`

### 6. Zero-Boilerplate Smooth Performance
Agents write clean, straightforward Blood structs with no lifetime gymnastics and get garbage-collector-free native & WebAssembly performance. What reads cleanly during creation runs silky-smooth in players' hands.
> *Powered by:* `@derive(std.SoA)`, Zero-RC, `std.SlotMap<T>`

---

## 2. Why Blood Unlocks Agent-Native Game Development

Great autonomous workflows need three things at once: **instant verification**, **explicit side effects**, and **native runtime speed**. Blood provides all three out of the box:

| Blood Strength | How Vein Uses It | Why It Matters |
|---|---|---|
| **Incremental checking & cached tests** | `0.216s` 1-line incremental `blood check`; `1.392s` incremental `blood test` with **81%** reused (`47/58` cached) | Keeps autonomous edit-verify cycles snappy as worlds grow |
| **Explicit capability boundaries (`caps`)** | Core simulation and inspection packages declare `caps: []`; I/O enters only through `Clock`, `Fs`, and `Stdio` at the app edge | Lets agents swap real time and disk for `Clock.Test`, `MemFs`, and `HeadlessRenderer` seamlessly |
| **Generational handles (`std.SlotMap<T>`)** | Safe, O(1) entity and asset identifiers in `vein_ecs` and `vein_app` | Eliminates stale-reference crashes and ghost entities |
| **`@derive(std.SoA)` & Zero-RC buffers** | Compiler-generated column layouts with no garbage collector or reference-counting churn | Smooth, predictable frame pacing with simple, readable code |
| **Built-in property-based testing (`std.Tape`)** | Generates randomized entity graphs, schedules, and transforms and shrinks failing cases automatically | Catches edge cases that scripted happy-path tests miss |
| **Native & WebAssembly compilation** | Direct ahead-of-time builds with minimal runtime overhead | Fast launches and compact deliverables across platforms |

---

## 3. Pure Core Packages for Safe Headless Testing & Inspection

Vein keeps its package graph small and its capability budgets honest so every core subsystem can run anywhere without a window, GPU, or file system:

- **Pure core (`caps: []`):**
  - `vein_math` — 2D/3D math, transforms, and `@derive(std.SoA)` batch motion types.
  - `vein_ecs` — safe entity handles, component storage, `ChildOf` hierarchies, `forbid_pair` / `validate_component_set` guardrails, bottom-up `OnReady`, bulk teardown, and `WorldCheckpoint` / `World.rollback_to`.
  - `vein_scene` — composable scene trees with bottom-up wake-up and transform propagation.
  - `vein_inspect` — pure MCP-style JSON inspection (`vein_inspect.dispatch_json`, `world_summary`, `list_entities`, `inspect_schedule`, `validate_invariants`, `tools/list`) giving AI agents and tools direct visibility into live worlds.
- **Platform boundary (`caps: [.Clock, .Fs, .Stdio]`):**
  - `vein_app` — app lifecycle, plugins, game states, `InputState`, `HeadlessRenderer`, live-reloadable asset entities (`AssetEntityRegistry`), and swappable `Clock.Test` / `MemFs` services.
  - `orbit_sim` — runnable showcase uniting orbital hierarchies, 96 batch-updated asteroids, `forbid_pair` validation, checkpoint/rollback undo, and live `vein_inspect` JSON output.

Because the simulation and inspection core never touches hidden global state, the exact same game runs cleanly in automated agent loops, headless servers, native desktop windows, and WebAssembly.

---

## 4. Milestones: Autonomous Creation + Native Visuals

### Landed in v0.1 — Agent-Native Pure Core
- Sub-second incremental checking (**0.216s**) and cached tests (**81% reused**).
- Pure math, entity storage, scene trees, and bottom-up `OnReady` readiness.
- Automatic bug guardrails (`forbid_pair`, `validate_component_set`, cycle-free `ChildOf`, `std.Tape`).
- Safe speculative experimentation (`WorldCheckpoint`, `World.rollback_to`).
- Headless playtesting stack (`Clock.Test`, `MemFs`, `HeadlessRenderer`, `InputState`).
- Live-reloadable asset entities (`AssetEntityRegistry`) with pop-in-free readiness.
- Pure `caps: []` MCP-style JSON inspection (`vein_inspect`) and runnable showcase (`orbit_sim`).

### v0.2 — Native GPU Rendering & Visual Editor UI
- **Native GPU rendering (`pkg/gpu`):** Smooth 2D/3D visuals extracted cleanly from pure world state without coupling gameplay to shaders or windowing.
- **Visual editor & live inspector (`pkg/ui`):** A responsive native editor powered directly by `vein_inspect`, letting human creators and AI agents collaborate over the exact same live scene view.
- **Autonomous visual loop:** Pair headless simulation verification with visual snapshots while keeping everyday gameplay checks sub-second.

### v0.3 — Spatial Audio, Physics & Living Worlds
- **Spatial audio (`pkg/audio`):** Sounds anchored naturally to moving world entities.
- **Cache-friendly physics:** 2D/3D motion and collisions operating directly on `@derive(std.SoA)` columns for crisp frame pacing.
- **Live hot-reloadable worlds & creator tools:** Instant file-watch reloads feeding `AssetEntityRegistry`, scripted autonomous playtest suites, and multiplayer-ready rollback built on `WorldCheckpoint` / `World.rollback_to`.

---

## 5. Guiding Rules for Contributors

1. **Protect the feedback loop:** Keep packages focused so everyday edits check and verify in fractions of a second.
2. **Keep the core pure:** Default simulation, scene, and inspection packages to `caps: []`; push clocks, files, audio, and windows to the outer edges.
3. **Turn bugs into rules:** Enforce invariants (`forbid_pair`, cycle-free `ChildOf`, bottom-up `OnReady`) in the engine itself instead of relying on caller discipline.
4. **Make every subsystem inspectable and testable:** Expose structured data through `vein_inspect` and pair new features with headless tests plus randomized `std.Tape` checks.

---

*Vein v0.1 is an active exploration targeting Blood `0.0.28` (pre-alpha). Treat APIs as provisional until Blood approaches 1.0.*
