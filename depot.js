(() => {
  "use strict";

  // Exact custom asset mapping from containers/ folder (preserving original casing)
  const CONTAINERS = {
    home: {
      id: "home",
      img: "containers/home.png",
      zPile: 12,
      desktop: { x: 0.5, y: 0.65, rx: -10, ry: -18, rz: 4 },
      phone: { x: 0.5, y: 0.63, rx: -6, ry: -10, rz: 2 },
    },
    projects: {
      id: "projects",
      img: "containers/projects.png",
      zPile: 16,
      desktop: { x: 0.22, y: 0.84, rx: -12, ry: 22, rz: 8 },
      phone: { x: 0.24, y: 0.88, rx: -7, ry: 12, rz: 4 },
    },
    skills: {
      id: "skills",
      img: "containers/skills.png",
      zPile: 16,
      desktop: { x: 0.78, y: 0.84, rx: -12, ry: -22, rz: -8 },
      phone: { x: 0.76, y: 0.88, rx: -7, ry: -12, rz: -4 },
    },
    about: {
      id: "about",
      img: "containers/ABOUT.png",
      zPile: 14,
      desktop: { x: 0.34, y: 0.69, rx: -10, ry: 18, rz: -6 },
      phone: { x: 0.26, y: 0.75, rx: -6, ry: 10, rz: -3 },
    },
    contact: {
      id: "contact",
      img: "containers/CONTACT.png",
      zPile: 14,
      desktop: { x: 0.66, y: 0.69, rx: -10, ry: -18, rz: 6 },
      phone: { x: 0.74, y: 0.75, rx: -6, ry: -10, rz: 3 },
    },
  };

  // Measured front wall quad inside the 2336x1752 custom container PNGs
  const FRONT_QUAD = {
    xL: 485,
    yTL: 666,
    yBL: 1204,
    xR: 1680,
    yTR: 426,
    yBR: 1074,
  };

  const TIMING = {
    closeDoors: 450,
    lowerBack: 850,
    detachCables: 200,
    travelHoriz: 750,
    dropHook: 560,
    attachCables: 240,
    hoistUp: 950,
    openDoors: 750,
  };

  // Exact audio slice mapping for files placed in /sounds/
  // Refs: containerOpen -> 4KC1bMh8fiY (Metal Gate Opening), chainPull -> 2Gv6jKiroK0 (Metal Chain)
  // Adjust startSec / durationSec to select the exact seconds window from each track.
  const AUDIO_TRACKS = {
    chainPull: { startSec: 0, durationSec: 0.95, gain: 0.9, fadeOutSec: 0.14 },
    containerOpen: { startSec: 0, durationSec: 0.75, gain: 0.9, fadeOutSec: 0.16 },
    containerDrop: { startSec: 0, durationSec: 0.9, gain: 0.9, fadeOutSec: 0.18 },
  };
  const decodedAudioTracks = new Map();
  const rawAudioTracks = new Map();

  const stageEl = document.getElementById("stage");
  const entryCurtainEl = document.getElementById("depot-entry-curtain");
  const introWaveSurgeEl = document.getElementById("intro-wave-surge");
  const craneAssemblyEl = document.getElementById("crane-assembly");
  const craneTrolleyEl = document.getElementById("crane-trolley");
  const craneHookWrapEl = document.getElementById("crane-hook-wrap");
  const craneHookCanvas = document.getElementById("crane-hook-canvas");
  const steelsRigEl = document.getElementById("steels-rig");
  const steelsCanvas = document.getElementById("steels-canvas");
  const pickPillEl = document.getElementById("pick-pill");
  const DROP_ACTION = "__drop__";

  const navButtons = Array.from(document.querySelectorAll(".nav-link[data-section]"));
  const navTargets = Array.from(document.querySelectorAll("[data-nav-target]"));
  const slotElements = new Map();
  const imageCache = new Map();

  for (const el of document.querySelectorAll(".container-slot[data-id]")) {
    const id = el.dataset.id;
    const boxEl = el.querySelector(".container-box");

    // Wrap .container-box in GPU-composited .container-sea-motion + add water ripples/reflection
    let seaMotionEl = el.querySelector(".container-sea-motion");
    if (!seaMotionEl && boxEl) {
      seaMotionEl = document.createElement("div");
      seaMotionEl.className = "container-sea-motion";
      el.insertBefore(seaMotionEl, boxEl);
      seaMotionEl.appendChild(boxEl);
    }

    let waterFxEl = el.querySelector(".water-fx");
    if (!waterFxEl) {
      waterFxEl = document.createElement("div");
      waterFxEl.className = "water-fx";
      waterFxEl.setAttribute("aria-hidden", "true");
      waterFxEl.innerHTML =
        '<span class="water-reflection"></span>' +
        '<span class="water-ripple ripple-a"></span>' +
        '<span class="water-ripple ripple-b"></span>';
      el.insertBefore(waterFxEl, el.firstChild);
    }

    slotElements.set(id, {
      slot: el,
      seaMotion: seaMotionEl,
      waterFx: waterFxEl,
      trigger: el.querySelector(".container-trigger"),
      cavity: el.querySelector(".interior-cavity"),
      heading: el.querySelector(".section-heading"),
      pins: [
        el.querySelector(".pin-fl"),
        el.querySelector(".pin-fr"),
        el.querySelector(".pin-bl"),
        el.querySelector(".pin-br"),
      ],
      leftCanvas: el.querySelector(".door-left .door-canvas"),
      rightCanvas: el.querySelector(".door-right .door-canvas"),
    });
  }

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  const SEA_PROFILES = {
    home: { stagger: 0.08, bobAmp: 9.5, bobPeriod: 4.1, rollAmp: 2.3, rollPeriod: 5.3, phase: 0.2, startX: 0, startY: -130 },
    about: { stagger: 0.26, bobAmp: 10.5, bobPeriod: 4.8, rollAmp: 2.7, rollPeriod: 6.1, phase: 1.5, startX: -48, startY: -120 },
    contact: { stagger: 0.44, bobAmp: 9.0, bobPeriod: 3.9, rollAmp: 2.5, rollPeriod: 4.9, phase: 2.8, startX: 48, startY: -120 },
    projects: { stagger: 0.62, bobAmp: 11.5, bobPeriod: 5.4, rollAmp: 2.9, rollPeriod: 6.7, phase: 4.1, startX: -72, startY: -102 },
    skills: { stagger: 0.80, bobAmp: 9.5, bobPeriod: 4.4, rollAmp: 2.2, rollPeriod: 5.7, phase: 5.2, startX: 72, startY: -102 },
  };
  const seaWeight = { home: 1, about: 1, contact: 1, projects: 1, skills: 1 };

  let activeId = null;
  let heldId = null;
  let attachedId = null;
  let isSequenceRunning = false;
  let queuedId = null;
  let layout = null;
  let cableRafId = 0;
  let seaLoopRafId = 0;
  let seaIntroActive = false;
  let seaIntroStartTime = 0;
  let audioCtx = null;
  let noiseBuffer = null;
  let currentCraneX = null;
  let craneHookImage = null;
  let steelsImage = null;
  let steelsLegs = null;

  function prefersReducedMotion() {
    return reducedMotionQuery.matches;
  }

  // ===========================
  // Industrial Crane & Container Audio SFX (Web Audio API)
  // ===========================
  function ensureAudioContext() {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    if (!audioCtx) {
      audioCtx = new Ctor();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    for (const key of rawAudioTracks.keys()) {
      ensureDecodedTrack(key, audioCtx);
    }
    return audioCtx;
  }

  async function discoverAndPreloadAudioTracks() {
    const host = window.location.hostname || "";
    if (
      (window.location.protocol !== "http:" && window.location.protocol !== "https:") ||
      host.endsWith(".github.io")
    ) {
      return;
    }
    try {
      const res = await fetch("/api/audio-tracks", { cache: "no-store" });
      if (!res.ok) return;
      const trackUrls = await res.json();
      await Promise.all(
        Object.entries(trackUrls || {}).map(async ([key, url]) => {
          if (typeof url !== "string" || !AUDIO_TRACKS[key]) return;
          const audioRes = await fetch(url);
          if (!audioRes.ok) return;
          const buf = await audioRes.arrayBuffer();
          rawAudioTracks.set(key, buf);
        })
      );
    } catch (_err) {
      // Optional audio files unavailable; procedural fallback handles playback
    }
  }

  async function ensureDecodedTrack(key, ctx) {
    if (decodedAudioTracks.has(key)) return decodedAudioTracks.get(key);
    const raw = rawAudioTracks.get(key);
    if (!raw || !ctx) return null;
    try {
      const decoded = await ctx.decodeAudioData(raw.slice(0));
      decodedAudioTracks.set(key, decoded);
      return decoded;
    } catch (_err) {
      return null;
    }
  }

  function playTrackSlice(key, ctx, delaySec = 0, overrideDurationSec = null) {
    const buffer = decodedAudioTracks.get(key);
    const cfg = AUDIO_TRACKS[key];
    if (!buffer || !cfg || !ctx) return false;

    const offset = clamp(cfg.startSec || 0, 0, Math.max(0, buffer.duration - 0.05));
    const maxAvail = Math.max(0.05, buffer.duration - offset);
    const dur = Math.min(maxAvail, overrideDurationSec || cfg.durationSec || maxAvail);
    const when = ctx.currentTime + Math.max(0, delaySec);
    const fadeOut = Math.min(cfg.fadeOutSec || 0.12, dur * 0.45);

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(0.0001, when);
    gainNode.gain.linearRampToValueAtTime(cfg.gain ?? 0.9, when + 0.015);
    gainNode.gain.setValueAtTime(cfg.gain ?? 0.9, Math.max(when + 0.02, when + dur - fadeOut));
    gainNode.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    src.connect(gainNode);
    gainNode.connect(ctx.destination);
    src.start(when, offset, dur);
    return true;
  }

  function getNoiseBuffer(ctx) {
    if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
      return noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 1.4);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = Math.random() * 2 - 1;
    }
    noiseBuffer = buf;
    return buf;
  }

  function triggerMetalClink(ctx, when, freq = 1480, gainPeak = 0.08, decay = 0.07) {
    const partials = [1, 2.09, 3.17, 4.41];
    const weights = [0.55, 0.3, 0.18, 0.1];
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, when);
    master.gain.linearRampToValueAtTime(gainPeak, when + 0.003);
    master.gain.exponentialRampToValueAtTime(0.0001, when + decay);
    master.connect(ctx.destination);

    for (let i = 0; i < partials.length; i++) {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq * partials[i], when);
      osc.frequency.exponentialRampToValueAtTime(freq * partials[i] * 0.86, when + decay);
      const pg = ctx.createGain();
      pg.gain.value = weights[i];
      osc.connect(pg);
      pg.connect(master);
      osc.start(when);
      osc.stop(when + decay + 0.015);
    }
  }

  function playNoiseBurst(ctx, when, dur, centerFreq, q, peakGain, endFreq = null) {
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(centerFreq, when);
    if (endFreq !== null) {
      filter.frequency.exponentialRampToValueAtTime(endFreq, when + dur);
    }
    filter.Q.setValueAtTime(q, when);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(peakGain, when + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(when);
    src.stop(when + dur + 0.02);
  }

  function playLatchClickSound() {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    triggerMetalClink(ctx, now, 1120, 0.085, 0.075);
    triggerMetalClink(ctx, now + 0.055, 1740, 0.07, 0.085);
    playNoiseBurst(ctx, now + 0.01, 0.06, 2600, 2.5, 0.03);
  }

  function playChainPullSound(durationMs = 950) {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    const dur = Math.max(0.4, durationMs / 1000);
    if (playTrackSlice("chainPull", ctx, 0, dur)) return;

    const now = ctx.currentTime;
    // Heavy steel chain link collisions & slide texture matching hoist duration
    const linkOffsets = [0, 0.075, 0.145, 0.22, 0.305, 0.39, 0.485, 0.58, 0.68, 0.785, 0.88];
    for (let i = 0; i < linkOffsets.length; i++) {
      const off = linkOffsets[i];
      if (off < dur - 0.03) {
        const pitch = 1420 + ((i * 270) % 780);
        triggerMetalClink(ctx, now + off, pitch, 0.048, 0.075);
        playNoiseBurst(ctx, now + off, 0.07, 3200, 2.8, 0.034, 1950);
      }
    }
    // Subtle hoist pulley tension rumble
    playNoiseBurst(ctx, now, dur * 0.96, 420, 1.3, 0.035, 620);
  }

  function playGateOpenSound() {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    if (playTrackSlice("containerOpen", ctx, 0, TIMING.openDoors / 1000)) return;

    const now = ctx.currentTime;
    // Heavy locking-bar metallic release clang
    triggerMetalClink(ctx, now, 680, 0.095, 0.11);
    triggerMetalClink(ctx, now + 0.075, 920, 0.075, 0.1);
    playNoiseBurst(ctx, now, 0.11, 1650, 2.0, 0.045, 840);

    // Dual-modal heavy iron door hinge groan & swing resonance
    const modalFreqs = [184, 296];
    for (let i = 0; i < modalFreqs.length; i++) {
      const osc = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      const base = modalFreqs[i];
      osc.frequency.setValueAtTime(base, now + 0.09);
      osc.frequency.linearRampToValueAtTime(base * 1.36, now + 0.34);
      osc.frequency.linearRampToValueAtTime(base * 1.08, now + 0.66);

      filt.type = "bandpass";
      filt.frequency.setValueAtTime(base * 2.4, now + 0.09);
      filt.Q.setValueAtTime(5.2, now + 0.09);

      gain.gain.setValueAtTime(0.0001, now + 0.09);
      gain.gain.linearRampToValueAtTime(0.034, now + 0.19);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);

      osc.connect(filt);
      filt.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + 0.09);
      osc.stop(now + 0.72);
    }

    // Air sweep + iron door swing stop
    playNoiseBurst(ctx, now + 0.14, 0.52, 480, 1.9, 0.055, 240);
    triggerMetalClink(ctx, now + 0.66, 460, 0.055, 0.12);
  }

  function playContainerDropSound(closeMs = 450, lowerMs = 850) {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    const lowerSec = Math.max(0.35, lowerMs / 1000);
    const closeSec = Math.max(0.2, closeMs / 1000);
    if (playTrackSlice("containerDrop", ctx, closeSec * 0.75, lowerSec + 0.15)) {
      const nowOnly = ctx.currentTime;
      triggerMetalClink(ctx, nowOnly + closeSec * 0.72, 620, 0.07, 0.09);
      return;
    }

    const now = ctx.currentTime;
    // Doors closing clank
    triggerMetalClink(ctx, now + closeSec * 0.78, 620, 0.08, 0.1);

    // Descending chain links + winch
    const dropStart = now + closeSec * 0.85;
    for (let t = 0.06; t < lowerSec - 0.14; t += 0.14) {
      triggerMetalClink(ctx, dropStart + t, 1650 - t * 380, 0.036, 0.065);
    }
    playNoiseBurst(ctx, dropStart, lowerSec * 0.9, 520, 1.5, 0.032, 260);

    // Heavy thud settling onto the shore water + unhook clink
    const hitAt = dropStart + lowerSec * 0.92;
    const thudOsc = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thudOsc.type = "sine";
    thudOsc.frequency.setValueAtTime(98, hitAt);
    thudOsc.frequency.exponentialRampToValueAtTime(34, hitAt + 0.24);
    thudGain.gain.setValueAtTime(0.0001, hitAt);
    thudGain.gain.linearRampToValueAtTime(0.18, hitAt + 0.012);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, hitAt + 0.28);

    thudOsc.connect(thudGain);
    thudGain.connect(ctx.destination);
    thudOsc.start(hitAt);
    thudOsc.stop(hitAt + 0.3);

    // Gentle water splash wash + shackle unhook
    playNoiseBurst(ctx, hitAt, 0.36, 780, 1.4, 0.055, 320);
    triggerMetalClink(ctx, hitAt + 0.14, 1420, 0.065, 0.08);
  }

  // ===========================
  // Sea Arrival Intro & Idle Floating Loop
  // ===========================
  function easeOutPower2(t) {
    const x = clamp(t, 0, 1);
    return 1 - (1 - x) * (1 - x);
  }

  function easeInOutSine(t) {
    const x = clamp(t, 0, 1);
    return -(Math.cos(Math.PI * x) - 1) / 2;
  }

  function applySeaVars(id, state) {
    const refs = slotElements.get(id);
    if (!refs) return;
    const { slot } = refs;
    slot.style.setProperty("--sea-x", `${state.x.toFixed(2)}px`);
    slot.style.setProperty("--sea-y", `${state.y.toFixed(2)}px`);
    slot.style.setProperty("--sea-scale", `${state.scale.toFixed(4)}`);
    slot.style.setProperty("--sea-roll", `${state.roll.toFixed(2)}deg`);
    slot.style.setProperty("--sea-opacity", `${state.opacity.toFixed(3)}`);
    slot.style.setProperty("--water-scale", `${state.waterScale.toFixed(3)}`);
    slot.style.setProperty("--water-alpha", `${state.waterAlpha.toFixed(3)}`);
  }

  function stopSeaAnimationLoop() {
    if (seaLoopRafId) {
      cancelAnimationFrame(seaLoopRafId);
      seaLoopRafId = 0;
    }
  }

  function startSeaExperience() {
    stopSeaAnimationLoop();

    if (entryCurtainEl) {
      requestAnimationFrame(() => {
        entryCurtainEl.classList.add("is-revealed");
      });
    }

    if (prefersReducedMotion()) {
      seaIntroActive = false;
      for (const id of Object.keys(CONTAINERS)) {
        applySeaVars(id, {
          x: 0,
          y: 0,
          scale: 1,
          roll: 0,
          opacity: 0,
          waterScale: 1,
          waterAlpha: 1,
        });
      }
      requestAnimationFrame(() => {
        for (const id of Object.keys(CONTAINERS)) {
          const refs = slotElements.get(id);
          if (refs && refs.seaMotion) {
            refs.seaMotion.style.transition = "opacity 0.45s ease";
          }
          applySeaVars(id, {
            x: 0,
            y: 0,
            scale: 1,
            roll: 0,
            opacity: 1,
            waterScale: 1,
            waterAlpha: 1,
          });
        }
      });
      return;
    }

    seaIntroActive = true;
    seaIntroStartTime = performance.now();

    const INTRO_DURATION = 3.55; // seconds
    const DRIFT_DURATION = 1.45; // seconds per container

    const step = (now) => {
      const elapsedSec = (now - seaIntroStartTime) / 1000;

      // Update hero intro wave surge (rushes in 1.45s..2.35s, recedes 2.35s..3.50s)
      if (introWaveSurgeEl) {
        if (elapsedSec < INTRO_DURATION) {
          let surgeAlpha = 0;
          let surgeY = 75;
          let surgeX = 0;
          if (elapsedSec >= 1.35 && elapsedSec < 2.35) {
            const p = easeInOutSine((elapsedSec - 1.35) / 1.0);
            surgeAlpha = p * 0.95;
            surgeY = 75 - p * 112;
            surgeX = -p * 12;
          } else if (elapsedSec >= 2.35) {
            const p = easeInOutSine((elapsedSec - 2.35) / (INTRO_DURATION - 2.35));
            surgeAlpha = (1 - p) * 0.95;
            surgeY = -37 + p * 105;
            surgeX = -12 - p * 12;
          }
          introWaveSurgeEl.style.opacity = surgeAlpha.toFixed(3);
          introWaveSurgeEl.style.transform = `translate3d(${surgeX.toFixed(2)}%, ${surgeY.toFixed(2)}px, 0)`;
        } else if (seaIntroActive) {
          seaIntroActive = false;
          introWaveSurgeEl.style.opacity = "0";
          for (const refs of slotElements.values()) {
            refs.slot.classList.add("is-sea-settled");
          }
        }
      } else if (elapsedSec >= INTRO_DURATION && seaIntroActive) {
        seaIntroActive = false;
        for (const refs of slotElements.values()) {
          refs.slot.classList.add("is-sea-settled");
        }
      }

      for (const id of Object.keys(CONTAINERS)) {
        const prof = SEA_PROFILES[id];
        if (!prof) continue;

        const isHeldOrRigged = id === heldId || id === attachedId;
        const targetWeight = isHeldOrRigged ? 0 : 1;
        seaWeight[id] += (targetWeight - seaWeight[id]) * (isHeldOrRigged ? 0.16 : 0.055);
        const w = seaWeight[id];

        // Idle bobbing & slight roll (different period + phase per container)
        const bobWave = Math.sin((elapsedSec / prof.bobPeriod) * Math.PI * 2 + prof.phase);
        const rollWave = Math.sin((elapsedSec / prof.rollPeriod) * Math.PI * 2 + prof.phase * 1.37);

        let curX = (rollWave * 3.2) * w;
        let curY = (bobWave * prof.bobAmp) * w;
        let curRoll = (rollWave * prof.rollAmp) * w;
        let curScale = 1;
        let curOpacity = 1;

        if (seaIntroActive && !isHeldOrRigged) {
          const localT = Math.max(0, elapsedSec - prof.stagger);
          const driftP = easeOutPower2(localT / DRIFT_DURATION);

          // Wave surge impulse pushing forward then receding cleanly to shoreline arc
          let wavePush = 0;
          if (elapsedSec >= 1.5 && elapsedSec < 2.35) {
            wavePush = easeInOutSine((elapsedSec - 1.5) / 0.85);
          } else if (elapsedSec >= 2.35 && elapsedSec < INTRO_DURATION) {
            wavePush = 1 - easeInOutSine((elapsedSec - 2.35) / (INTRO_DURATION - 2.35));
          }

          const settleFactor = easeOutPower2(elapsedSec / 2.2);
          const baseScale = 0.54 + driftP * 0.46;
          const surgeScale = wavePush * 0.04;
          curScale = baseScale + surgeScale;
          curOpacity = clamp(driftP * 1.35, 0, 1);

          const seaOffsetX = prof.startX * (1 - driftP);
          const seaOffsetY = prof.startY * (1 - driftP) + wavePush * 16;
          const seaRoll = (1 - driftP) * (prof.startX >= 0 ? -4 : 4) + wavePush * 1.4;

          curX = seaOffsetX + curX * settleFactor;
          curY = seaOffsetY + curY * settleFactor;
          curRoll = seaRoll + curRoll * settleFactor;
        }

        const bobNorm = (curY / Math.max(1, prof.bobAmp));
        applySeaVars(id, {
          x: curX,
          y: curY,
          scale: curScale,
          roll: curRoll,
          opacity: curOpacity,
          waterScale: clamp(1 + bobNorm * 0.055, 0.9, 1.12),
          waterAlpha: isHeldOrRigged ? 0.14 : clamp(0.88 + bobNorm * 0.12, 0.45, 1),
        });
      }

      seaLoopRafId = requestAnimationFrame(step);
    };

    seaLoopRafId = requestAnimationFrame(step);
  }

  function wait(ms) {
    if (prefersReducedMotion() || ms <= 0) {
      return new Promise((resolve) => requestAnimationFrame(resolve));
    }
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  // ===========================
  // Texture Extraction from Exact PNGs
  // ===========================
  function paintDoorTexture(canvas, img, uStart, uEnd, targetW, targetH) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(120, Math.round(targetW * dpr));
    const h = Math.max(80, Math.round(targetH * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);

    const { xL, yTL, yBL, xR, yTR, yBR } = FRONT_QUAD;
    const wL = 1 / (yBL - yTL);
    const wR = 1 / (yBR - yTR);
    const uSpan = uEnd - uStart;

    for (let px = 0; px < w; px++) {
      const u = uStart + ((px + 0.5) / w) * uSpan;
      const denom = (1 - u) * wL + u * wR;
      const sx = ((1 - u) * wL * xL + u * wR * xR) / denom;
      const syTop = ((1 - u) * wL * yTL + u * wR * yTR) / denom;
      const syBot = ((1 - u) * wL * yBL + u * wR * yBR) / denom;
      const srcH = syBot - syTop;

      ctx.drawImage(
        img,
        Math.max(0, sx - 0.75),
        syTop,
        2.2,
        srcH,
        px,
        0,
        1.5,
        h
      );
    }
  }

  function loadAndPaintAllContainerTextures() {
    for (const [id, cfg] of Object.entries(CONTAINERS)) {
      const refs = slotElements.get(id);
      if (!refs) continue;

      const cached = imageCache.get(id);
      if (cached) {
        if (cached.complete && cached.naturalWidth > 0) {
          const doorW = (layout ? layout.liftW : 540) * 0.5;
          const doorH = layout ? layout.liftH : 240;
          paintDoorTexture(refs.leftCanvas, cached, 0, 0.5, doorW, doorH);
          paintDoorTexture(refs.rightCanvas, cached, 0.5, 1, doorW, doorH);
        }
        continue;
      }

      const img = new Image();
      img.decoding = "async";
      imageCache.set(id, img);
      img.onload = () => {
        const doorW = (layout ? layout.liftW : 540) * 0.5;
        const doorH = layout ? layout.liftH : 240;
        paintDoorTexture(refs.leftCanvas, img, 0, 0.5, doorW, doorH);
        paintDoorTexture(refs.rightCanvas, img, 0.5, 1, doorW, doorH);
      };
      img.src = cfg.img;
    }
  }

  function paintTransparentCraneHook(img) {
    if (!craneHookCanvas) return;
    const w = 328;
    const h = 700;
    craneHookCanvas.width = w;
    craneHookCanvas.height = h;

    const ctx = craneHookCanvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 842, 182, 656, 1400, 0, 0, w, h);

    try {
      const imgData = ctx.getImageData(0, 0, w, h);
      const data = imgData.data;
      const total = w * h;
      const visited = new Uint8Array(total);
      const queue = new Int32Array(total);
      let head = 0;
      let tail = 0;

      const isStudioBg = (idx) => {
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const max = r > g ? (r > b ? r : b) : g > b ? g : b;
        const min = r < g ? (r < b ? r : b) : g < b ? g : b;
        const sat = max - min;
        const lum = (r + g + b) / 3;
        return lum >= 222 && sat <= 22;
      };

      const trySeed = (x, y) => {
        if (x < 0 || x >= w || y < 0 || y >= h) return;
        const pos = y * w + x;
        if (visited[pos]) return;
        if (isStudioBg(pos * 4)) {
          visited[pos] = 1;
          queue[tail++] = pos;
        }
      };

      // Seed outer studio edges + gaps between top cables
      for (let x = 0; x < w; x++) {
        trySeed(x, 0);
        trySeed(x, h - 1);
      }
      for (let y = 0; y < h; y++) {
        trySeed(0, y);
        trySeed(w - 1, y);
      }
      // Seed inside the enclosed hook opening loop
      const holeX = Math.round(w * 0.497);
      for (let y = Math.round(h * 0.81); y <= Math.round(h * 0.88); y += 3) {
        trySeed(holeX, y);
      }

      while (head < tail) {
        const cur = queue[head++];
        data[cur * 4 + 3] = 0;
        const cx = cur % w;
        const cy = (cur - cx) / w;
        if (cx > 0) trySeed(cx - 1, cy);
        if (cx + 1 < w) trySeed(cx + 1, cy);
        if (cy > 0) trySeed(cx, cy - 1);
        if (cy + 1 < h) trySeed(cx, cy + 1);
      }

      // 1px soft edge feathering on boundary pixels against studio white
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const pos = y * w + x;
          if (visited[pos]) continue;
          const touchesBg =
            visited[pos - 1] ||
            visited[pos + 1] ||
            visited[pos - w] ||
            visited[pos + w];
          if (!touchesBg) continue;

          const idx = pos * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          const max = r > g ? (r > b ? r : b) : g > b ? g : b;
          const min = r < g ? (r < b ? r : b) : g < b ? g : b;
          const sat = max - min;
          const lum = (r + g + b) / 3;
          if (sat <= 26 && lum >= 182) {
            data[idx + 3] = Math.round(clamp((226 - lum) / 44, 0, 1) * 255);
          }
        }
      }

      ctx.putImageData(imgData, 0, 0);
      craneAssemblyEl.classList.remove("is-file-fallback");
    } catch (_err) {
      craneAssemblyEl.classList.add("is-file-fallback");
    }
  }

  function loadCraneHookTexture() {
    if (craneHookImage && craneHookImage.complete && craneHookImage.naturalWidth > 0) {
      paintTransparentCraneHook(craneHookImage);
      return;
    }
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      craneHookImage = img;
      paintTransparentCraneHook(img);
    };
    img.src = "containers/CRANE.png";
  }

  function paintSteelsRig(img) {
    // Pre-slice the 4 individual braided steel legs + yellow lugs from containers/steels.png
    // Using exact gap polygon masks measured across y=260..1390 so no cable/lug is clipped
    const APEX_X = 1363;
    const APEX_Y = 245;
    const SRC_SCALE = 0.5;

    // Exact separating polygons between adjacent legs in 2720x1530 steels.png
    const legSpecs = [
      {
        name: "BL",
        pinIndex: 2,
        lx: 245,
        ly: 1362,
        bx: 150,
        by: 230,
        bw: 1230,
        bh: 1165,
        poly: [
          [150, 230],
          [1342, 230],
          [1336, 278],
          [1239, 360],
          [906, 760],
          [571, 1160],
          [437, 1395],
          [150, 1395],
        ],
      },
      {
        name: "BR",
        pinIndex: 3,
        lx: 2075,
        ly: 1253,
        bx: 1360,
        by: 230,
        bw: 1090,
        bh: 1060,
        poly: [
          [1370, 230],
          [1415, 230],
          [1494, 360],
          [1652, 520],
          [1889, 760],
          [2138, 1000],
          [2298, 1240],
          [2330, 1290],
          [1365, 1290],
          [1365, 290],
        ],
      },
      {
        name: "FL",
        pinIndex: 0,
        lx: 772,
        ly: 1384,
        bx: 420,
        by: 230,
        bw: 950,
        bh: 1185,
        poly: [
          [1336, 230],
          [1365, 230],
          [1365, 1415],
          [437, 1415],
          [571, 1160],
          [906, 760],
          [1239, 360],
          [1336, 278],
        ],
      },
      {
        name: "FR",
        pinIndex: 1,
        lx: 2507,
        ly: 1321,
        bx: 1380,
        by: 230,
        bw: 1240,
        bh: 1125,
        poly: [
          [1390, 230],
          [2620, 230],
          [2620, 1355],
          [2350, 1355],
          [2298, 1240],
          [2138, 1000],
          [1889, 760],
          [1652, 520],
          [1494, 360],
          [1390, 260],
        ],
      },
    ];

    steelsLegs = legSpecs.map((spec) => {
      const c = document.createElement("canvas");
      c.width = Math.round(spec.bw * SRC_SCALE);
      c.height = Math.round(spec.bh * SRC_SCALE);
      const octx = c.getContext("2d");
      if (octx) {
        octx.save();
        octx.scale(SRC_SCALE, SRC_SCALE);
        octx.translate(-spec.bx, -spec.by);

        octx.beginPath();
        spec.poly.forEach(([px, py], i) => {
          if (i === 0) octx.moveTo(px, py);
          else octx.lineTo(px, py);
        });
        octx.closePath();
        octx.clip();
        octx.drawImage(img, 0, 0);

        // Trim the small unused bottom tip of steels.png's original gray hook bowl (y=282..330, x=1332..1396)
        octx.globalCompositeOperation = "destination-out";
        octx.beginPath();
        octx.ellipse(1363, 306, 32, 26, 0, 0, Math.PI * 2);
        octx.fill();
        octx.restore();
      }

      const dx = spec.lx - APEX_X;
      const dy = spec.ly - APEX_Y;
      return {
        pinIndex: spec.pinIndex,
        canvas: c,
        ax: (APEX_X - spec.bx) * SRC_SCALE,
        ay: (APEX_Y - spec.by) * SRC_SCALE,
        sLen: Math.hypot(dx, dy) * SRC_SCALE,
        sAng: Math.atan2(dy, dx),
      };
    });

    if (attachedId) {
      drawSteelsRig();
    }
  }

  function loadSteelsTexture() {
    if (steelsImage && steelsImage.complete && steelsImage.naturalWidth > 0) {
      paintSteelsRig(steelsImage);
      return;
    }
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      steelsImage = img;
      paintSteelsRig(img);
    };
    img.src = "containers/steels.png";
  }

  // ===========================
  // Stage & Crane Geometry
  // ===========================
  function computeLayout() {
    const stageRect = stageEl.getBoundingClientRect();
    const stageW = stageRect.width;
    const stageH = stageRect.height;
    const isPhone = window.innerWidth <= 700;

    const baseW = isPhone
      ? Math.min(175, stageW * 0.4)
      : clamp(Math.min(stageW * 0.21, stageH * 0.36), 220, 320);
    const baseH = baseW * (isPhone ? 0.6 : 0.45);
    const baseD = baseW * (isPhone ? 0.56 : 0.4);
    const scale = isPhone ? 2.4 : 1.95;

    const liftW = baseW * scale;
    const liftH = baseH * scale;
    const liftD = baseD * scale;

    const railStyle = getComputedStyle(document.documentElement);
    const railTop = parseFloat(railStyle.getPropertyValue("--rail-top")) || 14;
    const trolleyOffset = isPhone ? 5 : 7;
    const trolleyH = craneTrolleyEl.getBoundingClientRect().height || (isPhone ? 26 : 32);
    const hookRect = craneHookWrapEl.getBoundingClientRect();
    const hookH = hookRect.height || (isPhone ? 117 : 148);
    const trolleyBottom = railTop - trolleyOffset + trolleyH;

    const minCable = isPhone ? 12 : clamp(stageH * 0.028, 14, 24);
    const liftSpreaderDrop = isPhone ? 72 : clamp(stageH * 0.175, 84, 155);
    const pileSpreaderDrop = isPhone ? 46 : clamp(stageH * 0.105, 58, 86);

    const hoistedSaddleY = trolleyBottom + minCable - 4 + hookH * 0.902;
    const liftX = stageW * 0.5;
    const liftY = hoistedSaddleY + liftSpreaderDrop + liftH * 0.5;

    const pilePositions = {};
    for (const [id, cfg] of Object.entries(CONTAINERS)) {
      const p = isPhone ? cfg.phone : cfg.desktop;
      pilePositions[id] = {
        x: p.x * stageW,
        y: p.y * stageH,
        rx: p.rx,
        ry: p.ry,
        rz: p.rz,
      };
    }

    layout = {
      stageW,
      stageH,
      isPhone,
      baseW,
      baseH,
      baseD,
      liftW,
      liftH,
      liftD,
      trolleyBottom,
      hookH,
      minCable,
      liftSpreaderDrop,
      pileSpreaderDrop,
      liftX,
      liftY,
      pilePositions,
    };
  }

  function getCableLenForSaddleY(saddleY) {
    return Math.max(
      layout.minCable,
      saddleY - layout.trolleyBottom + 4 - layout.hookH * 0.902
    );
  }

  function setHookSway(deg) {
    document.documentElement.style.setProperty(
      "--hook-sway",
      prefersReducedMotion() ? "0deg" : `${deg}deg`
    );
  }

  function setCranePosition(xPx, cableLenPx, durationMs) {
    const dur = prefersReducedMotion() ? 0 : durationMs;
    document.documentElement.style.setProperty("--crane-move-dur", `${dur}ms`);
    document.documentElement.style.setProperty("--crane-x", `${xPx}px`);
    document.documentElement.style.setProperty("--cable-len", `${cableLenPx}px`);
    currentCraneX = xPx;
  }

  function applyContainerState(id, state, durationMs) {
    const refs = slotElements.get(id);
    if (!refs) return;
    const { slot } = refs;
    const dur = prefersReducedMotion() ? 0 : durationMs;

    slot.style.setProperty("--crane-move-dur", `${dur}ms`);
    slot.style.setProperty("--cx", `${state.x}px`);
    slot.style.setProperty("--cy", `${state.y}px`);
    slot.style.setProperty("--cw", `${state.w}px`);
    slot.style.setProperty("--ch", `${state.h}px`);
    slot.style.setProperty("--cd", `${state.d}px`);
    slot.style.setProperty("--rx", `${state.rx}deg`);
    slot.style.setProperty("--ry", `${state.ry}deg`);
    slot.style.setProperty("--rz", `${state.rz}deg`);
  }

  function getPileState(id) {
    const p = layout.pilePositions[id];
    return {
      x: p.x,
      y: p.y,
      w: layout.baseW,
      h: layout.baseH,
      d: layout.baseD,
      rx: p.rx,
      ry: p.ry,
      rz: p.rz,
    };
  }

  function getLiftedState() {
    return {
      x: layout.liftX,
      y: layout.liftY,
      w: layout.liftW,
      h: layout.liftH,
      d: layout.liftD,
      rx: -7,
      ry: -5,
      rz: 0,
    };
  }

  function layoutAllContainers() {
    computeLayout();
    for (const [id, cfg] of Object.entries(CONTAINERS)) {
      const refs = slotElements.get(id);
      if (!refs) continue;
      if (id === heldId) {
        refs.slot.style.zIndex = "30";
        applyContainerState(id, getLiftedState(), 0);
      } else {
        refs.slot.style.zIndex = String(cfg.zPile);
        applyContainerState(id, getPileState(id), 0);
      }
    }

    if (heldId) {
      setCranePosition(layout.liftX, layout.minCable, 0);
    } else if (!isSequenceRunning) {
      setCranePosition(layout.stageW * 0.5, layout.minCable, 0);
    }

    if (attachedId) {
      drawSteelsRig();
    }
  }

  // ===========================
  // Custom steels.png 4-Cable Rig Sync
  // ===========================
  function drawSteelsRig(overrideApex) {
    if (!attachedId || !steelsCanvas || !steelsLegs) return;
    const refs = slotElements.get(attachedId);
    if (!refs) return;

    const stageRect = stageEl.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, Math.round(stageRect.width * dpr));
    const ch = Math.max(1, Math.round(stageRect.height * dpr));
    if (steelsCanvas.width !== cw || steelsCanvas.height !== ch) {
      steelsCanvas.width = cw;
      steelsCanvas.height = ch;
    }

    const ctx = steelsCanvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, stageRect.width, stageRect.height);

    let hx;
    let hy;
    if (overrideApex) {
      hx = overrideApex.x;
      hy = overrideApex.y;
    } else {
      const hookRect = craneHookWrapEl.getBoundingClientRect();
      hx = hookRect.left - stageRect.left + hookRect.width * 0.498;
      hy = hookRect.top - stageRect.top + hookRect.height * 0.902;
    }

    const points = refs.pins.map((pin) => {
      const r = pin.getBoundingClientRect();
      return {
        x: r.left - stageRect.left + r.width * 0.5,
        y: r.top - stageRect.top + r.height * 0.5,
      };
    });

    for (const leg of steelsLegs) {
      const target = points[leg.pinIndex];
      if (!target) continue;
      const dx = target.x - hx;
      const dy = target.y - hy;
      const tLen = Math.hypot(dx, dy);
      if (tLen < 8) continue;

      const tAng = Math.atan2(dy, dx);
      const scaleAlong = tLen / leg.sLen;
      const scalePerp = clamp(scaleAlong * 1.08, 0.24, 0.55);

      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(tAng);
      ctx.scale(scaleAlong, scalePerp);
      ctx.rotate(-leg.sAng);
      ctx.drawImage(leg.canvas, -leg.ax, -leg.ay);
      ctx.restore();
    }
  }

  function startRiggingLoop() {
    stopRiggingLoop();
    const tick = () => {
      if (!attachedId) return;
      drawSteelsRig();
      cableRafId = requestAnimationFrame(tick);
    };
    cableRafId = requestAnimationFrame(tick);
  }

  function stopRiggingLoop() {
    if (cableRafId) {
      cancelAnimationFrame(cableRafId);
      cableRafId = 0;
    }
  }

  function attachRigging(id, overrideApex) {
    attachedId = id;
    drawSteelsRig(overrideApex);
    if (steelsRigEl) {
      steelsRigEl.classList.add("is-visible");
    }
  }

  function detachRigging() {
    stopRiggingLoop();
    if (steelsRigEl) {
      steelsRigEl.classList.remove("is-visible");
    }
    attachedId = null;
  }

  // ===========================
  // Nav & Accessibility State
  // ===========================
  function setActiveNav(id) {
    for (const btn of navButtons) {
      btn.classList.toggle("is-active", Boolean(id) && btn.dataset.section === id);
    }
  }

  function updatePillState(isHolding) {
    if (!pickPillEl) return;
    pickPillEl.classList.toggle("is-drop-mode", isHolding);
    pickPillEl.disabled = !isHolding;
    if (isHolding) {
      pickPillEl.textContent = "DROP THE CONTAINER ↓";
      pickPillEl.setAttribute("aria-label", "Drop container back to the yard");
    } else {
      pickPillEl.textContent = "PICK A CONTAINER ↓";
      pickPillEl.removeAttribute("aria-label");
    }
  }

  function trackDepot(type, detail = "") {
    if (window.SiteSync && typeof window.SiteSync.trackEvent === "function") {
      window.SiteSync.trackEvent("depot", type, detail);
    }
  }

  function applyHeadingParts(headingEl, data, accentExtraClass = "") {
    if (!headingEl || !data) return;
    headingEl.innerHTML = "";
    headingEl.appendChild(document.createTextNode(data.headingBefore || ""));
    const em = document.createElement("em");
    em.className = accentExtraClass ? `heading-accent ${accentExtraClass}` : "heading-accent";
    em.textContent = data.headingAccent || "";
    headingEl.appendChild(em);
    headingEl.appendChild(document.createTextNode(data.headingAfter || ""));
  }

  const aboutState = {
    activeTab: "summary",
    summary:
      "Final-year CSE student seeking an entry-level DevOps or Cloud Engineer role. Experience with Jenkins, GitHub Actions, Docker, Kubernetes, Terraform, Prometheus and Grafana.",
    education: [
      "B.E. CSE, Mount Zion College of Engineering and Technology, Pudukkottai, 2023–2027, CGPA 7.40/10.",
      "Class XII: 63.67%.",
    ],
    internships: [
      "DevOps Intern, Elevate Labs (Remote), Oct–Dec 2026",
      "UI/UX Design Intern, Approtech R&D Solutions, Chennai, Jun–Jul 2026",
      "AI Intern, SD Pro Solutions, Trichy, Jun–Jul 2025",
      "IoT Intern, Imbed Software, Karaikudi, Mar 2024",
    ],
    courses: ["Decoding DevOps – From Basics to Advanced Projects with AI (Udemy), in progress"],
  };

  let projectItems = [
    {
      title: "AutoPulse – Vehicle Health Monitoring Platform",
      stack: "Flask, Socket.IO, Docker, GitHub Actions, Kubernetes",
      bullets: [
        "Live telemetry for 4 vehicles, with 23 passing Pytest tests",
        "3-job GitHub Actions pipeline pushing to Docker Hub",
        "Deployed on Minikube",
      ],
      repoUrl: "https://github.com/SUDARSHNACHAND/auto_pulse",
      repoLabel: "github.com/SUDARSHNACHAND/auto_pulse",
    },
    {
      title: "CI/CD Pipeline and Cloud-Native Deployment of a Flask App",
      stack: "Jenkins, Docker, Kubernetes, Terraform, Prometheus, Grafana",
      bullets: [
        "Jenkins pipeline triggered by GitHub Webhooks, deploying on Kubernetes",
        "Infrastructure as code with Terraform",
        "Monitoring with Prometheus and Grafana, exposed via Cloudflare Tunnel",
      ],
    },
    {
      title: "Automated CI/CD Deployment on AWS EC2",
      stack: "Jenkins, Docker, Linux, AWS EC2",
      bullets: ["Push-to-deploy pipeline from GitHub to an EC2 instance"],
    },
  ];
  let currentProjectIdx = 0;

  function updateScrollFade(scrollEl) {
    if (!scrollEl) return;
    const maxScroll = scrollEl.scrollHeight - scrollEl.clientHeight;
    if (maxScroll <= 4) {
      scrollEl.classList.remove("is-fade-top", "is-fade-bottom");
      return;
    }
    scrollEl.classList.toggle("is-fade-top", scrollEl.scrollTop > 4);
    scrollEl.classList.toggle("is-fade-bottom", maxScroll - scrollEl.scrollTop > 4);
  }

  function updateAllScrollFades() {
    for (const scrollEl of document.querySelectorAll(".chamber-scroll")) {
      updateScrollFade(scrollEl);
    }
  }

  function renderAboutTab(tabKey = aboutState.activeTab) {
    aboutState.activeTab = tabKey;
    for (const btn of document.querySelectorAll(".about-tab-btn[data-about-tab]")) {
      const isMatch = btn.dataset.aboutTab === tabKey;
      btn.classList.toggle("is-active", isMatch);
      btn.setAttribute("aria-selected", String(isMatch));
    }

    const bodyHost = document.getElementById("about-tab-body");
    if (!bodyHost) return;
    bodyHost.innerHTML = "";

    if (tabKey === "summary") {
      const p = document.createElement("p");
      p.className = "section-body";
      p.textContent = aboutState.summary;
      bodyHost.appendChild(p);
    } else {
      const list = Array.isArray(aboutState[tabKey]) ? aboutState[tabKey] : [];
      const ul = document.createElement("ul");
      ul.className = "about-bullets";
      for (const item of list) {
        const li = document.createElement("li");
        li.textContent = item;
        ul.appendChild(li);
      }
      bodyHost.appendChild(ul);
    }

    const scrollParent = bodyHost.closest(".chamber-scroll");
    if (scrollParent) {
      scrollParent.scrollTop = 0;
      requestAnimationFrame(() => updateScrollFade(scrollParent));
    }
  }

  function renderProjectPage(nextIdx = currentProjectIdx) {
    if (!Array.isArray(projectItems) || projectItems.length === 0) return;
    const len = projectItems.length;
    currentProjectIdx = ((nextIdx % len) + len) % len;
    const item = projectItems[currentProjectIdx];

    const indicator = document.getElementById("proj-indicator");
    if (indicator) {
      indicator.textContent = `${currentProjectIdx + 1}/${len}`;
    }

    const stage = document.getElementById("project-stage");
    if (!stage) return;
    stage.innerHTML = "";

    const titleEl = document.createElement("h3");
    titleEl.className = "project-title";
    titleEl.textContent = item.title || "";
    stage.appendChild(titleEl);

    if (item.stack) {
      const stackRow = document.createElement("div");
      stackRow.className = "project-stack";
      for (const tech of item.stack.split(",")) {
        const clean = tech.trim();
        if (!clean) continue;
        const pill = document.createElement("span");
        pill.className = "stack-pill";
        pill.textContent = clean;
        stackRow.appendChild(pill);
      }
      if (stackRow.children.length > 0) {
        stage.appendChild(stackRow);
      }
    }

    const bullets =
      Array.isArray(item.bullets) && item.bullets.length > 0
        ? item.bullets
        : typeof item.desc === "string"
        ? item.desc
            .split(/\s*[;\n]\s*/)
            .map((b) => b.trim())
            .filter(Boolean)
        : [];

    if (bullets.length > 0 || item.repoUrl) {
      const ul = document.createElement("ul");
      ul.className = "project-bullets";
      bullets.forEach((line, idx) => {
        const li = document.createElement("li");
        li.textContent = line;
        if (idx === bullets.length - 1 && item.repoUrl) {
          li.appendChild(document.createTextNode("; GitHub: "));
          const link = document.createElement("a");
          link.className = "chamber-inline-link";
          link.href = item.repoUrl;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.textContent = `${item.repoLabel || item.repoUrl.replace(/^https?:\/\//i, "")} ↗`;
          li.appendChild(link);
        }
        ul.appendChild(li);
      });
      if (bullets.length === 0 && item.repoUrl) {
        const li = document.createElement("li");
        const link = document.createElement("a");
        link.className = "chamber-inline-link";
        link.href = item.repoUrl;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = `${item.repoLabel || item.repoUrl.replace(/^https?:\/\//i, "")} ↗`;
        li.appendChild(link);
        ul.appendChild(li);
      }
      stage.appendChild(ul);
    }

    const scrollParent = stage.closest(".chamber-scroll");
    if (scrollParent) {
      scrollParent.scrollTop = 0;
      requestAnimationFrame(() => updateScrollFade(scrollParent));
    }
  }

  function applyDepotConfig(cfg) {
    if (!cfg || !cfg.depot || !cfg.depot.containers) return;

    const d = cfg.depot;
    const brandEl = document.querySelector(".nav-brand");
    if (brandEl && d.brand) {
      if (d.brand.includes("//")) {
        const [left, right] = d.brand.split("//");
        brandEl.innerHTML = "";
        brandEl.appendChild(document.createTextNode(`${left.trim()} `));
        const slash = document.createElement("span");
        slash.className = "brand-slash";
        slash.textContent = "//";
        brandEl.appendChild(slash);
        brandEl.appendChild(document.createTextNode(` ${right.trim()}`));
      } else {
        brandEl.textContent = d.brand;
      }
    }

    const statusEl = document.querySelector(".depot-status");
    if (statusEl && d.statusYear) {
      statusEl.innerHTML = "";
      statusEl.appendChild(document.createTextNode("SUDARSHNA'S DEPOT • "));
      const accent = document.createElement("span");
      accent.className = "status-accent";
      accent.textContent = "5 CONTAINERS";
      statusEl.appendChild(accent);
      statusEl.appendChild(document.createTextNode(` • ${d.statusYear}`));
    }

    const c = d.containers;

    // 01 / HOME
    const homeRefs = slotElements.get("home");
    if (homeRefs && c.home) {
      applyHeadingParts(homeRefs.heading, c.home);
      const role = homeRefs.slot.querySelector(".home-role");
      if (role && c.home.subtitle) role.textContent = c.home.subtitle;
      const body = homeRefs.slot.querySelector(".section-body");
      if (body && c.home.body) body.textContent = c.home.body;
    }

    // 02 / ABOUT (4 Tabs)
    const aboutRefs = slotElements.get("about");
    if (aboutRefs && c.about) {
      applyHeadingParts(aboutRefs.heading, c.about, "accent-about");
      if (c.about.body) aboutState.summary = c.about.body;
      for (const k of ["education", "internships", "courses"]) {
        if (Array.isArray(c.about[k]) && c.about[k].length > 0) {
          aboutState[k] = c.about[k];
        }
      }
      renderAboutTab(aboutState.activeTab);
    }

    // 03 / PROJECTS (Paginated 1/3)
    const projRefs = slotElements.get("projects");
    if (projRefs && c.projects) {
      applyHeadingParts(projRefs.heading, c.projects);
      if (Array.isArray(c.projects.items) && c.projects.items.length > 0) {
        projectItems = c.projects.items;
        renderProjectPage(currentProjectIdx);
      }
    }

    // 04 / SKILLS (Grouped 2-col chips)
    const skillsRefs = slotElements.get("skills");
    if (skillsRefs && c.skills) {
      applyHeadingParts(skillsRefs.heading, c.skills);
      const grid = skillsRefs.slot.querySelector("#skills-groups-grid");
      if (grid && Array.isArray(c.skills.groups) && c.skills.groups.length > 0) {
        grid.innerHTML = "";
        for (const group of c.skills.groups) {
          const box = document.createElement("div");
          box.className = "skill-group";
          const h3 = document.createElement("h3");
          h3.className = "skill-group-title";
          h3.textContent = group.label;
          const wrap = document.createElement("div");
          wrap.className = "skill-group-chips";
          for (const chip of group.chips || []) {
            const span = document.createElement("span");
            span.className = "skill-chip";
            span.textContent = chip;
            wrap.appendChild(span);
          }
          box.append(h3, wrap);
          grid.appendChild(box);
        }
      }
    }

    // 05 / CONTACT (4 Big Clickable Rows)
    const contactRefs = slotElements.get("contact");
    if (contactRefs && c.contact) {
      applyHeadingParts(contactRefs.heading, c.contact);
      const emailLink = contactRefs.slot.querySelector('.contact-row-link[data-contact-kind="email"]');
      if (emailLink && c.contact.email) {
        emailLink.href = `mailto:${c.contact.email}`;
        const val = emailLink.querySelector(".contact-row-value");
        if (val) val.textContent = c.contact.email;
      }
      const phoneLink = contactRefs.slot.querySelector('.contact-row-link[data-contact-kind="phone"]');
      if (phoneLink && c.contact.phone) {
        phoneLink.href = `tel:${c.contact.phone.replace(/\s+/g, "")}`;
        const val = phoneLink.querySelector(".contact-row-value");
        if (val) val.textContent = c.contact.phone;
      }
      const liLink = contactRefs.slot.querySelector('.contact-row-link[data-contact-kind="linkedin"]');
      if (liLink && c.contact.linkedinUrl) {
        liLink.href = c.contact.linkedinUrl;
        const val = liLink.querySelector(".contact-row-value");
        if (val) val.textContent = c.contact.linkedinUrl.replace(/^https?:\/\/(www\.)?/i, "");
      }
      const ghLink = contactRefs.slot.querySelector('.contact-row-link[data-contact-kind="github"]');
      if (ghLink && c.contact.githubUrl) {
        ghLink.href = c.contact.githubUrl;
        const val = ghLink.querySelector(".contact-row-value");
        if (val) val.textContent = c.contact.githubUrl.replace(/^https?:\/\/(www\.)?/i, "");
      }
    }

    requestAnimationFrame(updateAllScrollFades);
  }

  async function hydrateDepotFromBackend() {
    if (!window.SiteSync) return;
    window.SiteSync.connectMonitor("depot");
    if (typeof window.SiteSync.onConfigUpdate === "function") {
      window.SiteSync.onConfigUpdate(applyDepotConfig);
    }
    const cfg = await window.SiteSync.ready;
    applyDepotConfig(cfg);
  }

  function setContainerOpenState(id, isOpen) {
    const refs = slotElements.get(id);
    if (!refs) return;
    refs.slot.classList.toggle("is-open", isOpen);
    refs.cavity.inert = !isOpen;
    refs.trigger.disabled = isOpen;
    refs.trigger.tabIndex = isOpen ? -1 : 0;
    if (isOpen) {
      requestAnimationFrame(() => {
        const scrollEl = refs.slot.querySelector(".chamber-scroll");
        if (scrollEl) {
          scrollEl.scrollTop = 0;
          updateScrollFade(scrollEl);
        }
      });
    }
  }

  // ===========================
  // Core 7-Step Crane Sequence
  // ===========================
  async function returnContainerToPile(prevId) {
    const prevRefs = slotElements.get(prevId);
    const prevPile = getPileState(prevId);
    const prevSaddleY = prevPile.y - prevPile.h * 0.5 - layout.pileSpreaderDrop;
    const prevDropCable = getCableLenForSaddleY(prevSaddleY);

    // Close doors (0.45s) & drop back to the shore with audio
    playContainerDropSound(TIMING.closeDoors, TIMING.lowerBack);
    setContainerOpenState(prevId, false);
    prevRefs.slot.classList.remove("is-doors-open");
    await wait(TIMING.closeDoors);

    // Lower container back to pile & shrink back (0.85s)
    startRiggingLoop();
    const lowerDelta = prevPile.x - layout.liftX;
    if (Math.abs(lowerDelta) > 12) {
      setHookSway(lowerDelta > 0 ? -2.2 : 2.2);
    }
    setCranePosition(prevPile.x, prevDropCable, TIMING.lowerBack);
    applyContainerState(prevId, prevPile, TIMING.lowerBack);
    await wait(Math.round(TIMING.lowerBack * 0.6));
    setHookSway(0);
    await wait(Math.round(TIMING.lowerBack * 0.4));

    // Dip slightly to unhook, then detach steels.png rigging
    setCranePosition(prevPile.x, prevDropCable + 8, 130);
    await wait(130);
    detachRigging();
    prevRefs.slot.classList.remove("is-lifted");
    prevRefs.slot.style.zIndex = String(CONTAINERS[prevId].zPile);
    heldId = null;
    await wait(TIMING.detachCables);

    // Retract hook smoothly up to travel clearance
    setCranePosition(prevPile.x, layout.minCable, 300);
    await wait(300);
  }

  function flushQueue() {
    isSequenceRunning = false;
    if (!queuedId) return;
    const nextAction = queuedId;
    queuedId = null;
    if (nextAction === DROP_ACTION) {
      if (heldId) runDropSequence();
      return;
    }
    if (nextAction !== activeId) {
      runPickSequence(nextAction);
    }
  }

  async function runPickSequence(targetId) {
    isSequenceRunning = true;
    setActiveNav(targetId);

    try {
      // Step 1: Return currently held container if one is open/held
      if (heldId && heldId !== targetId) {
        updatePillState(false);
        await returnContainerToPile(heldId);
      }

      // Step 2: Travel horizontally along rail to above target container (0.75s)
      const targetRefs = slotElements.get(targetId);
      const targetPile = getPileState(targetId);
      const travelDelta = targetPile.x - (currentCraneX ?? layout.stageW * 0.5);
      if (Math.abs(travelDelta) > 12) {
        setHookSway(travelDelta > 0 ? -4.2 : 4.2);
      }
      setCranePosition(targetPile.x, layout.minCable, TIMING.travelHoriz);
      await wait(Math.round(TIMING.travelHoriz * 0.65));
      setHookSway(0);
      await wait(Math.round(TIMING.travelHoriz * 0.35));

      // Step 3: Extend hoist cables & drop hook to just above container (0.56s)
      const targetSaddleY = targetPile.y - targetPile.h * 0.5 - layout.pileSpreaderDrop;
      const targetCableLen = getCableLenForSaddleY(targetSaddleY);
      setCranePosition(targetPile.x, Math.max(layout.minCable, targetCableLen - 16), TIMING.dropHook);
      await wait(TIMING.dropHook);

      // Step 4: Deploy steels.png 4-cable rig & dip hook into loop to latch
      attachRigging(targetId, { x: targetPile.x, y: targetSaddleY });
      playLatchClickSound();
      setHookSway(7.5);
      setCranePosition(targetPile.x, targetCableLen + 6, 180);
      await wait(180);
      setHookSway(0);
      setCranePosition(targetPile.x, targetCableLen, 180);
      await wait(180);

      // Step 5: Taut hook pull & hoist container + steels.png to top center (0.95s total)
      heldId = targetId;
      activeId = targetId;
      targetRefs.slot.classList.remove("is-hovered");
      targetRefs.slot.style.setProperty("--hover-rx", "0deg");
      targetRefs.slot.style.setProperty("--hover-ry", "0deg");
      targetRefs.slot.classList.add("is-lifted");
      targetRefs.slot.style.zIndex = "30";
      startRiggingLoop();
      playChainPullSound(TIMING.hoistUp);

      const tugMs = 150;
      const hoistRemainingMs = TIMING.hoistUp - tugMs;
      const hoistDelta = layout.liftX - targetPile.x;

      // Initial taut-cable pull off the yard stack
      setCranePosition(targetPile.x, Math.max(layout.minCable, targetCableLen - 12), tugMs);
      applyContainerState(
        targetId,
        {
          ...targetPile,
          y: targetPile.y - 10,
          rz: targetPile.rz * 0.5,
        },
        tugMs
      );
      if (Math.abs(hoistDelta) > 12) {
        setHookSway(hoistDelta > 0 ? -2.4 : 2.4);
      }
      await wait(tugMs);

      // Pull smoothly up to top center & straighten
      setCranePosition(layout.liftX, layout.minCable, hoistRemainingMs);
      applyContainerState(targetId, getLiftedState(), hoistRemainingMs);
      await wait(Math.round(hoistRemainingMs * 0.65));
      setHookSway(0);
      await wait(Math.round(hoistRemainingMs * 0.35));
      stopRiggingLoop();
      drawSteelsRig();

      // Step 6: Swing doors open (-122deg / +122deg) over 0.75s & reveal interior
      playGateOpenSound();
      targetRefs.slot.classList.add("is-doors-open");
      setContainerOpenState(targetId, true);
      updatePillState(true);
      trackDepot("container_open", targetId);
      await wait(TIMING.openDoors);

      // Step 7: Move keyboard focus to content heading
      if (targetRefs.heading) {
        targetRefs.heading.focus({ preventScroll: true });
      }
    } finally {
      flushQueue();
    }
  }

  async function runDropSequence() {
    isSequenceRunning = true;
    setActiveNav(null);
    updatePillState(false);

    try {
      const prevId = heldId;
      if (prevId) {
        trackDepot("container_drop", prevId);
        await returnContainerToPile(prevId);
      }

      // Return trolley & crane hook back to center stand position
      const standX = layout.stageW * 0.5;
      const returnDelta = standX - (currentCraneX ?? standX);
      if (Math.abs(returnDelta) > 12) {
        setHookSway(returnDelta > 0 ? -3.4 : 3.4);
        setCranePosition(standX, layout.minCable, 550);
        await wait(340);
        setHookSway(0);
        await wait(210);
      } else {
        setCranePosition(standX, layout.minCable, 200);
        await wait(200);
      }

      activeId = null;
      heldId = null;
      if (prevId) {
        const prevRefs = slotElements.get(prevId);
        if (prevRefs && prevRefs.trigger) {
          prevRefs.trigger.focus({ preventScroll: true });
        }
      }
    } finally {
      flushQueue();
    }
  }

  function pickContainer(id) {
    if (!CONTAINERS[id]) return;

    if (isSequenceRunning) {
      queuedId = id;
      setActiveNav(id);
      return;
    }

    if (activeId === id && heldId === id) {
      const refs = slotElements.get(id);
      if (refs && refs.heading) {
        refs.heading.focus({ preventScroll: true });
      }
      return;
    }

    runPickSequence(id);
  }

  function dropContainer() {
    if (isSequenceRunning) {
      queuedId = DROP_ACTION;
      setActiveNav(null);
      return;
    }
    if (!heldId) return;
    runDropSequence();
  }

  // ===========================
  // Event Wiring
  // ===========================
  for (const [id, refs] of slotElements.entries()) {
    refs.slot.addEventListener("pointermove", (e) => {
      if (id === heldId || id === attachedId || prefersReducedMotion()) return;
      const rect = refs.slot.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      const ny = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
      refs.slot.classList.add("is-hovered");
      refs.slot.style.setProperty("--hover-rx", `${(-ny * 7.5).toFixed(2)}deg`);
      refs.slot.style.setProperty("--hover-ry", `${(nx * 9.5).toFixed(2)}deg`);
    });

    refs.slot.addEventListener("pointerleave", () => {
      refs.slot.classList.remove("is-hovered");
      refs.slot.style.setProperty("--hover-rx", "0deg");
      refs.slot.style.setProperty("--hover-ry", "0deg");
    });

    refs.trigger.addEventListener("click", () => {
      ensureAudioContext();
      pickContainer(id);
    });
  }

  for (const btn of navButtons) {
    btn.addEventListener("click", () => {
      ensureAudioContext();
      pickContainer(btn.dataset.section);
    });
  }

  for (const link of navTargets) {
    link.addEventListener("click", (e) => {
      const target = link.dataset.navTarget;
      if (target && CONTAINERS[target]) {
        e.preventDefault();
        ensureAudioContext();
        pickContainer(target);
      }
    });
  }

  if (pickPillEl) {
    pickPillEl.addEventListener("click", () => {
      ensureAudioContext();
      dropContainer();
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      ensureAudioContext();
      dropContainer();
    }
  });

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    layoutAllContainers();
    updateAllScrollFades();
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      loadAndPaintAllContainerTextures();
      updateAllScrollFades();
    }, 150);
  });

  // Interior About tabs, Projects prev/next pagination, & inner scroll edge fades
  for (const tabBtn of document.querySelectorAll(".about-tab-btn[data-about-tab]")) {
    tabBtn.addEventListener("click", () => {
      renderAboutTab(tabBtn.dataset.aboutTab);
    });
  }

  const projPrevBtn = document.getElementById("proj-prev-btn");
  const projNextBtn = document.getElementById("proj-next-btn");
  if (projPrevBtn) {
    projPrevBtn.addEventListener("click", () => renderProjectPage(currentProjectIdx - 1));
  }
  if (projNextBtn) {
    projNextBtn.addEventListener("click", () => renderProjectPage(currentProjectIdx + 1));
  }

  for (const scrollEl of document.querySelectorAll(".chamber-scroll")) {
    scrollEl.addEventListener("scroll", () => updateScrollFade(scrollEl), { passive: true });
  }

  // ===========================
  // Initialize Depot (Sea Arrival Intro -> Idle Float -> Crane on Click)
  // ===========================
  renderAboutTab("summary");
  renderProjectPage(0);
  hydrateDepotFromBackend();
  discoverAndPreloadAudioTracks();
  layoutAllContainers();
  loadCraneHookTexture();
  loadSteelsTexture();
  loadAndPaintAllContainerTextures();
  updatePillState(false);
  updateAllScrollFades();
  startSeaExperience();
})();
