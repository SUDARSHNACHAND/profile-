((global) => {
  "use strict";

  let overlayEl = null;
  let wpImgEl = null;
  let clockEl = null;
  let dateEl = null;
  let avatarImgEl = null;
  let avatarWrapEl = null;
  let ctxMenuEl = null;
  let fileInputEl = null;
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
        avatarImgEl.src = prefs.lockProfileSrc || global.DashPrefs.DEFAULT_LOCK_PROFILE;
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

  function showProfileMenu(x, y) {
    if (!ctxMenuEl) return;
    ctxMenuEl.hidden = false;
    const mw = 230;
    const mh = 185;
    const safeX = Math.max(12, Math.min(window.innerWidth - mw - 12, x));
    const safeY = Math.max(12, Math.min(window.innerHeight - mh - 12, y));
    ctxMenuEl.style.left = `${safeX}px`;
    ctxMenuEl.style.top = `${safeY}px`;
  }

  function hideProfileMenu() {
    if (ctxMenuEl) ctxMenuEl.hidden = true;
  }

  function lock() {
    if (!overlayEl) return;
    const wpToast = document.getElementById("wp-toast");
    if (wpToast) wpToast.hidden = true;
    const emailToast = document.getElementById("email-toast");
    if (emailToast) emailToast.hidden = true;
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
    hideProfileMenu();
    overlayEl.hidden = true;
    clearInterval(clockTimer);
    clockTimer = null;
    if (typeof unlockHandler === "function") unlockHandler();
  }

  function handleCustomFileUpload(file) {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 400;
        const c = document.createElement("canvas");
        c.width = size;
        c.height = size;
        const ctx = c.getContext("2d");
        if (!ctx) return;
        const s = Math.max(size / img.width, size / img.height);
        const dw = img.width * s;
        const dh = img.height * s;
        ctx.drawImage(img, (size - dw) / 2, (size - dh) / 2, dw, dh);
        const dataUrl = c.toDataURL("image/jpeg", 0.86);
        global.DashPrefs.update({ lockProfileSrc: dataUrl });
        sync();
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  }

  function init({ onPowerOff, onUnlock } = {}) {
    overlayEl = document.getElementById("lockscreen-overlay");
    wpImgEl = document.getElementById("lockscreen-wallpaper-img");
    clockEl = document.getElementById("lockscreen-clock");
    dateEl = document.getElementById("lockscreen-date");
    avatarImgEl = document.getElementById("lockscreen-avatar-img");
    avatarWrapEl = document.getElementById("lockscreen-avatar-btn");
    ctxMenuEl = document.getElementById("lockscreen-profile-menu");
    fileInputEl = document.getElementById("lockscreen-file-input");
    batBadgeEl = document.getElementById("lockscreen-bat-text");
    netBadgeEl = document.getElementById("lockscreen-net-text");
    powerHandler = onPowerOff || null;
    unlockHandler = onUnlock || null;

    const loginBtn = document.getElementById("lockscreen-login-btn");
    if (loginBtn) loginBtn.addEventListener("click", unlock);

    const wpTopBtn = document.getElementById("lockscreen-top-ext-btn");
    const wpBottomBtn = document.getElementById("lockscreen-wp-btn");
    const openLockWp = () => {
      hideProfileMenu();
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

    if (avatarWrapEl) {
      avatarWrapEl.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        e.stopPropagation();
        showProfileMenu(e.clientX, e.clientY);
      });
      avatarWrapEl.addEventListener("click", (e) => {
        const rect = avatarWrapEl.getBoundingClientRect();
        showProfileMenu(rect.right - 20, rect.bottom - 10);
        e.stopPropagation();
      });
    }

    if (ctxMenuEl) {
      ctxMenuEl.addEventListener("click", (e) => {
        const actBtn = e.target.closest("[data-profile-action]");
        if (!actBtn) return;
        const action = actBtn.dataset.profileAction;
        hideProfileMenu();

        if (action === "wallpaper-app" && global.WallpaperManager) {
          global.WallpaperManager.open({
            initialDestination: "profile",
            onApplied: () => sync(),
          });
        } else if (action === "lock-bg" && global.WallpaperManager) {
          global.WallpaperManager.open({
            initialDestination: "lock",
            onApplied: () => sync(),
          });
        } else if (action === "upload" && fileInputEl) {
          fileInputEl.value = "";
          fileInputEl.click();
        } else if (action === "reset") {
          global.DashPrefs.update({
            lockProfileSrc: global.DashPrefs.DEFAULT_LOCK_PROFILE,
          });
          sync();
        }
      });
    }

    if (fileInputEl) {
      fileInputEl.addEventListener("change", () => {
        if (fileInputEl.files && fileInputEl.files[0]) {
          handleCustomFileUpload(fileInputEl.files[0]);
        }
      });
    }

    document.addEventListener("click", (e) => {
      if (ctxMenuEl && !ctxMenuEl.hidden && !ctxMenuEl.contains(e.target)) {
        hideProfileMenu();
      }
    });

    if (global.DashPrefs) global.DashPrefs.subscribe(sync);
    if (global.BatteryMonitor) global.BatteryMonitor.subscribe(sync);
    if (global.NetworkMonitor) global.NetworkMonitor.subscribe(sync);

    sync();
  }

  global.LockScreenManager = {
    init,
    lock,
    unlock,
    sync,
    isLocked: () => Boolean(overlayEl && !overlayEl.hidden),
  };
})(window);
