((global) => {
  "use strict";

  const listeners = new Set();
  let batteryRef = null;
  let realSupported = null; // null until probed, true/false after probe
  let realState = {
    available: false,
    levelPct: null,
    charging: null,
    chargingTimeSec: null,
    dischargingTimeSec: null,
    updatedAt: null,
  };

  function emit() {
    const snap = getState();
    for (const cb of Array.from(listeners)) {
      try {
        cb(snap);
      } catch (_err) {}
    }
  }

  function syncFromBatteryObject(battery) {
    if (!battery) return;
    const rawLevel = typeof battery.level === "number" ? battery.level : null;
    realState = {
      available: rawLevel !== null && Number.isFinite(rawLevel),
      levelPct: rawLevel !== null && Number.isFinite(rawLevel) ? Math.round(rawLevel * 100) : null,
      charging: typeof battery.charging === "boolean" ? battery.charging : null,
      chargingTimeSec:
        typeof battery.chargingTime === "number" && Number.isFinite(battery.chargingTime)
          ? battery.chargingTime
          : null,
      dischargingTimeSec:
        typeof battery.dischargingTime === "number" && Number.isFinite(battery.dischargingTime)
          ? battery.dischargingTime
          : null,
      updatedAt: new Date().toISOString(),
    };
    if (document.visibilityState !== "hidden") {
      emit();
    }
  }

  function handleVisibilityChange() {
    if (document.visibilityState === "visible") {
      if (batteryRef) {
        syncFromBatteryObject(batteryRef);
      } else {
        emit();
      }
    }
  }

  async function init() {
    document.addEventListener("visibilitychange", handleVisibilityChange);
    if (global.DashPrefs) {
      global.DashPrefs.subscribe(() => emit());
    }

    if (!global.navigator || typeof global.navigator.getBattery !== "function") {
      realSupported = false;
      emit();
      return;
    }

    try {
      batteryRef = await global.navigator.getBattery();
      realSupported = Boolean(batteryRef);
      if (batteryRef) {
        syncFromBatteryObject(batteryRef);
        batteryRef.addEventListener("levelchange", () => syncFromBatteryObject(batteryRef));
        batteryRef.addEventListener("chargingchange", () => syncFromBatteryObject(batteryRef));
        batteryRef.addEventListener("chargingtimechange", () => syncFromBatteryObject(batteryRef));
        batteryRef.addEventListener("dischargingtimechange", () => syncFromBatteryObject(batteryRef));
      } else {
        emit();
      }
    } catch (_err) {
      realSupported = false;
      emit();
    }
  }

  function formatDuration(sec) {
    if (typeof sec !== "number" || !Number.isFinite(sec) || sec <= 0 || sec > 864000) {
      return "Unavailable";
    }
    const mins = Math.round(sec / 60);
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    return `${hrs}h ${rem}m`;
  }

  function getState() {
    if (realSupported === true && realState.available) {
      let statusLabel = "Discharging";
      if (realState.charging && realState.levelPct === 100) statusLabel = "Fully Charged";
      else if (realState.charging) statusLabel = "Charging";

      const estimateLabel = realState.charging
        ? realState.chargingTimeSec !== null
          ? `Full in ${formatDuration(realState.chargingTimeSec)}`
          : "Charge time unavailable"
        : realState.dischargingTimeSec !== null
        ? `Remaining ${formatDuration(realState.dischargingTimeSec)}`
        : "Discharge time unavailable";

      return {
        mode: "real",
        apiSupported: true,
        available: true,
        levelPct: realState.levelPct,
        charging: realState.charging,
        statusLabel,
        sourceLabel: "Browser Battery Status API",
        estimateLabel,
        realAvailable: true,
        updatedAt: realState.updatedAt,
      };
    }

    return {
      mode: "unavailable",
      apiSupported: realSupported === true,
      available: false,
      levelPct: null,
      charging: null,
      statusLabel:
        realSupported === false
          ? "Battery Status API Unsupported"
          : "Probing Battery Status...",
      sourceLabel: "Unavailable",
      estimateLabel: "Hardware telemetry not exposed by browser",
      realAvailable: false,
      updatedAt: null,
    };
  }

  function subscribe(cb) {
    if (typeof cb !== "function") return () => {};
    listeners.add(cb);
    cb(getState());
    return () => listeners.delete(cb);
  }

  global.BatteryMonitor = {
    init,
    getState,
    subscribe,
  };
})(window);
