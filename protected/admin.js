(() => {
  "use strict";

  const tabButtons = document.querySelectorAll(".tab-btn");
  const tabPanels = document.querySelectorAll(".tab-panel");
  const toastEl = document.getElementById("toast");
  const liveBadge = document.getElementById("live-badge");
  const lastSavedBadge = document.getElementById("last-saved-badge");

  // Monitor KPIs & feeds
  const kpiActiveUsers = document.getElementById("kpi-active-users");
  const kpiActiveSplit = document.getElementById("kpi-active-split");
  const kpiTotalViews = document.getElementById("kpi-total-views");
  const kpiUniqueTotal = document.getElementById("kpi-unique-total");
  const kpiCmdTotal = document.getElementById("kpi-cmd-total");
  const kpiFailedPins = document.getElementById("kpi-failed-pins");
  const kpiLockouts = document.getElementById("kpi-lockouts");
  const activeTabsBadge = document.getElementById("active-tabs-badge");
  const activeSessionsList = document.getElementById("active-sessions-list");
  const commandStats = document.getElementById("command-stats");
  const eventFilter = document.getElementById("event-filter");
  const eventFeed = document.getElementById("event-feed");
  const lockoutsBox = document.getElementById("lockouts-box");

  // Dynamic CMS Editor Lists
  const appsEditorList = document.getElementById("apps-editor-list");
  const addHomeAppBtn = document.getElementById("add-home-app-btn");
  const pagesEditorList = document.getElementById("pages-editor-list");
  const addCustomPageBtn = document.getElementById("add-custom-page-btn");
  const skillsEditorList = document.getElementById("skills-editor-list");
  const addSkillBtn = document.getElementById("add-skill-btn");

  const resetConfigBtn = document.getElementById("reset-config-btn");
  const clearTelemetryBtn = document.getElementById("clear-telemetry-btn");
  const pinChangeForm = document.getElementById("pin-change-form");
  const logoutBtn = document.getElementById("logout-btn");

  // Confirmation modal
  const confirmModalBackdrop = document.getElementById("confirm-save-backdrop");
  const confirmModalSummary = document.getElementById("confirm-save-summary");
  const confirmSaveCancel = document.getElementById("confirm-save-cancel");
  const confirmSaveYes = document.getElementById("confirm-save-yes");

  let lastSnapshot = null;
  let siteConfig = null;
  let toastTimer = null;
  const dirtyCards = new Set();

  const SKILL_ICON_OPTIONS = [
    "html", "linux", "git", "docker", "actions", "python", "jenkins",
    "flask", "figma", "pytest", "network", "k8s", "mysql", "terraform",
    "js", "aws", "monitoring", "java", "cpp", "ml",
  ];

  const TILE_CLASS_OPTIONS = [
    { value: "", label: "Transparent (Floating)" },
    { value: "is-tile-rounded", label: "Rounded Tile" },
    { value: "is-tile-circle", label: "Circle Tile" },
    { value: "is-tile-light", label: "Light Tile" },
    { value: "is-tile-rounded is-tile-dark-border", label: "Rounded + Dark Border" },
  ];

  function showToast(msg, isErr = false) {
    toastEl.textContent = msg;
    toastEl.className = `toast ${isErr ? "is-err" : ""}`;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 3600);
  }

  async function apiJson(url, options = {}) {
    const res = await fetch(url, {
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
      ...options,
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) {
      window.location.href = "/";
      throw new Error("Session expired.");
    }
    if (!res.ok) {
      throw new Error(data.message || data.error || `Request failed (${res.status})`);
    }
    return data;
  }

  // Tabs
  for (const btn of tabButtons) {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;
      tabButtons.forEach((b) => b.classList.toggle("is-active", b === btn));
      tabPanels.forEach((p) => {
        p.hidden = p.id !== `tab-${target}`;
      });
    });
  }

  // ===========================
  // Local Monitor Renderer
  // ===========================
  function renderSnapshot(snap) {
    if (!snap) return;
    lastSnapshot = snap;

    const { live, telemetry, security } = snap;
    kpiActiveUsers.textContent = String(live.activeUsers || 0);
    kpiActiveSplit.textContent = `Open local tabs: ${live.activeTabs || 0}`;
    activeTabsBadge.textContent = `${live.activeTabs || 0} tab${live.activeTabs === 1 ? "" : "s"}`;

    kpiTotalViews.textContent = String(telemetry.totalPageViews || 0);
    kpiUniqueTotal.textContent = `${telemetry.uniqueVisitorsTotal || 0} unique local sessions`;

    const cmdEntries = Object.entries(telemetry.commandCounts || {}).sort((a, b) => b[1] - a[1]);
    const cmdSum = cmdEntries.reduce((acc, [, n]) => acc + n, 0);
    kpiCmdTotal.textContent = String(cmdSum);

    kpiFailedPins.textContent = String(telemetry.securityStats?.failedLogins || 0);
    kpiLockouts.textContent = `${telemetry.securityStats?.lockouts || 0} lockouts triggered`;

    activeSessionsList.innerHTML = "";
    if (!live.sessions || live.sessions.length === 0) {
      activeSessionsList.className = "list-box empty-state";
      activeSessionsList.textContent = "No local visitors currently connected.";
    } else {
      activeSessionsList.className = "list-box";
      for (const s of live.sessions) {
        const row = document.createElement("div");
        row.className = "session-row";
        const left = document.createElement("span");
        left.textContent = `${s.visitorId} (${s.ip})`;
        const right = document.createElement("span");
        right.className = "page-tag";
        right.textContent = "localhost";
        row.append(left, right);
        activeSessionsList.appendChild(row);
      }
    }

    commandStats.innerHTML = "";
    if (cmdEntries.length === 0) {
      commandStats.className = "list-box empty-state";
      commandStats.textContent = "No commands recorded yet.";
    } else {
      commandStats.className = "list-box";
      for (const [cmd, count] of cmdEntries.slice(0, 12)) {
        const row = document.createElement("div");
        row.className = "cmd-stat-row";
        const cEl = document.createElement("span");
        cEl.textContent = cmd;
        const nEl = document.createElement("strong");
        nEl.textContent = String(count);
        row.append(cEl, nEl);
        commandStats.appendChild(row);
      }
    }

    lockoutsBox.innerHTML = "";
    const locks = security?.activeLocks || [];
    if (locks.length === 0) {
      lockoutsBox.className = "list-box empty-state";
      lockoutsBox.textContent = "No active IP lockouts.";
    } else {
      lockoutsBox.className = "list-box";
      for (const l of locks) {
        const row = document.createElement("div");
        row.className = "session-row";
        row.textContent = `${l.ip} — locked ${l.remainingSec}s remaining`;
        lockoutsBox.appendChild(row);
      }
    }

    renderEventsFeed(telemetry.recentEvents || []);
  }

  function renderEventsFeed(events) {
    const filterVal = eventFilter.value;
    const filtered = events.filter((ev) => {
      if (filterVal === "all") return true;
      if (filterVal === "security") {
        return (
          ev.type.startsWith("security_") ||
          ev.type.startsWith("admin_") ||
          ev.type.startsWith("pin_") ||
          ev.type.startsWith("config_") ||
          ev.type.startsWith("cms_")
        );
      }
      return ev.type === filterVal;
    });

    eventFeed.innerHTML = "";
    if (filtered.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "No local events match this filter.";
      eventFeed.appendChild(empty);
      return;
    }

    for (const ev of filtered.slice(0, 80)) {
      const row = document.createElement("div");
      row.className = "event-row";

      const t = document.createElement("span");
      t.className = "event-time";
      t.textContent = new Date(ev.ts).toLocaleTimeString();

      const ty = document.createElement("span");
      ty.className = "event-type";
      if (ev.type.startsWith("security_")) ty.classList.add("is-sec");
      ty.textContent = ev.type;

      const msg = document.createElement("span");
      msg.textContent = ev.detail;

      const ipEl = document.createElement("span");
      ipEl.className = "event-ip";
      ipEl.textContent = ev.ip;

      row.append(t, ty, msg, ipEl);
      eventFeed.appendChild(row);
    }
  }

  eventFilter.addEventListener("change", () => {
    if (lastSnapshot) renderEventsFeed(lastSnapshot.telemetry.recentEvents || []);
  });

  // ===========================
  // Card Status & Section Titles
  // ===========================
  const CARD_TITLES = {
    homeApps: "Home Desktop Apps & Shortcuts",
    customPages: "Custom App Pages",
    appData: "Social Links & App Targets",
    uiConfig: "Lock Screen, Theme & Dashboard UI",
    terminalData: "Terminal Bio & Pacman Skills",
    notification: "Paper Plane Notification Config",
  };

  function setCardStatus(cardId, isDirty) {
    if (isDirty) dirtyCards.add(cardId);
    else dirtyCards.delete(cardId);

    const badge = document.querySelector(`[data-card-status="${cardId}"]`);
    const saveBtn = document.querySelector(`[data-save-card="${cardId}"]`);
    if (badge) {
      badge.textContent = isDirty ? "Unsaved changes" : "Saved";
      badge.classList.toggle("is-dirty", isDirty);
    }
    if (saveBtn) {
      saveBtn.classList.toggle("is-dirty", isDirty);
    }
  }

  function stampLastSaved(prefix = "Last saved") {
    if (lastSavedBadge) {
      lastSavedBadge.textContent = `${prefix}: ${new Date().toLocaleTimeString()}`;
    }
  }

  // ===========================
  // 1. Home Apps & Custom Pages Editors
  // ===========================
  function createAppIconPreview(app) {
    const box = document.createElement("span");
    box.className = "admin-app-preview";
    if (app.iconType === "img" && app.iconSrc) {
      const img = document.createElement("img");
      img.src = app.iconSrc.startsWith("http") || app.iconSrc.startsWith("/") ? app.iconSrc : `/${app.iconSrc}`;
      img.alt = "";
      box.appendChild(img);
    } else if (app.iconType === "svg-terminal") {
      box.textContent = ">_";
      box.style.background = "#1f2430";
      box.style.color = "#7ee787";
    } else {
      box.textContent = app.iconBadge || (app.label || "AP").slice(0, 2).toUpperCase();
      box.style.background = app.iconColor || "#16a34a";
      box.style.color = "#ffffff";
    }
    return box;
  }

  function buildSelect(options, selected) {
    const sel = document.createElement("select");
    options.forEach((o) => {
      const opt = document.createElement("option");
      opt.value = o.value;
      opt.textContent = o.label;
      if (o.value === selected) opt.selected = true;
      sel.appendChild(opt);
    });
    return sel;
  }

  function createHomeAppCard(app) {
    const card = document.createElement("div");
    card.className = "admin-item-card admin-app-card";
    card.dataset.appId = app.id || `app-${Date.now()}`;
    card.dataset.builtinKey = app.builtinKey || "";
    card.dataset.removable = String(app.removable !== false);

    const head = document.createElement("div");
    head.className = "admin-item-head";

    const titleWrap = document.createElement("div");
    titleWrap.className = "admin-item-title-wrap";
    const preview = createAppIconPreview(app);
    const titleLabel = document.createElement("strong");
    titleLabel.textContent = app.label || "New App";
    const idPill = document.createElement("span");
    idPill.className = "admin-id-pill";
    idPill.textContent = card.dataset.appId;
    titleWrap.append(preview, titleLabel, idPill);

    const controls = document.createElement("div");
    controls.className = "admin-item-controls";

    const visLabel = document.createElement("label");
    visLabel.className = "checkbox-field";
    const visCheck = document.createElement("input");
    visCheck.type = "checkbox";
    visCheck.className = "app-enabled-input";
    visCheck.checked = app.enabled !== false;
    visLabel.append(visCheck, document.createTextNode("Visible"));

    const upBtn = document.createElement("button");
    upBtn.type = "button";
    upBtn.className = "btn-secondary btn-xs";
    upBtn.textContent = "↑";
    upBtn.title = "Move Up";
    upBtn.addEventListener("click", () => {
      const prev = card.previousElementSibling;
      if (prev) {
        appsEditorList.insertBefore(card, prev);
        setCardStatus("homeApps", true);
      }
    });

    const downBtn = document.createElement("button");
    downBtn.type = "button";
    downBtn.className = "btn-secondary btn-xs";
    downBtn.textContent = "↓";
    downBtn.title = "Move Down";
    downBtn.addEventListener("click", () => {
      const next = card.nextElementSibling;
      if (next) {
        appsEditorList.insertBefore(next, card);
        setCardStatus("homeApps", true);
      }
    });

    const rmBtn = document.createElement("button");
    rmBtn.type = "button";
    rmBtn.className = "btn-remove-cmd btn-xs";
    rmBtn.textContent = "Delete";
    if (app.id === "builtin-terminal") {
      rmBtn.disabled = true;
      rmBtn.title = "Core Terminal launcher cannot be deleted";
    }
    rmBtn.addEventListener("click", () => {
      card.remove();
      setCardStatus("homeApps", true);
    });

    controls.append(visLabel, upBtn, downBtn, rmBtn);
    head.append(titleWrap, controls);

    const grid = document.createElement("div");
    grid.className = "admin-app-grid";

    const labelInput = document.createElement("input");
    labelInput.type = "text";
    labelInput.className = "app-label-input";
    labelInput.value = app.label || "";
    labelInput.required = true;
    labelInput.placeholder = "App Label";
    labelInput.addEventListener("input", () => {
      titleLabel.textContent = labelInput.value.trim() || "New App";
    });

    const typeSel = buildSelect(
      [
        { value: "url", label: "External Website / Email URL" },
        { value: "page", label: "Custom App Page (Popup)" },
        { value: "builtin", label: "Built-in App Modal" },
        { value: "command", label: "Run Terminal Command" },
      ],
      app.actionType || "url"
    );
    typeSel.className = "app-type-input";

    const targetInput = document.createElement("input");
    targetInput.type = "text";
    targetInput.className = "app-target-input";
    targetInput.value = app.actionTarget || "";
    targetInput.required = true;
    targetInput.placeholder = "https://... or page-id or command";

    const iconTypeSel = buildSelect(
      [
        { value: "img", label: "Image Path / URL" },
        { value: "badge", label: "Color Badge Tile" },
        { value: "svg-terminal", label: "Terminal SVG" },
      ],
      app.iconType || "badge"
    );
    iconTypeSel.className = "app-icontype-input";

    const iconSrcInput = document.createElement("input");
    iconSrcInput.type = "text";
    iconSrcInput.className = "app-iconsrc-input";
    iconSrcInput.value = app.iconSrc || "";
    iconSrcInput.placeholder = "assets/skills-icon.png or https://...";

    const badgeInput = document.createElement("input");
    badgeInput.type = "text";
    badgeInput.className = "app-badge-input";
    badgeInput.maxLength = 3;
    badgeInput.value = app.iconBadge || "AP";
    badgeInput.placeholder = "2-3 chars";

    const colorInput = document.createElement("input");
    colorInput.type = "color";
    colorInput.className = "app-color-input";
    colorInput.value = /^#[0-9a-fA-F]{6}$/.test(app.iconColor || "") ? app.iconColor : "#16a34a";

    const tileSel = buildSelect(TILE_CLASS_OPTIONS, app.tileClass || "");
    tileSel.className = "app-tile-input";

    const wrapField = (caption, controlEl) => {
      const lbl = document.createElement("label");
      lbl.className = "field";
      const sp = document.createElement("span");
      sp.textContent = caption;
      lbl.append(sp, controlEl);
      return lbl;
    };

    grid.append(
      wrapField("App Name", labelInput),
      wrapField("Action Type", typeSel),
      wrapField("Target URL / Page ID / Command", targetInput),
      wrapField("Icon Mode", iconTypeSel),
      wrapField("Icon Image Path or URL", iconSrcInput),
      wrapField("Badge Text (Fallback)", badgeInput),
      wrapField("Tile Style", tileSel),
      wrapField("Badge Color", colorInput)
    );

    card.append(head, grid);
    return card;
  }

  function collectHomeApps() {
    return Array.from(appsEditorList.querySelectorAll(".admin-app-card"))
      .map((card, idx) => ({
        id: card.dataset.appId || `app-${Date.now()}-${idx}`,
        label: card.querySelector(".app-label-input").value.trim(),
        enabled: Boolean(card.querySelector(".app-enabled-input").checked),
        actionType: card.querySelector(".app-type-input").value,
        actionTarget: card.querySelector(".app-target-input").value.trim(),
        builtinKey: card.dataset.builtinKey || "",
        iconType: card.querySelector(".app-icontype-input").value,
        iconSrc: card.querySelector(".app-iconsrc-input").value.trim(),
        iconBadge: card.querySelector(".app-badge-input").value.trim() || "AP",
        iconColor: card.querySelector(".app-color-input").value || "#16a34a",
        tileClass: card.querySelector(".app-tile-input").value,
        removable: card.dataset.removable !== "false",
      }))
      .filter((a) => a.label && a.actionTarget);
  }

  function createCustomPageCard(page) {
    const pageId = page.id || `page-${Date.now()}`;
    const card = document.createElement("div");
    card.className = "admin-item-card admin-page-card";
    card.dataset.pageId = pageId;

    const head = document.createElement("div");
    head.className = "admin-item-head";

    const titleWrap = document.createElement("div");
    titleWrap.className = "admin-item-title-wrap";
    const badgePill = document.createElement("span");
    badgePill.className = "admin-id-pill is-accent";
    badgePill.textContent = pageId;
    const hTitle = document.createElement("strong");
    hTitle.textContent = page.title || "Untitled Page";
    titleWrap.append(hTitle, badgePill);

    const actions = document.createElement("div");
    actions.className = "admin-item-controls";

    const pinDesktopBtn = document.createElement("button");
    pinDesktopBtn.type = "button";
    pinDesktopBtn.className = "btn-secondary btn-xs";
    pinDesktopBtn.textContent = "+ Pin to Home Desktop";
    pinDesktopBtn.addEventListener("click", () => {
      const existing = Array.from(appsEditorList.querySelectorAll(".admin-app-card")).find(
        (c) =>
          c.querySelector(".app-type-input")?.value === "page" &&
          c.querySelector(".app-target-input")?.value === pageId
      );
      if (existing) {
        showToast("A desktop shortcut for this page already exists above.");
        existing.scrollIntoView({ behavior: "smooth", block: "nearest" });
        return;
      }
      const pTitle = card.querySelector(".page-title-input").value.trim() || "Custom Page";
      const pBadge = card.querySelector(".page-badge-input").value.trim() || pTitle.slice(0, 2);
      const appCard = createHomeAppCard({
        id: `app-${pageId}`,
        label: pTitle.slice(0, 24),
        enabled: true,
        actionType: "page",
        actionTarget: pageId,
        iconType: "badge",
        iconBadge: pBadge.slice(0, 3).toUpperCase(),
        iconColor: "#0ea5e9",
        tileClass: "is-tile-rounded",
        removable: true,
      });
      appsEditorList.appendChild(appCard);
      setCardStatus("homeApps", true);
      showToast(`Pinned "${pTitle}" to Home Desktop list — click Save on both cards!`);
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn-remove-cmd btn-xs";
    delBtn.textContent = "Delete Page";
    delBtn.addEventListener("click", () => {
      card.remove();
      setCardStatus("customPages", true);
    });

    actions.append(pinDesktopBtn, delBtn);
    head.append(titleWrap, actions);

    const wrapField = (caption, controlEl) => {
      const lbl = document.createElement("label");
      lbl.className = "field";
      const sp = document.createElement("span");
      sp.textContent = caption;
      lbl.append(sp, controlEl);
      return lbl;
    };

    const row1 = document.createElement("div");
    row1.className = "field-row-3";
    const titleInp = document.createElement("input");
    titleInp.type = "text";
    titleInp.className = "page-title-input";
    titleInp.required = true;
    titleInp.value = page.title || "";
    titleInp.addEventListener("input", () => {
      hTitle.textContent = titleInp.value.trim() || "Untitled Page";
    });

    const badgeInp = document.createElement("input");
    badgeInp.type = "text";
    badgeInp.className = "page-badge-input";
    badgeInp.value = page.badge || "PAGE";

    const subInp = document.createElement("input");
    subInp.type = "text";
    subInp.className = "page-sub-input";
    subInp.value = page.subtitle || "";
    subInp.placeholder = "Optional subtitle";
    row1.append(
      wrapField("Page Title", titleInp),
      wrapField("Badge", badgeInp),
      wrapField("Subtitle", subInp)
    );

    const bodyInp = document.createElement("textarea");
    bodyInp.rows = 3;
    bodyInp.className = "page-body-input";
    bodyInp.value = page.body || "";
    bodyInp.placeholder = "Page text (blank line = new paragraph, '- item' = bullet point)";

    const row2 = document.createElement("div");
    row2.className = "field-row-3";
    const imgInp = document.createElement("input");
    imgInp.type = "text";
    imgInp.className = "page-img-input";
    imgInp.value = page.imageUrl || "";
    imgInp.placeholder = "assets/... or https://...";

    const linkLblInp = document.createElement("input");
    linkLblInp.type = "text";
    linkLblInp.className = "page-linklbl-input";
    linkLblInp.value = page.linkLabel || "Open Link ↗";

    const linkUrlInp = document.createElement("input");
    linkUrlInp.type = "text";
    linkUrlInp.className = "page-linkurl-input";
    linkUrlInp.value = page.linkUrl || "";
    linkUrlInp.placeholder = "https://... (optional button)";
    row2.append(
      wrapField("Banner Image Path / URL", imgInp),
      wrapField("Action Button Label", linkLblInp),
      wrapField("Action Button URL", linkUrlInp)
    );

    const embedInp = document.createElement("input");
    embedInp.type = "text";
    embedInp.className = "page-embed-input";
    embedInp.value = page.embedUrl || "";
    embedInp.placeholder = "https://... or relative .html (optional interactive iframe)";

    const stack = document.createElement("div");
    stack.className = "form-stack";
    stack.append(row1, wrapField("Page Body Content", bodyInp), row2, wrapField("Optional Embed Iframe URL", embedInp));

    card.append(head, stack);
    return card;
  }

  function collectCustomPages() {
    return Array.from(pagesEditorList.querySelectorAll(".admin-page-card"))
      .map((card) => ({
        id: card.dataset.pageId,
        title: card.querySelector(".page-title-input").value.trim(),
        badge: card.querySelector(".page-badge-input").value.trim() || "PAGE",
        subtitle: card.querySelector(".page-sub-input").value.trim(),
        body: card.querySelector(".page-body-input").value.trim(),
        imageUrl: card.querySelector(".page-img-input").value.trim(),
        linkLabel: card.querySelector(".page-linklbl-input").value.trim() || "Open Link ↗",
        linkUrl: card.querySelector(".page-linkurl-input").value.trim(),
        embedUrl: card.querySelector(".page-embed-input").value.trim(),
      }))
      .filter((p) => p.title);
  }

  // ===========================
  // 2. Pacman Skills Editor
  // ===========================
  function createSkillEditorRow(sk) {
    const row = document.createElement("div");
    row.className = "admin-skill-row";

    const nameInp = document.createElement("input");
    nameInp.type = "text";
    nameInp.className = "sk-name-input";
    nameInp.value = sk.name || "";
    nameInp.required = true;
    nameInp.placeholder = "Skill / Tool Name";

    const catInp = document.createElement("input");
    catInp.type = "text";
    catInp.className = "sk-cat-input";
    catInp.value = sk.cat || "";
    catInp.placeholder = "Category";

    const tierInp = document.createElement("input");
    tierInp.type = "text";
    tierInp.className = "sk-tier-input";
    tierInp.value = sk.tier || "Proficient";
    tierInp.placeholder = "Level / Tier";

    const pctInp = document.createElement("input");
    pctInp.type = "number";
    pctInp.className = "sk-pct-input";
    pctInp.min = 1;
    pctInp.max = 100;
    pctInp.required = true;
    pctInp.value = sk.pct || 80;

    const iconSel = buildSelect(
      SKILL_ICON_OPTIONS.map((k) => ({ value: k, label: k })),
      sk.icon || "network"
    );
    iconSel.className = "sk-icon-input";

    const colorInp = document.createElement("input");
    colorInp.type = "color";
    colorInp.className = "sk-color-input";
    colorInp.value = /^#[0-9a-fA-F]{6}$/.test(sk.color || "") ? sk.color : "#8fd47c";

    const upBtn = document.createElement("button");
    upBtn.type = "button";
    upBtn.className = "btn-secondary btn-xs";
    upBtn.textContent = "↑";
    upBtn.addEventListener("click", () => {
      if (row.previousElementSibling) {
        skillsEditorList.insertBefore(row, row.previousElementSibling);
        setCardStatus("terminalData", true);
      }
    });

    const rmBtn = document.createElement("button");
    rmBtn.type = "button";
    rmBtn.className = "btn-remove-cmd btn-xs";
    rmBtn.textContent = "×";
    rmBtn.title = "Remove Skill";
    rmBtn.addEventListener("click", () => {
      row.remove();
      setCardStatus("terminalData", true);
    });

    row.append(nameInp, catInp, tierInp, pctInp, iconSel, colorInp, upBtn, rmBtn);
    return row;
  }

  function collectSkillsList() {
    return Array.from(skillsEditorList.querySelectorAll(".admin-skill-row"))
      .map((row) => ({
        name: row.querySelector(".sk-name-input").value.trim(),
        cat: row.querySelector(".sk-cat-input").value.trim() || "Tech",
        tier: row.querySelector(".sk-tier-input").value.trim() || "Proficient",
        pct: Number(row.querySelector(".sk-pct-input").value) || 75,
        icon: row.querySelector(".sk-icon-input").value,
        color: row.querySelector(".sk-color-input").value,
      }))
      .filter((s) => s.name);
  }

  // ===========================
  // Populate & Merge Sections
  // ===========================
  const SECTION_POPULATORS = {
    homeApps(cfg) {
      appsEditorList.innerHTML = "";
      (cfg.homeApps || []).forEach((app) => {
        appsEditorList.appendChild(createHomeAppCard(app));
      });
    },

    customPages(cfg) {
      pagesEditorList.innerHTML = "";
      const pages = cfg.customPages || [];
      if (pages.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent = 'No custom pages created yet. Click "+ Create New Page" to build a static page and pin it to Home Desktop.';
        pagesEditorList.appendChild(empty);
      } else {
        pages.forEach((p) => pagesEditorList.appendChild(createCustomPageCard(p)));
      }
    },

    appData(cfg) {
      const ad = cfg.appData || {};
      document.getElementById("cfg-app-portfolio").value = ad.portfolioUrl || "";
      document.getElementById("cfg-app-gh-handle").value = ad.githubHandle || "";
      document.getElementById("cfg-app-gh-url").value = ad.githubUrl || "";
      document.getElementById("cfg-app-linkedin").value = ad.linkedinUrl || "";
      document.getElementById("cfg-app-email").value = ad.email || "";
      document.getElementById("cfg-app-ig-handle").value = ad.instagramHandle || "";
      document.getElementById("cfg-app-ig-url").value = ad.instagramUrl || "";
      document.getElementById("cfg-app-sc-handle").value = ad.snapchatHandle || "";
      document.getElementById("cfg-app-sc-url").value = ad.snapchatUrl || "";
      document.getElementById("cfg-app-fb-url").value = ad.facebookUrl || "";
      document.getElementById("cfg-app-x-url").value = ad.xUrl || "";
    },

    uiConfig(cfg) {
      const ui = cfg.uiConfig || {};
      const dp = ui.dashPanels || {};
      document.getElementById("cfg-ui-title").value = ui.windowTitle || "";
      document.getElementById("cfg-ui-lock-welcome").value = ui.lockWelcome || "Welcome";
      document.getElementById("cfg-ui-lock-btn").value = ui.lockButtonText || "Log In";
      document.getElementById("cfg-ui-lock-top").value = ui.lockTopLabel || "sudhan-lockscreen";
      document.getElementById("cfg-ui-theme").value = ui.defaultTheme || "dark";
      document.getElementById("cfg-ui-accent").value = ui.defaultAccent || "green";
      document.getElementById("cfg-ui-layout").value = ui.defaultLayout || "grid";
      document.getElementById("cfg-ui-widgets").checked = ui.showHomeWidgets !== false;
      document.getElementById("cfg-ui-activities").checked = ui.showActivitiesBtn !== false;
      document.getElementById("cfg-ui-pan-system").checked = dp.system !== false;
      document.getElementById("cfg-ui-pan-battery").checked = dp.battery !== false;
      document.getElementById("cfg-ui-pan-network").checked = dp.network !== false;
      document.getElementById("cfg-ui-pan-speed").checked = dp.speed !== false;
    },

    terminalData(cfg) {
      const td = cfg.terminalData || {};
      document.getElementById("cfg-td-name").value = td.fullName || "";
      document.getElementById("cfg-td-role").value = td.role || "";
      document.getElementById("cfg-td-location").value = td.location || "";
      document.getElementById("cfg-td-edu").value = td.education || "";
      document.getElementById("cfg-td-college").value = td.college || "";
      document.getElementById("cfg-td-status").value = td.status || "";
      document.getElementById("cfg-td-intern").value = td.internSummary || "";
      document.getElementById("cfg-td-other").value = td.otherInterns || "";
      document.getElementById("cfg-td-course").value = td.course || "";

      skillsEditorList.innerHTML = "";
      (td.skills || []).forEach((s) => skillsEditorList.appendChild(createSkillEditorRow(s)));
    },

    notification(cfg) {
      const n = cfg.notification || {};
      document.getElementById("cfg-notif-title").value = n.title || "";
      document.getElementById("cfg-notif-commands").value = (n.commands || []).join("\n");
      document.getElementById("cfg-notif-speed").value = n.speed ?? 5;
      document.getElementById("cfg-notif-delay").value = n.startDelayMs ?? 450;
      document.getElementById("cfg-notif-once").checked = Boolean(n.showOnce);
    },
  };

  const SECTION_MERGERS = {
    homeApps(target) {
      target.homeApps = collectHomeApps();
    },

    customPages(target) {
      target.customPages = collectCustomPages();
    },

    appData(target) {
      const ad = {
        portfolioUrl: document.getElementById("cfg-app-portfolio").value.trim(),
        githubHandle: document.getElementById("cfg-app-gh-handle").value.trim(),
        githubUrl: document.getElementById("cfg-app-gh-url").value.trim(),
        linkedinUrl: document.getElementById("cfg-app-linkedin").value.trim(),
        email: document.getElementById("cfg-app-email").value.trim(),
        instagramHandle: document.getElementById("cfg-app-ig-handle").value.trim(),
        instagramUrl: document.getElementById("cfg-app-ig-url").value.trim(),
        snapchatHandle: document.getElementById("cfg-app-sc-handle").value.trim(),
        snapchatUrl: document.getElementById("cfg-app-sc-url").value.trim(),
        facebookUrl: document.getElementById("cfg-app-fb-url").value.trim(),
        xUrl: document.getElementById("cfg-app-x-url").value.trim(),
      };
      target.appData = ad;

      // Keep built-in desktop shortcut targets synchronized if still present
      const syncMap = {
        "builtin-portfolio": ad.portfolioUrl,
        "builtin-facebook": ad.facebookUrl,
        "builtin-x": ad.xUrl,
        "builtin-email": `mailto:${ad.email}`,
      };
      if (Array.isArray(target.homeApps)) {
        target.homeApps.forEach((app) => {
          if (syncMap[app.id] && app.actionType === "url") {
            app.actionTarget = syncMap[app.id];
          }
        });
      }
    },

    uiConfig(target) {
      target.uiConfig = {
        windowTitle: document.getElementById("cfg-ui-title").value.trim(),
        lockWelcome: document.getElementById("cfg-ui-lock-welcome").value.trim(),
        lockButtonText: document.getElementById("cfg-ui-lock-btn").value.trim(),
        lockTopLabel: document.getElementById("cfg-ui-lock-top").value.trim(),
        defaultTheme: document.getElementById("cfg-ui-theme").value,
        defaultAccent: document.getElementById("cfg-ui-accent").value,
        defaultLayout: document.getElementById("cfg-ui-layout").value,
        showHomeWidgets: document.getElementById("cfg-ui-widgets").checked,
        showActivitiesBtn: document.getElementById("cfg-ui-activities").checked,
        dashPanels: {
          system: document.getElementById("cfg-ui-pan-system").checked,
          battery: document.getElementById("cfg-ui-pan-battery").checked,
          network: document.getElementById("cfg-ui-pan-network").checked,
          speed: document.getElementById("cfg-ui-pan-speed").checked,
        },
      };
    },

    terminalData(target) {
      target.terminalData = {
        fullName: document.getElementById("cfg-td-name").value.trim(),
        role: document.getElementById("cfg-td-role").value.trim(),
        location: document.getElementById("cfg-td-location").value.trim(),
        education: document.getElementById("cfg-td-edu").value.trim(),
        college: document.getElementById("cfg-td-college").value.trim(),
        status: document.getElementById("cfg-td-status").value.trim(),
        internSummary: document.getElementById("cfg-td-intern").value.trim(),
        otherInterns: document.getElementById("cfg-td-other").value.trim(),
        course: document.getElementById("cfg-td-course").value.trim(),
        skills: collectSkillsList(),
      };
    },

    notification(target) {
      target.notification = {
        title: document.getElementById("cfg-notif-title").value.trim(),
        commands: document
          .getElementById("cfg-notif-commands")
          .value.split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        speed: Number(document.getElementById("cfg-notif-speed").value) || 5,
        startDelayMs: Number(document.getElementById("cfg-notif-delay").value) || 450,
        showOnce: document.getElementById("cfg-notif-once").checked,
      };
    },
  };

  function populateConfigForms(cfg) {
    siteConfig = cfg;
    for (const cardId of Object.keys(SECTION_POPULATORS)) {
      SECTION_POPULATORS[cardId](cfg);
      setCardStatus(cardId, false);
    }
  }

  function validatePanelInputs(panel) {
    if (!panel) return true;
    const fields = panel.querySelectorAll("input, textarea, select");
    for (const field of fields) {
      if (!field.checkValidity()) {
        const tabPanel = panel.closest(".tab-panel");
        if (tabPanel && tabPanel.hidden) {
          const tabId = tabPanel.id.replace(/^tab-/, "");
          const tabBtn = document.querySelector(`.tab-btn[data-tab="${tabId}"]`);
          if (tabBtn) tabBtn.click();
        }
        field.reportValidity();
        return false;
      }
    }
    return true;
  }

  async function saveSingleCard(cardId) {
    if (!siteConfig || !SECTION_MERGERS[cardId]) return;
    const panel = document.querySelector(`.panel[data-card="${cardId}"]`);
    if (!validatePanelInputs(panel)) return;

    try {
      const next = JSON.parse(JSON.stringify(siteConfig));
      SECTION_MERGERS[cardId](next);
      const res = await apiJson("/api/admin/site-config", {
        method: "PUT",
        body: JSON.stringify(next),
      });
      siteConfig = res.siteConfig;
      SECTION_POPULATORS[cardId](res.siteConfig);
      setCardStatus(cardId, false);
      stampLastSaved("Last saved");
      if (res.githubDeploy && res.githubDeploy.cms) {
        renderGitHubCms(res.githubDeploy.cms);
      }
      if (res.githubDeploy && !res.githubDeploy.ok) {
        showToast(`Saved ${CARD_TITLES[cardId] || cardId} locally (GitHub sync failed: ${res.githubDeploy.message})`, true);
      } else if (res.githubDeploy && res.githubDeploy.ok) {
        showToast(`Saved ${CARD_TITLES[cardId] || cardId} & pushed to GitHub!`);
      } else {
        showToast(`Saved ${CARD_TITLES[cardId] || cardId}!`);
      }
    } catch (err) {
      showToast(err.message, true);
    }
  }

  async function commitAllConfig() {
    for (const cardId of Object.keys(SECTION_MERGERS)) {
      const panel = document.querySelector(`.panel[data-card="${cardId}"]`);
      if (!validatePanelInputs(panel)) return false;
    }

    const next = JSON.parse(JSON.stringify(siteConfig));
    for (const cardId of Object.keys(SECTION_MERGERS)) {
      SECTION_MERGERS[cardId](next);
    }

    const res = await apiJson("/api/admin/site-config", {
      method: "PUT",
      body: JSON.stringify(next),
    });
    populateConfigForms(res.siteConfig);
    stampLastSaved("Last saved");
    if (res.githubDeploy && res.githubDeploy.cms) {
      renderGitHubCms(res.githubDeploy.cms);
    }
    if (res.githubDeploy && !res.githubDeploy.ok) {
      showToast(`Saved locally — GitHub auto-deploy failed: ${res.githubDeploy.message}`, true);
    } else if (res.githubDeploy && res.githubDeploy.ok) {
      showToast("All sections saved & published live to GitHub!");
    } else {
      showToast("All Admin changes saved cleanly!");
    }
    return true;
  }

  function openConfirmSaveModal() {
    for (const cardId of Object.keys(SECTION_MERGERS)) {
      const panel = document.querySelector(`.panel[data-card="${cardId}"]`);
      if (!validatePanelInputs(panel)) return;
    }
    const dirtyNames = Array.from(dirtyCards).map((id) => CARD_TITLES[id] || id);
    confirmModalSummary.textContent =
      dirtyNames.length > 0
        ? `Save changes for: ${dirtyNames.join(", ")} (and auto-push to GitHub if Auto-Deploy is enabled)?`
        : "Save all current Home Apps, Custom Pages, UI Controls, Skills, and Notification settings?";
    confirmModalBackdrop.hidden = false;
    confirmSaveYes.focus();
  }

  function closeConfirmSaveModal() {
    confirmModalBackdrop.hidden = true;
  }

  for (const panel of document.querySelectorAll(".panel[data-card]")) {
    const cardId = panel.dataset.card;
    panel.addEventListener("input", () => setCardStatus(cardId, true));
    panel.addEventListener("change", () => setCardStatus(cardId, true));
  }

  for (const btn of document.querySelectorAll("[data-save-card]")) {
    btn.addEventListener("click", () => saveSingleCard(btn.dataset.saveCard));
  }

  for (const btn of document.querySelectorAll("[data-confirm-save]")) {
    btn.addEventListener("click", openConfirmSaveModal);
  }

  confirmSaveCancel.addEventListener("click", closeConfirmSaveModal);
  confirmModalBackdrop.addEventListener("click", (e) => {
    if (e.target === confirmModalBackdrop) closeConfirmSaveModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !confirmModalBackdrop.hidden) closeConfirmSaveModal();
  });

  confirmSaveYes.addEventListener("click", async () => {
    confirmSaveYes.disabled = true;
    try {
      const ok = await commitAllConfig();
      if (ok) closeConfirmSaveModal();
    } catch (err) {
      showToast(err.message, true);
    } finally {
      confirmSaveYes.disabled = false;
    }
  });

  if (addHomeAppBtn) {
    addHomeAppBtn.addEventListener("click", () => {
      const card = createHomeAppCard({
        id: `app-${Date.now()}`,
        label: "New App",
        enabled: true,
        actionType: "url",
        actionTarget: "https://github.com/SUDARSHNACHAND",
        iconType: "badge",
        iconBadge: "NEW",
        iconColor: "#3b82f6",
        tileClass: "is-tile-rounded",
        removable: true,
      });
      appsEditorList.appendChild(card);
      setCardStatus("homeApps", true);
      card.querySelector(".app-label-input")?.focus();
    });
  }

  if (addCustomPageBtn) {
    addCustomPageBtn.addEventListener("click", () => {
      const empty = pagesEditorList.querySelector(".empty-state");
      if (empty) empty.remove();
      const card = createCustomPageCard({
        id: `page-${Date.now()}`,
        title: "New Portfolio Page",
        badge: "PAGE",
        subtitle: "Custom overview & links",
        body: "- Point one\n- Point two",
        linkLabel: "Open Resource ↗",
        linkUrl: "",
      });
      pagesEditorList.appendChild(card);
      setCardStatus("customPages", true);
      card.querySelector(".page-title-input")?.focus();
    });
  }

  if (addSkillBtn) {
    addSkillBtn.addEventListener("click", () => {
      const row = createSkillEditorRow({
        name: "New Tool",
        cat: "DevOps",
        tier: "Proficient",
        pct: 80,
        icon: "network",
        color: "#6aa6ff",
      });
      skillsEditorList.appendChild(row);
      setCardStatus("terminalData", true);
      row.querySelector(".sk-name-input")?.focus();
    });
  }

  resetConfigBtn.addEventListener("click", async () => {
    if (!window.confirm("Reset all Home Apps, Pages, UI Controls, Skills, and Notification settings to defaults?")) {
      return;
    }
    try {
      const res = await apiJson("/api/admin/site-config/reset", { method: "POST" });
      populateConfigForms(res.siteConfig);
      stampLastSaved("Reset & saved");
      if (res.githubDeploy && res.githubDeploy.cms) renderGitHubCms(res.githubDeploy.cms);
      showToast("Reset configuration to defaults.");
    } catch (err) {
      showToast(err.message, true);
    }
  });

  clearTelemetryBtn.addEventListener("click", async () => {
    try {
      await apiJson("/api/admin/telemetry/clear", { method: "POST" });
      showToast("Cleared local visitor telemetry logs.");
    } catch (err) {
      showToast(err.message, true);
    }
  });

  pinChangeForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const currentPin = document.getElementById("pin-current").value.trim();
    const newPin = document.getElementById("pin-new").value.trim();
    const confirmPin = document.getElementById("pin-confirm").value.trim();

    if (!/^\d{6}$/.test(newPin)) {
      showToast("New PIN must be exactly 6 digits.", true);
      return;
    }
    if (newPin !== confirmPin) {
      showToast("New PIN and confirmation do not match.", true);
      return;
    }
    try {
      await apiJson("/api/auth/change-pin", {
        method: "POST",
        body: JSON.stringify({ currentPin, newPin }),
      });
      pinChangeForm.reset();
      showToast("6-digit Admin PIN updated securely in .env!");
    } catch (err) {
      showToast(err.message, true);
    }
  });

  logoutBtn.addEventListener("click", async () => {
    try {
      await apiJson("/api/auth/logout", { method: "POST" });
    } catch (_err) {}
    window.location.href = "/";
  });

  // ===========================
  // Git-Based CMS (GitHub API)
  // ===========================
  const cmsTokenBadge = document.getElementById("cms-token-badge");
  const cmsTokenInput = document.getElementById("cms-token-input");
  const cmsClearTokenBtn = document.getElementById("cms-clear-token-btn");
  const cmsTestBtn = document.getElementById("cms-test-btn");
  const cmsCommitMsg = document.getElementById("cms-commit-msg");
  const cmsAutodeployToggle = document.getElementById("cms-autodeploy-toggle");
  const cmsSaveCfgBtn = document.getElementById("cms-save-cfg-btn");
  const cmsLastStatus = document.getElementById("cms-last-status");
  const cmsReposList = document.getElementById("cms-repos-list");
  const cmsAddRepoBtn = document.getElementById("cms-add-repo-btn");
  const cmsPublishMsg = document.getElementById("cms-publish-msg");
  const cmsPublishBtn = document.getElementById("cms-publish-btn");
  const cmsPullBtn = document.getElementById("cms-pull-btn");
  const cmsTestOutput = document.getElementById("cms-test-output");
  const cmsLastTime = document.getElementById("cms-last-time");
  const cmsHistoryList = document.getElementById("cms-history-list");

  function createRepoRow(repoItem) {
    const row = document.createElement("div");
    row.className = "cms-repo-row";

    const checkWrap = document.createElement("label");
    checkWrap.className = "cms-repo-check";
    const enabledInput = document.createElement("input");
    enabledInput.type = "checkbox";
    enabledInput.className = "cms-repo-enabled";
    enabledInput.checked = Boolean(repoItem.enabled);
    checkWrap.append(enabledInput, document.createTextNode("Publish"));

    const ownerInput = document.createElement("input");
    ownerInput.type = "text";
    ownerInput.className = "cms-repo-owner";
    ownerInput.placeholder = "Owner (e.g. SUDARSHNACHAND)";
    ownerInput.value = repoItem.owner || "SUDARSHNACHAND";

    const repoInput = document.createElement("input");
    repoInput.type = "text";
    repoInput.className = "cms-repo-name";
    repoInput.placeholder = "Repo (e.g. profile-)";
    repoInput.value = repoItem.repo || "";

    const branchInput = document.createElement("input");
    branchInput.type = "text";
    branchInput.className = "cms-repo-branch";
    branchInput.placeholder = "Branch";
    branchInput.value = repoItem.branch || "main";

    const rmBtn = document.createElement("button");
    rmBtn.type = "button";
    rmBtn.className = "btn-secondary cms-repo-rm";
    rmBtn.textContent = "Remove";
    rmBtn.addEventListener("click", () => {
      if (cmsReposList.children.length > 1) row.remove();
      else showToast("Keep at least one target repository row.", true);
    });

    row.append(checkWrap, ownerInput, repoInput, branchInput, rmBtn);
    return row;
  }

  function readRepoRows() {
    if (!cmsReposList) return [];
    return Array.from(cmsReposList.querySelectorAll(".cms-repo-row"))
      .map((row) => ({
        enabled: Boolean(row.querySelector(".cms-repo-enabled")?.checked),
        owner: (row.querySelector(".cms-repo-owner")?.value || "").trim(),
        repo: (row.querySelector(".cms-repo-name")?.value || "").trim(),
        branch: (row.querySelector(".cms-repo-branch")?.value || "main").trim() || "main",
        files: ["site-config.json", "notification-config.js"],
      }))
      .filter((r) => r.owner && r.repo);
  }

  function renderGitHubCms(cms) {
    if (!cms) return;
    if (cmsTokenBadge) {
      cmsTokenBadge.textContent = cms.tokenConfigured
        ? `PAT Saved (${cms.tokenMask || "configured"})`
        : "PAT Not Configured";
      cmsTokenBadge.classList.toggle("is-ok", Boolean(cms.tokenConfigured));
      cmsTokenBadge.classList.toggle("is-dirty", !cms.tokenConfigured);
    }
    if (cmsTokenInput) {
      cmsTokenInput.value = "";
      cmsTokenInput.placeholder = cms.tokenConfigured
        ? `Saved (${cms.tokenMask || "hidden"}) — enter new PAT to replace`
        : "ghp_... or github_pat_...";
    }
    if (cmsCommitMsg && typeof cms.defaultCommitMessage === "string") {
      cmsCommitMsg.value = cms.defaultCommitMessage;
    }
    if (cmsAutodeployToggle) {
      cmsAutodeployToggle.checked = Boolean(cms.autoDeployOnSave);
    }
    if (cmsLastStatus) {
      const st = cms.lastDeployStatus || "never";
      cmsLastStatus.textContent = st === "ok" ? "Last Sync OK" : st === "error" ? "Sync Error" : "Idle";
      cmsLastStatus.classList.toggle("is-ok", st === "ok");
      cmsLastStatus.classList.toggle("is-dirty", st === "error");
    }
    if (cmsLastTime) {
      cmsLastTime.textContent = cms.lastDeployAt
        ? `Last sync: ${new Date(cms.lastDeployAt).toLocaleString()}`
        : "Never published";
    }
    if (cmsReposList) {
      cmsReposList.innerHTML = "";
      (cms.repos || []).forEach((r) => cmsReposList.appendChild(createRepoRow(r)));
    }
    if (cmsHistoryList) {
      cmsHistoryList.innerHTML = "";
      const hist = Array.isArray(cms.history) ? cms.history : [];
      if (hist.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent = "No GitHub deployments recorded yet.";
        cmsHistoryList.appendChild(empty);
      } else {
        hist.forEach((h) => {
          const item = document.createElement("div");
          item.className = "cms-hist-item";
          const head = document.createElement("div");
          head.className = "cms-hist-head";
          const badge = document.createElement("span");
          badge.className = `cms-hist-badge ${h.ok ? "is-ok" : "is-err"}`;
          badge.textContent = `${String(h.trigger || "manual").toUpperCase()} · ${h.ok ? "OK" : "ERR"}`;
          const time = document.createElement("span");
          time.className = "cms-hist-time";
          time.textContent = h.timestamp ? new Date(h.timestamp).toLocaleString() : "";
          head.append(badge, time);
          const summary = document.createElement("div");
          summary.className = "cms-hist-summary";
          summary.textContent = h.summary || h.commitMessage || "Completed";
          item.append(head, summary);
          if (Array.isArray(h.results) && h.results.length > 0) {
            const files = document.createElement("div");
            files.className = "cms-hist-files";
            h.results.forEach((rf) => {
              const pill = document.createElement("span");
              pill.className = `cms-file-pill is-${rf.status || "updated"}`;
              pill.textContent = `${rf.repo}:${rf.filePath} (${rf.status})`;
              files.appendChild(pill);
            });
            item.appendChild(files);
          }
          cmsHistoryList.appendChild(item);
        });
      }
    }
  }

  async function loadGitHubCmsStatus() {
    try {
      const res = await apiJson("/api/admin/github/status");
      if (res.cms) renderGitHubCms(res.cms);
    } catch (_err) {}
  }

  if (cmsAddRepoBtn) {
    cmsAddRepoBtn.addEventListener("click", () => {
      cmsReposList.appendChild(
        createRepoRow({ owner: "SUDARSHNACHAND", repo: "", branch: "main", enabled: true })
      );
    });
  }

  if (cmsSaveCfgBtn) {
    cmsSaveCfgBtn.addEventListener("click", async () => {
      try {
        cmsSaveCfgBtn.disabled = true;
        const payload = {
          autoDeployOnSave: Boolean(cmsAutodeployToggle?.checked),
          defaultCommitMessage: (cmsCommitMsg?.value || "").trim(),
          repos: readRepoRows(),
        };
        const rawTok = (cmsTokenInput?.value || "").trim();
        if (rawTok) payload.token = rawTok;
        const res = await apiJson("/api/admin/github/config", {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        renderGitHubCms(res.cms);
        showToast("GitHub CMS settings saved.");
      } catch (err) {
        showToast(err.message, true);
      } finally {
        cmsSaveCfgBtn.disabled = false;
      }
    });
  }

  if (cmsClearTokenBtn) {
    cmsClearTokenBtn.addEventListener("click", async () => {
      try {
        cmsClearTokenBtn.disabled = true;
        const res = await apiJson("/api/admin/github/config", {
          method: "PUT",
          body: JSON.stringify({ clearToken: true }),
        });
        renderGitHubCms(res.cms);
        showToast("Removed saved GitHub PAT from server .env.");
      } catch (err) {
        showToast(err.message, true);
      } finally {
        cmsClearTokenBtn.disabled = false;
      }
    });
  }

  if (cmsTestBtn) {
    cmsTestBtn.addEventListener("click", async () => {
      try {
        cmsTestBtn.disabled = true;
        const body = { repos: readRepoRows() };
        const rawTok = (cmsTokenInput?.value || "").trim();
        if (rawTok) body.token = rawTok;
        const res = await apiJson("/api/admin/github/test", {
          method: "POST",
          body: JSON.stringify(body),
        });
        if (cmsTestOutput) {
          cmsTestOutput.hidden = false;
          cmsTestOutput.classList.remove("is-err");
          cmsTestOutput.classList.add("is-ok");
          const repoLines = (res.repos || [])
            .map((r) => `${r.repo} (${r.branch}): ${r.ok ? (r.canPush ? "push OK" : "read-only") : r.message}`)
            .join(" | ");
          cmsTestOutput.textContent = `${res.message}${repoLines ? ` — ${repoLines}` : ""}`;
        }
        showToast(res.message);
      } catch (err) {
        if (cmsTestOutput) {
          cmsTestOutput.hidden = false;
          cmsTestOutput.classList.remove("is-ok");
          cmsTestOutput.classList.add("is-err");
          cmsTestOutput.textContent = err.message;
        }
        showToast(err.message, true);
      } finally {
        cmsTestBtn.disabled = false;
      }
    });
  }

  if (cmsPublishBtn) {
    cmsPublishBtn.addEventListener("click", async () => {
      try {
        cmsPublishBtn.disabled = true;
        const cfgPayload = {
          autoDeployOnSave: Boolean(cmsAutodeployToggle?.checked),
          defaultCommitMessage: (cmsCommitMsg?.value || "").trim(),
          repos: readRepoRows(),
        };
        const rawTok = (cmsTokenInput?.value || "").trim();
        if (rawTok) cfgPayload.token = rawTok;
        const cfgRes = await apiJson("/api/admin/github/config", {
          method: "PUT",
          body: JSON.stringify(cfgPayload),
        });
        renderGitHubCms(cfgRes.cms);

        if (dirtyCards.size > 0) {
          await commitAllConfig();
        }

        const pubRes = await apiJson("/api/admin/github/publish", {
          method: "POST",
          body: JSON.stringify({
            commitMessage: (cmsPublishMsg?.value || cmsCommitMsg?.value || "").trim(),
            repos: readRepoRows(),
          }),
        });
        if (pubRes.cms) renderGitHubCms(pubRes.cms);
        if (cmsTestOutput) {
          cmsTestOutput.hidden = false;
          cmsTestOutput.classList.toggle("is-ok", Boolean(pubRes.ok));
          cmsTestOutput.classList.toggle("is-err", !pubRes.ok);
          cmsTestOutput.textContent = pubRes.message || "Publish finished.";
        }
        showToast(pubRes.message || "Published live to GitHub!", !pubRes.ok);
      } catch (err) {
        if (cmsTestOutput) {
          cmsTestOutput.hidden = false;
          cmsTestOutput.classList.remove("is-ok");
          cmsTestOutput.classList.add("is-err");
          cmsTestOutput.textContent = err.message;
        }
        showToast(err.message, true);
      } finally {
        cmsPublishBtn.disabled = false;
      }
    });
  }

  if (cmsPullBtn) {
    cmsPullBtn.addEventListener("click", async () => {
      try {
        cmsPullBtn.disabled = true;
        const rows = readRepoRows();
        const target = rows.find((r) => r.enabled) || rows[0] || {};
        const res = await apiJson("/api/admin/github/pull", {
          method: "POST",
          body: JSON.stringify({
            owner: target.owner,
            repo: target.repo,
            branch: target.branch,
          }),
        });
        if (res.siteConfig) {
          populateConfigForms(res.siteConfig);
          stampLastSaved("Pulled from GitHub");
        }
        if (res.cms) renderGitHubCms(res.cms);
        showToast(res.message || "Pulled site-config.json from GitHub!");
      } catch (err) {
        showToast(err.message, true);
      } finally {
        cmsPullBtn.disabled = false;
      }
    });
  }

  // ===========================
  // Init & Live SSE
  // ===========================
  async function init() {
    try {
      const data = await apiJson("/api/admin/monitor");
      renderSnapshot(data);
      populateConfigForms(data.siteConfig);
      loadGitHubCmsStatus();
    } catch (err) {
      showToast(err.message, true);
      return;
    }

    const es = new EventSource("/api/admin/monitor/stream");
    es.addEventListener("snapshot", (ev) => {
      liveBadge.textContent = "● LIVE STREAM";
      liveBadge.className = "live-badge";
      try {
        renderSnapshot(JSON.parse(ev.data));
      } catch (_err) {}
    });
    es.onerror = () => {
      liveBadge.textContent = "● RECONNECTING";
      liveBadge.className = "live-badge is-offline";
    };
  }

  init();
})();
