(() => {
  "use strict";

  const PROFILE = {
    name: "SUDARSHNA CHAND M S",
    dob: "04-11-2005",
    promptHost: "sudhan@linux-workstation",
    promptDir: "~/HOME",
    promptBranch: "main",
    uname:
      "Linux linux-workstation 6.8.0-45-generic #45-Ubuntu SMP PREEMPT_DYNAMIC x86_64 GNU/Linux",
    customCommands: [
      {
        cmd: "email",
        output: "sudarshanachand007@gmail.com",
      },
      {
        cmd: "whoami",
        output: "AGE : 21",
      },
    ],
  };

  const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const WEEKDAYS_LONG = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];
  const MONTHS_SHORT = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const MONTHS_LONG = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  // DOM Elements
  const osShell = document.getElementById("os-shell");
  const poweroffScreen = document.getElementById("poweroff-screen");
  const powerOnBtn = document.getElementById("power-on-btn");

  const liveDatetimeEl = document.getElementById("live-datetime");
  const clockBtn = document.getElementById("clock-btn");
  const calendarPopover = document.getElementById("calendar-popover");
  const popoverDayEl = document.getElementById("popover-day");
  const popoverFullDateEl = document.getElementById("popover-full-date");
  const popoverLiveTimeEl = document.getElementById("popover-live-time");
  const calendarMonthLabelEl = document.getElementById("calendar-month-label");
  const calendarDaysEl = document.getElementById("calendar-days");

  const activitiesBtn = document.getElementById("activities-btn");
  const activitiesOverlay = document.getElementById("activities-overlay");
  const activitiesCard = document.getElementById("activities-card");
  const appTerminalBtn = document.getElementById("app-terminal-btn");
  const desktopTerminalLaunch = document.getElementById("desktop-terminal-launch");

  const powerBtn = document.getElementById("power-btn");
  const exitModalBackdrop = document.getElementById("exit-modal-backdrop");
  const exitYesBtn = document.getElementById("exit-yes-btn");
  const exitNoBtn = document.getElementById("exit-no-btn");

  const terminalWindow = document.getElementById("terminal-window");
  const winMinimizeBtn = document.getElementById("win-minimize");
  const winMaximizeBtn = document.getElementById("win-maximize");
  const winCloseBtn = document.getElementById("win-close");

  const terminalBody = document.getElementById("terminal-body");
  const terminalHistory = document.getElementById("terminal-history");
  const terminalInput = document.getElementById("terminal-input");
  const activePromptHeader = document.getElementById("active-prompt-header");
  const promptUserEl = document.getElementById("prompt-user");
  const promptDirEl = document.getElementById("prompt-dir");
  const promptBranchEl = document.getElementById("prompt-branch");
  const promptPrefixEl = document.getElementById("prompt-prefix");
  const windowTitleEl = document.querySelector(".window-title");
  const typedBeforeEl = document.getElementById("typed-before");
  const blockCursorEl = document.getElementById("block-cursor");
  const typedAfterEl = document.getElementById("typed-after");
  const rpillStatusIcon = document.getElementById("rpill-status-icon");

  const commandHistory = [];
  let historyIndex = -1;
  let lastCalendarKey = "";
  let lastCommandSuccess = true;
  let isSudoPinMode = false;
  let isVerifyingPin = false;

  function track(type, detail = "") {
    if (window.SiteSync && typeof window.SiteSync.trackEvent === "function") {
      window.SiteSync.trackEvent("terminal", type, detail);
    }
  }

  // ===========================
  // Live System Date & Clock
  // ===========================
  function pad2(num) {
    return String(num).padStart(2, "0");
  }

  function formatTopBarDateTime(now) {
    const weekday = WEEKDAYS_SHORT[now.getDay()];
    const month = MONTHS_SHORT[now.getMonth()];
    const day = now.getDate();
    const hours24 = now.getHours();
    const ampm = hours24 >= 12 ? "PM" : "AM";
    const hours12 = hours24 % 12 || 12;
    const minutes = pad2(now.getMinutes());
    const seconds = pad2(now.getSeconds());

    return `${weekday} ${month} ${day}, ${hours12}:${minutes}:${seconds} ${ampm}`;
  }

  function renderCalendarGrid(now) {
    const year = now.getFullYear();
    const month = now.getMonth();
    const today = now.getDate();
    const key = `${year}-${month}-${today}`;
    if (key === lastCalendarKey) {
      return;
    }
    lastCalendarKey = key;

    calendarMonthLabelEl.textContent = `${MONTHS_LONG[month]} ${year}`;
    calendarDaysEl.innerHTML = "";

    const firstDayIndex = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const cell = document.createElement("span");
      cell.className = "calendar-day-cell is-muted";
      cell.textContent = String(daysInPrevMonth - i);
      calendarDaysEl.appendChild(cell);
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const cell = document.createElement("span");
      cell.className = "calendar-day-cell";
      if (d === today) {
        cell.classList.add("is-today");
      }
      cell.textContent = String(d);
      calendarDaysEl.appendChild(cell);
    }

    const totalCells = firstDayIndex + daysInMonth;
    const trailing = (7 - (totalCells % 7)) % 7;
    for (let i = 1; i <= trailing; i++) {
      const cell = document.createElement("span");
      cell.className = "calendar-day-cell is-muted";
      cell.textContent = String(i);
      calendarDaysEl.appendChild(cell);
    }
  }

  function updateClock() {
    const now = new Date();
    liveDatetimeEl.textContent = formatTopBarDateTime(now);
    liveDatetimeEl.setAttribute("datetime", now.toISOString());

    const hours24 = now.getHours();
    const ampm = hours24 >= 12 ? "PM" : "AM";
    const hours12 = hours24 % 12 || 12;

    popoverDayEl.textContent = WEEKDAYS_LONG[now.getDay()];
    popoverFullDateEl.textContent = `${MONTHS_LONG[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`;
    popoverLiveTimeEl.textContent = `${pad2(hours12)}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())} ${ampm}`;

    renderCalendarGrid(now);
  }

  updateClock();
  setInterval(updateClock, 1000);

  // ===========================
  // Popovers & Overlays
  // ===========================
  function toggleCalendarPopover(forceState) {
    const willOpen =
      typeof forceState === "boolean" ? forceState : calendarPopover.hidden;
    calendarPopover.hidden = !willOpen;
    clockBtn.setAttribute("aria-expanded", String(willOpen));
  }

  function toggleActivities(forceState) {
    const willOpen =
      typeof forceState === "boolean" ? forceState : activitiesOverlay.hidden;
    activitiesOverlay.hidden = !willOpen;
    activitiesBtn.setAttribute("aria-expanded", String(willOpen));
    if (!willOpen) {
      focusTerminal();
    }
  }

  clockBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!activitiesOverlay.hidden) {
      toggleActivities(false);
    }
    toggleCalendarPopover();
  });

  document.addEventListener("click", (e) => {
    if (
      !calendarPopover.hidden &&
      !calendarPopover.contains(e.target) &&
      !clockBtn.contains(e.target)
    ) {
      toggleCalendarPopover(false);
    }
  });

  activitiesBtn.addEventListener("click", () => {
    toggleCalendarPopover(false);
    toggleActivities();
  });

  activitiesCard.addEventListener("click", () => {
    restoreTerminal();
    toggleActivities(false);
  });

  // ===========================
  // Window Controls
  // ===========================
  function restoreTerminal() {
    terminalWindow.hidden = false;
    appTerminalBtn.classList.add("is-active");
    focusTerminal();
  }

  function minimizeOrCloseTerminal(closed) {
    terminalWindow.hidden = true;
    if (closed) {
      appTerminalBtn.classList.remove("is-active");
    }
  }

  appTerminalBtn.addEventListener("click", () => {
    if (!activitiesOverlay.hidden) {
      toggleActivities(false);
    }
    if (terminalWindow.hidden) {
      restoreTerminal();
    } else {
      focusTerminal();
    }
  });

  desktopTerminalLaunch.addEventListener("click", restoreTerminal);
  winMinimizeBtn.addEventListener("click", () => minimizeOrCloseTerminal(false));
  winCloseBtn.addEventListener("click", () => minimizeOrCloseTerminal(true));
  winMaximizeBtn.addEventListener("click", () => {
    terminalWindow.classList.toggle("is-maximized");
    focusTerminal();
  });

  // ===========================
  // Power Button Exit Modal
  // ===========================
  function openExitModal() {
    toggleCalendarPopover(false);
    if (!activitiesOverlay.hidden) {
      activitiesOverlay.hidden = true;
      activitiesBtn.setAttribute("aria-expanded", "false");
    }
    exitModalBackdrop.hidden = false;
    exitNoBtn.focus();
    track("power_action", "exit_prompt");
  }

  function closeExitModal() {
    exitModalBackdrop.hidden = true;
    focusTerminal();
  }

  function executePowerOff() {
    exitModalBackdrop.hidden = true;
    track("power_action", "power_off");
    if (typeof window.dismiss === "function") {
      window.dismiss();
    }
    osShell.hidden = true;
    poweroffScreen.hidden = false;
    powerOnBtn.focus();

    try {
      window.close();
    } catch (_err) {
      // Browser blocks closing tabs not opened via script; power-off screen remains active.
    }
  }

  function powerOnWorkstation() {
    poweroffScreen.hidden = true;
    osShell.hidden = false;
    track("power_action", "power_on");
    restoreTerminal();
  }

  powerBtn.addEventListener("click", openExitModal);
  exitNoBtn.addEventListener("click", closeExitModal);
  exitYesBtn.addEventListener("click", executePowerOff);
  powerOnBtn.addEventListener("click", powerOnWorkstation);

  exitModalBackdrop.addEventListener("click", (e) => {
    if (e.target === exitModalBackdrop) {
      closeExitModal();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!exitModalBackdrop.hidden) {
        closeExitModal();
      } else if (!calendarPopover.hidden) {
        toggleCalendarPopover(false);
        focusTerminal();
      } else if (!activitiesOverlay.hidden) {
        toggleActivities(false);
      } else if (isSudoPinMode && !isVerifyingPin) {
        appendPinLine(`${terminalInput.value.replace(/./g, "•")}^C`);
        exitSudoPinMode(false);
      }
    }
  });

  // ===========================
  // Interactive Terminal Logic
  // ===========================
  function focusTerminal() {
    if (!terminalWindow.hidden && exitModalBackdrop.hidden && poweroffScreen.hidden) {
      terminalInput.focus({ preventScroll: true });
      syncCursorDisplay();
    }
  }

  function syncCursorDisplay() {
    const val = terminalInput.value;
    const displayVal = isSudoPinMode ? "•".repeat(val.length) : val;
    const pos =
      typeof terminalInput.selectionStart === "number"
        ? terminalInput.selectionStart
        : displayVal.length;

    typedBeforeEl.textContent = displayVal.slice(0, pos);
    const charAtCursor = displayVal.slice(pos, pos + 1);
    blockCursorEl.textContent = charAtCursor || "\u00a0";
    typedAfterEl.textContent = displayVal.slice(pos + 1);
  }

  function updateRightStatusBadge(isSuccess) {
    lastCommandSuccess = isSuccess;
    rpillStatusIcon.textContent = isSuccess ? "✓" : "✗";
    rpillStatusIcon.classList.toggle("is-error", !isSuccess);
  }

  function createSvgElement(tag, attrs) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, value] of Object.entries(attrs)) {
      el.setAttribute(key, value);
    }
    return el;
  }

  function buildPromptHeader(showSuccess) {
    const topRow = document.createElement("div");
    topRow.className = "prompt-top-row";

    const powerline = document.createElement("div");
    powerline.className = "prompt-powerline";

    const userSpan = document.createElement("span");
    userSpan.className = "pl-user";
    userSpan.textContent = `${PROFILE.promptHost}:`;

    const dirSpan = document.createElement("span");
    dirSpan.className = "pl-seg pl-dir";
    dirSpan.textContent = PROFILE.promptDir;

    const arrow1 = document.createElement("span");
    arrow1.className = "pl-arrow pl-arrow-dir-git";
    arrow1.setAttribute("aria-hidden", "true");
    const svg1 = createSvgElement("svg", {
      viewBox: "0 0 10 22",
      preserveAspectRatio: "none",
    });
    svg1.appendChild(
      createSvgElement("polygon", { points: "0,0 10,11 0,22", fill: "currentColor" })
    );
    arrow1.appendChild(svg1);

    const branchSpan = document.createElement("span");
    branchSpan.className = "pl-seg pl-branch";
    const branchSvg = createSvgElement("svg", {
      class: "git-branch-icon",
      viewBox: "0 0 16 16",
      width: "12",
      height: "12",
      fill: "none",
      "aria-hidden": "true",
    });
    branchSvg.appendChild(
      createSvgElement("circle", {
        cx: "5",
        cy: "4",
        r: "1.6",
        stroke: "currentColor",
        "stroke-width": "1.4",
      })
    );
    branchSvg.appendChild(
      createSvgElement("circle", {
        cx: "5",
        cy: "12",
        r: "1.6",
        stroke: "currentColor",
        "stroke-width": "1.4",
      })
    );
    branchSvg.appendChild(
      createSvgElement("circle", {
        cx: "11",
        cy: "6.5",
        r: "1.6",
        stroke: "currentColor",
        "stroke-width": "1.4",
      })
    );
    branchSvg.appendChild(
      createSvgElement("path", {
        d: "M5 5.6V10.4M5 10.4C5 8.5 11 9.5 11 8.1",
        stroke: "currentColor",
        "stroke-width": "1.4",
        "stroke-linecap": "round",
      })
    );
    const branchText = document.createElement("span");
    branchText.textContent = PROFILE.promptBranch;
    branchSpan.appendChild(branchSvg);
    branchSpan.appendChild(branchText);

    const arrow2 = document.createElement("span");
    arrow2.className = "pl-arrow pl-arrow-git-end";
    arrow2.setAttribute("aria-hidden", "true");
    const svg2 = createSvgElement("svg", {
      viewBox: "0 0 10 22",
      preserveAspectRatio: "none",
    });
    svg2.appendChild(
      createSvgElement("polygon", { points: "0,0 10,11 0,22", fill: "currentColor" })
    );
    arrow2.appendChild(svg2);

    powerline.append(userSpan, dirSpan, arrow1, branchSpan, arrow2);

    // Right status pill
    const rightPill = document.createElement("div");
    rightPill.className = "right-status-pill";
    rightPill.setAttribute("aria-hidden", "true");

    const leftCap = document.createElement("span");
    leftCap.className = "rpill-left-cap";
    const capSvg = createSvgElement("svg", {
      viewBox: "0 0 10 22",
      preserveAspectRatio: "none",
    });
    capSvg.appendChild(
      createSvgElement("polygon", { points: "10,0 0,11 10,22", fill: "currentColor" })
    );
    leftCap.appendChild(capSvg);

    const content = document.createElement("span");
    content.className = "rpill-content";

    const clockSvg = createSvgElement("svg", {
      class: "rpill-clock",
      viewBox: "0 0 16 16",
      width: "12",
      height: "12",
      fill: "none",
    });
    clockSvg.appendChild(
      createSvgElement("circle", {
        cx: "8",
        cy: "8",
        r: "5.5",
        stroke: "currentColor",
        "stroke-width": "1.3",
      })
    );
    clockSvg.appendChild(
      createSvgElement("path", {
        d: "M8 5V8.3L10.3 9.7",
        stroke: "currentColor",
        "stroke-width": "1.3",
        "stroke-linecap": "round",
      })
    );

    const codeSvg = createSvgElement("svg", {
      class: "rpill-code",
      viewBox: "0 0 16 16",
      width: "12",
      height: "12",
      fill: "none",
    });
    codeSvg.appendChild(
      createSvgElement("path", {
        d: "M5.5 5L2.5 8L5.5 11M10.5 5L13.5 8L10.5 11",
        stroke: "currentColor",
        "stroke-width": "1.4",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      })
    );

    const checkSpan = document.createElement("span");
    checkSpan.className = showSuccess ? "rpill-check" : "rpill-check is-error";
    checkSpan.textContent = showSuccess ? "✓" : "✗";

    content.append(clockSvg, codeSvg, checkSpan);
    rightPill.append(leftCap, content);

    topRow.append(powerline, rightPill);
    return topRow;
  }

  function createWhoamiOutput() {
    const out = document.createElement("div");
    out.className = "cmd-output";

    const card = document.createElement("div");
    card.className = "whoami-card";

    const rows = [
      ["NAME :", PROFILE.name],
      ["DOB  :", PROFILE.dob],
    ];

    for (const [label, value] of rows) {
      const row = document.createElement("div");
      row.className = "whoami-row";

      const keyEl = document.createElement("span");
      keyEl.className = "whoami-key";
      keyEl.textContent = label;

      const valEl = document.createElement("span");
      valEl.className = "whoami-val";
      valEl.textContent = value;

      row.append(keyEl, valEl);
      card.appendChild(row);
    }

    out.appendChild(card);
    return out;
  }

  function appendHistoryEntry(rawCommand, outputNode, promptStatusSuccess) {
    const entry = document.createElement("div");
    entry.className = "history-entry";

    entry.appendChild(buildPromptHeader(promptStatusSuccess));

    const cmdRow = document.createElement("div");
    cmdRow.className = "prompt-input-row";

    const dollar = document.createElement("span");
    dollar.className = "prompt-dollar";
    dollar.textContent = "$";

    const text = document.createElement("span");
    text.className = "typed-text";
    text.textContent = rawCommand;

    cmdRow.append(dollar, text);
    entry.appendChild(cmdRow);

    if (outputNode) {
      entry.appendChild(outputNode);
    }

    terminalHistory.appendChild(entry);
  }

  function createExecuteOutput() {
    const out = document.createElement("div");
    out.className = "cmd-output";

    const card = document.createElement("div");
    card.className = "execute-card";

    const statusLine = document.createElement("span");
    statusLine.className = "execute-status";
    statusLine.textContent = "Launching THE PORTFOLIO DEPOT...";

    const link = document.createElement("a");
    link.className = "execute-link";
    link.href = "depot.html";
    link.textContent = "Open depot.html →";
    link.addEventListener("click", (e) => {
      e.preventDefault();
      navigateToDepotSmooth();
    });

    card.append(statusLine, link);
    out.appendChild(card);
    return out;
  }

  function navigateToDepotSmooth() {
    const reduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const curtain = document.getElementById("page-transition-curtain");
    if (!curtain || reduced) {
      window.location.href = "depot.html";
      return;
    }
    curtain.classList.add("is-active");
    setTimeout(() => {
      window.location.href = "depot.html";
    }, 360);
  }

  function clearTerminal() {
    terminalHistory.innerHTML = "";
    updateRightStatusBadge(true);
    terminalBody.scrollTop = 0;
  }

  function appendPinLine(maskedText, outputNode) {
    const entry = document.createElement("div");
    entry.className = "history-entry";

    const row = document.createElement("div");
    row.className = "prompt-input-row";

    const label = document.createElement("span");
    label.className = "prompt-dollar is-sudo-pwd";
    label.textContent = "pwd:";

    const val = document.createElement("span");
    val.className = "typed-text";
    val.textContent = maskedText;

    row.append(label, val);
    entry.appendChild(row);
    if (outputNode) {
      entry.appendChild(outputNode);
    }
    terminalHistory.appendChild(entry);
  }

  function enterSudoPinMode() {
    isSudoPinMode = true;
    if (activePromptHeader) {
      activePromptHeader.hidden = true;
    }
    if (promptPrefixEl) {
      promptPrefixEl.textContent = "pwd:";
      promptPrefixEl.classList.add("is-sudo-pwd");
    }
    terminalInput.value = "";
    terminalInput.maxLength = 6;
    terminalInput.setAttribute("inputmode", "numeric");
    syncCursorDisplay();
    terminalBody.scrollTop = terminalBody.scrollHeight;
  }

  function exitSudoPinMode(wasSuccess) {
    isSudoPinMode = false;
    isVerifyingPin = false;
    if (activePromptHeader) {
      activePromptHeader.hidden = false;
    }
    if (promptPrefixEl) {
      promptPrefixEl.textContent = "$";
      promptPrefixEl.classList.remove("is-sudo-pwd");
    }
    terminalInput.value = "";
    terminalInput.removeAttribute("maxlength");
    terminalInput.removeAttribute("inputmode");
    updateRightStatusBadge(wasSuccess);
    syncCursorDisplay();
    terminalBody.scrollTop = terminalBody.scrollHeight;
    focusTerminal();
  }

  function createAdminLaunchOutput() {
    const out = document.createElement("div");
    out.className = "cmd-output";

    const card = document.createElement("div");
    card.className = "execute-card";

    const statusLine = document.createElement("span");
    statusLine.className = "sudo-granted";
    statusLine.textContent = "[ OK ] Access granted. Opening Admin Dashboard...";

    const link = document.createElement("a");
    link.className = "execute-link";
    link.href = "/admin";
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Open /admin ↗";

    card.append(statusLine, link);
    out.appendChild(card);
    return out;
  }

  async function handleSudoPinSubmit(pin) {
    const masked = "•".repeat(pin.length);
    if (!/^\d{6}$/.test(pin)) {
      const err = document.createElement("div");
      err.className = "cmd-output cmd-error";
      err.textContent = "sudo: please enter a 6-digit numeric PIN (or Ctrl+C to cancel).";
      appendPinLine(masked, err);
      terminalBody.scrollTop = terminalBody.scrollHeight;
      return;
    }

    isVerifyingPin = true;
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json") || res.status === 404 || res.status === 405) {
        const err = document.createElement("div");
        err.className = "cmd-output cmd-error";
        err.textContent =
          "sudo: Admin login requires the local Node backend (`node server.js` at http://127.0.0.1:4173). Static hosting has no backend server.";
        appendPinLine(masked, err);
        exitSudoPinMode(false);
        return;
      }

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.ok) {
        appendPinLine(masked, createAdminLaunchOutput());
        exitSudoPinMode(true);
        const popup = window.open("/admin", "_blank", "noopener");
        if (!popup) {
          window.location.href = "/admin";
        }
        return;
      }

      const err = document.createElement("div");
      err.className = "cmd-output cmd-error";
      err.textContent = data.message || "Sorry, try again.";
      appendPinLine(masked, err);

      if (res.status === 429) {
        exitSudoPinMode(false);
      } else {
        isVerifyingPin = false;
        terminalBody.scrollTop = terminalBody.scrollHeight;
        focusTerminal();
      }
    } catch (_err) {
      const err = document.createElement("div");
      err.className = "cmd-output cmd-error";
      err.textContent =
        "sudo: backend auth server unavailable. Start `node server.js` to unlock admin.";
      appendPinLine(masked, err);
      exitSudoPinMode(false);
    }
  }

  function findCustomCommand(cmdText) {
    if (!Array.isArray(PROFILE.customCommands)) return null;
    const target = cmdText.replace(/^\$+\s*/, "").trim().toLowerCase();
    return (
      PROFILE.customCommands.find(
        (c) =>
          c &&
          typeof c.cmd === "string" &&
          c.cmd.replace(/^\$+\s*/, "").trim().toLowerCase() === target
      ) || null
    );
  }

  async function runCommand(rawInput) {
    const trimmed = rawInput.trim();
    const promptStatus = lastCommandSuccess;

    if (trimmed === "") {
      appendHistoryEntry(rawInput, null, promptStatus);
      updateRightStatusBadge(true);
      terminalBody.scrollTop = terminalBody.scrollHeight;
      return;
    }

    commandHistory.push(rawInput);
    historyIndex = commandHistory.length;

    if (trimmed === "whoami") {
      track("command", "whoami");
      const out = createWhoamiOutput();
      const customWhoami = findCustomCommand("whoami");
      if (customWhoami && customWhoami.output) {
        const extra = document.createElement("div");
        extra.className = "cmd-output custom-cmd-card";
        extra.style.display = "block";
        extra.style.width = "fit-content";
        extra.style.marginTop = "6px";
        extra.textContent = customWhoami.output;
        out.appendChild(extra);
      }
      appendHistoryEntry(rawInput, out, promptStatus);
      updateRightStatusBadge(true);
      terminalBody.scrollTop = terminalBody.scrollHeight;
      return;
    }

    if (trimmed === "uname -a" || trimmed === "uname") {
      track("command", trimmed);
      const unameOut = document.createElement("div");
      unameOut.className = "cmd-output";
      unameOut.textContent = trimmed === "uname" ? "Linux" : PROFILE.uname;
      appendHistoryEntry(rawInput, unameOut, promptStatus);
      updateRightStatusBadge(true);
      terminalBody.scrollTop = terminalBody.scrollHeight;
      return;
    }

    if (trimmed === "execute") {
      track("command", "execute");
      appendHistoryEntry(rawInput, createExecuteOutput(), promptStatus);
      updateRightStatusBadge(true);
      terminalBody.scrollTop = terminalBody.scrollHeight;
      setTimeout(() => {
        navigateToDepotSmooth();
      }, 220);
      return;
    }

    if (/^sudo\s*-\s*sudarshnachand$/i.test(trimmed)) {
      track("command", "Sudo - Sudarshnachand");
      const host = window.location.hostname || "";
      if (host.endsWith(".github.io") || window.location.protocol === "file:") {
        const info = document.createElement("div");
        info.className = "cmd-output cmd-error";
        info.textContent =
          "sudo: Admin Dashboard & 6-digit PIN auth require running `node server.js` locally (http://127.0.0.1:4173). Static GitHub Pages has no server backend.";
        appendHistoryEntry(rawInput, info, promptStatus);
        updateRightStatusBadge(false);
        terminalBody.scrollTop = terminalBody.scrollHeight;
        return;
      }
      const info = document.createElement("div");
      info.className = "cmd-output sudo-info";
      info.textContent = "[sudo] authentication for Sudarshnachand (6-digit PIN required)";
      appendHistoryEntry(rawInput, info, promptStatus);
      updateRightStatusBadge(true);
      enterSudoPinMode();
      return;
    }

    if (trimmed === "clear") {
      track("command", "clear");
      clearTerminal();
      return;
    }

    if (/^cat\s+resume$/i.test(trimmed)) {
      track("command", "cat resume");
      const out = document.createElement("div");
      out.className = "cmd-output";

      const card = document.createElement("div");
      card.className = "execute-card";

      const status = document.createElement("span");
      status.className = "execute-status";
      status.textContent = "download --> ";

      const dlLink = document.createElement("a");
      dlLink.className = "execute-link";
      dlLink.href = "Sudarshna%20Chand%20M%20S%20-%20CV.pdf";
      dlLink.download = "Sudarshna Chand M S - CV.pdf";
      dlLink.textContent = "Sudarshna Chand M S - CV.pdf ↓";

      card.append(status, dlLink);
      out.appendChild(card);
      appendHistoryEntry(rawInput, out, promptStatus);
      updateRightStatusBadge(true);
      terminalBody.scrollTop = terminalBody.scrollHeight;

      const autoAnchor = document.createElement("a");
      autoAnchor.href = "Sudarshna%20Chand%20M%20S%20-%20CV.pdf";
      autoAnchor.download = "Sudarshna Chand M S - CV.pdf";
      autoAnchor.style.display = "none";
      document.body.appendChild(autoAnchor);
      autoAnchor.click();
      autoAnchor.remove();
      return;
    }

    let customMatch = findCustomCommand(trimmed);
    if (!customMatch && window.SiteSync && typeof window.SiteSync.fetchConfig === "function") {
      const fresh = await window.SiteSync.fetchConfig(true);
      if (fresh) {
        applyTerminalConfig(fresh);
        customMatch = findCustomCommand(trimmed);
      }
    }

    if (customMatch) {
      track("command", `custom:${customMatch.cmd}`);
      const customEl = document.createElement("div");
      customEl.className = "cmd-output custom-cmd-card";
      customEl.textContent = customMatch.output;
      appendHistoryEntry(rawInput, customEl, promptStatus);
      updateRightStatusBadge(true);
      terminalBody.scrollTop = terminalBody.scrollHeight;
      return;
    }

    const commandToken = trimmed.split(/\s+/)[0];
    track("command", `unknown:${commandToken}`);
    const errorEl = document.createElement("div");
    errorEl.className = "cmd-output cmd-error";
    errorEl.textContent = `bash: ${commandToken}: command not found`;

    appendHistoryEntry(rawInput, errorEl, promptStatus);
    updateRightStatusBadge(false);
    terminalBody.scrollTop = terminalBody.scrollHeight;
  }

  terminalInput.addEventListener("input", () => {
    if (isSudoPinMode) {
      terminalInput.value = terminalInput.value.replace(/\D/g, "").slice(0, 6);
    }
    syncCursorDisplay();
  });
  terminalInput.addEventListener("keyup", syncCursorDisplay);
  terminalInput.addEventListener("click", syncCursorDisplay);

  terminalInput.addEventListener("focus", () => {
    terminalBody.classList.add("is-focused");
    syncCursorDisplay();
  });

  terminalInput.addEventListener("blur", () => {
    terminalBody.classList.remove("is-focused");
  });

  terminalInput.addEventListener("keydown", (e) => {
    if (isVerifyingPin) {
      e.preventDefault();
      return;
    }

    if (e.key === "Enter") {
      e.preventDefault();
      const raw = terminalInput.value;
      terminalInput.value = "";
      syncCursorDisplay();

      if (isSudoPinMode) {
        handleSudoPinSubmit(raw);
      } else {
        runCommand(raw);
        syncCursorDisplay();
        terminalBody.scrollTop = terminalBody.scrollHeight;
      }
      return;
    }

    if (e.ctrlKey && (e.key === "l" || e.key === "L")) {
      e.preventDefault();
      if (!isSudoPinMode) {
        clearTerminal();
      }
      return;
    }

    if (e.ctrlKey && (e.key === "c" || e.key === "C")) {
      e.preventDefault();
      if (isSudoPinMode) {
        appendPinLine(`${"•".repeat(terminalInput.value.length)}^C`);
        exitSudoPinMode(false);
        return;
      }
      const interrupted = `${terminalInput.value}^C`;
      appendHistoryEntry(interrupted, null, lastCommandSuccess);
      terminalInput.value = "";
      updateRightStatusBadge(false);
      syncCursorDisplay();
      terminalBody.scrollTop = terminalBody.scrollHeight;
      return;
    }

    if (isSudoPinMode) {
      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (commandHistory.length === 0) return;
      if (historyIndex > 0) {
        historyIndex -= 1;
      } else {
        historyIndex = 0;
      }
      terminalInput.value = commandHistory[historyIndex];
      const len = terminalInput.value.length;
      terminalInput.setSelectionRange(len, len);
      syncCursorDisplay();
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (commandHistory.length === 0) return;
      if (historyIndex < commandHistory.length - 1) {
        historyIndex += 1;
        terminalInput.value = commandHistory[historyIndex];
      } else {
        historyIndex = commandHistory.length;
        terminalInput.value = "";
      }
      const len = terminalInput.value.length;
      terminalInput.setSelectionRange(len, len);
      syncCursorDisplay();
    }
  });

  terminalBody.addEventListener("click", () => {
    const selection = window.getSelection();
    if (selection && selection.toString().length > 0) {
      return;
    }
    focusTerminal();
  });

  function applyTerminalConfig(cfg) {
    if (!cfg || !cfg.terminal) return;
    const t = cfg.terminal;
    if (t.name) PROFILE.name = t.name;
    if (t.dob) PROFILE.dob = t.dob;
    if (t.uname) PROFILE.uname = t.uname;
    if (t.promptHost) PROFILE.promptHost = t.promptHost;
    if (t.promptDir) PROFILE.promptDir = t.promptDir;
    if (t.promptBranch) PROFILE.promptBranch = t.promptBranch;
    if (Array.isArray(t.customCommands)) PROFILE.customCommands = t.customCommands;

    if (promptUserEl) promptUserEl.textContent = `${PROFILE.promptHost}:`;
    if (promptDirEl) promptDirEl.textContent = PROFILE.promptDir;
    if (promptBranchEl) promptBranchEl.textContent = PROFILE.promptBranch;

    const fullTitle = `${PROFILE.promptHost}: ${PROFILE.promptDir}`;
    if (windowTitleEl) windowTitleEl.textContent = fullTitle;
    document.title = fullTitle;

    const actBar = document.querySelector(".activities-card-bar");
    const actUser = document.querySelector(".pl-user-mini");
    const actDir = document.querySelector(".pl-dir-mini");
    const actBranch = document.querySelector(".pl-branch-mini");
    if (actBar) actBar.textContent = fullTitle;
    if (actUser) actUser.textContent = `${PROFILE.promptHost}:`;
    if (actDir) actDir.textContent = PROFILE.promptDir;
    if (actBranch) actBranch.textContent = PROFILE.promptBranch;
  }

  async function hydrateFromBackend() {
    if (!window.SiteSync) return;
    window.SiteSync.connectMonitor("terminal");
    if (typeof window.SiteSync.onConfigUpdate === "function") {
      window.SiteSync.onConfigUpdate(applyTerminalConfig);
    }

    const cfg = await window.SiteSync.ready;
    applyTerminalConfig(cfg);
  }

  window.addEventListener("load", () => {
    focusTerminal();
  });

  window.addEventListener("pageshow", () => {
    const curtain = document.getElementById("page-transition-curtain");
    if (curtain) curtain.classList.remove("is-active");
  });

  hydrateFromBackend();
  focusTerminal();
})();
