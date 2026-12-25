(() => {
  const canvas = document.getElementById("fjord-canvas");
  const ctx = canvas.getContext("2d");

  // HUD elements
  const tiltReadout = document.getElementById("tilt-readout");
  const stabilityReadout = document.getElementById("stability-readout");
  const timerReadout = document.getElementById("timer-readout");
  const scoreReadout = document.getElementById("score-readout");
  const dialNeedle = document.getElementById("dial-needle");
  const dampenerFill = document.getElementById("dampener-fill");
  const dampenerStatus = document.getElementById("dampener-status");
  const statusNote = document.getElementById("status-note");

  // Overlay elements
  const overlay = document.getElementById("overlay");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayDesc = document.getElementById("overlay-desc");
  const startBtn = document.getElementById("start-btn");

  // On-screen control buttons
  const btnLeft = document.getElementById("btn-left");
  const btnRight = document.getElementById("btn-right");
  const btnDampen = document.getElementById("btn-dampen");

  // Easy-difficulty configuration
  const EASY_CONFIG = {
    safeTiltDeg: 18,
    capsizeTiltDeg: 32,
    targetDurationSec: 60,
    waveAmplitude: 11,
    waveTorqueScale: 0.36,
    sledSpeed: 230, // px/sec along floe
    sledTorqueFactor: 0.0042,
    buoyancyRestoring: 2.1,
    angularDamping: 1.65,
    dampenerCooldownSec: 3.5,
    crateSpawnIntervalSec: 12,
  };

  const keys = { left: false, right: false };

  const state = {
    running: false,
    elapsed: 0,
    score: 0,
    stability: 100,
    floeAngleRad: 0,
    floeAngularVel: 0,
    sledOffset: 0, // -170 to +170 px
    dampenerCooldown: 0,
    crates: [],
    nextCrateTimer: 6,
    waveTime: 0,
  };

  function resetSimulation() {
    state.running = true;
    state.elapsed = 0;
    state.score = 0;
    state.stability = 100;
    state.floeAngleRad = 0;
    state.floeAngularVel = 0;
    state.sledOffset = 0;
    state.dampenerCooldown = 0;
    state.crates = [
      { offset: -75, mass: 0.7 },
      { offset: 60, mass: 0.7 },
    ];
    state.nextCrateTimer = EASY_CONFIG.crateSpawnIntervalSec;
    state.waveTime = 0;
    statusNote.textContent = "Easy Mode active: Keep tilt within ±18° for 60 seconds.";
    overlay.classList.add("hidden");
  }

  function triggerDampener() {
    if (!state.running || state.dampenerCooldown > 0) return;
    state.floeAngularVel *= 0.22;
    state.floeAngleRad *= 0.72;
    state.dampenerCooldown = EASY_CONFIG.dampenerCooldownSec;
    statusNote.textContent = "Ice-anchor dampener pulsed! Rotational momentum reduced.";
  }

  function endSimulation(won) {
    state.running = false;
    overlay.classList.remove("hidden");
    if (won) {
      overlayTitle.textContent = "Expedition Stabilized!";
      overlayDesc.innerHTML = `You kept the glacier floe balanced for the full <strong>60 seconds</strong>.<br/>Final Score: <strong>${Math.round(state.score)}</strong>`;
      startBtn.textContent = "Play Again";
    } else {
      overlayTitle.textContent = "Floe Capsized!";
      overlayDesc.innerHTML = `The glacier floe exceeded the <strong>±32°</strong> capsize limit at <strong>${state.elapsed.toFixed(1)}s</strong>.<br/>Score: <strong>${Math.round(state.score)}</strong>`;
      startBtn.textContent = "Retry Easy Mode";
    }
  }

  function updatePhysics(dt) {
    state.waveTime += dt;
    state.elapsed += dt;

    if (state.dampenerCooldown > 0) {
      state.dampenerCooldown = Math.max(0, state.dampenerCooldown - dt);
    }

    // Player ballast sled movement
    const floeHalfSpan = 175;
    if (keys.left) state.sledOffset -= EASY_CONFIG.sledSpeed * dt;
    if (keys.right) state.sledOffset += EASY_CONFIG.sledSpeed * dt;
    state.sledOffset = Math.max(-floeHalfSpan, Math.min(floeHalfSpan, state.sledOffset));

    // Gentle crate drift & occasional new ice-core crate (up to 4)
    state.nextCrateTimer -= dt;
    if (state.nextCrateTimer <= 0 && state.crates.length < 4) {
      const side = Math.random() < 0.5 ? -1 : 1;
      state.crates.push({
        offset: side * (50 + Math.random() * 95),
        mass: 0.65,
      });
      state.nextCrateTimer = EASY_CONFIG.crateSpawnIntervalSec;
      statusNote.textContent = "New ice-core crate landed on the floe — adjust ballast!";
    }

    for (const crate of state.crates) {
      crate.offset += Math.sin(state.floeAngleRad) * 28 * dt;
      crate.offset = Math.max(-165, Math.min(165, crate.offset));
    }

    // Torques: wave swell + sled ballast + crates - buoyancy restoring - damping
    const waveSlope =
      Math.sin(state.waveTime * 1.15) * 0.65 +
      Math.sin(state.waveTime * 0.52 + 1.2) * 0.35;
    const waveTorque = waveSlope * EASY_CONFIG.waveTorqueScale;

    const sledTorque = state.sledOffset * EASY_CONFIG.sledTorqueFactor;
    let crateTorque = 0;
    for (const crate of state.crates) {
      crateTorque += crate.offset * 0.0022 * crate.mass;
    }

    const restoringTorque = -state.floeAngleRad * EASY_CONFIG.buoyancyRestoring;
    const dampingTorque = -state.floeAngularVel * EASY_CONFIG.angularDamping;

    const netAccel = waveTorque + sledTorque + crateTorque + restoringTorque + dampingTorque;
    state.floeAngularVel += netAccel * dt;
    state.floeAngleRad += state.floeAngularVel * dt;

    const tiltDeg = (state.floeAngleRad * 180) / Math.PI;
    const absTilt = Math.abs(tiltDeg);

    // Stability & scoring
    if (absTilt <= EASY_CONFIG.safeTiltDeg) {
      state.stability = Math.min(100, state.stability + 8 * dt);
      state.score += (18 - absTilt * 0.5) * dt * 10;
    } else {
      state.stability = Math.max(0, state.stability - (absTilt - EASY_CONFIG.safeTiltDeg) * 2.2 * dt);
    }

    if (absTilt >= EASY_CONFIG.capsizeTiltDeg || state.stability <= 0) {
      endSimulation(false);
      return;
    }

    if (state.elapsed >= EASY_CONFIG.targetDurationSec) {
      endSimulation(true);
    }
  }

  function updateHUD() {
    const tiltDeg = (state.floeAngleRad * 180) / Math.PI;
    const clampedNeedle = Math.max(-45, Math.min(45, tiltDeg));
    dialNeedle.setAttribute("transform", `rotate(${clampedNeedle.toFixed(1)} 90 95)`);

    tiltReadout.textContent = `${tiltDeg >= 0 ? "+" : ""}${tiltDeg.toFixed(1)}°`;
    tiltReadout.style.color =
      Math.abs(tiltDeg) > EASY_CONFIG.safeTiltDeg ? "#f87171" : "#2dd4bf";

    stabilityReadout.textContent = `${Math.round(state.stability)}%`;
    const secs = Math.min(EASY_CONFIG.targetDurationSec, Math.floor(state.elapsed));
    const mm = String(Math.floor(secs / 60)).padStart(2, "0");
    const ss = String(secs % 60).padStart(2, "0");
    timerReadout.textContent = `${mm}:${ss} / 01:00`;
    scoreReadout.textContent = `${Math.round(state.score)}`;

    const readyRatio =
      1 - state.dampenerCooldown / EASY_CONFIG.dampenerCooldownSec;
    dampenerFill.style.width = `${Math.round(readyRatio * 100)}%`;
    dampenerStatus.textContent =
      state.dampenerCooldown > 0
        ? `${state.dampenerCooldown.toFixed(1)}s`
        : "READY";
  }

  function drawScene() {
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.68);
    sky.addColorStop(0, "#0b2236");
    sky.addColorStop(1, "#1c4b68");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Distant fjord mountains
    ctx.fillStyle = "#102d42";
    ctx.beginPath();
    ctx.moveTo(0, 390);
    ctx.lineTo(140, 210);
    ctx.lineTo(290, 330);
    ctx.lineTo(470, 170);
    ctx.lineTo(660, 340);
    ctx.lineTo(840, 195);
    ctx.lineTo(1010, 320);
    ctx.lineTo(w, 240);
    ctx.lineTo(w, 420);
    ctx.lineTo(0, 420);
    ctx.closePath();
    ctx.fill();

    // Glacier floe center
    const waterBaseY = 415;
    const bobY = Math.sin(state.waveTime * 1.4) * 5;
    const floeX = w / 2;
    const floeY = waterBaseY + bobY;

    // Draw glacier floe
    ctx.save();
    ctx.translate(floeX, floeY);
    ctx.rotate(state.floeAngleRad);

    // Submerged ice keel
    ctx.fillStyle = "#3b82a6";
    ctx.beginPath();
    ctx.moveTo(-210, 10);
    ctx.lineTo(-155, 62);
    ctx.lineTo(155, 62);
    ctx.lineTo(210, 10);
    ctx.closePath();
    ctx.fill();

    // Top ice deck
    ctx.fillStyle = "#dff4ff";
    ctx.beginPath();
    ctx.roundRect(-220, -18, 440, 30, 8);
    ctx.fill();

    // Ice-core crates
    for (const crate of state.crates) {
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(crate.offset - 16, -44, 32, 26);
      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 2;
      ctx.strokeRect(crate.offset - 16, -44, 32, 26);
    }

    // Player ballast sled
    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.roundRect(state.sledOffset - 26, -38, 52, 20, 5);
    ctx.fill();
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(state.sledOffset - 16, -32, 32, 8);

    ctx.restore();

    // Foreground fjord water with gentle wave
    ctx.fillStyle = "rgba(10, 46, 70, 0.84)";
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 20) {
      const y =
        waterBaseY +
        14 +
        Math.sin(x * 0.015 + state.waveTime * 2.0) * EASY_CONFIG.waveAmplitude * 0.65;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }

  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (state.running) {
      updatePhysics(dt);
    } else {
      state.waveTime += dt * 0.6;
    }

    updateHUD();
    drawScene();
    requestAnimationFrame(loop);
  }

  // Keyboard controls
  window.addEventListener("keydown", (e) => {
    if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = true;
    if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = true;
    if (e.code === "Space") {
      e.preventDefault();
      triggerDampener();
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = false;
    if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = false;
  });

  // Pointer / touch controls
  const bindHold = (el, key) => {
    el.addEventListener("pointerdown", () => (keys[key] = true));
    el.addEventListener("pointerup", () => (keys[key] = false));
    el.addEventListener("pointerleave", () => (keys[key] = false));
  };
  bindHold(btnLeft, "left");
  bindHold(btnRight, "right");
  btnDampen.addEventListener("click", triggerDampener);
  startBtn.addEventListener("click", resetSimulation);

  requestAnimationFrame(loop);
})();
