# AGENTS.md — Vein Operational Manual for AI Coding Agents

This file is the working guide for autonomous AI coding agents editing **Vein** (Blood `v0.0.28`). Keep edits minimal, deterministic, and strictly inside the files you own.

## Autonomous Agent Loop

Follow this tight edit-verify loop on every change:

```text
edit -> blood check (~200 ms warm) -> blood lint -> blood test -> vein_inspect / vein_playtest
```

1. **Edit** the smallest set of `.blood` files needed for the task.
2. **Type-check** immediately with `blood check` (or `blood check pkg/<name>` while iterating). Incremental checks take ~0.202s on the warm baseline cache.
3. **Lint** with `blood lint` (target 0 errors and 0 warnings/findings).
4. **Test** with `blood test` (unchanged tests are cached automatically; use `blood test pkg/<name>` for targeted runs and `blood test --seed 42` for `std.Tape` sweeps).
5. **Inspect / Playtest** behavior structurally instead of guessing from raw prints:
   - Use **`vein_inspect`** (`dispatch_json`, `handle_request`, `parse_request`) for JSON-RPC 2.0 world, schedule, hierarchy, and invariant snapshots.
   - Use **`vein_playtest`** (`PlaytestScenario`, `evaluate_scenario`, `to_json`) for scripted tick-indexed actions, typed assertions, and structured `PlaytestReport` diagnostics.
   - Prefer `WorldCheckpoint` / `World.rollback_to` when testing speculative world mutations.

## Blood v0.0.28 Syntax Rules

- **No `let mut`.** Declare locals with `let` (locals can be reassigned directly). Use `mut param: Type` only on mutable function parameters.
- **Comments:** `//` and `///` only. Never use `/* ... */`.
- **One statement per line.** Do not chain multiple statements with semicolons.
- **Closures:** `{ x => ... }` syntax (for example `q.for_each { v => sum = sum + v }`, `Vec.from_fn(n) { i => ... }`, and `catch { _ => ... }`).
- **Visibility:** `pub fn`, `pub struct`, `pub enum` for exported items; `priv` for internal helpers and private struct fields.
- **Data layout:** prefer Zero-RC value structs, generational `std.SlotMap<T>` handles, and `@derive(Copy, std.SoA)` with disjoint `view_of_mut()` column slices for hot loops.
- **Property tests:** declare `test "prop ..." (seed: u64, mut random: std.Tape) { ... }` to fuzz invariants deterministically.
- **Quick CLI introspection:** run `blood map`, `blood show --sig <sym>`, or `blood guide std` before guessing stdlib signatures.

## Package Map & Capability Boundary

Source of truth: `workspace.blood` (toolchain `"0.0.28"`).

**Strict rule:** every core/simulation package must keep `caps: []`. Host I/O (`.Clock`, `.Fs`, `.Stdio`) enters **only** through `vein_app`, `orbit_sim`, and `vein_arena`.

| Package | Path | `caps` | Deps | Role |
|---|---|---|---|---|
| `vein_math` | `pkg/vein_math` | `[]` | — | Vectors, quaternions, matrices, transforms, SoA 2D motion |
| `vein_ecs` | `pkg/vein_ecs` | `[]` | — | Generational entities, columns, relations, scheduler, checkpoints |
| `vein_scene` | `pkg/vein_scene` | `[]` | `vein_math`, `vein_ecs` | Declarative scene trees, bottom-up `OnReady`, transform propagation |
| `vein_inspect` | `pkg/vein_inspect` | `[]` | `vein_math`, `vein_ecs`, `vein_scene` | Pure JSON-RPC 2.0 inspection protocol (`dispatch_json`) |
| `vein_physics` | `pkg/vein_physics` | `[]` | `vein_math`, `vein_ecs` | SoA 2D rigid bodies, spatial hash, contacts, raycasting |
| `vein_render` | `pkg/vein_render` | `[]` | `vein_math`, `vein_ecs` | `Camera2D`, z-sorted `DrawList`, headless hash & SVG snapshots |
| `vein_ui` | `pkg/vein_ui` | `[]` | `vein_math`, `vein_ecs` | Zero-RC `SlotMap` flex layout, hit-testing, layout audit |
| `vein_audio` | `pkg/vein_audio` | `[]` | `vein_math` | SoA voice bank, bus mixer, spatial pan, PCM probe |
| `vein_anim` | `pkg/vein_anim` | `[]` | `vein_math` | SoA tween bank, easing curves, keyframe tracks, state machine |
| `vein_playtest` | `pkg/vein_playtest` | `[]` | `vein_math`, `vein_ecs`, `vein_physics`, `vein_render`, `vein_ui`, `vein_inspect` | Headless playtest scenarios and JSON-RPC 2.0 reports |
| `vein_app` | `pkg/vein_app` | `[.Clock, .Fs, .Stdio]` | `vein_math`, `vein_ecs`, `vein_scene` | App lifecycle, plugins, states, input, assets, host services |
| `orbit_sim` | `examples/orbit_sim` | `[.Clock, .Fs, .Stdio]` | `vein_math`, `vein_ecs`, `vein_app`, `vein_scene`, `vein_inspect` | Orbital hierarchy, SoA asteroids, rollback, inspection showcase |
| `vein_arena` | `examples/vein_arena` | `[.Clock, .Fs, .Stdio]` | `vein_math`, `vein_ecs`, `vein_scene`, `vein_app`, `vein_inspect`, `vein_physics`, `vein_render`, `vein_ui`, `vein_audio`, `vein_playtest` | Full-stack headless arena showcase |

## Verification Commands

Ensure Blood is on `PATH` (in CI and standard Linux installs: `export PATH="$HOME/.local/blood:$PATH"`).

```sh
# Fast per-package iteration
blood check pkg/<name> && blood lint pkg/<name> && blood test pkg/<name>

# Full workspace gate (required before finishing)
blood --version
blood check
blood lint
blood test

# Runnable showcases
blood run orbit_sim.main
blood run vein_arena.main

# Static site & benchmark script checks
node --check site/app.js
bash -n scripts/bench_incremental.sh

# Isolated incremental timing benchmark
./scripts/bench_incremental.sh
```

## Commit Discipline

- Use conventional commits: `feat(scope): ...`, `fix(scope): ...`, `docs: ...`, `ci: ...`, `test(scope): ...`, `refactor(scope): ...`.
- Keep diffs tightly scoped to assigned files; do not modify unrelated packages or docs.
- Never commit build outputs, temporary files, or Blood caches.
- Never expand a `caps: []` package's capability budget without explicit approval.
- Confirm `blood check && blood lint && blood test` passes cleanly (0 errors, 0 lint findings) before reporting completion.
