# Contributing to Vein

Thank you for contributing to **Vein**. Vein is a deterministic, agent-native game engine written natively in **Blood** (`v0.0.28`), built around a pure `caps: []` core and explicit host boundaries.

## Prerequisites

- **Blood `0.0.28`** — install from the [Blood releases](https://github.com/anomalyco/blood/releases/tag/v0.0.28) (`blood-0.0.28-linux-x86_64.tar.gz` verified against `SHA256SUMS.txt`). Put `blood` on your `PATH` (for example in `$HOME/.local/blood`).
- **Clang 16+** — required by Blood's native backend and linker.
- **Node.js 18+** *(optional)* — used to syntax-check `site/app.js` in CI.
- **Bash** — used to run `scripts/bench_incremental.sh`.

Verify your environment from the repository root:

```sh
blood --version
clang --version
```

## Workspace Structure

The workspace manifest lives at `workspace.blood` and lists all library packages and runnable showcases:

- **Pure core packages (`caps: []`)**: `vein_math`, `vein_ecs`, `vein_scene`, `vein_inspect`, `vein_physics`, `vein_render`, `vein_ui`, `vein_audio`, `vein_playtest`, `vein_anim`
- **Host/application boundary (`caps: [.Clock, .Fs, .Stdio]`)**: `vein_app`, `orbit_sim`, `vein_arena`

## Architectural Rules

### 1. Strict Capability Budget (`caps: []`)

Every core and simulation package **must** declare `caps: []` in its `package.blood`. Host I/O (`.Clock`, `.Fs`, `.Stdio`) is permitted only at the outer boundary (`vein_app`, `examples/orbit_sim`, `examples/vein_arena`).

Do not add filesystem, clock, or stdio dependencies to pure packages. Instead, pass explicit data, ticks, or injected interfaces into pure functions so every simulation subsystem stays deterministic and runnable inside headless tests and autonomous agent loops.

### 2. Zero-RC & `@derive(Copy, std.SoA)` Conventions

- Prefer plain value types and explicit ownership over reference-counted object graphs.
- Use `@derive(Copy, std.SoA)` for hot batch records (such as transforms, physics bodies, audio voices, and tween tracks) and mutate disjoint columns with `view_of_mut()`.
- Use generational `std.SlotMap<T>` handles for stable cross-references across ECS, UI, and simulation tables.
- Guard edge cases (`dt <= 0.0`, non-finite floats, degenerate lengths, depth limits) and return typed errors rather than panicking.

### 3. Blood `v0.0.28` Code Style

- Do **not** use `let mut`. Bind locals with `let` (locals can be reassigned when needed) and mark mutable function parameters with `mut param: Type`.
- Use only `//` and `///` comments. Do not use block comments (`/* ... */`).
- Write one statement per line.
- Use `{ x => ... }` closure syntax.
- Mark internal helpers and struct fields with `priv`, and keep public APIs explicitly marked with `pub fn`, `pub struct`, or `pub enum`.

## Testing & Property Tests (`std.Tape`)

Pair focused unit tests with `std.Tape` property-based tests whenever you add or change math, simulation, scheduling, layout, audio, or serialization logic:

```blood
test "prop example invariant" (seed: u64, mut random: std.Tape) {
    // Draw randomized inputs from random and assert algebraic/safety invariants
}
```

Run tests with randomized seeds or fuzzing when debugging edge cases:

```sh
blood test
blood test --seed 42
blood test --fuzz
blood test pkg/vein_math
```

## Before Opening a Pull Request

Run the full verification suite from the repository root and confirm zero errors and zero lint findings:

```sh
blood check && blood lint && blood test
```

Also verify the runnable showcases and non-Blood checks touched by your change:

```sh
blood run orbit_sim.main
blood run vein_arena.main
node --check site/app.js
bash -n scripts/bench_incremental.sh
```

These match the checks enforced by `.github/workflows/ci.yml`.

## Incremental Build Benchmark

Measure cold check, 1-line edit incremental check, full test, and incremental test-cache reuse with the isolated benchmark script:

```sh
./scripts/bench_incremental.sh
```

The script copies the workspace into a temporary directory with an isolated `XDG_CACHE_HOME` and `--db` store, so your working tree and `~/.cache/blood` are never modified or cleared. It prints both a plain-text summary and a Markdown table ready to paste into PR descriptions or docs.

## Commit Conventions

Use conventional commit prefixes scoped to the package or area changed:

- `feat(pkg): ...` — new capability or public API
- `fix(pkg): ...` — bug fix or edge-case hardening
- `docs: ...` / `docs(scope): ...` — documentation updates
- `ci: ...` — workflow and automation changes
- `test(pkg): ...` — test-only additions or property tests
- `refactor(pkg): ...` — internal cleanup without behavior change

Keep commits focused and avoid committing build outputs, local caches, or unrelated edits.
