// Central Pressure Gauge (NORMAL / WARNING / CRITICAL REDLINE)
// and active unsynchronized cuckoo weights for higher-complexity levels.

import { clamp } from "../utils/helpers.js";

export class PressureSystem {
  constructor(worldWidth, worldHeight) {
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.pressure = 18; // 0..100
    this.displayPressure = 18;
    this.time = 0;
    this.weights = [
      { xRatio: 0.28, baseLen: 150, amp: 145, speed: 1.55, phase: 0.4, r: 16 },
      { xRatio: 0.72, baseLen: 170, amp: 135, speed: 1.85, phase: 2.2, r: 16 },
    ];
  }

  reset() {
    this.pressure = 18;
    this.displayPressure = 18;
  }

  getState() {
    if (this.pressure >= 85) return "CRITICAL";
    if (this.pressure >= 60) return "WARNING";
    return "NORMAL";
  }

  applyCaptureResult(hit) {
    if (hit === "perfect") this.pressure = clamp(this.pressure - 14, 0, 100);
    else if (hit === "good") this.pressure = clamp(this.pressure - 6, 0, 100);
    else this.pressure = clamp(this.pressure + 20, 0, 100);
  }

  update(dt, active, level, player) {
    this.time += dt;
    if (active) {
      // Gentle baseline buildup; slightly faster when unsynchronized weights are active
      const rate = level.unsynchronizedWeights ? 3.2 : 1.1;
      this.pressure = clamp(this.pressure + dt * rate, 0, 100);

      // Active cuckoo weight collision nudges player & adds a small pressure spike
      if (level.unsynchronizedWeights && player) {
        for (const w of this.weights) {
          const wx = w.xRatio * this.worldWidth;
          const wy = w.baseLen + Math.sin(this.time * w.speed + w.phase) * w.amp + 130;
          const dx = player.x - wx;
          const dy = (player.y - player.height * 0.5) - wy;
          const dist = Math.hypot(dx, dy);
          if (dist < w.r + 18) {
            player.vx += (dx >= 0 ? 1 : -1) * 260 * dt * 10;
            this.pressure = clamp(this.pressure + 12 * dt, 0, 100);
          }
        }
      }
    }

    this.displayPressure += (this.pressure - this.displayPressure) * Math.min(1, dt * 8);
    return this.pressure >= 100;
  }

  renderWeights(ctx, level) {
    if (!level.unsynchronizedWeights) return;

    ctx.save();
    for (const w of this.weights) {
      const wx = w.xRatio * this.worldWidth;
      const wy = w.baseLen + Math.sin(this.time * w.speed + w.phase) * w.amp + 130;

      // Dashed iron chain
      ctx.strokeStyle = "rgba(184, 107, 67, 0.58)";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(wx, 0);
      ctx.lineTo(wx, wy - w.r);
      ctx.stroke();
      ctx.setLineDash([]);

      // Subtle warning halo
      const halo = ctx.createRadialGradient(wx, wy, 4, wx, wy, w.r * 2.2);
      halo.addColorStop(0, "rgba(217, 106, 88, 0.28)");
      halo.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(wx, wy, w.r * 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Heavy brass pinecone weight
      const grad = ctx.createLinearGradient(wx - w.r, wy, wx + w.r, wy);
      grad.addColorStop(0, "#4a231c");
      grad.addColorStop(0.5, "#c98542");
      grad.addColorStop(1, "#3b1c15");
      ctx.fillStyle = grad;
      ctx.strokeStyle = "#f2d594";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(wx, wy, w.r * 0.85, w.r * 1.25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  renderGauge(ctx) {
    const cx = this.worldWidth - 78;
    const cy = 78;
    const r = 42;
    const state = this.getState();
    const frac = clamp(this.displayPressure / 100, 0, 1);

    ctx.save();
    ctx.translate(cx, cy);

    // Critical redline screen pulse
    if (state === "CRITICAL") {
      const pulse = 0.12 + 0.12 * Math.sin(this.time * 10);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.strokeStyle = `rgba(198, 66, 52, ${pulse.toFixed(3)})`;
      ctx.lineWidth = 24;
      ctx.strokeRect(0, 0, this.worldWidth, this.worldHeight);
      ctx.restore();
    }

    // Dial plate
    ctx.fillStyle = "rgba(18, 12, 8, 0.86)";
    ctx.strokeStyle = state === "CRITICAL" ? "#d95645" : state === "WARNING" ? "#e0a243" : "#8c6239";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Arc background (-135° to +135°)
    const startA = Math.PI * 0.75;
    const sweep = Math.PI * 1.5;

    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    // Normal zone
    ctx.strokeStyle = "rgba(111, 163, 191, 0.45)";
    ctx.beginPath();
    ctx.arc(0, 0, r - 9, startA, startA + sweep * 0.6);
    ctx.stroke();
    // Warning zone
    ctx.strokeStyle = "rgba(224, 162, 67, 0.65)";
    ctx.beginPath();
    ctx.arc(0, 0, r - 9, startA + sweep * 0.6, startA + sweep * 0.85);
    ctx.stroke();
    // Critical redline zone
    ctx.strokeStyle = "rgba(217, 86, 69, 0.85)";
    ctx.beginPath();
    ctx.arc(0, 0, r - 9, startA + sweep * 0.85, startA + sweep);
    ctx.stroke();

    // Needle
    const needleA = startA + sweep * frac;
    ctx.strokeStyle = state === "CRITICAL" ? "#ff9282" : "#f7e7be";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(needleA) * (r - 12), Math.sin(needleA) * (r - 12));
    ctx.stroke();

    // Center cap
    ctx.fillStyle = "#d9b061";
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Label
    ctx.fillStyle = state === "CRITICAL" ? "#ff9282" : state === "WARNING" ? "#f2c16d" : "#f2d594";
    ctx.font = "700 9.5px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(state, 0, r - 15);
    ctx.font = "600 9px Segoe UI, sans-serif";
    ctx.fillStyle = "rgba(242, 213, 148, 0.8)";
    ctx.fillText(`${Math.round(this.displayPressure)} PSI`, 0, r + 13);

    ctx.restore();
  }
}
