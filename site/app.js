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
  // Interactive Capillary Distributed Authority & Infinite Streaming Canvas
  // ---------------------------------------------------------------------------
  const canvas = document.getElementById("capillaryCanvas");
  const crashBtn = document.getElementById("capCrashBtn");
  const recoverBtn = document.getElementById("capRecoverBtn");
  const pauseBtn = document.getElementById("capPauseBtn");
  const statusEl = document.getElementById("capStatus");

  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    const CELL = 34;
    const PERIOD = 4;

    const peerColors = ["#ef4444", "#3b82f6", "#f59e0b", "#10b981"];
    const peers = [
      { id: 0, x: 4 * CELL, y: 4 * CELL, vx: 1.35, vy: 0, alive: true },
      { id: 1, x: 12 * CELL, y: 4 * CELL, vx: 0, vy: 1.25, alive: true },
      { id: 2, x: 16 * CELL, y: 8 * CELL, vx: -1.15, vy: 0, alive: true },
      { id: 3, x: 8 * CELL, y: 8 * CELL, vx: 0, vy: -1.3, alive: true },
    ];
    const traffic = [
      { x: 8 * CELL, y: 4 * CELL, vx: 0.75, vy: 0, owner: 0, pulse: 0 },
      { x: 12 * CELL, y: 8 * CELL, vx: 0, vy: -0.7, owner: 1, pulse: 0 },
      { x: 4 * CELL, y: 8 * CELL, vx: 0.8, vy: 0, owner: 2, pulse: 0 },
      { x: 16 * CELL, y: 4 * CELL, vx: 0, vy: 0.75, owner: 3, pulse: 0 },
    ];

    let camX = 8 * CELL;
    let camY = 6 * CELL;
    let paused = false;
    let tick = 0;

    function hash2(x, y) {
      let h = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
    }

    function isRoad(g) {
      return (((g % PERIOD) + PERIOD) % PERIOD) === 0;
    }

    function nearestAlivePeer(wx, wy) {
      let best = null;
      let bestD = Infinity;
      for (const p of peers) {
        if (!p.alive) continue;
        const d = Math.hypot(wx - p.x, wy - p.y);
        if (d < bestD) {
          bestD = d;
          best = p;
        }
      }
      return { peer: best, dist: bestD };
    }

    if (crashBtn && recoverBtn) {
      crashBtn.addEventListener("click", () => {
        peers[1].alive = false;
        crashBtn.disabled = true;
        recoverBtn.disabled = false;
        for (const car of traffic) {
          if (car.owner === 1) {
            const { peer } = nearestAlivePeer(car.x, car.y);
            if (peer) {
              car.owner = peer.id;
              car.pulse = 1.0;
            }
          }
        }
        if (statusEl) {
          statusEl.textContent = "Peer 2 dropped — Capillary recovered its vehicles and territory onto surviving peers with zero interruption.";
        }
      });
      recoverBtn.addEventListener("click", () => {
        peers[1].alive = true;
        crashBtn.disabled = false;
        recoverBtn.disabled = true;
        if (statusEl) {
          statusEl.textContent = "Peer 2 reconnected — Capillary smoothly rebalanced nearby traffic and territory back across all peers.";
        }
      });
    }

    if (pauseBtn) {
      pauseBtn.addEventListener("click", () => {
        paused = !paused;
        pauseBtn.textContent = paused ? "Resume" : "Pause";
      });
    }

    function step() {
      tick += 1;
      for (const p of peers) {
        if (!p.alive) continue;
        p.x += p.vx;
        p.y += p.vy;
        const gx = Math.round(p.x / CELL);
        const gy = Math.round(p.y / CELL);
        if (isRoad(gx) && isRoad(gy) && Math.abs(p.x - gx * CELL) < 1.5 && Math.abs(p.y - gy * CELL) < 1.5) {
          const r = hash2(gx + p.id * 17, gy + Math.floor(tick / 60));
          if (r > 0.65) {
            const spd = Math.hypot(p.vx, p.vy);
            if (Math.abs(p.vx) > 0) {
              p.vx = 0;
              p.vy = r > 0.82 ? spd : -spd;
            } else {
              p.vy = 0;
              p.vx = r > 0.82 ? spd : -spd;
            }
          }
        }
      }

      for (const car of traffic) {
        car.x += car.vx;
        car.y += car.vy;
        if (car.pulse > 0) car.pulse = Math.max(0, car.pulse - 0.03);
        const { peer, dist } = nearestAlivePeer(car.x, car.y);
        if (peer && dist < CELL * 3.2 && car.owner !== peer.id) {
          car.owner = peer.id;
          car.pulse = 1.0;
        }
      }

      const focus = peers.find((p) => p.alive) || peers[0];
      camX += (focus.x - camX) * 0.04;
      camY += (focus.y - camY) * 0.04;
    }

    function draw() {
      ctx.fillStyle = "#0b0e14";
      ctx.fillRect(0, 0, W, H);

      const minGX = Math.floor((camX - W / 2) / CELL) - 1;
      const maxGX = Math.ceil((camX + W / 2) / CELL) + 1;
      const minGY = Math.floor((camY - H / 2) / CELL) - 1;
      const maxGY = Math.ceil((camY + H / 2) / CELL) + 1;

      for (let gy = minGY; gy <= maxGY; gy++) {
        for (let gx = minGX; gx <= maxGX; gx++) {
          const wx = gx * CELL;
          const wy = gy * CELL;
          const sx = wx - camX + W / 2;
          const sy = wy - camY + H / 2;
          const { dist } = nearestAlivePeer(wx + CELL * 0.5, wy + CELL * 0.5);

          // Auto-unloaded beyond streaming horizon
          if (dist > CELL * 7.2) continue;

          const rx = isRoad(gx);
          const ry = isRoad(gy);
          const nearRoad = isRoad(gx - 1) || isRoad(gx + 1) || isRoad(gy - 1) || isRoad(gy + 1);
          const fade = dist > CELL * 5.8 ? Math.max(0.15, 1 - (dist - CELL * 5.8) / (CELL * 1.4)) : 1;

          ctx.globalAlpha = fade;
          if (rx || ry) {
            ctx.fillStyle = "#1e2430";
            ctx.fillRect(sx, sy, CELL, CELL);
          } else if (nearRoad) {
            ctx.fillStyle = "#323a48";
            ctx.fillRect(sx, sy, CELL, CELL);
          } else {
            const b = hash2(gx, gy);
            ctx.fillStyle = b > 0.72 ? "#1f4d36" : b > 0.42 ? "#2d4c70" : "#5c4d42";
            ctx.fillRect(sx + 3, sy + 3, CELL - 6, CELL - 6);
          }

          // Distance-scaled Tick-LOD ring border
          if (dist <= CELL * 2.5) {
            ctx.strokeStyle = "rgba(34, 197, 94, 0.28)";
          } else if (dist <= CELL * 4.4) {
            ctx.strokeStyle = "rgba(234, 179, 8, 0.18)";
          } else {
            ctx.strokeStyle = "rgba(59, 130, 246, 0.14)";
          }
          ctx.lineWidth = 1;
          ctx.strokeRect(sx + 0.5, sy + 0.5, CELL - 1, CELL - 1);
          ctx.globalAlpha = 1;
        }
      }

      // Draw shared traffic vehicles colored by current Capillary owner
      for (const car of traffic) {
        const sx = car.x - camX + W / 2;
        const sy = car.y - camY + H / 2;
        if (car.pulse > 0) {
          ctx.beginPath();
          ctx.arc(sx, sy, 12 + (1 - car.pulse) * 20, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(244, 63, 94, ${car.pulse.toFixed(2)})`;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.fillStyle = peerColors[car.owner];
        ctx.fillRect(sx - 6, sy - 4, 12, 8);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1;
        ctx.strokeRect(sx - 6, sy - 4, 12, 8);
      }

      // Draw player vehicles and their full-rate authority bubbles
      for (const p of peers) {
        if (!p.alive) continue;
        const sx = p.x - camX + W / 2;
        const sy = p.y - camY + H / 2;
        ctx.beginPath();
        ctx.arc(sx, sy, CELL * 2.4, 0, Math.PI * 2);
        ctx.strokeStyle = peerColors[p.id] + "44";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = peerColors[p.id];
        ctx.fillRect(sx - 8, sy - 5, 16, 10);
        ctx.fillStyle = "#ffffff";
        ctx.font = "600 10px ui-monospace, monospace";
        ctx.fillText(`P${p.id + 1}`, sx - 7, sy - 9);
      }
    }

    function loop() {
      if (!paused) step();
      draw();
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }
})();
