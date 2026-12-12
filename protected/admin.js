(() => {
  "use strict";

  const liveBadge = document.getElementById("live-badge");
  const toastEl = document.getElementById("toast");
  const logoutBtn = document.getElementById("logout-btn");

  const tabButtons = Array.from(document.querySelectorAll(".tab-btn[data-tab]"));
  const tabPanels = Array.from(document.querySelectorAll(".tab-panel"));

  // Monitor elements
  const kpiActiveUsers = document.getElementById("kpi-active-users");
  const kpiActiveSplit = document.getElementById("kpi-active-split");
  const kpiTotalViews = document.getElementById("kpi-total-views");
  const kpiUniqueTotal = document.getElementById("kpi-unique-total");
  const kpiCmdTotal = document.getElementById("kpi-cmd-total");
  const kpiContainerTotal = document.getElementById("kpi-container-total");
  const kpiFailedPins = document.getElementById("kpi-failed-pins");
  const kpiLockouts = document.getElementById("kpi-lockouts");
  const activeTabsBadge = document.getElementById("active-tabs-badge");
  const activeSessionsList = document.getElementById("active-sessions-list");
  const containerBars = document.getElementById("container-bars");
  const commandStats = document.getElementById("command-stats");
  const eventFilter = document.getElementById("event-filter");
  const eventFeed = document.getElementById("event-feed");
  const clearTelemetryBtn = document.getElementById("clear-telemetry-btn");
  const lockoutsBox = document.getElementById("lockouts-box");

  // Config forms & controls
  const lastSavedBadge = document.getElementById("last-saved-badge");
  const terminalForm = document.getElementById("terminal-config-form");
  const depotForm = document.getElementById("depot-config-form");
  const projectsEditorList = document.getElementById("projects-editor-list");
  const addProjectBtn = document.getElementById("add-project-btn");
  const customCommandsList = document.getElementById("custom-commands-list");
  const addCustomCmdBtn = document.getElementById("add-custom-cmd-btn");
  const resetConfigBtn = document.getElementById("reset-config-btn");
  const pinChangeForm = document.getElementById("pin-change-form");
  const confirmModalBackdrop = document.getElementById("confirm-save-backdrop");
  const confirmModalSummary = document.getElementById("confirm-save-summary");
  const confirmSaveCancel = document.getElementById("confirm-save-cancel");
  const confirmSaveYes = document.getElementById("confirm-save-yes");

  let siteConfig = null;
  let lastSnapshot = null;
  let toastTimer = 0;
  const dirtyCards = new Set();

  function showToast(msg, isError = false) {
    toastEl.textContent = msg;
    toastEl.classList.toggle("is-error", isError);
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 3200);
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
    if (res.status === 401) {
      window.location.href = "/";
      throw new Error("Unauthorized");
    }
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || "Request failed");
    }
    return data;
  }

  // ===========================
  // Tabs
  // ===========================
  for (const btn of tabButtons) {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;
      for (const b of tabButtons) {
        b.classList.toggle("is-active", b.dataset.tab === target);
      }
      for (const p of tabPanels) {
        p.hidden = p.id !== `tab-${target}`;
      }
    });
  }

  // ===========================
  // Monitor Rendering
  // ===========================
  function renderSnapshot(snap) {
    if (!snap) return;
    lastSnapshot = snap;

    const { live, telemetry, security } = snap;
    kpiActiveUsers.textContent = String(live.activeUsers);
    kpiActiveSplit.textContent = `Terminal: ${live.terminalTabs} • Depot: ${live.depotTabs}`;
    activeTabsBadge.textContent = `${live.activeTabs} open tab${live.activeTabs === 1 ? "" : "s"}`;

    kpiTotalViews.textContent = String(telemetry.totalPageViews || 0);
    kpiUniqueTotal.textContent = `${telemetry.uniqueVisitorsTotal || 0} unique sessions`;

    const cmdEntries = Object.entries(telemetry.commandCounts || {}).sort((a, b) => b[1] - a[1]);
    const cmdSum = cmdEntries.reduce((acc, [, n]) => acc + n, 0);
    kpiCmdTotal.textContent = String(cmdSum);

    const contEntries = Object.entries(telemetry.containerCounts || {});
    const contSum = contEntries.reduce((acc, [, n]) => acc + n, 0);
    kpiContainerTotal.textContent = String(contSum);

    kpiFailedPins.textContent = String(telemetry.securityStats?.failedLogins || 0);
    kpiLockouts.textContent = `${telemetry.securityStats?.lockouts || 0} lockouts triggered`;

    // Active sessions list
    activeSessionsList.innerHTML = "";
    if (!live.sessions || live.sessions.length === 0) {
      activeSessionsList.className = "list-box empty-state";
      activeSessionsList.textContent = "No visitors currently connected.";
    } else {
      activeSessionsList.className = "list-box";
      for (const s of live.sessions) {
        const row = document.createElement("div");
        row.className = "session-row";
        const left = document.createElement("span");
        left.textContent = `${s.visitorId} (${s.ip})`;
        const right = document.createElement("span");
        right.className = `page-tag ${s.page === "depot" ? "is-depot" : ""}`;
        right.textContent = s.page;
        row.append(left, right);
        activeSessionsList.appendChild(row);
      }
    }

    // Container bars
    containerBars.innerHTML = "";
    const maxCont = Math.max(1, ...contEntries.map(([, n]) => n));
    for (const [name, count] of contEntries) {
      const row = document.createElement("div");
      row.className = "bar-row";
      const label = document.createElement("span");
      label.textContent = name.toUpperCase();
      const track = document.createElement("div");
      track.className = "bar-track";
      const fill = document.createElement("div");
      fill.className = "bar-fill";
      fill.style.width = `${Math.round((count / maxCont) * 100)}%`;
      track.appendChild(fill);
      const val = document.createElement("span");
      val.textContent = String(count);
      row.append(label, track, val);
      containerBars.appendChild(row);
    }

    // Top commands
    commandStats.innerHTML = "";
    if (cmdEntries.length === 0) {
      commandStats.className = "list-box empty-state";
      commandStats.textContent = "No commands recorded yet.";
    } else {
      commandStats.className = "list-box";
      for (const [cmd, count] of cmdEntries.slice(0, 10)) {
        const row = document.createElement("div");
        row.className = "cmd-stat-row";
        const cEl = document.createElement("span");
        cEl.textContent = `$ ${cmd}`;
        const nEl = document.createElement("strong");
        nEl.textContent = String(count);
        row.append(cEl, nEl);
        commandStats.appendChild(row);
      }
    }

    // Lockouts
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
      if (filterVal === "container") {
        return ev.type === "container_open" || ev.type === "container_drop";
      }
      if (filterVal === "security") {
        return ev.type.startsWith("security_") || ev.type.startsWith("admin_") || ev.type.startsWith("pin_") || ev.type.startsWith("config_");
      }
      return ev.type === filterVal;
    });

    eventFeed.innerHTML = "";
    if (filtered.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "No events match this filter.";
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
      ipEl.textContent = `${ev.page} • ${ev.ip}`;

      row.append(t, ty, msg, ipEl);
      eventFeed.appendChild(row);
    }
  }

  eventFilter.addEventListener("change", () => {
    if (lastSnapshot) {
      renderEventsFeed(lastSnapshot.telemetry.recentEvents || []);
    }
  });

  // ===========================
  // Config Forms Hydration & Per-Card Saves
  // ===========================
  const CARD_TITLES = {
    identity: "Terminal Identity & Prompt",
    notification: "Paper Plane Notification Config",
    commands: "Custom Terminal Commands",
    home: "Depot Header & 01 / HOME",
    about_contact: "04 / ABOUT & 05 / CONTACT",
    projects: "02 / PROJECTS",
    skills: "03 / SKILLS",
  };

  function setCardStatus(cardId, isDirty) {
    if (isDirty) {
      dirtyCards.add(cardId);
    } else {
      dirtyCards.delete(cardId);
    }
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
    if (!lastSavedBadge) return;
    lastSavedBadge.textContent = `${prefix}: ${new Date().toLocaleTimeString()}`;
  }

  function createProjectEditorCard(item) {
    const card = document.createElement("div");
    card.className = "project-editor-card";

    const head = document.createElement("div");
    head.className = "project-editor-head";

    const titleInp = document.createElement("input");
    titleInp.type = "text";
    titleInp.placeholder = "Project title";
    titleInp.value = item.title || "";
    titleInp.required = true;

    const rmBtn = document.createElement("button");
    rmBtn.type = "button";
    rmBtn.className = "btn-danger";
    rmBtn.textContent = "Remove";
    rmBtn.addEventListener("click", () => {
      if (projectsEditorList.children.length > 1) {
        card.remove();
        setCardStatus("projects", true);
      } else {
        showToast("Keep at least 1 project item.", true);
      }
    });

    head.append(titleInp, rmBtn);

    const descInp = document.createElement("textarea");
    descInp.rows = 2;
    descInp.placeholder = "Short description";
    descInp.value = item.desc || "";
    descInp.required = true;

    card.append(head, descInp);
    return card;
  }

  function renderEmptyCustomCommands() {
    customCommandsList.innerHTML = "";
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = 'No custom commands yet. Click "+ Add Command" to create one.';
    customCommandsList.appendChild(empty);
  }

  function createCustomCommandCard(item = {}) {
    const card = document.createElement("div");
    card.className = "custom-cmd-card";

    const topHead = document.createElement("div");
    topHead.className = "custom-cmd-top";

    const nameField = document.createElement("label");
    nameField.className = "field custom-cmd-name-field";

    const nameLabel = document.createElement("span");
    nameLabel.textContent = "Command Name";

    const head = document.createElement("div");
    head.className = "custom-cmd-head";

    const prefix = document.createElement("span");
    prefix.className = "custom-cmd-prefix";
    prefix.textContent = "$";

    const cmdInp = document.createElement("input");
    cmdInp.type = "text";
    cmdInp.placeholder = "e.g. email, skills, resume";
    cmdInp.maxLength = 40;
    cmdInp.autocomplete = "off";
    cmdInp.value = item.cmd || "";
    cmdInp.required = true;

    head.append(prefix, cmdInp);
    nameField.append(nameLabel, head);

    const rmBtn = document.createElement("button");
    rmBtn.type = "button";
    rmBtn.className = "btn-danger custom-cmd-remove";
    rmBtn.textContent = "Remove";
    rmBtn.addEventListener("click", () => {
      card.remove();
      if (customCommandsList.querySelectorAll(".custom-cmd-card").length === 0) {
        renderEmptyCustomCommands();
      }
      setCardStatus("commands", true);
    });

    topHead.append(nameField, rmBtn);

    const outField = document.createElement("label");
    outField.className = "field";

    const outLabel = document.createElement("span");
    outLabel.textContent = "Command Output";

    const outInp = document.createElement("textarea");
    outInp.rows = 3;
    outInp.placeholder = "Output shown when a visitor runs this command on the terminal...";
    outInp.maxLength = 2000;
    outInp.value = item.output || "";
    outInp.required = true;

    outField.append(outLabel, outInp);

    card.append(topHead, outField);
    return card;
  }

  const SECTION_POPULATORS = {
    identity(cfg) {
      document.getElementById("cfg-term-name").value = cfg.terminal.name;
      document.getElementById("cfg-term-dob").value = cfg.terminal.dob;
      document.getElementById("cfg-term-host").value = cfg.terminal.promptHost;
      document.getElementById("cfg-term-dir").value = cfg.terminal.promptDir;
      document.getElementById("cfg-term-branch").value = cfg.terminal.promptBranch;
      document.getElementById("cfg-term-uname").value = cfg.terminal.uname;
    },
    notification(cfg) {
      document.getElementById("cfg-notif-title").value = cfg.notification.title;
      document.getElementById("cfg-notif-commands").value = cfg.notification.commands.join("\n");
      document.getElementById("cfg-notif-speed").value = String(cfg.notification.speed);
      document.getElementById("cfg-notif-delay").value = String(cfg.notification.startDelayMs);
      document.getElementById("cfg-notif-once").checked = Boolean(cfg.notification.showOnce);
    },
    commands(cfg) {
      const cmds = Array.isArray(cfg.terminal.customCommands) ? cfg.terminal.customCommands : [];
      customCommandsList.innerHTML = "";
      if (cmds.length === 0) {
        renderEmptyCustomCommands();
        return;
      }
      for (const item of cmds) {
        customCommandsList.appendChild(createCustomCommandCard(item));
      }
    },
    home(cfg) {
      document.getElementById("cfg-depot-brand").value = cfg.depot.brand;
      document.getElementById("cfg-depot-year").value = cfg.depot.statusYear;
      const home = cfg.depot.containers.home;
      document.getElementById("cfg-home-before").value = home.headingBefore;
      document.getElementById("cfg-home-accent").value = home.headingAccent;
      document.getElementById("cfg-home-after").value = home.headingAfter;
      document.getElementById("cfg-home-body").value = home.body;
    },
    about_contact(cfg) {
      const { about, contact } = cfg.depot.containers;
      document.getElementById("cfg-about-before").value = about.headingBefore;
      document.getElementById("cfg-about-accent").value = about.headingAccent;
      document.getElementById("cfg-about-after").value = about.headingAfter;
      document.getElementById("cfg-about-body").value = about.body;

      document.getElementById("cfg-contact-body").value = contact.body;
      document.getElementById("cfg-contact-email").value = contact.email;
      document.getElementById("cfg-contact-github").value = contact.githubUrl;
      document.getElementById("cfg-contact-linkedin").value = contact.linkedinUrl;
    },
    projects(cfg) {
      const { projects } = cfg.depot.containers;
      document.getElementById("cfg-proj-before").value = projects.headingBefore;
      document.getElementById("cfg-proj-accent").value = projects.headingAccent;
      document.getElementById("cfg-proj-after").value = projects.headingAfter;

      projectsEditorList.innerHTML = "";
      for (const item of projects.items) {
        projectsEditorList.appendChild(createProjectEditorCard(item));
      }
    },
    skills(cfg) {
      const { skills } = cfg.depot.containers;
      document.getElementById("cfg-skills-before").value = skills.headingBefore;
      document.getElementById("cfg-skills-accent").value = skills.headingAccent;
      document.getElementById("cfg-skills-after").value = skills.headingAfter;
      document.getElementById("cfg-skills-chips").value = skills.chips.join(", ");
    },
  };

  const SECTION_MERGERS = {
    identity(next) {
      next.terminal.name = document.getElementById("cfg-term-name").value.trim();
      next.terminal.dob = document.getElementById("cfg-term-dob").value.trim();
      next.terminal.promptHost = document.getElementById("cfg-term-host").value.trim();
      next.terminal.promptDir = document.getElementById("cfg-term-dir").value.trim();
      next.terminal.promptBranch = document.getElementById("cfg-term-branch").value.trim();
      next.terminal.uname = document.getElementById("cfg-term-uname").value.trim();
    },
    notification(next) {
      next.notification.title = document.getElementById("cfg-notif-title").value.trim();
      next.notification.commands = document
        .getElementById("cfg-notif-commands")
        .value.split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);
      next.notification.speed = Number(document.getElementById("cfg-notif-speed").value);
      next.notification.startDelayMs = Number(document.getElementById("cfg-notif-delay").value);
      next.notification.showOnce = document.getElementById("cfg-notif-once").checked;
    },
    commands(next) {
      next.terminal.customCommands = Array.from(
        customCommandsList.querySelectorAll(".custom-cmd-card")
      ).map((card) => ({
        cmd: card.querySelector("input").value.trim().replace(/^\$+\s*/, ""),
        output: card.querySelector("textarea").value,
      }));
    },
    home(next) {
      next.depot.brand = document.getElementById("cfg-depot-brand").value.trim();
      next.depot.statusYear = document.getElementById("cfg-depot-year").value.trim();
      const home = next.depot.containers.home;
      home.headingBefore = document.getElementById("cfg-home-before").value;
      home.headingAccent = document.getElementById("cfg-home-accent").value.trim();
      home.headingAfter = document.getElementById("cfg-home-after").value;
      home.body = document.getElementById("cfg-home-body").value.trim();
    },
    about_contact(next) {
      const { about, contact } = next.depot.containers;
      about.headingBefore = document.getElementById("cfg-about-before").value;
      about.headingAccent = document.getElementById("cfg-about-accent").value.trim();
      about.headingAfter = document.getElementById("cfg-about-after").value;
      about.body = document.getElementById("cfg-about-body").value.trim();

      contact.body = document.getElementById("cfg-contact-body").value.trim();
      contact.email = document.getElementById("cfg-contact-email").value.trim();
      contact.githubUrl = document.getElementById("cfg-contact-github").value.trim();
      contact.linkedinUrl = document.getElementById("cfg-contact-linkedin").value.trim();
    },
    projects(next) {
      const { projects } = next.depot.containers;
      projects.headingBefore = document.getElementById("cfg-proj-before").value;
      projects.headingAccent = document.getElementById("cfg-proj-accent").value.trim();
      projects.headingAfter = document.getElementById("cfg-proj-after").value;
      const prevItems = Array.isArray(projects.items) ? projects.items : [];
      projects.items = Array.from(projectsEditorList.children).map((card, idx) => {
        const prev = prevItems[idx] || {};
        const desc = card.querySelector("textarea").value.trim();
        return {
          ...prev,
          title: card.querySelector("input").value.trim(),
          desc,
          bullets: desc
            .split(/\s*[;\n]\s*/)
            .map((b) => b.trim())
            .filter(Boolean)
            .slice(0, 6),
        };
      });
    },
    skills(next) {
      const { skills } = next.depot.containers;
      skills.headingBefore = document.getElementById("cfg-skills-before").value;
      skills.headingAccent = document.getElementById("cfg-skills-accent").value.trim();
      skills.headingAfter = document.getElementById("cfg-skills-after").value;
      skills.chips = document
        .getElementById("cfg-skills-chips")
        .value.split(",")
        .map((s) => s.trim())
        .filter(Boolean);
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
      showToast(`Saved ${CARD_TITLES[cardId] || cardId}!`);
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
    showToast("Final save confirmed — all sections published!");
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
        ? `Confirm and publish updates for: ${dirtyNames.join(", ")}. This updates the live website immediately.`
        : "Confirm and publish all current Terminal, Custom Commands, and Depot container settings to the live website?";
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

  terminalForm.addEventListener("submit", (e) => {
    e.preventDefault();
    openConfirmSaveModal();
  });
  depotForm.addEventListener("submit", (e) => {
    e.preventDefault();
    openConfirmSaveModal();
  });

  confirmSaveCancel.addEventListener("click", closeConfirmSaveModal);
  confirmModalBackdrop.addEventListener("click", (e) => {
    if (e.target === confirmModalBackdrop) closeConfirmSaveModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !confirmModalBackdrop.hidden) {
      closeConfirmSaveModal();
    }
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

  addCustomCmdBtn.addEventListener("click", () => {
    const empty = customCommandsList.querySelector(".empty-state");
    if (empty) empty.remove();
    const card = createCustomCommandCard({ cmd: "", output: "" });
    customCommandsList.appendChild(card);
    setCardStatus("commands", true);
    card.querySelector("input").focus();
  });

  addProjectBtn.addEventListener("click", () => {
    projectsEditorList.appendChild(createProjectEditorCard({ title: "", desc: "" }));
    setCardStatus("projects", true);
  });

  resetConfigBtn.addEventListener("click", async () => {
    if (!window.confirm("Reset all website text and notification settings to defaults?")) {
      return;
    }
    try {
      const res = await apiJson("/api/admin/site-config/reset", { method: "POST" });
      populateConfigForms(res.siteConfig);
      stampLastSaved("Reset & saved");
      showToast("Reset configuration to defaults.");
    } catch (err) {
      showToast(err.message, true);
    }
  });

  clearTelemetryBtn.addEventListener("click", async () => {
    try {
      await apiJson("/api/admin/telemetry/clear", { method: "POST" });
      showToast("Cleared visitor activity logs.");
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
  // Initialize & Live SSE Stream
  // ===========================
  async function init() {
    try {
      const data = await apiJson("/api/admin/monitor");
      renderSnapshot(data);
      populateConfigForms(data.siteConfig);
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
