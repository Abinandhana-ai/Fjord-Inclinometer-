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
    this._snowflakes = Array.from({ length: 55 }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      r: 1 + Math.random() * 2.2,
      speedY: 14 + Math.random() * 24,
      drift: (Math.random() - 0.5) * 16,
      alpha: 0.25 + Math.random() * 0.55,
    }));
    this._bgTime = 0;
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
    this._bgTime += 0.016;

    this._drawSky(ctx, width, horizonY);
    this._drawAurora(ctx, width, horizonY, this._bgTime);
    this._drawMountains(ctx, width, horizonY);
    this._drawWater(ctx, width, height, horizonY, state.elapsed || this._bgTime);
    this._drawSnow(ctx, width, height);

    if (state.mode !== CONFIG.STATES.MENU) {
      this._drawFoundationStatus(ctx, state, inputState);
    }
  }

  _drawSky(ctx, width, horizonY) {
    const grad = ctx.createLinearGradient(0, 0, 0, horizonY);
    grad.addColorStop(0, CONFIG.THEME.SKY_TOP);
    grad.addColorStop(1, CONFIG.THEME.SKY_BOTTOM);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, horizonY);
  }

  _drawAurora(ctx, width, horizonY, t) {
    ctx.save();
    const grad = ctx.createLinearGradient(0, 30, width, horizonY * 0.75);
    grad.addColorStop(0, "rgba(45, 212, 191, 0.0)");
    grad.addColorStop(0.35, "rgba(45, 212, 191, 0.14)");
    grad.addColorStop(0.65, "rgba(56, 189, 248, 0.12)");
    grad.addColorStop(1, "rgba(45, 212, 191, 0.0)");
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.moveTo(0, horizonY * 0.55);
    for (let x = 0; x <= width; x += 40) {
      const y =
        horizonY * 0.34 +
        Math.sin(x * 0.006 + t * 0.6) * 28 +
        Math.cos(x * 0.011 - t * 0.4) * 16;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width, horizonY * 0.7);
    ctx.lineTo(0, horizonY * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawMountains(ctx, width, horizonY) {
    // Far icy peaks
    ctx.fillStyle = CONFIG.THEME.MOUNTAIN_FAR;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(140, horizonY - 125);
    ctx.lineTo(310, horizonY - 48);
    ctx.lineTo(520, horizonY - 160);
    ctx.lineTo(740, horizonY - 62);
    ctx.lineTo(940, horizonY - 140);
    ctx.lineTo(width, horizonY - 52);
    ctx.lineTo(width, horizonY);
    ctx.closePath();
    ctx.fill();

    // Near glacier ridges
    ctx.fillStyle = CONFIG.THEME.MOUNTAIN_NEAR;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(90, horizonY - 68);
    ctx.lineTo(250, horizonY - 20);
    ctx.lineTo(430, horizonY - 94);
    ctx.lineTo(660, horizonY - 28);
    ctx.lineTo(860, horizonY - 88);
    ctx.lineTo(width, horizonY - 22);
    ctx.lineTo(width, horizonY);
    ctx.closePath();
    ctx.fill();
  }

  _drawWater(ctx, width, height, horizonY, timeSec) {
    const grad = ctx.createLinearGradient(0, horizonY, 0, height);
    grad.addColorStop(0, CONFIG.THEME.WATER_TOP);
    grad.addColorStop(1, CONFIG.THEME.WATER_BOTTOM);
    ctx.fillStyle = grad;
    ctx.fillRect(0, horizonY, width, height - horizonY);

    ctx.strokeStyle = "rgba(148, 210, 235, 0.25)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= width; x += 24) {
      const y = horizonY + Math.sin(x * 0.02 + timeSec * 1.4) * 2;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  _drawSnow(ctx, width, height) {
    ctx.save();
    for (const flake of this._snowflakes) {
      flake.y += flake.speedY * 0.016;
      flake.x += flake.drift * 0.016;
      if (flake.y > height) {
        flake.y = -4;
        flake.x = Math.random() * width;
      }
      if (flake.x < 0) flake.x = width;
      if (flake.x > width) flake.x = 0;

      ctx.fillStyle = `rgba(234, 246, 255, ${flake.alpha})`;
      ctx.beginPath();
      ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
      ctx.fill();
    }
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
