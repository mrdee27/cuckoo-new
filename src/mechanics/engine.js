import { clamp } from "../utils/helpers.js";

export class GameEngine {
  constructor(canvas, state, audio) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.state = state;
    this.audio = audio;

    this.rafId = null;
    this.lastTime = 0;
    this.phase = 0;
    this.pulse = 0;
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
    }
    this.pulse = Math.max(0, this.pulse - dt * 3.5);
    if (this.state.feedbackTimer > 0) {
      this.state.feedbackTimer = Math.max(0, this.state.feedbackTimer - dt);
    }
  }

  render() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;
    const level = this.state.level;

    // Backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, level.backdropTop);
    bg.addColorStop(1, level.backdropBottom);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const pivotX = w / 2;
    const pivotY = 92;
    const radius = 335;

    // Dial arc
    ctx.save();
    ctx.strokeStyle = "rgba(184, 170, 151, 0.28)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, radius, Math.PI * 0.5 - 1.25, Math.PI * 0.5 + 1.25);
    ctx.stroke();

    // Aperture outer window
    const apStart = Math.PI * 0.5 + level.apertureCenter - level.apertureHalfWidth;
    const apEnd = Math.PI * 0.5 + level.apertureCenter + level.apertureHalfWidth;
    ctx.strokeStyle = level.accentColor;
    ctx.lineWidth = 18;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, radius, apStart, apEnd);
    ctx.stroke();

    // Perfect sweet spot
    const pStart = Math.PI * 0.5 + level.apertureCenter - level.perfectHalfWidth;
    const pEnd = Math.PI * 0.5 + level.apertureCenter + level.perfectHalfWidth;
    ctx.strokeStyle = "#fff5d6";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, radius, pStart, pEnd);
    ctx.stroke();

    // Pendulum arm & bob
    const angle = this.getPendulumAngle();
    const bobX = pivotX + Math.sin(angle) * radius;
    const bobY = pivotY + Math.cos(angle) * radius;

    ctx.strokeStyle = "#8c6a3e";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(bobX, bobY);
    ctx.stroke();

    // Pivot cap
    ctx.fillStyle = "#e6b85c";
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, 14, 0, Math.PI * 2);
    ctx.fill();

    // Bob
    const bobRadius = 24 + this.pulse * 8;
    ctx.fillStyle = "#2a221c";
    ctx.strokeStyle = level.accentColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(bobX, bobY, bobRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Center feedback text
    if (this.state.feedbackTimer > 0 && this.state.feedbackText) {
      ctx.globalAlpha = Math.min(1, this.state.feedbackTimer * 2);
      ctx.fillStyle = this.state.feedbackColor;
      ctx.font = "700 42px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText(this.state.feedbackText, pivotX, h / 2 - 12);
    }

    ctx.restore();
  }
}
