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
      label: "Coin Cascade",
      file: "examples/coin_cascade/main.blood",
      desc: "Engine-managed memory layout, automatic system registration, and 1-line physics and rendering plugins.",
      code: `@derive(Copy, std.SoA, Show, vein_ecs.Component)
pub struct Coin { pub kind: u32, pub radius: f32 }

@derive(vein_ecs.System)
pub fn coin_dispenser_system(
    mut coins: Coin.SoA, mut disp: Dispenser,
    mut physics_2d: osteon.Physics2DState, mut rng: CascadeRng,
) { ... }

@derive(vein_app.Game)
pub struct CoinCascadeGame {
    fixed_update: (coin_dispenser_system.System, gear_motor_system.System),
    update: sync_2d_scene_system.System,
    plugins: (osteon.Physics2DPlugin, ichor.Render2DPlugin),
}

// Vein synthesizes CoinCascadeGame.World and compiled stage runners:
world = CoinCascadeGame.step_fixed(move world)
world = CoinCascadeGame.step_update(move world)`,
    },
    {
      label: "Nordic Dining",
      file: "examples/nordic_dining/main.blood",
      desc: "Drop in the 3D rendering plugin and a camera system — no manual buffers or pipeline wiring.",
      code: `@derive(vein_ecs.System)
pub fn walkthrough_camera_system(
    mut rig: WalkthroughRig,
    mut render_3d: ichor.Render3DState,
) { ... }

@derive(vein_app.Game)
pub struct NordicDiningGame {
    pre_update: walkthrough_camera_system.System,
    plugins: ichor.Render3DPlugin,
}

world = NordicDiningGame.step_startup(move world)
world = NordicDiningGame.step_update(move world)`,
    },
    {
      label: "Glass Room",
      file: "examples/glass_room/main.blood",
      desc: "Real-time 3D path tracing in three lines with zero manual world or pipeline definitions.",
      code: `@derive(vein_app.Game)
pub struct GlassRoomGame {
    plugins: ichor.PathTrace3DPlugin,
}

for _fi in 0u64..frames {
    world = GlassRoomGame.step_update(move world)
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
