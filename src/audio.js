/**
 * Procedural Web Audio API sound manager for G1073: Fjord Inclinometer.
 * Generates original Arctic wind, moonlit fjord ambience, boat wake, and mission SFX.
 */
export class SoundManager {
  constructor() {
    this.enabled = localStorage.getItem("fjord_sound_enabled") !== "false";
    const savedVol = parseFloat(localStorage.getItem("fjord_sound_volume"));
    this.volume = Number.isFinite(savedVol) ? Math.min(1, Math.max(0, savedVol)) : 0.7;

    this._ctx = null;
    this._masterGain = null;
    this._ambientActive = false;
    this._ambientNodes = [];
    this._wakeGain = null;
    this._steerGain = null;
    this._lastCollisionMs = 0;
  }

  _ensureContext() {
    if (!this._ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this._ctx = new AudioCtx();
      this._masterGain = this._ctx.createGain();
      this._masterGain.gain.value = this.enabled ? this.volume : 0;
      this._masterGain.connect(this._ctx.destination);
    }
    if (this._ctx.state === "suspended") {
      this._ctx.resume().catch(() => {});
    }
    return this._ctx;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    localStorage.setItem("fjord_sound_enabled", String(this.enabled));
    if (this._ctx && this._masterGain) {
      const now = this._ctx.currentTime;
      this._masterGain.gain.cancelScheduledValues(now);
      this._masterGain.gain.setTargetAtTime(this.enabled ? this.volume : 0, now, 0.08);
    }
  }

  setVolume(volume) {
    this.volume = Math.min(1, Math.max(0, Number(volume)));
    localStorage.setItem("fjord_sound_volume", String(this.volume));
    if (this._ctx && this._masterGain && this.enabled) {
      const now = this._ctx.currentTime;
      this._masterGain.gain.cancelScheduledValues(now);
      this._masterGain.gain.setTargetAtTime(this.volume, now, 0.06);
    }
  }

  _createNoiseBuffer(ctx, seconds = 2) {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  startAmbient() {
    const ctx = this._ensureContext();
    if (!ctx || this._ambientActive) return;
    this._ambientActive = true;

    const now = ctx.currentTime;
    const ambientBus = ctx.createGain();
    ambientBus.gain.setValueAtTime(0.0001, now);
    ambientBus.gain.linearRampToValueAtTime(1, now + 0.8);
    ambientBus.connect(this._masterGain);

    // 1. Arctic wind (bandpass-filtered noise)
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this._createNoiseBuffer(ctx, 3);
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 380;
    windFilter.Q.value = 1.4;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.08;
    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(ambientBus);
    windSrc.start();

    // 2. Moonlit fjord subtle harmonic drone
    const droneOsc = ctx.createOscillator();
    droneOsc.type = "sine";
    droneOsc.frequency.value = 110;
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.025;
    droneOsc.connect(droneGain);
    droneGain.connect(ambientBus);
    droneOsc.start();

    // 3. Boat wake water loop (modulated by speed)
    const wakeSrc = ctx.createBufferSource();
    wakeSrc.buffer = this._createNoiseBuffer(ctx, 2);
    wakeSrc.loop = true;
    const wakeFilter = ctx.createBiquadFilter();
    wakeFilter.type = "lowpass";
    wakeFilter.frequency.value = 620;
    this._wakeGain = ctx.createGain();
    this._wakeGain.gain.value = 0;
    wakeSrc.connect(wakeFilter);
    wakeFilter.connect(this._wakeGain);
    this._wakeGain.connect(ambientBus);
    wakeSrc.start();

    // 4. Subtle steering feedback
    const steerOsc = ctx.createOscillator();
    steerOsc.type = "triangle";
    steerOsc.frequency.value = 145;
    this._steerGain = ctx.createGain();
    this._steerGain.gain.value = 0;
    steerOsc.connect(this._steerGain);
    this._steerGain.connect(ambientBus);
    steerOsc.start();

    this._ambientNodes = [windSrc, droneOsc, wakeSrc, steerOsc, ambientBus];
  }

  stopAmbient() {
    if (!this._ambientActive || !this._ctx) return;
    this._ambientActive = false;
    const now = this._ctx.currentTime;
    const bus = this._ambientNodes[this._ambientNodes.length - 1];
    if (bus && bus.gain) {
      bus.gain.cancelScheduledValues(now);
      bus.gain.setTargetAtTime(0.0001, now, 0.25);
    }
    const nodes = this._ambientNodes;
    this._ambientNodes = [];
    this._wakeGain = null;
    this._steerGain = null;
    setTimeout(() => {
      for (const n of nodes) {
        if (typeof n.stop === "function") {
          try {
            n.stop();
          } catch (_) {}
        }
      }
    }, 600);
  }

  updateBoatAudio(speedRatio, isSteering) {
    if (!this._ctx || !this._ambientActive) return;
    const now = this._ctx.currentTime;
    if (this._wakeGain) {
      this._wakeGain.gain.setTargetAtTime(Math.min(0.14, speedRatio * 0.14), now, 0.1);
    }
    if (this._steerGain) {
      this._steerGain.gain.setTargetAtTime(isSteering ? 0.025 : 0, now, 0.08);
    }
  }

  playClick() {
    const ctx = this._ensureContext();
    if (!ctx || !this.enabled || this.volume <= 0) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.06);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(this._masterGain);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  playStart() {
    const ctx = this._ensureContext();
    if (!ctx || !this.enabled || this.volume <= 0) return;
    const now = ctx.currentTime;
    [392, 523.25, 659.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      gain.gain.setValueAtTime(0.1, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.22);
      osc.connect(gain);
      gain.connect(this._masterGain);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.24);
    });
  }

  playCollision() {
    const ctx = this._ensureContext();
    if (!ctx || !this.enabled || this.volume <= 0) return;
    const ms = performance.now();
    if (ms - this._lastCollisionMs < 280) return;
    this._lastCollisionMs = ms;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.16);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this._masterGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playObjectiveComplete() {
    const ctx = this._ensureContext();
    if (!ctx || !this.enabled || this.volume <= 0) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.14, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.32);
      osc.connect(gain);
      gain.connect(this._masterGain);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.35);
    });
  }

  playMissionFail() {
    const ctx = this._ensureContext();
    if (!ctx || !this.enabled || this.volume <= 0) return;
    const now = ctx.currentTime;
    [392, 311.13, 261.63].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      gain.gain.setValueAtTime(0.13, now + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.3);
      osc.connect(gain);
      gain.connect(this._masterGain);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.32);
    });
  }
}
