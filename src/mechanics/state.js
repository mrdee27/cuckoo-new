import { loadJSON, saveJSON } from "../utils/helpers.js";
import { getLevelById } from "../levels/levels.js";

export const STORAGE_KEY = "g1440_cuckoo_aperture_save_v1";

const DEFAULT_PERSISTENCE = {
  highScore: 0,
  unlockedLevel: 1,
  muted: false,
};

export class GameState {
  constructor() {
    this.saved = loadJSON(STORAGE_KEY, DEFAULT_PERSISTENCE);
    this.screen = "title";
    this.selectedLevelId = 1;
    this.level = getLevelById(1);
    this.score = 0;
    this.chimes = 0;
    this.combo = 0;
    this.integrity = this.level.integrity;
    this.feedbackText = "";
    this.feedbackColor = "#e6b85c";
    this.feedbackTimer = 0;
    this.listeners = new Set();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  emit() {
    for (const listener of this.listeners) listener(this);
  }

  persist() {
    saveJSON(STORAGE_KEY, this.saved);
  }

  getMultiplier() {
    return Math.min(3, 1 + Math.floor(this.combo / 3) * 0.5);
  }

  setScreen(screen) {
    this.screen = screen;
    this.emit();
  }

  selectLevel(levelId) {
    if (levelId <= this.saved.unlockedLevel) {
      this.selectedLevelId = levelId;
      this.level = getLevelById(levelId);
      this.emit();
    }
  }

  toggleMute() {
    this.saved.muted = !this.saved.muted;
    this.persist();
    this.emit();
  }

  startLevel(levelId = this.selectedLevelId) {
    this.selectedLevelId = levelId;
    this.level = getLevelById(levelId);
    this.score = 0;
    this.chimes = 0;
    this.combo = 0;
    this.integrity = this.level.integrity;
    this.feedbackText = "";
    this.feedbackTimer = 0;
    this.screen = "playing";
    this.emit();
  }

  recordHit(quality) {
    if (quality === "perfect" || quality === "good") {
      this.combo += 1;
      const base = quality === "perfect" ? 150 : 75;
      this.score += Math.round(base * this.getMultiplier());
      this.chimes += 1;
      this.feedbackText = quality === "perfect" ? "PERFECT!" : "GOOD";
      this.feedbackColor = quality === "perfect" ? "#e6b85c" : "#4fa89b";
      this.feedbackTimer = 0.65;

      if (this.score > this.saved.highScore) {
        this.saved.highScore = this.score;
      }

      if (this.chimes >= this.level.targetChimes) {
        const nextId = this.level.id + 1;
        if (nextId > this.saved.unlockedLevel) {
          this.saved.unlockedLevel = nextId;
        }
        this.persist();
        this.screen = "level_complete";
        this.emit();
        return "complete";
      }

      this.persist();
      this.emit();
      return quality;
    }

    this.combo = 0;
    this.integrity = Math.max(0, this.integrity - 1);
    this.feedbackText = "MISS";
    this.feedbackColor = "#c75146";
    this.feedbackTimer = 0.65;

    if (this.integrity <= 0) {
      this.persist();
      this.screen = "game_over";
      this.emit();
      return "game_over";
    }

    this.emit();
    return "miss";
  }
}
