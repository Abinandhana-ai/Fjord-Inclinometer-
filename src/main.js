import { CONFIG } from "./config.js?v=18";
import { InputManager } from "./input.js";
import { Renderer } from "./renderer.js?v=18";
import { GameEngine } from "./engine.js?v=27";
import { SoundManager } from "./audio.js?v=14";

const canvas = document.getElementById("fjord-canvas");
const overlay = document.getElementById("overlay");
const startBtn = document.getElementById("start-btn");
const timerReadout = document.getElementById("timer-readout");
const scoreReadout = document.getElementById("score-readout");
const tiltReadout = document.getElementById("tilt-readout");
const stabilityReadout = document.getElementById("stability-readout");
const dialNeedle = document.getElementById("dial-needle");
const dampenerFill = document.getElementById("dampener-fill");
const dampenerStatus = document.getElementById("dampener-status");
const statusNote = document.getElementById("status-note");
const brandBadge = document.querySelector(".brand-badge");

// Mission completion / failure overlay elements
const missionEndOverlay = document.getElementById("mission-end-overlay");
const missionCompleteCard = document.getElementById("mission-complete-card");
const missionFailCard = document.getElementById("mission-fail-card");
const statStatus = document.getElementById("stat-status");
const statTime = document.getElementById("stat-time");
const statStars = document.getElementById("stat-stars");
const statPoints = document.getElementById("stat-points");
const starEls = [
  document.getElementById("star-1"),
  document.getElementById("star-2"),
  document.getElementById("star-3"),
];
const replayMissionBtn = document.getElementById("replay-mission-btn");
const completeMenuBtn = document.getElementById("complete-menu-btn");
const retryMissionBtn = document.getElementById("retry-mission-btn");
const failMenuBtn = document.getElementById("fail-menu-btn");
const completeTitle = document.getElementById("complete-title");
const transitionCountdown = document.getElementById("transition-countdown");
const missionActions = missionCompleteCard.querySelector(".mission-actions");

let cumulativeScore = 0;
let transitionIntervalId = null;
let unlockedLevel = Math.max(1, Number(localStorage.getItem("fjord_unlocked_level")) || 1);
let bestScores = JSON.parse(localStorage.getItem("fjord_best_scores") || "{}");
let completedLevels = JSON.parse(localStorage.getItem("fjord_completed_levels") || "{}");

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
    const isUnlocked = level.id <= unlockedLevel;
    const isCompleted = Boolean(completedLevels[level.id]);
    const best = bestScores[level.id] || 0;
    const statusText = isCompleted ? "✓ COMPLETED" : isUnlocked ? "UNLOCKED" : "🔒 LOCKED";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.disabled = !isUnlocked;
    btn.className = `level-card${level.id === selectedLevel.id ? " selected" : ""}${
      !isUnlocked ? " locked" : ""
    }`;
    btn.dataset.levelId = String(level.id);
    btn.innerHTML = `
      <div>
        <div class="level-card-title">${level.id}. ${level.name}</div>
        <div class="level-card-desc">${level.description}</div>
        <div class="level-meta">${level.weatherPreview || ""} · Best: ${best}</div>
      </div>
      <div class="level-badges">
        <span class="level-badge diff-${level.difficulty.toLowerCase()}">${level.difficulty}</span>
        <span class="level-status-badge">${statusText}</span>
      </div>
    `;
    levelList.appendChild(btn);
  }
}

levelList.addEventListener("click", (e) => {
  const card = e.target.closest(".level-card");
  if (!card || card.disabled) return;
  const id = Number(card.dataset.levelId);
  const level = CONFIG.LEVELS.find((l) => l.id === id);
  if (!level) return;

  sound.playClick();
  selectedLevel = level;
  selectedLevelLabel.textContent = `${level.id}. ${level.name}`;
  for (const el of levelList.querySelectorAll(".level-card")) {
    el.classList.toggle("selected", Number(el.dataset.levelId) === id);
  }
});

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
      if (engine.player.dampen()) {
        sound.playClick();
        statusNote.textContent = "Ballast dampener pulsed! Stability boosted.";
      }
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

function clearLevelTransition() {
  if (transitionIntervalId !== null) {
    clearInterval(transitionIntervalId);
    transitionIntervalId = null;
  }
  if (transitionCountdown) {
    transitionCountdown.classList.add("hidden");
    transitionCountdown.textContent = "";
  }
}

function hideMissionEndOverlay() {
  clearLevelTransition();
  missionEndOverlay.classList.add("hidden");
  missionCompleteCard.classList.add("hidden");
  missionFailCard.classList.add("hidden");
}

function animatePointsCount(targetPoints) {
  const durationMs = 700;
  const start = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - start) / durationMs);
    const eased = 1 - Math.pow(1 - t, 3);
    statPoints.textContent = String(Math.round(targetPoints * eased));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function showMissionEnd(summary) {
  clearLevelTransition();
  missionEndOverlay.classList.remove("hidden");
  if (summary.status === "COMPLETED") {
    missionFailCard.classList.add("hidden");
    missionCompleteCard.classList.remove("hidden");

    cumulativeScore += summary.totalPoints;
    const currentLevel = engine.state.level || CONFIG.LEVELS[0];
    const nextLevel = CONFIG.LEVELS.find((l) => l.id === currentLevel.id + 1);

    completedLevels[currentLevel.id] = true;
    bestScores[currentLevel.id] = Math.max(bestScores[currentLevel.id] || 0, summary.totalPoints);
    if (nextLevel && unlockedLevel < nextLevel.id) {
      unlockedLevel = nextLevel.id;
    }
    localStorage.setItem("fjord_completed_levels", JSON.stringify(completedLevels));
    localStorage.setItem("fjord_best_scores", JSON.stringify(bestScores));
    localStorage.setItem("fjord_unlocked_level", String(unlockedLevel));
    renderLevelList();

    statStatus.textContent = nextLevel ? "LEVEL COMPLETED" : "ALL LEVELS COMPLETED";
    statTime.textContent = `${summary.completionTime.toFixed(1)}s`;
    statStars.textContent = `${summary.stars} / 3`;
    scoreReadout.textContent = String(cumulativeScore);
    animatePointsCount(cumulativeScore);

    starEls.forEach((el, idx) => {
      el.classList.remove("earned");
      if (idx < summary.stars) {
        setTimeout(() => el.classList.add("earned"), 220 * (idx + 1));
      }
    });
    sound.updateBoatAudio(0, false);
    sound.playObjectiveComplete();

    if (nextLevel) {
      completeTitle.textContent = `LEVEL ${currentLevel.id} COMPLETED`;
      missionActions.classList.add("hidden");
      let secsLeft = 3;
      transitionCountdown.classList.remove("hidden");
      transitionCountdown.textContent = `Starting ${nextLevel.name} in ${secsLeft}s...`;
      transitionIntervalId = setInterval(() => {
        secsLeft -= 1;
        if (secsLeft > 0) {
          transitionCountdown.textContent = `Starting ${nextLevel.name} in ${secsLeft}s...`;
        } else {
          clearLevelTransition();
          selectedLevel = nextLevel;
          selectedLevelLabel.textContent = `${nextLevel.id}. ${nextLevel.name}`;
          engine.startGame(nextLevel);
        }
      }, 1000);
    } else {
      completeTitle.textContent = "EXPEDITION VICTORY";
      missionActions.classList.remove("hidden");
      transitionCountdown.classList.add("hidden");
    }
  } else {
    missionCompleteCard.classList.add("hidden");
    missionFailCard.classList.remove("hidden");
    sound.updateBoatAudio(0, false);
    sound.playMissionFail();
  }
}

engine = new GameEngine({
  renderer,
  input,
  onStateChange: (state) => {
    if (state.mode === CONFIG.STATES.RUNNING) {
      overlay.classList.add("hidden");
      hideMissionEndOverlay();
      scoreReadout.textContent = "0";
      timerReadout.textContent = "00:00 / 01:00";
      statPoints.textContent = "0";
      statTime.textContent = "0.0s";
      statStars.textContent = "0 / 3";
      starEls.forEach((el) => el.classList.remove("earned"));
      sound.startAmbient();
      if (brandBadge && state.level) {
        brandBadge.textContent = `${state.level.difficulty} MODE`;
      }
      const lvlName = state.level ? state.level.name : "Calm Fjord";
      statusNote.textContent = `${lvlName} active: Navigate to the Research Buoy before 60s.`;
    } else if (state.mode === CONFIG.STATES.MENU) {
      hideMissionEndOverlay();
      sound.stopAmbient();
      overlay.classList.remove("hidden");
      showMenuPanel(menuHome);
    } else if (state.mode === CONFIG.STATES.PAUSED) {
      sound.updateBoatAudio(0, false);
      statusNote.textContent = "Simulation paused. Press P or Esc to resume.";
    }
  },
  onMissionEnd: (summary) => {
    showMissionEnd(summary);
  },
});

replayMissionBtn.addEventListener("click", () => {
  cumulativeScore = 0;
  sound.playStart();
  engine.startGame(CONFIG.LEVELS[0]);
});

retryMissionBtn.addEventListener("click", () => {
  sound.playStart();
  engine.startGame(engine.state.level);
});

completeMenuBtn.addEventListener("click", () => {
  sound.playClick();
  engine.returnToMenu();
});

failMenuBtn.addEventListener("click", () => {
  sound.playClick();
  engine.returnToMenu();
});

startBtn.addEventListener("click", () => {
  cumulativeScore = 0;
  sound.playStart();
  engine.startGame(selectedLevel);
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

document.addEventListener("visibilitychange", () => {
  if (document.hidden && engine.state.mode === CONFIG.STATES.RUNNING) {
    engine.togglePause();
  }
});

setInterval(() => {
  if (engine.state.mode === CONFIG.STATES.RUNNING) {
    const secs = Math.floor(engine.state.elapsed);
    const mm = String(Math.floor(secs / 60)).padStart(2, "0");
    const ss = String(secs % 60).padStart(2, "0");
    timerReadout.textContent = `${mm}:${ss} / 01:00`;
    if (engine.mission.status === "ACTIVE") {
      scoreReadout.textContent = String(cumulativeScore + Math.round(engine.mission.progress * 500));
      if (engine.mission.checkpointJustCompleted) {
        engine.mission.checkpointJustCompleted = false;
        sound.playStart();
      }
      const stab = Math.round(engine.player.stability ?? 100);
      const tilt = engine.player.tiltDeg ?? 0;
      if (stabilityReadout) stabilityReadout.textContent = `${stab}%`;
      if (tiltReadout) {
        tiltReadout.textContent = `${tilt.toFixed(1)}°`;
        const absTilt = Math.abs(tilt);
        tiltReadout.style.color =
          absTilt <= 10 ? "#2dd4bf" : absTilt <= 18 ? "#facc15" : "#f87171";
      }
      if (dialNeedle) dialNeedle.setAttribute("transform", `rotate(${(tilt * 2.2).toFixed(1)} 90 95)`);
      if (dampenerFill && dampenerStatus) {
        const cd = engine.player.dampenerCooldown || 0;
        const maxCd = CONFIG.DIFFICULTY.EASY.dampenerCooldownSec;
        const pct = Math.round(((maxCd - cd) / maxCd) * 100);
        dampenerFill.style.width = `${pct}%`;
        dampenerStatus.textContent = cd > 0 ? `${cd.toFixed(1)}s` : "READY";
      }

      const inp = input.getState();
      const steering = inp.left || inp.right || inp.up || inp.down;
      sound.updateBoatAudio(engine.player.speed / CONFIG.PLAYER.MAX_SPEED, steering);
      if (engine.player.collisionFlash > 0.85) {
        sound.playCollision();
      }
    }
  }
}, 200);

engine.startLoop();
window.__FJORD_ENGINE__ = engine;
