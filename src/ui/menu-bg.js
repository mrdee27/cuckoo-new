// Animated mechanical clockwork background for the G1440: Cuckoo Aperture main menu.

const ROMAN = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];

export class MenuBackground {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.rafId = null;
    this.active = false;
    this.reducedMotion = false;
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.time = 0;
    this.lastTs = 0;

    this.motes = this.createMotes(48);
    this.gears = [
      { rx: 0.14, ry: 0.22, r: 120, teeth: 18, speed: 0.11, phase: 0, color: "#8c6239", alpha: 0.28 },
      { rx: 0.25, ry: 0.34, r: 68, teeth: 11, speed: -0.18, phase: 0.4, color: "#b86b43", alpha: 0.24 },
      { rx: 0.86, ry: 0.2, r: 138, teeth: 20, speed: -0.09, phase: 0.2, color: "#7b5836", alpha: 0.26 },
      { rx: 0.76, ry: 0.34, r: 74, teeth: 12, speed: 0.15, phase: 0.9, color: "#d9b061", alpha: 0.2 },
      { rx: 0.16, ry: 0.82, r: 150, teeth: 22, speed: 0.07, phase: 1.1, color: "#a8643c", alpha: 0.22 },
      { rx: 0.85, ry: 0.78, r: 112, teeth: 16, speed: -0.13, phase: 0.6, color: "#8c6239", alpha: 0.24 },
      { rx: 0.5, ry: 0.5, r: 210, teeth: 32, speed: 0.035, phase: 0, color: "#d9b061", alpha: 0.12 },
    ];

    this.handleResize = () => this.resize();
    window.addEventListener("resize", this.handleResize);
    this.resize();
  }

  createMotes(count) {
    const motes = [];
    for (let i = 0; i < count; i++) {
      motes.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.8 + Math.random() * 2.1,
        vx: (Math.random() - 0.5) * 0.008,
        vy: -0.005 - Math.random() * 0.012,
        a: 0.15 + Math.random() * 0.45,
        twinkle: Math.random() * Math.PI * 2,
      });
    }
    return motes;
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  setReducedMotion(value) {
    this.reducedMotion = Boolean(value);
  }

  start() {
    if (this.active) return;
    this.active = true;
    this.lastTs = performance.now();
    const tick = (ts) => {
      if (!this.active) return;
      const dt = Math.min((ts - this.lastTs) / 1000, 0.05);
      this.lastTs = ts;
      this.time += this.reducedMotion ? dt * 0.15 : dt;
      this.draw(dt);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    this.active = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  drawGear(x, y, radius, teeth, angle, color, alpha) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;

    const innerR = radius * 0.84;
    const outerR = radius;
    const step = (Math.PI * 2) / teeth;

    // Gear teeth silhouette
    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.22;
      const a2 = a0 + step * 0.34;
      const a3 = a0 + step * 0.66;
      const a4 = a0 + step * 0.78;
      if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      ctx.lineTo(Math.cos(a1) * innerR, Math.sin(a1) * innerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
      ctx.lineTo(Math.cos(a4) * innerR, Math.sin(a4) * innerR);
    }
    ctx.closePath();

    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Inner ring
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.66, 0, Math.PI * 2);
    ctx.stroke();

    // Spokes
    const spokes = 6;
    ctx.lineWidth = Math.max(2, radius * 0.055);
    for (let i = 0; i < spokes; i++) {
      const sa = (i * Math.PI * 2) / spokes;
      ctx.beginPath();
      ctx.moveTo(Math.cos(sa) * radius * 0.2, Math.sin(sa) * radius * 0.2);
      ctx.lineTo(Math.cos(sa) * radius * 0.66, Math.sin(sa) * radius * 0.66);
      ctx.stroke();
    }

    // Center hub
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.08, 0, Math.PI * 2);
    ctx.fillStyle = "#140d09";
    ctx.fill();

    ctx.restore();
  }

  drawClockFace(cx, cy, r) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(cx, cy);

    // Outer bezel rings
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(217, 176, 97, 0.22)";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(184, 107, 67, 0.2)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(217, 176, 97, 0.12)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // 60 minute ticks
    for (let i = 0; i < 60; i++) {
      const a = (i * Math.PI * 2) / 60 - Math.PI / 2;
      const major = i % 5 === 0;
      const r1 = r * (major ? 0.85 : 0.9);
      const r2 = r * 0.935;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
      ctx.strokeStyle = major ? "rgba(242, 213, 148, 0.36)" : "rgba(217, 176, 97, 0.16)";
      ctx.lineWidth = major ? 2.4 : 1;
      ctx.stroke();
    }

    // Roman numerals
    ctx.font = `600 ${Math.round(r * 0.088)}px Georgia, serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(242, 213, 148, 0.26)";
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12 - Math.PI / 2;
      ctx.fillText(ROMAN[i], Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
    }

    // Clock hands (smooth mystical drift)
    const secAngle = Math.floor(this.time) * (Math.PI / 30) - Math.PI / 2;
    const minAngle = this.time * 0.03 - Math.PI / 2;
    const hrAngle = this.time * 0.004 - Math.PI / 3;

    // Hour hand
    ctx.save();
    ctx.rotate(hrAngle);
    ctx.strokeStyle = "rgba(217, 176, 97, 0.34)";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-r * 0.08, 0);
    ctx.lineTo(r * 0.44, 0);
    ctx.stroke();
    ctx.restore();

    // Minute hand
    ctx.save();
    ctx.rotate(minAngle);
    ctx.strokeStyle = "rgba(242, 213, 148, 0.28)";
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-r * 0.1, 0);
    ctx.lineTo(r * 0.68, 0);
    ctx.stroke();
    ctx.restore();

    // Ticking second hand
    ctx.save();
    ctx.rotate(secAngle);
    ctx.strokeStyle = "rgba(184, 107, 67, 0.45)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-r * 0.16, 0);
    ctx.lineTo(r * 0.82, 0);
    ctx.stroke();
    ctx.restore();

    // Center cap
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(242, 213, 148, 0.45)";
    ctx.fill();

    ctx.restore();
  }

  drawPendulum(pivotX, pivotY, length, maxAngle, speed, phase, bobRadius, alpha) {
    const ctx = this.ctx;
    const angle = Math.sin(this.time * speed + phase) * maxAngle;
    const bobX = pivotX + Math.sin(angle) * length;
    const bobY = pivotY + Math.cos(angle) * length;

    ctx.save();
    ctx.globalAlpha = alpha;

    // Rod
    const rodGrad = ctx.createLinearGradient(pivotX, pivotY, bobX, bobY);
    rodGrad.addColorStop(0, "rgba(217, 176, 97, 0.5)");
    rodGrad.addColorStop(1, "rgba(140, 98, 57, 0.85)");
    ctx.strokeStyle = rodGrad;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(bobX, bobY);
    ctx.stroke();

    // Glow behind bob
    const glow = ctx.createRadialGradient(bobX, bobY, 0, bobX, bobY, bobRadius * 2.4);
    glow.addColorStop(0, "rgba(242, 213, 148, 0.32)");
    glow.addColorStop(1, "rgba(207, 138, 54, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(bobX, bobY, bobRadius * 2.4, 0, Math.PI * 2);
    ctx.fill();

    // Brass bob
    const bobGrad = ctx.createRadialGradient(
      bobX - bobRadius * 0.3,
      bobY - bobRadius * 0.3,
      bobRadius * 0.1,
      bobX,
      bobY,
      bobRadius
    );
    bobGrad.addColorStop(0, "#f2d594");
    bobGrad.addColorStop(0.55, "#d9b061");
    bobGrad.addColorStop(1, "#6f4926");
    ctx.fillStyle = bobGrad;
    ctx.beginPath();
    ctx.arc(bobX, bobY, bobRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(255, 240, 200, 0.45)";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.restore();
  }

  drawMotes(dt) {
    const ctx = this.ctx;
    for (const m of this.motes) {
      m.x += m.vx * (this.reducedMotion ? dt * 0.2 : dt);
      m.y += m.vy * (this.reducedMotion ? dt * 0.2 : dt);
      if (m.y < -0.02) {
        m.y = 1.02;
        m.x = Math.random();
      }
      if (m.x < -0.02) m.x = 1.02;
      if (m.x > 1.02) m.x = -0.02;

      const pulse = 0.65 + 0.35 * Math.sin(this.time * 1.4 + m.twinkle);
      ctx.beginPath();
      ctx.arc(m.x * this.width, m.y * this.height, m.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(242, 213, 148, ${(m.a * pulse).toFixed(3)})`;
      ctx.fill();
    }
  }

  draw(dt) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const minDim = Math.min(w, h);

    // Base walnut atmosphere
    const bg = ctx.createRadialGradient(cx, h * 0.18, minDim * 0.05, cx, cy, Math.max(w, h) * 0.78);
    bg.addColorStop(0, "#332216");
    bg.addColorStop(0.45, "#1d130d");
    bg.addColorStop(1, "#0d0805");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Warm overhead workshop light beam
    const beam = ctx.createRadialGradient(cx, -h * 0.08, 10, cx, h * 0.35, minDim * 0.85);
    beam.addColorStop(0, "rgba(242, 213, 148, 0.2)");
    beam.addColorStop(0.45, "rgba(207, 138, 54, 0.07)");
    beam.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = beam;
    ctx.fillRect(0, 0, w, h);

    // Rotating gears
    const scale = Math.max(0.65, minDim / 760);
    for (const g of this.gears) {
      this.drawGear(
        g.rx * w,
        g.ry * h,
        g.r * scale,
        g.teeth,
        this.time * g.speed + g.phase,
        g.color,
        g.alpha
      );
    }

    // Secondary background pendulum (subtle counter-swing)
    this.drawPendulum(cx, -20, h * 0.72, 0.26, 0.95, Math.PI * 0.5, 22 * scale, 0.26);

    // Giant clock face
    this.drawClockFace(cx, cy, minDim * 0.42);

    // Primary grand pendulum
    this.drawPendulum(cx, -16, h * 0.86, 0.31, 1.25, 0, 32 * scale, 0.52);

    // Floating dust motes in lamplight
    this.drawMotes(dt);

    // Subtle dark vignette for foreground legibility
    const vignette = ctx.createRadialGradient(cx, cy, minDim * 0.25, cx, cy, Math.max(w, h) * 0.72);
    vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
    vignette.addColorStop(1, "rgba(6, 3, 2, 0.62)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);
  }
}
