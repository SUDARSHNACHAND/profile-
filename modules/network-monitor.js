((global) => {
  "use strict";

  const listeners = new Set();
  let speedTestInFlight = false;
  let activeDirection = "idle"; // "idle" | "down" | "up"
  let autoProbeTimer = null;

  const speedState = {
    testing: false,
    lastTestedAt: null,
    downloadBytesPerSec: null,
    uploadBytesPerSec: null,
    downloadLabel: "Not tested",
    uploadLabel: "Not tested",
    downloadError: "",
    uploadError: "",
    latencyMs: null,
    methodLabel: "Estimated (Browser / Authorized Test Endpoint)",
  };

  function formatSpeed(bytesPerSec) {
    if (typeof bytesPerSec !== "number" || !Number.isFinite(bytesPerSec) || bytesPerSec <= 0) {
      return "Unavailable";
    }
    const kbps = bytesPerSec / 1024;
    if (kbps < 1024) {
      return `${kbps >= 100 ? Math.round(kbps) : kbps.toFixed(1)} KB/s`;
    }
    const mbps = kbps / 1024;
    return `${mbps.toFixed(2)} MB/s`;
  }

  function getConnectionObj() {
    if (!global.navigator) return null;
    return (
      global.navigator.connection ||
      global.navigator.mozConnection ||
      global.navigator.webkitConnection ||
      null
    );
  }

  function readDeviceNetworkInfo() {
    const online = global.navigator ? Boolean(global.navigator.onLine) : true;
    const conn = getConnectionObj();
    if (!conn) {
      return {
        online,
        apiSupported: false,
        type: null,
        effectiveType: null,
        downlinkMbps: null,
        rttMs: null,
        saveData: null,
      };
    }

    return {
      online,
      apiSupported: true,
      type: typeof conn.type === "string" && conn.type ? conn.type : null,
      effectiveType:
        typeof conn.effectiveType === "string" && conn.effectiveType ? conn.effectiveType : null,
      downlinkMbps:
        typeof conn.downlink === "number" && Number.isFinite(conn.downlink) ? conn.downlink : null,
      rttMs: typeof conn.rtt === "number" && Number.isFinite(conn.rtt) ? conn.rtt : null,
      saveData: typeof conn.saveData === "boolean" ? conn.saveData : null,
    };
  }

  function emit() {
    const snap = getState();
    for (const cb of Array.from(listeners)) {
      try {
        cb(snap);
      } catch (_err) {}
    }
  }

  function syncAutoProbeSchedule() {
    clearInterval(autoProbeTimer);
    autoProbeTimer = null;

    const prefs = global.DashPrefs ? global.DashPrefs.get() : null;
    if (
      prefs &&
      prefs.speedAutoProbe &&
      document.visibilityState === "visible" &&
      global.navigator &&
      global.navigator.onLine
    ) {
      autoProbeTimer = setInterval(() => {
        if (document.visibilityState === "visible" && !speedTestInFlight) {
          runSpeedTest();
        }
      }, 25000);
    }
  }

  function handleVisibilityChange() {
    syncAutoProbeSchedule();
    if (document.visibilityState === "visible") {
      emit();
    }
  }

  async function runDownloadTest(endpointUrl) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    const sep = endpointUrl.includes("?") ? "&" : "?";
    const probeUrl = `${endpointUrl}${sep}_ts=${Date.now()}`;

    const started = performance.now();
    try {
      const res = await fetch(probeUrl, {
        method: "GET",
        cache: "no-store",
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const headerTtfb = performance.now() - started;
      const buf = await res.arrayBuffer();
      const totalMs = Math.max(12, performance.now() - started);
      const byteLen = buf.byteLength;
      if (byteLen <= 0) {
        throw new Error("Empty payload");
      }
      const bps = byteLen / (totalMs / 1000);
      return { ok: true, bps, latencyMs: Math.round(headerTtfb), bytes: byteLen };
    } catch (err) {
      return {
        ok: false,
        error: err && err.name === "AbortError" ? "Timed out" : "Endpoint unreachable or CORS blocked",
      };
    } finally {
      clearTimeout(timeoutId);
    }
  }

  async function runUploadTest(endpointUrl) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    const sep = endpointUrl.includes("?") ? "&" : "?";
    const probeUrl = `${endpointUrl}${sep}_ts=${Date.now()}`;
    const payload = new Uint8Array(160 * 1024);

    const started = performance.now();
    try {
      const res = await fetch(probeUrl, {
        method: "POST",
        cache: "no-store",
        body: new Blob([payload]),
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      await res.arrayBuffer().catch(() => {});
      const totalMs = Math.max(12, performance.now() - started);
      const bps = payload.byteLength / (totalMs / 1000);
      return { ok: true, bps, bytes: payload.byteLength };
    } catch (err) {
      return {
        ok: false,
        error: err && err.name === "AbortError" ? "Timed out" : "Upload endpoint unavailable / blocked",
      };
    } finally {
      clearTimeout(timeoutId);
    }
  }

  async function runSpeedTest() {
    if (speedTestInFlight) return getState();

    if (global.navigator && !global.navigator.onLine) {
      speedState.testing = false;
      activeDirection = "idle";
      speedState.downloadBytesPerSec = null;
      speedState.uploadBytesPerSec = null;
      speedState.downloadLabel = "Offline";
      speedState.uploadLabel = "Offline";
      speedState.downloadError = "Device is offline";
      speedState.uploadError = "Device is offline";
      emit();
      return getState();
    }

    const prefs = global.DashPrefs ? global.DashPrefs.get() : null;
    const dlUrl =
      (prefs && prefs.speedDownloadEndpoint) ||
      "https://speed.cloudflare.com/__down?bytes=250000";
    const ulUrl = (prefs && prefs.speedUploadEndpoint) || "https://speed.cloudflare.com/__up";

    speedTestInFlight = true;
    speedState.testing = true;
    speedState.downloadError = "";
    speedState.uploadError = "";
    activeDirection = "down";
    emit();

    const dl = await runDownloadTest(dlUrl);
    if (dl.ok) {
      speedState.downloadBytesPerSec = dl.bps;
      speedState.downloadLabel = formatSpeed(dl.bps);
      speedState.latencyMs = dl.latencyMs;
      speedState.downloadError = "";
    } else {
      speedState.downloadBytesPerSec = null;
      speedState.downloadLabel = "Unavailable";
      speedState.downloadError = dl.error;
    }

    activeDirection = "up";
    emit();

    const ul = await runUploadTest(ulUrl);
    if (ul.ok) {
      speedState.uploadBytesPerSec = ul.bps;
      speedState.uploadLabel = formatSpeed(ul.bps);
      speedState.uploadError = "";
    } else {
      speedState.uploadBytesPerSec = null;
      speedState.uploadLabel = "Unavailable";
      speedState.uploadError = ul.error;
    }

    activeDirection = "idle";
    speedState.testing = false;
    speedState.lastTestedAt = new Date().toISOString();
    speedTestInFlight = false;
    emit();
    return getState();
  }

  function getState() {
    const info = readDeviceNetworkInfo();
    const browserDownlinkBps =
      info.downlinkMbps !== null && info.downlinkMbps > 0
        ? (info.downlinkMbps * 1000 * 1000) / 8
        : null;

    let panelDown = "--";
    let panelUp = "--";
    let panelSource = "Untested";

    if (!info.online) {
      panelDown = "Offline";
      panelUp = "--";
      panelSource = "Device Offline";
    } else if (speedState.downloadBytesPerSec !== null || speedState.uploadBytesPerSec !== null) {
      panelDown =
        speedState.downloadBytesPerSec !== null ? formatSpeed(speedState.downloadBytesPerSec) : "--";
      panelUp =
        speedState.uploadBytesPerSec !== null ? formatSpeed(speedState.uploadBytesPerSec) : "--";
      panelSource = "Est. Speed Test";
    } else if (browserDownlinkBps !== null) {
      panelDown = formatSpeed(browserDownlinkBps);
      panelUp = "--";
      panelSource = "Browser Link Est.";
    }

    return {
      info,
      speed: {
        ...speedState,
        activeDirection,
        browserEstimatedDown: browserDownlinkBps !== null ? formatSpeed(browserDownlinkBps) : "Unavailable",
      },
      panel: {
        downText: panelDown,
        upText: panelUp,
        sourceText: panelSource,
        activeDirection,
        isTesting: speedState.testing,
      },
      disclosure:
        "Browser estimates reflect authorized endpoint tests and Navigation API hints only — browsers cannot monitor total device traffic.",
    };
  }

  function init() {
    window.addEventListener("online", () => {
      syncAutoProbeSchedule();
      emit();
    });
    window.addEventListener("offline", () => {
      syncAutoProbeSchedule();
      emit();
    });

    const conn = getConnectionObj();
    if (conn && typeof conn.addEventListener === "function") {
      conn.addEventListener("change", emit);
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    if (global.DashPrefs) {
      global.DashPrefs.subscribe(() => {
        syncAutoProbeSchedule();
        emit();
      });
    }

    syncAutoProbeSchedule();
    emit();
  }

  function subscribe(cb) {
    if (typeof cb !== "function") return () => {};
    listeners.add(cb);
    cb(getState());
    return () => listeners.delete(cb);
  }

  global.NetworkMonitor = {
    init,
    getState,
    runSpeedTest,
    formatSpeed,
    subscribe,
  };
})(window);
