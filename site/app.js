(() => {
  "use strict";

  // ---------------------------------------------------------------------------
  // Mobile Navigation
  // ---------------------------------------------------------------------------
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const mobileNav = document.getElementById("mobileNav");
  if (mobileMenuBtn && mobileNav) {
    mobileMenuBtn.addEventListener("click", () => {
      const open = mobileNav.hasAttribute("hidden");
      if (open) {
        mobileNav.removeAttribute("hidden");
        mobileMenuBtn.setAttribute("aria-expanded", "true");
      } else {
        mobileNav.setAttribute("hidden", "");
        mobileMenuBtn.setAttribute("aria-expanded", "false");
      }
    });
    mobileNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mobileNav.setAttribute("hidden", "");
        mobileMenuBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  // ---------------------------------------------------------------------------
  // Copy Buttons
  // ---------------------------------------------------------------------------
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
      }, 1400);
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
  // Minimal Safe Syntax Highlighter for JSON
  // ---------------------------------------------------------------------------
  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function highlightJsonText(rawText) {
    const raw = escapeHtml(rawText);
    return raw.replace(
      /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g,
      (match) => {
        if (/^"/.test(match)) {
          if (/:$/.test(match)) {
            return `<span class="tok-key">${match}</span>`;
          }
          return `<span class="tok-str">${match}</span>`;
        }
        if (/true|false/.test(match)) return `<span class="tok-bool">${match}</span>`;
        if (/null/.test(match)) return `<span class="tok-null">${match}</span>`;
        return `<span class="tok-num">${match}</span>`;
      }
    );
  }

  function highlightJson(obj) {
    return highlightJsonText(JSON.stringify(obj, null, 2));
  }

  // ---------------------------------------------------------------------------
  // Hero Live Interactive 60fps Canvas Arena
  // ---------------------------------------------------------------------------
  const canvas = document.getElementById("veinArenaCanvas");
  const ctx = canvas ? canvas.getContext("2d") : null;

  const hudEntities = document.getElementById("hudEntities");
  const hudTick = document.getElementById("hudTick");
  const hudHash = document.getElementById("hudHash");
  const hudSoa = document.getElementById("hudSoa");
  const simDot = document.getElementById("simDot");
  const arenaStatusLabel = document.getElementById("arenaStatusLabel");
  const arenaToast = document.getElementById("arenaToast");

  const btnTogglePlay = document.getElementById("btnTogglePlay");
  const playLabel = document.getElementById("playLabel");
  const playIcon = document.getElementById("playIcon");
  const btnSaveCheckpoint = document.getElementById("btnSaveCheckpoint");
  const btnSpawnEntity = document.getElementById("btnSpawnEntity");
  const btnRollback = document.getElementById("btnRollback");
  const btnToggleGrid = document.getElementById("btnToggleGrid");

  const ASTEROID_COUNT = 96;
  const BASE_ENTITIES = 6; // Sun, Earth, Moon, Mars, Seeker, Beacon
  let playing = true;
  let showGrid = false;
  let simTick = 0;
  let simTime = 0;
  let toastTimer = null;

  // Typed-array SoA storage mirroring BodyState2D.SoA
  const astX = new Float32Array(ASTEROID_COUNT);
  const astY = new Float32Array(ASTEROID_COUNT);
  const astR = new Float32Array(ASTEROID_COUNT);
  const astAngle = new Float32Array(ASTEROID_COUNT);
  const astSpeed = new Float32Array(ASTEROID_COUNT);
  const astSize = new Float32Array(ASTEROID_COUNT);

  function initAsteroids() {
    const tau = Math.PI * 2;
    for (let i = 0; i < ASTEROID_COUNT; i++) {
      const theta = (i / ASTEROID_COUNT) * tau;
      const jitter = ((i % 5) - 2) * 0.015;
      astR[i] = 0.285 + jitter;
      astAngle[i] = theta;
      astSpeed[i] = 0.16 + (i % 3) * 0.025;
      astSize[i] = 1.2 + (i % 3) * 0.45;
      astX[i] = Math.cos(theta) * astR[i];
      astY[i] = Math.sin(theta) * astR[i];
    }
  }
  initAsteroids();

  // Dynamic seeker drone that chases Earth gently in world-normalized coords
  const seeker = { x: -0.34, y: -0.22, trail: [] };
  let speculative = [];
  let checkpoint = null;

  function showToast(msg, isWarn = false) {
    if (!arenaToast) return;
    arenaToast.textContent = msg;
    arenaToast.classList.toggle("warn", isWarn);
    arenaToast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      arenaToast.hidden = true;
    }, 2200);
  }

  function computeWorldHash() {
    // Deterministic 32-bit FNV-1a style hash across tick, entities, asteroids, and seeker
    let h = 0x811c9dc5 >>> 0;
    const mix = (n) => {
      h ^= (n | 0);
      h = Math.imul(h, 0x01000193) >>> 0;
    };
    mix(simTick);
    mix(BASE_ENTITIES + speculative.length);
    mix(Math.round(seeker.x * 1000));
    mix(Math.round(seeker.y * 1000));
    mix(Math.round(astAngle[0] * 10000));
    for (let i = 0; i < speculative.length; i++) {
      mix(speculative[i].id);
      mix(Math.round(speculative[i].angle * 1000));
    }
    return "0x" + h.toString(16).padStart(8, "0");
  }

  function updateHud(hashStr) {
    if (hudEntities) hudEntities.textContent = String(BASE_ENTITIES + speculative.length);
    if (hudTick) hudTick.textContent = String(simTick);
    if (hudHash) hudHash.textContent = hashStr;
    if (hudSoa) hudSoa.textContent = String(ASTEROID_COUNT);
  }

  function stepSim(dt) {
    simTime += dt;
    simTick += 1;

    for (let i = 0; i < ASTEROID_COUNT; i++) {
      astAngle[i] += astSpeed[i] * dt;
      astX[i] = Math.cos(astAngle[i]) * astR[i];
      astY[i] = Math.sin(astAngle[i]) * astR[i];
    }

    const earthX = Math.cos(simTime * 0.72) * 0.21;
    const earthY = Math.sin(simTime * 0.72) * 0.21;

    // Gentle chasing orbit outside inner sun
    const dx = earthX - seeker.x;
    const dy = earthY - seeker.y;
    const dist = Math.hypot(dx, dy) || 1;
    const desired = 0.14;
    const pull = dist > desired ? 0.52 : -0.25;
    seeker.x += (dx / dist) * pull * dt - (dy / dist) * 0.24 * dt;
    seeker.y += (dy / dist) * pull * dt + (dx / dist) * 0.24 * dt;
    const sr = Math.hypot(seeker.x, seeker.y);
    if (sr > 0.44) {
      seeker.x *= 0.44 / sr;
      seeker.y *= 0.44 / sr;
    }

    seeker.trail.push({ x: seeker.x, y: seeker.y });
    if (seeker.trail.length > 26) seeker.trail.shift();

    for (let i = 0; i < speculative.length; i++) {
      speculative[i].angle += speculative[i].speed * dt;
    }
  }

  function rayCircleHit(ox, oy, dx, dy, cx, cy, cr) {
    const fx = ox - cx;
    const fy = oy - cy;
    const b = 2 * (fx * dx + fy * dy);
    const c = fx * fx + fy * fy - cr * cr;
    const disc = b * b - 4 * c;
    if (disc < 0) return null;
    const t = (-b - Math.sqrt(disc)) * 0.5;
    if (t >= 0) return t;
    return null;
  }

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function renderArena() {
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const scale = Math.min(w, h);

    ctx.clearRect(0, 0, w, h);

    // Optional SpatialHash2D Grid overlay
    if (showGrid) {
      const cell = Math.max(28, scale * 0.12);
      ctx.save();
      ctx.strokeStyle = "rgba(225, 29, 72, 0.16)";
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
      // Highlight occupied seeker cell
      const scx = cx + seeker.x * scale;
      const scy = cy + seeker.y * scale;
      const gx = Math.floor((scx - (cx % cell)) / cell) * cell + (cx % cell);
      const gy = Math.floor((scy - (cy % cell)) / cell) * cell + (cy % cell);
      ctx.fillStyle = "rgba(225, 29, 72, 0.12)";
      ctx.fillRect(gx, gy, cell, cell);
      ctx.strokeStyle = "rgba(251, 113, 133, 0.5)";
      ctx.strokeRect(gx, gy, cell, cell);
      ctx.restore();
    }

    // Orbit rings
    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
    ctx.lineWidth = 1;
    [0.21, 0.285, 0.39].forEach((r) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r * scale, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.restore();

    // 96 SoA Asteroids
    ctx.fillStyle = "rgba(161, 161, 170, 0.65)";
    for (let i = 0; i < ASTEROID_COUNT; i++) {
      const px = cx + astX[i] * scale;
      const py = cy + astY[i] * scale;
      ctx.beginPath();
      ctx.arc(px, py, astSize[i], 0, Math.PI * 2);
      ctx.fill();
    }

    // Planetary bodies
    const earthX = Math.cos(simTime * 0.72) * 0.21;
    const earthY = Math.sin(simTime * 0.72) * 0.21;
    const moonX = earthX + Math.cos(simTime * 2.55) * 0.056;
    const moonY = earthY + Math.sin(simTime * 2.55) * 0.056;
    const marsX = Math.cos(simTime * 0.39 + Math.PI) * 0.39;
    const marsY = Math.sin(simTime * 0.39 + Math.PI) * 0.39;

    const ex = cx + earthX * scale;
    const ey = cy + earthY * scale;
    const mx = cx + moonX * scale;
    const my = cy + moonY * scale;
    const rx = cx + marsX * scale;
    const ry = cy + marsY * scale;
    const sx = cx + seeker.x * scale;
    const sy = cy + seeker.y * scale;

    // Raycast LOS from Seeker -> Earth (checking sun occlusion)
    const rdx = earthX - seeker.x;
    const rdy = earthY - seeker.y;
    const rLen = Math.hypot(rdx, rdy) || 1;
    const ndx = rdx / rLen;
    const ndy = rdy / rLen;
    const sunHitT = rayCircleHit(seeker.x, seeker.y, ndx, ndy, 0, 0, 0.052);
    const occluded = sunHitT !== null && sunHitT < rLen;
    const hitDist = occluded ? sunHitT : rLen;
    const hitX = cx + (seeker.x + ndx * hitDist) * scale;
    const hitY = cy + (seeker.y + ndy * hitDist) * scale;

    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = occluded ? "rgba(251, 113, 133, 0.8)" : "rgba(16, 185, 129, 0.72)";
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(hitX, hitY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = occluded ? "#FB7185" : "#10B981";
    ctx.beginPath();
    ctx.arc(hitX, hitY, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Parent-child link Earth -> Moon
    ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(mx, my);
    ctx.stroke();

    // Seeker trail
    if (seeker.trail.length > 1) {
      ctx.save();
      for (let i = 1; i < seeker.trail.length; i++) {
        const alpha = (i / seeker.trail.length) * 0.48;
        ctx.strokeStyle = `rgba(16, 185, 129, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(cx + seeker.trail[i - 1].x * scale, cy + seeker.trail[i - 1].y * scale);
        ctx.lineTo(cx + seeker.trail[i].x * scale, cy + seeker.trail[i].y * scale);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Speculative spawned entities
    for (let i = 0; i < speculative.length; i++) {
      const sp = speculative[i];
      const spx = cx + Math.cos(sp.angle) * sp.radius * scale;
      const spy = cy + Math.sin(sp.angle) * sp.radius * scale;
      ctx.save();
      ctx.strokeStyle = "rgba(225, 29, 72, 0.5)";
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(spx, spy, 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#E11D48";
      ctx.beginPath();
      ctx.arc(spx, spy, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Sun glow + core
    const sunGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 34);
    sunGrad.addColorStop(0, "rgba(251, 191, 36, 0.95)");
    sunGrad.addColorStop(0.45, "rgba(225, 29, 72, 0.35)");
    sunGrad.addColorStop(1, "rgba(225, 29, 72, 0)");
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#FDE68A";
    ctx.beginPath();
    ctx.arc(cx, cy, 10.5, 0, Math.PI * 2);
    ctx.fill();

    // Earth & Moon
    ctx.fillStyle = "#38BDF8";
    ctx.beginPath();
    ctx.arc(ex, ey, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#E4E4E7";
    ctx.beginPath();
    ctx.arc(mx, my, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Mars
    ctx.fillStyle = "#FB7185";
    ctx.beginPath();
    ctx.arc(rx, ry, 5.8, 0, Math.PI * 2);
    ctx.fill();

    // Seeker drone (triangle pointing along ray)
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.atan2(ndy, ndx));
    ctx.fillStyle = "#10B981";
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-5.5, -4.5);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-5.5, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    updateHud(computeWorldHash());
  }

  let lastTs = performance.now();
  function frameLoop(ts) {
    const dt = Math.min((ts - lastTs) / 1000, 0.05);
    lastTs = ts;
    if (playing) {
      stepSim(dt);
    }
    renderArena();
    requestAnimationFrame(frameLoop);
  }

  if (canvas && ctx) {
    resizeCanvas();
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(resizeCanvas);
      ro.observe(canvas);
    } else {
      window.addEventListener("resize", resizeCanvas);
    }
    requestAnimationFrame(frameLoop);
  }

  if (btnTogglePlay) {
    btnTogglePlay.addEventListener("click", () => {
      playing = !playing;
      btnTogglePlay.classList.toggle("ctrl-active", playing);
      if (playLabel) playLabel.textContent = playing ? "Pause" : "Play";
      if (simDot) simDot.classList.toggle("paused", !playing);
      if (arenaStatusLabel) arenaStatusLabel.textContent = playing ? "60 Hz FixedUpdate" : "Paused · inspect ready";
      if (playIcon) {
        playIcon.innerHTML = playing
          ? '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>'
          : '<polygon points="6 4 20 12 6 20 6 4"/>';
      }
    });
  }

  if (btnSaveCheckpoint) {
    btnSaveCheckpoint.addEventListener("click", () => {
      checkpoint = {
        simTick,
        simTime,
        astAngle: new Float32Array(astAngle),
        astX: new Float32Array(astX),
        astY: new Float32Array(astY),
        seeker: { x: seeker.x, y: seeker.y, trail: seeker.trail.map((p) => ({ x: p.x, y: p.y })) },
        speculative: speculative.map((s) => ({ ...s })),
        hash: computeWorldHash(),
      };
      if (btnRollback) btnRollback.disabled = false;
      showToast(`Checkpoint saved · hash ${checkpoint.hash}`);
    });
  }

  if (btnSpawnEntity) {
    btnSpawnEntity.addEventListener("click", () => {
      if (!checkpoint) {
        checkpoint = {
          simTick,
          simTime,
          astAngle: new Float32Array(astAngle),
          astX: new Float32Array(astX),
          astY: new Float32Array(astY),
          seeker: { x: seeker.x, y: seeker.y, trail: seeker.trail.map((p) => ({ x: p.x, y: p.y })) },
          speculative: speculative.map((s) => ({ ...s })),
          hash: computeWorldHash(),
        };
        if (btnRollback) btnRollback.disabled = false;
      }
      const id = 100 + speculative.length;
      const radius = 0.14 + (speculative.length % 4) * 0.085;
      const angle = (speculative.length * 1.618 + simTime) % (Math.PI * 2);
      speculative.push({
        id,
        radius,
        angle,
        speed: (speculative.length % 2 === 0 ? 1 : -1) * (0.45 + (speculative.length % 3) * 0.22),
      });
      renderArena();
      showToast(`Spawned speculative entity #${id} · undo ready`, true);
    });
  }

  if (btnRollback) {
    btnRollback.addEventListener("click", () => {
      if (!checkpoint) return;
      simTick = checkpoint.simTick;
      simTime = checkpoint.simTime;
      astAngle.set(checkpoint.astAngle);
      astX.set(checkpoint.astX);
      astY.set(checkpoint.astY);
      seeker.x = checkpoint.seeker.x;
      seeker.y = checkpoint.seeker.y;
      seeker.trail = checkpoint.seeker.trail.map((p) => ({ x: p.x, y: p.y }));
      speculative = checkpoint.speculative.map((s) => ({ ...s }));
      renderArena();
      showToast(`Rolled back · exact hash ${checkpoint.hash}`);
    });
  }

  if (btnToggleGrid) {
    btnToggleGrid.addEventListener("click", () => {
      showGrid = !showGrid;
      btnToggleGrid.classList.toggle("ctrl-active", showGrid);
      btnToggleGrid.setAttribute("aria-pressed", String(showGrid));
      renderArena();
    });
  }

  // ---------------------------------------------------------------------------
  // Interactive Autonomous Agent Loop (5 stages)
  // ---------------------------------------------------------------------------
  const loopStages = [
    {
      title: "01 · Edit Blood",
      desc: "Agents write straightforward, Zero-RC Blood structs with @derive(Copy, std.SoA) and pure caps: [] modules.",
      badge: "caps: []",
      file: "pkg/vein_math/transform.blood",
      html: `<span class="tok-kw">pub struct</span> <span class="tok-ty">BodyState2D</span> {
  <span class="tok-kw">pub</span> x: <span class="tok-ty">f32</span>,
  <span class="tok-kw">pub</span> y: <span class="tok-ty">f32</span>,
  <span class="tok-kw">pub</span> vx: <span class="tok-ty">f32</span>,
  <span class="tok-kw">pub</span> vy: <span class="tok-ty">f32</span>,
  <span class="tok-kw">pub</span> angle: <span class="tok-ty">f32</span>,
  <span class="tok-kw">pub</span> omega: <span class="tok-ty">f32</span>,
}

<span class="tok-cm">// Disjoint columnar integration — zero garbage collector pauses</span>
<span class="tok-kw">pub fn</span> <span class="tok-fn">step_bodies_soa</span>(<span class="tok-kw">mut</span> bodies: <span class="tok-ty">BodyState2D.SoA</span>, dt: <span class="tok-ty">f32</span>) {
  <span class="tok-kw">let</span> cols = bodies.view_of_mut()
  <span class="tok-kw">for</span> i <span class="tok-kw">in</span> <span class="tok-num">0</span>..cols.x.len() {
    cols.x[i] = cols.x[i] + cols.vx[i] * dt
    cols.y[i] = cols.y[i] + cols.vy[i] * dt
    cols.angle[i] = cols.angle[i] + cols.omega[i] * dt
  }
}`,
    },
    {
      title: "02 · 192ms Check",
      desc: "Incremental blood check validates types and capability budgets in 192 ms, caching 90.8% of tests automatically.",
      badge: "4.0× faster",
      file: "terminal · blood check & blood test",
      html: `<span class="tok-cm">$ blood check</span>
<span class="tok-str">ok</span> workspace checked in <span class="tok-num">192 ms</span> (1-line edit, cold: 870 ms)

<span class="tok-cm">$ blood test</span>
<span class="tok-str">passed=58/58</span>  executed=<span class="tok-num">11</span>  cached=<span class="tok-num">47</span>  skipped=<span class="tok-num">0</span>  (<span class="tok-str">90.8% reused</span>)
elapsed: <span class="tok-num">1.392s</span>  (full run: 4.143s)`,
    },
    {
      title: "03 · Headless Playtest",
      desc: "vein_playtest runs scripted inputs and declarative assertions against deterministic physics, UI, and frame hashes.",
      badge: "0 GUI needed",
      file: "pkg/vein_playtest/scenario.blood",
      html: `<span class="tok-kw">let</span> scenario = <span class="tok-ty">PlaytestScenario</span>.new(<span class="tok-str">"arena_smoke"</span>, <span class="tok-num">2026u64</span>)
  .with_action(.MoveInput { dx: <span class="tok-num">1.0f32</span>, dy: <span class="tok-num">0.0f32</span> })
  .with_action(.WaitTicks(<span class="tok-num">120u32</span>))
  .with_expect(.EntityCountAtLeast(<span class="tok-num">4u64</span>))
  .with_expect(.NoHierarchyCycles)
  .with_expect(.UiAuditClean)
  .with_expect(.FrameHashChanged)

<span class="tok-kw">let</span> report = vein_playtest.<span class="tok-fn">evaluate_scenario</span>(scenario, snap)
<span class="tok-kw">let</span> json = vein_playtest.<span class="tok-fn">to_json</span>(report)`,
    },
    {
      title: "04 · JSON & SVG Vision",
      desc: "Agents query live world state over JSON-RPC 2.0 and inspect rendered frames as clean, diffable SVG documents.",
      badge: "JSON-RPC 2.0",
      file: "vein_inspect + vein_render/svg.blood",
      html: `<span class="tok-kw">let</span> req = <span class="tok-str">"{\\"jsonrpc\\":\\"2.0\\",\\"id\\":1,\\"method\\":\\"vein/world_summary\\"}"</span>
<span class="tok-kw">let</span> resp = vein_inspect.<span class="tok-fn">dispatch_json</span>(req, world, schedule)
<span class="tok-cm">// -> {"jsonrpc":"2.0","id":1,"ok":true,"result":{"entity_count":4,...}}</span>

<span class="tok-kw">let</span> svg = vein_render.<span class="tok-fn">render_svg</span>(draw_list, camera)
<span class="tok-cm">// -> &lt;svg viewBox="0 0 800 600"&gt;&lt;circle ... /&gt;&lt;/svg&gt;</span>`,
    },
    {
      title: "05 · Undo or Ship v2.0",
      desc: "Speculative experiments revert instantaneously to an exact world hash via WorldCheckpoint and rollback_to.",
      badge: "Exact restore",
      file: "examples/orbit_sim/main.blood",
      html: `<span class="tok-kw">let</span> snap = world.<span class="tok-fn">checkpoint</span>()
<span class="tok-cm">// before: entities=4, hash=0x47f1787becbbbc12</span>

<span class="tok-kw">let</span> ghost = world.<span class="tok-fn">spawn</span>()
world.commands.<span class="tok-fn">despawn</span>(ghost)
<span class="tok-cm">// speculative: entities=5, cmds=1, hash=0xea85db3904d0f885</span>

<span class="tok-kw">let</span> exact = world.<span class="tok-fn">rollback_to</span>(snap)
<span class="tok-cm">// restored: entities=4, cmds=0, hash=0x47f1787becbbbc12, exact=true</span>`,
    },
  ];

  const loopStepBtns = Array.from(document.querySelectorAll(".loop-step"));
  const loopStageTitle = document.getElementById("loopStageTitle");
  const loopStageDesc = document.getElementById("loopStageDesc");
  const loopStageBadge = document.getElementById("loopStageBadge");
  const loopCodeFile = document.getElementById("loopCodeFile");
  const loopCodeBody = document.getElementById("loopCodeBody");
  const btnLoopAuto = document.getElementById("btnLoopAuto");
  const loopAutoText = document.getElementById("loopAutoText");

  let activeStage = 0;
  let loopAuto = true;
  let loopInterval = null;

  function renderStage(idx) {
    activeStage = idx;
    const s = loopStages[idx];
    loopStepBtns.forEach((b, i) => {
      const isActive = i === idx;
      b.classList.toggle("active", isActive);
      b.classList.remove("cycling");
      b.setAttribute("aria-selected", String(isActive));
      if (isActive && loopAuto) {
        void b.offsetWidth;
        b.classList.add("cycling");
      }
    });
    if (loopStageTitle) loopStageTitle.textContent = s.title;
    if (loopStageDesc) loopStageDesc.textContent = s.desc;
    if (loopStageBadge) loopStageBadge.textContent = s.badge;
    if (loopCodeFile) loopCodeFile.textContent = s.file;
    if (loopCodeBody) loopCodeBody.innerHTML = s.html;
  }

  function restartLoopTimer() {
    clearInterval(loopInterval);
    if (loopAuto) {
      loopInterval = setInterval(() => {
        renderStage((activeStage + 1) % loopStages.length);
      }, 4800);
    }
  }

  loopStepBtns.forEach((btn, idx) => {
    btn.addEventListener("click", () => {
      renderStage(idx);
      restartLoopTimer();
    });
  });

  if (btnLoopAuto) {
    btnLoopAuto.addEventListener("click", () => {
      loopAuto = !loopAuto;
      btnLoopAuto.setAttribute("aria-pressed", String(loopAuto));
      if (loopAutoText) loopAutoText.textContent = loopAuto ? "Auto" : "Manual";
      renderStage(activeStage);
      restartLoopTimer();
    });
  }

  renderStage(0);
  restartLoopTimer();

  // ---------------------------------------------------------------------------
  // Interactive vein_inspect JSON-RPC 2.0 Playground
  // ---------------------------------------------------------------------------
  const rpcData = {
    "vein/world_summary": {
      note: "vein_inspect.dispatch_json",
      ok: true,
      req: {
        jsonrpc: "2.0",
        id: 1,
        method: "vein/world_summary",
        params: {},
      },
      res: {
        jsonrpc: "2.0",
        id: 1,
        ok: true,
        method: "vein/world_summary",
        result: {
          change_tick: 361,
          entity_count: 4,
          parent_links: 3,
          child_links: 3,
          observer_count: 0,
          pending_commands: 0,
          event_count: 0,
        },
      },
    },
    "vein/inspect_schedule": {
      note: "chain_weak · 0 ambiguities",
      ok: true,
      req: {
        jsonrpc: "2.0",
        id: 2,
        method: "vein/inspect_schedule",
        params: {},
      },
      res: {
        jsonrpc: "2.0",
        id: 2,
        ok: true,
        method: "vein/inspect_schedule",
        result: {
          label: "FixedUpdate",
          system_count: 5,
          resolved_edges: 4,
          ambiguities_count: 0,
          parallel_waves_count: 3,
          order: [
            "asteroid_soa_step",
            "orbit_kinematics",
            "propagate_transforms",
            "snapshot_telemetry",
            "render_ascii",
          ],
          has_cycle: false,
        },
      },
    },
    "vein/validate_invariants": {
      note: "forbid_pair + cycle check",
      valid: {
        ok: true,
        req: {
          jsonrpc: "2.0",
          id: 3,
          method: "vein/validate_invariants",
          params: { component_ids: [10, 11] },
        },
        res: {
          jsonrpc: "2.0",
          id: 3,
          ok: true,
          method: "vein/validate_invariants",
          result: {
            hierarchy_has_cycles: false,
            schedule_ambiguities: 0,
            checked_components: [10, 11],
            component_error: null,
            valid: true,
          },
        },
      },
      conflict: {
        ok: false,
        req: {
          jsonrpc: "2.0",
          id: 3,
          method: "vein/validate_invariants",
          params: { component_ids: [20, 21] },
        },
        res: {
          jsonrpc: "2.0",
          id: 3,
          ok: true,
          method: "vein/validate_invariants",
          result: {
            hierarchy_has_cycles: false,
            schedule_ambiguities: 0,
            checked_components: [20, 21],
            component_error: "MutuallyExclusive(20, 21)",
            valid: false,
          },
        },
      },
    },
    "vein/playtest_report": {
      note: "vein_playtest.to_json",
      ok: true,
      req: {
        jsonrpc: "2.0",
        id: 4,
        method: "vein/playtest_report",
        params: { scenario: "arena_smoke", seed: 2026 },
      },
      resRaw: `{
  "jsonrpc": "2.0",
  "id": 4,
  "ok": true,
  "method": "vein/playtest_report",
  "result": {
    "name": "arena_smoke",
    "passed": true,
    "seed": 2026,
    "ticks_run": 120,
    "assertions_passed": 4,
    "assertions_failed": 0,
    "world_hash": 5184057119728188434,
    "failures": []
  }
}`,
    },
    "tools/list": {
      note: "MCP-style schema discovery",
      ok: true,
      req: {
        jsonrpc: "2.0",
        id: 5,
        method: "tools/list",
      },
      res: {
        jsonrpc: "2.0",
        id: 5,
        ok: true,
        method: "tools/list",
        result: {
          tools: [
            {
              name: "vein/world_summary",
              description: "Returns aggregate world counters including ticks, entities, hierarchy links, observers, commands, and events.",
              inputSchema: { type: "object", properties: {}, additionalProperties: false },
            },
            {
              name: "vein/list_entities",
              description: "Lists all live entities with raw handle, index, generation, parent handle, and direct child count.",
              inputSchema: { type: "object", properties: {}, additionalProperties: false },
            },
            {
              name: "vein/inspect_schedule",
              description: "Reports schedule label, system count, resolved edges, ambiguities, parallel waves, order, and cycle status.",
              inputSchema: { type: "object", properties: {}, additionalProperties: false },
            },
            {
              name: "vein/validate_invariants",
              description: "Validates hierarchy acyclicity, schedule cycle/ambiguity invariants, and component mutual-exclusion/requirement rules.",
              inputSchema: {
                type: "object",
                properties: { component_ids: { type: "array", items: { type: "integer" } } },
                additionalProperties: false,
              },
            },
          ],
        },
      },
    },
  };

  const rpcTabs = Array.from(document.querySelectorAll(".rpc-tab"));
  const rpcReqCode = document.getElementById("rpcReqCode");
  const rpcResCode = document.getElementById("rpcResCode");
  const rpcStatusBadge = document.getElementById("rpcStatusBadge");
  const rpcContextNote = document.getElementById("rpcContextNote");
  const rpcExtraControls = document.getElementById("rpcExtraControls");
  const copyRpcReq = document.getElementById("copyRpcReq");
  const copyRpcRes = document.getElementById("copyRpcRes");
  const invToggles = Array.from(document.querySelectorAll(".mini-toggle[data-inv]"));

  let currentRpc = "vein/world_summary";
  let currentInvMode = "valid";
  let currentReqRaw = "";
  let currentResRaw = "";

  function renderRpc() {
    const entry = rpcData[currentRpc];
    const isInv = currentRpc === "vein/validate_invariants";
    if (rpcExtraControls) rpcExtraControls.hidden = !isInv;
    const payload = isInv ? entry[currentInvMode] : entry;

    currentReqRaw = JSON.stringify(payload.req, null, 2);
    currentResRaw = payload.resRaw ? payload.resRaw : JSON.stringify(payload.res, null, 2);

    if (rpcReqCode) rpcReqCode.innerHTML = highlightJsonText(currentReqRaw);
    if (rpcResCode) rpcResCode.innerHTML = highlightJsonText(currentResRaw);
    if (rpcContextNote) rpcContextNote.textContent = entry.note;
    if (rpcStatusBadge) {
      rpcStatusBadge.textContent = payload.ok ? "valid / ok" : "conflict caught";
      rpcStatusBadge.classList.toggle("err", !payload.ok);
    }
  }

  rpcTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      currentRpc = tab.dataset.rpc;
      rpcTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle("active", active);
        t.setAttribute("aria-selected", String(active));
      });
      renderRpc();
    });
  });

  invToggles.forEach((btn) => {
    btn.addEventListener("click", () => {
      currentInvMode = btn.dataset.inv;
      invToggles.forEach((b) => b.classList.toggle("active", b === btn));
      renderRpc();
    });
  });

  if (copyRpcReq) copyRpcReq.addEventListener("click", () => copyText(currentReqRaw, copyRpcReq));
  if (copyRpcRes) copyRpcRes.addEventListener("click", () => copyText(currentResRaw, copyRpcRes));

  renderRpc();

  // ---------------------------------------------------------------------------
  // v2.0.0 27-Package Explorer
  // ---------------------------------------------------------------------------
  const packages = [
    // Core Foundation (4 pure + 1 host boundary)
    {
      name: "vein_math",
      caps: "caps: []",
      pure: true,
      desc: "Pure 2D/3D math, affine transforms, quaternions, SoA motion, geometry primitives (geom), and Bezier/Catmull-Rom splines (curves).",
      apis: ["Vec2 / Vec3 / Vec4", "Quat / Mat4", "BodyState2D.SoA", "Rect2 / Aabb3 / Ray", "CubicBezier / CatmullRom2"],
      deps: "none (foundation)",
    },
    {
      name: "vein_ecs",
      caps: "caps: []",
      pure: true,
      desc: "Generational entities, ChildOf hierarchies, forbid_pair invariants, weak DAG scheduler, query filters, SparseSet/RingBuffer pools, and rollback snapshots.",
      apis: ["World / Schedule", "ComponentMask", "SparseSet<T>", "RingBuffer<T>", "WorldCheckpoint / rollback_to"],
      deps: "none (foundation)",
    },
    {
      name: "vein_scene",
      caps: "caps: []",
      pure: true,
      desc: "Declarative scene hierarchies with bottom-up OnReady triggers, lossless JSON serde, and reusable PrefabCatalog templates.",
      apis: ["Scene / SceneNode", "spawn_scene", "serde (JSON)", "PrefabCatalog"],
      deps: "vein_math, vein_ecs",
    },
    {
      name: "vein_inspect",
      caps: "caps: []",
      pure: true,
      desc: "Pure JSON-RPC 2.0 / MCP-style introspection for worlds, entities, schedules, invariants, batch dispatch, vein/version, and vein/capabilities.",
      apis: ["dispatch_json", "batch dispatch", "vein/version", "vein/capabilities", "tools/list"],
      deps: "vein_math, vein_ecs, vein_scene",
    },
    {
      name: "vein_app",
      caps: "caps: [.Clock, .Fs, .Stdio]",
      pure: false,
      desc: "Host boundary providing lifecycle plugins, AppState, ActionMap input bindings, AssetEntityRegistry, FixedTime, and swappable Clock.Test/MemFs.",
      apis: ["App / AppState<S>", "ActionMap / axis_1d", "AssetEntityRegistry", "FixedTime", "Clock.Test / MemFs"],
      deps: "vein_math, vein_ecs, vein_scene",
    },

    // 2D Stack (9 pure)
    {
      name: "vein_physics",
      caps: "caps: []",
      pure: true,
      desc: "Pure SoA 2D physics with SpatialHash2D broadphase, narrowphase contacts, impulse solver, raycasting, distance/spring constraints, and swept CCD.",
      apis: ["RigidBody2D.SoA", "SpatialHash2D", "step_physics_soa", "raycast_2d", "constraints / CCD"],
      deps: "vein_math, vein_ecs",
    },
    {
      name: "vein_render",
      caps: "caps: []",
      pure: true,
      desc: "Pure 2D camera, z-sorted DrawList, SvgSnapshotBackend, draw primitives, CameraRig2D (spring/deadzone/shake), and 2D point lighting/visibility fans.",
      apis: ["Camera2D / CameraRig2D", "DrawList / render_svg", "primitives", "PointLight2D", "cast_visibility_fan"],
      deps: "vein_math, vein_ecs",
    },
    {
      name: "vein_ui",
      caps: "caps: []",
      pure: true,
      desc: "Pure Zero-RC SlotMap flex layout, hit-testing, JSON layout audit, HUD widgets/FocusOrder, and contextual WCAG 2.1 theme contrast auditing.",
      apis: ["UiTree / compute_layout", "audit_layout", "widgets / FocusOrder", "ThemePalette", "audit_theme_contrast"],
      deps: "vein_math, vein_ecs",
    },
    {
      name: "vein_audio",
      caps: "caps: []",
      pure: true,
      desc: "Pure SoA spatial audio mixer, bus gains/mutes, deterministic PCM probe, ADSR/lowpass/delay/soft-clip DSP, and procedural SFX presets.",
      apis: ["AudioMixer / AudioBus", "PcmProbe / render_samples", "ADSR / lowpass / delay", "soft-clip", "SFX presets"],
      deps: "vein_math",
    },
    {
      name: "vein_anim",
      caps: "caps: []",
      pure: true,
      desc: "Pure SoA TweenTrack bank, EaseKind easing curves, keyframe tracks, and animation state machines.",
      apis: ["TweenTrack.SoA", "step_tweens_soa", "EaseKind / eval_ease", "KeyframeTrack", "AnimStateMachine"],
      deps: "vein_math",
    },
    {
      name: "vein_tilemap",
      caps: "caps: []",
      pure: true,
      desc: "Pure dense 2D TileGrid storage, solid/tile flags, rectangular fills, BFS reachability, and connectivity auditing.",
      apis: ["TileGrid", "get_tile / set_tile", "is_solid / fill_rect", "BFS reachability"],
      deps: "vein_math",
    },
    {
      name: "vein_particles",
      caps: "caps: []",
      pure: true,
      desc: "Pure SoA 2D ParticleBank emitter with burst spawning, expiry compaction, and DrawList rendering integration.",
      apis: ["Particle2D", "ParticleBank", "emit / emit_burst", "DrawList renderer"],
      deps: "vein_math, vein_render",
    },
    {
      name: "vein_nav",
      caps: "caps: []",
      pure: true,
      desc: "Pure deterministic 4/8-way A* grid pathfinding, BFS distance fields, and tilemap reachability auditing.",
      apis: ["GridPos", "find_path_grid", "compute_distance_field", "audit_reachability"],
      deps: "vein_math, vein_tilemap",
    },
    {
      name: "vein_procgen",
      caps: "caps: []",
      pure: true,
      desc: "Deterministic SplitMix64 PRNG, 2D value/fBM noise, weighted tables, connected dungeons, and Heightmap terrain with Biome classification.",
      apis: ["Prng / pick_weighted", "noise2d / fbm2d", "dungeon generator", "Heightmap", "classify_biome"],
      deps: "vein_math, vein_tilemap",
    },

    // 3D Stack (3 pure)
    {
      name: "vein_physics3d",
      caps: "caps: []",
      pure: true,
      desc: "Pure SoA 3D rigid bodies, SpatialHash3D broadphase, sphere/AABB collisions, and typed 3D raycasting.",
      apis: ["RigidBody3D.SoA", "SpatialHash3D", "step_physics3d_soa", "sphere_sphere", "RayHit3D"],
      deps: "vein_math, vein_ecs",
    },
    {
      name: "vein_render3d",
      caps: "caps: []",
      pure: true,
      desc: "Pure Camera3D perspective projection, frustum culling, depth-sorted DrawList3D, and 3D SVG snapshot rendering.",
      apis: ["Camera3D", "project_point", "is_in_frustum", "DrawList3D / push_box", "3D SVG"],
      deps: "vein_math, vein_ecs, vein_render",
    },
    {
      name: "vein_voxel",
      caps: "caps: []",
      pure: true,
      desc: "Pure 16×16×16 VoxelChunk storage, fill_box helpers, exposed-face culling metric, and 3D air connectivity checks.",
      apis: ["VoxelChunk", "get / set / fill_box", "solid_count", "count_exposed_faces", "is_air_connected"],
      deps: "vein_math",
    },

    // Autonomous AI & World Systems (10 pure)
    {
      name: "vein_ai",
      caps: "caps: []",
      pure: true,
      desc: "Pure flat Zero-RC Behavior Trees, Utility AI scoring, JSON decision traces, and 2D steering/boids behaviors.",
      apis: ["BtStatus", "Utility AI", "decision traces", "seek / flee / arrive", "separate / align / cohesion"],
      deps: "vein_math",
    },
    {
      name: "vein_dialogue",
      caps: "caps: []",
      pure: true,
      desc: "Pure DialogueGraph nodes/choices, QuestLog state tracking, reachability/dead-end auditing, and JSON export.",
      apis: ["DialogueGraph", "DialogueNode / Choice", "QuestLog", "reachability audit"],
      deps: "vein_inspect",
    },
    {
      name: "vein_save",
      caps: "caps: []",
      pure: true,
      desc: "Pure versioned SaveSlot storage with FNV-1a checksums, JSON encode/decode, and forward v1 -> v2 schema migrations.",
      apis: ["SaveSlot", "SaveError", "checksum", "encode_save_json", "decode_save_json"],
      deps: "vein_inspect",
    },
    {
      name: "vein_net",
      caps: "caps: []",
      pure: true,
      desc: "Pure transport-agnostic delta state sync, WorldNetSnapshot hashing, DeltaPacket encoding, and spatial interest filtering.",
      apis: ["EntityNetState", "WorldNetSnapshot", "DeltaPacket", "snapshot_hash", "interest radius"],
      deps: "vein_math, vein_ecs",
    },
    {
      name: "vein_combat",
      caps: "caps: []",
      pure: true,
      desc: "Pure CombatStats, DamageKind mitigation formulas, DoT StatusEffect stepping, and CooldownMap tracking.",
      apis: ["CombatStats", "DamageKind", "compute_damage", "StatusEffect / step_statuses", "CooldownMap"],
      deps: "vein_math",
    },
    {
      name: "vein_inventory",
      caps: "caps: []",
      pure: true,
      desc: "Pure ItemDef, ItemStack, slot/weight-capped Inventory, and transactional Recipe crafting with zero partial mutation.",
      apis: ["ItemDef / ItemStack", "Inventory", "add_item / remove_item", "Recipe / can_craft", "craft"],
      deps: "none (foundation)",
    },
    {
      name: "vein_i18n",
      caps: "caps: []",
      pure: true,
      desc: "Pure LocaleCatalog with fallback translation, format_template interpolation, and missing-key LocaleAuditReport checks.",
      apis: ["LocaleCatalog", "translate", "format_template", "LocaleAuditReport"],
      deps: "vein_inspect",
    },
    {
      name: "vein_profiler",
      caps: "caps: []",
      pure: true,
      desc: "Pure RingBuffer FrameProfiler, phase timings, p95 budget auditing, and TelemetryRegistry named counters/gauges with JSON export.",
      apis: ["FrameProfiler", "PhaseSample", "p95 / budget audit", "TelemetryRegistry", "telemetry_to_json"],
      deps: "vein_ecs, vein_inspect",
    },
    {
      name: "vein_console",
      caps: "caps: []",
      pure: true,
      desc: "Pure developer command tokenizer (quoted/escaped args), ConsoleRegistry, sorted prefix completion, and JSON help export.",
      apis: ["tokenize_command", "ConsoleRegistry", "complete_prefix", "validate_invocation", "help_to_json"],
      deps: "vein_inspect",
    },
    {
      name: "vein_playtest",
      caps: "caps: []",
      pure: true,
      desc: "Pure autonomous headless playtesting harness evaluating scripted actions, invariants, and multi-scenario PlaytestSuiteReport JSON-RPC outputs.",
      apis: ["PlaytestScenario", "PlaytestAction", "PlaytestExpect", "evaluate_scenario", "PlaytestSuiteReport"],
      deps: "vein_math, vein_ecs, vein_physics, vein_render, vein_ui, vein_inspect",
    },
  ];

  const packagesGrid = document.getElementById("packagesGrid");
  const filterBtns = Array.from(document.querySelectorAll(".filter-btn[data-filter]"));

  function renderPackages(filter = "all") {
    if (!packagesGrid) return;
    const filtered = packages.filter((p) => {
      if (filter === "pure") return p.pure;
      if (filter === "host") return !p.pure;
      return true;
    });
    packagesGrid.innerHTML = filtered
      .map(
        (p) => `
      <article class="pkg-card glass">
        <div class="pkg-head">
          <div class="pkg-name-wrap">
            <span class="pkg-name">${escapeHtml(p.name)}</span>
            <span class="pkg-ver">v2.0.0</span>
          </div>
          <span class="${p.pure ? "badge-pure" : "badge-host"}">${escapeHtml(p.caps)}</span>
        </div>
        <p class="pkg-desc">${escapeHtml(p.desc)}</p>
        <div class="pkg-apis">
          ${p.apis.map((a) => `<code>${escapeHtml(a)}</code>`).join("")}
        </div>
        <div class="pkg-deps">deps: ${escapeHtml(p.deps)}</div>
      </article>`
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

  // ---------------------------------------------------------------------------
  // Animated Benchmark Horizontal Bars
  // ---------------------------------------------------------------------------
  const benchSection = document.getElementById("benchSection");
  const bars = Array.from(document.querySelectorAll(".bar-fill[data-width]"));

  function animateBars() {
    bars.forEach((bar) => {
      const target = bar.dataset.width || "0";
      bar.style.width = `${target}%`;
    });
  }

  if (benchSection && bars.length) {
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            animateBars();
            io.disconnect();
          }
        },
        { threshold: 0.25 }
      );
      io.observe(benchSection);
    } else {
      animateBars();
    }
  }
})();
