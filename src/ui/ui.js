import { LEVELS, getNextLevel } from "../levels/levels.js";

export class UIController {
  constructor(state, engine, audio) {
    this.state = state;
    this.engine = engine;
    this.audio = audio;

    this.screens = {
      title: document.getElementById("screen-title"),
      playing: document.getElementById("screen-playing"),
      paused: document.getElementById("screen-paused"),
      level_complete: document.getElementById("screen-level-complete"),
      game_over: document.getElementById("screen-game-over"),
    };

    this.levelSelect = document.getElementById("level-select");
    this.titleHighScore = document.getElementById("title-high-score");
    this.hudLevel = document.getElementById("hud-level");
    this.hudScore = document.getElementById("hud-score");
    this.hudChimes = document.getElementById("hud-chimes");
    this.hudCombo = document.getElementById("hud-combo");
    this.hudIntegrity = document.getElementById("hud-integrity");
    this.completeHeading = document.getElementById("complete-heading");
    this.completeScore = document.getElementById("complete-score");
    this.completeHighScore = document.getElementById("complete-high-score");
    this.gameoverScore = document.getElementById("gameover-score");
    this.gameoverHighScore = document.getElementById("gameover-high-score");
    this.btnNextLevel = document.getElementById("btn-next-level");
    this.muteButtons = [
      document.getElementById("btn-mute-title"),
      document.getElementById("btn-mute-hud"),
    ];

    this.bindEvents();
    this.state.subscribe(() => this.render());
    this.render();
  }

  bindEvents() {
    document.getElementById("btn-start").addEventListener("click", () => {
      this.state.startLevel(this.state.selectedLevelId);
    });

    document.getElementById("btn-pause").addEventListener("click", () => {
      if (this.state.screen === "playing") this.state.setScreen("paused");
    });

    document.getElementById("btn-resume").addEventListener("click", () => {
      if (this.state.screen === "paused") this.state.setScreen("playing");
    });

    document.getElementById("btn-restart-pause").addEventListener("click", () => {
      this.state.startLevel(this.state.level.id);
    });

    document.getElementById("btn-quit-pause").addEventListener("click", () => {
      this.state.setScreen("title");
    });

    document.getElementById("btn-next-level").addEventListener("click", () => {
      const next = getNextLevel(this.state.level.id);
      if (next) this.state.startLevel(next.id);
      else this.state.setScreen("title");
    });

    document.getElementById("btn-title-complete").addEventListener("click", () => {
      this.state.setScreen("title");
    });

    document.getElementById("btn-retry").addEventListener("click", () => {
      this.state.startLevel(this.state.level.id);
    });

    document.getElementById("btn-title-gameover").addEventListener("click", () => {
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
      btn.className = "btn btn--small";
      const unlocked = level.id <= this.state.saved.unlockedLevel;
      if (level.id === this.state.selectedLevelId) btn.classList.add("btn--selected");
      btn.disabled = !unlocked;
      btn.textContent = unlocked
        ? `L${level.id}: ${level.name}`
        : `L${level.id}: Locked`;
      btn.addEventListener("click", () => this.state.selectLevel(level.id));
      this.levelSelect.appendChild(btn);
    }
  }

  render() {
    const s = this.state;
    const isOverlay = s.screen === "paused" || s.screen === "level_complete" || s.screen === "game_over";

    for (const [key, el] of Object.entries(this.screens)) {
      const active = key === s.screen || (isOverlay && key === "playing");
      el.classList.toggle("screen--active", active);
    }

    this.renderLevelSelect();
    this.titleHighScore.textContent = String(s.saved.highScore);
    this.hudLevel.textContent = `${s.level.id}`;
    this.hudScore.textContent = String(s.score);
    this.hudChimes.textContent = `${s.chimes}/${s.level.targetChimes}`;
    this.hudCombo.textContent = `${s.getMultiplier().toFixed(1)}x`;
    this.hudIntegrity.textContent = String(s.integrity);

    this.completeHeading.textContent = `Level ${s.level.id}: ${s.level.name} Cleared`;
    this.completeScore.textContent = String(s.score);
    this.completeHighScore.textContent = String(s.saved.highScore);
    const hasNext = Boolean(getNextLevel(s.level.id));
    this.btnNextLevel.textContent = hasNext ? "Next Level" : "Back to Title";

    this.gameoverScore.textContent = String(s.score);
    this.gameoverHighScore.textContent = String(s.saved.highScore);

    const soundLabel = s.saved.muted ? "Sound: Off" : "Sound: On";
    for (const btn of this.muteButtons) btn.textContent = soundLabel;
  }
}
