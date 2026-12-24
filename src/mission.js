import { CONFIG } from "./config.js";

/**
 * Level 1 (Calm Fjord) Navigation Mission System.
 */
export class MissionSystem {
  constructor() {
    this.target = {
      x: 970,
      y: 412,
      radius: 34,
      label: "RESEARCH BUOY",
    };
    this.reset();
  }

  reset() {
    this.status = "ACTIVE"; // ACTIVE | COMPLETED | FAILED
    this.progress = 0;
    this.distance = 0;
    this.timeLimit = CONFIG.DIFFICULTY.EASY.targetDurationSec;
    this.completionTime = 0;
    this.totalPoints = 0;
    this.stars = 0;
    this._rewardCalculated = false;
    this._displayProgress = 0;
    this._initialDist = Math.hypot(
      this.target.x - CONFIG.CANVAS.WIDTH * 0.5,
      this.target.y - CONFIG.CANVAS.HEIGHT * 0.78
    );
    this._pulse = 0;
  }

  update(dt, player, elapsed) {
    this._pulse += dt;
    if (!player || this.status !== "ACTIVE") return;

    this.distance = Math.hypot(this.target.x - player.x, this.target.y - player.y);
    const ratio = 1 - this.distance / this._initialDist;
    this.progress = Math.max(0, Math.min(1, ratio));

    if (this.distance <= this.target.radius + CONFIG.PLAYER.RADIUS * 0.55) {
      this.status = "COMPLETED";
      this.progress = 1;
      this.distance = 0;
      this._calculateRewards(elapsed);
    } else if (elapsed >= this.timeLimit) {
      this.status = "FAILED";
      this.completionTime = this.timeLimit;
    }
  }

  _calculateRewards(elapsed) {
    if (this._rewardCalculated) return;
    this._rewardCalculated = true;
    this.completionTime = Math.max(0.1, elapsed);
    const remaining = Math.max(0, this.timeLimit - this.completionTime);
    const basePoints = 500;
    const timeBonus = Math.round(remaining * 15);
    this.totalPoints = basePoints + timeBonus;
    this.stars = this.completionTime <= 20 ? 3 : this.completionTime <= 40 ? 2 : 1;
  }

  getSummary() {
    return {
      missionName: "Calm Fjord",
      destination: "Research Buoy",
      status: this.status,
      completionTime: this.completionTime,
      totalPoints: this.totalPoints,
      stars: this.stars,
    };
  }

  renderTarget(ctx, timeSec) {
    const { x, y, radius, label } = this.target;
    const bob = Math.sin(timeSec * 2.2) * 2.5;
    const pulse = (Math.sin(timeSec * 3.2) + 1) * 0.5;

    ctx.save();
    ctx.translate(x, y + bob);

    // Outer pulsing beacon ring
    ctx.strokeStyle =
      this.status === "COMPLETED"
        ? "rgba(250, 204, 21, 0.75)"
        : `rgba(45, 212, 191, ${0.25 + pulse * 0.45})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 4, radius + pulse * 8, (radius + pulse * 8) * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Buoy base
    ctx.fillStyle = "#1e3a4c";
    ctx.strokeStyle = "#2dd4bf";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 4, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Beacon mast & light
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(0, -18);
    ctx.stroke();

    ctx.fillStyle = this.status === "COMPLETED" ? CONFIG.THEME.ACCENT_GOLD : CONFIG.THEME.ACCENT_TEAL;
    ctx.beginPath();
    ctx.arc(0, -21, 4.5 + pulse * 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Label
    ctx.fillStyle = "#eaf6ff";
    ctx.font = "700 10px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, 0, -32);

    ctx.restore();
  }

  renderPanel(ctx, canvasWidth, elapsed = 0) {
    const panelW = 266;
    const panelH = 98;
    const x = canvasWidth - panelW - 16;
    const y = 16;

    this._displayProgress += (this.progress - this._displayProgress) * 0.16;
    const remaining = Math.max(0, this.timeLimit - elapsed);
    const isCritical = this.status === "ACTIVE" && remaining <= 10;
    const isWarning = this.status === "ACTIVE" && remaining > 10 && remaining <= 20;

    const statusColor =
      this.status === "COMPLETED"
        ? CONFIG.THEME.ACCENT_GOLD
        : this.status === "FAILED" || isCritical
        ? "#f87171"
        : isWarning
        ? CONFIG.THEME.ACCENT_GOLD
        : CONFIG.THEME.ACCENT_TEAL;

    const pulseBorder = isCritical ? 0.45 + Math.sin(this._pulse * 7) * 0.35 : 0.3;

    ctx.save();
    ctx.fillStyle = "rgba(7, 19, 29, 0.8)";
    ctx.strokeStyle =
      this.status === "COMPLETED"
        ? "rgba(250, 204, 21, 0.55)"
        : isCritical
        ? `rgba(248, 113, 113, ${pulseBorder})`
        : isWarning
        ? "rgba(250, 204, 21, 0.45)"
        : `rgba(148, 210, 235, ${pulseBorder})`;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(x, y, panelW, panelH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = statusColor;
    ctx.font = "700 11px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(`MISSION · ${this.status}`, x + 14, y + 20);

    // Remaining time badge
    ctx.textAlign = "right";
    ctx.fillStyle = statusColor;
    ctx.font = "700 11px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(`${remaining.toFixed(1)}s LEFT`, x + panelW - 14, y + 20);

    ctx.textAlign = "left";
    ctx.fillStyle = "#eaf6ff";
    ctx.font = "700 13px 'Segoe UI', system-ui, sans-serif";
    const headline =
      this.status === "COMPLETED"
        ? "1/1 Buoy Reached!"
        : this.status === "FAILED"
        ? "0/1 Time Expired"
        : "0/1 Reach Research Buoy";
    ctx.fillText(headline, x + 14, y + 40);

    // Animated progress bar
    const barX = x + 14;
    const barY = y + 51;
    const barW = panelW - 28;
    ctx.fillStyle = "rgba(148, 210, 235, 0.18)";
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, 7, 4);
    ctx.fill();

    if (this._displayProgress > 0.01) {
      ctx.fillStyle = statusColor;
      ctx.beginPath();
      ctx.roundRect(barX, barY, Math.max(6, barW * this._displayProgress), 7, 4);
      ctx.fill();
    }

    const pct = Math.round(this._displayProgress * 100);
    const distMeters = Math.round(this.distance * 0.4);
    const liveScore =
      this.status === "COMPLETED"
        ? this.totalPoints
        : this.status === "FAILED"
        ? 0
        : Math.round(this.progress * 500);

    ctx.fillStyle = CONFIG.THEME.TEXT_MUTED;
    ctx.font = "11px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(`${pct}% · ${distMeters}m · PTS ${liveScore}`, x + 14, y + 78);

    ctx.restore();
  }
}
