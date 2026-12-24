# G1073: Fjord Inclinometer

An Arctic expedition boat navigation and load-stability simulation built with HTML5 Canvas, CSS, and modular ES6 JavaScript.

## Game Overview

Navigate an expedition vessel across treacherous Arctic fjords, steer through sequential navigation checkpoints to reach the Research Buoy before time expires, and manage boat load stability against dynamic waves, currents, wind, and drifting icebergs.

## Gameplay Instructions

1. **Select a Level**: Open **Level Select** from the Main Menu to choose between Calm Fjord, Glacial Swell, or Arctic Gale.
2. **Navigate Checkpoints**: Steer through each numbered waypoint (`WP-1`, `WP-2`, ...) in order, ending at the **Research Buoy**.
3. **Manage Stability & Collisions**: Watch the **Inclinometer** and **Navigation HUD** stability readout. Sharp turns, heavy waves, and iceberg impacts reduce stability; easing off sharp maneuvers allows stability to recover.
4. **Beat the Clock**: Reach the final Research Buoy before the mission timer expires to earn up to **3 Stars** and time-bonus points.

## Controls

| Input | Action |
| --- | --- |
| `W` / `↑` | Thrust Forward / North |
| `S` / `↓` | Thrust Backward / South |
| `A` / `←` | Steer / Thrust Left |
| `D` / `→` | Steer / Thrust Right |
| `Space` | Stabilize / Pulse Dampener |
| `P` / `Esc` | Pause / Resume Simulation |
| On-Screen Buttons | Touch-friendly directional & stabilize controls |

## Levels

1. **1. Calm Fjord (EASY)** — Gentle Arctic swells, light wind/snow transitions, 2 checkpoints (`WP-1` → `RESEARCH BUOY`), `60s` time limit.
2. **2. Glacial Swell (MEDIUM)** — Stronger cross-currents, snowfall and dense fog, 3 checkpoints (`WP-1` → `WP-2` → `RESEARCH BUOY`), `55s` time limit.
3. **3. Arctic Gale (HARD)** — Relentless fjord storms, dense fog, distant lightning, 4 checkpoints (`WP-1` → `WP-2` → `WP-3` → `RESEARCH BUOY`), `50s` time limit.

## Main Gameplay Systems

- **Modular Engine & Renderer** (`src/engine.js`, `src/renderer.js`, `src/config.js`)
- **Boat Physics & Load Stability** (`src/player.js`): Acceleration, water drag, wave-slope heave/tilt, wind influence, iceberg collision/recovery, and stability/inclinometer tilt.
- **Dynamic Arctic Environment** (`src/environment.js`): Aurora borealis, snow-capped mountains, drifting icebergs, snowfall, fog, wind, and storm lightning.
- **Sequential Mission & Checkpoint System** (`src/mission.js`): Multi-waypoint routes, progress bar, timer warnings, star ratings, and score calculation.
- **Navigation HUD** (`src/hud.js`): Live compass rose, knots readout, heading, stability status, and active weather indicator.
- **Procedural Web Audio** (`src/audio.js`): Arctic wind ambience, boat wake/steering feedback, collision SFX, and mission completion/failure audio with mute & volume controls.

## Running Locally

```bash
python -m http.server 8107
```

Then open `http://localhost:8107/` in your browser.
