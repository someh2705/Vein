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
  // Compact 3-tab compile-time ECS derive + zero-match Runner code preview
  // ---------------------------------------------------------------------------
  const snippets = [
    {
      label: "coin_cascade",
      file: "examples/coin_cascade/main.blood",
      desc: "Derived SoA Components, compile-time Schedule validation, and zero-match Runner.run_fixed.",
      code: `@derive(Copy, std.SoA, Show, vein_ecs.Component)
pub struct Coin { pub kind: u32, pub radius: f32 }

@derive(vein_ecs.System)
pub fn coin_dispenser_system(
    mut coins: Coin.SoA, mut disp: Dispenser,
    mut physics: vein_physics.PhysicsWorld2DRot, mut rng: CascadeRng,
) { ... }

@derive(vein_app.Plugin)
pub struct CoinCascadePlugin {
    fixed_update: (coin_dispenser_system.System, gear_motor_system.System, physics_2d_system.System),
    post_update: raster_frame_system.System,
}

@derive(vein_app.Schedule)
pub struct CoinCascadeSchedule { world: CascadeWorld, plugins: CoinCascadePlugin }

let done = vein_app.Runner.headless(spec.total_ticks, 60u32).run_fixed(
    move world,
    { mut w, move _time => {
        coin_dispenser_system(mut w.coins, mut w.disp, mut w.physics, mut w.rng)
        gear_motor_system(w.gears, mut w.physics)
        physics_2d_system(mut w.physics, w.cfg, w.spec, mut w.stats, mut w.timings)
    } },
    { mut w, move _time, move frame, mut _ctrl =>
        raster_frame_system(w.physics, w.spec, w.stream, frame, mut w.bufs, mut w.timings)
    },
)`,
    },
    {
      label: "glass_room",
      file: "examples/glass_room/main.blood",
      desc: "One-shot Runner.once() pipeline for raw unbiased 128 SPP path tracing.",
      code: `@derive(vein_app.Plugin)
pub struct GlassRoomPlugin {
    startup: build_chamber_system.System,
    update: render_frame_system.System,
    post_update: write_ppm_system.System,
}

@derive(vein_app.Schedule)
pub struct GlassRoomSchedule { world: GlassRoomWorld, plugins: GlassRoomPlugin }

let done = vein_app.Runner.once().run_stages(
    move world,
    { mut w => build_chamber_system(w.preset, w.dims, mut w.scene) },
    { mut _w, move _time => {} },
    { mut w, move _time, move _frame, mut _ctrl =>
        render_frame_system(w.scene, w.preset, mut w.image, mut w.metrics)
    },
    { mut w, move _time, move _frame, mut _ctrl =>
        write_ppm_system(w.scene, w.image, w.preset, mut w.metrics, w.write_output, w.output_path, mut w.report)
    },
)`,
    },
    {
      label: "ocean_balls",
      file: "examples/ocean_balls/main.blood",
      desc: "4,096-ball buoyancy, broadphase benchmark, and parallel ocean rendering.",
      code: `@derive(vein_app.Plugin)
pub struct OceanBallsPlugin {
    fixed_update: ocean_physics_system.System,
    post_update: (broadphase_bench_system.System, ocean_render_system.System),
}

@derive(vein_app.Schedule)
pub struct OceanSchedule { world: OceanWorld, plugins: OceanBallsPlugin }

let done = vein_app.Runner.headless(spec.sim.ticks.to_u64(), 60u32).run_fixed(
    move world,
    { mut w, move _time =>
        ocean_physics_system(mut w.physics, w.waves, w.cfg, w.sim, mut w.metrics)
    },
    { mut w, move _time, move frame, mut _ctrl => {
        broadphase_bench_system(w.physics, w.sim, frame, mut w.bp_cmp)
        ocean_render_system(w.physics, w.waves, w.materials, w.render, frame, mut w.image, mut w.metrics)
    } },
)`,
    },
  ];

  function highlightBlood(raw) {
    let html = escapeHtml(raw);
    html = html.replace(/(\/\/.*)/g, '<span class="tok-cm">$1</span>');
    html = html.replace(/("(?:\\.|[^"\\])*")/g, '<span class="tok-str">$1</span>');
    html = html.replace(/\b(let|mut|move|for|in|if|else|try|catch|pub|priv|fn|struct|enum|layer|fails|return|assert|needs|provide)\b/g, '<span class="tok-kw">$1</span>');
    html = html.replace(/\b(0b[01]+u64|\d+(?:\.\d+)?(?:f32|f64|u8|u16|u32|u64|i32|i64)?)\b/g, '<span class="tok-num">$1</span>');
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
})();
