// Central Pendulum-Chime Aperture System with two interacting aperture nodes,
// 8 mechanical iris shutter blades, focus controls, and silhouette capture feedback.

import { clamp } from "../utils/helpers.js";

export class ApertureSystem {
  constructor(pivotX, pivotY, radius) {
    this.pivotX = pivotX;
    this.pivotY = pivotY;
    this.radius = radius;

    // Iris-focus control (0 = tightly closed/sharp, 1 = wide open)
    this.targetFocus = 0.55;
    this.focus = 0.55;
    this.focusSpeed = 1.65;

    // Target focus sweet-spot & fading available light
    this.idealFocus = 0.4;
    this.lightLevel = 1.0; // 1 = full lamplight, 0 = light faded
    this.lightFadeRate = 0.055; // gentle fade during alignment
    this.targetAlignment = 0; // 0..1 proximity to nearest aperture node
    this.focusPrecision = 1; // 0..1 how close focus is to idealFocus

    // Shutter snap animation on capture
    this.snapAmount = 0; // 0 = normal, 1 = snapped shut
    this.flashTimer = 0;
    this.flashColor = "#f7e7be";
    this.silhouetteTimer = 0;
    this.silhouetteSharpness = 1; // 0..1

    // Radial chime burst particles
    this.sparks = [];

    // Two interacting aperture nodes on the pendulum arc
    // Node A is primary (anchored to level.apertureCenter)
    // Node B is secondary harmonic mirror node
    this.nodeOffset = 0;
    this.nodeAGlow = 0;
    this.nodeBGlow = 0;
  }

  adjustFocus(delta) {
    this.targetFocus = clamp(this.targetFocus + delta, 0.12, 1.0);
  }

  getNodes(level) {
    const centerA = level.apertureCenter + this.nodeOffset;
    const harmonicSep = Math.max(0.28, Math.min(0.68, level.swingAmplitude * 0.58));
    // Secondary node harmonizes opposite the primary when possible
    const centerB = centerA >= 0 ? centerA - harmonicSep : centerA + harmonicSep;
    return [
      { id: "A", angle: centerA, label: "I", isPrimary: true, color: level.accentColor || "#d9b061" },
      { id: "B", angle: centerB, label: "II", isPrimary: false, color: level.highlightColor || "#6fa3bf" },
    ];
  }

  /**
   * Evaluate pendulum alignment against both aperture nodes and current iris focus.
   * Returns { hit: "perfect" | "good" | "miss", node, sharpness }.
   */
  evaluateCapture(pendulumAngle, level) {
    const nodes = this.getNodes(level);
    let bestDiff = Infinity;
    let bestNode = nodes[0];

    for (const node of nodes) {
      const diff = Math.abs(pendulumAngle - node.angle);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestNode = node;
      }
    }

    // Sweet-spot focus sits around idealFocus (tighter aperture = sharper silhouette)
    const focusDelta = Math.abs(this.focus - this.idealFocus);
    const sharpness = clamp(1 - focusDelta * 1.6, 0.2, 1);

    // Wider iris forgives slightly more timing error; tighter iris boosts perfect window
    const timingBonus = (0.6 - this.focus) * 0.04;
    const perfectWindow = level.perfectHalfWidth + Math.max(0, timingBonus);
    const goodWindow = level.apertureHalfWidth + (this.focus - 0.5) * 0.05;

    let hit = "miss";
    if (this.lightLevel <= 0.05) {
      hit = "miss";
    } else if (bestDiff <= perfectWindow && sharpness >= 0.72) {
      hit = "perfect";
    } else if (bestDiff <= goodWindow) {
      hit = "good";
    }

    // Trigger mechanical shutter snap & visual feedback
    this.snapAmount = 1;
    this.flashTimer = hit === "miss" ? 0.2 : 0.38;
    this.flashColor = hit === "perfect" ? "#fff2c6" : hit === "good" ? "#9bd0ea" : "#d96a58";

    if (hit !== "miss") {
      this.silhouetteTimer = 0.95;
      this.silhouetteSharpness = hit === "perfect" ? Math.max(0.88, sharpness) : sharpness * 0.78;
      this.lightLevel = clamp(this.lightLevel + (hit === "perfect" ? 0.45 : 0.28), 0, 1);
      // Shift target ideal focus slightly for the next silhouette
      this.idealFocus = clamp(0.24 + Math.random() * 0.44, 0.22, 0.72);
      this.spawnSparks(bestNode.angle, hit === "perfect" ? 18 : 10, this.flashColor);
    } else {
      this.spawnSparks(pendulumAngle, 6, "#a84238");
    }

    return { hit, node: bestNode, sharpness };
  }

  spawnSparks(angle, count, color) {
    const cx = this.pivotX + Math.sin(angle) * this.radius;
    const cy = this.pivotY + Math.cos(angle) * this.radius;
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 65 + Math.random() * 145;
      this.sparks.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        r: 2 + Math.random() * 2.8,
        color,
      });
    }
  }

  update(dt, pendulumAngle, level, focusInput = 0) {
    if (focusInput !== 0) {
      this.adjustFocus(focusInput * this.focusSpeed * dt);
    }

    // Smooth iris damping
    this.focus += (this.targetFocus - this.focus) * Math.min(1, dt * 10);
    this.snapAmount = Math.max(0, this.snapAmount - dt * 5.2);
    this.flashTimer = Math.max(0, this.flashTimer - dt);
    this.silhouetteTimer = Math.max(0, this.silhouetteTimer - dt);

    // Update focus precision & gradual fading light
    this.focusPrecision = clamp(1 - Math.abs(this.focus - this.idealFocus) * 1.6, 0, 1);
    this.lightLevel = clamp(this.lightLevel - dt * this.lightFadeRate, 0.08, 1);

    // Subtle node glow when pendulum approaches either node
    const [nodeA, nodeB] = this.getNodes(level);
    const proxA = clamp(1 - Math.abs(pendulumAngle - nodeA.angle) / (level.apertureHalfWidth * 2.2), 0, 1);
    const proxB = clamp(1 - Math.abs(pendulumAngle - nodeB.angle) / (level.apertureHalfWidth * 2.2), 0, 1);
    this.nodeAGlow += (proxA - this.nodeAGlow) * Math.min(1, dt * 12);
    this.nodeBGlow += (proxB - this.nodeBGlow) * Math.min(1, dt * 12);
    this.targetAlignment = Math.max(this.nodeAGlow, this.nodeBGlow);

    // Update radial sparks
    for (let i = this.sparks.length - 1; i >= 0; i -= 1) {
      const s = this.sparks[i];
      s.life -= dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.92;
      s.vy *= 0.92;
      if (s.life <= 0) this.sparks.splice(i, 1);
    }
  }

  drawNode(ctx, node, level, glow) {
    const start = Math.PI * 0.5 + node.angle - level.apertureHalfWidth;
    const end = Math.PI * 0.5 + node.angle + level.apertureHalfWidth;
    const pStart = Math.PI * 0.5 + node.angle - level.perfectHalfWidth;
    const pEnd = Math.PI * 0.5 + node.angle + level.perfectHalfWidth;

    const nx = this.pivotX + Math.sin(node.angle) * this.radius;
    const ny = this.pivotY + Math.cos(node.angle) * this.radius;

    // Proximity halo behind active node
    if (glow > 0.05) {
      const halo = ctx.createRadialGradient(nx, ny, 4, nx, ny, 52 + glow * 16);
      halo.addColorStop(0, node.isPrimary ? `rgba(242, 213, 148, ${(0.34 * glow).toFixed(3)})` : `rgba(111, 163, 191, ${(0.32 * glow).toFixed(3)})`);
      halo.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(nx, ny, 52 + glow * 16, 0, Math.PI * 2);
      ctx.fill();
    }

    // Outer aperture arc
    ctx.strokeStyle = node.color;
    ctx.lineWidth = 18 + glow * 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(this.pivotX, this.pivotY, this.radius, start, end);
    ctx.stroke();

    // Inner blue/gold rim
    ctx.strokeStyle = node.isPrimary ? "#6fa3bf" : "#f2d594";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(this.pivotX, this.pivotY, this.radius - 13, start, end);
    ctx.stroke();

    // Perfect sweet spot arc
    ctx.strokeStyle = "#f7e7be";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(this.pivotX, this.pivotY, this.radius, pStart, pEnd);
    ctx.stroke();

    // Node Roman numeral marker just below the arc
    const lx = this.pivotX + Math.sin(node.angle) * (this.radius + 34);
    const ly = this.pivotY + Math.cos(node.angle) * (this.radius + 34);
    ctx.fillStyle = glow > 0.4 ? "#fff3cc" : "rgba(217, 176, 97, 0.72)";
    ctx.font = "600 13px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(node.label, lx, ly);
  }

  drawIrisShutter(ctx, cx, cy, outerR) {
    const effectiveFocus = clamp(this.focus * (1 - this.snapAmount * 0.92), 0.04, 1);
    const openingR = outerR * (0.14 + effectiveFocus * 0.62);
    const blades = 8;

    ctx.save();
    ctx.translate(cx, cy);

    // Clip to outer circular housing
    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(18, 12, 8, 0.68)";
    ctx.fill();
    ctx.clip();

    // Captured sharp cuckoo silhouette inside the iris opening
    if (this.silhouetteTimer > 0) {
      const alpha = Math.min(1, this.silhouetteTimer * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha * (0.65 + this.silhouetteSharpness * 0.35);
      // Warm backlight behind silhouette
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, openingR * 1.1);
      glow.addColorStop(0, "rgba(255, 240, 195, 0.92)");
      glow.addColorStop(0.65, "rgba(217, 176, 97, 0.35)");
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, openingR * 1.1, 0, Math.PI * 2);
      ctx.fill();

      // Stylized cuckoo bird silhouette
      ctx.fillStyle = "#160d08";
      ctx.beginPath();
      ctx.ellipse(-2, 4, 14, 9, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(10, -5, 6.5, 0, Math.PI * 2);
      ctx.fill();
      // Beak
      ctx.beginPath();
      ctx.moveTo(15, -7);
      ctx.lineTo(24, -4);
      ctx.lineTo(15, -2);
      ctx.closePath();
      ctx.fill();
      // Wing & tail
      ctx.beginPath();
      ctx.moveTo(-12, 6);
      ctx.lineTo(-26, 12);
      ctx.lineTo(-15, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Draw 8 overlapping mechanical shutter blades
    for (let i = 0; i < blades; i += 1) {
      const angle = (i / blades) * Math.PI * 2;
      ctx.save();
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(openingR, -6);
      ctx.lineTo(outerR * 1.15, -outerR * 0.52);
      ctx.lineTo(outerR * 1.15, outerR * 0.62);
      ctx.lineTo(openingR * 0.72, outerR * 0.42);
      ctx.closePath();

      ctx.fillStyle = i % 2 === 0 ? "#2a1e16" : "#35261b";
      ctx.fill();
      ctx.strokeStyle = "rgba(217, 176, 97, 0.42)";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }

    // Flash overlay on shutter snap
    if (this.flashTimer > 0) {
      ctx.globalAlpha = Math.min(1, this.flashTimer * 2.8) * 0.5;
      ctx.fillStyle = this.flashColor;
      ctx.beginPath();
      ctx.arc(0, 0, outerR, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Outer engraved brass housing ring
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = "#8c6239";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "rgba(242, 213, 148, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, outerR - 4, 0, Math.PI * 2);
    ctx.stroke();

    // Available light arc around the outside of the iris housing
    const lightStart = -Math.PI * 0.5;
    const lightEnd = lightStart + Math.PI * 2 * this.lightLevel;
    ctx.strokeStyle = this.lightLevel > 0.35 ? "rgba(242, 213, 148, 0.72)" : "rgba(217, 106, 88, 0.85)";
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, 0, outerR + 7, lightStart, lightEnd);
    ctx.stroke();

    // Small focus readout badge underneath the iris housing
    const pct = Math.round((1 - this.focus) * 100);
    const idealPct = Math.round((1 - this.idealFocus) * 100);
    const sharpLabel = this.focusPrecision >= 0.75 ? "SHARP" : this.focusPrecision >= 0.45 ? "SOFT" : "BLUR";
    const sharpColor = this.focusPrecision >= 0.75 ? "#f7e7be" : this.focusPrecision >= 0.45 ? "#9bd0ea" : "#d98a6c";

    ctx.fillStyle = sharpColor;
    ctx.font = "700 11px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`${sharpLabel} · IRIS ${pct}% (TARGET ${idealPct}%)`, 0, outerR + 22);

    // Mini focus alignment bar with ideal target tick
    const barW = 112;
    const barY = outerR + 30;
    ctx.fillStyle = "rgba(18, 12, 8, 0.78)";
    ctx.fillRect(-barW / 2, barY, barW, 5);
    // Ideal target zone
    const targetX = -barW / 2 + (1 - this.idealFocus) * barW;
    ctx.fillStyle = "rgba(242, 213, 148, 0.55)";
    ctx.fillRect(targetX - 10, barY - 1, 20, 7);
    // Current focus marker
    const currX = -barW / 2 + (1 - this.focus) * barW;
    ctx.fillStyle = sharpColor;
    ctx.fillRect(currX - 2, barY - 3, 4, 11);

    ctx.restore();
  }

  render(ctx, level) {
    const [nodeA, nodeB] = this.getNodes(level);

    // Subtle harmonic link arc connecting both interacting nodes
    const a1 = Math.PI * 0.5 + Math.min(nodeA.angle, nodeB.angle);
    const a2 = Math.PI * 0.5 + Math.max(nodeA.angle, nodeB.angle);
    ctx.save();
    ctx.strokeStyle = "rgba(217, 176, 97, 0.22)";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(this.pivotX, this.pivotY, this.radius, a1, a2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Draw both aperture nodes
    this.drawNode(ctx, nodeA, level, this.nodeAGlow);
    this.drawNode(ctx, nodeB, level, this.nodeBGlow);

    // Central mechanical iris shutter housing
    this.drawIrisShutter(ctx, this.pivotX, this.pivotY + 170, 56);

    // Radial chime burst sparks
    ctx.save();
    for (const s of this.sparks) {
      ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
