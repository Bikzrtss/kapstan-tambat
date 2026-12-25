// V2 Tactile Spatial CAD Engine for KPS-01 (TAMBAT Console)
// Upgrades:
// - Direct 3D Raycaster hardware interaction: click the 3D knurled dial to cycle scenarios,
//   click the 3D vermilion button to explode/reassemble, click the grey button to switch PBR/CAD/X-Ray,
//   hover any subassembly for live rim glow & spatial HUD telemetry!
// - Tripo3D-inspired spatial drafting floor (polar CAD grid) + drifting cryo/phosphor particles
// - 4 Cinematic spring-eased camera fly-to presets (ISO 3/4, FRONT, PCB REAR, TOP SLIP)
// - Subtle 3D head-tracking perspective parallax

import * as T from "../vendor/three/three.module.min.js";
import { RoundedBoxGeometry } from "../vendor/three/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "../vendor/three/environments/RoomEnvironment.js";
import { sfx } from "./sfx.js";

const CAM_PRESETS = {
  iso:   { yaw: -0.50, pitch: 0.25, spread: null },
  front: { yaw:  0.00, pitch: 0.05, spread: 0 },
  rear:  { yaw:  2.72, pitch: 0.22, spread: 0.85 },
  top:   { yaw: -0.25, pitch: 0.92, spread: 0.45 }
};

export class KapstanConsole3D {
  constructor(opts) {
    this.stageEl = opts.stageEl;
    this.canvas = opts.canvasEl;
    this.svgEl = opts.svgEl || null;
    this.pinsEl = opts.pinsEl || null;
    this.touchHintEl = opts.touchHintEl || null;
    this.onSelectPart = opts.onSelectPart || null;
    this.onHardwareDial = opts.onHardwareDial || null;
    this.onHardwareButton = opts.onHardwareButton || null;
    this.showPinsDefault = Boolean(opts.showPinsDefault);

    this.yaw = opts.initYaw ?? -0.50;
    this.pitch = opts.initPitch ?? 0.25;
    this.targetYaw = this.yaw;
    this.targetPitch = this.pitch;
    this.spread = 0;
    this.targetSpread = 0;
    this.autoRotate = Boolean(opts.autoRotate);
    this.mode = "render";
    this.selectedPart = 0;
    this.hoveredLayer = -1;
    this.visible = true;
    this.userDragging = false;
    this.dragDist = 0;
    this.lastPtr = null;
    this.dirty = true;
    this.webglOk = true;

    // Tactile animation state for physical 3D dial & dome buttons
    this.dialAngle = 0;
    this.targetDialAngle = 0;
    this.btnPressA = 0; // grey button (view mode)
    this.btnPressB = 0; // vermilion button (explode)
    this.parallaxX = 0;
    this.parallaxY = 0;
    this.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    try {
      this._initThree();
      this._buildSpatialLab();
      this._buildConsole();
      this._bindEvents();
      this._startLoop();
    } catch (err) {
      this.webglOk = false;
      console.warn("WebGL unavailable, fallback active:", err);
      this._renderFallback();
    }
  }

  _initThree() {
    this.renderer = new T.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance"
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;

    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(28, 1, 0.1, 100);
    const pmrem = new T.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.82;
    pmrem.dispose();

    this.root = new T.Group();
    this.scene.add(this.root);

    this.raycaster = new T.Raycaster();
    this.pointerNDC = new T.Vector2(-9, -9);

    // 4-point retro-industrial studio lighting (Warm Amber Key, Cryo Rim, Violet Bounce, Vermilion Under-Glow)
    const lights = [
      [4.8, 5.8, 7.2, 0xffebd1, 2.4],
      [-5.4, -1.6, 3.2, 0x52f2d6, 1.7],
      [-2.2, 5.4, -5.8, 0x9b7dff, 2.2],
      [0.4, -4.6, 2.8, 0xff5a33, 0.9]
    ];
    for (const [x, y, z, col, int] of lights) {
      const l = new T.DirectionalLight(col, int);
      l.position.set(x, y, z);
      this.scene.add(l);
    }
  }

  _buildSpatialLab() {
    // Tripo3D-inspired spatial engineering drafting pedestal + floating phosphor particles
    this.labGroup = new T.Group();
    this.labGroup.position.y = -1.82;
    this.scene.add(this.labGroup);

    // Polar radial calibration grid
    const polar = new T.PolarGridHelper(3.4, 12, 5, 64, 0x4ef2d2, 0x1b4744);
    polar.material.transparent = true;
    polar.material.opacity = 0.28;
    this.labGroup.add(polar);
    this.polarGrid = polar;

    // Outer luminous CAD vernier ring
    const ringMat = new T.MeshBasicMaterial({
      color: 0xffb338,
      transparent: true,
      opacity: 0.36,
      side: T.DoubleSide
    });
    this.calibRing = new T.Mesh(new T.RingGeometry(2.58, 2.63, 72), ringMat);
    this.calibRing.rotation.x = Math.PI / 2;
    this.calibRing.position.y = 0.02;
    this.labGroup.add(this.calibRing);

    // Subtle 3D floating cryo/amber dust particles giving living spatial depth
    const count = 84;
    const pos = new Float32Array(count * 3);
    const cols = new Float32Array(count * 3);
    const c1 = new T.Color(0x4ef2d2);
    const c2 = new T.Color(0xffb338);
    const c3 = new T.Color(0x9272ff);
    for (let i = 0; i < count; i++) {
      const r = 2.1 + Math.random() * 2.8;
      const th = Math.random() * Math.PI * 2;
      pos[i * 3]     = Math.cos(th) * r;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 3.8;
      pos[i * 3 + 2] = Math.sin(th) * r;
      const pick = i % 3 === 0 ? c1 : i % 3 === 1 ? c2 : c3;
      cols[i * 3] = pick.r; cols[i * 3 + 1] = pick.g; cols[i * 3 + 2] = pick.b;
    }
    const pGeo = new T.BufferGeometry();
    pGeo.setAttribute("position", new T.BufferAttribute(pos, 3));
    pGeo.setAttribute("color", new T.BufferAttribute(cols, 3));
    const pMat = new T.PointsMaterial({
      size: 0.055,
      vertexColors: true,
      transparent: true,
      opacity: 0.62,
      blending: T.AdditiveBlending,
      depthWrite: false
    });
    this.particles = new T.Points(pGeo, pMat);
    this.scene.add(this.particles);
  }

  _buildConsole() {
    const M = (color, metalness = 0.25, roughness = 0.38, extra = {}) =>
      new T.MeshStandardMaterial({ color, metalness, roughness, ...extra });

    this.mats = {
      shellDark: M(0x131e22, 0.58, 0.40),
      anodized: M(0x2d4047, 0.75, 0.28),
      faceplate: M(0xdcd6c6, 0.34, 0.32),
      bezel: M(0x0b1214, 0.28, 0.44),
      rubber: M(0x14191b, 0.05, 0.68),
      vermilion: M(0xff4c29, 0.24, 0.28),
      amber: M(0xffb338, 0.38, 0.26),
      pcb: M(0x0a5e4f, 0.22, 0.44),
      copper: M(0xe8a445, 0.90, 0.22),
      steel: M(0xc7d2d4, 0.92, 0.20),
      chipBlack: M(0x14171a, 0.16, 0.44),
      ledCryo: M(0x4ef2d2, 0.1, 0.2, { emissive: 0x20d6b2, emissiveIntensity: 1.6 }),
      ledAmber: M(0xffb338, 0.1, 0.2, { emissive: 0xe88a12, emissiveIntensity: 1.3 }),
      ledOff: M(0x2a3336, 0.2, 0.4)
    };

    this.bpFillMat = new T.MeshBasicMaterial({
      color: 0x0b3954,
      transparent: true,
      opacity: 0.42,
      depthWrite: false
    });
    this.bpEdgeMat = new T.LineBasicMaterial({ color: 0x7cecff, transparent: true, opacity: 0.92 });
    this.xrayShellMat = new T.MeshPhysicalMaterial({
      color: 0x4ef2d2,
      transparent: true,
      opacity: 0.15,
      roughness: 0.15,
      metalness: 0.1,
      depthWrite: false
    });

    this.layers = Array.from({ length: 7 }, (_, i) => {
      const g = new T.Group();
      g.userData.layerIdx = i;
      this.root.add(g);
      return g;
    });

    this.originalMats = new Map();
    this.edgeLines = [];
    this.interactiveMeshes = [];

    const addMesh = (g, geo, mat, x, y, z, opts = {}) => {
      const m = new T.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.userData.isShell = Boolean(opts.isShell);
      m.userData.layerIdx = g.userData.layerIdx;
      if (opts.action) m.userData.action = opts.action;
      this.originalMats.set(m, mat);
      const edges = new T.LineSegments(new T.EdgesGeometry(geo, 24), this.bpEdgeMat);
      edges.visible = false;
      m.add(edges);
      this.edgeLines.push(edges);
      g.add(m);
      this.interactiveMeshes.push(m);
      return m;
    };

    const box = (g, mat, x, y, z, w, h, d, r = 0, opts = {}) =>
      addMesh(g, r ? new RoundedBoxGeometry(w, h, d, 3, r) : new T.BoxGeometry(w, h, d), mat, x, y, z, opts);

    const cyl = (g, mat, x, y, z, r, h, axis = "z", seg = 28, opts = {}) => {
      const m = addMesh(g, new T.CylinderGeometry(r, r, h, seg), mat, x, y, z, opts);
      if (axis === "z") m.rotation.x = Math.PI / 2;
      if (axis === "x") m.rotation.z = Math.PI / 2;
      return m;
    };

    const hexScrew = (g, x, y, z) => {
      cyl(g, this.mats.steel, x, y, z, 0.068, 0.036, "z", 24);
      cyl(g, this.mats.bezel, x, y, z + 0.015, 0.032, 0.014, "z", 6);
    };

    const [L01, L02, L03, L04, L05, L06, L07] = this.layers;

    // 01: Rear die-cast shell, 13 machined cooling fins, 4 lugs, 4x M12 brass-pin glands
    box(L01, this.mats.shellDark, 0, 0, -0.44, 3.44, 2.54, 0.64, 0.16, { isShell: true });
    box(L01, this.mats.anodized, 0, 0, -0.76, 3.16, 2.24, 0.12, 0.05, { isShell: true });
    for (let i = -6; i <= 6; i++) {
      box(L01, this.mats.shellDark, i * 0.21, 0, -0.86, 0.075, 1.84, 0.17, 0.02, { isShell: true });
    }
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        box(L01, this.mats.anodized, sx * 1.74, sy * 0.88, -0.66, 0.42, 0.36, 0.12, 0.05, { isShell: true });
        cyl(L01, this.mats.steel, sx * 1.82, sy * 0.88, -0.59, 0.09, 0.025);
      }
    }
    for (const gx of [-1.14, -0.38, 0.38, 1.14]) {
      cyl(L01, this.mats.rubber, gx, -1.29, -0.42, 0.23, 0.13, "y", 6);
      cyl(L01, this.mats.steel, gx, -1.43, -0.42, 0.155, 0.22, "y", 24);
      cyl(L01, this.mats.anodized, gx, -1.56, -0.42, 0.17, 0.13, "y", 12);
      cyl(L01, this.mats.rubber, gx, -1.66, -0.42, 0.115, 0.09, "y", 20);
      for (let p = 0; p < 4; p++) {
        const ang = p * Math.PI * 0.5 + 0.4;
        cyl(L01, this.mats.copper, gx + 0.058 * Math.cos(ang), -1.72, -0.42 + 0.058 * Math.sin(ang), 0.015, 0.06, "y", 10);
      }
    }

    // 02: Main FR-4 PCB, MCU EMI Shield, 24-bit Load-Cell ADC, Isolated RS-485 Modbus
    box(L02, this.mats.pcb, 0, 0, -0.06, 3.22, 2.30, 0.08, 0.03);
    for (let i = 0; i < 20; i++) {
      const tx = -1.42 + i * 0.145;
      box(L02, this.mats.copper, tx, -0.72, -0.012, 0.014, 0.58, 0.008);
      box(L02, this.mats.steel, tx, 0.92, 0.004, 0.064, 0.13, 0.032);
    }
    box(L02, this.mats.chipBlack, -0.48, 0.16, 0.06, 1.06, 0.94, 0.13, 0.03);
    box(L02, this.mats.steel, -0.48, 0.16, 0.135, 0.90, 0.78, 0.06, 0.02);
    for (let k = 0; k < 10; k++) {
      for (const s of [-1, 1]) {
        box(L02, this.mats.copper, -0.48 + s * 0.56, -0.22 + k * 0.084, 0.04, 0.12, 0.032, 0.03);
        box(L02, this.mats.steel, -0.84 + k * 0.082, 0.16 + s * 0.49, 0.04, 0.032, 0.12, 0.03);
      }
    }
    box(L02, this.mats.anodized, -1.26, 0.25, 0.08, 0.42, 1.12, 0.14, 0.02);
    for (const cy of [-0.62, -0.35, -0.08]) {
      cyl(L02, this.mats.bezel, -1.26, cy, 0.11, 0.095, 0.21);
      cyl(L02, this.mats.steel, -1.26, cy, 0.218, 0.075, 0.016);
    }
    for (let k = 0; k < 5; k++) {
      box(L02, this.mats.chipBlack, 0.34 + k * 0.20, -0.42, 0.06, 0.12, 0.30, 0.12, 0.015);
      box(L02, this.mats.vermilion, 0.34 + k * 0.20, -0.78, 0.04, 0.10, 0.09, 0.08);
    }
    for (const sx of [-1.42, 1.42]) {
      for (const sy of [-0.96, 0.96]) cyl(L02, this.mats.copper, sx, sy, 0.04, 0.072, 0.16);
    }

    // 03: RTC Module (CR2032) & Non-Volatile FRAM Journal
    box(L03, this.mats.bezel, 0.86, 0.42, 0.06, 1.06, 0.84, 0.06, 0.02);
    cyl(L03, this.mats.chipBlack, 0.62, 0.46, 0.13, 0.29, 0.08);
    cyl(L03, this.mats.steel, 0.62, 0.46, 0.175, 0.24, 0.045);
    box(L03, this.mats.copper, 0.62, 0.46, 0.205, 0.36, 0.08, 0.014);
    box(L03, this.mats.chipBlack, 1.15, 0.56, 0.12, 0.30, 0.26, 0.08, 0.015);
    box(L03, this.mats.amber, 1.15, 0.56, 0.164, 0.18, 0.06, 0.008);
    cyl(L03, this.mats.steel, 1.15, 0.20, 0.12, 0.045, 0.18, "x", 16);

    // 04: Dual Elastomer Sealing Frame
    box(L04, this.mats.vermilion, 0, 0, 0.19, 3.52, 2.60, 0.11, 0.05, { isShell: true });
    box(L04, this.mats.rubber, 0, 0, 0.27, 3.48, 2.56, 0.07, 0.035, { isShell: true });
    box(L04, this.mats.bezel, 0, 0.05, 0.31, 3.12, 2.18, 0.05, 0.02, { isShell: true });

    // 05: Front Faceplate, Hex Screws & Live OLED Display
    box(L05, this.mats.faceplate, 0, 0, 0.48, 3.58, 2.68, 0.38, 0.15, { isShell: true });
    box(L05, this.mats.bezel, -0.28, 0.03, 0.67, 2.40, 1.64, 0.11, 0.05);
    box(L05, this.mats.anodized, -0.28, 0.03, 0.725, 2.24, 1.48, 0.025, 0.01);
    for (const sx of [-1.52, 1.52]) {
      for (const sy of [-1.08, 1.08]) {
        cyl(L05, this.mats.anodized, sx, sy, 0.67, 0.09, 0.02);
        hexScrew(L05, sx, sy, 0.684);
      }
    }
    for (let i = 0; i < 10; i++) {
      box(L05, this.mats.anodized, -1.79, -0.60 + i * 0.132, 0.48, 0.024, 0.056, 0.17, 0.008);
    }

    this.screenCanvas = document.createElement("canvas");
    this.screenCanvas.width = 768;
    this.screenCanvas.height = 496;
    this.screenTex = new T.CanvasTexture(this.screenCanvas);
    this.screenTex.colorSpace = T.SRGBColorSpace;
    this.screenTex.anisotropy = 8;
    const screenMat = new T.MeshBasicMaterial({ map: this.screenTex, toneMapped: false });
    addMesh(L05, new T.PlaneGeometry(2.16, 1.40), screenMat, -0.28, 0.03, 0.742);

    this._makeDecal(L05, -0.14, 1.05, 0.674, 2.48, 0.25, (p) => {
      p.fillStyle = "#142226";
      p.font = "800 40px sans-serif";
      p.fillText("KAPSTAN", 6, 45);
      p.fillStyle = "#c93818";
      p.font = "700 20px monospace";
      p.fillText("KPS-01  |  TAMBAT PUJIHARJO", 268, 42);
    });
    this._makeDecal(L05, -0.15, -1.03, 0.674, 2.48, 0.20, (p) => {
      p.fillStyle = "#26393f";
      p.font = "700 22px monospace";
      p.fillText("01:H2O       02:kWh       03:LOAD      04:BUS", 8, 30);
    });

    // 06: TACTILE ROTATABLE KNURLED DIAL + PRESSABLE DOME BUTTONS + 3 JEWEL LEDs
    cyl(L06, this.mats.rubber, 1.27, 0.42, 0.70, 0.35, 0.10, "z", 28, { action: "dial" });
    cyl(L06, this.mats.steel, 1.27, 0.42, 0.77, 0.30, 0.07, "z", 28, { action: "dial" });

    // Dedicated rotatable dial sub-group centered at (1.27, 0.42, 0.87)
    this.dialGroup = new T.Group();
    this.dialGroup.position.set(1.27, 0.42, 0.87);
    this.dialGroup.userData.layerIdx = 5;
    L06.add(this.dialGroup);
    cyl(this.dialGroup, this.mats.anodized, 0, 0, 0, 0.265, 0.21, "z", 32, { action: "dial" });
    for (let i = 0; i < 32; i++) {
      const a = (i * Math.PI * 2) / 32;
      cyl(this.dialGroup, this.mats.amber, 0.262 * Math.cos(a), 0.262 * Math.sin(a), 0.005, 0.012, 0.18, "z", 6, { action: "dial" });
    }
    box(this.dialGroup, this.mats.vermilion, 0, 0.14, 0.115, 0.038, 0.15, 0.022, 0.008, { action: "dial" });

    // Tactile Dome Button A (Top — switches Render/CAD/X-Ray!)
    box(L06, this.mats.rubber, 1.27, -0.20, 0.695, 0.54, 0.24, 0.09, 0.04, { action: "btnMode" });
    this.btnMeshA = box(L06, this.mats.anodized, 1.27, -0.20, 0.755, 0.45, 0.175, 0.075, 0.03, { action: "btnMode" });

    // Tactile Dome Button B (Bottom Vermilion — triggers Explode/Assemble!)
    box(L06, this.mats.rubber, 1.27, -0.54, 0.695, 0.54, 0.24, 0.09, 0.04, { action: "btnExplode" });
    this.btnMeshB = box(L06, this.mats.vermilion, 1.27, -0.54, 0.755, 0.45, 0.175, 0.075, 0.03, { action: "btnExplode" });

    this.ledMeshes = [
      cyl(L06, this.mats.ledCryo, 1.10, -0.84, 0.682, 0.046, 0.028),
      cyl(L06, this.mats.ledAmber, 1.27, -0.84, 0.682, 0.046, 0.028),
      cyl(L06, this.mats.ledOff, 1.44, -0.84, 0.682, 0.046, 0.028)
    ];

    // 07: Armored Thermal Order Slip Slot + Live Two-Line Receipt
    box(L07, this.mats.anodized, -0.28, 1.38, 0.24, 1.62, 0.14, 0.34, 0.04);
    box(L07, this.mats.bezel, -0.28, 1.44, 0.26, 1.36, 0.05, 0.08, 0.01);
    this.slipCanvas = document.createElement("canvas");
    this.slipCanvas.width = 480;
    this.slipCanvas.height = 240;
    this.slipTex = new T.CanvasTexture(this.slipCanvas);
    this.slipTex.colorSpace = T.SRGBColorSpace;
    const slipMat = new T.MeshBasicMaterial({ map: this.slipTex, side: T.DoubleSide, toneMapped: false });
    const slip = addMesh(L07, new T.PlaneGeometry(1.18, 0.60), slipMat, -0.28, 1.72, 0.27);
    slip.rotation.x = -0.14;

    this.anchors = [
      { id: "01", layer: 0, pos: new T.Vector3(-1.45, -1.25, -0.55) },
      { id: "02", layer: 1, pos: new T.Vector3(-0.85, 0.65, 0.08) },
      { id: "03", layer: 2, pos: new T.Vector3(0.95, 0.55, 0.16) },
      { id: "04", layer: 3, pos: new T.Vector3(1.62, -0.65, 0.24) },
      { id: "05", layer: 4, pos: new T.Vector3(-0.80, -0.45, 0.76) },
      { id: "06", layer: 5, pos: new T.Vector3(1.36, 0.45, 0.96) },
      { id: "07", layer: 6, pos: new T.Vector3(-0.28, 1.85, 0.28) }
    ];

    this.updateScreen({
      freeStock: 200, extraKg: 0, k: 45, threshold: 63,
      pass: false, stale: false, early: false, counts: [3, 3, 5]
    }, "id");

    this._buildPinDOM();
  }

  _makeDecal(group, x, y, z, w, h, paintFn) {
    const c = document.createElement("canvas");
    c.width = Math.round(w * 280);
    c.height = Math.round(h * 280);
    paintFn(c.getContext("2d"), c.width, c.height);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 8;
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false })
    );
    m.position.set(x, y, z);
    group.add(m);
    return m;
  }

  updateScreen(st, lang = "id") {
    if (!this.webglOk) return;
    const p = this.screenCanvas.getContext("2d");
    const W = this.screenCanvas.width, H = this.screenCanvas.height;

    p.fillStyle = "#061519";
    p.fillRect(0, 0, W, H);

    p.strokeStyle = "rgba(78, 242, 210, 0.08)";
    p.lineWidth = 1;
    for (let x = 0; x < W; x += 48) { p.beginPath(); p.moveTo(x, 0); p.lineTo(x, H); p.stroke(); }
    for (let y = 0; y < H; y += 48) { p.beginPath(); p.moveTo(0, y); p.lineTo(W, y); p.stroke(); }

    p.fillStyle = "#4ef2d2";
    p.font = "700 22px monospace";
    p.fillText(lang === "en" ? "01  CONFIRMED FREE STOCK" : "01  STOK BEBAS TERTIMBANG", 34, 48);

    const badgeCol = st.stale ? "#ff4c29" : st.pass ? "#4ef2d2" : "#ffb338";
    const badgeTxt = st.stale
      ? (lang === "en" ? "STALE DATA" : "PERIKSA DATA")
      : st.pass
        ? (lang === "en" ? "CONDITIONAL" : "BERSYARAT")
        : (lang === "en" ? "RECHECK" : "CEK ULANG");
    p.fillStyle = badgeCol;
    p.fillRect(W - 228, 20, 196, 38);
    p.fillStyle = st.stale ? "#ffffff" : "#061519";
    p.font = "700 21px monospace";
    p.fillText(badgeTxt, W - 212, 46);

    p.fillStyle = "#f2eedf";
    p.font = "800 176px sans-serif";
    p.fillText(String(st.freeStock), 30, 224);
    p.font = "700 54px sans-serif";
    p.fillStyle = "#9ab0a9";
    p.fillText("kg", 365, 220);

    p.strokeStyle = "rgba(255, 179, 56, 0.45)";
    p.lineWidth = 2;
    p.strokeRect(466, 94, 268, 134);
    p.fillStyle = "#ffb338";
    p.font = "700 18px monospace";
    p.fillText(lang === "en" ? "02 CONDITIONAL EXTRA" : "02 TAMBAHAN BERSYARAT", 482, 126);
    p.fillStyle = st.pass ? "#4ef2d2" : "#ff6c47";
    p.font = "800 56px sans-serif";
    const extraStr = st.extraKg ? (lang === "en" ? "1,800" : "1.800") : "0";
    p.fillText(extraStr + " kg", 482, 196);

    const filled = st.stale ? 0 : Math.round((st.k / 125) * 32);
    const cutSeg = Math.round((st.threshold / 125) * 32);
    for (let i = 0; i < 32; i++) {
      p.fillStyle = i < filled ? (st.pass ? "#4ef2d2" : "#ffb338") : "#16353a";
      p.fillRect(34 + i * 22, 294, 15, 42);
    }
    p.fillStyle = "#ff4c29";
    p.fillRect(32 + cutSeg * 22, 282, 4, 66);

    p.fillStyle = "#cde0d9";
    p.font = "700 28px monospace";
    const suppStr = st.stale
      ? (lang === "en" ? "V = 0  |  SENSORS LOCKED" : "V = 0  |  SENSOR TERKUNCI")
      : `${st.counts.join(" × ")} = ${st.k} / 125`;
    p.fillText(suppStr, 34, 404);

    p.fillStyle = "#8aa59f";
    p.font = "700 21px monospace";
    const deadStr = st.early
      ? (lang === "en" ? "DEADLINE: 03:00 NOTICE" : "TENGGAT: 03.00 KABAR")
      : (lang === "en" ? "DEADLINE: 04:00 PICKUP" : "TENGGAT: 04.00 AMBIL");
    p.fillText(`${deadStr}   |   h = ${st.threshold}`, 34, 452);

    this.screenTex.needsUpdate = true;

    const sp = this.slipCanvas.getContext("2d");
    sp.fillStyle = "#f4efe1";
    sp.fillRect(0, 0, 480, 240);
    sp.fillStyle = "#162022";
    sp.font = "700 22px monospace";
    sp.fillText("TAMBAT KPS-01  |  ORDER SLIP", 24, 38);
    sp.fillRect(24, 50, 432, 2);
    sp.font = "700 26px monospace";
    sp.fillStyle = "#006b5d";
    sp.fillText(lang === "en" ? `1. CONFIRMED : ${st.freeStock} kg` : `1. PASTI     : ${st.freeStock} kg`, 24, 102);
    sp.fillStyle = st.pass ? "#b36200" : "#c93818";
    sp.fillText(lang === "en" ? `2. CONDITIONAL: ${extraStr} kg` : `2. BERSYARAT : ${extraStr} kg`, 24, 152);
    sp.fillStyle = "#415255";
    sp.font = "700 20px monospace";
    sp.fillText(lang === "en" ? "NOTICE CUTOFF: 03:00  |  PICKUP: 04:00" : "KABAR MAKS: 03.00  |  AMBIL: 04.00", 24, 206);
    this.slipTex.needsUpdate = true;

    if (this.ledMeshes) {
      this.ledMeshes[0].material = this.mats.ledCryo;
      this.ledMeshes[1].material = st.pass ? this.mats.ledCryo : this.mats.ledAmber;
      this.ledMeshes[2].material = st.stale ? this.mats.vermilion : this.mats.ledOff;
    }

    this.dirty = true;
  }

  flyToCamera(presetKey) {
    const p = CAM_PRESETS[presetKey];
    if (!p) return;
    this.autoRotate = false;
    this.targetYaw = p.yaw;
    this.targetPitch = p.pitch;
    if (p.spread !== null) this.targetSpread = p.spread;
    this.dirty = true;
    sfx.whoosh(p.spread === null || p.spread > 0.3);
    this.stageEl.querySelectorAll("[data-cam]").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.cam === presetKey);
    });
  }

  nudgeDial() {
    this.targetDialAngle -= Math.PI / 4;
    this.dirty = true;
    sfx.tick(1.1);
  }

  setMode(mode) {
    if (!this.webglOk) return;
    this.mode = mode;
    this.stageEl.classList.toggle("is-blueprint", mode === "blueprint");
    this.stageEl.querySelectorAll(".mode-tab").forEach((t) => {
      t.classList.toggle("is-active", t.dataset.mode === mode);
    });

    this.originalMats.forEach((orig, mesh) => {
      if (mode === "blueprint") mesh.material = this.bpFillMat;
      else if (mode === "xray") mesh.material = mesh.userData.isShell ? this.xrayShellMat : orig;
      else mesh.material = orig;
    });
    this.edgeLines.forEach((line) => { line.visible = mode === "blueprint"; });
    this.calibRing.material.color.setHex(mode === "blueprint" ? 0x7cecff : 0xffb338);
    this.dirty = true;
  }

  setExplode(val) {
    this.targetSpread = Math.max(0, Math.min(1, val));
    this.dirty = true;
  }

  setAutoRotate(on) {
    this.autoRotate = Boolean(on);
    this.dirty = true;
  }

  resetView() {
    this.autoRotate = false;
    this.targetSpread = 0;
    this.targetYaw = -0.50;
    this.targetPitch = 0.25;
    this.dirty = true;
    sfx.whoosh(false);
  }

  focusPart(idx, notify = true) {
    this.selectedPart = idx;
    if (this.targetSpread < 0.72) this.targetSpread = 0.92;
    this.targetYaw = idx < 3 ? -1.16 : -0.82;
    this.targetPitch = 0.24;
    this.dirty = true;
    this._syncSelectedPin();
    if (notify && this.onSelectPart) this.onSelectPart(idx);
  }

  _buildPinDOM() {
    if (!this.pinsEl) return;
    this.pinsEl.innerHTML = "";
    this.pinBtns = this.anchors.map((a, idx) => {
      const btn = document.createElement("button");
      btn.className = "pin-btn";
      btn.type = "button";
      btn.innerHTML = `<span class="pin-num">${a.id}</span><span class="pin-lbl"></span>`;
      btn.onclick = () => {
        sfx.tick(1.3);
        this.focusPart(idx, true);
      };
      this.pinsEl.appendChild(btn);
      return btn;
    });
    this._syncSelectedPin();
  }

  updatePinLabels(parts) {
    if (!this.pinBtns) return;
    this.pinBtns.forEach((btn, idx) => {
      const lbl = btn.querySelector(".pin-lbl");
      if (lbl && parts[idx]) lbl.textContent = parts[idx].name.split("&")[0].trim();
    });
  }

  _syncSelectedPin() {
    if (!this.pinBtns) return;
    this.pinBtns.forEach((b, i) => b.classList.toggle("is-selected", i === this.selectedPart));
  }

  _updateCallouts() {
    if (!this.pinsEl || !this.svgEl || !this.pinBtns) return;
    const show = this.showPinsDefault || this.spread > 0.22;
    this.pinsEl.style.opacity = show ? "1" : "0";
    this.pinsEl.style.pointerEvents = show ? "auto" : "none";
    this.svgEl.style.opacity = show ? "1" : "0";
    if (!show) return;

    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.svgEl.setAttribute("viewBox", `0 0 ${w} ${h}`);

    const proj = this.anchors.map((a, i) => {
      const v = a.pos.clone();
      this.layers[a.layer].localToWorld(v);
      v.project(this.camera);
      return { i, ax: (v.x * 0.5 + 0.5) * w, ay: (-v.y * 0.5 + 0.5) * h };
    });

    const topItem = proj[6];
    const rest = proj.slice(0, 6).sort((a, b) => a.ax - b.ax);
    const leftSide = rest.slice(0, 3).sort((a, b) => a.ay - b.ay);
    const rightSide = rest.slice(3, 6).sort((a, b) => a.ay - b.ay);

    const targets = new Array(7);
    const ys = [0.22, 0.52, 0.82];
    leftSide.forEach((p, k) => { targets[p.i] = { px: 0.145 * w, py: ys[k] * h }; });
    rightSide.forEach((p, k) => { targets[p.i] = { px: 0.845 * w, py: ys[k] * h }; });
    targets[6] = { px: Math.max(0.28 * w, Math.min(0.72 * w, topItem.ax)), py: 0.10 * h };

    let svgMarkup = "";
    proj.forEach(({ i, ax, ay }) => {
      const { px, py } = targets[i];
      const btn = this.pinBtns[i];
      btn.style.left = `${px}px`;
      btn.style.top = `${py}px`;

      const hot = i === this.selectedPart || i === this.hoveredLayer;
      const stroke = hot ? "#ff4c29" : (this.mode === "blueprint" ? "#7cecff" : "rgba(255,179,56,0.78)");
      const mx = ax + (px - ax) * 0.45;
      svgMarkup += `<polyline points="${ax.toFixed(1)},${ay.toFixed(1)} ${mx.toFixed(1)},${py.toFixed(1)} ${px.toFixed(1)},${py.toFixed(1)}" fill="none" stroke="${stroke}" stroke-width="${hot ? 2.1 : 1.15}" stroke-dasharray="${hot ? "" : "3 3"}"/>`;
      svgMarkup += `<circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="${hot ? 4.6 : 3.1}" fill="${stroke}"/>`;
    });
    this.svgEl.innerHTML = svgMarkup;
  }

  _hitTest(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactiveMeshes, false);
    return hits.length ? hits[0].object : null;
  }

  _bindEvents() {
    const fit = () => {
      const w = this.canvas.parentElement.clientWidth || 640;
      const h = this.canvas.parentElement.clientHeight || 480;
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.dirty = true;
    };
    new ResizeObserver(fit).observe(this.canvas.parentElement);
    fit();

    this.canvas.addEventListener("pointerdown", (e) => {
      this.userDragging = true;
      this.dragDist = 0;
      this.lastPtr = [e.clientX, e.clientY];
      this.canvas.setPointerCapture(e.pointerId);
    });

    this.canvas.addEventListener("pointermove", (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.parallaxX = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      this.parallaxY = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;

      if (this.lastPtr) {
        const dx = e.clientX - this.lastPtr[0];
        const dy = e.clientY - this.lastPtr[1];
        this.dragDist += Math.hypot(dx, dy);
        if (this.dragDist > 4) this.autoRotate = false;
        this.targetYaw += dx * 0.011;
        this.targetPitch = Math.max(-1.15, Math.min(1.15, this.targetPitch + dy * 0.009));
        this.lastPtr = [e.clientX, e.clientY];
        this.dirty = true;
      } else {
        // Hover raycast for direct physical feedback!
        const hit = this._hitTest(e.clientX, e.clientY);
        const action = hit?.userData?.action || "";
        const nextLayer = hit ? (hit.userData.layerIdx ?? -1) : -1;
        if (nextLayer !== this.hoveredLayer) {
          this.hoveredLayer = nextLayer;
          this.dirty = true;
        }
        this.canvas.style.cursor = action ? "pointer" : "grab";
        if (this.touchHintEl) {
          if (action === "dial") this.touchHintEl.textContent = "TOUCH | ROTARY DIAL (CLICK TO CYCLE SCENARIO)";
          else if (action === "btnExplode") this.touchHintEl.textContent = "TOUCH | VERMILION KEY (CLICK TO EXPLODE / ASSEMBLE)";
          else if (action === "btnMode") this.touchHintEl.textContent = "TOUCH | MODE KEY (CLICK: PBR / CAD / X-RAY)";
          else if (nextLayer >= 0) this.touchHintEl.textContent = `INSPECT | SUBASSEMBLY 0${nextLayer + 1} | DRAG 360°`;
          else this.touchHintEl.textContent = "DIRECT TOUCH READY | CLICK 3D DIAL OR KEYS | DRAG 360°";
        }
      }
    });

    const endPtr = (e) => {
      const wasClick = this.lastPtr && this.dragDist < 6;
      this.lastPtr = null;
      this.userDragging = false;
      if (wasClick && e && e.clientX !== undefined) {
        const hit = this._hitTest(e.clientX, e.clientY);
        const action = hit?.userData?.action;
        if (action === "dial") {
          this.nudgeDial();
          if (this.onHardwareDial) this.onHardwareDial();
        } else if (action === "btnExplode") {
          this.btnPressB = 1.0;
          sfx.clack();
          if (this.onHardwareButton) this.onHardwareButton("explode");
        } else if (action === "btnMode") {
          this.btnPressA = 1.0;
          sfx.clack();
          if (this.onHardwareButton) this.onHardwareButton("mode");
        } else if (hit && hit.userData.layerIdx !== undefined && this.spread > 0.25) {
          sfx.tick(1.25);
          this.focusPart(hit.userData.layerIdx, true);
        }
      }
    };
    this.canvas.addEventListener("pointerup", endPtr);
    this.canvas.addEventListener("pointercancel", () => { this.lastPtr = null; this.userDragging = false; });

    this.canvas.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") { e.preventDefault(); this.targetYaw -= 0.24; this.dirty = true; }
      if (e.key === "ArrowRight") { e.preventDefault(); this.targetYaw += 0.24; this.dirty = true; }
      if (e.key === "ArrowUp") { e.preventDefault(); this.targetPitch = Math.max(-1.1, this.targetPitch - 0.18); this.dirty = true; }
      if (e.key === "ArrowDown") { e.preventDefault(); this.targetPitch = Math.min(1.1, this.targetPitch + 0.18); this.dirty = true; }
    });

    new IntersectionObserver((es) => {
      this.visible = es[0].isIntersecting;
      if (this.visible) this.dirty = true;
    }, { threshold: 0.05 }).observe(this.stageEl);
  }

  _startLoop() {
    let prev = performance.now();
    const offsets = [-1.68, -0.98, -0.35, 0.25, 0.94, 1.58, 0.88];
    const yOffs = [0, 0, 0.22, 0, 0, 0, 0.54];
    let camPX = 0, camPY = 0;

    const tick = (now) => {
      requestAnimationFrame(tick);
      const dt = Math.min(50, now - prev);
      prev = now;
      if (!this.visible) return;

      if (this.autoRotate && !this.userDragging) {
        this.targetYaw += dt * 0.00052;
        this.dirty = true;
      }

      const ease = 1 - Math.exp(-0.013 * dt);
      if (Math.abs(this.spread - this.targetSpread) > 0.0008) {
        this.spread += (this.targetSpread - this.spread) * ease;
        this.dirty = true;
      }
      if (Math.abs(this.yaw - this.targetYaw) > 0.0005 || Math.abs(this.pitch - this.targetPitch) > 0.0005) {
        this.yaw += (this.targetYaw - this.yaw) * ease;
        this.pitch += (this.targetPitch - this.pitch) * ease;
        this.dirty = true;
      }
      // Tactile 3D dial spin & physical dome button spring recoil
      if (Math.abs(this.dialAngle - this.targetDialAngle) > 0.002) {
        this.dialAngle += (this.targetDialAngle - this.dialAngle) * (1 - Math.exp(-0.018 * dt));
        this.dialGroup.rotation.z = this.dialAngle;
        this.dirty = true;
      }
      if (this.btnPressA > 0.005 || this.btnPressB > 0.005) {
        this.btnPressA *= Math.exp(-0.018 * dt);
        this.btnPressB *= Math.exp(-0.018 * dt);
        this.btnMeshA.position.z = 0.755 - this.btnPressA * 0.045;
        this.btnMeshB.position.z = 0.755 - this.btnPressB * 0.045;
        this.dirty = true;
      }

      // Gentle 3D spatial particle drift + subtle head-tracking parallax (throttled when idle)
      if (!this.reducedMotion && this.particles) {
        this.particles.rotation.y += dt * 0.00009;
        const dpx = this.parallaxX * 0.24 - camPX;
        const dpy = -this.parallaxY * 0.16 - camPY;
        camPX += dpx * 0.08;
        camPY += dpy * 0.08;
        if (Math.abs(dpx) > 0.004 || Math.abs(dpy) > 0.004) this.dirty = true;
      }

      // When not interacting, gently tick particles & bob at ~15fps so CPU stays cool
      if (!this.dirty && !this.reducedMotion && (now - (this._lastIdle || 0) > 66)) {
        this._lastIdle = now;
        this.dirty = true;
      }

      if (!this.dirty) return;
      this.dirty = false;

      this.layers.forEach((g, i) => {
        const hoverBoost = i === this.hoveredLayer && this.spread > 0.2 ? 0.14 : 0;
        g.position.z = offsets[i] * this.spread + hoverBoost;
        g.position.y = yOffs[i] * this.spread;
      });

      const aspect = Math.max(0.75, this.camera.aspect);
      this.camera.position.x = camPX;
      this.camera.position.z = (aspect < 1.1 ? 10.6 : 9.1) + this.spread * (aspect < 1.1 ? 4.8 : 3.3);
      this.camera.position.y = 0.16 + this.spread * 0.18 + camPY;
      this.camera.lookAt(0, -0.05, 0);

      this.root.rotation.set(this.pitch, this.yaw, -0.05 + this.spread * 0.05, "YXZ");
      this.root.position.y = -0.02 + Math.sin(now * 0.0014) * (this.reducedMotion ? 0 : 0.025);
      this.calibRing.rotation.z = this.yaw * 0.7;
      this.polarGrid.rotation.y = this.yaw * 0.35;

      this.renderer.render(this.scene, this.camera);
      this._updateCallouts();
    };
    requestAnimationFrame(tick);
  }

  _renderFallback() {
    this.canvas.parentElement.innerHTML = `
      <div style="display:grid;place-items:center;height:100%;padding:28px;text-align:center;font-family:var(--f-mono);font-size:12px;color:var(--ink-dim)">
        <div>
          <div style="color:var(--amber);margin-bottom:8px;font-weight:700">KPS-01 | MODE CADANGAN NON-WEBGL</div>
          <p>WebGL tidak aktif di peramban ini. Seluruh simulator 125 skenario, uji dua tenggat, dan Bode interaktif di bawah tetap berjalan penuh.</p>
        </div>
      </div>`;
  }
}
