(() => {
  "use strict";

  const EXECUTE_TARGET_URL = "https://portfolio-pi-dusky-42.vercel.app/#home";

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
  const panelLockBtn = document.getElementById("panel-lock-btn");
  const activitiesCard = document.getElementById("activities-card");
  const appTerminalBtn = document.getElementById("app-terminal-btn");
  const appDesktopBtn = document.getElementById("app-desktop-btn");
  const appDashboardBtn = document.getElementById("app-dashboard-btn");
  const dashboardPanel = document.getElementById("dashboard-panel");

  const homeAppModalBackdrop = document.getElementById("home-app-modal-backdrop");
  const homeAppWindow = document.getElementById("home-app-window");
  const homeAppModalIcon = document.getElementById("home-app-modal-icon");
  const homeAppModalTitle = document.getElementById("home-app-modal-title");
  const homeAppOpenTab = document.getElementById("home-app-open-tab");
  const homeAppModalClose = document.getElementById("home-app-modal-close");
  const homeAppModalBody = document.getElementById("home-app-modal-body");

  const emailToast = document.getElementById("email-toast");
  const emailCopyBtn = document.getElementById("email-copy-btn");
  const emailToastClose = document.getElementById("email-toast-close");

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
    if (window.VolumeControl) {
      window.VolumeControl.togglePopover(false);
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
  const desktopShortcutsEl = document.getElementById("desktop-shortcuts");

  function syncTopNavActive() {
    const dashOpen = Boolean(dashboardPanel && !dashboardPanel.hidden);
    const termOpen = !dashOpen && !terminalWindow.hidden;
    const homeOpen = !dashOpen && terminalWindow.hidden;
    appTerminalBtn.classList.toggle("is-active", termOpen);
    if (appDesktopBtn) appDesktopBtn.classList.toggle("is-active", homeOpen);
    if (appDashboardBtn) appDashboardBtn.classList.toggle("is-active", dashOpen);
  }

  let pendingBootVentEnter = true;

  function showTerminalNow() {
    const wasTerminalVisible =
      !terminalWindow.hidden &&
      (!dashboardPanel || dashboardPanel.hidden) &&
      (!window.LockScreenManager || !window.LockScreenManager.isLocked());
    if (dashboardPanel) dashboardPanel.hidden = true;
    terminalWindow.hidden = false;
    if (desktopShortcutsEl) desktopShortcutsEl.classList.remove("is-revealing");
    syncTopNavActive();
    focusTerminal();
    if (
      !wasTerminalVisible &&
      window.PaperPlaneNotify &&
      typeof window.PaperPlaneNotify.triggerForTerminal === "function"
    ) {
      window.PaperPlaneNotify.triggerForTerminal();
    }
  }

  function restoreTerminal({ immediate = false } = {}) {
    const alreadyOpen =
      !terminalWindow.hidden &&
      (!dashboardPanel || dashboardPanel.hidden) &&
      (!window.LockScreenManager || !window.LockScreenManager.isLocked());
    if (alreadyOpen || immediate || !window.AmongUsVent) {
      showTerminalNow();
      return;
    }

    if (dashboardPanel) dashboardPanel.hidden = true;
    terminalWindow.hidden = true;
    syncTopNavActive();
    if (window.HomeCustomizer && typeof window.HomeCustomizer.render === "function") {
      window.HomeCustomizer.render();
    }
    window.AmongUsVent.playEnter({
      onOpenTerminal: showTerminalNow,
    });
  }

  function minimizeOrCloseTerminal(_closed, { playVentExit = true } = {}) {
    const wasTermOpen = !terminalWindow.hidden;
    if (typeof window.dismiss === "function") window.dismiss();
    if (dashboardPanel) dashboardPanel.hidden = true;
    terminalWindow.hidden = true;
    if (desktopShortcutsEl) {
      desktopShortcutsEl.classList.remove("is-revealing");
      void desktopShortcutsEl.offsetWidth;
      desktopShortcutsEl.classList.add("is-revealing");
    }
    syncTopNavActive();
    if (window.HomeCustomizer && typeof window.HomeCustomizer.render === "function") {
      window.HomeCustomizer.render();
    }
    if (wasTermOpen && playVentExit && window.AmongUsVent) {
      window.AmongUsVent.playExit();
    } else if (window.AmongUsVent) {
      window.AmongUsVent.cancel();
    }
  }

  function openDashboard(sectionId = "all") {
    if (typeof window.dismiss === "function") window.dismiss();
    if (window.AmongUsVent) window.AmongUsVent.cancel();
    toggleCalendarPopover(false);
    if (!activitiesOverlay.hidden) toggleActivities(false);
    if (dashboardPanel) dashboardPanel.hidden = false;
    syncTopNavActive();
    if (window.DeviceDashboard) {
      window.DeviceDashboard.syncAll();
      if (sectionId) window.DeviceDashboard.jumpToSection(sectionId);
    }
  }

  function closeDashboard() {
    const wasDashOpen = Boolean(dashboardPanel && !dashboardPanel.hidden);
    if (dashboardPanel) dashboardPanel.hidden = true;
    syncTopNavActive();
    if (!terminalWindow.hidden) {
      focusTerminal();
      if (
        wasDashOpen &&
        window.PaperPlaneNotify &&
        typeof window.PaperPlaneNotify.triggerForTerminal === "function"
      ) {
        window.PaperPlaneNotify.triggerForTerminal();
      }
    }
  }

  appTerminalBtn.addEventListener("click", () => {
    if (!activitiesOverlay.hidden) {
      toggleActivities(false);
    }
    if (terminalWindow.hidden || (dashboardPanel && !dashboardPanel.hidden)) {
      restoreTerminal();
    } else {
      focusTerminal();
    }
  });

  if (appDesktopBtn) {
    appDesktopBtn.addEventListener("click", () => {
      toggleCalendarPopover(false);
      if (!activitiesOverlay.hidden) {
        toggleActivities(false);
      }
      if ((dashboardPanel && !dashboardPanel.hidden) || !terminalWindow.hidden) {
        minimizeOrCloseTerminal(false);
      } else {
        restoreTerminal();
      }
    });
  }

  if (appDashboardBtn) {
    appDashboardBtn.addEventListener("click", () => {
      if (dashboardPanel && !dashboardPanel.hidden) {
        closeDashboard();
      } else {
        openDashboard("all");
      }
    });
  }

  winMinimizeBtn.addEventListener("click", () => minimizeOrCloseTerminal(false));
  winCloseBtn.addEventListener("click", () => minimizeOrCloseTerminal(true));
  winMaximizeBtn.addEventListener("click", () => {
    terminalWindow.classList.toggle("is-maximized");
    focusTerminal();
  });

  // ===========================
  // Home Desktop Apps & Modals
  // ===========================
  const HOME_APPS = {
    linkedin: {
      mode: "printer",
      title: "LinkedIn · TVS Billing Printer (10 Languages)",
      icon: "home%20contact/PRINTER/Linkedin-logo.svg.png",
      printerUrl:
        "home%20contact/PRINTER/TVS%20Billing%20Printer%20%E2%80%93%20LinkedIn%20Bills%20in%2010%20Languages.html",
    },
    github: {
      mode: "image",
      title: "GitHub · SUDARSHNACHAND",
      icon: "home%20contact/250px-Octicons-mark-github.svg.png",
      image: "home%20contact/github%20dashboard.jpeg",
      alt: "Sudarshna Chand GitHub Dashboard",
      followUrl: "https://github.com/SUDARSHNACHAND",
    },
    instagram: {
      mode: "image",
      title: "Instagram · @sudarshan__ms",
      icon: "home%20contact/250px-Instagram_icon.png",
      image: "home%20contact/insta%20code.jpeg",
      alt: "Instagram QR Code for @sudarshan__ms",
      showLink: "https://www.instagram.com/sudarshan__ms?jplx=MW1vN3BidDYxMjZucQ%3D%3D",
      followUrl: "https://www.instagram.com/sudarshan__ms?jplx=MW1vN3BidDYxMjZucQ%3D%3D",
    },
    snapchat: {
      mode: "carousel",
      title: "Snapchat · @sudarshxn_04",
      icon: "home%20contact/250px-Snapchat-logo-svgrepo-com.svg.png",
      slides: [
        {
          src: "home%20contact/snap%20code.jpeg",
          alt: "Snapchat Snapcode for @sudarshxn_04",
        },
        {
          src: "home%20contact/snap%20code%20slided%20next%20.jpeg",
          alt: "Snapchat Bitmoji Card for @sudarshxn_04",
        },
      ],
      followUrl: "https://www.snapchat.com/@sudarshxn_04?share_id=cHeyiZT-G5k&locale=en-IN",
    },
  };

  let lastFocusedLauncher = null;
  let activeCarouselController = null;
  let emailToastTimer = null;

  function createFollowButton(url, label) {
    const link = document.createElement("a");
    link.className = "app-follow-btn";
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.setAttribute("aria-label", label);
    link.textContent = "Follow";
    return link;
  }

  function closeHomeAppModal() {
    if (!homeAppModalBackdrop || homeAppModalBackdrop.hidden) return;
    homeAppModalBackdrop.hidden = true;
    homeAppModalBody.innerHTML = "";
    activeCarouselController = null;
    if (lastFocusedLauncher && typeof lastFocusedLauncher.focus === "function") {
      lastFocusedLauncher.focus();
    } else {
      focusTerminal();
    }
    lastFocusedLauncher = null;
  }

  function renderCarouselView(app) {
    let idx = 0;
    const total = app.slides.length;

    const carousel = document.createElement("div");
    carousel.className = "snap-carousel";

    const track = document.createElement("div");
    track.className = "snap-carousel-track";
    for (const slide of app.slides) {
      const pane = document.createElement("div");
      pane.className = "snap-carousel-slide";
      const img = document.createElement("img");
      img.src = slide.src;
      img.alt = slide.alt;
      pane.appendChild(img);
      track.appendChild(pane);
    }

    const prevBtn = document.createElement("button");
    prevBtn.className = "snap-nav-btn snap-nav-prev";
    prevBtn.type = "button";
    prevBtn.setAttribute("aria-label", "Previous image");
    prevBtn.textContent = "‹";

    const nextBtn = document.createElement("button");
    nextBtn.className = "snap-nav-btn snap-nav-next";
    nextBtn.type = "button";
    nextBtn.setAttribute("aria-label", "Next image");
    nextBtn.textContent = "›";

    carousel.append(track, prevBtn, nextBtn);

    const dotsRow = document.createElement("div");
    dotsRow.className = "snap-dots-row";
    const dots = app.slides.map((_s, sIdx) => {
      const dot = document.createElement("button");
      dot.className = "snap-dot-btn";
      dot.type = "button";
      dot.setAttribute("aria-label", `Show slide ${sIdx + 1}`);
      dot.addEventListener("click", () => goTo(sIdx));
      dotsRow.appendChild(dot);
      return dot;
    });

    const counter = document.createElement("span");
    counter.className = "snap-counter";
    dotsRow.appendChild(counter);

    function goTo(nextIdx) {
      idx = Math.max(0, Math.min(total - 1, nextIdx));
      track.style.transform = `translateX(-${idx * 50}%)`;
      prevBtn.disabled = idx === 0;
      nextBtn.disabled = idx === total - 1;
      dots.forEach((d, dIdx) => d.classList.toggle("is-active", dIdx === idx));
      counter.textContent = `${idx + 1} / ${total}`;
    }

    prevBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      goTo(idx - 1);
    });
    nextBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      goTo(idx + 1);
    });

    let dragStartX = null;
    carousel.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button")) return;
      dragStartX = e.clientX;
    });
    carousel.addEventListener("pointerup", (e) => {
      if (dragStartX === null) return;
      const dx = e.clientX - dragStartX;
      dragStartX = null;
      if (dx <= -32) {
        goTo(idx + 1);
      } else if (dx >= 32) {
        goTo(idx - 1);
      } else if (!e.target.closest("button")) {
        goTo((idx + 1) % total);
      }
    });
    carousel.addEventListener("pointercancel", () => {
      dragStartX = null;
    });

    goTo(0);
    homeAppModalBody.append(carousel, dotsRow, createFollowButton(app.followUrl, "Follow on Snapchat"));
    return {
      step: (delta) => goTo(idx + delta),
    };
  }

  function openHomeAppModal(appKey, triggerEl) {
    const app = HOME_APPS[appKey];
    if (!app || !homeAppModalBackdrop) return;

    toggleCalendarPopover(false);
    if (!activitiesOverlay.hidden) {
      toggleActivities(false);
    }

    lastFocusedLauncher = triggerEl || document.activeElement;
    activeCarouselController = null;
    homeAppWindow.dataset.mode = app.mode;
    homeAppModalIcon.src = app.icon;
    homeAppModalTitle.textContent = app.title;
    homeAppModalBody.innerHTML = "";

    if (app.mode === "printer") {
      homeAppOpenTab.href = app.printerUrl;
      homeAppOpenTab.hidden = false;

      const iframe = document.createElement("iframe");
      iframe.className = "app-printer-frame";
      iframe.src = app.printerUrl;
      iframe.title = app.title;
      homeAppModalBody.appendChild(iframe);
    } else if (app.mode === "image") {
      homeAppOpenTab.hidden = true;

      const stage = document.createElement("div");
      stage.className = "app-preview-stage";
      const img = document.createElement("img");
      img.className = "app-preview-img";
      img.src = app.image;
      img.alt = app.alt;
      stage.appendChild(img);
      homeAppModalBody.appendChild(stage);

      if (app.showLink) {
        const capLink = document.createElement("a");
        capLink.className = "app-link-caption";
        capLink.href = app.showLink;
        capLink.target = "_blank";
        capLink.rel = "noopener noreferrer";
        capLink.textContent = app.showLink;
        homeAppModalBody.appendChild(capLink);
      }

      homeAppModalBody.appendChild(createFollowButton(app.followUrl, `Follow on ${appKey}`));
    } else if (app.mode === "carousel") {
      homeAppOpenTab.hidden = true;
      activeCarouselController = renderCarouselView(app);
    }

    homeAppModalBackdrop.hidden = false;
    homeAppModalClose.focus();
    track("command", `desktop_open:${appKey}`);
  }

  function showEmailToast() {
    if (!emailToast) return;
    emailToast.hidden = false;
    if (emailCopyBtn) emailCopyBtn.textContent = "Copy";
    clearTimeout(emailToastTimer);
    emailToastTimer = setTimeout(() => {
      emailToast.hidden = true;
    }, 8000);
  }

  if (homeAppModalClose) {
    homeAppModalClose.addEventListener("click", closeHomeAppModal);
  }
  if (homeAppModalBackdrop) {
    homeAppModalBackdrop.addEventListener("click", (e) => {
      if (e.target === homeAppModalBackdrop) {
        closeHomeAppModal();
      }
    });
  }

  if (panelLockBtn) {
    panelLockBtn.addEventListener("click", () => {
      toggleCalendarPopover(false);
      if (!activitiesOverlay.hidden) toggleActivities(false);
      if (window.LockScreenManager) window.LockScreenManager.lock();
    });
  }

  function handleShortcutLaunch(item, el) {
    if (!item) return false;
    if (item.actionType === "builtin") {
      if (item.actionTarget === "terminal") {
        restoreTerminal();
        return true;
      }
      if (item.actionTarget === "wallpaper") {
        if (window.WallpaperManager) {
          window.WallpaperManager.open({ initialDestination: "both" });
        }
        return true;
      }
      if (HOME_APPS[item.actionTarget]) {
        openHomeAppModal(item.actionTarget, el);
        return true;
      }
      return false;
    }

    if (item.builtinKey === "email") {
      track("command", "desktop_open:email");
      showEmailToast();
      return false;
    }
    if (item.builtinKey === "facebook" || item.builtinKey === "x") {
      track("command", `desktop_open:${item.builtinKey}`);
      return false;
    }
    track("command", `desktop_open:${item.label.slice(0, 24)}`);
    return false;
  }

  if (emailCopyBtn) {
    emailCopyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText("sudarshanachand007@gmail.com");
        emailCopyBtn.textContent = "Copied!";
      } catch (_err) {
        emailCopyBtn.textContent = "sudarshanachand007@gmail.com";
      }
    });
  }
  if (emailToastClose && emailToast) {
    emailToastClose.addEventListener("click", () => {
      clearTimeout(emailToastTimer);
      emailToast.hidden = true;
    });
  }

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
    if (homeAppModalBackdrop && !homeAppModalBackdrop.hidden) {
      if (e.key === "Escape") {
        e.preventDefault();
        closeHomeAppModal();
        return;
      }
      if (activeCarouselController && e.key === "ArrowLeft") {
        e.preventDefault();
        activeCarouselController.step(-1);
        return;
      }
      if (activeCarouselController && e.key === "ArrowRight") {
        e.preventDefault();
        activeCarouselController.step(1);
        return;
      }
    }
    if (e.key === "Escape") {
      if (window.WallpaperManager && window.WallpaperManager.isOpen()) {
        window.WallpaperManager.close();
        return;
      }
      if (window.LockScreenManager && window.LockScreenManager.isLocked()) {
        window.LockScreenManager.unlock();
        return;
      }
      const addModal = document.getElementById("add-shortcut-modal-backdrop");
      if (addModal && !addModal.hidden) {
        addModal.hidden = true;
        return;
      }
      if (!exitModalBackdrop.hidden) {
        closeExitModal();
      } else if (window.VolumeControl && window.VolumeControl.isOpen()) {
        window.VolumeControl.togglePopover(false);
        focusTerminal();
      } else if (!calendarPopover.hidden) {
        toggleCalendarPopover(false);
        focusTerminal();
      } else if (!activitiesOverlay.hidden) {
        toggleActivities(false);
      } else if (dashboardPanel && !dashboardPanel.hidden) {
        closeDashboard();
      } else if (window.HomeCustomizer && window.HomeCustomizer.isEditMode()) {
        window.HomeCustomizer.setEditMode(false);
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
    if (
      !terminalWindow.hidden &&
      (!dashboardPanel || dashboardPanel.hidden) &&
      exitModalBackdrop.hidden &&
      poweroffScreen.hidden &&
      (!homeAppModalBackdrop || homeAppModalBackdrop.hidden) &&
      (!window.WallpaperManager || !window.WallpaperManager.isOpen()) &&
      (!window.LockScreenManager || !window.LockScreenManager.isLocked())
    ) {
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
    statusLine.textContent = "Launching Portfolio...";

    const link = document.createElement("a");
    link.className = "execute-link";
    link.href = EXECUTE_TARGET_URL;
    link.textContent = "Open Portfolio →";
    link.addEventListener("click", (e) => {
      e.preventDefault();
      navigateToPortfolioSmooth();
    });

    card.append(statusLine, link);
    out.appendChild(card);
    return out;
  }

  function navigateToPortfolioSmooth() {
    const reduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const curtain = document.getElementById("page-transition-curtain");
    if (!curtain || reduced) {
      window.location.href = EXECUTE_TARGET_URL;
      return;
    }
    curtain.classList.add("is-active");
    setTimeout(() => {
      window.location.href = EXECUTE_TARGET_URL;
    }, 340);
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
        navigateToPortfolioSmooth();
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

    if (trimmed === "help") {
      track("command", "help");
      const out = document.createElement("div");
      out.className = "cmd-output custom-cmd-card";
      out.textContent = [
        "Commands: whoami | email | cat resume | execute | uname -a",
        "Device  : dashboard | home | wallpaper | lock | battery | network | theme dark|light | clear",
      ].join("\n");
      appendHistoryEntry(rawInput, out, promptStatus);
      updateRightStatusBadge(true);
      terminalBody.scrollTop = terminalBody.scrollHeight;
      return;
    }

    if (trimmed === "dashboard") {
      track("command", "dashboard");
      const out = document.createElement("div");
      out.className = "cmd-output";
      out.textContent = "Opening Linux Smart Device Dashboard...";
      appendHistoryEntry(rawInput, out, promptStatus);
      updateRightStatusBadge(true);
      terminalBody.scrollTop = terminalBody.scrollHeight;
      openDashboard("all");
      return;
    }

    if (trimmed === "home") {
      track("command", "home");
      const out = document.createElement("div");
      out.className = "cmd-output";
      out.textContent = "Switching to customizable Home Desktop...";
      appendHistoryEntry(rawInput, out, promptStatus);
      updateRightStatusBadge(true);
      showHomeDesktopCommand();
      return;
    }

    if (trimmed === "wallpaper") {
      track("command", "wallpaper");
      const out = document.createElement("div");
      out.className = "cmd-output";
      out.textContent = "Opening Adaptive Cross-Device Wallpaper Manager...";
      appendHistoryEntry(rawInput, out, promptStatus);
      updateRightStatusBadge(true);
      terminalBody.scrollTop = terminalBody.scrollHeight;
      if (window.WallpaperManager) {
        window.WallpaperManager.open({ initialDestination: "both" });
      }
      return;
    }

    if (trimmed === "lock") {
      track("command", "lock");
      const out = document.createElement("div");
      out.className = "cmd-output";
      out.textContent = "Locking Linux workstation session...";
      appendHistoryEntry(rawInput, out, promptStatus);
      updateRightStatusBadge(true);
      terminalBody.scrollTop = terminalBody.scrollHeight;
      if (window.LockScreenManager) {
        window.LockScreenManager.lock();
      }
      return;
    }

    if (trimmed === "battery") {
      track("command", "battery");
      const b = window.BatteryMonitor ? window.BatteryMonitor.getState() : null;
      const out = document.createElement("div");
      out.className = "cmd-output custom-cmd-card";
      out.textContent = b
        ? `Battery : ${b.available ? `${b.levelPct}%` : "Unavailable"} | ${b.statusLabel} (${b.sourceLabel})`
        : "Battery monitor module unavailable.";
      appendHistoryEntry(rawInput, out, promptStatus);
      updateRightStatusBadge(true);
      terminalBody.scrollTop = terminalBody.scrollHeight;
      return;
    }

    if (trimmed === "network") {
      track("command", "network");
      const n = window.NetworkMonitor ? window.NetworkMonitor.getState() : null;
      const out = document.createElement("div");
      out.className = "cmd-output custom-cmd-card";
      if (n) {
        const eff = n.info.effectiveType ? n.info.effectiveType.toUpperCase() : "Unavailable";
        out.textContent = `Network : ${n.info.online ? "Online" : "Offline"} | Effective: ${eff} | Est. Speed: ↓ ${n.panel.downText} / ↑ ${n.panel.upText} (${n.panel.sourceText})`;
      } else {
        out.textContent = "Network monitor module unavailable.";
      }
      appendHistoryEntry(rawInput, out, promptStatus);
      updateRightStatusBadge(true);
      terminalBody.scrollTop = terminalBody.scrollHeight;
      return;
    }

    if (/^theme\s+(dark|light)$/i.test(trimmed)) {
      const nextTheme = trimmed.split(/\s+/)[1].toLowerCase();
      if (window.DashPrefs) {
        window.DashPrefs.update({ theme: nextTheme });
      }
      const out = document.createElement("div");
      out.className = "cmd-output custom-cmd-card";
      out.textContent = `Theme set to "${nextTheme}" (saved to LocalStorage).`;
      appendHistoryEntry(rawInput, out, promptStatus);
      updateRightStatusBadge(true);
      terminalBody.scrollTop = terminalBody.scrollHeight;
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

  function showHomeDesktopCommand() {
    minimizeOrCloseTerminal(false);
  }

  // Initialize Smart Device Dashboard Modules
  if (window.BatteryMonitor) window.BatteryMonitor.init();
  if (window.NetworkMonitor) window.NetworkMonitor.init();
  if (window.VolumeControl) {
    window.VolumeControl.init({
      onOpenPopover: () => {
        toggleCalendarPopover(false);
        if (!activitiesOverlay.hidden) toggleActivities(false);
      },
    });
  }
  if (window.WallpaperManager) window.WallpaperManager.init();
  if (window.AmongUsVent) window.AmongUsVent.init();
  if (window.LockScreenManager) {
    window.LockScreenManager.init({
      onPowerOff: openExitModal,
      onUnlock: () => {
        syncTopNavActive();
        if (pendingBootVentEnter) {
          pendingBootVentEnter = false;
          restoreTerminal();
          return;
        }
        focusTerminal();
        if (
          !terminalWindow.hidden &&
          (!dashboardPanel || dashboardPanel.hidden) &&
          window.PaperPlaneNotify &&
          typeof window.PaperPlaneNotify.triggerForTerminal === "function"
        ) {
          window.PaperPlaneNotify.triggerForTerminal();
        }
      },
    });
  }
  if (window.HomeCustomizer) {
    window.HomeCustomizer.init({
      onOpenShortcut: handleShortcutLaunch,
      onRequestAddShortcut: () => {
        if (window.DeviceDashboard) {
          window.DeviceDashboard.focusAddShortcutForm();
        }
      },
    });
  }
  if (window.DeviceDashboard) {
    window.DeviceDashboard.init({
      onNavigate: (target, sectionId) => {
        if (target === "close") closeDashboard();
        else if (target === "home") minimizeOrCloseTerminal(false);
        else if (target === "terminal") restoreTerminal();
        else if (target === "dashboard") openDashboard(sectionId || "all");
        else if (target === "wallpaper" && window.WallpaperManager) {
          window.WallpaperManager.open({ initialDestination: "both" });
        } else if (target === "lock" && window.LockScreenManager) {
          window.LockScreenManager.lock();
        }
      },
    });
  }

  hydrateFromBackend();
  focusTerminal();
})();
