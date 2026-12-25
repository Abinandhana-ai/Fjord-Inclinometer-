import { CONFIG } from "./config.js";
import { PlayerBoat } from "./player.js?v=27";
import { MissionSystem } from "./mission.js";

/**
 * Core game loop and state machine for G1073 Fjord Inclinometer.
 */
export class GameEngine {
  constructor({ renderer, input, onStateChange, onMissionEnd } = {}) {
    this.renderer = renderer;
    this.input = input;
    this.onStateChange = onStateChange || (() => {});
    this.onMissionEnd = onMissionEnd || (() => {});
    this.player = new PlayerBoat();
    this.mission = new MissionSystem();
    this._missionNotified = false;

    this.state = {
      mode: CONFIG.STATES.MENU,
      elapsed: 0,
      fps: 0,
      level: CONFIG.LEVELS[0],
      player: this.player,
      mission: this.mission,
    };

    this._rafId = null;
    this._lastTime = 0;
    this._fpsFrames = 0;
    this._fpsTimer = 0;
  }

  startLoop() {
    if (this._rafId !== null) return;
    this._lastTime = performance.now();
    const tick = (now) => {
      const rawDt = (now - this._lastTime) / 1000;
      this._lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0), CONFIG.LOOP.MAX_DELTA_SEC);

      this._updateFps(rawDt);
      this._update(dt);
      this.renderer.render(this.state, this.input.getState(), dt);

      this._rafId = requestAnimationFrame(tick);
    };
    this._rafId = requestAnimationFrame(tick);
  }

  stopLoop() {
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  startGame(level) {
    if (level) {
      this.state.level = level;
    }
    this.state.mode = CONFIG.STATES.RUNNING;
    this.state.elapsed = 0;
    this._missionNotified = false;
    this.player.reset();
    this.mission.reset(this.state.level);
    this.onStateChange(this.state);
  }

  returnToMenu() {
    this.state.mode = CONFIG.STATES.MENU;
    this.state.elapsed = 0;
    this._missionNotified = false;
    this.player.reset();
    this.mission.reset();
    this.onStateChange(this.state);
  }

  togglePause() {
    if (this.state.mode === CONFIG.STATES.RUNNING) {
      this.state.mode = CONFIG.STATES.PAUSED;
      this.onStateChange(this.state);
    } else if (this.state.mode === CONFIG.STATES.PAUSED) {
      this.state.mode = CONFIG.STATES.RUNNING;
      this.onStateChange(this.state);
    }
  }

  _update(dt) {
    if (this.state.mode === CONFIG.STATES.RUNNING) {
      if (this.mission.status === "ACTIVE") {
        this.state.elapsed += dt;
        this.renderer.environment.updateWeather(dt, this.state.level, this.state.elapsed);
        this.player.update(
          dt,
          this.input.getState(),
          this.state.elapsed,
          this.renderer.environment,
          this.state.level
        );
        this.mission.update(dt, this.player, this.state.elapsed);
      }
      if (!this._missionNotified && this.mission.status !== "ACTIVE") {
        this._missionNotified = true;
        this.onMissionEnd(this.mission.getSummary());
      }
    }
  }

  _updateFps(rawDt) {
    this._fpsFrames += 1;
    this._fpsTimer += rawDt;
    if (this._fpsTimer >= 0.5) {
      this.state.fps = Math.round(this._fpsFrames / this._fpsTimer);
      this._fpsFrames = 0;
      this._fpsTimer = 0;
    }
  }
}
