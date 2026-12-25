import { CONFIG } from "./config.js";
import { FjordEnvironment } from "./environment.js?v=24";
import { NavigationHUD } from "./hud.js";

/**
 * Canvas 2D renderer for G1073 Fjord Inclinometer.
 */
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.width = CONFIG.CANVAS.WIDTH;
    this.height = CONFIG.CANVAS.HEIGHT;
    this.environment = new FjordEnvironment(this.width, this.height);
    this.hud = new NavigationHUD();
    this._bgTime = 0;
    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, CONFIG.CANVAS.MAX_DPR);
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  render(state, inputState, dt = 0.016) {
    this._bgTime += dt;
    const timeSec = state.elapsed || this._bgTime;

    this.environment.update(dt);
    this.environment.render(this.ctx, timeSec, state.level);

    if (state.mode !== CONFIG.STATES.MENU && state.player) {
      state.weather = this.environment.weatherState;
      if (state.mission) {
        state.mission.renderTarget(this.ctx, timeSec);
      }
      state.player.render(this.ctx, timeSec);
      this.hud.render(this.ctx, state, inputState, this.environment.weather);
      if (state.mission) {
        state.mission.renderPanel(this.ctx, this.width, state.elapsed);
      }
      if (state.mode === CONFIG.STATES.PAUSED) {
        this._drawPauseBanner(this.ctx);
      }
    }
  }

  _drawPauseBanner(ctx) {
    ctx.save();
    ctx.fillStyle = "rgba(4, 13, 22, 0.55)";
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.fillStyle = "#eaf6ff";
    ctx.font = "700 28px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("SIMULATION PAUSED", this.width * 0.5, this.height * 0.5 - 8);
    ctx.fillStyle = CONFIG.THEME.TEXT_MUTED;
    ctx.font = "14px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("Press P or Esc to resume", this.width * 0.5, this.height * 0.5 + 20);
    ctx.restore();
  }

  _drawFoundationStatus(ctx, state, inputState) {
    ctx.save();
    ctx.fillStyle = "rgba(7, 19, 29, 0.72)";
    ctx.strokeStyle = "rgba(148, 210, 235, 0.28)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(18, 18, 270, 74, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = CONFIG.THEME.ACCENT_TEAL;
    ctx.font = "700 12px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(`PHASE 1 FOUNDATION · ${state.mode}`, 30, 39);

    ctx.fillStyle = CONFIG.THEME.TEXT_MUTED;
    ctx.font = "12px 'Segoe UI', system-ui, sans-serif";
    const inputLabel =
      inputState.left && inputState.right
        ? "LEFT + RIGHT"
        : inputState.left
        ? "LEFT"
        : inputState.right
        ? "RIGHT"
        : "NEUTRAL";
    ctx.fillText(`FPS: ${state.fps}  |  INPUT: ${inputLabel}`, 30, 60);
    ctx.fillText(`ELAPSED: ${state.elapsed.toFixed(1)}s`, 30, 78);
    ctx.restore();
  }
}
