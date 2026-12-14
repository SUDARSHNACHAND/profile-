import { mountMascot, pick } from "../mascot-setup/mascot/mascot.js";

function initDesktopMascot() {
  const host = document.getElementById("desktop-mascot");
  if (!host) return;

  const mascot = mountMascot(host, {
    base: "mascot-setup/mascot/assets/",
    idleMs: 300000,
  });

  const syncVolumeToMascot = (volState) => {
    const v =
      volState ||
      (window.VolumeControl && typeof window.VolumeControl.getState === "function"
        ? window.VolumeControl.getState()
        : null);
    if (!v) return;
    mascot.set({ silent: Boolean(v.muted || v.volume === 0) });
  };

  window.addEventListener("sudhan:volumechange", (e) => {
    syncVolumeToMascot(e && e.detail ? e.detail : null);
  });

  if (window.DashPrefs && typeof window.DashPrefs.subscribe === "function") {
    window.DashPrefs.subscribe((prefs) => {
      syncVolumeToMascot({
        volume: prefs.volume,
        muted: prefs.muted,
      });
    });
  }

  if (window.BatteryMonitor && typeof window.BatteryMonitor.subscribe === "function") {
    window.BatteryMonitor.subscribe((bat) => {
      if (!bat) return;
      mascot.set({
        lowBattery: Boolean(bat.available && bat.levelPct <= 15 && !bat.charging),
      });
    });
  }

  if (window.NetworkMonitor && typeof window.NetworkMonitor.subscribe === "function") {
    window.NetworkMonitor.subscribe((net) => {
      if (!net || !net.info) return;
      mascot.set({ offline: !net.info.online });
    });
  }

  syncVolumeToMascot();
  window.DesktopMascot = {
    ...mascot,
    pick,
  };
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initDesktopMascot, { once: true });
} else {
  initDesktopMascot();
}
