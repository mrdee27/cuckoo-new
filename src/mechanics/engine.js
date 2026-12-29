import { clamp } from "../utils/helpers.js";
import { AtticEnvironment } from "./attic-env.js";
import { PlayerCharacter } from "./player.js";

export class GameEngine {
  constructor(canvas, state, audio) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.state = state;
    this.audio = audio;

    this.rafId = null;
    this.lastTime = 0;
    this.phase = 0;
    this.gearAngle = 0;
    this.pulse = 0;
    this.attic = new AtticEnvironment(canvas.width, canvas.height);
    this.player = new PlayerCharacter(canvas.width, canvas.height);

    canvas.addEventListener("pointermove", (event) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      this.attic.setPointer(nx, ny);
    });
  }

  start() {
    this.lastTime = performance.now();
    const loop = (now) => {
      const dt = clamp((now - this.lastTime) / 1000, 0, 0.05);
      this.lastTime = now;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  getPendulumAngle() {
    return Math.sin(this.phase) * this.state.level.swingAmplitude;
  }

  triggerAperture() {
    if (this.state.screen !== "playing") return;

    const angle = this.getPendulumAngle();
    const diff = Math.abs(angle - this.state.level.apertureCenter);
    this.pulse = 1;
    this.player.triggerCapture();

    let result;
    if (diff <= this.state.level.perfectHalfWidth) {
      result = this.state.recordHit("perfect");
    } else if (diff <= this.state.level.apertureHalfWidth) {
      result = this.state.recordHit("good");
    } else {
      result = this.state.recordHit("miss");
    }

    if (result === "complete") {
      this.audio.playComplete();
    } else if (result === "perfect") {
      this.audio.playPerfect();
    } else if (result === "good") {
      this.audio.playGood();
    } else {
      this.audio.playMiss();
    }
  }

  update(dt) {
    if (this.state.screen === "playing") {
      this.phase += dt * this.state.level.swingSpeed;
      this.gearAngle += dt * 0.25 * (this.state.level.swingSpeed / 1.75);
    } else {
      this.gearAngle += dt * 0.05;
    }
    this.pulse = Math.max(0, this.pulse - dt * 3.5);
    if (this.state.feedbackTimer > 0) {
      this.state.feedbackTimer = Math.max(0, this.state.feedbackTimer - dt);
    }
    this.attic.update(dt, this.getPendulumAngle());
    this.player.update(dt, this.state.screen === "playing");
  }

  drawGear(x, y, outerR, teeth, angle, color) {
    const { ctx } = this;
    const innerR = outerR * 0.82;
    const holeR = outerR * 0.34;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;

    ctx.beginPath();
    for (let i = 0; i < teeth; i += 1) {
      const a0 = (i / teeth) * Math.PI * 2;
      const a1 = a0 + (Math.PI * 2) / (teeth * 4);
      const a2 = a0 + (Math.PI * 2) / (teeth * 2);
      const a3 = a0 + (3 * Math.PI * 2) / (teeth * 4);
      if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    ctx.closePath();
    ctx.moveTo(holeR, 0);
    ctx.arc(0, 0, holeR, 0, Math.PI * 2, true);
    ctx.fill("evenodd");
    ctx.restore();
  }

  render() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;
    const level = this.state.level;

    // Dark walnut attic backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, level.backdropTop);
    bg.addColorStop(1, level.backdropBottom);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Warm golden overhead lamp glow
    const lamp = ctx.createRadialGradient(w / 2, 40, 20, w / 2, 180, 480);
    lamp.addColorStop(0, level.lampColor || "rgba(217, 176, 97, 0.2)");
    lamp.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = lamp;
    ctx.fillRect(0, 0, w, h);

    // Detailed layered clockmaker attic background (wood wall, windows, shelves, hanging props)
    this.attic.renderBack(ctx, w, h);

    // Subtle background mechanical gears
    const gearColor = level.gearColor || "rgba(184, 107, 67, 0.14)";
    this.drawGear(150, 140, 96, 14, this.gearAngle, gearColor);
    this.drawGear(278, 250, 58, 10, -this.gearAngle * 1.4, gearColor);
    this.drawGear(w - 160, 165, 110, 16, -this.gearAngle * 0.85, gearColor);
    this.drawGear(w - 295, 290, 54, 9, this.gearAngle * 1.5, gearColor);

    const pivotX = w / 2;
    const pivotY = 92;
    const radius = 335;

    ctx.save();

    // Engraved bronze dial arc
    ctx.strokeStyle = "rgba(140, 98, 57, 0.48)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, radius, Math.PI * 0.5 - 1.25, Math.PI * 0.5 + 1.25);
    ctx.stroke();

    // Fine brass tick marks along the arc
    ctx.strokeStyle = "rgba(217, 176, 97, 0.35)";
    ctx.lineWidth = 2;
    for (let i = -12; i <= 12; i += 1) {
      const tAngle = Math.PI * 0.5 + i * 0.1;
      const rIn = i % 3 === 0 ? radius - 22 : radius - 14;
      const rOut = i % 3 === 0 ? radius + 22 : radius + 14;
      ctx.beginPath();
      ctx.moveTo(pivotX + Math.cos(tAngle) * rIn, pivotY + Math.sin(tAngle) * rIn);
      ctx.lineTo(pivotX + Math.cos(tAngle) * rOut, pivotY + Math.sin(tAngle) * rOut);
      ctx.stroke();
    }

    // Aperture outer window (antique gold / copper)
    const apStart = Math.PI * 0.5 + level.apertureCenter - level.apertureHalfWidth;
    const apEnd = Math.PI * 0.5 + level.apertureCenter + level.apertureHalfWidth;
    ctx.strokeStyle = level.accentColor;
    ctx.lineWidth = 20;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, radius, apStart, apEnd);
    ctx.stroke();

    // Subtle blue highlight rim inside the aperture
    ctx.strokeStyle = level.highlightColor || "#6fa3bf";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, radius - 14, apStart, apEnd);
    ctx.stroke();

    // Perfect sweet spot (warm bright gold)
    const pStart = Math.PI * 0.5 + level.apertureCenter - level.perfectHalfWidth;
    const pEnd = Math.PI * 0.5 + level.apertureCenter + level.perfectHalfWidth;
    ctx.strokeStyle = "#f7e7be";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, radius, pStart, pEnd);
    ctx.stroke();

    // Pendulum arm (bronze & copper shaft)
    const angle = this.getPendulumAngle();
    const bobX = pivotX + Math.sin(angle) * radius;
    const bobY = pivotY + Math.cos(angle) * radius;

    ctx.strokeStyle = "#7b5836";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(bobX, bobY);
    ctx.stroke();

    ctx.strokeStyle = "rgba(242, 213, 148, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(bobX, bobY);
    ctx.stroke();

    // Ornate brass pivot cap
    const pivotGrad = ctx.createRadialGradient(pivotX - 4, pivotY - 4, 2, pivotX, pivotY, 18);
    pivotGrad.addColorStop(0, "#f2d594");
    pivotGrad.addColorStop(0.65, "#b88a3e");
    pivotGrad.addColorStop(1, "#5c3d1e");
    ctx.fillStyle = pivotGrad;
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, 18, 0, Math.PI * 2);
    ctx.fill();

    // Ornate pendulum bob with warm amber/gold ring & subtle blue center glint
    const bobRadius = 26 + this.pulse * 8;
    const bobGrad = ctx.createRadialGradient(bobX - 6, bobY - 6, 3, bobX, bobY, bobRadius);
    bobGrad.addColorStop(0, "#3d2a1d");
    bobGrad.addColorStop(0.7, "#1e140e");
    bobGrad.addColorStop(1, "#120b07");
    ctx.fillStyle = bobGrad;
    ctx.strokeStyle = level.accentColor;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(bobX, bobY, bobRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = level.highlightColor || "#6fa3bf";
    ctx.globalAlpha = 0.72 + this.pulse * 0.25;
    ctx.beginPath();
    ctx.arc(bobX, bobY, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Center feedback text
    if (this.state.feedbackTimer > 0 && this.state.feedbackText) {
      ctx.globalAlpha = Math.min(1, this.state.feedbackTimer * 2);
      ctx.fillStyle = this.state.feedbackColor;
      ctx.font = "700 44px Georgia, serif";
      ctx.textAlign = "center";
      ctx.shadowColor = "rgba(0, 0, 0, 0.7)";
      ctx.shadowBlur = 14;
      ctx.fillText(this.state.feedbackText, pivotX, h / 2 - 12);
    }

    ctx.restore();

    // Animated clockmaker's apprentice player character grounded on the attic floor
    this.player.render(ctx);

    // Foreground dust particles & atmospheric vignette
    this.attic.renderFront(ctx, w, h);
  }
}
