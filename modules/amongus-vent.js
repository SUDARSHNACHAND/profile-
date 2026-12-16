((global) => {
  "use strict";

  const WALK_RAW_SRC = "fun%20action/amoung%20us%20.jpeg";
  const VENT_RAW_SRC = "fun%20action/vent%20to%20also%20vent%20out.jpeg";

  let walkCutoutSrc = WALK_RAW_SRC;
  let ventCutoutSrc = VENT_RAW_SRC;
  let stageEl = null;
  let activeRunId = 0;
  let sharedAudioCtx = null;
  const activeTimers = new Set();

  function loadTransparentCutout(rawSrc) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const w = img.naturalWidth;
          const h = img.naturalHeight;
          if (!w || !h) return resolve(rawSrc);
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          if (!ctx) return resolve(rawSrc);
          ctx.drawImage(img, 0, 0);
          const imgData = ctx.getImageData(0, 0, w, h);
          const d = imgData.data;
          const total = w * h;
          const visited = new Uint8Array(total);
          const queue = new Int32Array(total);
          let head = 0;
          let tail = 0;

          const isBg = (idx) => {
            const o = idx * 4;
            const r = d[o];
            const g = d[o + 1];
            const b = d[o + 2];
            const mx = Math.max(r, g, b);
            const mn = Math.min(r, g, b);
            return mx >= 216 && mn >= 205 && mx - mn <= 28;
          };

          const push = (idx) => {
            if (idx < 0 || idx >= total || visited[idx]) return;
            visited[idx] = 1;
            if (isBg(idx)) {
              queue[tail++] = idx;
            }
          };

          for (let x = 0; x < w; x++) {
            push(x);
            push((h - 1) * w + x);
          }
          for (let y = 1; y < h - 1; y++) {
            push(y * w);
            push(y * w + (w - 1));
          }

          while (head < tail) {
            const cur = queue[head++];
            d[cur * 4 + 3] = 0;
            const x = cur % w;
            const y = (cur - x) / w;
            if (x > 0) push(cur - 1);
            if (x < w - 1) push(cur + 1);
            if (y > 0) push(cur - w);
            if (y < h - 1) push(cur + w);
          }

          ctx.putImageData(imgData, 0, 0);
          resolve(canvas.toDataURL("image/png"));
        } catch (_err) {
          resolve(rawSrc);
        }
      };
      img.onerror = () => resolve(rawSrc);
      img.src = rawSrc;
    });
  }

  function clearStepTimers() {
    for (const id of activeTimers) clearTimeout(id);
    activeTimers.clear();
  }

  function scheduleRunTimer(fn, ms, runId) {
    const id = setTimeout(() => {
      activeTimers.delete(id);
      if (runId === activeRunId) fn();
    }, ms);
    activeTimers.add(id);
  }

  function getVolumeGain() {
    return global.VolumeControl ? global.VolumeControl.getState().effective : 0.8;
  }

  function ensureAudioCtx() {
    const vol = getVolumeGain();
    if (!vol || vol <= 0) return null;
    const Ctor = global.AudioContext || global.webkitAudioContext;
    if (!Ctor) return null;
    if (!sharedAudioCtx) sharedAudioCtx = new Ctor();
    if (sharedAudioCtx.state === "suspended") {
      sharedAudioCtx.resume().catch(() => {});
    }
    return { ctx: sharedAudioCtx, vol };
  }

  function playStepSound() {
    try {
      const audio = ensureAudioCtx();
      if (!audio) return;
      const { ctx, vol } = audio;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.045);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(Math.max(0.01, vol * 0.055), now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    } catch (_err) {}
  }

  function playVentSound(kind) {
    try {
      const audio = ensureAudioCtx();
      if (!audio) return;
      const { ctx, vol } = audio;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === "exit" ? "triangle" : "sawtooth";
      if (kind === "enter") {
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.exponentialRampToValueAtTime(115, now + 0.18);
      } else {
        osc.frequency.setValueAtTime(135, now);
        osc.frequency.exponentialRampToValueAtTime(390, now + 0.18);
      }
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(Math.max(0.02, vol * 0.14), now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    } catch (_err) {}
  }

  function ensureStage() {
    if (stageEl && document.body.contains(stageEl)) return stageEl;
    stageEl = document.getElementById("amongus-stage");
    if (!stageEl) {
      stageEl = document.createElement("div");
      stageEl.id = "amongus-stage";
      stageEl.className = "amongus-stage";
      stageEl.setAttribute("aria-hidden", "true");
      stageEl.hidden = true;
      document.body.appendChild(stageEl);
    }
    return stageEl;
  }

  function cancel() {
    activeRunId += 1;
    clearStepTimers();
    if (stageEl) {
      stageEl.hidden = true;
      stageEl.innerHTML = "";
    }
  }

  function shouldReduceMotion() {
    if (document.documentElement.classList.contains("dash-reduce-motion")) return true;
    return (
      typeof global.matchMedia === "function" &&
      global.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function getTerminalAnchorRect() {
    const icon =
      document.querySelector("#desktop-terminal-launch .desktop-shortcut-icon") ||
      document.getElementById("desktop-terminal-launch");
    if (icon) {
      const r = icon.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return r;
    }
    return { left: 42, top: 64, width: 48, height: 48, right: 90, bottom: 112 };
  }

  function wait(ms, runId) {
    return new Promise((resolve) => {
      scheduleRunTimer(() => resolve(true), ms, runId);
      setTimeout(() => {
        if (runId !== activeRunId) resolve(false);
      }, ms + 5);
    });
  }

  function spawnDustPuff(x, y) {
    if (!stageEl || stageEl.hidden) return;
    const dust = document.createElement("span");
    dust.className = "amongus-dust";
    dust.style.left = `${Math.round(x)}px`;
    dust.style.top = `${Math.round(y)}px`;
    stageEl.appendChild(dust);
    const anim = dust.animate(
      [
        { opacity: 0.72, transform: "translate(-50%, -50%) scale(0.45)" },
        { opacity: 0, transform: "translate(-50%, -85%) scale(1.45)" },
      ],
      { duration: 360, easing: "ease-out", fill: "forwards" }
    );
    anim.onfinish = () => dust.remove();
  }

  function createSpriteEls(ventLeft, ventTop) {
    const stage = ensureStage();
    stage.innerHTML = "";
    stage.hidden = false;

    const ventMask = document.createElement("div");
    ventMask.className = "amongus-vent-mask";
    ventMask.style.left = `${Math.round(ventLeft)}px`;
    ventMask.style.top = `${Math.round(ventTop)}px`;

    const ventImg = document.createElement("img");
    ventImg.className = "amongus-vent-img";
    ventImg.src = ventCutoutSrc;
    ventImg.alt = "";
    ventMask.appendChild(ventImg);

    const shadow = document.createElement("div");
    shadow.className = "amongus-shadow";

    const walker = document.createElement("div");
    walker.className = "amongus-walker";

    const walkerImg = document.createElement("img");
    walkerImg.className = "amongus-walker-img";
    walkerImg.src = walkCutoutSrc;
    walkerImg.alt = "";
    walker.appendChild(walkerImg);

    stage.append(ventMask, shadow, walker);
    return { stage, ventMask, shadow, walker, walkerImg };
  }

  /**
   * Builds authentic Among Us 2D bouncy squash-and-stretch stride keyframes
   * paired with synchronized ground shadow keyframes.
   */
  function buildGameWalkTracks(startX, startY, endX, endY, numSteps, facingLeft, trailDirX) {
    const dirSign = facingLeft ? -1 : 1;
    const subSamples = numSteps * 2;
    const walkerFrames = [];
    const shadowFrames = [];
    const stepOffsets = [];

    for (let i = 0; i <= subSamples; i++) {
      const t = i / subSamples;
      const px = startX + (endX - startX) * t;
      const py = startY + (endY - startY) * t;
      const isGround = i % 2 === 0;
      const stepIdx = Math.floor(i / 2);
      const side = stepIdx % 2 === 0 ? -1 : 1;

      if (isGround) {
        const tilt = i === subSamples ? 0 : side * 7;
        const sx = dirSign * 1.07;
        const sy = 0.89;
        walkerFrames.push({
          offset: t,
          opacity: 1,
          transform: `translate3d(${px}px, ${py}px, 0) translate(-50%, -50%) rotate(${tilt}deg) scale(${sx}, ${sy})`,
        });
        shadowFrames.push({
          offset: t,
          opacity: 0.58,
          transform: `translate3d(${px}px, ${py + 25}px, 0) translate(-50%, -50%) scale(1.06, 1)`,
        });
        if (i < subSamples) {
          stepOffsets.push({ t, x: px + trailDirX * 8, y: py + 23 });
        }
      } else {
        const tilt = side * -3;
        const sx = dirSign * 0.94;
        const sy = 1.09;
        walkerFrames.push({
          offset: t,
          opacity: 1,
          transform: `translate3d(${px}px, ${py - 12}px, 0) translate(-50%, -50%) rotate(${tilt}deg) scale(${sx}, ${sy})`,
        });
        shadowFrames.push({
          offset: t,
          opacity: 0.36,
          transform: `translate3d(${px}px, ${py + 25}px, 0) translate(-50%, -50%) scale(0.76, 0.85)`,
        });
      }
    }

    return { walkerFrames, shadowFrames, stepOffsets };
  }

  async function playEnter({ onOpenTerminal } = {}) {
    cancel();
    const runId = activeRunId;

    if (shouldReduceMotion()) {
      if (typeof onOpenTerminal === "function") onOpenTerminal();
      return;
    }

    await new Promise((r) => requestAnimationFrame(r));
    if (runId !== activeRunId) return;

    const r = getTerminalAnchorRect();
    const cx = r.left + r.width * 0.5;
    const cy = r.top + r.height * 0.5;
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 800;

    const { ventMask, shadow, walker } = createSpriteEls(cx, cy);
    ventMask.style.opacity = "0";
    ventMask.style.transform = "translate(-50%, -50%) scale(0.35)";

    const isCompact = vw <= 520;
    const startX = Math.min(vw - 38, Math.max(cx + (isCompact ? 96 : 150), vw * 0.28));
    const startY = vh + 38;
    const endX = cx + 12;
    const endY = cy + 28;
    const walkDuration = 1480;

    const { walkerFrames, shadowFrames, stepOffsets } = buildGameWalkTracks(
      startX,
      startY,
      endX,
      endY,
      10,
      true,
      1
    );

    stepOffsets.forEach((st) => {
      scheduleRunTimer(
        () => {
          spawnDustPuff(st.x, st.y);
          playStepSound();
        },
        Math.round(st.t * walkDuration),
        runId
      );
    });

    shadow.animate(shadowFrames, { duration: walkDuration, easing: "linear", fill: "forwards" });
    const walkAnim = walker.animate(walkerFrames, {
      duration: walkDuration,
      easing: "linear",
      fill: "forwards",
    });

    try {
      await walkAnim.finished;
    } catch (_e) {
      return;
    }
    if (runId !== activeRunId) return;

    // Brief Among Us idle settle beside Terminal before venting
    const idlePause = await wait(160, runId);
    if (!idlePause) return;

    // Mask Vent right over the Terminal app icon
    playVentSound("enter");
    ventMask.animate(
      [
        { opacity: 0, transform: "translate(-50%, -50%) scale(0.28)" },
        { opacity: 1, transform: "translate(-50%, -50%) scale(1.14)" },
        { opacity: 1, transform: "translate(-50%, -50%) scale(1)" },
      ],
      { duration: 280, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }
    );

    const openWait = await wait(160, runId);
    if (!openWait) return;

    shadow.animate(
      [{ opacity: 0.55 }, { opacity: 0 }],
      { duration: 260, easing: "ease-out", fill: "forwards" }
    );

    // Classic Among Us hop-up and dive INTO the masked Vent
    const diveAnim = walker.animate(
      [
        {
          opacity: 1,
          transform: `translate3d(${endX}px, ${endY}px, 0) translate(-50%, -50%) scale(-1.05, 0.9)`,
        },
        {
          opacity: 1,
          transform: `translate3d(${(endX + cx) * 0.5}px, ${cy - 22}px, 0) translate(-50%, -50%) rotate(-12deg) scale(-0.9, 1.12)`,
        },
        {
          opacity: 0,
          transform: `translate3d(${cx}px, ${cy + 4}px, 0) translate(-50%, -50%) rotate(-24deg) scale(-0.18, 0.22)`,
        },
      ],
      { duration: 480, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "forwards" }
    );

    try {
      await diveAnim.finished;
    } catch (_e) {
      return;
    }
    if (runId !== activeRunId) return;

    ventMask.animate(
      [
        { opacity: 1, transform: "translate(-50%, -50%) scale(1)" },
        { opacity: 0, transform: "translate(-50%, -50%) scale(0.75)" },
      ],
      { duration: 180, easing: "ease-in", fill: "forwards" }
    );

    const finishOk = await wait(120, runId);
    if (!finishOk) return;

    cancel();
    if (typeof onOpenTerminal === "function") onOpenTerminal();
  }

  async function playExit() {
    cancel();
    const runId = activeRunId;
    if (shouldReduceMotion()) return;

    await new Promise((r) => requestAnimationFrame(r));
    if (runId !== activeRunId) return;

    const r = getTerminalAnchorRect();
    const cx = r.left + r.width * 0.5;
    const cy = r.top + r.height * 0.5;
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 800;

    const { ventMask, shadow, walker } = createSpriteEls(cx, cy);
    walker.style.opacity = "0";
    shadow.style.opacity = "0";

    playVentSound("exit");
    ventMask.animate(
      [
        { opacity: 0, transform: "translate(-50%, -50%) scale(0.3)" },
        { opacity: 1, transform: "translate(-50%, -50%) scale(1.14)" },
        { opacity: 1, transform: "translate(-50%, -50%) scale(1)" },
      ],
      { duration: 280, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }
    );

    const peekOk = await wait(160, runId);
    if (!peekOk) return;

    const popX = cx + 14;
    const popY = cy + 28;
    shadow.animate(
      [
        { opacity: 0, transform: `translate3d(${cx}px, ${popY + 24}px, 0) translate(-50%, -50%) scale(0.4)` },
        { opacity: 0.58, transform: `translate3d(${popX}px, ${popY + 25}px, 0) translate(-50%, -50%) scale(1.06)` },
      ],
      { duration: 440, easing: "ease-out", fill: "forwards" }
    );

    const popAnim = walker.animate(
      [
        {
          opacity: 0,
          transform: `translate3d(${cx}px, ${cy}px, 0) translate(-50%, -50%) rotate(10deg) scale(0.22, 0.22)`,
        },
        {
          opacity: 1,
          transform: `translate3d(${popX}px, ${cy - 20}px, 0) translate(-50%, -50%) rotate(-6deg) scale(0.92, 1.14)`,
        },
        {
          opacity: 1,
          transform: `translate3d(${popX}px, ${popY}px, 0) translate(-50%, -50%) rotate(0deg) scale(1.1, 0.88)`,
        },
      ],
      { duration: 440, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }
    );

    try {
      await popAnim.finished;
    } catch (_e) {
      return;
    }
    if (runId !== activeRunId) return;

    ventMask.animate(
      [
        { opacity: 1, transform: "translate(-50%, -50%) scale(1)" },
        { opacity: 0, transform: "translate(-50%, -50%) scale(0.45)" },
      ],
      { duration: 280, easing: "ease-in", fill: "forwards" }
    );

    const endX = Math.min(vw - 36, Math.max(cx + 165, vw * 0.24));
    const endY = vh + 56;
    const runDuration = 1320;

    const { walkerFrames, shadowFrames, stepOffsets } = buildGameWalkTracks(
      popX,
      popY,
      endX,
      endY,
      9,
      false,
      -1
    );

    stepOffsets.forEach((st) => {
      scheduleRunTimer(
        () => {
          spawnDustPuff(st.x, st.y);
          playStepSound();
        },
        Math.round(st.t * runDuration),
        runId
      );
    });

    shadow.animate(shadowFrames, { duration: runDuration, easing: "linear", fill: "forwards" });
    const runAnim = walker.animate(walkerFrames, {
      duration: runDuration,
      easing: "linear",
      fill: "forwards",
    });

    try {
      await runAnim.finished;
    } catch (_e) {
      return;
    }
    if (runId === activeRunId) {
      cancel();
    }
  }

  function init() {
    ensureStage();
    Promise.all([
      loadTransparentCutout(WALK_RAW_SRC),
      loadTransparentCutout(VENT_RAW_SRC),
    ]).then(([wSrc, vSrc]) => {
      walkCutoutSrc = wSrc;
      ventCutoutSrc = vSrc;
    });
  }

  global.AmongUsVent = {
    init,
    playEnter,
    playExit,
    cancel,
    isPlaying: () => Boolean(stageEl && !stageEl.hidden),
  };
})(window);
