import { LEVELS, getNextLevel } from "../levels/levels.js";
import { MenuBackground } from "./menu-bg.js";

const MOTION_STORAGE_KEY = "g1440_reduced_motion";

export class UIController {
  constructor(state, engine, audio) {
    this.state = state;
    this.engine = engine;
    this.audio = audio;

    this.menuBgCanvas = document.getElementById("menu-bg-canvas");
    this.menuBg = this.menuBgCanvas ? new MenuBackground(this.menuBgCanvas) : null;
    this.reducedMotion = localStorage.getItem(MOTION_STORAGE_KEY) === "1";
    if (this.menuBg) this.menuBg.setReducedMotion(this.reducedMotion);

    this.screens = {
      title: document.getElementById("screen-title"),
      playing: document.getElementById("screen-playing"),
      paused: document.getElementById("screen-paused"),
      level_complete: document.getElementById("screen-level-complete"),
      game_over: document.getElementById("screen-game-over"),
    };

    this.panels = {
      levels: document.getElementById("panel-levels"),
      howto: document.getElementById("panel-howto"),
      settings: document.getElementById("panel-settings"),
      exit: document.getElementById("panel-exit"),
    };

    this.levelSelect = document.getElementById("level-select");
    this.titleHighScore = document.getElementById("title-high-score");
    this.hudLevel = document.getElementById("hud-level");
    this.hudScore = document.getElementById("hud-score");
    this.hudChimes = document.getElementById("hud-chimes");
    this.hudLight = document.getElementById("hud-light");
    this.hudFocus = document.getElementById("hud-focus");
    this.hudPressure = document.getElementById("hud-pressure");
    this.hudCombo = document.getElementById("hud-combo");
    this.hudIntegrity = document.getElementById("hud-integrity");
    this.completeHeading = document.getElementById("complete-heading");
    this.completeScore = document.getElementById("complete-score");
    this.completeHighScore = document.getElementById("complete-high-score");
    this.completeAccuracy = document.getElementById("complete-accuracy");
    this.completeLight = document.getElementById("complete-light");
    this.completeSync = document.getElementById("complete-sync");
    this.completeResult = document.getElementById("complete-result");
    this.gameoverScore = document.getElementById("gameover-score");
    this.gameoverHighScore = document.getElementById("gameover-high-score");
    this.btnNextLevel = document.getElementById("btn-next-level");
    this.btnSettingSound = document.getElementById("btn-setting-sound");
    this.btnSettingMotion = document.getElementById("btn-setting-motion");
    this.inputSettingVolume = document.getElementById("input-setting-volume");
    if (this.inputSettingVolume) {
      const savedVol = localStorage.getItem("g1440_volume");
      const vol = savedVol !== null ? Number(savedVol) : 80;
      this.inputSettingVolume.value = String(vol);
      this.audio.setVolume(vol / 100);
      this.inputSettingVolume.addEventListener("input", () => {
        const next = Number(this.inputSettingVolume.value);
        this.audio.setVolume(next / 100);
        localStorage.setItem("g1440_volume", String(next));
      });
    }
    this.muteButtons = [
      document.getElementById("btn-mute-title"),
      document.getElementById("btn-mute-hud"),
    ];

    this.bindEvents();
    this.state.subscribe(() => this.render());
    this.render();
  }

  openPanel(name) {
    for (const [key, el] of Object.entries(this.panels)) {
      if (!el) continue;
      el.hidden = key !== name;
    }
  }

  closePanels() {
    for (const el of Object.values(this.panels)) {
      if (el) el.hidden = true;
    }
  }

  bindEvents() {
    document.getElementById("btn-start").addEventListener("click", () => {
      this.closePanels();
      this.engine.reset();
      this.state.startLevel(this.state.selectedLevelId);
    });

    document.getElementById("btn-open-levels").addEventListener("click", () => {
      this.openPanel("levels");
    });

    document.getElementById("btn-close-levels").addEventListener("click", () => {
      this.closePanels();
    });

    document.getElementById("btn-open-howto").addEventListener("click", () => {
      this.openPanel("howto");
    });

    document.getElementById("btn-close-howto").addEventListener("click", () => {
      this.closePanels();
    });

    document.getElementById("btn-open-settings").addEventListener("click", () => {
      this.openPanel("settings");
    });

    document.getElementById("btn-close-settings").addEventListener("click", () => {
      this.closePanels();
    });

    document.getElementById("btn-exit").addEventListener("click", () => {
      // Browser tabs opened programmatically can close; otherwise show graceful exit notice.
      try {
        window.close();
      } catch {
        // Ignore security errors and show fallback notice below.
      }
      if (!window.closed) {
        this.openPanel("exit");
      }
    });

    document.getElementById("btn-close-exit").addEventListener("click", () => {
      this.closePanels();
    });

    // Clicking modal backdrop closes it.
    for (const el of Object.values(this.panels)) {
      if (!el) continue;
      el.addEventListener("click", (event) => {
        if (event.target === el) this.closePanels();
      });
    }

    // Escape closes open menu panel on the title screen; R quick-restarts gameplay.
    window.addEventListener("keydown", (event) => {
      if (event.code === "Escape" && this.state.screen === "title") {
        this.closePanels();
      } else if (event.code === "KeyR" && (this.state.screen === "playing" || this.state.screen === "paused")) {
        this.engine.reset();
        this.state.startLevel(this.state.level.id);
      }
    });

    if (this.btnSettingSound) {
      this.btnSettingSound.addEventListener("click", () => {
        this.state.toggleMute();
        this.audio.setMuted(this.state.saved.muted);
      });
    }

    if (this.btnSettingMotion) {
      this.btnSettingMotion.addEventListener("click", () => {
        this.reducedMotion = !this.reducedMotion;
        localStorage.setItem(MOTION_STORAGE_KEY, this.reducedMotion ? "1" : "0");
        if (this.menuBg) this.menuBg.setReducedMotion(this.reducedMotion);
        this.renderSettings();
      });
    }

    document.getElementById("btn-pause").addEventListener("click", () => {
      if (this.state.screen === "playing") this.state.setScreen("paused");
    });

    document.getElementById("btn-resume").addEventListener("click", () => {
      if (this.state.screen === "paused") this.state.setScreen("playing");
    });

    document.getElementById("btn-restart-pause").addEventListener("click", () => {
      this.engine.reset();
      this.state.startLevel(this.state.level.id);
    });

    document.getElementById("btn-quit-pause").addEventListener("click", () => {
      this.closePanels();
      this.state.setScreen("title");
    });

    document.getElementById("btn-next-level").addEventListener("click", () => {
      const next = getNextLevel(this.state.level.id);
      this.engine.reset();
      if (next) this.state.startLevel(next.id);
      else this.state.setScreen("title");
    });

    document.getElementById("btn-title-complete").addEventListener("click", () => {
      this.closePanels();
      this.state.setScreen("title");
    });

    document.getElementById("btn-retry").addEventListener("click", () => {
      this.engine.reset();
      this.state.startLevel(this.state.level.id);
    });

    document.getElementById("btn-title-gameover").addEventListener("click", () => {
      this.closePanels();
      this.state.setScreen("title");
    });

    for (const btn of this.muteButtons) {
      btn.addEventListener("click", () => {
        this.state.toggleMute();
        this.audio.setMuted(this.state.saved.muted);
      });
    }
  }

  renderLevelSelect() {
    this.levelSelect.innerHTML = "";
    for (const level of LEVELS) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "level-card";
      const unlocked = level.id <= this.state.saved.unlockedLevel;
      if (level.id === this.state.selectedLevelId) btn.classList.add("level-card--selected");
      btn.disabled = !unlocked;

      const num = document.createElement("span");
      num.className = "level-card__num";
      num.textContent = unlocked ? `Chamber ${level.id}` : `Chamber ${level.id} · Locked`;

      const name = document.createElement("strong");
      name.className = "level-card__name";
      name.textContent = unlocked ? level.name : "Sealed Mechanism";

      const meta = document.createElement("span");
      meta.className = "level-card__meta";
      meta.textContent = unlocked
        ? `${level.targetChimes} chimes to align`
        : "Complete the previous chamber";

      btn.append(num, name, meta);
      btn.addEventListener("click", () => {
        this.state.selectLevel(level.id);
        this.closePanels();
        this.state.startLevel(level.id);
      });
      this.levelSelect.appendChild(btn);
    }
  }

  renderSettings() {
    if (this.btnSettingSound) {
      this.btnSettingSound.textContent = this.state.saved.muted ? "Off" : "On";
    }
    if (this.btnSettingMotion) {
      this.btnSettingMotion.textContent = this.reducedMotion ? "On" : "Off";
    }
  }

  render() {
    const s = this.state;
    const isOverlay = s.screen === "paused" || s.screen === "level_complete" || s.screen === "game_over";

    for (const [key, el] of Object.entries(this.screens)) {
      const active = key === s.screen || (isOverlay && key === "playing");
      el.classList.toggle("screen--active", active);
    }

    if (this.menuBg && this.menuBgCanvas) {
      const showBg = s.screen === "title";
      this.menuBgCanvas.classList.toggle("menu-bg-canvas--visible", showBg);
      if (showBg) this.menuBg.start();
      else this.menuBg.stop();
    }

    this.renderLevelSelect();
    this.renderSettings();

    this.titleHighScore.textContent = String(s.saved.highScore);
    this.hudLevel.textContent = `${s.level.id}`;
    this.hudScore.textContent = String(s.score);
    this.hudChimes.textContent = `${s.chimes}/${s.level.targetChimes}`;
    this.hudCombo.textContent = `${s.getMultiplier().toFixed(1)}x`;
    this.hudIntegrity.textContent = String(s.integrity);

    if (this.hudLight && this.engine && this.engine.aperture) {
      const lp = Math.round(this.engine.aperture.lightLevel * 100);
      this.hudLight.textContent = `${lp}%`;
      this.hudLight.classList.toggle("hud__value--crit", lp < 25);
      this.hudLight.classList.toggle("hud__value--warn", lp >= 25 && lp < 50);
    }
    if (this.hudFocus && this.engine && this.engine.aperture) {
      const fp = this.engine.aperture.focusPrecision;
      this.hudFocus.textContent = fp >= 0.75 ? "SHARP" : fp >= 0.45 ? "SOFT" : "BLUR";
    }
    if (this.hudPressure && this.engine && this.engine.pressure) {
      const pState = this.engine.pressure.getState();
      const psi = Math.round(this.engine.pressure.displayPressure);
      this.hudPressure.textContent = `${psi} PSI`;
      this.hudPressure.classList.toggle("hud__value--crit", pState === "CRITICAL");
      this.hudPressure.classList.toggle("hud__value--warn", pState === "WARNING");
    }

    this.completeHeading.textContent = `Level ${s.level.id}: ${s.level.name} Cleared`;
    this.completeScore.textContent = String(s.score);
    this.completeHighScore.textContent = String(s.saved.highScore);

    // Populate rich completion summary metrics
    const maxIntegrity = s.level.integrity || 3;
    const misses = Math.max(0, maxIntegrity - s.integrity);
    const totalAttempts = Math.max(1, s.chimes + misses);
    const accuracyPct = Math.round((s.chimes / totalAttempts) * 100);
    const lightPct = this.engine && this.engine.aperture
      ? Math.round(this.engine.aperture.lightLevel * 100)
      : 100;
    const syncGrade = accuracyPct >= 95 ? "S" : accuracyPct >= 80 ? "A" : accuracyPct >= 65 ? "B" : "C";
    const resultLabel = syncGrade === "S"
      ? "Master Horologist"
      : syncGrade === "A"
      ? "Skilled Apprentice"
      : "Clockwork Novice";

    if (this.completeAccuracy) this.completeAccuracy.textContent = `${accuracyPct}%`;
    if (this.completeLight) this.completeLight.textContent = `${lightPct}%`;
    if (this.completeSync) this.completeSync.textContent = syncGrade;
    if (this.completeResult) this.completeResult.textContent = resultLabel;
    const hasNext = Boolean(getNextLevel(s.level.id));
    this.btnNextLevel.textContent = hasNext ? "Next Level" : "Back to Title";

    this.gameoverScore.textContent = String(s.score);
    this.gameoverHighScore.textContent = String(s.saved.highScore);

    const soundLabel = s.saved.muted ? "Sound: Off" : "Sound: On";
    for (const btn of this.muteButtons) btn.textContent = soundLabel;
  }
}
