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
  LEVELS: [
    {
      id: 1,
      name: "Calm Fjord",
      difficulty: "EASY",
      description: "Gentle Arctic swells and steady ballast response.",
      waveScale: 1.0,
      currentScale: 1.0,
      timeLimit: 60,
      checkpoints: [
        { x: 740, y: 455, radius: 32, label: "WP-1" },
        { x: 970, y: 412, radius: 34, label: "RESEARCH BUOY" },
      ],
    },
    {
      id: 2,
      name: "Glacial Swell",
      difficulty: "MEDIUM",
      description: "Stronger cross-currents and heavier ice-core cargo.",
      waveScale: 1.45,
      currentScale: 1.6,
      timeLimit: 55,
      checkpoints: [
        { x: 340, y: 430, radius: 32, label: "WP-1" },
        { x: 700, y: 500, radius: 32, label: "WP-2" },
        { x: 980, y: 405, radius: 34, label: "RESEARCH BUOY" },
      ],
    },
    {
      id: 3,
      name: "Arctic Gale",
      difficulty: "HARD",
      description: "Relentless fjord storms and rapid crate shifts.",
      waveScale: 1.95,
      currentScale: 2.3,
      timeLimit: 50,
      checkpoints: [
        { x: 260, y: 510, radius: 30, label: "WP-1" },
        { x: 560, y: 415, radius: 30, label: "WP-2" },
        { x: 820, y: 520, radius: 30, label: "WP-3" },
        { x: 990, y: 405, radius: 34, label: "RESEARCH BUOY" },
      ],
    },
  ],
  INPUT: {
    LEFT_KEYS: ["ArrowLeft", "KeyA"],
    RIGHT_KEYS: ["ArrowRight", "KeyD"],
    UP_KEYS: ["ArrowUp", "KeyW"],
    DOWN_KEYS: ["ArrowDown", "KeyS"],
    DAMPEN_KEYS: ["Space"],
    PAUSE_KEYS: ["KeyP", "Escape"],
  },
  PLAYER: {
    ACCEL: 580,
    DRAG: 1.85,
    MAX_SPEED: 220,
    TURN_SPEED: 9.0,
    RADIUS: 22,
    MARGIN_X: 46,
    WATER_TOP_PAD: 28,
    WATER_BOTTOM_PAD: 34,
  },
  WATER: {
    CURRENT_X: 16,
    CURRENT_Y: 4,
    WAVE_AMP_Y: 3.2,
    WAVE_TILT_AMP: 0.045,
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
