((global) => {
  "use strict";

  const STORAGE_KEY = "sudhan_linux_dash_prefs_v1";

  const DEFAULT_ENDPOINTS = {
    download: "https://speed.cloudflare.com/__down?bytes=250000",
    upload: "https://speed.cloudflare.com/__up",
  };

  function createDefaultShortcuts() {
    return [
      {
        id: "builtin-terminal",
        label: "Terminal",
        actionType: "builtin",
        actionTarget: "terminal",
        iconType: "svg-terminal",
        tileClass: "",
        gridCell: 0,
        freeX: 4,
        freeY: 4,
        removable: false,
      },
      {
        id: "builtin-linkedin",
        label: "LinkedIn",
        actionType: "builtin",
        actionTarget: "linkedin",
        iconType: "img",
        iconSrc: "home%20contact/PRINTER/Linkedin-logo.svg.png",
        tileClass: "is-tile-rounded",
        gridCell: 1,
        freeX: 4,
        freeY: 18,
        removable: true,
      },
      {
        id: "builtin-facebook",
        label: "Facebook",
        actionType: "url",
        actionTarget: "https://www.facebook.com/share/1GtrMDb1bX/",
        builtinKey: "facebook",
        iconType: "img",
        iconSrc: "home%20contact/250px-Facebook_f_logo_(2019).svg.png",
        tileClass: "is-tile-circle",
        gridCell: 2,
        freeX: 4,
        freeY: 32,
        removable: true,
      },
      {
        id: "builtin-github",
        label: "GitHub",
        actionType: "builtin",
        actionTarget: "github",
        iconType: "img",
        iconSrc: "home%20contact/250px-Octicons-mark-github.svg.png",
        tileClass: "is-tile-light",
        gridCell: 3,
        freeX: 4,
        freeY: 46,
        removable: true,
      },
      {
        id: "builtin-email",
        label: "Email",
        actionType: "url",
        actionTarget: "mailto:sudarshanachand007@gmail.com",
        builtinKey: "email",
        iconType: "img",
        iconSrc: "home%20contact/330px-Gmail_icon_(2026).svg.png",
        tileClass: "is-tile-light",
        gridCell: 4,
        freeX: 4,
        freeY: 60,
        removable: true,
      },
      {
        id: "builtin-instagram",
        label: "Instagram",
        actionType: "builtin",
        actionTarget: "instagram",
        iconType: "img",
        iconSrc: "home%20contact/250px-Instagram_icon.png",
        tileClass: "is-tile-rounded",
        gridCell: 5,
        freeX: 4,
        freeY: 74,
        removable: true,
      },
      {
        id: "builtin-snapchat",
        label: "Snapchat",
        actionType: "builtin",
        actionTarget: "snapchat",
        iconType: "img",
        iconSrc: "home%20contact/250px-Snapchat-logo-svgrepo-com.svg.png",
        tileClass: "is-tile-rounded",
        gridCell: 6,
        freeX: 16,
        freeY: 4,
        removable: true,
      },
      {
        id: "builtin-x",
        label: "X",
        actionType: "url",
        actionTarget: "https://x.com/sudarshan__ms",
        builtinKey: "x",
        iconType: "img",
        iconSrc: "home%20contact/250px-X_logo.jpg",
        tileClass: "is-tile-rounded is-tile-dark-border",
        gridCell: 7,
        freeX: 16,
        freeY: 18,
        removable: true,
      },
      {
        id: "builtin-wallpaper",
        label: "Wallpaper",
        actionType: "builtin",
        actionTarget: "wallpaper",
        iconType: "img",
        iconSrc: "wallpaper%20linux/wallpaper%20icon%20app.jpeg",
        tileClass: "is-tile-rounded is-tile-dark-border",
        gridCell: 8,
        freeX: 16,
        freeY: 32,
        removable: true,
      },
      {
        id: "builtin-skills",
        label: "Skills",
        actionType: "builtin",
        actionTarget: "skills",
        builtinKey: "skills",
        iconType: "img",
        iconSrc: "assets/skills-icon.png",
        tileClass: "",
        gridCell: 9,
        freeX: 30,
        freeY: 32,
        removable: true,
      },
      {
        id: "builtin-portfolio",
        label: "Portfolio",
        actionType: "url",
        actionTarget: "https://portfolio-pi-dusky-42.vercel.app/#home",
        builtinKey: "portfolio",
        iconType: "img",
        iconSrc: "assets/portfolio-folder.png",
        tileClass: "",
        gridCell: 10,
        freeX: 44,
        freeY: 32,
        removable: true,
      },
    ];
  }

  const DEFAULT_LOCK_WALLPAPER = {
    id: "ubuntu-2404-noble",
    name: "Ubuntu 24.04 LTS · Noble Numbat",
    src: "wallpaper%20linux/desktop/24.04-LTS-Noble-Numbat.png",
    fitMode: "cover",
    zoom: 1,
    posX: 50,
    posY: 50,
  };

  const DEFAULT_LOCK_PROFILE = "wallpaper%20linux/professional%20dp.jpeg";

  function createDefaults() {
    return {
      theme: "dark",
      accent: "green",
      reduceMotion: false,
      layoutMode: "grid",
      gridCols: 0,
      volume: 80,
      muted: false,
      speedAutoProbe: false,
      speedDownloadEndpoint: DEFAULT_ENDPOINTS.download,
      speedUploadEndpoint: DEFAULT_ENDPOINTS.upload,
      wallpaperBg: null,
      wallpaperLock: { ...DEFAULT_LOCK_WALLPAPER },
      lockProfileSrc: DEFAULT_LOCK_PROFILE,
      seededWallpaperApp: true,
      seededAppsV2: true,
      syncedAdminAppsVersion: 0,
      adminCatalogSig: "",
      lastAdminUiSignature: "",
      adminCatalog: null,
      shortcuts: createDefaultShortcuts(),
    };
  }

  function clamp(num, min, max) {
    return Math.min(max, Math.max(min, num));
  }

  function sanitizeShortcut(raw, index) {
    if (!raw || typeof raw !== "object") return null;
    const label = typeof raw.label === "string" ? raw.label.trim().slice(0, 28) : "";
    const actionTarget =
      typeof raw.actionTarget === "string" ? raw.actionTarget.trim().slice(0, 500) : "";
    if (!label || !actionTarget) return null;

    const actionType = ["builtin", "url", "page", "command"].includes(raw.actionType)
      ? raw.actionType
      : "url";
    if (actionType === "url" && !/^https?:\/\/.+/i.test(actionTarget) && !/^mailto:/i.test(actionTarget)) {
      return null;
    }

    const id =
      typeof raw.id === "string" && raw.id.trim()
        ? raw.id.trim().slice(0, 64)
        : `custom-${Date.now()}-${index}`;

    const iconType =
      raw.iconType === "svg-terminal" || raw.iconType === "img" ? raw.iconType : "badge";

    return {
      id,
      label,
      actionType,
      actionTarget,
      builtinKey: typeof raw.builtinKey === "string" ? raw.builtinKey.slice(0, 32) : "",
      iconType,
      iconSrc: typeof raw.iconSrc === "string" ? raw.iconSrc.slice(0, 260) : "",
      iconBadge:
        typeof raw.iconBadge === "string" && raw.iconBadge.trim()
          ? raw.iconBadge.trim().slice(0, 3).toUpperCase()
          : label.slice(0, 2).toUpperCase(),
      iconColor:
        typeof raw.iconColor === "string" && /^#[0-9a-fA-F]{6}$/.test(raw.iconColor)
          ? raw.iconColor
          : "#16a34a",
      tileClass: typeof raw.tileClass === "string" ? raw.tileClass.slice(0, 80) : "is-tile-rounded",
      gridCell:
        Number.isInteger(raw.gridCell) && raw.gridCell >= 0 ? raw.gridCell : index,
      freeX:
        typeof raw.freeX === "number" && Number.isFinite(raw.freeX)
          ? clamp(raw.freeX, 0, 92)
          : 4 + (Math.floor(index / 6) * 12) % 72,
      freeY:
        typeof raw.freeY === "number" && Number.isFinite(raw.freeY)
          ? clamp(raw.freeY, 0, 88)
          : 4 + (index % 6) * 14,
      removable: raw.id === "builtin-terminal" ? false : raw.removable !== false,
      localCustom: Boolean(raw.localCustom),
    };
  }

  function sanitizeWallpaperEntry(raw) {
    if (!raw || typeof raw !== "object") return null;
    const src = typeof raw.src === "string" ? raw.src.trim().slice(0, 500) : "";
    if (!src) return null;
    const fitMode = ["cover", "contain", "fill"].includes(raw.fitMode) ? raw.fitMode : "cover";
    return {
      id: typeof raw.id === "string" ? raw.id.slice(0, 80) : "custom",
      name: typeof raw.name === "string" && raw.name.trim() ? raw.name.trim().slice(0, 80) : "Selected Wallpaper",
      src,
      fitMode,
      zoom:
        typeof raw.zoom === "number" && Number.isFinite(raw.zoom)
          ? clamp(Number(raw.zoom.toFixed(2)), 1, 3)
          : 1,
      posX:
        typeof raw.posX === "number" && Number.isFinite(raw.posX)
          ? clamp(Math.round(raw.posX), 0, 100)
          : 50,
      posY:
        typeof raw.posY === "number" && Number.isFinite(raw.posY)
          ? clamp(Math.round(raw.posY), 0, 100)
          : 50,
    };
  }

  function sanitizePrefs(raw) {
    const def = createDefaults();
    if (!raw || typeof raw !== "object") return def;

    const theme = raw.theme === "light" ? "light" : "dark";
    const accent = ["green", "emerald", "cyan", "amber"].includes(raw.accent)
      ? raw.accent
      : "green";
    const layoutMode = raw.layoutMode === "freeform" ? "freeform" : "grid";
    const gridCols =
      Number.isInteger(raw.gridCols) && (raw.gridCols === 0 || (raw.gridCols >= 2 && raw.gridCols <= 8))
        ? raw.gridCols
        : 0;

    let shortcuts = def.shortcuts;
    if (Array.isArray(raw.shortcuts)) {
      const cleaned = raw.shortcuts.map(sanitizeShortcut).filter(Boolean);
      if (cleaned.length > 0) {
        shortcuts = cleaned;
        if (!raw.seededWallpaperApp && !shortcuts.some((s) => s.id === "builtin-wallpaper")) {
          const used = new Set(shortcuts.map((s) => s.gridCell));
          let cell = 0;
          while (used.has(cell)) cell += 1;
          shortcuts.push({
            ...def.shortcuts.find((s) => s.id === "builtin-wallpaper"),
            gridCell: cell,
          });
        }
        if (!raw.seededAppsV2) {
          const used = new Set(shortcuts.map((s) => s.gridCell));
          ["builtin-skills", "builtin-portfolio"].forEach((sid) => {
            if (!shortcuts.some((s) => s.id === sid)) {
              let cell = 0;
              while (used.has(cell)) cell += 1;
              used.add(cell);
              const found = def.shortcuts.find((s) => s.id === sid);
              if (found) {
                shortcuts.push({ ...found, gridCell: cell });
              }
            }
          });
        }
      }
    }

    const volume =
      typeof raw.volume === "number" && Number.isFinite(raw.volume)
        ? clamp(Math.round(raw.volume), 0, 100)
        : 80;
    const muted = Boolean(raw.muted);

    return {
      theme,
      accent,
      reduceMotion: Boolean(raw.reduceMotion),
      layoutMode,
      gridCols,
      volume,
      muted,
      speedAutoProbe: Boolean(raw.speedAutoProbe),
      speedDownloadEndpoint:
        typeof raw.speedDownloadEndpoint === "string" &&
        /^https?:\/\/.+/i.test(raw.speedDownloadEndpoint.trim())
          ? raw.speedDownloadEndpoint.trim().slice(0, 300)
          : DEFAULT_ENDPOINTS.download,
      speedUploadEndpoint:
        typeof raw.speedUploadEndpoint === "string" &&
        /^https?:\/\/.+/i.test(raw.speedUploadEndpoint.trim())
          ? raw.speedUploadEndpoint.trim().slice(0, 300)
          : DEFAULT_ENDPOINTS.upload,
      wallpaperBg: sanitizeWallpaperEntry(raw.wallpaperBg),
      wallpaperLock: sanitizeWallpaperEntry(raw.wallpaperLock) || { ...DEFAULT_LOCK_WALLPAPER },
      lockProfileSrc: DEFAULT_LOCK_PROFILE,
      seededWallpaperApp: true,
      seededAppsV2: true,
      syncedAdminAppsVersion:
        Number.isFinite(Number(raw.syncedAdminAppsVersion)) ? Number(raw.syncedAdminAppsVersion) : 0,
      adminCatalogSig:
        typeof raw.adminCatalogSig === "string" ? raw.adminCatalogSig.slice(0, 8000) : "",
      lastAdminUiSignature:
        typeof raw.lastAdminUiSignature === "string" ? raw.lastAdminUiSignature.slice(0, 120) : "",
      adminCatalog: Array.isArray(raw.adminCatalog)
        ? raw.adminCatalog.map(sanitizeShortcut).filter(Boolean)
        : null,
      shortcuts,
    };
  }

  const listeners = new Set();
  let state = loadFromStorage();
  if (global.document && global.document.documentElement) {
    global.document.documentElement.dataset.theme = state.theme === "light" ? "light" : "dark";
  }

  function loadFromStorage() {
    try {
      const text = global.localStorage ? global.localStorage.getItem(STORAGE_KEY) : null;
      if (!text) return createDefaults();
      return sanitizePrefs(JSON.parse(text));
    } catch (_err) {
      return createDefaults();
    }
  }

  function saveToStorage(next) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      }
      return true;
    } catch (_err) {
      return false;
    }
  }

  function notify() {
    const snapshot = get();
    for (const cb of Array.from(listeners)) {
      try {
        cb(snapshot);
      } catch (_err) {}
    }
  }

  function get() {
    return JSON.parse(JSON.stringify(state));
  }

  function update(partialOrFn) {
    const patch = typeof partialOrFn === "function" ? partialOrFn(get()) : partialOrFn;
    state = sanitizePrefs({ ...state, ...(patch || {}) });
    saveToStorage(state);
    notify();
    return get();
  }

  function resetShortcuts() {
    const base =
      Array.isArray(state.adminCatalog) && state.adminCatalog.length > 0
        ? state.adminCatalog.map((s, idx) => ({ ...s, gridCell: idx }))
        : createDefaultShortcuts();
    return update({ shortcuts: base, layoutMode: "grid" });
  }

  function applyAdminConfig(cfg) {
    if (!cfg || typeof cfg !== "object") return get();
    const patch = {};

    if (Array.isArray(cfg.homeApps) && cfg.homeApps.length > 0) {
      const nextVer = Number(cfg.homeAppsVersion) || 1;
      const catalogSig = JSON.stringify(cfg.homeApps);
      const nextCatalogItems = cfg.homeApps
        .filter((a) => a && a.enabled !== false)
        .map((a, idx) =>
          sanitizeShortcut(
            {
              ...a,
              gridCell: idx,
              freeX: 4 + (Math.floor(idx / 6) * 14) % 72,
              freeY: 4 + (idx % 6) * 14,
              localCustom: false,
            },
            idx
          )
        )
        .filter(Boolean);

      if (
        nextCatalogItems.length > 0 &&
        (state.syncedAdminAppsVersion !== nextVer || state.adminCatalogSig !== catalogSig)
      ) {
        const existingMap = new Map(state.shortcuts.map((s) => [s.id, s]));
        const merged = [];
        const usedCells = new Set();

        for (const item of nextCatalogItems) {
          const prev = existingMap.get(item.id);
          if (prev && Number.isInteger(prev.gridCell) && !usedCells.has(prev.gridCell)) {
            usedCells.add(prev.gridCell);
            merged.push({
              ...item,
              gridCell: prev.gridCell,
              freeX: typeof prev.freeX === "number" ? prev.freeX : item.freeX,
              freeY: typeof prev.freeY === "number" ? prev.freeY : item.freeY,
            });
          } else {
            merged.push(item);
          }
        }

        // Re-index colliding grid cells cleanly
        merged.forEach((m) => {
          if (!existingMap.has(m.id)) {
            let cell = 0;
            while (usedCells.has(cell)) cell += 1;
            usedCells.add(cell);
            m.gridCell = cell;
          }
        });

        // Keep visitor's localCustom apps cleanly
        for (const s of state.shortcuts) {
          if (s.localCustom) {
            let cell = Number.isInteger(s.gridCell) ? s.gridCell : 0;
            while (usedCells.has(cell)) cell += 1;
            usedCells.add(cell);
            merged.push({ ...s, gridCell: cell });
          }
        }

        patch.shortcuts = merged;
        patch.adminCatalog = nextCatalogItems;
        patch.syncedAdminAppsVersion = nextVer;
        patch.adminCatalogSig = catalogSig;
      }
    }

    if (cfg.uiConfig && typeof cfg.uiConfig === "object") {
      const ui = cfg.uiConfig;
      const sig = JSON.stringify([
        ui.defaultTheme || "dark",
        ui.defaultAccent || "green",
        ui.defaultLayout || "grid",
      ]);
      if (state.lastAdminUiSignature && state.lastAdminUiSignature !== sig) {
        if (ui.defaultTheme === "light" || ui.defaultTheme === "dark") patch.theme = ui.defaultTheme;
        if (ui.defaultAccent) patch.accent = ui.defaultAccent;
        if (ui.defaultLayout === "grid" || ui.defaultLayout === "freeform") {
          patch.layoutMode = ui.defaultLayout;
        }
        patch.lastAdminUiSignature = sig;
      } else if (!state.lastAdminUiSignature) {
        patch.lastAdminUiSignature = sig;
        try {
          const hasStored = Boolean(global.localStorage && global.localStorage.getItem(STORAGE_KEY));
          if (!hasStored) {
            if (ui.defaultTheme === "light" || ui.defaultTheme === "dark") patch.theme = ui.defaultTheme;
            if (ui.defaultAccent) patch.accent = ui.defaultAccent;
            if (ui.defaultLayout === "grid" || ui.defaultLayout === "freeform") {
              patch.layoutMode = ui.defaultLayout;
            }
          }
        } catch (_err) {}
      }
    }

    if (Object.keys(patch).length > 0) {
      return update(patch);
    }
    return get();
  }

  function resetAll() {
    state = createDefaults();
    try {
      if (global.localStorage) {
        global.localStorage.removeItem(STORAGE_KEY);
      }
    } catch (_err) {}
    notify();
    return get();
  }

  function subscribe(cb) {
    if (typeof cb !== "function") return () => {};
    listeners.add(cb);
    return () => listeners.delete(cb);
  }

  function getStorageBytes() {
    try {
      const val = global.localStorage ? global.localStorage.getItem(STORAGE_KEY) || "" : "";
      return val.length;
    } catch (_err) {
      return 0;
    }
  }

  global.DashPrefs = {
    STORAGE_KEY,
    DEFAULT_ENDPOINTS,
    DEFAULT_LOCK_WALLPAPER,
    DEFAULT_LOCK_PROFILE,
    createDefaultShortcuts,
    get,
    update,
    applyAdminConfig,
    resetShortcuts,
    resetAll,
    subscribe,
    getStorageBytes,
  };
})(window);
