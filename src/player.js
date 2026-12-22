import { CONFIG } from "./config.js";

/**
 * Player expedition boat for Level 1 (Calm Fjord) navigation.
 */
export class PlayerBoat {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = CONFIG.CANVAS.WIDTH * 0.5;
    this.y = CONFIG.CANVAS.HEIGHT * 0.78;
    this.vx = 0;
    this.vy = 0;
    this.angle = 0;
    this.speed = 0;
  }

  update(dt, inputState) {
    const { ACCEL, DRAG, MAX_SPEED, TURN_SPEED, MARGIN_X, WATER_TOP_PAD, WATER_BOTTOM_PAD } =
      CONFIG.PLAYER;

    let ax = 0;
    let ay = 0;
    if (inputState.left) ax -= 1;
    if (inputState.right) ax += 1;
    if (inputState.up) ay -= 1;
    if (inputState.down) ay += 1;

    if (ax !== 0 || ay !== 0) {
      const len = Math.hypot(ax, ay);
      ax = (ax / len) * ACCEL;
      ay = (ay / len) * ACCEL;
    }

    this.vx += ax * dt;
    this.vy += ay * dt;

    // Water drag / deceleration
    const dragFactor = Math.max(0, 1 - DRAG * dt);
    this.vx *= dragFactor;
    this.vy *= dragFactor;

    // Clamp max speed
    this.speed = Math.hypot(this.vx, this.vy);
    if (this.speed > MAX_SPEED) {
      const scale = MAX_SPEED / this.speed;
      this.vx *= scale;
      this.vy *= scale;
      this.speed = MAX_SPEED;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Smooth turning toward movement direction
    if (this.speed > 8) {
      const targetAngle = Math.atan2(this.vy, this.vx);
      let diff = targetAngle - this.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.angle += diff * Math.min(1, TURN_SPEED * dt);
    }

    // Keep boat within playable fjord water boundaries
    const minX = MARGIN_X;
    const maxX = CONFIG.CANVAS.WIDTH - MARGIN_X;
    const horizonY = Math.round(CONFIG.CANVAS.HEIGHT * 0.6);
    const minY = horizonY + WATER_TOP_PAD;
    const maxY = CONFIG.CANVAS.HEIGHT - WATER_BOTTOM_PAD;

    if (this.x < minX) {
      this.x = minX;
      this.vx = 0;
    } else if (this.x > maxX) {
      this.x = maxX;
      this.vx = 0;
    }

    if (this.y < minY) {
      this.y = minY;
      this.vy = 0;
    } else if (this.y > maxY) {
      this.y = maxY;
      this.vy = 0;
    }
  }

  render(ctx, timeSec) {
    const bobY = Math.sin(timeSec * 2.4 + this.x * 0.02) * 2.5;
    const bobTilt = Math.sin(timeSec * 1.8) * 0.03;

    ctx.save();
    ctx.translate(this.x, this.y + bobY);
    ctx.rotate(this.angle + bobTilt);

    // Subtle wake ripples when moving
    if (this.speed > 12) {
      const wakeAlpha = Math.min(0.4, (this.speed / CONFIG.PLAYER.MAX_SPEED) * 0.4);
      ctx.strokeStyle = `rgba(186, 230, 253, ${wakeAlpha})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-22, -6);
      ctx.lineTo(-42 - (this.speed / 25), -14);
      ctx.moveTo(-22, 6);
      ctx.lineTo(-42 - (this.speed / 25), 14);
      ctx.stroke();
    }

    // Boat hull
    ctx.fillStyle = "#e2e8f0";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(28, 0);
    ctx.quadraticCurveTo(14, -14, -22, -11);
    ctx.lineTo(-26, 0);
    ctx.lineTo(-22, 11);
    ctx.quadraticCurveTo(14, 14, 28, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Accent stripe
    ctx.fillStyle = CONFIG.THEME.ACCENT_TEAL;
    ctx.fillRect(-16, -3, 28, 6);

    // Expedition cabin
    ctx.fillStyle = "#1e3a4c";
    ctx.beginPath();
    ctx.roundRect(-12, -7, 18, 14, 3);
    ctx.fill();

    // Warm cabin window glow
    ctx.fillStyle = CONFIG.THEME.ACCENT_GOLD;
    ctx.fillRect(0, -4, 4, 8);

    ctx.restore();
  }
}
