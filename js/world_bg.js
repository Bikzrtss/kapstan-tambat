// Full-Viewport Living CGI Cinema Engineering World (#world-cgi-canvas)
// Transforms the entire viewport into an atmospheric, scroll-reactive 3D-perspective
// coastal radar & engineering telemetry chamber (Zero blank/plain backgrounds!).

export function initWorldCGI(getTheme) {
  const canvas = document.getElementById("world-cgi-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let W = 1440, H = 900;
  const resize = () => {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W;
    canvas.height = H;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  };
  window.addEventListener("resize", resize);
  resize();

  let mx = 0.5, my = 0.5;
  let smx = 0.5, smy = 0.5;
  window.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    mx = e.clientX / Math.max(1, W);
    my = e.clientY / Math.max(1, H);
  });

  // 48 spatial telemetry nodes & light motes drifting in parallax depth layers
  const motes = Array.from({ length: 52 }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    z: 0.3 + Math.random() * 0.9,
    r: 1.0 + Math.random() * 2.0,
    vx: (Math.random() - 0.5) * 0.00018,
    vy: -0.00012 - Math.random() * 0.00024,
    kind: i % 3
  }));

  // 14 vertical/horizontal architectural circuit bus rails with traveling optical pulses
  const traces = Array.from({ length: 10 }, (_, i) => ({
    side: i % 2 === 0 ? "left" : "right",
    offset: 0.03 + (i % 5) * 0.028,
    speed: 0.14 + (i % 4) * 0.055,
    phase: Math.random(),
    kind: i % 3
  }));

  let lastFrame = 0;
  const render = (now) => {
    requestAnimationFrame(render);
    // Smooth 24fps ambient CGI render keeps GPU cool and UI razor-responsive
    if (now - lastFrame < 42) return;
    lastFrame = now;

    smx += (mx - smx) * 0.06;
    smy += (my - smy) * 0.06;

    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const sp = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    const t = reduced ? 0 : now * 0.001;
    const isLight = getTheme() === "light";

    ctx.clearRect(0, 0, W, H);

    // 1. VOLUMETRIC ANAMORPHIC CINEMA GLOW BEAMS (scroll-tinted across chapters!)
    const beam1X = W * (0.18 + Math.sin(t * 0.18 + sp * 4.0) * 0.12 + (smx - 0.5) * 0.10);
    const beam1Y = H * (0.22 + Math.cos(t * 0.14) * 0.08 + (smy - 0.5) * 0.08);
    const g1 = ctx.createRadialGradient(beam1X, beam1Y, 10, beam1X, beam1Y, W * 0.48);
    if (isLight) {
      g1.addColorStop(0, "rgba(0, 125, 109, 0.14)");
      g1.addColorStop(0.5, "rgba(184, 108, 0, 0.06)");
      g1.addColorStop(1, "rgba(241, 235, 220, 0)");
    } else {
      g1.addColorStop(0, "rgba(78, 242, 210, 0.19)");
      g1.addColorStop(0.45, "rgba(255, 76, 41, 0.095)");
      g1.addColorStop(1, "rgba(8, 11, 10, 0)");
    }
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    const beam2X = W * (0.82 - Math.cos(t * 0.15 + sp * 5.0) * 0.10 - (smx - 0.5) * 0.08);
    const beam2Y = H * (0.74 - Math.sin(t * 0.17) * 0.09);
    const g2 = ctx.createRadialGradient(beam2X, beam2Y, 10, beam2X, beam2Y, W * 0.44);
    if (isLight) {
      g2.addColorStop(0, "rgba(204, 51, 20, 0.10)");
      g2.addColorStop(0.5, "rgba(90, 56, 207, 0.06)");
      g2.addColorStop(1, "rgba(241, 235, 220, 0)");
    } else {
      g2.addColorStop(0, "rgba(146, 114, 255, 0.17)");
      g2.addColorStop(0.48, "rgba(255, 179, 56, 0.085)");
      g2.addColorStop(1, "rgba(8, 11, 10, 0)");
    }
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);

    // 2. 3D PERSPECTIVE TOPOGRAPHIC OCEAN / RADAR WIREFRAME FLOOR
    const horizonY = H * (0.58 + (smy - 0.5) * 0.06);
    const vanishX = W * (0.5 + (smx - 0.5) * 0.12);
    const rows = 14;
    const cols = 18;
    const lineCol = isLight ? "rgba(18, 42, 38, 0.12)" : "rgba(78, 242, 210, 0.15)";
    const accentCol = isLight ? "rgba(204, 51, 20, 0.16)" : "rgba(255, 179, 56, 0.19)";

    ctx.lineWidth = 1;
    // Perspective horizontal wave contours receding to horizon
    for (let r = 0; r < rows; r++) {
      const depth = ((r + (t * 0.45 + sp * 10) % 1) / rows);
      const persp = Math.pow(depth, 2.05);
      const baseY = horizonY + persp * (H - horizonY + 80);
      const spreadX = W * (0.35 + persp * 1.45);
      const alpha = Math.sin(depth * Math.PI) * (isLight ? 0.18 : 0.27);
      ctx.strokeStyle = r % 4 === 0
        ? (isLight ? `rgba(184,108,0,${alpha})` : `rgba(255,179,56,${alpha})`)
        : (isLight ? `rgba(0,125,109,${alpha})` : `rgba(78,242,210,${alpha})`);
      ctx.beginPath();
      for (let c = 0; c <= cols; c++) {
        const u = c / cols - 0.5;
        const x = vanishX + u * spreadX;
        const wave = Math.sin(u * 9.0 + t * 0.8 + r * 0.7) * (10 * persp)
                   + Math.cos(u * 4.5 - sp * 12 + r * 0.4) * (7 * persp);
        const y = baseY + wave;
        if (c === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Perspective radial meridian rays from vanishing point
    ctx.strokeStyle = lineCol;
    for (let c = -6; c <= 6; c++) {
      const botX = vanishX + c * (W * 0.16);
      ctx.beginPath();
      ctx.moveTo(vanishX + c * 28, horizonY + 6);
      ctx.lineTo(botX, H + 10);
      ctx.stroke();
    }

    // 3. LARGE SLOW-ROTATING PRECISION ASTROLABE / TELEMETRY RINGS (CGI DEPTH)
    const cx = W * (0.5 + (smx - 0.5) * 0.04);
    const cy = H * (0.46 + (smy - 0.5) * 0.04);
    const bigR = Math.min(W, H) * 0.42;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(t * 0.03 + sp * 1.4);
    ctx.strokeStyle = lineCol;
    ctx.setLineDash([6, 12]);
    ctx.beginPath(); ctx.arc(0, 0, bigR, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    // Vernier compass ticks on outer CGI ring
    for (let k = 0; k < 36; k++) {
      const a = (k / 36) * Math.PI * 2;
      const len = k % 9 === 0 ? 14 : 6;
      ctx.strokeStyle = k % 9 === 0 ? accentCol : lineCol;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (bigR - len), Math.sin(a) * (bigR - len));
      ctx.lineTo(Math.cos(a) * bigR, Math.sin(a) * bigR);
      ctx.stroke();
    }
    ctx.restore();

    // 4. PERIPHERAL OPTICAL PCB TRACES WITH FLOWING DATA PULSES
    traces.forEach((tr) => {
      const x = tr.side === "left" ? W * tr.offset : W * (1 - tr.offset);
      const col = tr.kind === 0
        ? (isLight ? "rgba(0,125,109,0.28)" : "rgba(78,242,210,0.28)")
        : tr.kind === 1
          ? (isLight ? "rgba(184,108,0,0.24)" : "rgba(255,179,56,0.26)")
          : (isLight ? "rgba(204,51,20,0.24)" : "rgba(255,76,41,0.26)");
      ctx.strokeStyle = isLight ? "rgba(18,28,26,0.045)" : "rgba(255,255,255,0.035)";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();

      const py = ((t * tr.speed + tr.phase + sp * 1.5) % 1.2 - 0.1) * H;
      const grad = ctx.createLinearGradient(0, py - 60, 0, py + 12);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(1, col);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, py - 60); ctx.lineTo(x, py); ctx.stroke();

      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(x, py, 2.2, 0, Math.PI * 2); ctx.fill();
    });

    // 5. FLOATING VOLUMETRIC PHOSPHOR MOTES WITH DEPTH PARALLAX
    motes.forEach((m) => {
      if (!reduced) {
        m.x = (m.x + m.vx + 1) % 1;
        m.y = (m.y + m.vy + 1) % 1;
      }
      const px = (m.x + (smx - 0.5) * 0.04 * m.z) * W;
      const py = ((m.y - sp * 0.25 * m.z) % 1 + 1) % 1 * H;
      const col = m.kind === 0
        ? (isLight ? "rgba(0,125,109,0.34)" : "rgba(78,242,210,0.45)")
        : m.kind === 1
          ? (isLight ? "rgba(184,108,0,0.30)" : "rgba(255,179,56,0.40)")
          : (isLight ? "rgba(90,56,207,0.28)" : "rgba(146,114,255,0.38)");
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(px, py, m.r * m.z, 0, Math.PI * 2);
      ctx.fill();
    });

    // 6. SUBTLE ANAMORPHIC CINEMA VIGNETTE FOR DEPTH FOCUS
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.34, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, isLight ? "rgba(20, 26, 24, 0.12)" : "rgba(0, 0, 0, 0.52)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  };

  requestAnimationFrame(render);
}
