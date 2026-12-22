import { CONFIG } from "./config.js";

/**
 * Canvas 2D renderer for G1073 Fjord Inclinometer.
 */
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.width = CONFIG.CANVAS.WIDTH;
    this.height = CONFIG.CANVAS.HEIGHT;
    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, CONFIG.CANVAS.MAX_DPR);
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  render(state, inputState) {
    const { ctx, width, height } = this;
    const horizonY = Math.round(height * 0.62);

    this._drawSky(ctx, width, horizonY);
    this._drawMountains(ctx, width, horizonY);
    this._drawWater(ctx, width, height, horizonY, state.elapsed);
    this._drawFoundationStatus(ctx, state, inputState);
  }

  _drawSky(ctx, width, horizonY) {
    const grad = ctx.createLinearGradient(0, 0, 0, horizonY);
    grad.addColorStop(0, CONFIG.THEME.SKY_TOP);
    grad.addColorStop(1, CONFIG.THEME.SKY_BOTTOM);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, horizonY);
  }

  _drawMountains(ctx, width, horizonY) {
    ctx.fillStyle = CONFIG.THEME.MOUNTAIN_FAR;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(140, horizonY - 120);
    ctx.lineTo(310, horizonY - 45);
    ctx.lineTo(520, horizonY - 155);
    ctx.lineTo(740, horizonY - 60);
    ctx.lineTo(940, horizonY - 135);
    ctx.lineTo(width, horizonY - 50);
    ctx.lineTo(width, horizonY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = CONFIG.THEME.MOUNTAIN_NEAR;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(90, horizonY - 65);
    ctx.lineTo(250, horizonY - 18);
    ctx.lineTo(430, horizonY - 90);
    ctx.lineTo(660, horizonY - 25);
    ctx.lineTo(860, horizonY - 85);
    ctx.lineTo(width, horizonY - 20);
    ctx.lineTo(width, horizonY);
    ctx.closePath();
    ctx.fill();
  }

  _drawWater(ctx, width, height, horizonY, elapsed) {
    const grad = ctx.createLinearGradient(0, horizonY, 0, height);
    grad.addColorStop(0, CONFIG.THEME.WATER_TOP);
    grad.addColorStop(1, CONFIG.THEME.WATER_BOTTOM);
    ctx.fillStyle = grad;
    ctx.fillRect(0, horizonY, width, height - horizonY);

    // Subtle horizon shimmer
    ctx.strokeStyle = "rgba(148, 210, 235, 0.25)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= width; x += 24) {
      const y = horizonY + Math.sin(x * 0.02 + elapsed * 1.4) * 2;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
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
