import { CONFIG } from "./config.js";

const WEATHER_CYCLE = [
  { condition: "CLEAR", label: "CLEAR SKIES", duration: 10, snowfall: 0, wind: 0.2, fog: 0.1 },
  { condition: "LIGHT", label: "LIGHT SNOW", duration: 12, snowfall: 0.42, wind: 0.48, fog: 0.16 },
  { condition: "HEAVY", label: "HEAVY SNOW", duration: 11, snowfall: 1, wind: 0.85, fog: 0.28 },
];
const WEATHER_TRANSITION_SEC = 3;
const WEATHER_PARTICLE_COUNT = 140;

/**
 * Level 1 (Calm Fjord) visual environment:
 * snow-covered mountains, frozen fjord water, ice formations, and atmospheric effects.
 */
export class FjordEnvironment {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.horizonY = Math.round(height * 0.6);

    this._snowflakes = Array.from({ length: WEATHER_PARTICLE_COUNT }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.9 + Math.random() * 2.1,
      speedY: 12 + Math.random() * 22,
      drift: (Math.random() - 0.5) * 14,
      alpha: 0.2 + Math.random() * 0.55,
    }));
    this._weatherIndex = 0;
    this._nextWeatherIndex = null;
    this._weatherElapsed = 0;
    this._transitionElapsed = 0;
    this._weatherClock = 0;
    this.weather = { ...WEATHER_CYCLE[0], windX: 0, windSpeed: 0 };

    this._icebergs = [
      { x: 180, y: this.horizonY + 85, scale: 0.85, speed: 4, radius: 34 },
      { x: 860, y: this.horizonY + 125, scale: 1.0, speed: -3, radius: 40 },
    ];
    this._obstacleCache = this._icebergs.map((b) => ({
      x: b.x,
      y: b.y,
      radius: b.radius,
      scale: b.scale,
    }));
    this.weatherState = "CALM";
    this.fogDensity = 0.05;
    this.windForce = 0;
    this.snowIntensity = 0.8;
    this._lightningAlpha = 0;
    this._lightningTimer = 7;
  }

  updateWeather(dt, level, elapsed) {
    const lvlId = level ? level.id : 1;
    const wave = (Math.sin(elapsed * 0.16 + lvlId) + 1) * 0.5;
    let targetFog = 0.04;
    let targetWind = 6;
    let targetSnow = 0.7;

    if (lvlId === 1) {
      this.weatherState = wave > 0.65 ? "LIGHT SNOW" : "CALM";
      targetFog = wave > 0.65 ? 0.12 : 0.04;
      targetWind = wave > 0.65 ? 10 : 4;
      targetSnow = wave > 0.65 ? 1.0 : 0.65;
    } else if (lvlId === 2) {
      this.weatherState = wave > 0.6 ? "DENSE FOG" : "SNOWFALL";
      targetFog = wave > 0.6 ? 0.28 : 0.14;
      targetWind = wave > 0.6 ? 18 : 12;
      targetSnow = 1.25;
    } else {
      this.weatherState = wave > 0.45 ? "ARCTIC STORM" : "DENSE FOG";
      targetFog = wave > 0.45 ? 0.34 : 0.26;
      targetWind = wave > 0.45 ? 28 : 18;
      targetSnow = wave > 0.45 ? 1.7 : 1.3;
    }

    this.fogDensity += (targetFog - this.fogDensity) * Math.min(1, 0.8 * dt);
    this.windForce += (targetWind - this.windForce) * Math.min(1, 0.8 * dt);
    this.snowIntensity += (targetSnow - this.snowIntensity) * Math.min(1, 0.8 * dt);

    if (this.weatherState === "ARCTIC STORM") {
      this._lightningTimer -= dt;
      if (this._lightningTimer <= 0) {
        this._lightningAlpha = 0.9;
        this._lightningTimer = 5 + Math.random() * 6;
      }
    }
    if (this._lightningAlpha > 0) {
      this._lightningAlpha = Math.max(0, this._lightningAlpha - dt * 3.2);
    }
  }

  getWindForce() {
    return this.windForce;
  }

  /**
   * Returns active solid iceberg obstacles with world positions and radii.
   */
  getObstacles(timeSec) {
    for (let i = 0; i < this._icebergs.length; i++) {
      const berg = this._icebergs[i];
      const x = ((berg.x + timeSec * berg.speed) % (this.width + 180)) - 90;
      const wave = this.getWaveSample(x, berg.y, timeSec);
      const out = this._obstacleCache[i];
      out.x = x;
      out.y = berg.y + wave.height * 0.45 - 10;
    }
    return this._obstacleCache;
  }

  update(dt) {
    this._weatherClock += dt;
    this._weatherElapsed += dt;

    const current = WEATHER_CYCLE[this._weatherIndex];
    if (this._nextWeatherIndex === null && this._weatherElapsed >= current.duration) {
      this._nextWeatherIndex = (this._weatherIndex + 1) % WEATHER_CYCLE.length;
      this._transitionElapsed = 0;
    }

    let snowfall = current.snowfall;
    let wind = current.wind;
    let fog = current.fog;
    if (this._nextWeatherIndex !== null) {
      this._transitionElapsed += dt;
      const next = WEATHER_CYCLE[this._nextWeatherIndex];
      const progress = Math.min(1, this._transitionElapsed / WEATHER_TRANSITION_SEC);
      const blend = progress * progress * (3 - 2 * progress);
      snowfall += (next.snowfall - snowfall) * blend;
      wind += (next.wind - wind) * blend;
      fog += (next.fog - fog) * blend;

      if (progress >= 1) {
        this._weatherIndex = this._nextWeatherIndex;
        this._nextWeatherIndex = null;
        this._weatherElapsed = 0;
        this._transitionElapsed = 0;
      }
    }

    const direction = Math.sin(this._weatherClock * 0.19);
    const displayedIndex =
      this._nextWeatherIndex !== null &&
      this._transitionElapsed >= WEATHER_TRANSITION_SEC * 0.5
        ? this._nextWeatherIndex
        : this._weatherIndex;
    const displayedWeather = WEATHER_CYCLE[displayedIndex];
    this.weather = {
      condition: displayedWeather.condition,
      label: displayedWeather.label,
      snowfall,
      fog,
      windX: direction * wind,
      windSpeed: Math.round(6 + wind * 24),
    };

    const fallScale = 0.45 + snowfall * 0.75;
    for (const flake of this._snowflakes) {
      flake.y += flake.speedY * fallScale * dt;
      flake.x += (flake.drift + this.weather.windX * 72) * dt;
      if (flake.y > this.height + 4) {
        flake.y = -4;
        flake.x = Math.random() * this.width;
      }
      if (flake.x < 0) flake.x = this.width;
      if (flake.x > this.width) flake.x = 0;
    }
  }

  getWindForce() {
    return this.weather.windX * 10;
  }

  /**
   * Returns local wave height (px) and horizontal slope at (x, y, timeSec).
   */
  getWaveSample(x, y, timeSec) {
    const primary = Math.sin(x * 0.014 + timeSec * 1.65 + y * 0.004);
    const secondary = Math.cos(x * 0.025 - timeSec * 1.15) * 0.45;
    const height = (primary + secondary) * CONFIG.WATER.WAVE_AMP_Y;
    const slopeX =
      Math.cos(x * 0.014 + timeSec * 1.65 + y * 0.004) * 0.014 -
      Math.sin(x * 0.025 - timeSec * 1.15) * 0.025 * 0.45;
    return { height, slopeX };
  }

  render(ctx, timeSec) {
    const { width, height, horizonY } = this;

    this._drawSky(ctx, width, horizonY);
    this._drawAurora(ctx, width, horizonY, timeSec);
    this._drawMountains(ctx, width, horizonY);
    this._drawHorizonMist(ctx, width, horizonY);
    this._drawWater(ctx, width, height, horizonY, timeSec);
    this._drawIceFormations(ctx, width, horizonY, timeSec);
    this._drawSnow(ctx);
    this._drawWeatherFog(ctx, width, height, horizonY, timeSec);
  }

  _drawSky(ctx, width, horizonY) {
    const grad = ctx.createLinearGradient(0, 0, 0, horizonY);
    grad.addColorStop(0, CONFIG.THEME.SKY_TOP);
    grad.addColorStop(0.65, CONFIG.THEME.SKY_BOTTOM);
    grad.addColorStop(1, "#1b4965");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, horizonY);

    // Soft arctic moon glow
    const moonX = width * 0.78;
    const moonY = horizonY * 0.28;
    const glow = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 110);
    glow.addColorStop(0, "rgba(234, 246, 255, 0.32)");
    glow.addColorStop(0.5, "rgba(148, 210, 235, 0.1)");
    glow.addColorStop(1, "rgba(148, 210, 235, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(moonX - 110, moonY - 110, 220, 220);

    ctx.fillStyle = "rgba(234, 246, 255, 0.85)";
    ctx.beginPath();
    ctx.arc(moonX, moonY, 18, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawAurora(ctx, width, horizonY, t) {
    ctx.save();
    // Secondary upper aurora ribbon
    const upperGrad = ctx.createLinearGradient(0, 10, width, horizonY * 0.6);
    upperGrad.addColorStop(0, "rgba(56, 189, 248, 0)");
    upperGrad.addColorStop(0.4, "rgba(167, 139, 250, 0.08)");
    upperGrad.addColorStop(0.75, "rgba(45, 212, 191, 0.1)");
    upperGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
    ctx.fillStyle = upperGrad;
    ctx.beginPath();
    ctx.moveTo(0, horizonY * 0.42);
    for (let x = 0; x <= width; x += 40) {
      const y =
        horizonY * 0.22 +
        Math.sin(x * 0.005 - t * 0.4) * 22 +
        Math.cos(x * 0.009 + t * 0.3) * 12;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width, horizonY * 0.58);
    ctx.lineTo(0, horizonY * 0.58);
    ctx.closePath();
    ctx.fill();

    // Primary aurora ribbon
    const grad = ctx.createLinearGradient(0, 20, width, horizonY * 0.75);
    grad.addColorStop(0, "rgba(45, 212, 191, 0)");
    grad.addColorStop(0.3, "rgba(45, 212, 191, 0.15)");
    grad.addColorStop(0.65, "rgba(56, 189, 248, 0.13)");
    grad.addColorStop(1, "rgba(45, 212, 191, 0)");
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.moveTo(0, horizonY * 0.52);
    for (let x = 0; x <= width; x += 36) {
      const y =
        horizonY * 0.32 +
        Math.sin(x * 0.006 + t * 0.55) * 26 +
        Math.cos(x * 0.011 - t * 0.35) * 14;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width, horizonY * 0.68);
    ctx.lineTo(0, horizonY * 0.68);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawMountains(ctx, width, horizonY) {
    // Far snow-capped peaks
    const farPeaks = [
      [0, horizonY],
      [130, horizonY - 135],
      [270, horizonY - 58],
      [440, horizonY - 165],
      [620, horizonY - 72],
      [810, horizonY - 150],
      [980, horizonY - 68],
      [width, horizonY - 95],
      [width, horizonY],
    ];
    this._fillPolygon(ctx, farPeaks, CONFIG.THEME.MOUNTAIN_FAR);

    // Snow caps on far peaks
    const farCaps = [
      [[130, horizonY - 135], [172, horizonY - 102], [138, horizonY - 96], [96, horizonY - 100]],
      [[440, horizonY - 165], [492, horizonY - 122], [446, horizonY - 115], [396, horizonY - 122]],
      [[810, horizonY - 150], [858, horizonY - 112], [812, horizonY - 106], [766, horizonY - 112]],
    ];
    for (const cap of farCaps) {
      this._fillPolygon(ctx, cap, "rgba(226, 244, 255, 0.35)");
    }

    // Near glacier ridges
    const nearPeaks = [
      [0, horizonY],
      [95, horizonY - 78],
      [230, horizonY - 26],
      [390, horizonY - 104],
      [560, horizonY - 34],
      [730, horizonY - 96],
      [910, horizonY - 30],
      [width, horizonY - 64],
      [width, horizonY],
    ];
    this._fillPolygon(ctx, nearPeaks, CONFIG.THEME.MOUNTAIN_NEAR);

    // Snow highlights on near ridges
    const nearCaps = [
      [[95, horizonY - 78], [130, horizonY - 52], [92, horizonY - 50], [64, horizonY - 54]],
      [[390, horizonY - 104], [435, horizonY - 70], [392, horizonY - 66], [350, horizonY - 72]],
      [[730, horizonY - 96], [772, horizonY - 64], [730, horizonY - 60], [690, horizonY - 66]],
    ];
    for (const cap of nearCaps) {
      this._fillPolygon(ctx, cap, "rgba(234, 246, 255, 0.5)");
    }
  }

  _drawHorizonMist(ctx, width, horizonY) {
    const mist = ctx.createLinearGradient(0, horizonY - 36, 0, horizonY + 18);
    mist.addColorStop(0, "rgba(186, 230, 253, 0)");
    mist.addColorStop(0.6, "rgba(186, 230, 253, 0.14)");
    mist.addColorStop(1, "rgba(186, 230, 253, 0)");
    ctx.fillStyle = mist;
    ctx.fillRect(0, horizonY - 36, width, 54);
  }

  _drawWater(ctx, width, height, horizonY, timeSec) {
    const grad = ctx.createLinearGradient(0, horizonY, 0, height);
    grad.addColorStop(0, CONFIG.THEME.WATER_TOP);
    grad.addColorStop(0.55, "#082030");
    grad.addColorStop(1, CONFIG.THEME.WATER_BOTTOM);
    ctx.fillStyle = grad;
    ctx.fillRect(0, horizonY, width, height - horizonY);

    // Moon reflection shimmer on frozen water
    const moonX = width * 0.78;
    ctx.save();
    for (let i = 0; i < 8; i++) {
      const y = horizonY + 16 + i * 24;
      const w = 36 - i * 2.5 + Math.sin(timeSec * 1.6 + i) * 6;
      ctx.fillStyle = `rgba(224, 242, 254, ${0.14 - i * 0.012})`;
      ctx.fillRect(moonX - w / 2, y, w, 3);
    }
    ctx.restore();

    // Gentle calm fjord ripples
    ctx.strokeStyle = "rgba(148, 210, 235, 0.22)";
    ctx.lineWidth = 1.5;
    for (let row = 0; row < 3; row++) {
      const baseY = horizonY + row * 14;
      ctx.beginPath();
      for (let x = 0; x <= width; x += 28) {
        const y = baseY + Math.sin(x * 0.018 + timeSec * 1.2 + row) * 2;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Smooth animated water currents
    ctx.save();
    ctx.strokeStyle = "rgba(125, 211, 252, 0.14)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const y = horizonY + 46 + i * 34;
      const offset = ((timeSec * (26 + i * 4) + i * 190) % (width + 220)) - 110;
      ctx.beginPath();
      ctx.moveTo(offset, y);
      ctx.quadraticCurveTo(offset + 45, y + Math.sin(timeSec + i) * 4, offset + 90, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawIceFormations(ctx, width, horizonY, timeSec) {
    for (const berg of this.getObstacles(timeSec)) {
      const { x, y, scale: s } = berg;

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, s);

      // Iceberg body
      this._fillPolygon(
        ctx,
        [
          [-48, 8],
          [-26, -24],
          [-4, -36],
          [22, -18],
          [46, 8],
        ],
        "rgba(186, 230, 253, 0.45)"
      );
      // Shaded facet
      this._fillPolygon(
        ctx,
        [
          [-4, -36],
          [22, -18],
          [46, 8],
          [4, 8],
        ],
        "rgba(125, 211, 252, 0.28)"
      );
      ctx.restore();
    }
  }

  _drawSnow(ctx) {
    ctx.save();
    for (const flake of this._snowflakes) {
      const alpha = flake.alpha * this.weather.snowfall;
      if (alpha < 0.025) continue;

      ctx.fillStyle = `rgba(234, 246, 255, ${alpha})`;
      if (this.weather.snowfall > 0.72 && flake.r > 2) {
        ctx.strokeStyle = `rgba(234, 246, 255, ${alpha * 0.7})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(flake.x, flake.y);
        ctx.lineTo(flake.x - this.weather.windX * 3, flake.y - 5);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  _drawWeatherFog(ctx, width, height, horizonY, timeSec) {
    const { fog, windX } = this.weather;
    if (fog <= 0) return;

    const mist = ctx.createLinearGradient(0, horizonY - 75, 0, height);
    mist.addColorStop(0, "rgba(186, 230, 253, 0)");
    mist.addColorStop(0.35, `rgba(186, 230, 253, ${fog * 0.34})`);
    mist.addColorStop(1, `rgba(186, 230, 253, ${fog * 0.12})`);
    ctx.fillStyle = mist;
    ctx.fillRect(0, horizonY - 75, width, height - horizonY + 75);

    ctx.save();
    ctx.globalAlpha = fog * 0.16;
    for (let i = 0; i < 3; i++) {
      const offset =
        ((timeSec * (10 + Math.abs(windX) * 24) + i * 390) % (width + 300)) - 150;
      const wisp = ctx.createLinearGradient(offset, 0, offset + 260, 0);
      wisp.addColorStop(0, "rgba(220, 242, 255, 0)");
      wisp.addColorStop(0.5, "rgba(220, 242, 255, 0.8)");
      wisp.addColorStop(1, "rgba(220, 242, 255, 0)");
      ctx.fillStyle = wisp;
      ctx.fillRect(offset, horizonY - 22 + i * 18, 260, 9);
    }
    ctx.restore();
  }

  _fillPolygon(ctx, points, fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i][0], points[i][1]);
    }
    ctx.closePath();
    ctx.fill();
  }
}
