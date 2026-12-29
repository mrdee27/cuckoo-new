export class AudioManager {
  constructor(muted = false) {
    this.muted = muted;
    this.volume = 0.8;
    this.ctx = null;
  }

  setVolume(value) {
    this.volume = Math.max(0, Math.min(1, Number(value)));
  }

  ensureContext() {
    if (!this.ctx && typeof window !== "undefined") {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) this.ctx = new Ctx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
  }

  playTone(freq, duration = 0.14, type = "sine", gainLevel = 0.12) {
    if (this.muted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainLevel * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playPerfect() {
    this.playTone(880, 0.18, "triangle", 0.16);
    setTimeout(() => this.playTone(1320, 0.2, "sine", 0.12), 55);
  }

  playGood() {
    this.playTone(620, 0.15, "triangle", 0.12);
  }

  playMiss() {
    this.playTone(170, 0.22, "sawtooth", 0.11);
  }

  playComplete() {
    this.playTone(523.25, 0.18, "triangle", 0.14);
    setTimeout(() => this.playTone(659.25, 0.18, "triangle", 0.14), 100);
    setTimeout(() => this.playTone(783.99, 0.3, "triangle", 0.16), 200);
  }

  playTick(accent = false) {
    this.playTone(accent ? 520 : 390, 0.032, "square", accent ? 0.038 : 0.024);
  }

  playNodeCue(isPrimary = true) {
    this.playTone(isPrimary ? 740 : 587.33, 0.09, "sine", 0.045);
  }

  playShutter() {
    this.playTone(1100, 0.04, "triangle", 0.09);
    setTimeout(() => this.playTone(280, 0.05, "square", 0.05), 25);
  }

  playCuckoo() {
    this.playTone(659.25, 0.14, "sine", 0.13); // E5 ("cuck-")
    setTimeout(() => this.playTone(523.25, 0.22, "sine", 0.13), 160); // C5 ("-oo")
  }

  playWarning() {
    this.playTone(320, 0.12, "sawtooth", 0.06);
  }
}
