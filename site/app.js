(() => {
  "use strict";

  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  async function copyText(text, btn) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      const orig = btn.textContent;
      btn.textContent = "Copied";
      btn.classList.add("copied");
      setTimeout(() => {
        btn.textContent = orig;
        btn.classList.remove("copied");
      }, 1200);
    } catch {
      btn.textContent = "Failed";
      setTimeout(() => { btn.textContent = "Copy"; }, 1200);
    }
  }

  document.querySelectorAll(".copy-btn[data-copy-target]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const el = document.getElementById(btn.dataset.copyTarget);
      if (el) copyText(el.textContent.trim(), btn);
    });
  });

  // ---------------------------------------------------------------------------
  // Tabbed Core Blood Code Examples
  // ---------------------------------------------------------------------------
  const snippets = [
    {
      label: "Effect DI",
      file: "pkg/vein_app/effects_di.blood",
      desc: "Declare subsystem dependencies via Blood effect rows and swap real I/O for headless rigs with one provide block.",
      code: `fn run_gameplay_step(tag: str) needs { vein_app.GameTime, vein_app.AudioCue, vein_app.Renderer } {
    let snap = vein_app.GameTime.snapshot()
    vein_app.AudioCue.play_sfx(tag, 0.75f32)
    vein_app.Renderer.submit_frame(snap.frame_count, "\${tag}:\${snap.delta_secs}")
}

provide { vein_app.HeadlessRig, vein_app.CountRenderer } {
    vein_app.GameTimeCtrl.tick()
    run_gameplay_step("jump")
    assert vein_app.FrameMetrics.submitted() == 1u64
}

provide { vein_app.TestSpyRig } {
    vein_app.GameTimeCtrl.tick()
    run_gameplay_step("land")
    assert vein_app.RenderSpy.frame_count() == 1u64
}`,
    },
    {
      label: "Portable ECS",
      file: "pkg/vein_ecs/schedule.blood & events.blood",
      desc: "Register portable handler_id observers and batch conflict-free systems into concurrent stages.",
      code: `let world = vein_ecs.World.new()
let e = world.spawn()
let _ = world.observers.observe_ready(101u32)

let sched = vein_ecs.Schedule.for_label(.Update)
let s_a = sched.add_system("read_physics_a", vein_ecs.AccessSet.read(1u64))
let s_b = sched.add_system("read_physics_b", vein_ecs.AccessSet.read(1u64))
let s_c = sched.add_system("write_physics", vein_ecs.AccessSet.write(1u64))

// read_physics_a and read_physics_b share stage 0; write_physics runs in stage 1
let stages = sched.parallel_stages()?`,
    },
    {
      label: "NEE + MIS",
      file: "pkg/vein_render3d/rt_nee.blood",
      desc: "Direct area-light sampling with scale-normalized Veach power-heuristic MIS.",
      code: `let ceil_light = vein_render3d.RtAreaLight.new(
    vein_math.Vec3.new(-2.0f32, 4.0f32, -1.0f32),
    vein_math.Vec3.new(2.0f32, 4.2f32, 1.0f32),
    vein_math.Vec3.new(0.0f32, -1.0f32, 0.0f32),
    vein_math.Vec3.splat(10.0f32),
    light_prim_id,
)

let w_nee = vein_render3d.power_heuristic(pdf_light, pdf_bsdf)
let w_bsdf = vein_render3d.power_heuristic(pdf_bsdf, pdf_light)
// w_nee + w_bsdf == 1.0`,
    },
    {
      label: "Physics 2D",
      file: "pkg/vein_physics/builder.blood",
      desc: "Create dynamic bodies with fluent builders and step RigidBody2D.SoA without positional float lists.",
      code: `let world = vein_physics.Physics2D.new().with_gravity(-9.81f32)
let ball = world.add(
    vein_physics.Body2D.dynamic_at(vein_math.vec2(0.0f32, 5.0f32))
        .velocity(vein_math.vec2(4.0f32, 0.0f32))
        .mass(1.0f32)
        .bounce(0.8f32),
)

for _ in 0..60u64 {
    world.step(1.0f32 / 60.0f32)
}
let p = world.pos(ball)`,
    },
    {
      label: "Canvas 2D",
      file: "pkg/vein_render/canvas.blood",
      desc: "Build a 2D SVG frame with default z-order and zero raw entity ID boilerplate.",
      code: `let svg = vein_render.Canvas2D.new(1280.0f32, 720.0f32)
    .clear(vein_render.Color.rgb(18u8, 22u8, 30u8))
    .rect(vein_math.vec2(-120.0f32, -40.0f32), vein_math.vec2(240.0f32, 80.0f32), vein_render.Color.slate())
    .circle(vein_math.vec2(0.0f32, 0.0f32), 20.0f32, vein_render.Color.cyan())
    .to_svg()

// Inside a loop:
// canvas = (move canvas).circle(pos, 10.0f32, vein_render.Color.gold())`,
    },
    {
      label: "Canvas 3D",
      file: "pkg/vein_render3d/scene3d.blood",
      desc: "Project 3D primitives to SVG with a fluent camera and scene builder.",
      code: `let svg = vein_render3d.Canvas3D.new(1280.0f32, 720.0f32)
    .camera_at(vein_math.vec3(6.5f32, 5.0f32, 9.0f32), vein_math.vec3(0.0f32, 1.0f32, 0.0f32))
    .clear(vein_render.Color.rgb(16u8, 22u8, 36u8))
    .cube(vein_math.vec3(0.0f32, 0.5f32, 0.0f32), vein_math.vec3(1.0f32, 1.0f32, 1.0f32), vein_render.Color.gold())
    .sphere(vein_math.vec3(2.0f32, 0.6f32, 0.0f32), 0.6f32, vein_render.Color.cyan())
    .to_svg()`,
    },
    {
      label: "UI Builder",
      file: "pkg/vein_ui/dsl.blood",
      desc: "Declare a flex HUD layout without manual node IDs or parent indices.",
      code: `let ui = vein_ui.UiBuilder.new()
    .row("HUD", 12.0f32, 8.0f32)
    .label("Player")
    .bar("HP", 0.85f32)
    .button("Pause")
    .end()
    .build()

let layout = vein_ui.compute_layout(ui.tree, ui.root, 1280.0f32, 72.0f32)
let audit = vein_ui.audit_layout(layout)
assert audit.is_clean()`,
    },
  ];

  function highlightBlood(raw) {
    let html = escapeHtml(raw);
    html = html.replace(/(\/\/.*)/g, '<span class="tok-cm">$1</span>');
    html = html.replace(/("(?:\\.|[^"\\])*")/g, '<span class="tok-str">$1</span>');
    html = html.replace(/\b(let|mut|move|for|in|if|else|try|catch|pub|fn|struct|enum|return|assert|needs|provide)\b/g, '<span class="tok-kw">$1</span>');
    html = html.replace(/\b(\d+(?:\.\d+)?(?:f32|f64|u8|u16|u32|u64|i32|i64)?)\b/g, '<span class="tok-num">$1</span>');
    return html;
  }

  const codeTabs = document.getElementById("codeTabs");
  const codeDesc = document.getElementById("codeDesc");
  const codeFile = document.getElementById("codeFile");
  const codeBody = document.getElementById("codeBody");
  const copyCodeBtn = document.getElementById("copyCodeBtn");
  let activeSnippet = 0;

  function renderSnippet(idx) {
    activeSnippet = idx;
    const s = snippets[idx];
    if (codeDesc) codeDesc.textContent = s.desc;
    if (codeFile) codeFile.textContent = s.file;
    if (codeBody) codeBody.innerHTML = highlightBlood(s.code);
    if (codeTabs) {
      codeTabs.querySelectorAll(".code-tab").forEach((b, i) => {
        const active = i === idx;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", String(active));
      });
    }
  }

  if (codeTabs) {
    codeTabs.innerHTML = snippets
      .map(
        (s, i) =>
          `<button type="button" class="code-tab${i === 0 ? " active" : ""}" role="tab" aria-selected="${i === 0}" data-idx="${i}">${escapeHtml(s.label)}</button>`
      )
      .join("");
    codeTabs.querySelectorAll(".code-tab").forEach((btn) => {
      btn.addEventListener("click", () => renderSnippet(Number(btn.dataset.idx)));
    });
    renderSnippet(0);
  }

  if (copyCodeBtn) {
    copyCodeBtn.addEventListener("click", () => {
      copyText(snippets[activeSnippet].code, copyCodeBtn);
    });
  }

  // ---------------------------------------------------------------------------
  // 24-Package Table
  // ---------------------------------------------------------------------------
  const packages = [
    { name: "vein_math", group: "core", caps: "[]", use: "Vec2/3/4, vec2/vec3, Spring1D/Spring2D, ocean_wave (Gerstner), noise, Quat, Mat4, Fixed32/FixedVec2, curves" },
    { name: "vein_ecs", group: "core", caps: "[]", use: "World, ArchetypeStore, ScratchArena/BitSet, BlueprintRegistry, QueryFilter, Timer/TimerBank, ObserverRegistry, Schedule.parallel_stages, checkpoints" },
    { name: "vein_scene", group: "core", caps: "[]", use: "SceneBuilder, SceneNode trees, bottom-up OnReady, JSON serialization, PrefabCatalog templates" },
    { name: "vein_inspect", group: "core", caps: "[]", use: "JSON-RPC 2.0 queries for world summary, entities, schedules, invariants, and batch calls" },
    { name: "vein_app", group: "core", caps: "[.Clock, .Fs, .Stdio]", use: "App, effects_di (AppCtx, AppCtxCtrl, GameTime, AudioCue, Renderer, HeadlessRig, TestSpyRig), FixedTime, AppState, InputState, ActionMap" },

    { name: "vein_physics", group: "2d", caps: "[]", use: "Bvh2D, IslandTracker, SiSolver2D, XpbdSolver2D, Body2D/Physics2D, move_and_slide_2d, RigidBody2D.SoA, SpatialHash2D, raycast_2d, TriggerTracker2D, CCD" },
    { name: "vein_render", group: "2d", caps: "[]", use: "RenderGraph, TiledLightGrid2D, batch_sort, Canvas2D, Camera2D, CameraRig2D, TileColorPalette, DrawList, SpriteAtlas, SVG snapshots" },
    { name: "vein_ui", group: "2d", caps: "[]", use: "UiBuilder, GridLayout, flex layout (UiTree), hit-testing, widgets, layout audit, WCAG contrast check" },
    { name: "vein_audio", group: "2d", caps: "[]", use: "Sound/play_sound/play_sound_at, BusController, AudioMixer, spatial pan, PcmProbe, ADSR/DSP, StepSequencer/midi_to_hz" },
    { name: "vein_anim", group: "2d", caps: "[]", use: "Tween/Animator, TweenTrack.SoA, EaseKind easing curves, keyframe tracks, animation state machines" },
    { name: "vein_tilemap", group: "2d", caps: "[]", use: "Dense 2D TileGrid, compute_bitmask4/compute_bitmask8, solid flags, rectangular fills, ASCII preview, connectivity check" },
    { name: "vein_particles", group: "2d", caps: "[]", use: "Burst/emit_burst_spec, ParticleBank emitter, gravity stepping, DrawList integration" },
    { name: "vein_nav", group: "2d", caps: "[]", use: "4/8-way A* pathfinding, BFS distance fields, FlowField2D, PatrolRoute/PatrolAgent, reachability checks" },
    { name: "vein_procgen", group: "2d", caps: "[]", use: "Seeded PRNG, 2D value/fBM noise, WfcRules/solve_wfc, weighted tables, dungeon generator, heightmap terrain" },

    { name: "vein_physics3d", group: "3d", caps: "[]", use: "XzCsrGrid, ocean_buoyancy, Bvh3D, Physics3D/Body3D, move_and_slide_3d, RigidBody3D.SoA, SpatialHash3D, raycast_3d" },
    { name: "vein_render3d", group: "3d", caps: "[]", use: "RtBvh, PBR raytracer, rt_nee (NEE + MIS), rt_parallel (fork), ocean_renderer, Frustum3D, Canvas3D, Camera3D, DrawList3D, 3D SVG" },
    { name: "vein_voxel", group: "3d", caps: "[]", use: "16x16x16 VoxelChunk, fill_box, solid count, exposed-face culling, greedy_mesh_chunk/MergedQuad, 3D air connectivity" },

    { name: "vein_ai", group: "gameplay", caps: "[]", use: "BtBuilder, BehaviorTree, utility scoring, plan_goap/GoapAction, JSON decision traces, 2D steering and boids" },
    { name: "vein_save", group: "gameplay", caps: "[]", use: "Versioned SaveSlot, AutoSaveRing, FNV-1a checksums, JSON encode/decode, v1 -> v2 migrations" },
    { name: "vein_net", group: "gameplay", caps: "[]", use: "WorldNetSnapshot, delta packets, snapshot hashing, interest culling, NetInputBuffer/check_state_sync" },
    { name: "vein_i18n", group: "gameplay", caps: "[]", use: "LocaleCatalog, select_plural/translate_plural, fallback lookup, template formatting, missing-key audit" },
    { name: "vein_profiler", group: "gameplay", caps: "[]", use: "FrameProfiler ring buffer, FrameBudgetTracker, p95 budget check, TelemetryRegistry counters and gauges" },
    { name: "vein_console", group: "gameplay", caps: "[]", use: "Command tokenizer, ArgParser, ConsoleRegistry, prefix autocomplete, help JSON" },
    { name: "vein_playtest", group: "gameplay", caps: "[]", use: "Scripted actions, typed expectations, evaluate_scenario, PlaytestSuiteReport" },
  ];

  const packagesBody = document.getElementById("packagesBody");
  const filterBtns = Array.from(document.querySelectorAll(".filter-btn[data-filter]"));

  function renderPackages(filter) {
    if (!packagesBody) return;
    const rows = filter === "all" ? packages : packages.filter((p) => p.group === filter);
    packagesBody.innerHTML = rows
      .map(
        (p) => `
      <tr>
        <td class="pkg-name-cell">${escapeHtml(p.name)}</td>
        <td class="${p.caps === "[]" ? "caps-pure" : "caps-host"}">${escapeHtml(p.caps)}</td>
        <td class="pkg-use-cell">${escapeHtml(p.use)}</td>
      </tr>`
      )
      .join("");
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterBtns.forEach((b) => b.classList.toggle("active", b === btn));
      renderPackages(btn.dataset.filter);
    });
  });

  renderPackages("all");
})();
