(() => {
  "use strict";

  const VISITOR_KEY = "sudhan_portfolio_vid";
  const listeners = new Set();
  let configPromise = null;
  let latestConfig = null;
  let monitorConnected = false;

  function getVisitorId() {
    try {
      let id = sessionStorage.getItem(VISITOR_KEY);
      if (!id) {
        id =
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `v_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        sessionStorage.setItem(VISITOR_KEY, id);
      }
      return id;
    } catch (_err) {
      return `v_${Date.now()}`;
    }
  }

  let backendAvailable = null;

  function isStaticHttpOrigin() {
    if (typeof window === "undefined") return false;
    return window.location.protocol === "http:" || window.location.protocol === "https:";
  }

  function isBackendEligibleOrigin() {
    if (!isStaticHttpOrigin()) return false;
    const host = window.location.hostname || "";
    if (host.endsWith(".github.io")) return false;
    return true;
  }

  function applyAndNotify(cfg) {
    if (!cfg || typeof cfg !== "object") return;
    latestConfig = cfg;
    if (cfg.notification && typeof cfg.notification === "object") {
      window.notificationConfig = {
        ...(window.notificationConfig || {}),
        ...cfg.notification,
      };
    }
    for (const cb of Array.from(listeners)) {
      try {
        cb(cfg);
      } catch (_err) {}
    }
  }

  function fetchStaticFallback() {
    if (!isStaticHttpOrigin()) return Promise.resolve(null);
    return fetch("./site-config.json", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((cfg) => {
        if (cfg) applyAndNotify(cfg);
        return cfg;
      })
      .catch(() => null);
  }

  function fetchConfig(force = false) {
    if (!force && configPromise) return configPromise;
    if (!isStaticHttpOrigin()) {
      backendAvailable = false;
      configPromise = Promise.resolve(null);
      return configPromise;
    }

    if (!isBackendEligibleOrigin() || backendAvailable === false) {
      backendAvailable = false;
      const staticReq = fetchStaticFallback();
      configPromise = staticReq;
      return staticReq;
    }

    const req = fetch("/api/site-config", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) {
          backendAvailable = false;
          return fetchStaticFallback();
        }
        backendAvailable = true;
        return res.json();
      })
      .then((cfg) => {
        if (cfg) {
          applyAndNotify(cfg);
          return cfg;
        }
        return null;
      })
      .catch(() => {
        backendAvailable = false;
        return fetchStaticFallback();
      });

    configPromise = req;
    return req;
  }

  function onConfigUpdate(cb) {
    if (typeof cb !== "function") return () => {};
    listeners.add(cb);
    if (latestConfig) {
      try {
        cb(latestConfig);
      } catch (_err) {}
    }
    return () => listeners.delete(cb);
  }

  function trackEvent(page, type, detail = "") {
    if (!isBackendEligibleOrigin() || backendAvailable !== true) return;
    try {
      fetch("/api/telemetry/event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
          visitorId: getVisitorId(),
          page,
          type,
          detail,
        }),
      }).catch(() => {});
    } catch (_err) {
      // Ignore telemetry failures silently
    }
  }

  async function connectMonitor(page) {
    if (!isBackendEligibleOrigin() || monitorConnected) return;
    monitorConnected = true;

    const cfg = await fetchConfig(false);
    if (!cfg || backendAvailable !== true) {
      return;
    }

    const vid = getVisitorId();
    trackEvent(page, "page_open", page);

    if (typeof EventSource === "function") {
      try {
        const es = new EventSource(
          `/api/telemetry/stream?page=${encodeURIComponent(page)}&vid=${encodeURIComponent(vid)}`
        );
        es.addEventListener("config", (ev) => {
          try {
            const nextCfg = JSON.parse(ev.data);
            applyAndNotify(nextCfg);
          } catch (_err) {}
        });
      } catch (_err) {
        // Ignore SSE errors silently
      }
    }

    window.addEventListener("focus", () => {
      if (backendAvailable === true) fetchConfig(true);
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && backendAvailable === true) {
        fetchConfig(true);
      }
    });
  }

  window.SiteSync = {
    getVisitorId,
    fetchConfig,
    onConfigUpdate,
    trackEvent,
    connectMonitor,
    ready: fetchConfig(false),
  };
})();
