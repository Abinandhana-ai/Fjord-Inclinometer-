import { CONFIG } from "./config.js";
import { InputManager } from "./input.js";
import { Renderer } from "./renderer.js";
import { GameEngine } from "./engine.js";
import { SoundManager } from "./audio.js";

const canvas = document.getElementById("fjord-canvas");
const overlay = document.getElementById("overlay");
const startBtn = document.getElementById("start-btn");
const timerReadout = document.getElementById("timer-readout");
const statusNote = document.getElementById("status-note");

// Menu panels & buttons
const menuHome = document.getElementById("menu-home");
const menuLevels = document.getElementById("menu-levels");
const menuHowTo = document.getElementById("menu-howto");
const menuSound = document.getElementById("menu-sound");
const levelSelectBtn = document.getElementById("level-select-btn");
const selectedLevelLabel = document.getElementById("selected-level-label");
const levelList = document.getElementById("level-list");
const levelsBackBtn = document.getElementById("levels-back-btn");
const howToPlayBtn = document.getElementById("how-to-play-btn");
const soundSettingsBtn = document.getElementById("sound-settings-btn");
const howToBackBtn = document.getElementById("howto-back-btn");
const soundBackBtn = document.getElementById("sound-back-btn");
const soundToggleBtn = document.getElementById("sound-toggle-btn");
const soundVolumeSlider = document.getElementById("sound-volume-slider");
const soundVolumeValue = document.getElementById("sound-volume-value");

const renderer = new Renderer(canvas);
const sound = new SoundManager();
let selectedLevel = CONFIG.LEVELS[0];

function showMenuPanel(panel) {
  menuHome.classList.add("hidden");
  menuLevels.classList.add("hidden");
  menuHowTo.classList.add("hidden");
  menuSound.classList.add("hidden");
  panel.classList.remove("hidden");
}

function renderLevelList() {
  levelList.innerHTML = "";
  for (const level of CONFIG.LEVELS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `level-card${level.id === selectedLevel.id ? " selected" : ""}`;
    btn.dataset.levelId = String(level.id);
    btn.innerHTML = `
      <div>
        <div class="level-card-title">${level.id}. ${level.name}</div>
        <div class="level-card-desc">${level.description}</div>
      </div>
      <span class="level-badge">${level.difficulty}</span>
    `;
    btn.addEventListener("click", () => {
      sound.playClick();
      selectedLevel = level;
      selectedLevelLabel.textContent = `${level.id}. ${level.name}`;
      renderLevelList();
    });
    levelList.appendChild(btn);
  }
}

renderLevelList();

function syncSoundUI() {
  soundToggleBtn.textContent = sound.enabled ? "ON" : "OFF";
  soundToggleBtn.setAttribute("aria-pressed", String(sound.enabled));
  const pct = Math.round(sound.volume * 100);
  soundVolumeSlider.value = String(pct);
  soundVolumeValue.textContent = `${pct}%`;
}

syncSoundUI();

let engine;

const input = new InputManager({
  onDampen: () => {
    if (engine && engine.state.mode === CONFIG.STATES.RUNNING) {
      sound.playClick();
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
    up: document.getElementById("btn-up"),
    down: document.getElementById("btn-down"),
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
  sound.playStart();
  engine.startGame();
});

levelSelectBtn.addEventListener("click", () => {
  sound.playClick();
  showMenuPanel(menuLevels);
});

levelsBackBtn.addEventListener("click", () => {
  sound.playClick();
  showMenuPanel(menuHome);
});

howToPlayBtn.addEventListener("click", () => {
  sound.playClick();
  showMenuPanel(menuHowTo);
});

soundSettingsBtn.addEventListener("click", () => {
  sound.playClick();
  showMenuPanel(menuSound);
});

howToBackBtn.addEventListener("click", () => {
  sound.playClick();
  showMenuPanel(menuHome);
});

soundBackBtn.addEventListener("click", () => {
  sound.playClick();
  showMenuPanel(menuHome);
});

soundToggleBtn.addEventListener("click", () => {
  sound.setEnabled(!sound.enabled);
  syncSoundUI();
  sound.playClick();
});

soundVolumeSlider.addEventListener("input", (e) => {
  sound.setVolume(Number(e.target.value) / 100);
  syncSoundUI();
});

window.addEventListener("resize", () => {
  renderer.resize();
});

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
