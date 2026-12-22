/**
 * Central configuration for G1073 Fjord Inclinometer.
 */
export const CONFIG = Object.freeze({
  TITLE: "G1073 Fjord Inclinometer",
  CANVAS: {
    WIDTH: 1100,
    HEIGHT: 620,
    MAX_DPR: 2,
  },
  LOOP: {
    MAX_DELTA_SEC: 0.05,
  },
  STATES: {
    MENU: "MENU",
    RUNNING: "RUNNING",
    PAUSED: "PAUSED",
    GAME_OVER: "GAME_OVER",
  },
  DIFFICULTY: {
    EASY: {
      safeTiltDeg: 18,
      capsizeTiltDeg: 32,
      targetDurationSec: 60,
      dampenerCooldownSec: 3.5,
    },
  },
  INPUT: {
    LEFT_KEYS: ["ArrowLeft", "KeyA"],
    RIGHT_KEYS: ["ArrowRight", "KeyD"],
    DAMPEN_KEYS: ["Space"],
    PAUSE_KEYS: ["KeyP", "Escape"],
  },
  THEME: {
    SKY_TOP: "#081826",
    SKY_BOTTOM: "#13354c",
    MOUNTAIN_FAR: "#0d2638",
    MOUNTAIN_NEAR: "#14384f",
    WATER_TOP: "#0b2d42",
    WATER_BOTTOM: "#061824",
    ACCENT_TEAL: "#2dd4bf",
    ACCENT_GOLD: "#facc15",
    TEXT_MUTED: "#93b4c9",
  },
});
