((global) => {
  "use strict";

  const ACCENTS = {
    green: { fg: "#6ee787", lightFg: "#15803d", glow: "rgba(110, 231, 135, 0.24)" },
    emerald: { fg: "#34d399", lightFg: "#047857", glow: "rgba(52, 211, 153, 0.24)" },
    cyan: { fg: "#38bdf8", lightFg: "#0369a1", glow: "rgba(56, 189, 248, 0.24)" },
    amber: { fg: "#fbbf24", lightFg: "#b45309", glow: "rgba(251, 191, 36, 0.24)" },
  };

  let dashEl = null;
  let widgetsEl = null;
  let refs = {};
  let navigateHook = null;

  function applyThemeAndPrefs(prefs) {
    const root = document.documentElement;
    root.dataset.theme = prefs.theme === "light" ? "light" : "dark";
    root.classList.toggle("dash-reduce-motion", Boolean(prefs.reduceMotion));

    const acc = ACCENTS[prefs.accent] || ACCENTS.green;
    const isLight = prefs.theme === "light";
    root.style.setProperty("--dash-accent", isLight ? acc.lightFg : acc.fg);
    root.style.setProperty("--dash-accent-glow", acc.glow);
    root.style.setProperty("--accent-green", isLight ? acc.lightFg : acc.fg);

    if (refs.panelThemeBtn) {
      refs.panelThemeBtn.title =
        prefs.theme === "light" ? "Switch to Dark Terminal Theme" : "Switch to Light Linux Theme";
      refs.panelThemeBtn.textContent = prefs.theme === "light" ? "☾" : "☀";
      refs.panelThemeBtn.setAttribute(
        "aria-label",
        prefs.theme === "light" ? "Switch to Dark Theme" : "Switch to Light Theme"
      );
    }
  }

  function renderPanelBattery(b) {
    if (!refs.panelBatteryPill) return;
    refs.panelBatteryPill.classList.remove("is-demo");
    refs.panelBatteryPill.classList.toggle("is-charging", Boolean(b.charging));
    refs.panelBatteryPill.classList.toggle("is-unavailable", !b.available);

    const fillEl = refs.panelBatteryPill.querySelector(".tp-bat-fill");
    const boltEl = refs.panelBatteryPill.querySelector(".tp-bat-bolt");
    const txtEl = refs.panelBatteryPill.querySelector(".tp-bat-text");

    if (fillEl) {
      fillEl.style.width = b.available ? `${Math.max(8, b.levelPct)}%` : "0%";
      fillEl.dataset.level =
        !b.available ? "none" : b.levelPct <= 20 ? "low" : b.levelPct <= 45 ? "mid" : "high";
    }
    if (boltEl) {
      boltEl.hidden = !b.charging;
    }
    if (txtEl) {
      txtEl.textContent = !b.available ? "BAT N/A" : `${b.levelPct}%`;
    }
    refs.panelBatteryPill.title = `${b.statusLabel} (${b.sourceLabel})`;
  }

  function renderPanelNetwork(net) {
    if (refs.panelNetPill) {
      refs.panelNetPill.classList.toggle("is-offline", !net.info.online);
      const netTxt = refs.panelNetPill.querySelector(".tp-net-text");
      if (netTxt) {
        if (!net.info.online) {
          netTxt.textContent = "Offline";
        } else if (net.info.effectiveType) {
          netTxt.textContent = net.info.effectiveType.toUpperCase();
        } else {
          netTxt.textContent = "Online";
        }
      }
      refs.panelNetPill.title = `Network: ${net.info.online ? "Online" : "Offline"}${
        net.info.effectiveType ? ` · Effective ${net.info.effectiveType.toUpperCase()}` : ""
      }`;
    }

    if (refs.panelSpeedPill) {
      const p = net.panel;
      refs.panelSpeedPill.classList.toggle("is-down-active", p.activeDirection === "down");
      refs.panelSpeedPill.classList.toggle("is-up-active", p.activeDirection === "up");
      refs.panelSpeedPill.classList.toggle("is-testing", p.isTesting);
      const dEl = refs.panelSpeedPill.querySelector(".tp-speed-down");
      const uEl = refs.panelSpeedPill.querySelector(".tp-speed-up");
      if (dEl) dEl.textContent = p.downText;
      if (uEl) uEl.textContent = p.upText;
      refs.panelSpeedPill.title = `Estimated network speed (${p.sourceText}) — click to test`;
    }
  }

  function buildDashboardMarkup() {
    return `
      <div class="dash-shell-header">
        <div class="dash-title-group">
          <span class="dash-badge-tty">SYS://DASHBOARD</span>
          <h2 class="dash-main-title">Linux Smart Device Dashboard</h2>
          <p class="dash-main-sub">Static client-side monitor · Real browser telemetry + explicit fallbacks</p>
        </div>
        <div class="dash-header-actions">
          <nav class="dash-section-nav" aria-label="Dashboard sections">
            <button type="button" class="dash-nav-chip is-active" data-dash-jump="all">All Panels</button>
            <button type="button" class="dash-nav-chip" data-dash-jump="dash-sec-system">System Overview</button>
            <button type="button" class="dash-nav-chip" data-dash-jump="dash-sec-battery">Battery</button>
            <button type="button" class="dash-nav-chip" data-dash-jump="dash-sec-network">Networking</button>
            <button type="button" class="dash-nav-chip" data-dash-jump="dash-sec-speed">Speed Monitor</button>
          </nav>
          <button id="dash-close-btn" class="win-ctrl-btn win-ctrl-close dash-close-btn" type="button" aria-label="Close Dashboard">
            <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
              <path d="M3 3L9 9M9 3L3 9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
            </svg>
          </button>
        </div>
      </div>

      <div class="dash-grid dash-grid-four">
        <!-- 1. System Overview -->
        <section id="dash-sec-system" class="dash-card">
          <header class="dash-card-head">
            <span class="dash-card-kicker">01 / SYSTEM OVERVIEW</span>
            <span class="dash-pill dash-pill-real">Browser Runtime</span>
          </header>
          <div class="dash-kv-grid" id="dash-system-kv"></div>
        </section>

        <!-- 2. Battery Monitoring -->
        <section id="dash-sec-battery" class="dash-card">
          <header class="dash-card-head">
            <span class="dash-card-kicker">02 / BATTERY MONITORING</span>
            <span id="dash-bat-source-badge" class="dash-pill">Checking...</span>
          </header>
          <div class="bat-widget-body glass-inner-tile">
            <div class="bat-liquid-slot">
              <liquid-battery id="dash-liquid-bat" level="0"></liquid-battery>
            </div>
            <div class="bat-readout">
              <div id="dash-bat-pct" class="bat-pct">--%</div>
              <div id="dash-bat-status" class="bat-status">Checking Battery Status API...</div>
              <div id="dash-bat-est" class="bat-est"></div>
            </div>
          </div>
          <p class="dash-footnote">
            Real-time Battery Status API telemetry with smooth liquid level visualization. Reports Unavailable when browser blocks hardware battery stats.
          </p>
        </section>

        <!-- 3. Networking Information -->
        <section id="dash-sec-network" class="dash-card">
          <header class="dash-card-head">
            <span class="dash-card-kicker">03 / NETWORKING INFORMATION</span>
            <span id="dash-net-online-badge" class="dash-pill">Online</span>
          </header>
          <div class="dash-kv-grid" id="dash-net-kv"></div>
        </section>

        <!-- 4. Network Speed Monitor -->
        <section id="dash-sec-speed" class="dash-card">
          <header class="dash-card-head">
            <span class="dash-card-kicker">04 / NETWORK SPEED MONITOR</span>
            <span class="dash-pill dash-pill-est">Estimated Endpoint Test</span>
          </header>
          <div class="speed-meters">
            <div class="speed-meter-box">
              <span class="speed-label"><span id="dash-dl-arrow" class="speed-arrow speed-arrow-down">↓</span> Download Est.</span>
              <strong id="dash-dl-val" class="speed-val">Not tested</strong>
              <span id="dash-dl-note" class="speed-note"></span>
            </div>
            <div class="speed-meter-box">
              <span class="speed-label"><span id="dash-ul-arrow" class="speed-arrow speed-arrow-up">↑</span> Upload Est.</span>
              <strong id="dash-ul-val" class="speed-val">Not tested</strong>
              <span id="dash-ul-note" class="speed-note"></span>
            </div>
          </div>
          <div class="dash-control-row">
            <button type="button" id="dash-run-speedtest-btn" class="dash-btn dash-btn-accent">Run Speed Test</button>
            <label class="dash-switch-row">
              <input type="checkbox" id="dash-speed-auto-toggle" />
              <span>Auto-sample every 25s (while visible)</span>
            </label>
          </div>
          <details class="dash-details">
            <summary>Authorized Test Endpoint Settings</summary>
            <div class="dash-form-stack">
              <label class="dash-field">
                <span>Download Endpoint URL</span>
                <input type="url" id="dash-dl-endpoint-input" spellcheck="false" />
              </label>
              <label class="dash-field">
                <span>Upload Endpoint URL</span>
                <input type="url" id="dash-ul-endpoint-input" spellcheck="false" />
              </label>
              <div class="dash-control-row">
                <button type="button" id="dash-save-endpoints-btn" class="dash-btn">Save Endpoints</button>
                <button type="button" id="dash-reset-endpoints-btn" class="dash-btn">Reset Default</button>
              </div>
            </div>
          </details>
          <p id="dash-speed-disclosure" class="dash-footnote"></p>
        </section>
      </div>
    `;
  }

  function buildDesktopWidgetsMarkup() {
    return `
      <div class="dw-glass-panel">
        <div class="dw-panel-header">
          <span class="dw-panel-title">System Status</span>
          <div class="dw-panel-header-actions">
            <button type="button" id="dw-open-wp-btn" class="dw-icon-btn" title="Open Wallpaper Manager">Wallpaper</button>
            <button type="button" id="dw-lock-btn" class="dw-icon-btn" title="Open Lock Screen">Lock</button>
          </div>
        </div>

        <article class="dw-card dw-battery-card glass-inner-tile">
          <div class="dw-head">
            <span class="dw-kicker">Real-Time Battery</span>
            <span id="dw-bat-badge" class="dw-tag">--</span>
          </div>
          <div class="dw-bat-row">
            <div class="dw-liquid-wrap">
              <liquid-battery id="dw-liquid-bat" level="0"></liquid-battery>
            </div>
            <div class="dw-bat-meta">
              <div class="dw-bat-top-line">
                <strong id="dw-bat-pct" class="dw-big">--%</strong>
                <span id="dw-bat-state" class="dw-state-pill">Checking...</span>
              </div>
              <span id="dw-bat-est" class="dw-est-sub">Hardware API</span>
              <div class="dw-progress-track"><div id="dw-bat-fill" class="dw-progress-fill"></div></div>
            </div>
          </div>
        </article>

        <article class="dw-card dw-net-card glass-inner-tile">
          <div class="dw-head">
            <span class="dw-kicker">Network Monitor (Est.)</span>
            <span id="dw-net-badge" class="dw-tag">Online</span>
          </div>
          <div class="dw-speed-row">
            <span><em id="dw-dl-arrow" class="speed-arrow speed-arrow-down">↓</em> <strong id="dw-dl-val">--</strong></span>
            <span><em id="dw-ul-arrow" class="speed-arrow speed-arrow-up">↑</em> <strong id="dw-ul-val">--</strong></span>
          </div>
          <div class="dw-actions-row">
            <button type="button" id="dw-test-speed-btn" class="dash-btn dash-btn-sm">Test Speed</button>
            <button type="button" id="dw-open-dash-btn" class="dash-btn dash-btn-sm dash-btn-accent">Dashboard</button>
          </div>
        </article>

        <article class="dw-card dw-gesture-card glass-inner-tile">
          <div class="dw-head">
            <span class="dw-kicker">Home Customizer</span>
            <span id="dw-layout-tag" class="dw-tag">Grid</span>
          </div>
          <p class="dw-mini-copy">Pinch to edit · Long-press &amp; drag · Shake to tidy grid</p>
          <div class="dw-actions-row">
            <button type="button" id="dw-edit-btn" class="dash-btn dash-btn-sm">Pinch / Edit</button>
            <button type="button" id="dw-shake-btn" class="dash-btn dash-btn-sm">Shake Tidy</button>
          </div>
        </article>
      </div>
    `;
  }

  function renderKvGrid(container, entries) {
    if (!container) return;
    container.innerHTML = "";
    for (const [label, val, note] of entries) {
      const box = document.createElement("div");
      box.className = "dash-kv-item";
      const k = document.createElement("span");
      k.className = "dash-kv-key";
      k.textContent = label;
      const v = document.createElement("strong");
      v.className = "dash-kv-val";
      v.textContent = val;
      box.append(k, v);
      if (note) {
        const n = document.createElement("span");
        n.className = "dash-kv-note";
        n.textContent = note;
        box.appendChild(n);
      }
      container.appendChild(box);
    }
  }

  function renderSystemSection(prefs) {
    const kv = document.getElementById("dash-system-kv");
    if (!kv) return;
    const nav = global.navigator || {};
    const platform =
      (nav.userAgentData && nav.userAgentData.platform) || nav.platform || "Unavailable";
    const cores =
      typeof nav.hardwareConcurrency === "number" ? `${nav.hardwareConcurrency} Threads` : "Unavailable";
    const mem =
      typeof nav.deviceMemory === "number" ? `${nav.deviceMemory} GB (Approx.)` : "Unavailable";

    renderKvGrid(kv, [
      ["Host Platform", platform, "Browser Navigator API"],
      ["Screen / Viewport", `${screen.width}×${screen.height} / ${innerWidth}×${innerHeight}`],
      ["CPU Concurrency", cores],
      ["Device Memory", mem],
      ["Page Visibility", document.visibilityState || "visible"],
      ["LocalStorage State", `${global.DashPrefs.getStorageBytes()} bytes saved`, `Theme: ${prefs.theme}`],
    ]);
  }

  function renderBatterySection(b) {
    const badge = document.getElementById("dash-bat-source-badge");
    const pct = document.getElementById("dash-bat-pct");
    const status = document.getElementById("dash-bat-status");
    const est = document.getElementById("dash-bat-est");
    const dashLiquid = document.getElementById("dash-liquid-bat");

    if (badge) {
      badge.textContent = b.sourceLabel;
      badge.className = `dash-pill ${b.mode === "real" ? "dash-pill-real" : "dash-pill-muted"}`;
    }
    if (pct) pct.textContent = b.available ? `${b.levelPct}%` : "Unavailable";
    if (status) status.textContent = b.statusLabel;
    if (est) est.textContent = b.estimateLabel;
    if (dashLiquid) {
      dashLiquid.level = b.available ? b.levelPct : 0;
      dashLiquid.charging = Boolean(b.available && b.charging);
      dashLiquid.classList.toggle("is-unavailable", !b.available);
    }

    // Desktop Home Widget Liquid Battery sync
    const dwBadge = document.getElementById("dw-bat-badge");
    const dwPct = document.getElementById("dw-bat-pct");
    const dwState = document.getElementById("dw-bat-state");
    const dwEst = document.getElementById("dw-bat-est");
    const dwFill = document.getElementById("dw-bat-fill");
    const dwLiquid = document.getElementById("dw-liquid-bat");

    if (dwBadge) dwBadge.textContent = b.available ? "LIVE" : "N/A";
    if (dwPct) dwPct.textContent = b.available ? `${b.levelPct}%` : "N/A";
    if (dwState) dwState.textContent = b.statusLabel;
    if (dwEst) dwEst.textContent = b.estimateLabel;
    if (dwFill) {
      dwFill.style.width = b.available ? `${b.levelPct}%` : "0%";
      dwFill.classList.toggle("is-charging", Boolean(b.available && b.charging));
    }
    if (dwLiquid) {
      dwLiquid.level = b.available ? b.levelPct : 0;
      dwLiquid.charging = Boolean(b.available && b.charging);
      dwLiquid.classList.toggle("is-unavailable", !b.available);
    }
  }

  function renderNetworkSection(net, prefs) {
    const onlineBadge = document.getElementById("dash-net-online-badge");
    if (onlineBadge) {
      onlineBadge.textContent = net.info.online ? "Online" : "Offline";
      onlineBadge.className = `dash-pill ${net.info.online ? "dash-pill-real" : "dash-pill-danger"}`;
    }

    const kv = document.getElementById("dash-net-kv");
    if (kv) {
      const i = net.info;
      renderKvGrid(kv, [
        ["Connection Status", i.online ? "Online" : "Offline"],
        ["Network Info API", i.apiSupported ? "Supported" : "Unavailable"],
        ["Connection Type", i.type ? i.type.toUpperCase() : "Unavailable (Not exposed)"],
        [
          "Effective Type",
          i.effectiveType ? i.effectiveType.toUpperCase() : "Unavailable",
          i.effectiveType ? "Browser quality estimate" : "",
        ],
        [
          "Browser Downlink Est.",
          i.downlinkMbps !== null ? `${i.downlinkMbps} Mbps` : "Unavailable",
        ],
        ["Round-Trip Time (RTT)", i.rttMs !== null ? `${i.rttMs} ms` : "Unavailable"],
        ["Data Saver", i.saveData === null ? "Unavailable" : i.saveData ? "Enabled" : "Off"],
      ]);
    }

    const dlVal = document.getElementById("dash-dl-val");
    const ulVal = document.getElementById("dash-ul-val");
    const dlNote = document.getElementById("dash-dl-note");
    const ulNote = document.getElementById("dash-ul-note");
    const dlArrow = document.getElementById("dash-dl-arrow");
    const ulArrow = document.getElementById("dash-ul-arrow");
    const runBtn = document.getElementById("dash-run-speedtest-btn");
    const autoToggle = document.getElementById("dash-speed-auto-toggle");
    const disc = document.getElementById("dash-speed-disclosure");

    if (dlVal) dlVal.textContent = net.speed.downloadLabel;
    if (ulVal) ulVal.textContent = net.speed.uploadLabel;
    if (dlNote) {
      dlNote.textContent = net.speed.downloadError
        ? net.speed.downloadError
        : net.speed.latencyMs !== null
        ? `TTFB ${net.speed.latencyMs}ms · Est.`
        : `Browser link est: ${net.speed.browserEstimatedDown}`;
    }
    if (ulNote) {
      ulNote.textContent = net.speed.uploadError
        ? net.speed.uploadError
        : net.speed.lastTestedAt
        ? `Tested ${new Date(net.speed.lastTestedAt).toLocaleTimeString()}`
        : "Click Run Speed Test";
    }
    if (dlArrow) dlArrow.classList.toggle("is-active", net.speed.activeDirection === "down");
    if (ulArrow) ulArrow.classList.toggle("is-active", net.speed.activeDirection === "up");
    if (runBtn) {
      runBtn.disabled = net.speed.testing;
      runBtn.textContent = net.speed.testing ? "Testing Speed..." : "Run Speed Test";
    }
    if (autoToggle) autoToggle.checked = Boolean(prefs.speedAutoProbe);
    if (disc) disc.textContent = net.disclosure;

    // Desktop widget mirror
    const dwNetBadge = document.getElementById("dw-net-badge");
    const dwDl = document.getElementById("dw-dl-val");
    const dwUl = document.getElementById("dw-ul-val");
    const dwDlArr = document.getElementById("dw-dl-arrow");
    const dwUlArr = document.getElementById("dw-ul-arrow");
    const dwTestBtn = document.getElementById("dw-test-speed-btn");

    if (dwNetBadge) {
      dwNetBadge.textContent = !net.info.online
        ? "Offline"
        : net.info.effectiveType
        ? net.info.effectiveType.toUpperCase()
        : "Online";
    }
    if (dwDl) dwDl.textContent = net.panel.downText;
    if (dwUl) dwUl.textContent = net.panel.upText;
    if (dwDlArr) dwDlArr.classList.toggle("is-active", net.panel.activeDirection === "down");
    if (dwUlArr) dwUlArr.classList.toggle("is-active", net.panel.activeDirection === "up");
    if (dwTestBtn) {
      dwTestBtn.disabled = net.speed.testing;
      dwTestBtn.textContent = net.speed.testing ? "Testing..." : "Test Speed";
    }
  }

  function syncDesktopWidgetStatus(prefs) {
    const dwLayoutTag = document.getElementById("dw-layout-tag");
    const dwEditBtn = document.getElementById("dw-edit-btn");
    const editing = global.HomeCustomizer ? global.HomeCustomizer.isEditMode() : false;
    if (dwEditBtn) dwEditBtn.textContent = editing ? "Done" : "Pinch / Edit";
    if (dwLayoutTag) dwLayoutTag.textContent = prefs.layoutMode === "freeform" ? "Freeform" : "Grid";

    const dlInput = document.getElementById("dash-dl-endpoint-input");
    const ulInput = document.getElementById("dash-ul-endpoint-input");
    if (dlInput && document.activeElement !== dlInput) dlInput.value = prefs.speedDownloadEndpoint;
    if (ulInput && document.activeElement !== ulInput) ulInput.value = prefs.speedUploadEndpoint;
  }

  function wireDashboardEvents() {
    if (!dashEl) return;

    dashEl.addEventListener("click", (e) => {
      const jumpBtn = e.target.closest("[data-dash-jump]");
      if (jumpBtn) {
        const target = jumpBtn.dataset.dashJump;
        for (const btn of dashEl.querySelectorAll(".dash-nav-chip")) {
          btn.classList.toggle("is-active", btn === jumpBtn);
        }
        const cards = dashEl.querySelectorAll(".dash-card");
        if (target === "all") {
          cards.forEach((c) => (c.hidden = false));
        } else {
          cards.forEach((c) => {
            c.hidden = c.id !== target;
          });
        }
        return;
      }

      if (e.target.closest("#dash-close-btn") && typeof navigateHook === "function") {
        navigateHook("close");
        return;
      }

      if (e.target.closest("#dash-run-speedtest-btn")) {
        global.NetworkMonitor.runSpeedTest();
        return;
      }

      if (e.target.closest("#dash-save-endpoints-btn")) {
        const dl = document.getElementById("dash-dl-endpoint-input").value.trim();
        const ul = document.getElementById("dash-ul-endpoint-input").value.trim();
        global.DashPrefs.update({
          speedDownloadEndpoint: dl,
          speedUploadEndpoint: ul,
        });
        return;
      }

      if (e.target.closest("#dash-reset-endpoints-btn")) {
        global.DashPrefs.update({
          speedDownloadEndpoint: global.DashPrefs.DEFAULT_ENDPOINTS.download,
          speedUploadEndpoint: global.DashPrefs.DEFAULT_ENDPOINTS.upload,
        });
      }
    });

    const autoToggle = document.getElementById("dash-speed-auto-toggle");
    if (autoToggle) {
      autoToggle.addEventListener("change", () =>
        global.DashPrefs.update({ speedAutoProbe: autoToggle.checked })
      );
    }
  }

  function wireDesktopWidgetEvents() {
    if (!widgetsEl) return;
    widgetsEl.addEventListener("click", (e) => {
      if (e.target.closest("#dw-test-speed-btn")) {
        global.NetworkMonitor.runSpeedTest();
      } else if (e.target.closest("#dw-open-dash-btn") && typeof navigateHook === "function") {
        navigateHook("dashboard", "all");
      } else if (e.target.closest("#dw-open-wp-btn") && global.WallpaperManager) {
        global.WallpaperManager.open();
      } else if (e.target.closest("#dw-lock-btn") && global.LockScreenManager) {
        global.LockScreenManager.lock();
      } else if (e.target.closest("#dw-edit-btn")) {
        global.HomeCustomizer.setEditMode(!global.HomeCustomizer.isEditMode());
        syncAll();
      } else if (e.target.closest("#dw-shake-btn")) {
        global.HomeCustomizer.rearrangeGrid("Tidy grid");
        syncAll();
      }
    });
  }

  function jumpToSection(sectionId) {
    if (!dashEl) return;
    const chip =
      dashEl.querySelector(`.dash-nav-chip[data-dash-jump="${sectionId}"]`) ||
      dashEl.querySelector('.dash-nav-chip[data-dash-jump="all"]');
    if (chip) chip.click();
    const targetCard = document.getElementById(sectionId);
    if (targetCard && !targetCard.hidden) {
      targetCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  function focusAddShortcutForm() {
    const backdrop = document.getElementById("add-shortcut-modal-backdrop");
    if (backdrop) {
      backdrop.hidden = false;
      const inp = document.getElementById("sc-name-input");
      if (inp) inp.focus();
    }
  }

  let uiConfigState = {
    showHomeWidgets: true,
    dashPanels: { system: true, battery: true, network: true, speed: true },
  };

  function applyUiConfig(nextUi) {
    if (!nextUi || typeof nextUi !== "object") return;
    const dp = nextUi.dashPanels && typeof nextUi.dashPanels === "object" ? nextUi.dashPanels : {};
    uiConfigState = {
      showHomeWidgets: nextUi.showHomeWidgets !== false,
      dashPanels: {
        system: dp.system !== false,
        battery: dp.battery !== false,
        network: dp.network !== false,
        speed: dp.speed !== false,
      },
    };
    syncAll();
  }

  function applyPanelVisibility() {
    if (widgetsEl) {
      widgetsEl.hidden = !uiConfigState.showHomeWidgets;
    }
    const panelMap = {
      "dash-sec-system": uiConfigState.dashPanels.system,
      "dash-sec-battery": uiConfigState.dashPanels.battery,
      "dash-sec-network": uiConfigState.dashPanels.network,
      "dash-sec-speed": uiConfigState.dashPanels.speed,
    };
    Object.entries(panelMap).forEach(([secId, visible]) => {
      const card = document.getElementById(secId);
      if (card) card.hidden = !visible;
      if (dashEl) {
        const chip = dashEl.querySelector(`.dash-nav-chip[data-dash-jump="${secId}"]`);
        if (chip) chip.hidden = !visible;
      }
    });
  }

  function syncAll() {
    const prefs = global.DashPrefs.get();
    applyThemeAndPrefs(prefs);
    applyPanelVisibility();
    const bat = global.BatteryMonitor.getState();
    const net = global.NetworkMonitor.getState();
    renderPanelBattery(bat);
    renderPanelNetwork(net);
    renderSystemSection(prefs);
    renderBatterySection(bat, prefs);
    renderNetworkSection(net, prefs);
    syncDesktopWidgetStatus(prefs);
  }

  function init({ onNavigate } = {}) {
    navigateHook = onNavigate || null;
    dashEl = document.getElementById("dashboard-panel");
    widgetsEl = document.getElementById("desktop-widgets");

    refs = {
      panelBatteryPill: document.getElementById("panel-battery-pill"),
      panelNetPill: document.getElementById("panel-net-pill"),
      panelSpeedPill: document.getElementById("panel-speed-pill"),
      panelThemeBtn: document.getElementById("panel-theme-btn"),
    };

    if (dashEl) dashEl.innerHTML = buildDashboardMarkup();
    if (widgetsEl) widgetsEl.innerHTML = buildDesktopWidgetsMarkup();

    if (refs.panelThemeBtn) {
      refs.panelThemeBtn.addEventListener("click", () => {
        const cur = global.DashPrefs.get().theme;
        global.DashPrefs.update({ theme: cur === "light" ? "dark" : "light" });
      });
    }
    if (refs.panelBatteryPill) {
      refs.panelBatteryPill.addEventListener("click", () => {
        if (navigateHook) navigateHook("dashboard", "dash-sec-battery");
      });
    }
    if (refs.panelNetPill) {
      refs.panelNetPill.addEventListener("click", () => {
        if (navigateHook) navigateHook("dashboard", "dash-sec-network");
      });
    }
    if (refs.panelSpeedPill) {
      refs.panelSpeedPill.addEventListener("click", () => {
        if (navigateHook) navigateHook("dashboard", "dash-sec-network");
      });
    }

    wireDashboardEvents();
    wireDesktopWidgetEvents();

    global.DashPrefs.subscribe(syncAll);
    global.BatteryMonitor.subscribe(syncAll);
    global.NetworkMonitor.subscribe(syncAll);
    if (global.HomeCustomizer && typeof global.HomeCustomizer.onMotionStatus === "function") {
      global.HomeCustomizer.onMotionStatus(syncAll);
    }

    document.addEventListener("visibilitychange", syncAll);
    window.addEventListener("resize", () => {
      renderSystemSection(global.DashPrefs.get());
    });

    syncAll();
  }

  global.DeviceDashboard = {
    init,
    syncAll,
    applyUiConfig,
    jumpToSection,
    focusAddShortcutForm,
  };
})(window);
