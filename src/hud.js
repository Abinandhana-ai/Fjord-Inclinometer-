import { CONFIG } from "./config.js";

const CARDINALS = ["E", "SE", "S", "SW", "W", "NW", "N", "NE"];

/**
 * Renders the Level 1 Navigation HUD (compass, speed, heading, and status)
 * in the top-left sky region without obstructing the boat or fjord scenery.
 */
export class NavigationHUD {
  constructor() {
    this._displaySpeed = 0;
    this._displayAngle = 0;
  }

  render(ctx, state, inputState, weather) {
    const player = state.player;
    if (!player) return;

    // Smoothly interpolate displayed speed & compass angle
    this._displaySpeed += (player.speed - this._displaySpeed) * 0.18;

    let angleDiff = player.angle - this._displayAngle;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
    this._displayAngle += angleDiff * 0.18;

    const knots = (this._displaySpeed / 12).toFixed(1);
    const speedRatio = Math.min(1, this._displaySpeed / CONFIG.PLAYER.MAX_SPEED);

    // Convert canvas angle (0 = East) to compass bearing (0 = North, 90 = East)
    const degFromEast = ((this._displayAngle * 180) / Math.PI + 360) % 360;
    const compassDeg = Math.round((degFromEast + 90) % 360);
    const cardinalIdx = Math.round(degFromEast / 45) % 8;
    const cardinal = CARDINALS[cardinalIdx];

    const isSteering = inputState.left || inputState.right || inputState.up || inputState.down;
    const navStatus =
      player.collisionFlash > 0.15
        ? "ICE CONTACT"
        : isSteering
        ? "STEERING"
        : this._displaySpeed > 14
        ? "DRIFTING"
        : "HOLDING";

    ctx.save();

    // Compact glassmorphic panel in top-left sky
    ctx.fillStyle = "rgba(7, 19, 29, 0.78)";
    ctx.strokeStyle = "rgba(148, 210, 235, 0.3)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(16, 16, 258, 90, 10);
    ctx.fill();
    ctx.stroke();

    // Compass rose
    const cx = 56;
    const cy = 61;
    const r = 26;

    ctx.strokeStyle = "rgba(148, 210, 235, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Cardinal N marker
    ctx.fillStyle = CONFIG.THEME.ACCENT_TEAL;
    ctx.font = "700 9px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("N", cx, cy - r + 10);

    // Rotating compass needle
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this._displayAngle);
    // Needle tip (forward)
    ctx.fillStyle = CONFIG.THEME.ACCENT_GOLD;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-4, -4.5);
    ctx.lineTo(-4, 4.5);
    ctx.closePath();
    ctx.fill();
    // Needle tail
    ctx.fillStyle = "rgba(148, 210, 235, 0.45)";
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(-4, -3);
    ctx.lineTo(-4, 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Telemetry text
    ctx.textAlign = "left";
    ctx.fillStyle =
      navStatus === "ICE CONTACT"
        ? "#f87171"
        : navStatus === "STEERING"
        ? CONFIG.THEME.ACCENT_GOLD
        : CONFIG.THEME.ACCENT_TEAL;
    ctx.font = "700 11px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(`NAV · ${navStatus}`, 96, 35);

    ctx.fillStyle = "#eaf6ff";
    ctx.font = "700 14px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(`${knots} kt`, 96, 56);

    ctx.fillStyle = CONFIG.THEME.TEXT_MUTED;
    ctx.font = "600 12px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(`HDG ${String(compassDeg).padStart(3, "0")}° ${cardinal}`, 162, 56);

    // Animated speed bar
    ctx.fillStyle = "rgba(148, 210, 235, 0.18)";
    ctx.beginPath();
    ctx.roundRect(96, 68, 160, 7, 4);
    ctx.fill();

    if (speedRatio > 0.01) {
      const barGrad = ctx.createLinearGradient(96, 0, 256, 0);
      barGrad.addColorStop(0, CONFIG.THEME.ACCENT_TEAL);
      barGrad.addColorStop(1, CONFIG.THEME.ACCENT_GOLD);
      ctx.fillStyle = barGrad;
      ctx.beginPath();
      ctx.roundRect(96, 68, Math.max(6, 160 * speedRatio), 7, 4);
      ctx.fill();
    }

    const levelName = state.level ? state.level.name.toUpperCase() : "CALM FJORD";
    const stab = Math.round(player.stability ?? 100);
    const stabColor =
      stab >= 65 ? CONFIG.THEME.ACCENT_TEAL : stab >= 35 ? CONFIG.THEME.ACCENT_GOLD : "#f87171";
    const stabLabel = stab >= 65 ? "STABLE" : stab >= 35 ? "WARNING" : "CRITICAL";
    const wx = state.weather || "CALM";

    ctx.fillStyle = stabColor;
    ctx.font = "700 11px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(`${levelName} · STAB ${stab}% · ${wx}`, 96, 92);

    ctx.restore();

    this._renderWeather(ctx, weather);
  }

  _renderWeather(ctx, weather) {
    if (!weather) return;

    const x = 16;
    const y = 116;
    ctx.save();
    ctx.fillStyle = "rgba(7, 19, 29, 0.78)";
    ctx.strokeStyle = "rgba(148, 210, 235, 0.3)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, 242, 46, 9);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = CONFIG.THEME.TEXT_MUTED;
    ctx.font = "700 9px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("ARCTIC WEATHER", x + 12, y + 15);

    ctx.fillStyle =
      weather.condition === "HEAVY"
        ? "#eaf6ff"
        : weather.condition === "LIGHT"
        ? "#7dd3fc"
        : CONFIG.THEME.ACCENT_TEAL;
    ctx.font = "700 11px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(weather.label, x + 12, y + 34);

    ctx.strokeStyle = "rgba(148, 210, 235, 0.72)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + 137, y + 30);
    ctx.lineTo(x + 153, y + 30);
    ctx.moveTo(x + 148, y + 25);
    ctx.lineTo(x + 153, y + 30);
    ctx.lineTo(x + 148, y + 35);
    ctx.stroke();

    ctx.fillStyle = "#eaf6ff";
    ctx.font = "600 10px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(`${weather.windSpeed} km/h`, x + 160, y + 34);
    ctx.restore();
  }
}
