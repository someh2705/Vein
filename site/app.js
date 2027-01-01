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
  // Compact 3-tab real App + Plugin + typed Access code preview
  // ---------------------------------------------------------------------------
  const snippets = [
    {
      label: "coin_cascade",
      file: "examples/coin_cascade/main.blood",
      desc: "Typed Component/Resource Access, HeadlessPlugin, and explicit system params.",
      code: `@derive(Copy, std.SoA, Show)
pub struct Coin { pub kind: u32, pub radius: f32 }
impl vein_ecs.Component for Coin { fn type_key() -> str { "coin_cascade::Coin" } }

impl vein_app.Plugin for CoinCascadePlugin {
    fn name(_p: CoinCascadePlugin) -> str { "CoinCascadePlugin" }
    fn build(_p: CoinCascadePlugin, mut app: vein_app.App) {
        let s_disp = app.register_system(.FixedUpdate, "coin_dispenser", vein_ecs.Access.new()
            .write<Coin>().res_mut<Dispenser>().res_mut<Physics2DRes>().res_mut<CascadeRng>())
        let s_gear = app.register_system(.FixedUpdate, "gear_motor", vein_ecs.Access.new()
            .read<Gear>().res_mut<Physics2DRes>())
        let s_phys = app.register_system(.FixedUpdate, "physics_2d", vein_ecs.Access.new()
            .read<Coin>().read<Gear>().res_mut<Physics2DRes>().res_mut<PhysicsStatsRes>())
        let chain = [s_disp, s_gear, s_phys]
        app.order_chain(.FixedUpdate, chain)
    }
}

let _ = vein_app.App.new()
    .with_plugin(vein_app.DefaultPlugins {})
    .with_plugin(vein_app.HeadlessPlugin.new(spec.total_ticks, 60u32))
    .with_plugin(CoinCascadePlugin {})
    .run_stages({ ctx, mut _ctrl => match ctx.label {
        .FixedUpdate => { coin_dispenser_system(mut coins, mut disp, mut world, mut rng); gear_motor_system(gears, mut world); ... },
        .PostUpdate => if stream || ctx.is_last_tick { let _ = raster_frame_system(world, spec, mut bufs) },
        _ => {},
    } })?`,
    },
    {
      label: "glass_room",
      file: "examples/glass_room/main.blood",
      desc: "One-shot HeadlessPlugin.once() pipeline for raw unbiased 128 SPP path tracing.",
      code: `impl vein_app.Plugin for GlassRoomPlugin {
    fn name(_p: GlassRoomPlugin) -> str { "GlassRoomPlugin" }
    fn build(_p: GlassRoomPlugin, mut app: vein_app.App) {
        let _ = app.register_system(.Startup, "build_chamber", vein_ecs.Access.new()
            .res<RenderPreset>().res<ChamberDims>().res_mut<SceneRes>())
        let _ = app.register_system(.Update, "render_frame", vein_ecs.Access.new()
            .res<SceneRes>().res<RenderPreset>().res_mut<FrameRes>())
        let _ = app.register_system(.PostUpdate, "write_ppm", vein_ecs.Access.new()
            .res<SceneRes>().res<FrameRes>().res<RenderPreset>())
    }
}

let _ = vein_app.App.new()
    .with_plugin(vein_app.DefaultPlugins {})
    .with_plugin(vein_app.HeadlessPlugin.once())
    .with_plugin(GlassRoomPlugin {})
    .run_stages({ ctx, mut _ctrl => match ctx.label {
        .Startup => scene_opt = .Some(build_chamber_system(preset, dims)),
        .Update => if scene_opt is .Some(sc) { ... render_frame_system(sc, preset) ... },
        .PostUpdate => { ... write_ppm_system(sc, img, preset, trace_ns, eff_workers, write_output, output_path) ... },
        _ => {},
    } })?`,
    },
    {
      label: "ocean_balls",
      file: "examples/ocean_balls/main.blood",
      desc: "4,096-ball buoyancy, broadphase benchmark, and parallel ocean rendering.",
      code: `impl vein_app.Plugin for OceanBallsPlugin {
    fn name(_p: OceanBallsPlugin) -> str { "OceanBallsPlugin" }
    fn build(_p: OceanBallsPlugin, mut app: vein_app.App) {
        let _ = app.register_system(.FixedUpdate, "ocean_physics", vein_ecs.Access.new()
            .res_mut<BuoyancyWorldRes>().res<WaveFieldRes>().res<BuoyancyCfgRes>().res<OceanSimSpec>())
        let s_bench = app.register_system(.PostUpdate, "broadphase_bench", vein_ecs.Access.new()
            .res<BuoyancyWorldRes>().res<OceanSimSpec>().res_mut<BroadphaseComparison>())
        let s_ren = app.register_system(.PostUpdate, "ocean_render", vein_ecs.Access.new()
            .res<BuoyancyWorldRes>().res<WaveFieldRes>().res<OceanRenderSpec>())
        app.order_before(.PostUpdate, s_bench, s_ren)
    }
}

let _ = vein_app.App.new()
    .with_plugin(vein_app.DefaultPlugins {})
    .with_plugin(vein_app.HeadlessPlugin.new(spec.sim.ticks.to_u64(), 60u32))
    .with_plugin(OceanBallsPlugin {})
    .run_stages({ ctx, mut _ctrl => ... })?`,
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
