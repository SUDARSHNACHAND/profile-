((global) => {
  "use strict";

  let btnEl = null;
  let popoverEl = null;
  let sliderEl = null;
  let pctEl = null;
  let statusBadgeEl = null;
  let muteBtnEl = null;
  let testBtnEl = null;
  let sharedCtx = null;

  function clamp(v, min, max) {
    return Math.min(max, Math.max(min, v));
  }

  function getPrefsState() {
    const p = global.DashPrefs ? global.DashPrefs.get() : null;
    const volume = p && typeof p.volume === "number" ? clamp(Math.round(p.volume), 0, 100) : 80;
    const muted = Boolean(p && p.muted);
    return {
      volume,
      muted,
      effective: muted ? 0 : Number((volume / 100).toFixed(2)),
    };
  }

  function playStepChime(vol01) {
    if (!vol01 || vol01 <= 0) return;
    const Ctor = global.AudioContext || global.webkitAudioContext;
    if (!Ctor) return;
    try {
      if (!sharedCtx) sharedCtx = new Ctor();
      if (sharedCtx.state === "suspended") {
        sharedCtx.resume().catch(() => {});
      }
      const now = sharedCtx.currentTime;
      const osc = sharedCtx.createOscillator();
      const gain = sharedCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(520 + vol01 * 240, now);
      osc.frequency.exponentialRampToValueAtTime(660 + vol01 * 260, now + 0.08);
      const peak = Math.max(0.01, vol01 * 0.18);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      osc.connect(gain);
      gain.connect(sharedCtx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    } catch (_err) {
      // Ignore when browser blocks audio prior to user gesture
    }
  }

  function applyToMediaElements(effective) {
    try {
      document.querySelectorAll("audio, video").forEach((media) => {
        media.volume = clamp(effective, 0, 1);
        media.muted = effective <= 0;
      });
    } catch (_err) {}
  }

  function render() {
    const state = getPrefsState();
    applyToMediaElements(state.effective);

    if (btnEl) {
      btnEl.classList.toggle("is-muted", state.muted || state.volume === 0);
      btnEl.title = state.muted
        ? `Volume: Muted (${state.volume}%)`
        : `Volume: ${state.volume}%`;
      btnEl.setAttribute("aria-label", btnEl.title);

      const wave1 = btnEl.querySelector(".vol-wave-1");
      const wave2 = btnEl.querySelector(".vol-wave-2");
      const muteSlash = btnEl.querySelector(".vol-mute-cross");
      const isOff = state.muted || state.volume === 0;
      if (muteSlash) muteSlash.style.display = isOff ? "block" : "none";
      if (wave1) wave1.style.display = !isOff && state.volume > 0 ? "block" : "none";
      if (wave2) wave2.style.display = !isOff && state.volume >= 50 ? "block" : "none";
    }

    if (sliderEl && Number(sliderEl.value) !== state.volume) {
      sliderEl.value = String(state.volume);
    }
    if (sliderEl) {
      sliderEl.style.setProperty("--vol-pct", `${state.muted ? 0 : state.volume}%`);
    }
    if (pctEl) {
      pctEl.textContent = state.muted ? "Muted" : `${state.volume}%`;
    }
    if (statusBadgeEl) {
      if (state.muted || state.volume === 0) statusBadgeEl.textContent = "Muted";
      else if (state.volume < 35) statusBadgeEl.textContent = "Low";
      else if (state.volume < 75) statusBadgeEl.textContent = "Balanced";
      else statusBadgeEl.textContent = "High";
    }
    if (muteBtnEl) {
      muteBtnEl.textContent = state.muted ? "Unmute" : "Mute";
      muteBtnEl.setAttribute("aria-pressed", String(state.muted));
    }
  }

  function setVolume(nextVal, { playFeedback = false } = {}) {
    const clean = clamp(Math.round(Number(nextVal) || 0), 0, 100);
    if (global.DashPrefs) {
      global.DashPrefs.update({
        volume: clean,
        muted: clean === 0,
      });
    }
    const nextState = getPrefsState();
    global.dispatchEvent(new CustomEvent("sudhan:volumechange", { detail: nextState }));
    if (playFeedback && nextState.effective > 0) {
      playStepChime(nextState.effective);
    }
  }

  function toggleMute() {
    const cur = getPrefsState();
    const nextMuted = !cur.muted;
    const nextVol = nextMuted ? cur.volume : cur.volume === 0 ? 65 : cur.volume;
    if (global.DashPrefs) {
      global.DashPrefs.update({ muted: nextMuted, volume: nextVol });
    }
    const nextState = getPrefsState();
    global.dispatchEvent(new CustomEvent("sudhan:volumechange", { detail: nextState }));
    if (!nextState.muted && nextState.effective > 0) {
      playStepChime(nextState.effective);
    }
  }

  function togglePopover(forceState) {
    if (!popoverEl || !btnEl) return;
    const open = typeof forceState === "boolean" ? forceState : popoverEl.hidden;
    popoverEl.hidden = !open;
    btnEl.setAttribute("aria-expanded", String(open));
  }

  function init({ onOpenPopover } = {}) {
    btnEl = document.getElementById("panel-volume-btn");
    popoverEl = document.getElementById("volume-popover");
    sliderEl = document.getElementById("vol-slider");
    pctEl = document.getElementById("vol-percent-text");
    statusBadgeEl = document.getElementById("vol-level-badge");
    muteBtnEl = document.getElementById("vol-mute-btn");
    testBtnEl = document.getElementById("vol-test-btn");

    if (btnEl) {
      btnEl.addEventListener("click", (e) => {
        e.stopPropagation();
        if (typeof onOpenPopover === "function") onOpenPopover();
        togglePopover();
      });
    }

    if (sliderEl) {
      sliderEl.addEventListener("input", () => {
        setVolume(sliderEl.value, { playFeedback: false });
      });
      sliderEl.addEventListener("change", () => {
        setVolume(sliderEl.value, { playFeedback: true });
      });
    }

    const decBtn = document.getElementById("vol-dec-btn");
    const incBtn = document.getElementById("vol-inc-btn");
    if (decBtn) {
      decBtn.addEventListener("click", () => {
        setVolume(getPrefsState().volume - 10, { playFeedback: true });
      });
    }
    if (incBtn) {
      incBtn.addEventListener("click", () => {
        setVolume(getPrefsState().volume + 10, { playFeedback: true });
      });
    }
    if (muteBtnEl) muteBtnEl.addEventListener("click", toggleMute);
    if (testBtnEl) {
      testBtnEl.addEventListener("click", () => {
        const st = getPrefsState();
        if (st.muted || st.effective <= 0) {
          if (global.DashPrefs) global.DashPrefs.update({ muted: false, volume: Math.max(50, st.volume) });
        }
        playStepChime(getPrefsState().effective);
      });
    }

    document.addEventListener("click", (e) => {
      if (
        popoverEl &&
        !popoverEl.hidden &&
        !popoverEl.contains(e.target) &&
        btnEl &&
        !btnEl.contains(e.target)
      ) {
        togglePopover(false);
      }
    });

    if (global.DashPrefs) global.DashPrefs.subscribe(render);
    render();
  }

  global.VolumeControl = {
    init,
    togglePopover,
    isOpen: () => Boolean(popoverEl && !popoverEl.hidden),
    setVolume,
    toggleMute,
    getState: getPrefsState,
    playStepChime,
  };
})(window);
