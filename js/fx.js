// Signature kinetic interaction engine for KAPSTAN (KPS-01 — TAMBAT)
// 1. Nothin'-inspired Neon Ink Brush Trail + Per-Character Morph on [data-brush]
// 2. ContentArchitecture-inspired Algorithmic Cipher Decode & GlyphSeams
// 3. Sony Walkman-inspired Scroll-Scrubbed Highlight Statement
// 4. Custom Engineering Reticle + 4D Ghost Parallax + Lenis + GSAP ScrollTrigger

const GLYPHS = "0123456789ABCDEF±×÷ΣΔ%#";

export function decodeElement(el, finalStr, duration = 680) {
  if (!el) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) {
    el.textContent = finalStr;
    return;
  }
  const start = performance.now();
  const len = finalStr.length;
  const step = (now) => {
    const p = Math.min(1, (now - start) / duration);
    const locked = Math.floor(p * len);
    let out = "";
    for (let i = 0; i < len; i++) {
      const ch = finalStr[i];
      if (i < locked || ch === " " || ch === "|") {
        out += ch;
      } else {
        out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      }
    }
    el.textContent = out;
    if (p < 1) requestAnimationFrame(step);
    else el.textContent = finalStr;
  };
  requestAnimationFrame(step);
}

export function splitBrushTargets() {
  document.querySelectorAll("[data-brush]").forEach((el) => {
    // Skip scrub-statement which manages its own .scrub-word spans
    if (el.id === "scrub-statement") return;
    const raw = el.dataset.rawText || el.textContent.trim();
    el.dataset.rawText = raw;
    el.innerHTML = "";
    const frag = document.createDocumentFragment();
    const words = raw.split(/\s+/);
    words.forEach((word, wIdx) => {
      const wSpan = document.createElement("span");
      wSpan.className = "b-word";
      for (const ch of word) {
        const sp = document.createElement("span");
        sp.className = "b-char";
        sp.textContent = ch;
        wSpan.appendChild(sp);
      }
      frag.appendChild(wSpan);
      if (wIdx < words.length - 1) frag.appendChild(document.createTextNode(" "));
    });
    el.appendChild(frag);
  });
}

export function initBrushAndReticle() {
  const canvas = document.getElementById("brush-canvas");
  const reticle = document.getElementById("reticle");
  const reticleTxt = document.getElementById("reticle-readout");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  let w = 0, h = 0, dpr = 1;
  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  window.addEventListener("resize", resize);
  resize();

  const trail = [];
  let px = -200, py = -200;
  let rx = -200, ry = -200;
  let overBrush = false;
  let lastMoveTime = 0;

  // Track pointer globally for 4D parallax + reticle + brush paint + char morph
  window.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    px = e.clientX;
    py = e.clientY;
    lastMoveTime = performance.now();

    // Update 4D Neon-Ghost parallax CSS vars (-1 to +1)
    const nx = (px / Math.max(1, w)) * 2 - 1;
    const ny = (py / Math.max(1, h)) * 2 - 1;
    document.documentElement.style.setProperty("--mx", nx.toFixed(3));
    document.documentElement.style.setProperty("--my", ny.toFixed(3));

    const target = e.target;
    const brushHost = target && target.closest ? target.closest("[data-brush], [data-brush-zone]") : null;
    const interactive = target && target.closest ? target.closest("a, button, input, [role='button']") : null;
    overBrush = Boolean(brushHost);

    if (reticle) {
      reticle.classList.add("is-active");
      reticle.classList.toggle("is-brush", overBrush);
      reticle.classList.toggle("is-interactive", Boolean(interactive) && !overBrush);
      if (reticleTxt) {
        const tag = overBrush ? "INK" : interactive ? "ACT" : "KPS";
        reticleTxt.textContent = `${tag} ${String(Math.round(px)).padStart(4, "0")},${String(Math.round(py)).padStart(4, "0")}`;
      }
    }

    // Paint calligraphic neon brush trail when touching important [data-brush] text
    if (overBrush) {
      trail.push({
        x: px,
        y: py,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        life: 1.0,
        radius: 14 + Math.min(18, Math.hypot(e.movementX || 0, e.movementY || 0) * 0.55)
      });
      if (trail.length > 52) trail.shift();

      // Magnetic per-letter morph on nearby .b-char elements (Nothin' tactile effect)
      const chars = brushHost.querySelectorAll(".b-char");
      chars.forEach((sp) => {
        const r = sp.getBoundingClientRect();
        const cx = r.left + r.width * 0.5;
        const cy = r.top + r.height * 0.5;
        const dist = Math.hypot(px - cx, py - cy);
        if (dist < 88) {
          const f = 1 - dist / 88;
          const dy = -f * 9;
          const skew = ((px - cx) / 88) * -14 * f;
          const sc = 1 + f * 0.14;
          sp.classList.add("is-touched");
          sp.style.transform = `translate3d(0, ${dy.toFixed(1)}px, 0) skewX(${skew.toFixed(1)}deg) scale(${sc.toFixed(3)})`;
        } else if (sp.classList.contains("is-touched")) {
          sp.classList.remove("is-touched");
          sp.style.transform = "";
        }
      });
    }
  });

  // Clear touched characters when pointer leaves brush host
  document.addEventListener("pointerout", (e) => {
    const host = e.target && e.target.closest ? e.target.closest("[data-brush]") : null;
    if (host && (!e.relatedTarget || !host.contains(e.relatedTarget))) {
      host.querySelectorAll(".b-char.is-touched").forEach((sp) => {
        sp.classList.remove("is-touched");
        sp.style.transform = "";
      });
    }
  });

  let hadTrail = false;
  const renderBrush = () => {
    requestAnimationFrame(renderBrush);

    // Smooth reticle follow
    if (reticle && reticle.classList.contains("is-active")) {
      const dx = px - rx, dy = py - ry;
      if (Math.abs(dx) > 0.2 || Math.abs(dy) > 0.2) {
        rx += dx * 0.24;
        ry += dy * 0.24;
        reticle.style.transform = `translate3d(${(rx - 12).toFixed(1)}px, ${(ry - 12).toFixed(1)}px, 0)`;
      }
    }

    if (!trail.length) {
      if (hadTrail) {
        ctx.clearRect(0, 0, w, h);
        hadTrail = false;
      }
      return;
    }
    hadTrail = true;

    ctx.clearRect(0, 0, w, h);
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    ctx.globalCompositeOperation = isLight ? "multiply" : "screen";

    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1];
      const b = trail[i];
      const alpha = Math.max(0, b.life * (isLight ? 0.36 : 0.44));
      if (alpha <= 0.01) continue;

      const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      grad.addColorStop(0, `rgba(255, 179, 56, ${alpha})`);
      grad.addColorStop(0.55, `rgba(255, 76, 41, ${alpha})`);
      grad.addColorStop(1, `rgba(146, 114, 255, ${alpha * 0.85})`);

      ctx.strokeStyle = grad;
      ctx.lineWidth = b.radius * b.life;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    // Decay points smoothly
    for (let i = trail.length - 1; i >= 0; i--) {
      trail[i].life -= 0.026;
      trail[i].x += trail[i].vx;
      trail[i].y += trail[i].vy;
      if (trail[i].life <= 0) trail.splice(i, 1);
    }
    ctx.globalCompositeOperation = "source-over";
  };
  requestAnimationFrame(renderBrush);
}

// Horizontal Algorithmic GlyphSeams (ContentArchitecture inspired)
export function initGlyphSeams() {
  const streams = Array.from(document.querySelectorAll(".glyph-stream"));
  const gen = (n = 44) => {
    let s = "";
    for (let i = 0; i < n; i++) s += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
    return s;
  };
  streams.forEach((el) => { el.textContent = gen(48); });

  let lastY = window.scrollY;
  let cooldown = 0;
  const tick = () => {
    requestAnimationFrame(tick);
    const dy = Math.abs(window.scrollY - lastY);
    lastY = window.scrollY;
    if (dy > 1.5 && performance.now() > cooldown) {
      cooldown = performance.now() + 45;
      streams.forEach((el) => { el.textContent = gen(48); });
    }
  };
  requestAnimationFrame(tick);
}

// Sony Walkman Scroll-Scrubbed Highlight + ContentArchitecture Cipher Counters + Anatomy Scroll Explode
export function initScrollChoreography(anatomyConsole, onExplodeSync) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Lenis smooth scroll (skip if reduced motion)
  let lenis = null;
  if (!reduced && window.Lenis) {
    lenis = new window.Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true
    });
    const raf = (time) => {
      lenis.raf(time);
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);
  }

  if (window.gsap && window.ScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);
    if (lenis) {
      lenis.on("scroll", window.ScrollTrigger.update);
    }

    // 1. Sony Walkman Scrubbed Statement Highlight
    const scrubSec = document.getElementById("sec-dilemma");
    if (scrubSec) {
      const updateScrub = (progress) => {
        const words = scrubSec.querySelectorAll(".scrub-word");
        const count = words.length;
        const litCount = Math.round(progress * (count + 2));
        words.forEach((w, i) => w.classList.toggle("is-lit", i < litCount));
      };
      window.ScrollTrigger.create({
        trigger: scrubSec,
        start: "top 65%",
        end: "bottom 82%",
        scrub: 0.25,
        onUpdate: (self) => updateScrub(self.progress)
      });
    }

    // 2. Anatomy Pinned Progressive 3D Explode on Scroll
    const anatSec = document.getElementById("sec-anatomy");
    if (anatSec && anatomyConsole) {
      window.ScrollTrigger.create({
        trigger: anatSec,
        start: "top 55%",
        end: "bottom 85%",
        scrub: 0.3,
        onUpdate: (self) => {
          if (anatomyConsole.userDragging) return;
          const p = self.progress;
          anatomyConsole.setExplode(p);
          anatomyConsole.targetYaw = -0.52 - p * 0.68;
          anatomyConsole.targetPitch = 0.28 - p * 0.08;
          if (onExplodeSync) onExplodeSync(p);
        }
      });
    }

    // 3. Cipher decode numbers on entering viewport
    document.querySelectorAll("[data-cipher]").forEach((el) => {
      window.ScrollTrigger.create({
        trigger: el,
        start: "top 88%",
        once: true,
        onEnter: () => decodeElement(el, el.dataset.cipher || el.textContent, 760)
      });
    });

    // 4. Right-Side Minimap Rail & Nav Active Sync
    const chapters = Array.from(document.querySelectorAll("section[data-chapter]"));
    const railDots = Array.from(document.querySelectorAll(".minimap-dot"));
    const navLinks = Array.from(document.querySelectorAll(".nav-links a"));
    chapters.forEach((sec) => {
      window.ScrollTrigger.create({
        trigger: sec,
        start: "top 45%",
        end: "bottom 45%",
        onToggle: (self) => {
          if (!self.isActive) return;
          const id = sec.id;
          railDots.forEach((d) => d.classList.toggle("is-active", d.dataset.target === id));
          navLinks.forEach((a) => a.classList.toggle("is-current", a.getAttribute("href") === `#${id}`));
        }
      });
    });
  }

  return lenis;
}

export function buildScrubStatement(containerEl, lineA, lineB) {
  if (!containerEl) return;
  const accents = new Set(["04.00.", "03.00.", "04:00", "03:00.", "terlambat", "late", "kabar", "warn", "KAPSTAN", "TAMBAT"]);
  const highlights = new Set(["03.00.", "03:00.", "terlambat", "late", "kabar", "warn"]);

  const mkLine = (str) =>
    str.split(" ").map((word) => {
      const clean = word.toLowerCase();
      const cls = ["scrub-word"];
      if (accents.has(word) || accents.has(clean)) cls.push("is-accent");
      if (highlights.has(word) || highlights.has(clean)) cls.push("is-highlight");
      return `<span class="${cls.join(" ")}">${word}</span>`;
    }).join(" ");

  containerEl.innerHTML = `${mkLine(lineA)}<br/>${mkLine(lineB)}`;
}
