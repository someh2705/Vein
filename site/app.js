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
  // Compact 3-tab real ECS code preview
  // ---------------------------------------------------------------------------
  const snippets = [
    {
      label: "coin_cascade",
      file: "examples/coin_cascade/main.blood",
      desc: "SoA components, StageSystem effect layer, and 3-stage parallel plan.",
      code: `@derive(Copy, std.SoA, Show)
pub struct Coin {
    pub kind: u32,
    pub radius: f32,
}

priv layer CascadeSystems: vein_ecs.StageSystem needs { CascadeSlot } {
    fn run(sys_id: u64) -> u64 { CascadeSlot.run_stage(sys_id); sys_id }
}

pub fn build_cascade_plan() -> (vein_ecs.ParallelStagePlan, u64, u64, u64, u64) fails { vein_ecs.ScheduleError } {
    let sched = vein_ecs.Schedule.for_label(.FixedUpdate)
    let s_disp = sched.add_system("coin_dispenser", vein_ecs.AccessSet.write(vein_ecs.AccessSet.bit(0u32)))
    let s_gear = sched.add_system("gear_motor", vein_ecs.AccessSet.write(vein_ecs.AccessSet.bit(1u32)))
    let s_phys = sched.add_system("physics_2d", vein_ecs.AccessSet.read_write(0b11u64, 0b111u64))
    let s_draw = sched.add_system("raster_frame", vein_ecs.AccessSet.read(0b111u64))
    sched.before(s_disp, s_phys)
    sched.before(s_gear, s_phys)
    sched.before(s_phys, s_draw)
    (vein_ecs.ParallelStagePlan.compile(sched)?, s_disp, s_gear, s_phys, s_draw)
}`,
    },
    {
      label: "glass_room",
      file: "examples/glass_room/main.blood",
      desc: "3-stage raw QMC + NEE path-tracing pipeline compiled into flat CSR.",
      code: `pub fn build_pipeline_plan() -> (vein_ecs.ParallelStagePlan, u64, u64, u64) fails { vein_ecs.ScheduleError } {
    let sched = vein_ecs.Schedule.for_label(.Update)
    let b_scene = vein_ecs.AccessSet.bit(COMP_SCENE)
    let b_frame = vein_ecs.AccessSet.bit(COMP_FRAME)
    let b_metrics = vein_ecs.AccessSet.bit(COMP_METRICS)
    let s_build = sched.add_system("build_chamber_system", vein_ecs.AccessSet.write(b_scene))
    let s_render = sched.add_system("render_frame_system", vein_ecs.AccessSet.read_write(b_scene, b_frame))
    let s_write = sched.add_system("write_ppm_system", vein_ecs.AccessSet.read_write(b_frame, b_metrics))
    sched.before(s_build, s_render)
    sched.before(s_render, s_write)
    (vein_ecs.ParallelStagePlan.compile(sched)?, s_build, s_render, s_write)
}`,
    },
    {
      label: "ocean_balls",
      file: "examples/ocean_balls/main.blood",
      desc: "Ocean physics, broadphase benchmark, and parallel PBR render stages.",
      code: `pub fn build_ocean_plan() -> (vein_ecs.ParallelStagePlan, u64, u64, u64) fails { vein_ecs.ScheduleError } {
    let sched = vein_ecs.Schedule.for_label(.Update)
    let b_phys = vein_ecs.AccessSet.bit(COMP_PHYSICS)
    let b_bench = vein_ecs.AccessSet.bit(COMP_BROADPHASE_BENCH)
    let b_frame = vein_ecs.AccessSet.bit(COMP_FRAME)
    let s_phys = sched.add_system("ocean_physics_system", vein_ecs.AccessSet.write(b_phys))
    let s_bench = sched.add_system("broadphase_bench_system", vein_ecs.AccessSet.read_write(b_phys, b_bench))
    let s_ren = sched.add_system("ocean_render_system", vein_ecs.AccessSet.read_write(b_bench, b_frame))
    sched.before(s_phys, s_bench)
    sched.before(s_bench, s_ren)
    (vein_ecs.ParallelStagePlan.compile(sched)?, s_phys, s_bench, s_ren)
}`,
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
