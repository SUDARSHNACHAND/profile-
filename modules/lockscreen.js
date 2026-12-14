((global) => {
  "use strict";

  let overlayEl = null;
  let wpImgEl = null;
  let clockEl = null;
  let dateEl = null;
  let avatarImgEl = null;
  let batBadgeEl = null;
  let netBadgeEl = null;
  let clockTimer = null;
  let powerHandler = null;
  let unlockHandler = null;

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function updateClock() {
    if (!clockEl || !dateEl) return;
    const now = new Date();
    clockEl.textContent = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
    dateEl.textContent = now.toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
    });
  }

  function sync() {
    if (!overlayEl) return;
    const prefs = global.DashPrefs ? global.DashPrefs.get() : null;
    if (prefs) {
      if (wpImgEl && global.WallpaperManager) {
        global.WallpaperManager.applyWallpaperToImageEl(wpImgEl, prefs.wallpaperLock);
      }
      if (avatarImgEl) {
        avatarImgEl.src =
          (global.DashPrefs && global.DashPrefs.DEFAULT_LOCK_PROFILE) ||
          "wallpaper%20linux/professional%20dp.jpeg";
      }
    }

    if (batBadgeEl && global.BatteryMonitor) {
      const b = global.BatteryMonitor.getState();
      batBadgeEl.textContent = b.available ? `${b.levelPct}%${b.charging ? " ⚡" : ""}` : "BAT N/A";
      batBadgeEl.title = b.statusLabel;
    }

    if (netBadgeEl && global.NetworkMonitor) {
      const n = global.NetworkMonitor.getState();
      netBadgeEl.textContent = n.info.online
        ? n.info.effectiveType
          ? n.info.effectiveType.toUpperCase()
          : "Online"
        : "Offline";
    }
  }

  function lock() {
    if (!overlayEl) return;
    if (typeof global.dismiss === "function") global.dismiss();
    if (global.AmongUsVent) global.AmongUsVent.cancel();
    const wpToast = document.getElementById("wp-toast");
    if (wpToast) wpToast.hidden = true;
    const emailToast = document.getElementById("email-toast");
    if (emailToast) emailToast.hidden = true;
    if (global.VolumeControl) global.VolumeControl.togglePopover(false);
    overlayEl.hidden = false;
    updateClock();
    sync();
    clearInterval(clockTimer);
    clockTimer = setInterval(updateClock, 1000);
    const loginBtn = document.getElementById("lockscreen-login-btn");
    if (loginBtn) loginBtn.focus();
  }

  function unlock() {
    if (!overlayEl) return;
    overlayEl.hidden = true;
    clearInterval(clockTimer);
    clockTimer = null;
    if (typeof unlockHandler === "function") unlockHandler();
  }

  function init({ onPowerOff, onUnlock } = {}) {
    overlayEl = document.getElementById("lockscreen-overlay");
    wpImgEl = document.getElementById("lockscreen-wallpaper-img");
    clockEl = document.getElementById("lockscreen-clock");
    dateEl = document.getElementById("lockscreen-date");
    avatarImgEl = document.getElementById("lockscreen-avatar-img");
    batBadgeEl = document.getElementById("lockscreen-bat-text");
    netBadgeEl = document.getElementById("lockscreen-net-text");
    powerHandler = onPowerOff || null;
    unlockHandler = onUnlock || null;

    const loginBtn = document.getElementById("lockscreen-login-btn");
    if (loginBtn) loginBtn.addEventListener("click", unlock);

    const wpTopBtn = document.getElementById("lockscreen-top-ext-btn");
    const wpBottomBtn = document.getElementById("lockscreen-wp-btn");
    const openLockWp = () => {
      if (global.WallpaperManager) {
        global.WallpaperManager.open({
          initialDestination: "lock",
          onApplied: () => sync(),
        });
      }
    };
    if (wpTopBtn) wpTopBtn.addEventListener("click", openLockWp);
    if (wpBottomBtn) wpBottomBtn.addEventListener("click", openLockWp);

    const a11yThemeBtn = document.getElementById("lockscreen-a11y-btn");
    if (a11yThemeBtn) {
      a11yThemeBtn.addEventListener("click", () => {
        const cur = global.DashPrefs ? global.DashPrefs.get().theme : "dark";
        if (global.DashPrefs) {
          global.DashPrefs.update({ theme: cur === "light" ? "dark" : "light" });
        }
      });
    }

    const powerBtn = document.getElementById("lockscreen-power-btn");
    if (powerBtn) {
      powerBtn.addEventListener("click", () => {
        unlock();
        if (typeof powerHandler === "function") powerHandler();
      });
    }

    if (global.DashPrefs) global.DashPrefs.subscribe(sync);
    if (global.BatteryMonitor) global.BatteryMonitor.subscribe(sync);
    if (global.NetworkMonitor) global.NetworkMonitor.subscribe(sync);

    if (!overlayEl.hidden) {
      lock();
    } else {
      sync();
    }
  }

  global.LockScreenManager = {
    init,
    lock,
    unlock,
    sync,
    isLocked: () => Boolean(overlayEl && !overlayEl.hidden),
  };
})(window);
