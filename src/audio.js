/**
 * Lightweight Web Audio API sound manager for UI feedback.
 */
export class SoundManager {
  constructor() {
    this.enabled = localStorage.getItem("fjord_sound_enabled") !== "false";
    const savedVol = parseFloat(localStorage.getItem("fjord_sound_volume"));
    this.volume = Number.isFinite(savedVol) ? Math.min(1, Math.max(0, savedVol)) : 0.7;
    this._ctx = null;
  }

  _ensureContext() {
    if (!this.enabled) return null;
    if (!this._ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this._ctx = new AudioCtx();
      }
    }
    if (this._ctx && this._ctx.state === "suspended") {
      this._ctx.resume().catch(() => {});
    }
    return this._ctx;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    localStorage.setItem("fjord_sound_enabled", String(this.enabled));
  }

  setVolume(volume) {
    this.volume = Math.min(1, Math.max(0, Number(volume)));
    localStorage.setItem("fjord_sound_volume", String(this.volume));
  }

  playClick() {
    const ctx = this._ensureContext();
    if (!ctx || this.volume <= 0) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(320, ctx.currentTime + 0.06);
    gain.gain.setValueAtTime(0.12 * this.volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.07);
  }

  playStart() {
    const ctx = this._ensureContext();
    if (!ctx || this.volume <= 0) return;
    const now = ctx.currentTime;
    [392, 523.25, 659.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      gain.gain.setValueAtTime(0.1 * this.volume, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.24);
    });
  }
}
