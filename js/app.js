// Core application logic for KAPSTAN (KPS-01 — TAMBAT)
// Exact synthetic simulation model (verified against uji.py), interactive charts,
// bilingual dictionary (ID/EN), dark/light theme, and deterministic automation hook.

import { I18N } from "./i18n.js";
import { KapstanConsole3D } from "./console3d.js";
import { sfx } from "./sfx.js";
import { initWorldCGI } from "./world_bg.js";
import {
  initMotionLab,
  initFactCanvases,
  initLiveNoiseFilterCanvas,
  initHudDock,
  initTactileCards
} from "./motion_lab.js";
import {
  decodeElement,
  splitBrushTargets,
  initBrushAndReticle,
  initGlyphSeams,
  initScrollChoreography,
  buildScrubStatement
} from "./fx.js";

const STRESS_DELTAS = [0, 5, 10, 15, 20];

// Verified exact numbers from rekap.csv
const REGIMES = {
  dasar: {
    N: 15625,
    maxBar: 5400,
    rows: [
      { id: "stock",  labelId: "Stok saja",          labelEn: "Stock only",       fail: 0,    hold: 2744 },
      { id: "three",  labelId: "Tiga batas (≥ 100)", labelEn: "Three limits ≥100",fail: 5256, hold: 0 },
      { id: "m10",    labelId: "Margin 10 poin",     labelEn: "10-pt margin",     fail: 1178, hold: 547 },
      { id: "k63",    labelId: "TAMBAT K ≥ 63",      labelEn: "TAMBAT K ≥ 63",    fail: 600,  hold: 844 },
      { id: "k94",    labelId: "TAMBAT K ≥ 94",      labelEn: "TAMBAT K ≥ 94",    fail: 0,    hold: 1744 }
    ]
  },
  serentak: {
    N: 625,
    maxBar: 200,
    rows: [
      { id: "stock",  labelId: "Stok saja",          labelEn: "Stock only",       fail: 0,   hold: 134 },
      { id: "three",  labelId: "Tiga batas (≥ 100)", labelEn: "Three limits ≥100",fail: 186, hold: 0 },
      { id: "m10",    labelId: "Margin 10 poin",     labelEn: "10-pt margin",     fail: 38,  hold: 37 },
      { id: "k63",    labelId: "TAMBAT K ≥ 63",      labelEn: "TAMBAT K ≥ 63",    fail: 24,  hold: 58 },
      { id: "k94",    labelId: "TAMBAT K ≥ 94",      labelEn: "TAMBAT K ≥ 94",    fail: 0,   hold: 94 }
    ]
  },
  ekstrem: {
    N: 15625,
    maxBar: 6000,
    rows: [
      { id: "stock",  labelId: "Stok saja",          labelEn: "Stock only",       fail: 0,    hold: 2197 },
      { id: "three",  labelId: "Tiga batas (≥ 100)", labelEn: "Three limits ≥100",fail: 5803, hold: 0 },
      { id: "m10",    labelId: "Margin 10 poin",     labelEn: "10-pt margin",     fail: 1647, hold: 469 },
      { id: "k63",    labelId: "TAMBAT K ≥ 63",      labelEn: "TAMBAT K ≥ 63",    fail: 1042, hold: 739 },
      { id: "k94",    labelId: "TAMBAT K ≥ 94",      labelEn: "TAMBAT K ≥ 94",    fail: 271,  hold: 1468 }
    ]
  },
  ringan: {
    N: 15625,
    maxBar: 4300,
    rows: [
      { id: "stock",  labelId: "Stok saja",          labelEn: "Stock only",       fail: 0,    hold: 4096 },
      { id: "three",  labelId: "Tiga batas (≥ 100)", labelEn: "Three limits ≥100",fail: 3904, hold: 0 },
      { id: "m10",    labelId: "Margin 10 poin",     labelEn: "10-pt margin",     fail: 0,    hold: 721 },
      { id: "k63",    labelId: "TAMBAT K ≥ 63",      labelEn: "TAMBAT K ≥ 63",    fail: 0,    hold: 1596 },
      { id: "k94",    labelId: "TAMBAT K ≥ 94",      labelEn: "TAMBAT K ≥ 94",    fail: 0,    hold: 3096 }
    ]
  },
  tepat: {
    N: 125,
    maxBar: 72,
    rows: [
      { id: "stock",  labelId: "Stok saja",          labelEn: "Stock only",       fail: 0, hold: 64 },
      { id: "three",  labelId: "Tiga batas (≥ 100)", labelEn: "Three limits ≥100",fail: 0, hold: 0 },
      { id: "m10",    labelId: "Margin 10 poin",     labelEn: "10-pt margin",     fail: 0, hold: 37 },
      { id: "k63",    labelId: "TAMBAT K ≥ 63",      labelEn: "TAMBAT K ≥ 63",    fail: 0, hold: 44 },
      { id: "k94",    labelId: "TAMBAT K ≥ 94",      labelEn: "TAMBAT K ≥ 94",    fail: 0, hold: 56 }
    ]
  }
};

// Parse URL params for deterministic language/theme/recording control
const params = new URLSearchParams(window.location.search);
let lang = params.get("lang") === "en" ? "en" : (localStorage.getItem("kapstan_lang") || "id");
if (params.get("lang") === "id") lang = "id";
let theme = params.get("theme") === "light" ? "light" : (params.get("theme") === "dark" ? "dark" : (localStorage.getItem("kapstan_theme") || "dark"));
const skipBoot = params.get("skipboot") === "1";

document.documentElement.setAttribute("data-theme", theme);
document.documentElement.lang = lang;

const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const fmtNum = (n, dec = 0) =>
  Number(n).toLocaleString(lang === "en" ? "en-US" : "id-ID", {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec
  });

// Exact core TAMBAT math function (exposed globally for automated verification)
export function evaluateTambat({ w, e, t, early, stale, strict }) {
  const threshold = strict ? 94 : 63;
  const effT = Math.max(0, t - (early ? 1 : 0));
  const ratios = [(w / 2000) * 100, (e / 240) * 100, (effT / 8) * 100];
  const counts = ratios.map((r) => STRESS_DELTAS.filter((d) => r - d >= 99.999999).length);
  const k = counts[0] * counts[1] * counts[2];
  const pass = !stale && k >= threshold;
  return {
    freeStock: 200,
    extraKg: pass ? 1800 : 0,
    ratios,
    counts,
    k,
    threshold,
    pass,
    stale,
    early
  };
}

let heroConsole = null;
let anatomyConsole = null;
let selectedPartIdx = 0;
let currentRegime = "dasar";
let currentDualMode = "check03";
let currentFlowMode = "normal";
let lastSimState = null;

// --- Boot Preloader ---
function runBoot() {
  const screen = $("#boot-screen");
  if (!screen) return;
  if (skipBoot || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    screen.classList.add("is-done");
    return;
  }
  const lines = I18N[lang].bootSeq;
  const ul = $("#boot-lines");
  const fill = $("#boot-bar-fill");
  ul.innerHTML = "";
  lines.forEach((txt, i) => {
    setTimeout(() => {
      const li = document.createElement("li");
      li.textContent = `[0${i + 1}] ${txt}`;
      ul.appendChild(li);
      fill.style.width = `${((i + 1) / lines.length) * 100}%`;
    }, i * 165);
  });
  setTimeout(() => screen.classList.add("is-done"), lines.length * 165 + 260);
}

// --- Apply Language Dictionary ---
function applyLang(nextLang) {
  lang = nextLang;
  localStorage.setItem("kapstan_lang", lang);
  document.documentElement.lang = lang;
  const dict = I18N[lang];
  document.title = dict.pageTitle;

  $$("[data-i18n]").forEach((el) => {
    const path = el.dataset.i18n.split(".");
    let val = dict;
    for (const k of path) val = val?.[k];
    if (typeof val === "string") {
      el.dataset.rawText = val;
      el.textContent = val;
    }
  });

  // Update language pills
  $$("[data-set-lang]").forEach((b) => b.classList.toggle("is-on", b.dataset.setLang === lang));

  // Rebuild Sony Walkman scrubbed statement
  buildScrubStatement($("#scrub-statement"), dict.scrub.statementA, dict.scrub.statementB);
  // Make visible if already scrolled past
  const scrubSec = $("#sec-dilemma");
  if (scrubSec && window.scrollY > scrubSec.offsetTop - 200) {
    scrubSec.querySelectorAll(".scrub-word").forEach((w) => w.classList.add("is-lit"));
  }

  // Re-split [data-brush] targets
  splitBrushTargets();

  // Sync 3D callout labels & spec drawer
  if (heroConsole) heroConsole.updatePinLabels(dict.anatomy.parts);
  if (anatomyConsole) anatomyConsole.updatePinLabels(dict.anatomy.parts);
  renderSpecDrawer(selectedPartIdx);

  // Sync dynamic sections
  updateSimulator();
  renderDualDeadline(currentDualMode);
  renderEvidence(currentRegime);
  renderCostRatioChart();
  updateBreakEven();
  renderBodeAll();
  renderFlowchart(currentFlowMode);
}

function applyTheme(nextTheme) {
  theme = nextTheme;
  localStorage.setItem("kapstan_theme", theme);
  document.documentElement.setAttribute("data-theme", theme);
  $$("[data-set-theme]").forEach((b) => b.classList.toggle("is-on", b.dataset.setTheme === theme));
  renderDualDeadline(currentDualMode);
  renderCostRatioChart();
  renderBodeAll();
}

// --- Spec Drawer for 7 Anatomy Parts ---
function renderSpecDrawer(idx) {
  selectedPartIdx = idx;
  const dict = I18N[lang].anatomy;
  const part = dict.parts[idx];
  if (!part) return;

  const pills = $("#part-pills");
  if (pills) {
    pills.innerHTML = dict.parts
      .map((p, i) => `<button type="button" class="part-pill ${i === idx ? "is-active" : ""}" data-part="${i}">${p.id}</button>`)
      .join("");
    pills.querySelectorAll(".part-pill").forEach((b) => {
      b.onclick = () => {
        const i = Number(b.dataset.part);
        renderSpecDrawer(i);
        if (anatomyConsole) anatomyConsole.focusPart(i, false);
      };
    });
  }
  $("#spec-num").textContent = part.id;
  $("#spec-name").textContent = part.name;
  $("#spec-role").textContent = part.role;
  $("#spec-fn").textContent = part.fn;
  $("#spec-risk").textContent = part.risk;
  $("#spec-action").textContent = part.action;
}

// --- Simulator + 125-Scenario 5x5x5 Cube Matrix ---
function buildMatrixDOM() {
  const host = $("#matrix-slices");
  if (!host) return;
  host.innerHTML = "";
  STRESS_DELTAS.forEach((dt, tIdx) => {
    const slice = document.createElement("div");
    slice.className = "m-slice";
    slice.innerHTML = `<div class="m-slice-lbl">ΔT −${dt}</div><div class="m-grid" data-slice="${tIdx}"></div>`;
    const grid = slice.querySelector(".m-grid");
    for (let wi = 0; wi < 5; wi++) {
      for (let ei = 0; ei < 5; ei++) {
        const c = document.createElement("div");
        c.className = "m-cell";
        c.dataset.w = wi;
        c.dataset.e = ei;
        c.dataset.t = tIdx;
        grid.appendChild(c);
      }
    }
    host.appendChild(slice);
  });
}

function updateSimulator() {
  const w = Number($("#sim-w").value);
  const e = Number($("#sim-e").value);
  const t = Number($("#sim-t").value);
  const early = $("#sim-early").checked;
  const stale = $("#sim-stale").checked;
  const strict = $("#sim-strict").checked;

  const st = evaluateTambat({ w, e, t, early, stale, strict });
  lastSimState = st;
  const d = I18N[lang].sim;

  $("#val-w").textContent = `${fmtNum(w)} L (${Math.round(st.ratios[0])}%)`;
  $("#val-e").textContent = `${fmtNum(e)} kWh (${Math.round(st.ratios[1])}%)`;
  $("#val-t").textContent = `${fmtNum(t, 1)} ${lang === "en" ? "h" : "jam"} (${Math.round(st.ratios[2])}%)`;

  $("#out-free").textContent = `${fmtNum(st.freeStock)} kg`;
  $("#out-extra").textContent = `${fmtNum(st.extraKg)} kg`;

  const badge = $("#out-status");
  badge.className = "status-badge " + (st.stale ? "is-stale" : st.pass ? "is-pass" : "is-hold");
  badge.textContent = st.stale ? d.statusStale : st.pass ? d.statusPass : d.statusHold;

  const pct = st.stale ? 0 : (st.k / 125) * 100;
  $("#gauge-fill").style.width = `${pct}%`;
  $("#gauge-cut").style.left = `${(st.threshold / 125) * 100}%`;
  $("#out-support").textContent = st.stale ? "V = 0" : `${st.counts.join(" × ")} = ${st.k} / 125`;
  $("#out-thresh").textContent = `${d.threshLbl}: h = ${st.threshold}`;

  let msg = "";
  if (st.stale) {
    msg = d.msgStale;
  } else if (st.pass) {
    msg = d.msgPass;
  } else {
    const dims = [d.dimW, d.dimE, d.dimT].filter((_, i) => st.counts[i] < 5);
    msg = d.msgHoldPrefix + (dims.length ? dims.join(d.andWord) : d.dimW) + d.msgHoldSuffix;
  }
  $("#sim-msg").textContent = msg;

  // Update 125-cell stress matrix
  const [rW, rE, rT] = st.ratios;
  $$("#matrix-slices .m-cell").forEach((cell) => {
    const dw = STRESS_DELTAS[Number(cell.dataset.w)];
    const de = STRESS_DELTAS[Number(cell.dataset.e)];
    const dt = STRESS_DELTAS[Number(cell.dataset.t)];
    const ok = !st.stale && (rW - dw >= 99.999999) && (rE - de >= 99.999999) && (rT - dt >= 99.999999);
    cell.classList.toggle("is-ok", ok);
  });

  // Live sync both 3D KPS-01 displays!
  if (heroConsole) heroConsole.updateScreen(st, lang);
  if (anatomyConsole) anatomyConsole.updateScreen(st, lang);
}

// --- Dual-Deadline 1,000-Cell HiDPI Canvas Waffle ---
function buildWaffle() {
  // Rendered dynamically on #waffle-canvas
}

function renderDualDeadline(mode) {
  currentDualMode = mode;
  const d = I18N[lang].dual;
  const cfg = {
    check04: { ready: 1000, late: 0,   total: 1000, desc: d.desc04 },
    check03: { ready: 600,  late: 400, total: 1000, desc: d.desc03 },
    plan03:  { ready: 400,  late: 100, total: 500,  desc: d.descPlan03 }
  }[mode];

  $$("[data-dual]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.dual === mode)));
  $("#dual-ready").textContent = fmtNum(cfg.ready);
  $("#dual-late").textContent = fmtNum(cfg.late);
  $("#dual-total").textContent = fmtNum(cfg.total);
  $("#dual-desc").textContent = cfg.desc;

  const c = $("#waffle-canvas");
  if (!c) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = c.clientWidth || 560;
  const H = 340;
  c.width = W * dpr;
  c.height = H * dpr;
  const ctx = c.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);

  const isLight = theme === "light";
  const colOk = isLight ? "#007d6d" : "#4ef2d2";
  const colLate = isLight ? "#cc3314" : "#ff4c29";
  const colOff = isLight ? "rgba(18,28,26,0.14)" : "rgba(236,231,218,0.12)";

  const cols = 40, rows = 25, gap = 3;
  const cellW = (W - (cols - 1) * gap) / cols;
  const cellH = (H - (rows - 1) * gap) / rows;
  const sz = Math.min(cellW, cellH);
  const ox = (W - (cols * sz + (cols - 1) * gap)) * 0.5;
  const oy = (H - (rows * sz + (rows - 1) * gap)) * 0.5;

  for (let i = 0; i < 1000; i++) {
    const r = Math.floor(i / cols);
    const col = i % cols;
    const x = ox + col * (sz + gap);
    const y = oy + r * (sz + gap);
    ctx.fillStyle = i >= cfg.total ? colOff : i >= cfg.ready ? colLate : colOk;
    ctx.fillRect(x, y, sz, sz);
  }
}

// --- Evidence Paired Bars (5 stress regimes) ---
function renderEvidence(regimeKey) {
  currentRegime = regimeKey;
  $$("[data-regime]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.regime === regimeKey)));
  const reg = REGIMES[regimeKey];
  const host = $("#ev-bars");
  if (!host) return;
  host.innerHTML = reg.rows.map((r) => {
    const lbl = lang === "en" ? r.labelEn : r.labelId;
    const wFail = Math.max(r.fail > 0 ? 1.5 : 0, (r.fail / reg.maxBar) * 100);
    const wHold = Math.max(r.hold > 0 ? 1.5 : 0, (r.hold / reg.maxBar) * 100);
    return `
      <div class="bar-row">
        <div class="bar-row-lbl"><span>${lbl}</span><span>N = ${fmtNum(reg.N)}</span></div>
        <div class="bar-track">
          <div class="bar-line"><div class="bar-fill is-fail" style="width:${wFail.toFixed(1)}%"></div><span>${fmtNum(r.fail)}</span></div>
          <div class="bar-line"><div class="bar-fill is-hold" style="width:${wHold.toFixed(1)}%"></div><span>${fmtNum(r.hold)}</span></div>
        </div>
      </div>`;
  }).join("");
}

// --- Interactive Cost-Ratio Crossover Chart (r = c_g / c_t, crossover at 1.5) ---
function renderCostRatioChart() {
  const c = $("#cost-canvas");
  if (!c) return;
  const rSel = Number($("#cost-ratio").value);
  $("#cost-ratio-val").textContent = `${fmtNum(rSel, 2)}×`;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = c.clientWidth || 500;
  const h = 230;
  c.width = w * dpr;
  c.height = h * dpr;
  const ctx = c.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const isLight = theme === "light";
  const fg = isLight ? "#121c1a" : "#ece7da";
  const dim = isLight ? "rgba(18,28,26,0.22)" : "rgba(236,231,218,0.16)";
  const verm = isLight ? "#cc3314" : "#ff4c29";
  const cryo = isLight ? "#007d6d" : "#4ef2d2";
  const amb = isLight ? "#b86c00" : "#ffb338";

  ctx.clearRect(0, 0, w, h);
  const pad = { l: 48, r: 18, t: 22, b: 32 };
  const pw = w - pad.l - pad.r;
  const ph = h - pad.t - pad.b;

  const mapX = (r) => pad.l + ((r - 0.5) / 3.5) * pw;
  const mapY = (val) => pad.t + ph - (val / 3600) * ph;

  // Grid & axes
  ctx.strokeStyle = dim;
  ctx.lineWidth = 1;
  for (let yv = 0; yv <= 3600; yv += 900) {
    const yy = mapY(yv);
    ctx.beginPath(); ctx.moveTo(pad.l, yy); ctx.lineTo(w - pad.r, yy); ctx.stroke();
    ctx.fillStyle = fg; ctx.font = "10px monospace";
    ctx.fillText(fmtNum(yv), 4, yy + 3);
  }
  for (const xv of [0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0]) {
    const xx = mapX(xv);
    ctx.fillStyle = xv === 1.5 ? amb : fg;
    ctx.font = xv === 1.5 ? "bold 10px monospace" : "10px monospace";
    ctx.fillText(fmtNum(xv, 1), xx - 10, h - 10);
  }

  // Crossover vertical at 1.5
  ctx.strokeStyle = amb;
  ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.moveTo(mapX(1.5), pad.t); ctx.lineTo(mapX(1.5), pad.t + ph); ctx.stroke();
  ctx.setLineDash([]);

  // Line K >= 63: 600*r + 844
  ctx.strokeStyle = verm;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(mapX(0.5), mapY(600 * 0.5 + 844));
  ctx.lineTo(mapX(4.0), mapY(600 * 4.0 + 844));
  ctx.stroke();

  // Line K >= 94: constant 1744
  ctx.strokeStyle = cryo;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(mapX(0.5), mapY(1744));
  ctx.lineTo(mapX(4.0), mapY(1744));
  ctx.stroke();

  // Active user ratio indicator
  const c63 = Math.round(600 * rSel + 844);
  const c94 = 1744;
  ctx.strokeStyle = fg;
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(mapX(rSel), pad.t); ctx.lineTo(mapX(rSel), pad.t + ph); ctx.stroke();

  for (const [val, col] of [[c63, verm], [c94, cryo]]) {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(mapX(rSel), mapY(val), 5, 0, Math.PI * 2); ctx.fill();
  }

  const best = c94 <= c63 ? "K ≥ 94" : "K ≥ 63";
  $("#cost-live-summary").textContent =
    lang === "en"
      ? `At r = ${fmtNum(rSel, 2)}: K≥63 penalty = ${fmtNum(c63)} vs K≥94 = ${fmtNum(c94)} → Optimal: ${best}`
      : `Pada r = ${fmtNum(rSel, 2)}: penalti K≥63 = ${fmtNum(c63)} vs K≥94 = ${fmtNum(c94)} → Optimal: ${best}`;
}

// --- Break-Even Calculator ---
function updateBreakEven() {
  const bJt = Number($("#be-b").value); // juta Rp
  const uRb = Number($("#be-u").value); // ribu Rp
  $("#be-b-val").textContent = `Rp${fmtNum(bJt, 1)} ${lang === "en" ? "M" : "juta"}`;
  $("#be-u-val").textContent = `Rp${fmtNum(uRb)}.000`;
  const nYr = Math.ceil((bJt * 1000) / uRb);
  const nWk = nYr / 52;
  $("#be-yr").textContent = fmtNum(nYr);
  $("#be-wk").textContent = fmtNum(nWk, 2);
}

// --- Interactive Bode Magnitude, Bode Phase & 200 kg Step Response ---
function renderBodeAll() {
  const tau = Number($("#bode-tau").value);
  $("#bode-tau-val").textContent = `${fmtNum(tau, 1)} s`;

  const fc = 1 / (2 * Math.PI * tau);
  const mag1Hz = -10 * Math.log10(1 + Math.pow(2 * Math.PI * 1.0 * tau, 2));
  const t99 = 4.60517 * tau;

  $("#kpi-fc").textContent = `${fmtNum(fc, 4)} Hz`;
  $("#kpi-att").textContent = `${fmtNum(mag1Hz, 1)} dB`;
  $("#kpi-settle").textContent = `${fmtNum(t99, 1)} ${lang === "en" ? "s" : "dtk"}`;

  const isLight = theme === "light";
  const fg = isLight ? "#121c1a" : "#ece7da";
  const grid = isLight ? "rgba(18,28,26,0.14)" : "rgba(236,231,218,0.12)";
  const cryo = isLight ? "#007d6d" : "#4ef2d2";
  const verm = isLight ? "#cc3314" : "#ff4c29";
  const amb = isLight ? "#b86c00" : "#ffb338";

  // Helper to prep HiDPI canvas
  const setup = (id, h = 210) => {
    const c = $(id);
    if (!c) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = c.clientWidth || 460;
    c.width = w * dpr;
    c.height = h * dpr;
    const ctx = c.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { ctx, w, h };
  };

  // 1. Bode Magnitude
  const mCan = setup("#bode-mag", 215);
  if (mCan) {
    const { ctx, w, h } = mCan;
    const pad = { l: 46, r: 16, t: 18, b: 28 };
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const fMin = -2, fMax = 1; // 0.01 to 10 Hz
    const mx = (f) => pad.l + ((Math.log10(f) - fMin) / (fMax - fMin)) * pw;
    const my = (db) => pad.t + ((-db) / 44) * ph;

    // Shaded passband
    ctx.fillStyle = isLight ? "rgba(0,125,109,0.08)" : "rgba(78,242,210,0.07)";
    ctx.fillRect(pad.l, pad.t, Math.max(0, mx(fc) - pad.l), ph);

    ctx.strokeStyle = grid; ctx.lineWidth = 1;
    for (const db of [0, -10, -20, -30, -40]) {
      const y = my(db);
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
      ctx.fillStyle = fg; ctx.font = "10px monospace"; ctx.fillText(`${db}`, 8, y + 3);
    }
    for (const fv of [0.01, 0.1, 1, 10]) {
      const x = mx(fv);
      ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, pad.t + ph); ctx.stroke();
      ctx.fillStyle = fg; ctx.fillText(fmtNum(fv, fv < 1 ? (fv < 0.1 ? 2 : 1) : 0), x - 8, h - 8);
    }

    // Cutoff vertical
    ctx.strokeStyle = verm; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(mx(fc), pad.t); ctx.lineTo(mx(fc), pad.t + ph); ctx.stroke();
    ctx.setLineDash([]);

    // Magnitude curve
    ctx.strokeStyle = cryo; ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i <= 180; i++) {
      const f = Math.pow(10, fMin + (i / 180) * (fMax - fMin));
      const db = -10 * Math.log10(1 + Math.pow(2 * Math.PI * f * tau, 2));
      const x = mx(f), y = Math.min(pad.t + ph, my(db));
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Cutoff point (-3.01 dB)
    ctx.fillStyle = verm;
    ctx.beginPath(); ctx.arc(mx(fc), my(-3.01), 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = fg; ctx.font = "bold 10px monospace";
    ctx.fillText(`f_c = ${fmtNum(fc, 4)} Hz (−3,01 dB)`, Math.min(w - 170, mx(fc) + 10), my(-3.01) + 4);
  }

  // 2. Bode Phase
  const pCan = setup("#bode-phase", 215);
  if (pCan) {
    const { ctx, w, h } = pCan;
    const pad = { l: 46, r: 16, t: 18, b: 28 };
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const fMin = -2, fMax = 1;
    const mx = (f) => pad.l + ((Math.log10(f) - fMin) / (fMax - fMin)) * pw;
    const my = (deg) => pad.t + ((-deg) / 92) * ph;

    ctx.strokeStyle = grid; ctx.lineWidth = 1;
    for (const deg of [0, -30, -45, -60, -90]) {
      const y = my(deg);
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
      ctx.fillStyle = fg; ctx.font = "10px monospace"; ctx.fillText(`${deg}°`, 6, y + 3);
    }
    for (const fv of [0.01, 0.1, 1, 10]) {
      const x = mx(fv);
      ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, pad.t + ph); ctx.stroke();
      ctx.fillStyle = fg; ctx.fillText(fmtNum(fv, fv < 1 ? (fv < 0.1 ? 2 : 1) : 0), x - 8, h - 8);
    }

    ctx.strokeStyle = verm; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(mx(fc), pad.t); ctx.lineTo(mx(fc), pad.t + ph); ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = amb; ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i <= 180; i++) {
      const f = Math.pow(10, fMin + (i / 180) * (fMax - fMin));
      const deg = -(Math.atan(2 * Math.PI * f * tau) * 180) / Math.PI;
      const x = mx(f), y = my(deg);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.fillStyle = verm;
    ctx.beginPath(); ctx.arc(mx(fc), my(-45), 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = fg; ctx.font = "bold 10px monospace";
    ctx.fillText("−45° @ f_c", Math.min(w - 92, mx(fc) + 10), my(-45) + 4);
  }

  // 3. Step Response (Layperson 200 kg Ice Block settling curve)
  const sCan = setup("#bode-step", 215);
  if (sCan) {
    const { ctx, w, h } = sCan;
    const pad = { l: 46, r: 16, t: 18, b: 28 };
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const tMax = 25;
    const mx = (t) => pad.l + (t / tMax) * pw;
    const my = (kg) => pad.t + ph - (kg / 215) * ph;

    // 99% band
    ctx.fillStyle = isLight ? "rgba(0,125,109,0.12)" : "rgba(78,242,210,0.10)";
    ctx.fillRect(pad.l, my(202), pw, my(198) - my(202));

    ctx.strokeStyle = grid; ctx.lineWidth = 1;
    for (const kv of [0, 50, 100, 150, 200]) {
      const y = my(kv);
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
      ctx.fillStyle = fg; ctx.font = "10px monospace"; ctx.fillText(`${kv}`, 10, y + 3);
    }
    for (const tv of [0, 5, 10, 15, 20, 25]) {
      const x = mx(tv);
      ctx.fillStyle = fg; ctx.fillText(`${tv}s`, x - 6, h - 8);
    }

    // Settling marker
    if (t99 <= tMax) {
      ctx.strokeStyle = verm; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(mx(t99), pad.t); ctx.lineTo(mx(t99), pad.t + ph); ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.strokeStyle = cryo; ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i <= 150; i++) {
      const tv = (i / 150) * tMax;
      const kg = 200 * (1 - Math.exp(-tv / tau));
      if (i === 0) ctx.moveTo(mx(tv), my(kg)); else ctx.lineTo(mx(tv), my(kg));
    }
    ctx.stroke();

    if (t99 <= tMax) {
      ctx.fillStyle = verm;
      ctx.beginPath(); ctx.arc(mx(t99), my(198), 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = fg; ctx.font = "bold 10px monospace";
      ctx.fillText(`99% @ ${fmtNum(t99, 1)}s`, Math.min(w - 92, mx(t99) + 8), my(198) + 16);
    }
  }
}

// --- Interactive Monochrome Flowchart Signal Trace ---
function renderFlowchart(mode) {
  currentFlowMode = mode;
  $$("[data-flow]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.flow === mode)));

  // Clear all active states
  $$(".fl-box, .fl-edge").forEach((el) => el.classList.remove("is-hot", "is-ok", "is-halt"));

  const routes = {
    normal:   { ok: ["fb1","fb2","fb3","fb4","fb5","fb6","fb7","fe1","fe2","fe3","fe4","fe5","fe6"], hot: [], halt: [] },
    hold:     { ok: ["fb1","fb2","fb3","fb4","fe1","fe2","fe3"], hot: ["fb5","fb5no","fb7","fe4","fe5no","fe5no2"], halt: [] },
    stale:    { ok: ["fb1","fb2","fb3","fe1","fe2"], hot: ["fb4","fb4no","fb7","fe3","fe4no","fe4no2"], halt: [] },
    badstock: { ok: ["fb1","fe1"], hot: ["fe2no"], halt: ["fb2","fb2no"] }
  };
  const r = routes[mode] || routes.normal;
  r.ok.forEach((id) => { const e = document.getElementById(id); if (e) e.classList.add("is-ok"); });
  r.hot.forEach((id) => { const e = document.getElementById(id); if (e) e.classList.add("is-hot"); });
  r.halt.forEach((id) => { const e = document.getElementById(id); if (e) e.classList.add("is-halt"); });
}

// --- Init Everything ---
function init() {
  runBoot();
  buildMatrixDOM();
  buildWaffle();

  // Initialize Hero 3D Console with DIRECT PHYSICAL HARDWARE TOUCH (Dial + Dome Buttons!)
  let dialCycleIdx = 0;
  const viewModes = ["render", "blueprint", "xray"];
  let viewModeIdx = 0;

  heroConsole = new KapstanConsole3D({
    stageEl: $("#hero-stage"),
    canvasEl: $("#hero-canvas"),
    svgEl: $("#hero-svg"),
    pinsEl: $("#hero-pins"),
    touchHintEl: $("#hero-touch-hint"),
    autoRotate: true,
    showPinsDefault: false,
    onSelectPart: (idx) => {
      renderSpecDrawer(idx);
      const anat = $("#sec-anatomy");
      if (anat) anat.scrollIntoView({ behavior: "smooth" });
    },
    onHardwareDial: () => {
      // Turning the physical 3D knurled dial directly cycles scenarios & updates both screens!
      dialCycleIdx = (dialCycleIdx + 1) % 5;
      const btn = document.querySelector(`[data-preset="${dialCycleIdx}"]`);
      if (btn) btn.click();
    },
    onHardwareButton: (kind) => {
      if (kind === "explode") {
        $("#btn-explode").click();
      } else if (kind === "mode") {
        viewModeIdx = (viewModeIdx + 1) % viewModes.length;
        heroConsole.setMode(viewModes[viewModeIdx]);
      }
    }
  });

  // Initialize Anatomy Pinned 3D Console
  anatomyConsole = new KapstanConsole3D({
    stageEl: $("#anat-stage"),
    canvasEl: $("#anat-canvas"),
    svgEl: $("#anat-svg"),
    pinsEl: $("#anat-pins"),
    touchHintEl: $("#anat-touch-hint"),
    initYaw: -0.62,
    initPitch: 0.26,
    autoRotate: false,
    showPinsDefault: true,
    onSelectPart: (idx) => renderSpecDrawer(idx)
  });

  // Hero 3D controls
  let heroExploded = false;
  $("#btn-rotate").onclick = () => {
    const next = !heroConsole.autoRotate;
    heroConsole.setAutoRotate(next);
    $("#btn-rotate").setAttribute("aria-pressed", String(next));
  };
  $("#btn-explode").onclick = () => {
    heroExploded = !heroExploded;
    heroConsole.setExplode(heroExploded ? 1 : 0);
    sfx.whoosh(heroExploded);
    $("#btn-explode").setAttribute("aria-pressed", String(heroExploded));
    $("#btn-explode").textContent = heroExploded ? I18N[lang].hero.ctrlAssemble : I18N[lang].hero.ctrlExplode;
  };
  $("#btn-reset").onclick = () => {
    heroExploded = false;
    heroConsole.resetView();
    $("#btn-rotate").setAttribute("aria-pressed", "false");
    $("#btn-explode").setAttribute("aria-pressed", "false");
    $("#btn-explode").textContent = I18N[lang].hero.ctrlExplode;
  };
  $$("#hero-stage .mode-tab").forEach((btn) => {
    btn.onclick = () => {
      sfx.clack();
      heroConsole.setMode(btn.dataset.mode);
    };
  });
  $$("#hero-stage [data-cam]").forEach((btn) => {
    btn.onclick = () => heroConsole.flyToCamera(btn.dataset.cam);
  });
  const sfxBtn = $("#sfx-toggle");
  if (sfxBtn) {
    sfxBtn.onclick = () => {
      const next = !sfx.enabled;
      sfx.setEnabled(next);
      sfxBtn.classList.toggle("is-on", next);
      sfxBtn.textContent = next ? "SFX" : "MUTE";
    };
  }

  // Anatomy 3D controls
  $$("#anat-stage .mode-tab").forEach((btn) => {
    btn.onclick = () => {
      sfx.clack();
      $$("#anat-stage .mode-tab").forEach((x) => x.classList.remove("is-active"));
      btn.classList.add("is-active");
      anatomyConsole.setMode(btn.dataset.mode);
    };
  });
  $$("#anat-stage [data-cam]").forEach((btn) => {
    btn.onclick = () => anatomyConsole.flyToCamera(btn.dataset.cam);
  });
  const expSlider = $("#anat-explode-slider");
  if (expSlider) {
    expSlider.oninput = () => {
      const v = Number(expSlider.value) / 100;
      anatomyConsole.setExplode(v);
      $("#anat-explode-pct").textContent = `${Math.round(v * 100)}%`;
    };
  }
  $("#anat-rotate-btn").onclick = () => {
    const next = !anatomyConsole.autoRotate;
    anatomyConsole.setAutoRotate(next);
    $("#anat-rotate-btn").setAttribute("aria-pressed", String(next));
  };

  // Language & Theme toggles
  $$("[data-set-lang]").forEach((b) => (b.onclick = () => applyLang(b.dataset.setLang)));
  $$("[data-set-theme]").forEach((b) => (b.onclick = () => applyTheme(b.dataset.setTheme)));

  // Simulator controls & presets
  ["#sim-w", "#sim-e", "#sim-t", "#sim-early", "#sim-stale", "#sim-strict"].forEach((id) => {
    $(id).addEventListener("input", updateSimulator);
  });
  const presets = [
    [2200, 264, 10.0],
    [2400, 264, 10.0],
    [2200, 288, 10.0],
    [2600, 312, 7.6],
    [2600, 312, 11.0]
  ];
  $$("[data-preset]").forEach((btn) => {
    btn.onclick = () => {
      const [w, e, t] = presets[Number(btn.dataset.preset)];
      $("#sim-w").value = w;
      $("#sim-e").value = e;
      $("#sim-t").value = t;
      $("#sim-early").checked = false;
      $("#sim-stale").checked = false;
      $("#sim-strict").checked = false;
      updateSimulator();
      if (heroConsole) heroConsole.nudgeDial();
      sfx.chime(lastSimState && lastSimState.pass);
    };
  });

  // Dual deadline, regimes, flowchart, cost ratio, break-even, bode
  $$("[data-dual]").forEach((b) => (b.onclick = () => renderDualDeadline(b.dataset.dual)));
  $$("[data-regime]").forEach((b) => (b.onclick = () => renderEvidence(b.dataset.regime)));
  $$("[data-flow]").forEach((b) => (b.onclick = () => renderFlowchart(b.dataset.flow)));
  $("#cost-ratio").oninput = renderCostRatioChart;
  $("#be-b").oninput = updateBreakEven;
  $("#be-u").oninput = updateBreakEven;
  $("#bode-tau").oninput = renderBodeAll;

  window.addEventListener("resize", () => {
    renderCostRatioChart();
    renderBodeAll();
  });

  // Apply initial theme & language
  applyTheme(theme);
  applyLang(lang);

  // Start Living CGI Cinema World + kinetic FX + V3 Alight-Motion Lab + Micro-Motion Canvases + HUD Dock
  initWorldCGI(() => theme);
  initBrushAndReticle();
  initGlyphSeams();
  const motionLab = initMotionLab(() => lang, () => theme);
  initFactCanvases(() => theme);
  initLiveNoiseFilterCanvas(() => theme, () => Number($("#bode-tau").value));
  initHudDock(() => theme);
  initTactileCards();
  const lenis = initScrollChoreography(anatomyConsole, (p) => {
    if (expSlider) {
      expSlider.value = Math.round(p * 100);
      $("#anat-explode-pct").textContent = `${Math.round(p * 100)}%`;
    }
  });

  // Expose deterministic control API for verification & cinematic video recording
  window.__kapstan = {
    evaluateTambat,
    applyLang,
    applyTheme,
    heroConsole,
    anatomyConsole,
    setDual: renderDualDeadline,
    setRegime: renderEvidence,
    setFlow: renderFlowchart,
    setPreset: (idx) => {
      const btn = document.querySelector(`[data-preset="${idx}"]`);
      if (btn) btn.click();
    },
    goTo: (id) => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: "instant" });
    },
    getState: () => lastSimState,
    motionLab,
    sfx,
    lenis
  };
}

window.addEventListener("DOMContentLoaded", init);
