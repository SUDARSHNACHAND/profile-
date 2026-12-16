/**
 * Reusable Paper Plane Notification Component (Zero Dependencies)
 *
 * Plays automatically on page load after `startDelayMs` using `window.notificationConfig`.
 * Also exposes `notify(config)` and `dismiss()` globally (and on `window.PaperPlaneNotify`)
 * so external dashboards can update and trigger notifications without modifying this file.
 */
((global) => {
  "use strict";

  const SESSION_KEY = "ppn_shown_in_session";

  const FALLBACK_CONFIG = {
    title: "Run these commands",
    commands: ["git clone portfolio", "sudhanfetch", "projects", "skills", "resume"],
    speed: 6,
    startDelayMs: 500,
    showOnce: false,
  };

  let wrapperEl = null;
  let noteEl = null;
  let titleEl = null;
  let closeBtnEl = null;
  let linesEl = null;
  let creasesEl = null;
  let planeEl = null;

  let activeRunId = 0;
  let dismissedManually = false;
  let activePlaneAnim = null;
  let activeUnfoldAnim = null;
  const activeTimers = new Set();

  const reducedMotionQuery =
    typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;

  function prefersReducedMotion() {
    return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  }

  function clamp(num, min, max) {
    return Math.min(max, Math.max(min, num));
  }

  function scheduleTimeout(fn, delayMs) {
    const id = setTimeout(() => {
      activeTimers.delete(id);
      fn();
    }, delayMs);
    activeTimers.add(id);
    return id;
  }

  function clearAllTimers() {
    for (const id of activeTimers) {
      clearTimeout(id);
    }
    activeTimers.clear();
  }

  function waitCancelable(ms, runId) {
    return new Promise((resolve) => {
      if (runId !== activeRunId) {
        resolve(false);
        return;
      }
      scheduleTimeout(() => {
        resolve(runId === activeRunId);
      }, ms);
    });
  }

  function wasShownThisSession() {
    try {
      return sessionStorage.getItem(SESSION_KEY) === "1";
    } catch (_err) {
      return false;
    }
  }

  function markShownThisSession() {
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch (_err) {
      // Ignore storage access errors safely
    }
  }

  // ===========================
  // Component DOM Setup
  // ===========================
  function ensureDom() {
    if (wrapperEl && planeEl) return;

    wrapperEl = document.createElement("div");
    wrapperEl.className = "ppn-wrapper";
    wrapperEl.setAttribute("aria-live", "polite");
    wrapperEl.setAttribute("aria-atomic", "false");

    noteEl = document.createElement("article");
    noteEl.className = "ppn-note";
    noteEl.hidden = true;

    creasesEl = document.createElement("div");
    creasesEl.className = "ppn-creases";
    creasesEl.setAttribute("aria-hidden", "true");
    creasesEl.innerHTML =
      '<span class="ppn-crease-v"></span><span class="ppn-crease-h"></span>';

    const headerEl = document.createElement("header");
    headerEl.className = "ppn-header";

    titleEl = document.createElement("h3");
    titleEl.className = "ppn-title";

    closeBtnEl = document.createElement("button");
    closeBtnEl.className = "ppn-close";
    closeBtnEl.type = "button";
    closeBtnEl.setAttribute("aria-label", "Close notification");
    closeBtnEl.textContent = "×";
    closeBtnEl.addEventListener("click", dismiss);

    headerEl.append(titleEl, closeBtnEl);

    const bodyEl = document.createElement("div");
    bodyEl.className = "ppn-body";

    linesEl = document.createElement("ul");
    linesEl.className = "ppn-lines";
    bodyEl.appendChild(linesEl);

    noteEl.append(creasesEl, headerEl, bodyEl);
    wrapperEl.appendChild(noteEl);

    planeEl = document.createElement("div");
    planeEl.className = "ppn-plane";
    planeEl.hidden = true;
    planeEl.setAttribute("aria-hidden", "true");
    planeEl.innerHTML = [
      '<svg viewBox="0 0 64 48" width="64" height="48" fill="none">',
      '  <polygon points="2,18 62,16 22,26" fill="#ffffff" />',
      '  <polygon points="26,33 62,16 44,44" fill="#dce4ef" />',
      '  <polygon points="22,26 62,16 26,33" fill="#94a3b8" />',
      "</svg>",
    ].join("");

    document.body.append(wrapperEl, planeEl);
  }

  function cancelActiveTimeline() {
    activeRunId += 1;
    clearAllTimers();

    if (activePlaneAnim) {
      try {
        activePlaneAnim.cancel();
      } catch (_err) {}
      activePlaneAnim = null;
    }

    if (activeUnfoldAnim) {
      try {
        activeUnfoldAnim.cancel();
      } catch (_err) {}
      activeUnfoldAnim = null;
    }

    if (planeEl) {
      planeEl.hidden = true;
      planeEl.style.transform = "";
    }
    if (creasesEl) {
      creasesEl.classList.remove("is-fading");
    }
    if (noteEl) {
      noteEl.style.transform = "";
      noteEl.style.opacity = "";
      noteEl.style.visibility = "";
    }
  }

  function dismiss() {
    dismissedManually = true;
    cancelActiveTimeline();
    if (noteEl) {
      noteEl.hidden = true;
    }
  }

  // ===========================
  // Timeline: Plane -> Unfold -> Type
  // ===========================
  function buildNoteLines(commands, prefilled) {
    linesEl.innerHTML = "";
    const refs = [];

    const safeCommands = commands.length > 0 ? commands : [""];
    for (const cmd of safeCommands) {
      const li = document.createElement("li");
      li.className = "ppn-line";

      const promptSpan = document.createElement("span");
      promptSpan.className = "ppn-prompt";
      promptSpan.textContent = "$";
      promptSpan.style.opacity = prefilled ? "" : "0";

      const cmdSpan = document.createElement("span");
      cmdSpan.className = "ppn-cmd";
      cmdSpan.textContent = prefilled ? cmd : "";

      li.append(promptSpan, cmdSpan);
      linesEl.appendChild(li);
      refs.push({ li, promptSpan, cmdSpan, text: cmd });
    }

    return refs;
  }

  async function typeCommands(lineRefs, speed, runId) {
    const clampedSpeed = clamp(Number(speed) || FALLBACK_CONFIG.speed, 1, 10);
    const baseDelay = 115 - clampedSpeed * 9.5; // ~105ms at 1 -> ~20ms at 10

    const caret = document.createElement("span");
    caret.className = "ppn-caret";
    caret.setAttribute("aria-hidden", "true");

    for (let i = 0; i < lineRefs.length; i++) {
      if (runId !== activeRunId || !isTerminalOpenAndVisible()) return false;
      const item = lineRefs[i];
      item.promptSpan.style.opacity = "";
      item.cmdSpan.textContent = "";
      item.li.appendChild(caret);

      for (let c = 0; c < item.text.length; c++) {
        if (runId !== activeRunId || !isTerminalOpenAndVisible()) return false;
        item.cmdSpan.textContent += item.text[c];
        const jitter = baseDelay * (0.65 + Math.random() * 0.7);
        const ok = await waitCancelable(jitter, runId);
        if (!ok || !isTerminalOpenAndVisible()) return false;
      }

      if (i < lineRefs.length - 1) {
        const ok = await waitCancelable(260, runId);
        if (!ok) return false;
        if (caret.parentNode === item.li) {
          item.li.removeChild(caret);
        }
      }
    }

    const ok = await waitCancelable(220, runId);
    if (!ok) return false;
    if (caret.parentNode) {
      caret.parentNode.removeChild(caret);
    }
    return true;
  }

  function resolveConfig(overrides = {}) {
    const globalCfg =
      global.notificationConfig && typeof global.notificationConfig === "object"
        ? global.notificationConfig
        : {};

    const cleanOverrides =
      overrides && typeof overrides === "object"
        ? Object.fromEntries(Object.entries(overrides).filter(([, v]) => v !== undefined))
        : {};

    return {
      ...FALLBACK_CONFIG,
      ...globalCfg,
      ...cleanOverrides,
    };
  }

  function isTerminalOpenAndVisible() {
    const term = document.getElementById("terminal-window");
    const dash = document.getElementById("dashboard-panel");
    const lock = document.getElementById("lockscreen-overlay");
    const wp = document.getElementById("wp-modal-backdrop");
    const appModal = document.getElementById("home-app-modal-backdrop");
    return Boolean(
      term &&
      !term.hidden &&
      (!dash || dash.hidden) &&
      (!lock || lock.hidden) &&
      (!wp || wp.hidden) &&
      (!appModal || appModal.hidden)
    );
  }

  async function notify(configOverrides = {}) {
    if (!isTerminalOpenAndVisible()) {
      return;
    }
    dismissedManually = false;
    ensureDom();
    cancelActiveTimeline();

    const runId = activeRunId;
    const cfg = resolveConfig(configOverrides);
    const commands = Array.isArray(cfg.commands)
      ? cfg.commands.map((c) => String(c).trim()).filter(Boolean)
      : [...FALLBACK_CONFIG.commands];

    titleEl.textContent = cfg.title || FALLBACK_CONFIG.title;

    // Measure exact centered note landing coordinates before flying
    buildNoteLines(commands, true);
    noteEl.hidden = false;
    noteEl.style.visibility = "hidden";
    noteEl.style.transform = "none";
    noteEl.style.opacity = "0";

    const noteRect = noteEl.getBoundingClientRect();
    const landX = noteRect.left + noteRect.width * 0.5;
    const landY = noteRect.top + noteRect.height * 0.5;

    markShownThisSession();

    if (prefersReducedMotion()) {
      noteEl.style.visibility = "visible";
      noteEl.style.opacity = "1";
      noteEl.style.transform = "";
      return;
    }

    // Empty commands for handwriting animation while keeping height identical
    const lineRefs = buildNoteLines(commands, false);

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const startX = -88;
    const startY = vh + 64;
    const tx = landX - 32;
    const ty = landY - 24;

    // 5-keyframe curved flight from bottom-left to exact screen center
    const k0 = `translate(${startX}px, ${startY}px) rotate(-32deg) scale(0.95)`;
    const k1 = `translate(${startX + (tx - startX) * 0.3}px, ${
      startY + (ty - startY) * 0.54
    }px) rotate(-30deg) scale(1.06)`;
    const k2 = `translate(${startX + (tx - startX) * 0.62}px, ${Math.max(
      20,
      ty - vh * 0.14
    )}px) rotate(-14deg) scale(1.04)`;
    const k3 = `translate(${startX + (tx - startX) * 0.85}px, ${
      ty + 28
    }px) rotate(10deg) scale(0.9)`;
    const k4 = `translate(${tx}px, ${ty}px) rotate(-4deg) scale(0.75)`;

    planeEl.hidden = false;
    activePlaneAnim = planeEl.animate(
      [
        { offset: 0, transform: k0, opacity: 1 },
        { offset: 0.27, transform: k1, opacity: 1 },
        { offset: 0.56, transform: k2, opacity: 1 },
        { offset: 0.81, transform: k3, opacity: 1 },
        { offset: 1, transform: k4, opacity: 1 },
      ],
      {
        duration: 1600,
        easing: "cubic-bezier(0.45, 0.05, 0.4, 1)",
        fill: "forwards",
      }
    );

    try {
      await activePlaneAnim.finished;
    } catch (_err) {
      return;
    }
    if (runId !== activeRunId || !isTerminalOpenAndVisible()) {
      cancelActiveTimeline();
      return;
    }

    // Step 2: Plane disappears, note unfolds in 3D with perspective(800px) & fading creases
    planeEl.hidden = true;
    activePlaneAnim = null;

    noteEl.style.visibility = "visible";
    creasesEl.classList.remove("is-fading");
    void creasesEl.offsetWidth;
    creasesEl.classList.add("is-fading");

    activeUnfoldAnim = noteEl.animate(
      [
        {
          offset: 0,
          transform: "perspective(800px) rotateX(-85deg) rotateZ(-12deg) scale(0.25)",
          opacity: 0,
        },
        {
          offset: 0.38,
          transform: "perspective(800px) rotateX(-50deg) rotateZ(-4deg) scale(0.6)",
          opacity: 0.78,
        },
        {
          offset: 0.76,
          transform: "perspective(800px) rotateX(16deg) rotateZ(1deg) scale(1.02)",
          opacity: 1,
        },
        {
          offset: 1,
          transform: "none",
          opacity: 1,
        },
      ],
      {
        duration: 850,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "forwards",
      }
    );

    try {
      await activeUnfoldAnim.finished;
    } catch (_err) {
      return;
    }
    if (runId !== activeRunId || !isTerminalOpenAndVisible()) {
      cancelActiveTimeline();
      if (noteEl) noteEl.hidden = true;
      return;
    }

    activeUnfoldAnim = null;
    noteEl.style.transform = "";
    noteEl.style.opacity = "";

    // Step 3: Type commands character-by-character
    await typeCommands(lineRefs, cfg.speed, runId);
  }

  function triggerForTerminal(configOverrides = {}) {
    if (!isTerminalOpenAndVisible()) return;
    dismissedManually = false;
    const cfg = resolveConfig(configOverrides);
    if (cfg.showOnce && wasShownThisSession()) {
      return;
    }
    cancelActiveTimeline();
    const delay = clamp(Number(cfg.startDelayMs) || 0, 0, 10000);
    scheduleTimeout(() => {
      if (!dismissedManually && isTerminalOpenAndVisible()) {
        notify(cfg);
      }
    }, delay);
  }

  async function autoStartOnLoad() {
    if (global.SiteSync && global.SiteSync.ready) {
      try {
        await Promise.race([
          global.SiteSync.ready,
          new Promise((resolve) => setTimeout(resolve, 450)),
        ]);
      } catch (_err) {}
    }

    if (dismissedManually || !isTerminalOpenAndVisible()) {
      return;
    }

    triggerForTerminal();
  }

  if (document.readyState === "complete") {
    autoStartOnLoad();
  } else {
    window.addEventListener("load", autoStartOnLoad, { once: true });
  }

  global.notify = notify;
  global.dismiss = dismiss;
  global.PaperPlaneNotify = {
    notify,
    dismiss,
    triggerForTerminal,
    isTerminalOpen: isTerminalOpenAndVisible,
  };
})(window);
