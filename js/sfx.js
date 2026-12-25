// Procedural Web Audio Hardware SFX Engine for KAPSTAN (KPS-01)
// Synthesizes crisp mechanical rotary clicks, relay clacks, servo whooshes,
// and retro oscilloscope chimes with zero external audio assets.

class HardwareSFX {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this.unlocked = false;
    if (typeof window !== "undefined") {
      const unlock = (e) => {
        if (e && e.isTrusted) this.unlocked = true;
      };
      window.addEventListener("pointerdown", unlock, { passive: true });
      window.addEventListener("keydown", unlock, { passive: true });
    }
  }

  _ensure() {
    if (!this.enabled || !this.unlocked || navigator.webdriver) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(on) {
    this.enabled = Boolean(on);
    if (on) this.tick(1.2);
  }

  // Sharp knurled brass rotary encoder detent click
  tick(pitchMul = 1.0) {
    const ctx = this._ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(1450 * pitchMul, now);
    osc.frequency.exponentialRampToValueAtTime(320 * pitchMul, now + 0.022);
    gain.gain.setValueAtTime(0.085, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.025);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.028);
  }

  // Heavy industrial dome pushbutton / relay clack
  clack() {
    const ctx = this._ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Low mechanical body thump
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.048);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);

    // Crisp metallic snap
    const snap = ctx.createOscillator();
    const sg = ctx.createGain();
    snap.type = "square";
    snap.frequency.setValueAtTime(2200, now + 0.008);
    snap.frequency.exponentialRampToValueAtTime(640, now + 0.028);
    sg.gain.setValueAtTime(0.035, now + 0.008);
    sg.gain.exponentialRampToValueAtTime(0.0005, now + 0.032);
    snap.connect(sg).connect(ctx.destination);
    snap.start(now + 0.008);
    snap.stop(now + 0.035);
  }

  // Pneumatic servo glide for 3D Explode / Camera fly-to
  whoosh(up = true) {
    const ctx = this._ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.24);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.5;
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const flt = ctx.createBiquadFilter();
    flt.type = "bandpass";
    flt.Q.value = 3.2;
    flt.frequency.setValueAtTime(up ? 280 : 1200, now);
    flt.frequency.exponentialRampToValueAtTime(up ? 1350 : 260, now + 0.22);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.075, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.23);

    src.connect(flt).connect(g).connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.24);
  }

  // Retro oscilloscope status chime (Pass = bright fifth, Hold = amber double-pulse)
  chime(pass = true) {
    const ctx = this._ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = pass ? [587.33, 880.0] : [392.0, 329.63];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.075);
      g.gain.setValueAtTime(0.06, now + idx * 0.075);
      g.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.075 + 0.14);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + idx * 0.075);
      osc.stop(now + idx * 0.075 + 0.15);
    });
  }
}

export const sfx = new HardwareSFX();
