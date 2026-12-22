import { CONFIG } from "./config.js";
import { InputManager } from "./input.js";
import { Renderer } from "./renderer.js";
import { GameEngine } from "./engine.js";

const canvas = document.getElementById("fjord-canvas");
const overlay = document.getElementById("overlay");
const startBtn = document.getElementById("start-btn");
const timerReadout = document.getElementById("timer-readout");
const statusNote = document.getElementById("status-note");

const renderer = new Renderer(canvas);

let engine;

const input = new InputManager({
  onDampen: () => {
    if (engine && engine.state.mode === CONFIG.STATES.RUNNING) {
      statusNote.textContent = "Dampener input registered (Phase 1 foundation).";
    }
  },
  onPause: () => {
    if (engine) {
      engine.togglePause();
    }
  },
  buttons: {
    left: document.getElementById("btn-left"),
    right: document.getElementById("btn-right"),
    dampen: document.getElementById("btn-dampen"),
  },
});

engine = new GameEngine({
  renderer,
  input,
  onStateChange: (state) => {
    if (state.mode === CONFIG.STATES.RUNNING) {
      overlay.classList.add("hidden");
      statusNote.textContent = "Phase 1 foundation running. Use A/D or Arrow keys to test input.";
    } else if (state.mode === CONFIG.STATES.PAUSED) {
      statusNote.textContent = "Simulation paused. Press P or Esc to resume.";
    }
  },
});

startBtn.addEventListener("click", () => {
  engine.startGame();
});

window.addEventListener("resize", () => {
  renderer.resize();
});

// Update timer HUD in sync with engine loop
setInterval(() => {
  if (engine.state.mode === CONFIG.STATES.RUNNING) {
    const secs = Math.floor(engine.state.elapsed);
    const mm = String(Math.floor(secs / 60)).padStart(2, "0");
    const ss = String(secs % 60).padStart(2, "0");
    timerReadout.textContent = `${mm}:${ss} / 01:00`;
  }
}, 200);

engine.startLoop();
window.__FJORD_ENGINE__ = engine;
