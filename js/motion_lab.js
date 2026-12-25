// V3 Cinema-Grade Alight-Motion / CGI Motion Graphics Engine
// ZERO middle-dots (·) anywhere!
// Includes:
// 1. Upgraded 340px CGI Coastal Control Bay (glowing water crystallization tank, volumetric
//    dual-deadline holographic sonar dial, comet-tail fiber-optic Bézier arcs, detailed coastal vessel)
// 2. 3 Documentary Micro-Motion Canvases inside the Pujiharjo Public Facts cards (route shrink,
//    28-ton water flow bar, 1,269 KNMP archipelago pulse radar)
// 3. Real-Time Raw Noisy Load-Cell vs Filtered Stable 200 kg Oscilloscope Wave inside Bode Section
// 4. Bottom Alight-Motion Keyframe Timecode & Oscilloscope HUD Dock + 3D Metallic Sheen Tilt Cards

import { sfx } from "./sfx.js";

export function initMotionLab(getLang, getTheme) {
  const canvas = document.getElementById("motion-lab-canvas");
  if (!canvas) return null;

  let mode = "tambat";
  let visible = true;
  let clockPhase = 0;
  let transitionPulse = 0;

  const ctx = canvas.getContext("2d");
  let W = 900, H = 248, dpr = 1;

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth || 900;
    H = 248;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  new ResizeObserver(resize).observe(canvas.parentElement);
  resize();

  new IntersectionObserver((es) => {
    visible = es[0].isIntersecting;
  }, { threshold: 0.05 }).observe(canvas);

  const setMode = (next) => {
    mode = next;
    transitionPulse = 1.0;
    sfx.clack();
    document.querySelectorAll("[data-mlab]").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.mlab === next));
    });
  };
  document.querySelectorAll("[data-mlab]").forEach((b) => {
    b.onclick = () => setMode(b.dataset.mlab);
  });

  const qbez = (t, x0, y0, cx, cy, x1, y1) => {
    const mt = 1 - t;
    return [
      mt * mt * x0 + 2 * mt * t * cx + t * t * x1,
      mt * mt * y0 + 2 * mt * t * cy + t * t * y1
    ];
  };

  // Rising cryo crystallization bubbles inside the freezing tank
  const bubbles = Array.from({ length: 14 }, () => ({
    u: 0.1 + Math.random() * 0.8,
    v: Math.random(),
    r: 1.4 + Math.random() * 2.2,
    spd: 0.15 + Math.random() * 0.25
  }));

  let prev = performance.now();
  const draw = (now) => {
    requestAnimationFrame(draw);
    const dt = Math.min(40, now - prev) * 0.001;
    prev = now;
    if (!visible) return;

    clockPhase = (clockPhase + dt * 0.20) % 1.0;
    if (transitionPulse > 0.01) transitionPulse *= Math.exp(-4.8 * dt);

    const isLight = getTheme() === "light";
    const isEn = getLang() === "en";

    const bg = isLight ? "#f4eee0" : "#070c0b";
    const grid = isLight ? "rgba(18,28,26,0.075)" : "rgba(78,242,210,0.065)";
    const ink = isLight ? "#121c1a" : "#ece7da";
    const dim = isLight ? "#4b5d59" : "#879a92";
    const cryo = isLight ? "#007d6d" : "#4ef2d2";
    const amber = isLight ? "#b86c00" : "#ffb338";
    const verm = isLight ? "#cc3314" : "#ff4c29";
    const violet = isLight ? "#5a38cf" : "#9272ff";

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Volumetric center cinema spotlight glow
    const spot = ctx.createRadialGradient(W * 0.5, H * 0.48, 20, W * 0.5, H * 0.48, W * 0.48);
    spot.addColorStop(0, mode === "tambat"
      ? (isLight ? "rgba(0,125,109,0.11)" : "rgba(78,242,210,0.13)")
      : (isLight ? "rgba(204,51,20,0.11)" : "rgba(255,76,41,0.14)"));
    spot.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, W, H);

    // Architectural drafting grid + diagonal scan shimmer
    ctx.strokeStyle = grid;
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    // Alight-Motion impact shockwave ring on mode switch
    if (transitionPulse > 0.02) {
      ctx.strokeStyle = mode === "tambat" ? cryo : verm;
      ctx.globalAlpha = transitionPulse * 0.55;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(W * 0.5, H * 0.5, (1 - transitionPulse) * W * 0.48 + 30, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    const leftX = W * 0.16;
    const midX = W * 0.50;
    const rightX = W * 0.84;
    const midY = H * 0.45;

    // ---------------------------------------------------------------
    // MODULE 1 (LEFT): CRYOGENIC ICE TANK WITH RISING CRYSTALS + POWER BUS
    // ---------------------------------------------------------------
    const tankW = Math.min(134, W * 0.145);
    const tankH = 114;
    const tx = leftX - tankW * 0.5;
    const ty = midY - tankH * 0.5 - 2;

    ctx.save();
    ctx.beginPath();
    ctx.rect(tx + 2, ty + 2, tankW - 4, tankH - 4);
    ctx.clip();

    const fillY = ty + tankH * 0.34;
    ctx.beginPath();
    ctx.moveTo(tx, ty + tankH);
    for (let x = 0; x <= tankW; x += 4) {
      const wy = fillY + Math.sin(x * 0.065 + now * 0.0042) * 5.5 + Math.cos(x * 0.038 - now * 0.0028) * 3;
      ctx.lineTo(tx + x, wy);
    }
    ctx.lineTo(tx + tankW, ty + tankH);
    ctx.closePath();
    const wGrad = ctx.createLinearGradient(0, fillY, 0, ty + tankH);
    wGrad.addColorStop(0, isLight ? "rgba(0,125,109,0.52)" : "rgba(78,242,210,0.48)");
    wGrad.addColorStop(1, isLight ? "rgba(0,125,109,0.12)" : "rgba(22,120,108,0.12)");
    ctx.fillStyle = wGrad;
    ctx.fill();

    // Rising crystallization bubbles inside liquid
    bubbles.forEach((b) => {
      b.v = (b.v - b.spd * dt + 1) % 1;
      const bx = tx + b.u * tankW;
      const by = fillY + 8 + b.v * (tankH * 0.60);
      ctx.strokeStyle = isLight ? "rgba(255,255,255,0.7)" : "rgba(180,255,244,0.65)";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(bx, by, b.r, 0, Math.PI * 2); ctx.stroke();
    });
    ctx.restore();

    // Glowing beveled tank border + side measurement scale ticks
    ctx.strokeStyle = cryo;
    ctx.lineWidth = 1.8;
    ctx.strokeRect(tx, ty, tankW, tankH);
    for (let s = 1; s < 5; s++) {
      const sy = ty + (tankH / 5) * s;
      ctx.strokeStyle = dim;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(tx, sy); ctx.lineTo(tx + 8, sy); ctx.stroke();
    }

    // Village Water Quota Hard Cap dashed line
    ctx.strokeStyle = amber;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 3]);
    ctx.beginPath();
    ctx.moveTo(tx - 10, ty + tankH * 0.24);
    ctx.lineTo(tx + tankW + 10, ty + tankH * 0.24);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = amber;
    ctx.font = "bold 9.5px monospace";
    ctx.textAlign = "center";
    ctx.fillText(isEn ? "COMMUNITY CAP  2,000 L" : "KUOTA WARGA  2.000 L", leftX, ty - 10);

    ctx.fillStyle = ink;
    ctx.font = "bold 10.5px monospace";
    ctx.fillText(isEn ? "PLANT TELEMETRY" : "SENSOR PABRIK", leftX, ty + tankH + 18);
    ctx.fillStyle = cryo;
    ctx.font = "9.5px monospace";
    ctx.fillText("W 110%   E 110%   T 125%", leftX, ty + tankH + 32);

    // ---------------------------------------------------------------
    // FIBER-OPTIC COMET-TAIL BÉZIER ARCS: PLANT -> RADAR CLOCK
    // ---------------------------------------------------------------
    const pStartX = tx + tankW + 8;
    const clkR = Math.min(54, W * 0.064);
    const drawCometArc = (x0, y0, cx, cy, x1, y1, color, phaseShift, dashed = false) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.34;
      ctx.lineWidth = 2;
      if (dashed) ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;

      // 3 glowing comets with fading multi-point trails
      for (let i = 0; i < 3; i++) {
        const headT = (clockPhase * 1.25 + phaseShift + i * 0.333) % 1;
        for (let tr = 5; tr >= 0; tr--) {
          const tt = Math.max(0, headT - tr * 0.018);
          const [px, py] = qbez(tt, x0, y0, cx, cy, x1, y1);
          ctx.fillStyle = color;
          ctx.globalAlpha = (1 - tr / 6) * 0.92;
          ctx.beginPath(); ctx.arc(px, py, 4.4 - tr * 0.55, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    };

    drawCometArc(pStartX, midY - 26, (pStartX + midX - clkR) * 0.5, midY - 76, midX - clkR - 10, midY - 14, cryo, 0, false);
    drawCometArc(pStartX, midY + 26, (pStartX + midX - clkR) * 0.5, midY + 76, midX - clkR - 10, midY + 14, mode === "tambat" ? amber : verm, 0.5, true);

    // ---------------------------------------------------------------
    // MODULE 2 (CENTER): HOLOGRAPHIC DUAL-DEADLINE SONAR CLOCK
    // ---------------------------------------------------------------
    ctx.save();
    ctx.translate(midX, midY - 6);

    // Outer rotating holographic segmented rings
    ctx.save();
    ctx.rotate(now * 0.0005);
    ctx.strokeStyle = isLight ? "rgba(18,28,26,0.18)" : "rgba(146,114,255,0.34)";
    ctx.lineWidth = 1.4;
    ctx.setLineDash([14, 8, 4, 8]);
    ctx.beginPath(); ctx.arc(0, 0, clkR + 22, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Precision dial bezel ticks
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const r1 = clkR + 5;
      const r2 = clkR + (i % 9 === 0 ? 15 : i % 3 === 0 ? 10 : 7);
      ctx.strokeStyle = i % 9 === 0 ? ink : dim;
      ctx.lineWidth = i % 9 === 0 ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
      ctx.stroke();
    }

    // Sonar trailing gradient fan
    const sweepA = -Math.PI * 0.5 + clockPhase * Math.PI * 2;
    for (let k = 0; k < 10; k++) {
      const a1 = sweepA - k * 0.08;
      const a2 = sweepA - (k + 1) * 0.08;
      ctx.fillStyle = mode === "tambat" ? cryo : verm;
      ctx.globalAlpha = (1 - k / 10) * 0.12;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, clkR - 6, a2, a1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Active progress arc with dual-pass neon glow (GPU-friendly, zero shadowBlur lag)
    ctx.strokeStyle = mode === "tambat" ? cryo : verm;
    ctx.globalAlpha = 0.24;
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.arc(0, 0, clkR - 4, -Math.PI * 0.5, sweepA);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(0, 0, clkR - 4, -Math.PI * 0.5, sweepA);
    ctx.stroke();

    // 1-hour critical substitute window wedge
    ctx.fillStyle = mode === "tambat" ? "rgba(78,242,210,0.16)" : "rgba(255,76,41,0.22)";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, clkR - 9, -Math.PI * 0.06, Math.PI * 0.44);
    ctx.closePath();
    ctx.fill();

    // Sweeping indicator needle
    ctx.strokeStyle = amber;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(sweepA) * (clkR - 9), Math.sin(sweepA) * (clkR - 9));
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = mode === "tambat" ? cryo : verm;
    ctx.font = "bold 17px monospace";
    ctx.textAlign = "center";
    ctx.fillText(mode === "tambat" ? "03:00" : "04:00", 0, -14);
    ctx.fillStyle = ink;
    ctx.font = "bold 9.5px monospace";
    ctx.fillText(mode === "tambat" ? (isEn ? "NOTICE GATE" : "GERBANG KABAR") : (isEn ? "PICKUP ONLY" : "AMBIL SAJA"), 0, 29);
    ctx.restore();

    ctx.fillStyle = dim;
    ctx.font = "bold 9.5px monospace";
    ctx.textAlign = "center";
    ctx.fillText(
      mode === "tambat"
        ? (isEn ? "KPS-01  |  1-HOUR SUBSTITUTE ICE BUFFER ACTIVE" : "KPS-01  |  JENDELA CARI ES PENGGANTI 1 JAM AKTIF")
        : (isEn ? "NO EARLY GATE  |  400 OF 1,000 UNREADY AT 03:00" : "TANPA GERBANG AWAL  |  400 DARI 1.000 BELUM SIAP 03.00"),
      midX, H - 14
    );

    // ---------------------------------------------------------------
    // FIBER-OPTIC COMET ARC: CLOCK -> VESSEL
    // ---------------------------------------------------------------
    const rStartX = midX + clkR + 18;
    const rEndX = rightX - 68;
    const routeCol = mode === "tambat" ? cryo : verm;
    drawCometArc(rStartX, midY - 6, (rStartX + rEndX) * 0.5, mode === "tambat" ? midY - 64 : midY + 46, rEndX, midY - 6, routeCol, 0.25, false);

    // ---------------------------------------------------------------
    // MODULE 3 (RIGHT): ANIMATED COASTAL VESSEL + WATER WAKE + BEACON
    // ---------------------------------------------------------------
    const bob = Math.sin(now * 0.0032) * 4;
    const tilt = Math.sin(now * 0.0024) * 0.035;
    ctx.save();
    ctx.translate(rightX, midY + bob - 4);
    ctx.rotate(tilt);

    ctx.strokeStyle = routeCol;
    ctx.fillStyle = mode === "tambat"
      ? (isLight ? "rgba(0,125,109,0.14)" : "rgba(78,242,210,0.15)")
      : (isLight ? "rgba(204,51,20,0.14)" : "rgba(255,76,41,0.16)");
    ctx.lineWidth = 2.1;
    // Detailed boat hull + bow sheer + ice hold hatch
    ctx.beginPath();
    ctx.moveTo(-56, 6);
    ctx.lineTo(44, 6);
    ctx.lineTo(62, -16);
    ctx.lineTo(28, -14);
    ctx.lineTo(-48, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ice-hold compartment glowing indicator on deck
    ctx.fillStyle = cryo;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(-38, -10, 22, 10);
    ctx.globalAlpha = 1;

    // Wheelhouse cabin + window + antenna mast
    ctx.strokeRect(-10, -38, 30, 24);
    ctx.fillStyle = amber;
    ctx.fillRect(0, -32, 14, 7);
    ctx.beginPath(); ctx.moveTo(6, -38); ctx.lineTo(6, -60); ctx.stroke();

    // Expanding sonar beacon ring at mast tip
    const pulseR = 3 + ((now * 0.012) % 12);
    ctx.globalAlpha = Math.max(0, 1 - pulseR / 15);
    ctx.strokeStyle = routeCol;
    ctx.beginPath(); ctx.arc(6, -62, pulseR, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = routeCol;
    ctx.beginPath(); ctx.arc(6, -62, 3, 0, Math.PI * 2); ctx.fill();

    // Dual layered sea wake ripples beneath hull
    for (let wIdx = 0; wIdx < 2; wIdx++) {
      ctx.strokeStyle = wIdx === 0 ? violet : cryo;
      ctx.globalAlpha = wIdx === 0 ? 0.85 : 0.45;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = -68; x <= 68; x += 5) {
        const wy = 18 + wIdx * 7 + Math.sin(x * 0.10 + now * 0.005 + wIdx * 1.4) * 2.6;
        if (x === -68) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = routeCol;
    ctx.font = "bold 11px monospace";
    ctx.textAlign = "center";
    ctx.fillText(
      mode === "tambat"
        ? (isEn ? "REROUTED ON TIME  03:00" : "SEMPAT CARI ES LAIN  03.00")
        : (isEn ? "CAUGHT LATE  SAIL DELAYED" : "TERLAMBAT KABAR  TERTUNDA"),
      rightX, midY + 56
    );
    ctx.fillStyle = dim;
    ctx.font = "10px monospace";
    ctx.fillText(
      mode === "tambat"
        ? (isEn ? "200 kg locked + 1 hr option" : "200 kg terkunci + opsi 1 jam")
        : (isEn ? "No substitute window left" : "Waktu cari pengganti habis"),
      rightX, midY + 72
    );
  };
  requestAnimationFrame(draw);
  return { setMode };
}

// 3 Documentary Mini-Motion Canvases inside the Pujiharjo Public Facts Cards
export function initFactCanvases(getTheme) {
  const c1 = document.getElementById("fact-anim-1");
  const c2 = document.getElementById("fact-anim-2");
  const c3 = document.getElementById("fact-anim-3");
  if (!c1 || !c2 || !c3) return;

  const sizes = new WeakMap();
  const prep = (c) => {
    const w = c.clientWidth || 320, h = 64;
    if (sizes.get(c) !== w) {
      c.width = w * 2; c.height = h * 2;
      sizes.set(c, w);
    }
    const ctx = c.getContext("2d");
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    return { ctx, w, h };
  };

  let visible = true;
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; }, { threshold: 0.05 }).observe(c1.closest("section") || c1);

  let last = 0;
  const tick = (now) => {
    requestAnimationFrame(tick);
    if (!visible || now - last < 40) return;
    last = now;
    const t = now * 0.001;
    const isLight = getTheme() === "light";
    const cryo = isLight ? "#007d6d" : "#4ef2d2";
    const amber = isLight ? "#b86c00" : "#ffb338";
    const verm = isLight ? "#cc3314" : "#ff4c29";
    const line = isLight ? "rgba(18,28,26,0.16)" : "rgba(236,231,218,0.15)";

    // Card 1: Coastal 3-4h transit line compressing to village dock
    {
      const { ctx, w, h } = prep(c1);
      ctx.clearRect(0, 0, w, h);
      const y = h * 0.55;
      ctx.strokeStyle = line; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(14, y); ctx.lineTo(w - 14, y); ctx.stroke(); ctx.setLineDash([]);
      const px = 14 + ((t * 0.28) % 1) * (w - 28);
      ctx.strokeStyle = verm; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(14, y); ctx.lineTo(px, y); ctx.stroke();
      ctx.fillStyle = amber; ctx.beginPath(); ctx.arc(px, y, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = cryo; ctx.beginPath(); ctx.arc(14, y, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = verm; ctx.beginPath(); ctx.arc(w - 14, y, 4, 0, Math.PI * 2); ctx.fill();
    }

    // Card 2: Live 28-ton weekly water consumption bars (14 cycles = 2/day)
    {
      const { ctx, w, h } = prep(c2);
      ctx.clearRect(0, 0, w, h);
      const n = 14, gap = 4, bw = (w - 24 - (n - 1) * gap) / n;
      for (let i = 0; i < n; i++) {
        const bh = 16 + Math.abs(Math.sin(t * 1.6 + i * 0.55)) * 34;
        ctx.fillStyle = i % 2 === 0 ? cryo : amber;
        ctx.globalAlpha = 0.82;
        ctx.fillRect(12 + i * (bw + gap), h - 8 - bh, bw, bh);
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = verm; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(8, 16); ctx.lineTo(w - 8, 16); ctx.stroke(); ctx.setLineDash([]);
    }

    // Card 3: 1,269 KNMP Coastal Radar Node Constellation
    {
      const { ctx, w, h } = prep(c3);
      ctx.clearRect(0, 0, w, h);
      const pts = [[0.10,0.62],[0.22,0.44],[0.34,0.68],[0.48,0.36],[0.62,0.58],[0.76,0.34],[0.90,0.52]];
      ctx.strokeStyle = line; ctx.lineWidth = 1.2;
      ctx.beginPath();
      pts.forEach(([ux, uy], i) => { if (i === 0) ctx.moveTo(ux * w, uy * h); else ctx.lineTo(ux * w, uy * h); });
      ctx.stroke();
      const activeIdx = Math.floor(t * 1.8) % pts.length;
      pts.forEach(([ux, uy], i) => {
        const x = ux * w, y = uy * h;
        const hot = i === activeIdx;
        if (hot) {
          ctx.strokeStyle = amber; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(x, y, 5 + ((t * 14) % 9), 0, Math.PI * 2); ctx.stroke();
        }
        ctx.fillStyle = hot ? verm : cryo;
        ctx.beginPath(); ctx.arc(x, y, hot ? 4.2 : 2.8, 0, Math.PI * 2); ctx.fill();
      });
    }
  };
  requestAnimationFrame(tick);
}

// Live Oscilloscope Comparison Canvas in Bode Section:
// Raw Vibrating Load-Cell Noise (Vermilion) vs Live 1st-Order Filtered Mass (Cryo)
export function initLiveNoiseFilterCanvas(getTheme, getTau) {
  const c = document.getElementById("bode-live-wave");
  if (!c) return;
  let visible = true;
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; }, { threshold: 0.05 }).observe(c);

  const N = 160;
  const rawBuf = new Array(N).fill(200);
  const fltBuf = new Array(N).fill(200);
  let yFilt = 200;
  let stepTimer = 0;

  let lastW = 0;
  let last = 0;
  const tick = (now) => {
    requestAnimationFrame(tick);
    if (!visible || now - last < 45) return;
    last = now;
    const dt = 0.08;
    const tau = Math.max(0.5, getTau());
    stepTimer += dt;
    // Periodic 200 kg block drop & lift cycle with realistic 1-3 Hz compressor/impact jitter
    const target = (stepTimer % 12) < 1.8 ? 0 : 200;
    const noise = target > 0
      ? Math.sin(stepTimer * 7.5) * 14 + Math.cos(stepTimer * 13.2) * 8 + (Math.random() - 0.5) * 6
      : (Math.random() - 0.5) * 2;
    const rawVal = Math.max(0, target + noise);
    const alpha = dt / (tau + dt);
    yFilt = yFilt + alpha * (rawVal - yFilt);

    rawBuf.shift(); rawBuf.push(rawVal);
    fltBuf.shift(); fltBuf.push(yFilt);

    const w = c.clientWidth || 640, h = 140;
    if (lastW !== w) {
      c.width = w * 2; c.height = h * 2;
      lastW = w;
    }
    const ctx = c.getContext("2d");
    ctx.setTransform(2, 0, 0, 2, 0, 0);

    const isLight = getTheme() === "light";
    const cryo = isLight ? "#007d6d" : "#4ef2d2";
    const verm = isLight ? "#cc3314" : "#ff4c29";
    const grid = isLight ? "rgba(18,28,26,0.10)" : "rgba(236,231,218,0.10)";

    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = grid; ctx.lineWidth = 1;
    for (const kg of [0, 100, 200]) {
      const y = h - 16 - (kg / 235) * (h - 28);
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    const plot = (buf, col, lw, alpha) => {
      ctx.save();
      ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.globalAlpha = alpha;
      ctx.beginPath();
      buf.forEach((v, i) => {
        const x = (i / (N - 1)) * w;
        const y = h - 16 - (Math.min(230, v) / 235) * (h - 28);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.restore();
    };
    plot(rawBuf, verm, 1.3, 0.72);
    plot(fltBuf, cryo, 2.5, 1.0);
  };
  requestAnimationFrame(tick);
}

// Alight-Motion Bottom Keyframe Timeline & Real-Time Oscilloscope HUD Dock (ZERO middle-dots!)
export function initHudDock(getTheme) {
  const waveCanvas = document.getElementById("hud-wave");
  const tcEl = document.getElementById("hud-tc");
  const progEl = document.getElementById("hud-prog-fill");
  const chEl = document.getElementById("hud-chapter");
  if (!waveCanvas || !tcEl) return;

  const ctx = waveCanvas.getContext("2d");
  const W = 132, H = 22;
  waveCanvas.width = W * 2;
  waveCanvas.height = H * 2;
  ctx.scale(2, 2);

  let lastY = window.scrollY;
  let scrollVel = 0;
  let phase = 0;
  let lastDraw = 0;

  const tick = (now) => {
    requestAnimationFrame(tick);
    if (now - lastDraw < 33) return;
    lastDraw = now;

    const dy = Math.abs(window.scrollY - lastY);
    lastY = window.scrollY;
    scrollVel = scrollVel * 0.84 + Math.min(28, dy) * 0.16;

    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const pct = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    if (progEl) progEl.style.width = `${(pct * 100).toFixed(1)}%`;

    const totalFrames = Math.round(pct * 9 * 30 * 60);
    const mins = Math.floor(totalFrames / (30 * 60));
    const secs = Math.floor((totalFrames / 30) % 60);
    const frms = totalFrames % 30;
    tcEl.textContent = `TC ${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}:${String(frms).padStart(2, "0")}`;

    if (chEl) {
      let activeCh = "00";
      const midView = window.scrollY + window.innerHeight * 0.42;
      document.querySelectorAll("section[data-chapter]").forEach((sec) => {
        if (sec.offsetTop <= midView) activeCh = sec.dataset.chapter || activeCh;
      });
      chEl.textContent = `CH ${activeCh}`;
    }

    phase += 0.18 + scrollVel * 0.04;
    const amp = 2.4 + Math.min(7.5, scrollVel * 0.45);
    const isLight = getTheme() === "light";
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = isLight ? "#007d6d" : "#4ef2d2";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 3) {
      const env = Math.sin((x / W) * Math.PI);
      const y = H * 0.5 + Math.sin(x * 0.14 + phase) * amp * env;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  };
  requestAnimationFrame(tick);
}

// Physical 3D Tilt + Dynamic Metallic Specular Sheen on Engineering Cards
export function initTactileCards() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  const cards = document.querySelectorAll(".fact-card, .limit-card, .scrub-stat, .d-stat, .r-line, .team-card");
  cards.forEach((card) => {
    card.classList.add("is-tactile-card");
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      const rx = (0.5 - py) * 9;
      const ry = (px - 0.5) * 11;
      card.style.setProperty("--sx", `${(px * 100).toFixed(1)}%`);
      card.style.setProperty("--sy", `${(py * 100).toFixed(1)}%`);
      card.style.transform = `perspective(720px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-2px)`;
    });
    card.addEventListener("pointerleave", () => {
      card.style.transform = "";
    });
  });
}
