# Changelog

All notable changes to **Vein** are documented in this file. The project follows semantic versioning across its workspace packages and targets **Blood `0.0.28` (pre-alpha)**.

---

## [1.0.0] — 2026-12-30

### Stable 1.0 Core Release
- **Unified `1.0.0` workspace:** bumped all 10 library packages and both runnable examples (`orbit_sim`, `vein_arena`) to `1.0.0` in `package.blood` and `lib.blood`, with **9/10 library packages strictly `caps: []`**.
- **Flagship demo (`examples/vein_arena`):** added a 120-tick runnable showcase uniting all 10 library packages (`vein_math`, `vein_ecs`, `vein_scene`, `vein_app`, `vein_inspect`, `vein_physics`, `vein_render`, `vein_ui`, `vein_audio`, `vein_playtest`), exercising guardrails, rollback (`structural_complete=true`), SoA physics & raycasting, spatial audio PCM probing, UI layout auditing, SVG snapshots, JSON-RPC 2.0 `vein_playtest` reports, and `vein_inspect` summaries.
- **Zero-CDN promotional website (`site/`):** added self-contained offline-ready `index.html`, `styles.css`, and `app.js` featuring a live 60 fps HTML5 canvas arena, interactive agent loop, `vein_inspect` JSON-RPC 2.0 playground, 10-package filterable explorer, benchmark bars, and quickstart commands.
- **Documentation & release notes:** refreshed `README.md` (all 10 packages, both examples, verified `orbit_sim` JSON-RPC 2.0 output, Post-1.0 roadmap) and `docs/AGENDA.md` (shipped core milestones, [Evaluation Panel](docs/EVALUATION_PANEL.md) cross-link, outer-edge Post-1.0 plan), and created `CHANGELOG.md`.

---

## [0.8.0] — 2026-12-30

### Added — Pure UI, Audio & Autonomous Playtesting (`5c44b03`)
- **`vein_ui` (`caps: []`):**
  - Zero-RC flat `std.SlotMap<UiNode>` tree (`UiTree`) — no recursive pointer trees.
  - Flexbox-style `Row`/`Column` layout (`compute_layout`) with padding, gap, `flex_grow`, `rect_of`, and deepest-match `hit_test`.
  - Automated agent-native verifier (`audit_layout`) detecting `Offscreen`, `Clipped`, `Overlap`, and `ZeroSize` with exact overflow metrics and `audit_to_json` export.
  - 7 unit tests + `std.Tape` property test.
- **`vein_audio` (`caps: []`):**
  - Explicit sample-stepped `@derive(Copy, std.SoA)` voice bank (`Voice`), `AudioBus` (`Master`, `Sfx`, `Music`, `Ui`), `Waveform` (`Sine`, `Square`, `Triangle`), and typed `AudioError`.
  - `AudioMixer` bus volume/mute controls, `play_clip`, `play_spatial`, and `compute_spatial_gain` with distance attenuation and stereo pan.
  - Deterministic `PcmProbe` (`render_samples`) reporting `peak_amplitude`, `rms`, `clipped_count`, `silent`, and canonical FNV-1a `hash`.
  - 9 unit tests + 2 `std.Tape` property tests.
- **`vein_playtest` (`caps: []`):**
  - Tick-indexed `PlaytestAction` scripts and typed `PlaytestExpect` assertions (`EntityCountAtLeast`, `NoHierarchyCycles`, `UiAuditClean`, `RaycastHits`, `BodyInsideBounds`, `FrameHashChanged`).
  - `PlaytestScenario`, `PlaytestSnapshot`, `evaluate_scenario`, `count_script_ticks`, and JSON-RPC 2.0 `PlaytestReport` serialization (`to_json`) reusing `vein_inspect.escape_json_string`.
  - 7 unit tests + `std.Tape` property test.

---

## [0.5.0] — 2026-12-30

### Added — Pure 2D Physics & Rendering (`dc4cd9e`)
- **`vein_physics` (`caps: []`):**
  - Flat `@derive(Copy, std.SoA)` `RigidBody2D` with alias-free `step_physics_soa` column stepping, `Collider2D` (`Circle`, `Aabb`), and `PhysicsBody`.
  - `SpatialHash2D` broadphase with packed cell keys, `try_new`, `insert`, `clear`, and deduplicated sorted `query_aabb`.
  - Narrowphase `circle_circle`, `aabb_aabb`, `circle_aabb`, `test_contact`, deterministic `detect_contacts_sorted`, `resolve_impulse_soa`, and typed `raycast_2d` returning `Option<RayHit> fails { PhysicsError }`.
  - 12 unit tests + 3 `std.Tape` property tests.
- **`vein_render` (`caps: []`):**
  - `Color` helpers and `to_hex`, `Camera2D` with exact `world_to_screen` / `screen_to_world` round-trips and `is_visible_aabb` culling.
  - `DrawKind`, `DrawCommand`, and deterministic z-sorted `DrawList` with canonical 64-bit FNV-1a `frame_hash`.
  - `render_headless` (`HeadlessFrameStats`) and `render_svg` (`SvgSnapshotBackend`) emitting standalone `<svg>` with XML escaping plus `data-entity` and `data-layer` attributes for structural agent inspection.
  - 8 unit tests + `std.Tape` property test.

---

## [0.2.0] — 2026-12-30

### Added — Guardrails, Checkpoints & Live Introspection (`09f2397`, `555d8e7`)
- **`vein_ecs` (`caps: []`):** mutual-exclusion guardrails (`forbid_pair`, `validate_component_set`) catching `MutuallyExclusive` states before world entry, plus live snapshot undo (`WorldCheckpoint`, `World.rollback_to`) verified with `structural_complete=true`.
- **`vein_app` (`caps: [.Clock, .Fs, .Stdio]`):** live-reloadable asset entities via `AssetEntityRegistry`.
- **`vein_inspect` (`caps: []`):** pure JSON-RPC 2.0 introspection protocol (`dispatch_json`, `parse_request`, `handle_request`, `escape_json_string`) exposing `vein/world_summary`, `vein/list_entities`, `vein/inspect_schedule`, `vein/validate_invariants`, and `tools/list`.
- **Hardening & review fixes:** Opus 5.5 review fixes across snapshot completeness, JSON-RPC 2.0 framing, and test coverage in `vein_ecs`, `vein_app`, `vein_inspect`, and `orbit_sim`.
- **Evaluation panel (`docs/EVALUATION_PANEL.md`):** documented the three-perspective first-principles panel (`Indie Craft`, `Agent Productivity`, `Blood Systems`) scoping v1.0.0 architecture contracts and excluding human-only authoring bloat.

---

## [0.1.0] — 2026-12-30

### Added — Initial Pure Core (`e20866d`)
- **`vein_math` (`caps: []`):** `Vec2`/`Vec3`/`Vec4`, `Quat`, `Mat4`, `Transform`/`GlobalTransform`, and `@derive(Copy, std.SoA)` `BodyState2D` + `step_bodies_soa`.
- **`vein_ecs` (`caps: []`):** generational `Entity` (`std.SlotMap`), summary-tick `ComponentColumn`, `ChildOf`/`Children` hierarchies, required components (`ComponentRegistry`), double-buffered `MessageQueue`, `ObserverRegistry` with bottom-up `OnReady`, `CommandBuffer` + `despawn_batch`, DAG `Schedule` (`chain_weak`, `shuffle_seed`), and `World`.
- **`vein_scene` (`caps: []`):** declarative `Scene` / `SceneNode` builder with bottom-up `OnReady` spawning and transform propagation.
- **`vein_app` (`caps: [.Clock, .Fs, .Stdio]`):** `App`, `Plugin` (`MinimalPlugins` / `DefaultPlugins`), effect-typed `Time` (`Clock`), `AssetServer` (`Fs`), flat pointer `InputState`, `HeadlessRenderer`, and `AppState` / `DespawnOnExit`.
- **`examples/orbit_sim`:** runnable 60 Hz orbital showcase with 96 SoA asteroids, bottom-up `OnReady`, phase transitions, `chain_weak` scheduling, and ASCII framebuffer.
- **`scripts/bench_incremental.sh`:** isolated incremental build and test benchmark (`0.870s` cold check, `0.216s` 1-line incremental check, `4.143s` full test, `1.392s` incremental test with `81%` cached).
- Initial `README.md`, `docs/AGENDA.md`, `LICENSE` (MIT), and `.gitignore`.
