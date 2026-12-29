import { GameState } from "./mechanics/state.js";
import { GameEngine } from "./mechanics/engine.js";
import { UIController } from "./ui/ui.js";
import { AudioManager } from "./utils/audio.js";

const canvas = document.getElementById("game-canvas");
const state = new GameState();
const audio = new AudioManager(state.saved.muted);
const engine = new GameEngine(canvas, state, audio);
new UIController(state, engine, audio);

canvas.addEventListener("pointerdown", () => {
  engine.triggerAperture();
});

window.addEventListener("keydown", (event) => {
  if (event.code === "Space" || event.code === "Enter") {
    if (state.screen === "playing") {
      event.preventDefault();
      engine.triggerAperture();
    }
  } else if (event.code === "KeyP" || event.code === "Escape") {
    if (state.screen === "playing") state.setScreen("paused");
    else if (state.screen === "paused") state.setScreen("playing");
  }
});

engine.start();
