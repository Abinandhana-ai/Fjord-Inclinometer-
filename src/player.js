import { CONFIG } from "./config.js";

/**
 * Player expedition boat for Level 1 (Calm Fjord) navigation with water physics.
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
    this._ripples = [];
    this._rippleTimer = 0;
    this._particles = [];
    this._waveHeave = 0;
    this._waveTilt = 0;
    this.collisionFlash = 0;
    this._collisionCooldown = 0;
    this.shakeIntensity = 0;
    this.stability = 100;
    this.tiltDeg = 0;
    this.ballastOffset = 0;
    this.dampenerCooldown = 0;
  }

  dampen() {
    if (this.dampenerCooldown > 0) return false;
    this.tiltDeg *= 0.28;
    this.stability = Math.min(100, this.stability + 18);
    this.dampenerCooldown = CONFIG.DIFFICULTY.EASY.dampenerCooldownSec;
    return true;
  }

  update(dt, inputState, timeSec = 0, env = null, level = null) {
    const { ACCEL, DRAG, MAX_SPEED, TURN_SPEED, MARGIN_X, WATER_TOP_PAD, WATER_BOTTOM_PAD } =
      CONFIG.PLAYER;
    const { CURRENT_X, CURRENT_Y } = CONFIG.WATER;
    const currentScale = (level && level.currentScale) || 1;
    const waveScale = (level && level.waveScale) || 1;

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

    // Apply player thrust + subtle fjord current force + wave-slope interaction
    const currentWave = Math.sin(timeSec * 0.7 + this.y * 0.01) * 0.35 + 0.85;
    const waveSample = env
      ? env.getWaveSample(this.x, this.y, timeSec)
      : {
          height: Math.sin(timeSec * 2.4 + this.x * 0.018) * CONFIG.WATER.WAVE_AMP_Y,
          slopeX: 0,
        };

    this._waveHeave += (waveSample.height - this._waveHeave) * Math.min(1, 8 * dt);
    const targetTilt = waveSample.slopeX * 2.4 + Math.sin(timeSec * 1.8 + this.y * 0.01) * CONFIG.WATER.WAVE_TILT_AMP;
    this._waveTilt += (targetTilt - this._waveTilt) * Math.min(1, 8 * dt);

    const windForce = env && typeof env.getWindForce === "function" ? env.getWindForce() : 0;
    this.vx += (ax + CURRENT_X * currentScale * currentWave + waveSample.slopeX * 140 * waveScale + windForce) * dt;
    this.vy += (ay + CURRENT_Y * currentScale * Math.cos(timeSec * 0.5)) * dt;

    // Realistic water drag / drifting when controls are released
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
    let turnRate = 0;
    if (this.speed > 10) {
      const targetAngle = Math.atan2(this.vy, this.vx);
      let diff = targetAngle - this.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const step = diff * Math.min(1, TURN_SPEED * dt);
      this.angle += step;
      turnRate = Math.abs(diff);
    }

    // Load stability & inclinometer tilt response to turning, waves, and currents
    const targetTiltDeg = Math.max(
      -26,
      Math.min(26, (turnRate * 8 + waveSample.slopeX * 140 * waveScale) * (this.vx >= 0 ? 1 : -1))
    );
    this.tiltDeg += (targetTiltDeg - this.tiltDeg) * Math.min(1, 6 * dt);

    const loadStress =
      turnRate * 14 +
      Math.abs(waveSample.slopeX) * 280 * waveScale +
      (this.collisionFlash > 0.2 ? 32 : 0);
    const targetStability = Math.max(15, Math.min(100, 100 - loadStress));
    this.stability += (targetStability - this.stability) * Math.min(1, 3.2 * dt);

    // Spawn wake ripples when moving
    this._rippleTimer -= dt;
    if (this.speed > 22 && this._rippleTimer <= 0) {
      const sternX = this.x - Math.cos(this.angle) * 22;
      const sternY = this.y - Math.sin(this.angle) * 22;
      this._ripples.push({ x: sternX, y: sternY, r: 4, alpha: 0.35 });
      this._rippleTimer = 0.14;
    }

    for (let i = this._ripples.length - 1; i >= 0; i--) {
      const rip = this._ripples[i];
      rip.r += 24 * dt;
      rip.alpha -= 0.42 * dt;
      if (rip.alpha <= 0) {
        this._ripples.splice(i, 1);
      }
    }

    // Subtle bow spray when accelerating
    if ((ax !== 0 || ay !== 0) && this.speed > 40 && this._particles.length < 24 && Math.random() < 0.35) {
      const bowX = this.x + Math.cos(this.angle) * 24;
      const bowY = this.y + Math.sin(this.angle) * 24;
      this._particles.push({
        x: bowX,
        y: bowY,
        vx: -this.vx * 0.25 + (Math.random() - 0.5) * 30,
        vy: -this.vy * 0.25 + (Math.random() - 0.5) * 30,
        r: 1.5 + Math.random() * 1.5,
        alpha: 0.65,
        color: "224, 242, 254",
      });
    }

    for (let i = this._particles.length - 1; i >= 0; i--) {
      const p = this._particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha -= 1.4 * dt;
      if (p.alpha <= 0) {
        this._particles.splice(i, 1);
      }
    }

    if (this.collisionFlash > 0) {
      this.collisionFlash = Math.max(0, this.collisionFlash - dt * 2.2);
    }
    if (this._collisionCooldown > 0) {
      this._collisionCooldown = Math.max(0, this._collisionCooldown - dt);
    }
    if (this.shakeIntensity > 0) {
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 3.5);
    }
    if (this.dampenerCooldown > 0) {
      this.dampenerCooldown = Math.max(0, this.dampenerCooldown - dt);
    }
    const targetBallast = (inputState.right ? 1 : 0) - (inputState.left ? 1 : 0);
    this.ballastOffset += (targetBallast * 9 - this.ballastOffset) * Math.min(1, 8 * dt);

    // Solid iceberg collision detection & smooth resolution
    if (env && typeof env.getObstacles === "function") {
      const boatRadius = CONFIG.PLAYER.RADIUS;
      for (const obs of env.getObstacles(timeSec)) {
        const dx = this.x - obs.x;
        const dy = this.y - obs.y;
        const dist = Math.hypot(dx, dy);
        const minDist = boatRadius + obs.radius;
        if (dist < minDist && dist > 0.001) {
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = minDist - dist;
          this.x += nx * overlap;
          this.y += ny * overlap;

          const vn = this.vx * nx + this.vy * ny;
          if (vn < 0) {
            this.vx -= 1.35 * vn * nx;
            this.vy -= 1.35 * vn * ny;
            if (this._collisionCooldown <= 0) {
              this._collisionCooldown = 0.65;
              this.collisionFlash = 1;
              this.shakeIntensity = 1;
              this.stability = Math.max(15, this.stability - 22);
              this.tiltDeg = Math.max(-26, Math.min(26, this.tiltDeg + (nx >= 0 ? -10 : 10)));
              const contactX = this.x - nx * boatRadius;
              const contactY = this.y - ny * boatRadius;
              this._ripples.push({ x: contactX, y: contactY, r: 8, alpha: 0.65 });
              for (let k = 0; k < 6 && this._particles.length < 24; k++) {
                this._particles.push({
                  x: contactX,
                  y: contactY,
                  vx: nx * (35 + Math.random() * 45) + (Math.random() - 0.5) * 40,
                  vy: ny * (35 + Math.random() * 45) + (Math.random() - 0.5) * 40,
                  r: 2 + Math.random() * 2,
                  alpha: 0.9,
                  color: "186, 230, 253",
                });
              }
            }
          }
        }
      }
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
    // Render expanding water ripples & splash/ice particles
    ctx.save();
    for (const rip of this._ripples) {
      ctx.strokeStyle = `rgba(186, 230, 253, ${rip.alpha})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(rip.x, rip.y, rip.r * 1.3, rip.r * 0.65, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const p of this._particles) {
      ctx.fillStyle = `rgba(${p.color}, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    const bobY = this._waveHeave;
    const bobTilt = this._waveTilt;

    ctx.save();
    ctx.translate(this.x, this.y + bobY);
    ctx.rotate(this.angle + bobTilt);

    // Bow wake lines when moving
    if (this.speed > 14) {
      const wakeAlpha = Math.min(0.45, (this.speed / CONFIG.PLAYER.MAX_SPEED) * 0.45);
      ctx.strokeStyle = `rgba(186, 230, 253, ${wakeAlpha})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-22, -6);
      ctx.lineTo(-42 - this.speed / 22, -15);
      ctx.moveTo(-22, 6);
      ctx.lineTo(-42 - this.speed / 22, 15);
      ctx.stroke();
    }

    // Boat hull
    ctx.fillStyle = this.collisionFlash > 0.1 ? "#fecaca" : "#e2e8f0";
    ctx.strokeStyle = this.collisionFlash > 0.1 ? "#f87171" : "#0f172a";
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

    // Animated ballast sled on deck
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(-6, this.ballastOffset - 2.5, 6, 5);

    // Subtle forward navigation light cone
    const lightGrad = ctx.createLinearGradient(24, 0, 76, 0);
    lightGrad.addColorStop(0, "rgba(254, 240, 138, 0.22)");
    lightGrad.addColorStop(1, "rgba(254, 240, 138, 0)");
    ctx.fillStyle = lightGrad;
    ctx.beginPath();
    ctx.moveTo(24, -3);
    ctx.lineTo(76, -16);
    ctx.lineTo(76, 16);
    ctx.lineTo(24, 3);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }
}
