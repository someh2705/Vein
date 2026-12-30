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
  // Compact orbit_sim canvas preview
  // ---------------------------------------------------------------------------
  const canvas = document.getElementById("orbitCanvas");
  const ctx = canvas ? canvas.getContext("2d") : null;
  const simStats = document.getElementById("simStats");
  const btnPlayPause = document.getElementById("btnPlayPause");
  const btnToggleGrid = document.getElementById("btnToggleGrid");
  const btnReset = document.getElementById("btnReset");

  const ASTEROID_COUNT = 96;
  const astR = new Float32Array(ASTEROID_COUNT);
  const astAngle = new Float32Array(ASTEROID_COUNT);
  const astSpeed = new Float32Array(ASTEROID_COUNT);

  let playing = true;
  let showGrid = false;
  let tick = 0;
  let simTime = 0;
  const scout = { x: -0.34, y: -0.22 };

  function resetSim() {
    tick = 0;
    simTime = 0;
    scout.x = -0.34;
    scout.y = -0.22;
    const tau = Math.PI * 2;
    for (let i = 0; i < ASTEROID_COUNT; i++) {
      astR[i] = 0.285 + ((i % 5) - 2) * 0.015;
      astAngle[i] = (i / ASTEROID_COUNT) * tau;
      astSpeed[i] = 0.16 + (i % 3) * 0.025;
    }
  }
  resetSim();

  function rayCircleHit(ox, oy, dx, dy, cx, cy, cr) {
    const fx = ox - cx;
    const fy = oy - cy;
    const b = 2 * (fx * dx + fy * dy);
    const c = fx * fx + fy * fy - cr * cr;
    const disc = b * b - 4 * c;
    if (disc < 0) return null;
    const t = (-b - Math.sqrt(disc)) * 0.5;
    return t >= 0 ? t : null;
  }

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function stepSim(dt) {
    simTime += dt;
    tick += 1;
    for (let i = 0; i < ASTEROID_COUNT; i++) {
      astAngle[i] += astSpeed[i] * dt;
    }
    const ex = Math.cos(simTime * 0.72) * 0.21;
    const ey = Math.sin(simTime * 0.72) * 0.21;
    const dx = ex - scout.x;
    const dy = ey - scout.y;
    const dist = Math.hypot(dx, dy) || 1;
    const pull = dist > 0.16 ? 0.45 : -0.2;
    scout.x += (dx / dist) * pull * dt - (dy / dist) * 0.22 * dt;
    scout.y += (dy / dist) * pull * dt + (dx / dist) * 0.22 * dt;
    const r = Math.hypot(scout.x, scout.y);
    if (r > 0.43) {
      scout.x *= 0.43 / r;
      scout.y *= 0.43 / r;
    }
  }

  function renderSim() {
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const scale = Math.min(w, h);

    ctx.clearRect(0, 0, w, h);

    if (showGrid) {
      const cell = Math.max(28, scale * 0.12);
      ctx.strokeStyle = "rgba(225, 29, 72, 0.18)";
      ctx.lineWidth = 1;
      for (let x = cx % cell; x < w; x += cell) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = cy % cell; y < h; y += cell) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    }

    ctx.strokeStyle = "rgba(255, 255, 255, 0.07)";
    ctx.lineWidth = 1;
    [0.21, 0.285, 0.39].forEach((r) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r * scale, 0, Math.PI * 2);
      ctx.stroke();
    });

    ctx.fillStyle = "rgba(156, 163, 175, 0.65)";
    for (let i = 0; i < ASTEROID_COUNT; i++) {
      const px = cx + Math.cos(astAngle[i]) * astR[i] * scale;
      const py = cy + Math.sin(astAngle[i]) * astR[i] * scale;
      ctx.beginPath();
      ctx.arc(px, py, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    const earthX = Math.cos(simTime * 0.72) * 0.21;
    const earthY = Math.sin(simTime * 0.72) * 0.21;
    const moonX = earthX + Math.cos(simTime * 2.55) * 0.056;
    const moonY = earthY + Math.sin(simTime * 2.55) * 0.056;
    const marsX = Math.cos(simTime * 0.39 + Math.PI) * 0.39;
    const marsY = Math.sin(simTime * 0.39 + Math.PI) * 0.39;

    const rdx = earthX - scout.x;
    const rdy = earthY - scout.y;
    const rLen = Math.hypot(rdx, rdy) || 1;
    const ndx = rdx / rLen;
    const ndy = rdy / rLen;
    const sunHit = rayCircleHit(scout.x, scout.y, ndx, ndy, 0, 0, 0.048);
    const blocked = sunHit !== null && sunHit < rLen;
    const hitDist = blocked ? sunHit : rLen;

    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = blocked ? "rgba(244, 63, 94, 0.85)" : "rgba(16, 185, 129, 0.75)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + scout.x * scale, cy + scout.y * scale);
    ctx.lineTo(cx + (scout.x + ndx * hitDist) * scale, cy + (scout.y + ndy * hitDist) * scale);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = "rgba(56, 189, 248, 0.28)";
    ctx.beginPath();
    ctx.moveTo(cx + earthX * scale, cy + earthY * scale);
    ctx.lineTo(cx + moonX * scale, cy + moonY * scale);
    ctx.stroke();

    // Sun
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath();
    ctx.arc(cx, cy, 9.5, 0, Math.PI * 2);
    ctx.fill();

    // Earth & Moon
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(cx + earthX * scale, cy + earthY * scale, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e5e7eb";
    ctx.beginPath();
    ctx.arc(cx + moonX * scale, cy + moonY * scale, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Mars
    ctx.fillStyle = "#fb7185";
    ctx.beginPath();
    ctx.arc(cx + marsX * scale, cy + marsY * scale, 5.2, 0, Math.PI * 2);
    ctx.fill();

    // Scout
    ctx.fillStyle = "#10b981";
    ctx.beginPath();
    ctx.arc(cx + scout.x * scale, cy + scout.y * scale, 4, 0, Math.PI * 2);
    ctx.fill();

    if (simStats) {
      simStats.textContent = `tick ${tick} · los ${blocked ? "blocked" : "clear"}`;
    }
  }

  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min((ts - lastTs) / 1000, 0.05);
    lastTs = ts;
    if (playing) stepSim(dt);
    renderSim();
    requestAnimationFrame(loop);
  }

  if (canvas && ctx) {
    resizeCanvas();
    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(resizeCanvas).observe(canvas);
    } else {
      window.addEventListener("resize", resizeCanvas);
    }
    requestAnimationFrame(loop);
  }

  if (btnPlayPause) {
    btnPlayPause.addEventListener("click", () => {
      playing = !playing;
      btnPlayPause.textContent = playing ? "Pause" : "Play";
      btnPlayPause.classList.toggle("active", playing);
    });
  }

  if (btnToggleGrid) {
    btnToggleGrid.addEventListener("click", () => {
      showGrid = !showGrid;
      btnToggleGrid.classList.toggle("active", showGrid);
      btnToggleGrid.setAttribute("aria-pressed", String(showGrid));
    });
  }

  if (btnReset) {
    btnReset.addEventListener("click", () => {
      resetSim();
      renderSim();
    });
  }

  // ---------------------------------------------------------------------------
  // Five Runnable Examples
  // ---------------------------------------------------------------------------
  const examples = [
    {
      name: "vein_arena",
      cmd: "blood run vein_arena.main",
      desc: "120-tick 2D arena combining scene hierarchy, SoA physics, impulse contacts, raycast LOS, spatial audio, HUD audit, SVG output, and playtest assertions.",
    },
    {
      name: "dungeon_crawler",
      cmd: "blood run dungeon_crawler.main",
      desc: "Seeded procedural dungeon with room connectivity check, A* pathfinding, eased hero tweens, radial particle burst, coin SFX, and HUD progress bars.",
    },
    {
      name: "voxel_scout",
      cmd: "blood run voxel_scout.main",
      desc: "3D scene with falling crate and bouncing scout sphere, 3D spatial hash, target raycast, perspective SVG projection, and network delta sync.",
    },
    {
      name: "quest_world",
      cmd: "blood run quest_world.main",
      desc: "Village courtyard courier with A* detour, behavior tree and utility AI, branching dialogue reachability audit, quest log, and v1-to-v2 save migration.",
    },
    {
      name: "orbit_sim",
      cmd: "blood run orbit_sim.main",
      desc: "Solar system with parent-child orbital transforms (Sun, Earth, Moon, Mars), 96 SoA asteroids, phase cleanup, checkpoint rollback, and ASCII output.",
    },
  ];

  const examplesGrid = document.getElementById("examplesGrid");
  if (examplesGrid) {
    examplesGrid.innerHTML = examples
      .map(
        (ex, i) => `
      <article class="example-card">
        <h3>${escapeHtml(ex.name)}</h3>
        <p>${escapeHtml(ex.desc)}</p>
        <div class="cmd-row">
          <code id="exCmd${i}">${escapeHtml(ex.cmd)}</code>
          <button type="button" class="copy-btn" data-copy-target="exCmd${i}">Copy</button>
        </div>
      </article>`
      )
      .join("");
    examplesGrid.querySelectorAll(".copy-btn[data-copy-target]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const el = document.getElementById(btn.dataset.copyTarget);
        if (el) copyText(el.textContent.trim(), btn);
      });
    });
  }

  // ---------------------------------------------------------------------------
  // Tabbed Game Code Snippets (real Blood code from examples/ & pkg/)
  // ---------------------------------------------------------------------------
  const snippets = [
    {
      label: "Minimal Loop",
      file: "my_game/main.blood",
      desc: "Spawn a player, step 2D physics, and render a frame with Vein's fluent APIs.",
      code: `namespace my_game

pub fn main() needs { std.sys.Stdio } {
    let app = vein_app.App.new().with_fixed_hz(60u32)
    app.add_plugin(vein_app.DefaultPlugins {})

    let player = vein_app.spawn_at(mut app, vein_math.vec2(0.0f32, 0.0f32))
    let world = vein_physics.Physics2D.new()
    let body = world.add(
        vein_physics.Body2D.dynamic_at(vein_math.vec2(0.0f32, 0.0f32))
            .velocity(vein_math.vec2(48.0f32, 0.0f32))
            .mass(1.0f32)
            .bounce(0.8f32),
    )

    for _ in 0..60u64 {
        world.step(1.0f32 / 60.0f32)
    }
    vein_app.step_ticks(mut app, 60u64)
    vein_app.set_position(mut app, player, world.pos(body))

    let svg = vein_render.Canvas2D.new(1280.0f32, 720.0f32)
        .clear(vein_render.Color.rgb(18u8, 22u8, 30u8))
        .circle(world.pos(body), 12.0f32, vein_render.Color.cyan())
        .to_svg()

    provide { vein_app.StdioRenderer } {
        vein_app.Renderer.submit_frame(60u64, svg)
    }
}`,
    },
    {
      label: "Scene",
      file: "examples/vein_arena/main.blood",
      desc: "Build a parent-child scene hierarchy and spawn it into app.world.",
      code: `let player = vein_scene.SceneNode.new("Player")
    .with_xyz(-90.0f32, 0.0f32, 0.0f32)
    .with_tag(1u32)
    .with_component(vein_app.COMPONENT_TRANSFORM)
    .with_component(vein_app.COMPONENT_GLOBAL_TRANSFORM)

let beacon = vein_scene.SceneNode.new("Beacon")
    .with_xyz(0.0f32, -72.0f32, 0.0f32)
    .with_tag(6u32)
    .with_component(vein_app.COMPONENT_TRANSFORM)

let root = vein_scene.SceneNode.new("ArenaRoot")
    .with_xyz(0.0f32, 0.0f32, 0.0f32)
    .with_component(vein_app.COMPONENT_TRANSFORM)
    .with_component(vein_app.COMPONENT_GLOBAL_TRANSFORM)
    .with_child(move player)
    .with_child(move beacon)

let spawned = vein_scene.spawn_scene(
    mut app.world,
    vein_scene.Scene.new("VeinArena", move root),
)`,
    },
    {
      label: "Physics",
      file: "examples/vein_arena/main.blood",
      desc: "Step SoA rigid bodies, resolve sorted contacts, and cast a line-of-sight ray.",
      code: `let rigid = vein_physics.RigidBody2D.SoA.with_capacity(6u64)
rigid.push(vein_physics.RigidBody2D.dynamic(-90.0f32, 0.0f32, 32.0f32, 6.0f32, 2.0f32, 0.85f32))
rigid.push(vein_physics.RigidBody2D.static_body(0.0f32, -140.0f32, 0.90f32))

vein_physics.step_physics_soa(mut rigid, 1.0f32 / 60.0f32, 0.0f32, 0.01f32)
let contacts = vein_physics.detect_contacts_sorted(bodies.view_of())
for c in contacts.view_of() {
    let _ = vein_physics.resolve_impulse_soa(mut rigid, ia, ib, c)
}

let los_hit = try {
    vein_physics.raycast_2d(
        bodies.view_of(), ox, oy, dir.x, dir.y, 500.0f32, LAYER_SOLID,
    )?
} catch {
    vein_physics.PhysicsError.ZeroDirectionRay => .None,
    vein_physics.PhysicsError.InvalidCellSize => .None,
    vein_physics.PhysicsError.NegativeMaxDist => .None,
}`,
    },
    {
      label: "Dungeon & Nav",
      file: "examples/dungeon_crawler/main.blood",
      desc: "Generate a connected dungeon, find an A* path, tween movement, and burst particles.",
      code: `let (grid, rooms) = vein_procgen.generate_dungeon(2026u64, 32u32, 18u32, 8u32)
let (sx, sy) = rooms[0u64].center()
let (tx, ty) = rooms[rooms.len() - 1u64].center()
let start = vein_nav.GridPos.new(sx, sy)
let goal = vein_nav.GridPos.new(tx, ty)

let reachability = vein_nav.audit_reachability(grid, start, targets.view_of())
let path = vein_nav.find_path_grid(grid, start, goal, false)

let bank = vein_anim.TweenTrack.SoA.new()
bank.push(vein_anim.TweenTrack.new(cur_x, next_x, 0.25f32, .EaseInOutCubic, false))
let _ = vein_anim.step_tweens_soa(mut bank, 0.05f32)

let particles = vein_particles.ParticleBank.new()
particles.emit_burst(px, py, 24u32, 90.0f32, 0.8f32, 4.0f32, 255u8, 215u8, 64u8, 255u8)
let _ = particles.step_soa(0.05f32, 45.0f32)`,
    },
    {
      label: "Combat & Items",
      file: "pkg/vein_combat & pkg/vein_inventory",
      desc: "Clamp HP, mitigate damage by kind, and craft items atomically within slot/weight limits.",
      code: `let hero = vein_combat.CombatStats.new(100.0f32, 100.0f32, 18.0f32, 6.0f32, 0.25f32, 2.0f32)
let slime = vein_combat.CombatStats.new(60.0f32, 60.0f32, 8.0f32, 4.0f32, 0.05f32, 1.5f32)

let dmg = vein_combat.compute_damage(hero, slime, 12.0f32, .Physical, false)
let _ = slime.apply_damage(dmg)

let cooldowns = vein_combat.CooldownMap.new()
if cooldowns.is_ready(1u32) {
    let _ = cooldowns.trigger(1u32, 1.5f32)
}

let inv = vein_inventory.Inventory.new(8u64, 50.0f32)
let _ = inv.add_item(defs.view_of(), 1u32, 4u32)
let crafted = vein_inventory.craft(mut inv, defs.view_of(), potion_recipe)`,
    },
    {
      label: "AI, Dialogue & Save",
      file: "examples/quest_world/main.blood",
      desc: "Tick a behavior tree, audit branching dialogue for dead ends, update quests, and migrate saves.",
      code: `let bt = vein_ai.BehaviorTree.new()
let has_quest = bt.add_node("has_quest", .Condition { key: COND_HAS_QUEST })
let deliver = bt.add_node("deliver_relic", .Action { id: ACT_DELIVER_RELIC })
let seq = bt.add_node("deliver_seq", .Sequence { children: seq_children })
bt.set_root(seq)

let dialogue_audit = vein_dialogue.audit_dialogue_graph(dialogue)
let quest_log = vein_dialogue.QuestLog.new()
quest_log.start(QUEST_SHRINE_DELIVERY)
if bt_result.status == .Success && dialogue_audit.is_clean() {
    quest_log.complete(QUEST_SHRINE_DELIVERY)
}

let migrated = try { vein_save.migrate_to_latest(mut legacy_slot)? } catch {
    vein_save.SaveError.ChecksumMismatch => vein_save.SaveSlot.new(0u32),
    vein_save.SaveError.UnsupportedVersion => vein_save.SaveSlot.new(0u32),
    vein_save.SaveError.CorruptJson => vein_save.SaveSlot.new(0u32),
}
let json = vein_save.encode_save_json(migrated)`,
    },
    {
      label: "3D & Net",
      file: "examples/voxel_scout/main.blood",
      desc: "Step 3D rigid bodies, render a perspective SVG snapshot, encode state deltas, and fill voxels.",
      code: `vein_physics3d.step_physics3d_soa(mut bodies, 1.0f32 / 60.0f32, -9.81f32, 0.15f32)

let cam = vein_render3d.Camera3D.new(
    vein_math.Vec3.new(6.5f32, 5.0f32, 9.0f32),
    vein_math.Vec3.new(0.0f32, 2.0f32, -2.5f32),
    1280.0f32,
    720.0f32,
)
let svg = vein_render3d.render_svg_3d(dl, cam, vein_render.Color.rgb(16u8, 22u8, 36u8))

let delta = vein_net.encode_delta(snap_before, snap_after)
let reconstructed = vein_net.apply_delta(snap_before, delta)

let chunk = vein_voxel.VoxelChunk.new()
let _ = chunk.fill_box(0, 0, 0, 15, 2, 15, 1u16)
let exposed = chunk.count_exposed_faces()`,
    },
    {
      label: "Audio & UI",
      file: "examples/dungeon_crawler/main.blood",
      desc: "Mix spatial sound effects into a PCM buffer and verify HUD layout has zero overlaps.",
      code: `let mixer = vein_audio.AudioMixer.new()
mixer.set_bus_volume(.Master, 0.7f32)?
mixer.set_bus_volume(.Sfx, 0.8f32)?
mixer.play_spatial(
    vein_audio.sfx_coin(),
    .Sfx,
    listener_x, listener_y,
    tx, ty,
    24.0f32,
    44100u32,
)?
let probe = vein_audio.render_samples(mut mixer, 44100u32, 2048u32)?

let tree = vein_ui.UiTree.new()
let root = tree.add_root(1u64, "HUD", .Row, 1280.0f32, 72.0f32, 12.0f32, 16.0f32, 0.0f32)
let layout = vein_ui.compute_layout(tree, root, 1280.0f32, 720.0f32)
let audit = vein_ui.audit_layout(layout)`,
    },
    {
      label: "Playtest",
      file: "examples/vein_arena/main.blood",
      desc: "Check entity bounds, hierarchy cycles, UI layout, and frame changes inside blood test.",
      code: `let scenario = vein_playtest.PlaytestScenario.new("arena_autonomous_smoke", 1001u64)
    .with_action(.WaitTicks(120u32))
    .with_action(.MoveInput { dx: 1.0f32, dy: 0.0f32 })
    .with_expect(.EntityCountAtLeast(6u64))
    .with_expect(.NoHierarchyCycles)
    .with_expect(.UiAuditClean)
    .with_expect(.BodyInsideBounds {
        index: IDX_PLAYER,
        min_x: -260.0f32,
        max_x: 260.0f32,
        min_y: -160.0f32,
        max_y: 160.0f32,
    })
    .with_expect(.FrameHashChanged)

let report = vein_playtest.evaluate_scenario(scenario, snap)
assert report.passed`,
    },
  ];

  function highlightBlood(raw) {
    let html = escapeHtml(raw);
    html = html.replace(/(\/\/.*)/g, '<span class="tok-cm">$1</span>');
    html = html.replace(/("(?:\\.|[^"\\])*")/g, '<span class="tok-str">$1</span>');
    html = html.replace(/\b(let|mut|move|for|in|if|else|try|catch|pub|fn|struct|enum|return|assert)\b/g, '<span class="tok-kw">$1</span>');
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
  // 27-Package Table
  // ---------------------------------------------------------------------------
  const packages = [
    { name: "vein_math", group: "core", caps: "[]", use: "Vec2/3/4, vec2/vec3, lerpf/clampf/move_towards, Spring1D/Spring2D, Quat, Mat4, Transform, BodyState2D.SoA, Fixed32/FixedVec2, curves" },
    { name: "vein_ecs", group: "core", caps: "[]", use: "Entities, BlueprintRegistry, Timer/Stopwatch/TimerBank, masks, ChildOf, forbid_pair, schedules, SparseSet/RingBuffer, checkpoints" },
    { name: "vein_scene", group: "core", caps: "[]", use: "SceneBuilder, SceneNode trees, bottom-up OnReady, JSON serialization, PrefabCatalog templates" },
    { name: "vein_inspect", group: "core", caps: "[]", use: "JSON-RPC 2.0 queries for world summary, entities, schedules, invariants, and batch calls" },
    { name: "vein_app", group: "core", caps: "[.Clock, .Fs, .Stdio]", use: "App loop, spawn_at/position_of/set_position/step_ticks, FixedTime, AppState, DespawnOnExit, InputState, ActionMap, Clock.Test / MemFs" },

    { name: "vein_physics", group: "2d", caps: "[]", use: "Body2D/Physics2D/BodyHandle, RigidBody2D.SoA, SpatialHash2D, contacts, impulse solver, raycast_2d, TriggerTracker2D, constraints, CCD" },
    { name: "vein_render", group: "2d", caps: "[]", use: "Canvas2D, Camera2D, CameraRig2D (follow/deadzone/shake), z-sorted DrawList, SpriteAtlas, primitives, 2D lighting, SVG snapshots" },
    { name: "vein_ui", group: "2d", caps: "[]", use: "UiBuilder, flex layout (UiTree), hit-testing, widgets, layout audit, WCAG contrast check" },
    { name: "vein_audio", group: "2d", caps: "[]", use: "Sound/play_sound/play_sound_at, AudioMixer, spatial pan/attenuation, PcmProbe, ADSR/lowpass/delay/soft-clip DSP, StepSequencer/midi_to_hz" },
    { name: "vein_anim", group: "2d", caps: "[]", use: "TweenTrack.SoA, EaseKind easing curves, keyframe tracks, animation state machines" },
    { name: "vein_tilemap", group: "2d", caps: "[]", use: "Dense 2D TileGrid, compute_bitmask4/compute_bitmask8, solid flags, rectangular fills, ASCII preview, connectivity check" },
    { name: "vein_particles", group: "2d", caps: "[]", use: "ParticleBank emitter, radial bursts, gravity stepping, DrawList integration" },
    { name: "vein_nav", group: "2d", caps: "[]", use: "4/8-way A* grid pathfinding, BFS distance fields, FlowField2D, reachability checks" },
    { name: "vein_procgen", group: "2d", caps: "[]", use: "Seeded PRNG, 2D value/fBM noise, WfcRules/solve_wfc, weighted tables, dungeon generator, heightmap terrain" },

    { name: "vein_physics3d", group: "3d", caps: "[]", use: "Physics3D/Body3D, RigidBody3D.SoA, SpatialHash3D, sphere/AABB contacts, raycast_3d" },
    { name: "vein_render3d", group: "3d", caps: "[]", use: "Canvas3D, Camera3D perspective projection, frustum culling, depth-sorted DrawList3D, 3D SVG snapshots" },
    { name: "vein_voxel", group: "3d", caps: "[]", use: "16x16x16 VoxelChunk, fill_box, solid count, exposed-face culling, greedy_mesh_chunk/MergedQuad, 3D air connectivity" },

    { name: "vein_ai", group: "gameplay", caps: "[]", use: "Behavior trees, utility scoring, plan_goap/GoapAction, JSON decision traces, 2D steering and boids" },
    { name: "vein_dialogue", group: "gameplay", caps: "[]", use: "DialogueGraph, FlagStore/ConditionalChoice, QuestLog, reachability/contradiction audit" },
    { name: "vein_save", group: "gameplay", caps: "[]", use: "Versioned SaveSlot storage, FNV-1a checksums, JSON encode/decode, v1 -> v2 migrations" },
    { name: "vein_net", group: "gameplay", caps: "[]", use: "WorldNetSnapshot, delta packets, snapshot hashing, interest culling, NetInputBuffer/check_state_sync" },
    { name: "vein_combat", group: "gameplay", caps: "[]", use: "CombatStats, CombatTimeline/AttackFrameData, DamageKind mitigation, crits, DoT StatusEffect stepping, CooldownMap" },
    { name: "vein_inventory", group: "gameplay", caps: "[]", use: "ItemDef, ItemStack, LootTable, slot/weight-capped Inventory, transactional Recipe crafting" },
    { name: "vein_i18n", group: "gameplay", caps: "[]", use: "LocaleCatalog, fallback lookup, template formatting, missing-key audit" },
    { name: "vein_profiler", group: "gameplay", caps: "[]", use: "FrameProfiler ring buffer, p95 frame budget check, TelemetryRegistry counters and gauges" },
    { name: "vein_console", group: "gameplay", caps: "[]", use: "Developer command tokenizer, ConsoleRegistry, prefix autocomplete, help JSON" },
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
