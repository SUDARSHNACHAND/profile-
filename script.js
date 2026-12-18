(() => {
  "use strict";

  let EXECUTE_TARGET_URL = "https://portfolio-pi-dusky-42.vercel.app/#home";
  let SITE_CUSTOM_PAGES = [];
  let currentEmailAddress = "sudarshanachand007@gmail.com";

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

  const termWins = document.getElementById("term-wins");
  const termDock = document.getElementById("term-minimized-dock");
  const termChips = document.getElementById("term-chips");
  const windowTitleEl = document.querySelector(".window-title");

  let lastCalendarKey = "";
  let lastCommandSuccess = true;
  let isSudoPinMode = false;
  let isVerifyingPin = false;
  let mainSession = null;
  let activeSession = null;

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
  let isTerminalMinimized = false;
  let shortcutRevealTimer = null;

  function showTerminalNow({ fromMinimize = false } = {}) {
    const wasTerminalVisible =
      !terminalWindow.hidden &&
      (!dashboardPanel || dashboardPanel.hidden) &&
      (!window.LockScreenManager || !window.LockScreenManager.isLocked());
    isTerminalMinimized = false;
    if (dashboardPanel) dashboardPanel.hidden = true;
    terminalWindow.hidden = false;
    clearTimeout(shortcutRevealTimer);
    if (desktopShortcutsEl) desktopShortcutsEl.classList.remove("is-revealing");
    syncTopNavActive();
    focusTerminal();
    if (
      !fromMinimize &&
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
    const fromMinimize = Boolean(isTerminalMinimized);
    if (alreadyOpen || immediate || !window.AmongUsVent) {
      showTerminalNow({ fromMinimize });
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

  function minimizeOrCloseTerminal(closed, { playVentExit = true } = {}) {
    const wasTermOpen = !terminalWindow.hidden;
    if (typeof window.dismiss === "function") window.dismiss();
    if (dashboardPanel) dashboardPanel.hidden = true;
    terminalWindow.hidden = true;
    if (closed) {
      resetTerminalSession();
    }
    if (desktopShortcutsEl) {
      clearTimeout(shortcutRevealTimer);
      desktopShortcutsEl.classList.remove("is-revealing");
      void desktopShortcutsEl.offsetWidth;
      desktopShortcutsEl.classList.add("is-revealing");
      shortcutRevealTimer = setTimeout(() => {
        desktopShortcutsEl.classList.remove("is-revealing");
      }, 420);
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
      restoreTerminal({ immediate: isTerminalMinimized });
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

  winMinimizeBtn.addEventListener("click", () => {
    isTerminalMinimized = true;
    minimizeOrCloseTerminal(false, { playVentExit: false });
  });
  winCloseBtn.addEventListener("click", () => {
    isTerminalMinimized = false;
    minimizeOrCloseTerminal(true);
  });
  function syncMaximizeControl() {
    const isMax = terminalWindow.classList.contains("is-maximized");
    winMaximizeBtn.setAttribute("aria-pressed", String(isMax));
    winMaximizeBtn.title = isMax ? "Restore Size" : "Maximize";
    winMaximizeBtn.innerHTML = isMax
      ? '<svg viewBox="0 0 12 12" width="10" height="10" fill="none" aria-hidden="true"><path d="M3.6 3.6V2.2H9.8V8.4H8.4" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round" /><rect x="2.2" y="3.6" width="6.2" height="6.2" rx="0.6" stroke="currentColor" stroke-width="1.25" /></svg>'
      : '<svg viewBox="0 0 12 12" width="10" height="10" fill="none" aria-hidden="true"><rect x="2.4" y="2.4" width="7.2" height="7.2" rx="0.8" stroke="currentColor" stroke-width="1.3" /></svg>';
  }
  syncMaximizeControl();
  winMaximizeBtn.addEventListener("click", () => {
    terminalWindow.classList.toggle("is-maximized");
    syncMaximizeControl();
    focusTerminal();
  });
  const titleBarEl = terminalWindow.querySelector(".window-titlebar");
  if (titleBarEl) {
    titleBarEl.addEventListener("dblclick", (e) => {
      if (e.target.closest("button")) return;
      terminalWindow.classList.toggle("is-maximized");
      syncMaximizeControl();
      focusTerminal();
    });
  }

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

  function openCustomPageModal(pageId, triggerEl, item) {
    if (!homeAppModalBackdrop || !homeAppModalBody) return;
    const page = SITE_CUSTOM_PAGES.find((p) => p && p.id === pageId);

    toggleCalendarPopover(false);
    if (!activitiesOverlay.hidden) {
      toggleActivities(false);
    }

    lastFocusedLauncher = triggerEl || document.activeElement;
    activeCarouselController = null;
    homeAppWindow.dataset.mode = "custom-page";

    if (item && item.iconSrc) {
      homeAppModalIcon.src = item.iconSrc;
      homeAppModalIcon.hidden = false;
    } else {
      homeAppModalIcon.removeAttribute("src");
      homeAppModalIcon.hidden = true;
    }

    if (!page) {
      homeAppModalTitle.textContent = item?.label || "Custom App Page";
      homeAppOpenTab.hidden = true;
      homeAppModalBody.innerHTML = "";
      const empty = document.createElement("p");
      empty.className = "custom-page-para";
      empty.textContent = "This custom page could not be found in site-config.json.";
      homeAppModalBody.appendChild(empty);
      homeAppModalBackdrop.hidden = false;
      homeAppModalClose.focus();
      return;
    }

    homeAppModalTitle.textContent = page.title;
    if (page.linkUrl) {
      homeAppOpenTab.href = page.linkUrl;
      homeAppOpenTab.hidden = false;
    } else {
      homeAppOpenTab.hidden = true;
    }
    homeAppModalBody.innerHTML = "";

    const wrap = document.createElement("div");
    wrap.className = "custom-page-view";

    if (page.badge || page.subtitle) {
      const metaRow = document.createElement("div");
      metaRow.className = "custom-page-meta";
      if (page.badge) {
        const badge = document.createElement("span");
        badge.className = "custom-page-badge";
        badge.textContent = page.badge;
        metaRow.appendChild(badge);
      }
      if (page.subtitle) {
        const sub = document.createElement("span");
        sub.className = "custom-page-subtitle";
        sub.textContent = page.subtitle;
        metaRow.appendChild(sub);
      }
      wrap.appendChild(metaRow);
    }

    if (page.imageUrl) {
      const stage = document.createElement("div");
      stage.className = "app-preview-stage";
      const img = document.createElement("img");
      img.className = "app-preview-img";
      img.src = page.imageUrl;
      img.alt = page.title;
      stage.appendChild(img);
      wrap.appendChild(stage);
    }

    if (page.body) {
      const bodyWrap = document.createElement("div");
      bodyWrap.className = "custom-page-body";
      const blocks = String(page.body).split(/\n\s*\n/);
      blocks.forEach((blk) => {
        const lines = blk
          .split("\n")
          .map((l) => l.trimEnd())
          .filter(Boolean);
        if (lines.length === 0) return;
        const allBullets = lines.every((l) => /^[-*•]\s+/.test(l));
        if (allBullets) {
          const ul = document.createElement("ul");
          ul.className = "custom-page-list";
          lines.forEach((l) => {
            const li = document.createElement("li");
            li.textContent = l.replace(/^[-*•]\s+/, "");
            ul.appendChild(li);
          });
          bodyWrap.appendChild(ul);
        } else {
          const p = document.createElement("p");
          p.className = "custom-page-para";
          p.textContent = lines.join("\n");
          bodyWrap.appendChild(p);
        }
      });
      wrap.appendChild(bodyWrap);
    }

    if (page.embedUrl) {
      const iframe = document.createElement("iframe");
      iframe.className = "app-printer-frame";
      iframe.src = page.embedUrl;
      iframe.title = page.title;
      wrap.appendChild(iframe);
    }

    if (page.linkUrl) {
      const btn = createFollowButton(page.linkUrl, page.linkLabel || "Open Link");
      btn.textContent = page.linkLabel || "Open Link ↗";
      wrap.appendChild(btn);
    }

    homeAppModalBody.appendChild(wrap);
    homeAppModalBackdrop.hidden = false;
    homeAppModalClose.focus();
    track("command", `desktop_page:${page.id}`);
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
      if (item.actionTarget === "skills") {
        track("command", "desktop_open:skills");
        restoreTerminal({ immediate: true });
        requestAnimationFrame(() => {
          if (activeSession && typeof activeSession.exec === "function") {
            activeSession.exec("skills");
          }
        });
        return true;
      }
      if (HOME_APPS[item.actionTarget]) {
        homeAppModalIcon.hidden = false;
        openHomeAppModal(item.actionTarget, el);
        return true;
      }
      return false;
    }

    if (item.actionType === "page") {
      openCustomPageModal(item.actionTarget, el, item);
      return true;
    }

    if (item.actionType === "command") {
      track("command", `desktop_cmd:${item.actionTarget.slice(0, 24)}`);
      restoreTerminal({ immediate: true });
      requestAnimationFrame(() => {
        if (activeSession && typeof activeSession.exec === "function") {
          activeSession.exec(item.actionTarget);
        }
      });
      return true;
    }

    if (item.builtinKey === "email") {
      track("command", "desktop_open:email");
      showEmailToast();
      return false;
    }
    if (item.builtinKey === "facebook" || item.builtinKey === "x" || item.builtinKey === "portfolio") {
      track("command", `desktop_open:${item.builtinKey}`);
      return false;
    }
    track("command", `desktop_open:${item.label.slice(0, 24)}`);
    return false;
  }

  if (emailCopyBtn) {
    emailCopyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(currentEmailAddress);
        emailCopyBtn.textContent = "Copied!";
      } catch (_err) {
        emailCopyBtn.textContent = currentEmailAddress;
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
    resetTerminalSession();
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
      } else if (isSudoPinMode && !isVerifyingPin && activeSession) {
        activeSession.cancelPin();
      }
    }
  });

  // ===========================
  // Interactive Multi-Terminal Engine (Resume Demo Architecture)
  // ===========================
  const BRANCH_SVG =
    '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="4" cy="3" r="1.8"/><circle cx="4" cy="13" r="1.8"/><circle cx="12" cy="5" r="1.8"/><path d="M4 5v6M12 7c0 3-8 1-8 4"/></svg>';
  const DEMO_CHIPS = [
    "git clone portfolio",
    "sudhanfetch",
    "summary",
    "education",
    "skills",
    "projects",
    "experience",
    "certs",
    "contact",
    "resume --all",
    "resume",
    "help",
  ];
  const SWATCH_COLORS = [
    "#ff6b6b",
    "#e8bf6a",
    "#8fd47c",
    "#6aa6ff",
    "#c792ea",
    "#5fd3c8",
    "#d9dce3",
  ];
  const WORKSTATION_COMMANDS = [
    "execute",
    "dashboard",
    "home",
    "wallpaper",
    "lock",
    "battery",
    "network",
    "theme dark",
    "theme light",
    "sudo - sudarshnachand",
  ];

  function isCoarsePointer() {
    return Boolean(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
  }

  function isReducedMotion() {
    return Boolean(
      document.documentElement.classList.contains("dash-reduce-motion") ||
        (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    );
  }

  function sleepMs(ms) {
    return new Promise((resolve) => setTimeout(resolve, isReducedMotion() ? 0 : ms));
  }

  function termEl(tag, cls, html) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (html !== undefined) node.innerHTML = html;
    return node;
  }

  function canFocusTerminal() {
    return (
      !terminalWindow.hidden &&
      (!dashboardPanel || dashboardPanel.hidden) &&
      exitModalBackdrop.hidden &&
      poweroffScreen.hidden &&
      (!homeAppModalBackdrop || homeAppModalBackdrop.hidden) &&
      (!window.WallpaperManager || !window.WallpaperManager.isOpen()) &&
      (!window.LockScreenManager || !window.LockScreenManager.isLocked())
    );
  }

  function syncActiveInputId(inputEl) {
    const existing = document.getElementById("terminal-input");
    if (existing && existing !== inputEl) {
      existing.removeAttribute("id");
    }
    if (inputEl) {
      inputEl.id = "terminal-input";
    }
  }

  function focusTerminal() {
    if (canFocusTerminal() && activeSession) {
      activeSession.focus();
    }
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

  function createResumeDownloadNode(dl) {
    const out = document.createElement("div");
    out.className = "cmd-output";

    const card = document.createElement("div");
    card.className = "execute-card";

    const status = document.createElement("span");
    status.className = "execute-status";
    status.textContent = "download --> ";

    const dlLink = document.createElement("a");
    dlLink.className = "execute-link";
    dlLink.href = dl.href;
    dlLink.download = dl.filename;
    dlLink.textContent = `${dl.filename} ↓`;

    card.append(status, dlLink);
    out.appendChild(card);
    return out;
  }

  function navigateToPortfolioSmooth() {
    const curtain = document.getElementById("page-transition-curtain");
    if (!curtain || isReducedMotion()) {
      window.location.href = EXECUTE_TARGET_URL;
      return;
    }
    curtain.classList.add("is-active");
    setTimeout(() => {
      window.location.href = EXECUTE_TARGET_URL;
    }, 340);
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

  function renderFetchCard(outEl, ascii) {
    if (!window.ResumeCommands) return;
    const c = window.ResumeCommands.card();
    const fetchEl = termEl("div", "term-fetch");
    if (ascii) {
      const pre = termEl("pre", "term-art");
      pre.textContent = c.art.join("\n");
      fetchEl.append(pre);
    } else {
      const img = termEl("img", "term-face");
      img.src = c.portrait;
      img.alt = "Sudarshna Chand M S - Matrix ASCII portrait";
      img.addEventListener("load", () => {
        outEl.scrollTop = outEl.scrollHeight;
      }, { once: true });
      fetchEl.append(img);
    }

    const info = termEl("div", "term-info");
    const hostTitle = termEl("div", "t");
    hostTitle.textContent = PROFILE.promptHost;
    info.append(
      hostTitle,
      termEl("div", "term-dim", "-".repeat(24))
    );
    c.rows.forEach(([k, v]) => {
      const row = termEl("div");
      const keySpan = termEl("span", "k");
      keySpan.textContent = k;
      row.append(keySpan, document.createTextNode(`: ${v}`));
      info.append(row);
    });
    const sw = termEl("div", "term-sw");
    SWATCH_COLORS.forEach((hex) => {
      const box = document.createElement("i");
      box.style.background = hex;
      sw.append(box);
    });
    info.append(sw);
    fetchEl.append(info);
    outEl.append(fetchEl);
  }

  function getSkillLogoSvg(key, color) {
    const c = color || "#8fd47c";
    const icons = {
      html: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><path d="M4 3h16l-1.5 15.2L12 21l-6.5-2.8L4 3z" fill="${c}" fill-opacity="0.22" stroke="${c}" stroke-width="1.6"/><path d="M8.5 8h7l-.3 2.5h-4.4l.2 2h4l-.5 4.2-2.5.8-2.5-.8-.2-1.7" stroke="${c}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
      linux: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><path d="M12 3c-2.5 0-4 2-4 5.2 0 1.7-1.5 3.6-2 5.8-.5 2 .6 4.2 2.4 4.8.7.2 1.2.2 1.6-.2.4-.4 1-.6 2-.6s1.6.2 2 .6c.4.4.9.4 1.6.2 1.8-.6 2.9-2.8 2.4-4.8-.5-2.2-2-4.1-2-5.8C16 5 14.5 3 12 3z" stroke="${c}" stroke-width="1.6"/><circle cx="10.2" cy="7.5" r="0.9" fill="${c}"/><circle cx="13.8" cy="7.5" r="0.9" fill="${c}"/><path d="M10.5 9.8l1.5.9 1.5-.9" stroke="${c}" stroke-width="1.4" stroke-linecap="round"/></svg>`,
      git: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><rect x="4" y="4" width="16" height="16" rx="4" transform="rotate(45 12 12)" stroke="${c}" stroke-width="1.5"/><circle cx="9.5" cy="9.5" r="1.5" fill="${c}"/><circle cx="14.5" cy="14.5" r="1.5" fill="${c}"/><circle cx="9.5" cy="15" r="1.5" fill="${c}"/><path d="M9.5 11v2.5M10.8 10.6l2.6 2.6" stroke="${c}" stroke-width="1.5"/></svg>`,
      docker: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><path d="M3 13.5h15.5c1.5 0 2.8-.8 3-2.2-.9-.5-1.9-.5-2.7-.2-.2-1-.9-1.7-1.6-2-.8.7-1.1 1.7-.9 2.6H3c0 4 3 7 8 7s8.2-2.6 9.6-5.2" stroke="${c}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 10h2.5v2.5H6zM9.5 10H12v2.5H9.5zM13 10h2.5v2.5H13zM9.5 6.5H12V9H9.5z" fill="${c}" fill-opacity="0.28" stroke="${c}" stroke-width="1.2"/></svg>`,
      actions: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><circle cx="12" cy="12" r="8.5" stroke="${c}" stroke-width="1.6"/><path d="M10 8.5l5.5 3.5-5.5 3.5V8.5z" fill="${c}"/></svg>`,
      python: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><path d="M12 3c-3 0-4.5 1.3-4.5 3.5V9h5v1H6.5C4.5 10 3 11.5 3 14s1.5 4 3.5 4H8v-2.2C8 14 9.5 12.5 11.5 12.5h4c1.3 0 2.5-1 2.5-2.5V6.5C18 4.3 16 3 12 3z" stroke="${c}" stroke-width="1.5"/><path d="M12 21c3 0 4.5-1.3 4.5-3.5V15h-5v-1h6c2 0 3.5-1.5 3.5-4s-1.5-4-3.5-4H16" stroke="${c}" stroke-width="1.5" stroke-opacity="0.72"/></svg>`,
      jenkins: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><circle cx="12" cy="12" r="8.5" fill="${c}" fill-opacity="0.16" stroke="${c}" stroke-width="1.6"/><path d="M9 14c1.2 1.8 4.8 1.8 6 0M9.5 9.8h.1M14.5 9.8h.1M10 17l2-1.5 2 1.5" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/></svg>`,
      flask: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><path d="M9 3h6M10 3v5.5L5.2 17.6A2.2 2.2 0 007.2 20.5h9.6a2.2 2.2 0 002-2.9L14 8.5V3" stroke="${c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.6 15.5h8.8" stroke="${c}" stroke-width="1.4"/></svg>`,
      figma: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><rect x="7" y="3" width="5" height="5.5" rx="2.5" stroke="${c}" stroke-width="1.5"/><rect x="12" y="3" width="5" height="5.5" rx="2.5" stroke="${c}" stroke-width="1.5"/><rect x="7" y="8.5" width="5" height="5.5" rx="2.5" stroke="${c}" stroke-width="1.5"/><circle cx="14.5" cy="11.2" r="2.6" stroke="${c}" stroke-width="1.5"/><path d="M12 14v3.5a2.5 2.5 0 11-2.5-2.5H12z" stroke="${c}" stroke-width="1.5"/></svg>`,
      pytest: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><path d="M5 6h14M7 6v12a2 2 0 002 2h0M12 6v14M17 6v9" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/><path d="M15.5 17.5l1.6 1.6 3.2-3.4" stroke="#8fd47c" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
      network: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><circle cx="12" cy="12" r="8.5" stroke="${c}" stroke-width="1.5"/><path d="M3.5 12h17M12 3.5c2.5 2.5 2.5 14.5 0 17M12 3.5c-2.5 2.5-2.5 14.5 0 17" stroke="${c}" stroke-width="1.3"/></svg>`,
      k8s: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><polygon points="12,3 19.5,7.2 21,15.5 15,20.5 9,20.5 3,15.5 4.5,7.2" stroke="${c}" stroke-width="1.5" fill="${c}" fill-opacity="0.16"/><circle cx="12" cy="12" r="2.6" stroke="${c}" stroke-width="1.5"/><path d="M12 9.4V4.5M14.3 13.3l4.2 2.4M9.7 13.3l-4.2 2.4" stroke="${c}" stroke-width="1.4"/></svg>`,
      mysql: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><ellipse cx="12" cy="6.5" rx="7" ry="2.8" stroke="${c}" stroke-width="1.6"/><path d="M5 6.5v11c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8v-11M5 12c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8" stroke="${c}" stroke-width="1.5"/></svg>`,
      terraform: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><polygon points="4,4 9.5,7.2 9.5,13.5 4,10.3" fill="${c}" fill-opacity="0.8"/><polygon points="10.8,7.6 16.3,10.8 16.3,17.1 10.8,13.9" fill="${c}"/><polygon points="10.8,14.8 16.3,18 16.3,22 10.8,18.8" fill="${c}" fill-opacity="0.65"/><polygon points="17.5,7.6 22,5 22,11.2 17.5,13.8" fill="${c}" fill-opacity="0.7"/></svg>`,
      js: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><rect x="3.5" y="3.5" width="17" height="17" rx="3" fill="${c}" fill-opacity="0.2" stroke="${c}" stroke-width="1.6"/><path d="M10.5 10v5.2a1.8 1.8 0 01-2.5 1.6M16.8 11c-.6-.6-1.9-.6-2.3.3-.4.9.7 1.3 1.7 1.8 1 .5 1.3 1.8.4 2.5-.8.7-2.3.5-3-.3" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/></svg>`,
      aws: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><path d="M6.5 15.2A4 4 0 016 7.5a5 5 0 019.6-1 3.8 3.8 0 012.8 6.9M4.5 17.8c4.6 2.6 10.4 2.6 15 0" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/><path d="M17.5 16.8l2 1-.6 2.1" stroke="${c}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
      monitoring: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><path d="M3.5 12h3.8l2.2-5 3.6 9.5 2.4-4.5h5" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="9" stroke="${c}" stroke-opacity="0.35" stroke-width="1.3"/></svg>`,
      java: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><path d="M7 11h8v4a4 4 0 01-8 0v-4z" stroke="${c}" stroke-width="1.6"/><path d="M15 12h2a1.8 1.8 0 010 3.6h-2M6 20h10M9.5 4.5c.8 1.2-.8 2.2 0 3.4M13 4c.8 1.2-.8 2.2 0 3.4" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/></svg>`,
      cpp: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" fill="${c}" fill-opacity="0.16" stroke="${c}" stroke-width="1.5"/><path d="M11 9.5a3 3 0 100 5M14.5 12h3M16 10.5v3" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/></svg>`,
      ml: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><circle cx="6" cy="7" r="2" stroke="${c}" stroke-width="1.5"/><circle cx="6" cy="17" r="2" stroke="${c}" stroke-width="1.5"/><circle cx="12" cy="12" r="2.2" stroke="${c}" stroke-width="1.5"/><circle cx="18.5" cy="8" r="2" stroke="${c}" stroke-width="1.5"/><circle cx="18.5" cy="16" r="2" stroke="${c}" stroke-width="1.5"/><path d="M7.8 8.2l2.6 2.3M7.8 15.8l2.6-2.3M14 11l2.8-2M14 13l2.8 2" stroke="${c}" stroke-width="1.3"/></svg>`,
    };
    return icons[key] || icons.network;
  }

  async function renderPacmanSkills(outEl, scrollDownFn) {
    const items =
      window.ResumeCommands && typeof window.ResumeCommands.skillsList === "function"
        ? window.ResumeCommands.skillsList()
        : [];
    const wrap = termEl("section", "term-pac");

    const cmdRow = termEl("div", "term-pac-cmd");
    cmdRow.innerHTML = `<span class="term-pac-arrow">➜</span> <span class="term-pac-sudo">sudo</span> pacman -S <span class="term-pac-flag">--needed</span> sudhan-skills`;
    const meta = termEl("div", "term-pac-meta");
    const list = termEl("div", "term-pac-list");
    const reduced = isReducedMotion();
    const totalBlocks = 20;

    const topSummary = items
      .slice(0, 3)
      .map((s) => `${s.name} (${s.pct}%)`)
      .join(", ");

    const footer = termEl("div", "term-pac-foot");
    footer.hidden = !reduced;
    const hookLine = termEl("div", "term-pac-hook", `(${items.length}/${items.length}) verifying skill levels & project readiness...`);
    const stageLine = termEl("div", "term-pac-stage");
    const stageHi = termEl("span", "term-pac-hi", `${items.length} tools synced`);
    stageLine.append(
      document.createTextNode(":: Post-transaction summary: "),
      stageHi,
      document.createTextNode(topSummary ? ` · Strongest in ${topSummary}` : "")
    );
    footer.append(hookLine, stageLine);

    wrap.append(cmdRow, meta, list, footer);
    outEl.append(wrap);
    if (typeof scrollDownFn === "function") scrollDownFn();

    const metaSteps = [
      () => termEl("div", "", "resolving skill dependencies..."),
      () => termEl("div", "", "looking for conflicting tools..."),
      () => {
        const lineEl = termEl("div", "term-pac-pkgline", `Packages (${items.length}) `);
        const mutedEl = termEl(
          "span",
          "term-pac-muted",
          items
            .slice(0, 6)
            .map((s) => s.pkg || s.name.toLowerCase().replace(/\s+/g, "-"))
            .join(" · ")
        );
        lineEl.appendChild(mutedEl);
        return lineEl;
      },
      () => termEl("div", "term-pac-stage", ":: Retrieving packages & benchmarking proficiency..."),
    ];

    if (reduced) {
      metaSteps.forEach((build) => meta.append(build()));
    } else {
      for (const build of metaSteps) {
        if (!outEl.isConnected) return;
        meta.append(build());
        if (typeof scrollDownFn === "function") scrollDownFn();
        await sleepMs(160);
      }
    }

    function createSkillRow(sk, startFilled) {
      const color = /^#[0-9a-fA-F]{6}$/.test(sk.color || "") ? sk.color : "#8fd47c";
      const row = termEl("div", "term-pac-row");
      const left = termEl("div", "term-pac-left");
      const logo = termEl("span", "term-pac-logo");
      logo.style.borderColor = `${color}55`;
      logo.style.background = `${color}18`;
      logo.innerHTML = getSkillLogoSvg(sk.icon, color);

      const titleCol = termEl("div", "term-pac-info");
      const nameEl = termEl("span", "term-pac-name", sk.name);
      const tierEl = termEl("span", "term-pac-tier", `${sk.tier || "Proficient"} · ${sk.cat || "Tech"}`);
      titleCol.append(nameEl, tierEl);
      left.append(logo, titleCol);

      const right = termEl("div", "term-pac-right");
      const barWrap = termEl("span", "term-pac-barbox");
      const barFill = termEl("span", "term-pac-bar");
      const barEmpty = termEl("span", "term-pac-empty");
      barWrap.append(document.createTextNode("["), barFill, barEmpty, document.createTextNode("]"));

      const pctEl = termEl("span", "term-pac-pct");
      const pctVal = Math.max(1, Math.min(100, Number(sk.pct) || 75));
      const targetFilled = Math.max(1, Math.round((pctVal / 100) * totalBlocks));
      const initFilled = startFilled ? targetFilled : 0;
      barFill.textContent = "#".repeat(initFilled);
      barEmpty.textContent = "-".repeat(totalBlocks - initFilled);
      pctEl.textContent = startFilled ? `${pctVal}%` : "0%";
      if (pctVal >= 85) pctEl.classList.add("is-top");

      right.append(barWrap, pctEl);
      row.append(left, right);
      return { row, barFill, barEmpty, pctEl, pctVal };
    }

    if (reduced || !items.length) {
      items.forEach((sk) => {
        const { row } = createSkillRow(sk, true);
        row.classList.add("is-done");
        list.append(row);
      });
      footer.hidden = false;
      if (typeof scrollDownFn === "function") scrollDownFn();
      return;
    }

    // Sequential one-by-one package download feel (~365ms per skill)
    const framesPerSkill = 6;
    for (let i = 0; i < items.length; i++) {
      if (!outEl.isConnected) return;
      const item = createSkillRow(items[i], false);
      item.row.classList.add("is-downloading");
      list.append(item.row);
      if (typeof scrollDownFn === "function") scrollDownFn();

      for (let f = 1; f <= framesPerSkill; f++) {
        if (!outEl.isConnected) return;
        const ratio = f / framesPerSkill;
        const curPct = Math.round(item.pctVal * ratio);
        const filled = Math.round((curPct / 100) * totalBlocks);
        item.barFill.textContent = "#".repeat(filled);
        item.barEmpty.textContent = "-".repeat(totalBlocks - filled);
        item.pctEl.textContent = `${curPct}%`;
        await sleepMs(50);
      }

      if (!outEl.isConnected) return;
      item.row.classList.remove("is-downloading");
      item.row.classList.add("is-done");
      if (i < items.length - 1) {
        await sleepMs(65);
      }
    }

    if (!outEl.isConnected) return;
    footer.hidden = false;
    if (typeof scrollDownFn === "function") scrollDownFn();
  }

  function playCloneIntroClip(win, durationMs = 3000) {
    if (isReducedMotion() || !win || !win.isConnected) {
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      const stage = termEl("div", "term-clip-stage");
      const video = document.createElement("video");
      video.className = "term-clip-video";
      video.src = "assets/clone-intro.mp4";
      video.muted = true;
      video.playsInline = true;
      video.autoplay = true;
      video.preload = "auto";
      video.setAttribute("muted", "");
      video.setAttribute("playsinline", "");
      video.setAttribute("aria-label", "Loading repository visual preview");

      const overlay = termEl("div", "term-clip-overlay");
      const badge = termEl("span", "term-clip-badge", "INITIALIZING ~/static-portfolio...");
      const skipBtn = termEl("button", "term-clip-skip", "Skip ›");
      skipBtn.type = "button";
      overlay.append(badge, skipBtn);
      stage.append(video, overlay);
      win.append(stage);

      let settled = false;
      let timerId = null;
      const finish = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timerId);
        stage.classList.add("is-leaving");
        try {
          video.pause();
        } catch (_err) {}
        setTimeout(() => {
          try {
            video.removeAttribute("src");
            video.load();
          } catch (_err) {}
          stage.remove();
          resolve();
        }, 200);
      };

      win._cancelIntroClip = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timerId);
        try {
          video.pause();
          video.removeAttribute("src");
        } catch (_err) {}
        stage.remove();
        resolve();
      };

      skipBtn.addEventListener("click", finish);
      video.addEventListener("ended", finish, { once: true });
      video.addEventListener("error", finish, { once: true });
      timerId = setTimeout(finish, durationMs);
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {});
      }
    });
  }

  function createTerminalSession(cwd, child) {
    const sessionCwd = cwd || PROFILE.promptDir;
    const win = termEl("section", `term-win${child ? " is-child" : ""}`);
    let dockPill = null;
    if (child) {
      const bar = termEl("div", "term-bar");
      const titleSpan = termEl("span", "term-bar-title");
      titleSpan.textContent = `${PROFILE.promptHost}: ${sessionCwd}`;
      const ctl = termEl(
        "div",
        "term-ctl",
        '<button type="button" class="term-ctl-btn term-min" aria-label="Minimize terminal" title="Minimize">–</button><button type="button" class="term-ctl-btn term-max" aria-label="Maximize or restore terminal" title="Toggle Maximize">▢</button><button type="button" class="term-ctl-btn term-x" aria-label="Close terminal" title="Close">✕</button>'
      );
      bar.append(titleSpan, ctl);
      win.append(bar);
    }
    const out = termEl("div", "term-out");
    const st = termEl("div", "term-st", '<span>◷</span><span>‹›</span><span class="ok">✓</span>');
    st.setAttribute("aria-hidden", "true");
    win.append(st, out);
    termWins.append(win);

    const hist = [];
    let hi = 0;
    let inp = null;
    let busy = false;

    const down = () => {
      out.scrollTop = out.scrollHeight;
    };

    const line = (text, cls) => {
      const div = termEl("div", cls || "");
      div.textContent = text || "\u00a0";
      out.append(div);
      return div;
    };

    const status = (ok) => {
      lastCommandSuccess = ok;
      const badge = st.lastChild;
      badge.textContent = ok ? "✓" : "✗";
      badge.className = ok ? "ok" : "bad";
    };

    function prompt({ skipFocus = false } = {}) {
      if (inp && inp.id === "terminal-input") {
        inp.removeAttribute("id");
      }
      const pl = termEl("div", "term-pl");
      const l1 = termEl("div", "term-l1");
      const uh = termEl("span", "term-uh");
      uh.textContent = `${PROFILE.promptHost}:`;
      const segDir = termEl("span", "term-seg b");
      segDir.textContent = sessionCwd;
      const segBranch = termEl("span", "term-seg y", BRANCH_SVG);
      const branchText = document.createElement("span");
      branchText.textContent = PROFILE.promptBranch;
      segBranch.append(branchText);
      l1.append(uh, segDir, segBranch);

      const l2 = termEl("div", "term-l2");
      const prefix = termEl("span", `term-prefix${isSudoPinMode ? " is-sudo-pwd" : ""}`);
      prefix.textContent = isSudoPinMode ? "pwd:" : "$";
      const nextInput = document.createElement("input");
      nextInput.type = isSudoPinMode ? "password" : "text";
      nextInput.setAttribute("aria-label", isSudoPinMode ? "6-digit sudo PIN" : "Terminal command");
      nextInput.setAttribute("autocomplete", "off");
      nextInput.setAttribute("autocorrect", "off");
      nextInput.setAttribute("autocapitalize", "off");
      nextInput.spellcheck = false;
      nextInput.setAttribute("enterkeyhint", "go");
      if (isSudoPinMode) {
        nextInput.maxLength = 6;
        nextInput.setAttribute("inputmode", "numeric");
      }

      l2.append(prefix, nextInput);
      pl.append(l1, l2);
      out.append(pl);
      inp = nextInput;
      if (activeSession === api) {
        syncActiveInputId(inp);
      }
      down();

      inp.addEventListener("input", () => {
        if (isSudoPinMode) {
          inp.value = inp.value.replace(/\D/g, "").slice(0, 6);
        }
      });
      inp.addEventListener("keydown", onKey);
      if (!skipFocus && !isCoarsePointer() && activeSession === api && canFocusTerminal()) {
        inp.focus({ preventScroll: true });
      }
    }

    async function submitPin(rawPin) {
      if (busy || !inp || isVerifyingPin) return;
      busy = true;
      const pin = String(rawPin || "").trim();
      inp.value = "•".repeat(pin.length);
      inp.readOnly = true;
      inp.removeEventListener("keydown", onKey);

      if (!/^\d{6}$/.test(pin)) {
        line("sudo: please enter a 6-digit numeric PIN (or Ctrl+C to cancel).", "cmd-output term-err");
        status(false);
        busy = false;
        prompt();
        down();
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
          line(
            "sudo: Admin login requires the local Node backend (`node server.js` at http://127.0.0.1:4173). Static hosting has no backend server.",
            "cmd-output term-err"
          );
          isSudoPinMode = false;
          status(false);
          return;
        }

        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok) {
          out.append(createAdminLaunchOutput());
          isSudoPinMode = false;
          status(true);
          const popup = window.open("/admin", "_blank", "noopener");
          if (!popup) {
            window.location.href = "/admin";
          }
          return;
        }

        line(data.message || "Sorry, try again.", "cmd-output term-err");
        status(false);
        if (res.status === 429) {
          isSudoPinMode = false;
        }
      } catch (_err) {
        line(
          "sudo: backend auth server unavailable. Start `node server.js` to unlock admin.",
          "cmd-output term-err"
        );
        isSudoPinMode = false;
        status(false);
      } finally {
        isVerifyingPin = false;
        busy = false;
        prompt();
        down();
      }
    }

    function cancelPin() {
      if (!isSudoPinMode || !inp) return;
      isSudoPinMode = false;
      isVerifyingPin = false;
      inp.type = "text";
      inp.value = `${"•".repeat(inp.value.length)}^C`;
      inp.readOnly = true;
      inp.removeEventListener("keydown", onKey);
      status(false);
      prompt();
      down();
    }

    function onKey(e) {
      if (isVerifyingPin) {
        e.preventDefault();
        return;
      }

      if (e.key === "Enter") {
        e.preventDefault();
        if (isSudoPinMode) {
          submitPin(inp.value);
        } else {
          api.exec(inp.value);
        }
        return;
      }

      if (e.ctrlKey && (e.key === "l" || e.key === "L")) {
        e.preventDefault();
        if (!isSudoPinMode) {
          out.replaceChildren();
          status(true);
          prompt();
        }
        return;
      }

      if (e.ctrlKey && (e.key === "c" || e.key === "C")) {
        e.preventDefault();
        if (isSudoPinMode) {
          cancelPin();
          return;
        }
        inp.value = `${inp.value}^C`;
        inp.readOnly = true;
        inp.removeEventListener("keydown", onKey);
        status(false);
        prompt();
        down();
        return;
      }

      if (isSudoPinMode) return;

      if (e.key === "ArrowUp") {
        e.preventDefault();
        if (hi > 0) inp.value = hist[--hi];
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        if (hi < hist.length - 1) inp.value = hist[++hi];
        else {
          hi = hist.length;
          inp.value = "";
        }
      } else if (e.key === "Tab") {
        e.preventDefault();
        const v = inp.value.trim().toLowerCase();
        if (!v) return;
        const allNames = Array.from(
          new Set([
            ...(window.ResumeCommands ? window.ResumeCommands.names() : []),
            ...WORKSTATION_COMMANDS,
          ])
        );
        const matches = allNames.filter((n) => n.startsWith(v));
        if (matches.length === 1) {
          inp.value = matches[0];
        } else if (matches.length > 1) {
          line(matches.join("   "), "term-dim");
          down();
        }
      }
    }

    async function handleBuiltinOrCustom(rawCmd) {
      const trimmed = rawCmd.trim();
      const lower = trimmed.toLowerCase();

      if (lower === "execute") {
        track("command", "execute");
        out.append(createExecuteOutput());
        setTimeout(() => {
          navigateToPortfolioSmooth();
        }, 220);
        return { handled: true, ok: true };
      }

      if (/^sudo\s*-\s*sudarshnachand$/i.test(trimmed)) {
        track("command", "Sudo - Sudarshnachand");
        const host = window.location.hostname || "";
        if (host.endsWith(".github.io") || window.location.protocol === "file:") {
          line(
            "sudo: Admin Dashboard & 6-digit PIN auth require running `node server.js` locally (http://127.0.0.1:4173). Static GitHub Pages has no server backend.",
            "cmd-output term-err"
          );
          return { handled: true, ok: false };
        }
        line("[sudo] authentication for Sudarshnachand (6-digit PIN required)", "cmd-output sudo-info");
        isSudoPinMode = true;
        return { handled: true, ok: true };
      }

      if (lower === "uname -a" || lower === "uname") {
        track("command", lower);
        line(lower === "uname" ? "Linux" : PROFILE.uname);
        return { handled: true, ok: true };
      }

      if (lower === "dashboard") {
        track("command", "dashboard");
        line("Opening Linux Smart Device Dashboard...");
        openDashboard("all");
        return { handled: true, ok: true };
      }

      if (lower === "home") {
        track("command", "home");
        line("Switching to customizable Home Desktop...");
        showHomeDesktopCommand();
        return { handled: true, ok: true };
      }

      if (lower === "wallpaper") {
        track("command", "wallpaper");
        line("Opening Adaptive Cross-Device Wallpaper Manager...");
        if (window.WallpaperManager) {
          window.WallpaperManager.open({ initialDestination: "both" });
        }
        return { handled: true, ok: true };
      }

      if (lower === "lock") {
        track("command", "lock");
        line("Locking Linux workstation session...");
        if (window.LockScreenManager) {
          window.LockScreenManager.lock();
        }
        return { handled: true, ok: true };
      }

      if (lower === "battery") {
        track("command", "battery");
        const b = window.BatteryMonitor ? window.BatteryMonitor.getState() : null;
        line(
          b
            ? `Battery : ${b.available ? `${b.levelPct}%` : "Unavailable"} | ${b.statusLabel} (${b.sourceLabel})`
            : "Battery monitor module unavailable."
        );
        return { handled: true, ok: true };
      }

      if (lower === "network") {
        track("command", "network");
        const n = window.NetworkMonitor ? window.NetworkMonitor.getState() : null;
        if (n) {
          const eff = n.info.effectiveType ? n.info.effectiveType.toUpperCase() : "Unavailable";
          line(
            `Network : ${n.info.online ? "Online" : "Offline"} | Effective: ${eff} | Est. Speed: ↓ ${n.panel.downText} / ↑ ${n.panel.upText} (${n.panel.sourceText})`
          );
        } else {
          line("Network monitor module unavailable.");
        }
        return { handled: true, ok: true };
      }

      if (/^theme\s+(dark|light)$/i.test(trimmed)) {
        const nextTheme = trimmed.split(/\s+/)[1].toLowerCase();
        if (window.DashPrefs) {
          window.DashPrefs.update({ theme: nextTheme });
        }
        line(`Theme set to "${nextTheme}" (saved to LocalStorage).`);
        return { handled: true, ok: true };
      }

      if (lower === "exit") {
        track("command", "exit");
        setTimeout(() => minimizeOrCloseTerminal(true), 0);
        return { handled: true, ok: true };
      }

      return { handled: false };
    }

    const api = {
      win,
      out,
      cancelPin,
      focus() {
        activeSession = api;
        syncActiveInputId(inp);
        if (!isCoarsePointer() && inp && canFocusTerminal()) {
          inp.focus({ preventScroll: true });
        }
      },
      refreshPromptMeta() {
        const dirSeg = win.querySelector(".term-l1:last-child .term-seg.b");
        const uhEl = win.querySelector(".term-l1:last-child .term-uh");
        const brEl = win.querySelector(".term-l1:last-child .term-seg.y span");
        if (uhEl) uhEl.textContent = `${PROFILE.promptHost}:`;
        if (dirSeg && !child) dirSeg.textContent = PROFILE.promptDir;
        if (brEl) brEl.textContent = PROFILE.promptBranch;
      },
      async exec(rawCmd) {
        if (busy || !inp) return;
        busy = true;
        const cmd = String(rawCmd ?? "");
        inp.value = cmd;
        inp.readOnly = true;
        inp.removeEventListener("keydown", onKey);

        const trimmed = cmd.trim();
        if (trimmed) {
          if (typeof window.dismiss === "function") window.dismiss();
          hist.push(cmd);
          hi = hist.length;
        }

        if (!trimmed) {
          status(true);
          busy = false;
          prompt();
          down();
          return;
        }

        let ok = true;
        const special = await handleBuiltinOrCustom(trimmed);
        if (special.handled) {
          ok = special.ok;
          status(ok);
          busy = false;
          prompt();
          down();
          return;
        }

        const r = window.ResumeCommands ? window.ResumeCommands.run(cmd) : { notFound: true, lines: [] };
        if (r.clear) {
          out.replaceChildren();
          status(true);
          busy = false;
          prompt();
          down();
          return;
        }

        if (r.notFound) {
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
            line(customMatch.output, "cmd-output custom-cmd-card");
            status(true);
            busy = false;
            prompt();
            down();
            return;
          }
        }

        const bad = Boolean(r.notFound) || /^(command not found|fatal:)/.test(r.lines[0] || "");
        track("command", trimmed.split(/\s+/)[0]);

        if (r.clone) {
          for (const l of r.lines) {
            if (!win.isConnected) return;
            line(l, "term-dim");
            down();
            await sleepMs(260);
          }
          if (!win.isConnected) return;
          const childSession = createTerminalSession(r.cwd, true);
          status(true);
          busy = false;
          prompt({ skipFocus: true });
          activeSession = childSession;
          await playCloneIntroClip(childSession.win, 3000);
          if (!childSession.win.isConnected) return;
          await childSession.exec("sudhanfetch");
          if (!childSession.win.isConnected) return;
          await childSession.exec("skills");
          return;
        }

        r.lines.forEach((l) => line(l, l.startsWith("──") ? "term-head" : bad ? "term-err" : ""));
        if (r.download) {
          out.append(createResumeDownloadNode(r.download));
        }
        if (r.card) {
          renderFetchCard(out, r.ascii);
        }
        if (r.skillsCard) {
          await renderPacmanSkills(out, down);
        }

        status(!bad);
        busy = false;
        prompt();
        down();
      },
    };

    win.addEventListener("pointerdown", () => {
      activeSession = api;
      syncActiveInputId(inp);
    });

    if (child) {
      const syncChildDock = () => {
        if (!termDock) return;
        termDock.hidden = termDock.children.length === 0;
      };
      const restoreChild = () => {
        win.classList.remove("is-minimized");
        if (dockPill) {
          dockPill.remove();
          dockPill = null;
        }
        syncChildDock();
        activeSession = api;
        api.focus();
      };
      const minChildBtn = win.querySelector(".term-min");
      if (minChildBtn) {
        minChildBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (typeof win._cancelIntroClip === "function") win._cancelIntroClip();
          win.classList.add("is-minimized");
          if (termDock && !dockPill) {
            dockPill = termEl("button", "term-dock-pill");
            dockPill.type = "button";
            dockPill.textContent = `>_ ${sessionCwd}  ▲`;
            dockPill.addEventListener("click", restoreChild);
            termDock.append(dockPill);
            syncChildDock();
          }
          if (mainSession) {
            activeSession = mainSession;
            mainSession.focus();
          }
        });
      }
      const maxChildBtn = win.querySelector(".term-max");
      if (maxChildBtn) {
        maxChildBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          const maximized = win.classList.toggle("is-maximized");
          maxChildBtn.setAttribute("aria-pressed", String(maximized));
          maxChildBtn.textContent = maximized ? "❐" : "▢";
          maxChildBtn.title = maximized ? "Restore" : "Maximize";
          api.focus();
        });
      }
      const closeChildBtn = win.querySelector(".term-x");
      if (closeChildBtn) {
        closeChildBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (typeof win._cancelIntroClip === "function") win._cancelIntroClip();
          if (dockPill) {
            dockPill.remove();
            dockPill = null;
            syncChildDock();
          }
          if (isSudoPinMode) isSudoPinMode = false;
          win.remove();
          if (mainSession) {
            activeSession = mainSession;
            mainSession.focus();
          }
        });
      }
    }

    out.addEventListener("click", () => {
      const selection = window.getSelection();
      if (selection && selection.toString().length > 0) return;
      api.focus();
    });

    activeSession = api;
    prompt();
    return api;
  }

  function initDemoTerminal() {
    if (!termWins || !termChips) return;
    mainSession = createTerminalSession(PROFILE.promptDir, false);
    const hint = termEl("div", "term-dim", "Type  git clone portfolio  or tap a command below.");
    mainSession.out.prepend(hint);

    termChips.innerHTML = "";
    DEMO_CHIPS.forEach((cmd, idx) => {
      const btn = termEl("button", idx === 0 ? "hot" : "");
      btn.type = "button";
      btn.textContent = cmd;
      btn.addEventListener("click", () => {
        if (activeSession) activeSession.exec(cmd);
      });
      termChips.append(btn);
    });
  }

  function resetTerminalSession() {
    isSudoPinMode = false;
    isVerifyingPin = false;
    isTerminalMinimized = false;
    lastCommandSuccess = true;
    if (termWins) {
      termWins.querySelectorAll(".term-win").forEach((w) => {
        if (typeof w._cancelIntroClip === "function") w._cancelIntroClip();
      });
      termWins.innerHTML = "";
    }
    if (termDock) {
      termDock.innerHTML = "";
      termDock.hidden = true;
    }
    mainSession = null;
    activeSession = null;
    initDemoTerminal();
  }

  initDemoTerminal();

  function applyTerminalConfig(cfg) {
    if (!cfg || typeof cfg !== "object") return;

    if (cfg.terminal && typeof cfg.terminal === "object") {
      const t = cfg.terminal;
      if (t.name) PROFILE.name = t.name;
      if (t.dob) PROFILE.dob = t.dob;
      if (t.uname) PROFILE.uname = t.uname;
      if (t.promptHost) PROFILE.promptHost = t.promptHost;
      if (t.promptDir) PROFILE.promptDir = t.promptDir;
      if (t.promptBranch) PROFILE.promptBranch = t.promptBranch;
      if (Array.isArray(t.customCommands)) PROFILE.customCommands = t.customCommands;
    }

    if (Array.isArray(cfg.customPages)) {
      SITE_CUSTOM_PAGES = cfg.customPages;
    }

    if (cfg.appData && typeof cfg.appData === "object") {
      const ad = cfg.appData;
      if (ad.portfolioUrl) EXECUTE_TARGET_URL = ad.portfolioUrl;
      if (ad.githubUrl) HOME_APPS.github.followUrl = ad.githubUrl;
      if (ad.githubHandle) HOME_APPS.github.title = `GitHub · ${ad.githubHandle}`;
      if (ad.instagramUrl) {
        HOME_APPS.instagram.showLink = ad.instagramUrl;
        HOME_APPS.instagram.followUrl = ad.instagramUrl;
      }
      if (ad.instagramHandle) HOME_APPS.instagram.title = `Instagram · ${ad.instagramHandle}`;
      if (ad.snapchatUrl) HOME_APPS.snapchat.followUrl = ad.snapchatUrl;
      if (ad.snapchatHandle) HOME_APPS.snapchat.title = `Snapchat · ${ad.snapchatHandle}`;
      if (ad.email) {
        currentEmailAddress = ad.email;
        const addrEl = emailToast && emailToast.querySelector(".email-toast-addr");
        const gmailBtn = emailToast && emailToast.querySelector(".email-toast-btn-primary");
        if (addrEl) {
          addrEl.href = `mailto:${ad.email}`;
          addrEl.textContent = ad.email;
        }
        if (gmailBtn) {
          gmailBtn.href = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(ad.email)}`;
        }
      }
    }

    if (window.ResumeCommands && typeof window.ResumeCommands.configure === "function") {
      window.ResumeCommands.configure(cfg.terminalData, cfg.appData);
    }

    if (cfg.terminalData && cfg.terminalData.fullName) {
      PROFILE.name = cfg.terminalData.fullName.toUpperCase();
    }

    if (mainSession) mainSession.refreshPromptMeta();

    const ui = cfg.uiConfig && typeof cfg.uiConfig === "object" ? cfg.uiConfig : {};
    const fullTitle = ui.windowTitle || `${PROFILE.promptHost}: ${PROFILE.promptDir}`;
    if (windowTitleEl) windowTitleEl.textContent = fullTitle;
    document.title = fullTitle;

    const lsWelcome = document.querySelector(".lockscreen-welcome");
    const lsBtn = document.getElementById("lockscreen-login-btn");
    const lsTopLabel = document.querySelector("#lockscreen-top-ext-btn span");
    if (lsWelcome && ui.lockWelcome) lsWelcome.textContent = ui.lockWelcome;
    if (lsBtn && ui.lockButtonText) lsBtn.textContent = ui.lockButtonText;
    if (lsTopLabel && ui.lockTopLabel) lsTopLabel.textContent = ui.lockTopLabel;

    if (activitiesBtn && typeof ui.showActivitiesBtn === "boolean") {
      activitiesBtn.hidden = !ui.showActivitiesBtn;
    }

    if (window.DashPrefs && typeof window.DashPrefs.applyAdminConfig === "function") {
      window.DashPrefs.applyAdminConfig(cfg);
    }
    if (window.DeviceDashboard && typeof window.DeviceDashboard.applyUiConfig === "function") {
      window.DeviceDashboard.applyUiConfig(cfg.uiConfig);
    }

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
