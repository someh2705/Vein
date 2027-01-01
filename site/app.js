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
      label: "Fluent App",
      file: "examples/coin_cascade/main.blood",
      desc: "One unified plugin API, declarative run conditions, and automatic physics-to-render extraction.",
      code: `vein_app.Engine.new(move state)
    .add_plugin(.Physics2D(move physics_2d))
    .add_plugin(.Render2D(move render_2d))
    .add_system(.Startup, setup_cascade_stage)
    .add_system_if(.FixedUpdate, has_remaining_coins, coin_dispenser)
    .add_system(.FixedUpdate, gear_motor)
    .add_system_if(.Update, vein_app.on_last_frame, enable_final_render)
    .run_headless(spec.total_ticks, 60u32)`,
    },
    {
      label: "Scene DSL",
      file: "pkg/vein_scene/vsn.blood",
      desc: "Pure Blood scene blocks with relative spatial placement, unified physics, and non-destructive variants.",
      code: `let room = vein_scene.scene("studio") { mut s =>
    s.material("walnut", .Wood { r: 0.32, g: 0.20, b: 0.12, roughness: 0.34 })
    s.material("ceramic", .Diffuse { r: 0.92, g: 0.90, b: 0.86, roughness: 0.25 })

    s.group("furniture", vein_math.Vec3.zero()) { mut g =>
        g.spawn(VsnNode.box_shape("table", 2.2, 0.08, 1.0, "walnut").on_top_of("floor", 0.72).as_static())
        g.spawn(VsnNode.sphere("bowl", 0.18, "ceramic").on_top_of("table", 0.0).as_dynamic(1.2, 0.3))
    }

    s.variant("evening") { mut v =>
        v.override_material("lamp", .Emissive { r: 1.0, g: 0.72, b: 0.42, intensity: 8.0 })
    }
}`,
    },
    {
      label: "Capillary City",
      file: "examples/infinite_city/main.blood",
      desc: "Engine-managed Streaming & Capillary plugins with tiny, separated ECS components and resources.",
      code: `vein_app.Engine.new((grid, Fleet.new()))
    .add_plugin(.Streaming(vein_ecs.StreamingState.default_20hz(chunk_world_size)))
    .add_plugin(.Capillary(capillary.CapillaryState.new(1u64, 0.05f32, 64u64)))
    .add_system(.Startup, spawn_fleet)
    .add_systems(.FixedUpdate, [drive_vehicles, handoff_and_replicate])
    .run_headless(ticks, 20u32)`,
    },
    {
      label: "3D Walkthrough",
      file: "examples/nordic_dining/main.blood",
      desc: "Real-time 3D lighting and camera motion in the exact same structure.",
      code: `vein_app.Engine.new(WalkthroughRig { frame_idx: 0u64, total_frames: frames, stream })
    .add_plugin(.Render3D(ichor.Render3DState.new(move scene, cfg)))
    .add_system(.PreUpdate, walkthrough_camera_step)
    .run_headless(frames, 30u32)`,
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

  // ---------------------------------------------------------------------------
  // Real Engine HD 60fps 4-Part Capillary Video Chapter Controls
  // ---------------------------------------------------------------------------
  const capVideo = document.getElementById("capillaryVideo");
  const capStatus = document.getElementById("capStatus");
  const chapterBtns = Array.from(document.querySelectorAll(".cap-chapter-btn"));

  const chapterDescriptions = [
    "Part 1 (0:00–0:04) — 4-Peer Distributed Authority: all vehicles colored by live owner cruising the infinite city.",
    "Part 2 (0:04–0:08) — Distance-Scaled Streaming: nearby districts run at full rate while distant blocks step down and auto-unload.",
    "Part 3 (0:08–0:12) — Live Peer 2 Crash: Capillary instantly hands Blue vehicles to surviving peers with zero freeze.",
    "Part 4 (0:12–0:16) — Peer 2 Reconnect: Capillary smoothly rebalances distributable traffic back across all four peers.",
  ];

  function updateActiveChapter(sec) {
    const idx = sec < 4 ? 0 : sec < 8 ? 1 : sec < 12 ? 2 : 3;
    chapterBtns.forEach((btn, i) => {
      btn.classList.toggle("btn-primary", i === idx);
      btn.classList.toggle("btn-secondary", i !== idx);
    });
    if (capStatus) capStatus.textContent = chapterDescriptions[idx];
  }

  if (capVideo && chapterBtns.length > 0) {
    chapterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = Number(btn.dataset.seek || "0");
        capVideo.currentTime = target;
        capVideo.play().catch(() => {});
        updateActiveChapter(target);
      });
    });
    capVideo.addEventListener("timeupdate", () => {
      updateActiveChapter(capVideo.currentTime);
    });
  }
})();
