((global) => {
  "use strict";

  const LONG_PRESS_MS = 400;
  const SHAKE_DELTA_THRESHOLD = 18;
  const SHAKE_WINDOW_MS = 900;
  const SHAKE_COOLDOWN_MS = 1400;

  let stageEl = null;
  let canvasEl = null;
  let gridOverlayEl = null;
  let shortcutsHostEl = null;
  let editBarEl = null;
  let statusBannerEl = null;
  let openHandler = null;
  let addShortcutHandler = null;

  let editMode = false;
  let suppressClickUntil = 0;
  let bannerTimer = null;

  // Multi-touch Pinch tracking
  const activePointers = new Map();
  let pinchStartDist = 0;
  let pinchDidTrigger = false;
  let pinchResetTimer = null;
  let wheelPinchAccum = 0;
  let touchPinchStartDist = 0;
  let touchPinchTriggered = false;

  // Shake tracking
  let motionStatus = "checking"; // "listening" | "permission-needed" | "unsupported" | "denied"
  let lastAccel = null;
  let shakePeaks = [];
  let lastShakeAt = 0;
  let motionBound = false;
  const motionListeners = new Set();

  // Drag state
  let dragState = null;

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function showStatusToast(message) {
    if (!statusBannerEl) return;
    statusBannerEl.textContent = message;
    statusBannerEl.hidden = false;
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => {
      statusBannerEl.hidden = true;
    }, 3200);
  }

  function getCanvasScale() {
    if (!canvasEl) return { sx: 1, sy: 1 };
    const rect = canvasEl.getBoundingClientRect();
    const ow = canvasEl.offsetWidth || rect.width || 1;
    const oh = canvasEl.offsetHeight || rect.height || 1;
    return {
      sx: rect.width > 0 ? rect.width / ow : 1,
      sy: rect.height > 0 ? rect.height / oh : 1,
    };
  }

  function computeGridMetrics(shortcuts) {
    const w = canvasEl ? canvasEl.clientWidth : 800;
    const h = canvasEl ? canvasEl.clientHeight : 600;
    const prefs = global.DashPrefs.get();
    const isSmall = window.innerWidth <= 760;
    const tileW = isSmall ? 74 : 80;
    const stepX = isSmall ? 80 : 102;
    const stepY = isSmall ? 90 : 100;
    const padX = isSmall ? 8 : 14;
    const padY = isSmall ? 8 : 12;

    const availW = Math.max(stepX * 2, (w || 320) - padX * 2);
    const availH = Math.max(stepY * 2, (h || 400) - padY * 2);

    const autoCols = clamp(Math.floor(availW / stepX), 3, 9);
    const cols = prefs.gridCols > 0 ? clamp(prefs.gridCols, 2, 10) : autoCols;
    const effectiveStepX = Math.max(tileW + 2, Math.floor(availW / cols));

    const maxCell = shortcuts.reduce(
      (max, item, idx) => Math.max(max, Number.isInteger(item.gridCell) ? item.gridCell : idx),
      Math.max(0, shortcuts.length - 1)
    );
    const minRows = Math.max(4, Math.floor(availH / stepY));
    const rows = Math.max(minRows, Math.ceil((maxCell + 1) / cols));

    return {
      cols,
      rows,
      tileW,
      stepX: effectiveStepX,
      stepY,
      padX,
      padY,
      availW,
      availH,
      totalCells: cols * rows,
      canvasW: Math.max(availW + padX * 2, cols * effectiveStepX + padX * 2),
      canvasH: Math.max(availH + padY * 2, rows * stepY + padY * 2),
    };
  }

  function getCellCoords(cellIndex, metrics) {
    const col = cellIndex % metrics.cols;
    const row = Math.floor(cellIndex / metrics.cols);
    const tileW = metrics.tileW || 80;
    return {
      col,
      row,
      x: metrics.padX + col * metrics.stepX + Math.max(0, Math.round((metrics.stepX - tileW) / 2)),
      y: metrics.padY + row * metrics.stepY,
    };
  }

  function getFreeCoords(item, metrics) {
    const usableW = Math.max(80, metrics.availW - 84);
    const usableH = Math.max(84, metrics.availH - 90);
    return {
      x: metrics.padX + clamp(item.freeX || 0, 0, 100) * 0.01 * usableW,
      y: metrics.padY + clamp(item.freeY || 0, 0, 100) * 0.01 * usableH,
      usableW,
      usableH,
    };
  }

  function createIconVisual(item) {
    const iconWrap = document.createElement("span");
    iconWrap.className = `desktop-shortcut-icon ${item.tileClass || ""}`.trim();
    iconWrap.setAttribute("aria-hidden", "true");

    if (item.iconType === "svg-terminal") {
      iconWrap.innerHTML = [
        '<svg viewBox="0 0 48 48" width="46" height="46" fill="none">',
        '<rect x="4" y="8" width="40" height="32" rx="6" fill="#1f2430" stroke="#4585d6" stroke-width="2" />',
        '<path d="M13 19L20 24L13 29" stroke="#7ee787" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />',
        '<path d="M23 29.5H33" stroke="#e5c07b" stroke-width="2.6" stroke-linecap="round" />',
        "</svg>",
      ].join("");
    } else if (item.iconType === "img" && item.iconSrc) {
      const img = document.createElement("img");
      img.src = item.iconSrc;
      img.alt = "";
      img.className = "desktop-app-img";
      img.loading = "lazy";
      img.draggable = false;
      iconWrap.appendChild(img);
    } else {
      iconWrap.className = "desktop-shortcut-icon is-tile-rounded is-tile-custom";
      iconWrap.style.background = item.iconColor || "#16a34a";
      const badge = document.createElement("span");
      badge.className = "desktop-custom-glyph";
      badge.textContent = item.iconBadge || item.label.slice(0, 2).toUpperCase();
      iconWrap.appendChild(badge);
    }
    return iconWrap;
  }

  function renderGridCells(metrics, occupiedSet, highlightCell = -1) {
    if (!gridOverlayEl) return;
    gridOverlayEl.innerHTML = "";
    const prefs = global.DashPrefs.get();
    if (!editMode || prefs.layoutMode !== "grid") {
      gridOverlayEl.hidden = true;
      return;
    }

    gridOverlayEl.hidden = false;
    for (let i = 0; i < metrics.totalCells; i++) {
      const coords = getCellCoords(i, metrics);
      const cellEl = document.createElement("div");
      cellEl.className = "desktop-grid-cell";
      if (!occupiedSet.has(i)) {
        cellEl.classList.add("is-empty");
        cellEl.dataset.emptyCell = String(i);
      }
      if (i === highlightCell) {
        cellEl.classList.add("is-drop-target");
      }
      cellEl.style.left = `${coords.x}px`;
      cellEl.style.top = `${coords.y}px`;
      gridOverlayEl.appendChild(cellEl);
    }
  }

  function getEmptyCellsInfo() {
    const prefs = global.DashPrefs.get();
    if (prefs.layoutMode !== "grid") {
      return { emptyCells: [], maxCell: prefs.shortcuts.length - 1 };
    }
    const occupied = new Set();
    let maxCell = -1;
    prefs.shortcuts.forEach((item, idx) => {
      const cell = Number.isInteger(item.gridCell) ? item.gridCell : idx;
      occupied.add(cell);
      if (cell > maxCell) maxCell = cell;
    });
    const emptyCells = [];
    for (let i = 0; i <= maxCell; i++) {
      if (!occupied.has(i)) emptyCells.push(i);
    }
    return { emptyCells, maxCell };
  }

  function render(options = {}) {
    if (!shortcutsHostEl || !canvasEl) return;

    const prefs = global.DashPrefs.get();
    const shortcuts = prefs.shortcuts;
    const metrics = computeGridMetrics(shortcuts);
    const maxOccupiedRow = shortcuts.reduce(
      (maxR, s, idx) => Math.max(maxR, Math.floor((Number.isInteger(s.gridCell) ? s.gridCell : idx) / metrics.cols)),
      0
    );
    const compactGridH = (maxOccupiedRow + 1) * metrics.stepY + metrics.padY * 2;
    shortcutsHostEl.style.minHeight = editMode
      ? `${Math.max(metrics.canvasH, 320)}px`
      : prefs.layoutMode === "freeform"
      ? `${Math.max(metrics.canvasH, 320)}px`
      : `${Math.max(compactGridH, 120)}px`;
    if (gridOverlayEl) {
      gridOverlayEl.style.minHeight = `${Math.max(metrics.canvasH, 320)}px`;
    }

    const occupied = new Set();
    shortcuts.forEach((s, idx) => {
      occupied.add(Number.isInteger(s.gridCell) ? s.gridCell : idx);
    });
    renderGridCells(metrics, occupied, options.highlightCell ?? -1);

    shortcutsHostEl.innerHTML = "";
    shortcuts.forEach((item, idx) => {
      const isLink = item.actionType === "url";
      const el = document.createElement(isLink ? "a" : "button");
      el.className = "desktop-shortcut";
      el.dataset.shortcutId = item.id;

      if (item.id === "builtin-terminal") el.id = "desktop-terminal-launch";
      else if (item.id === "builtin-linkedin") el.id = "desktop-linkedin-launch";
      else if (item.id === "builtin-facebook") el.id = "desktop-facebook-launch";
      else if (item.id === "builtin-github") el.id = "desktop-github-launch";
      else if (item.id === "builtin-email") el.id = "desktop-email-launch";
      else if (item.id === "builtin-instagram") el.id = "desktop-instagram-launch";
      else if (item.id === "builtin-snapchat") el.id = "desktop-snapchat-launch";
      else if (item.id === "builtin-x") el.id = "desktop-x-launch";
      else if (item.id === "builtin-wallpaper") el.id = "desktop-wallpaper-launch";
      else if (item.id === "builtin-skills") el.id = "desktop-skills-launch";
      else if (item.id === "builtin-portfolio") el.id = "desktop-portfolio-launch";

      el.draggable = false;
      el.addEventListener("dragstart", (e) => e.preventDefault());

      if (isLink) {
        el.href = item.actionTarget;
        el.target = "_blank";
        el.rel = "noopener noreferrer";
      } else {
        el.type = "button";
      }
      el.title = item.label;

      const cellIdx = Number.isInteger(item.gridCell) ? item.gridCell : idx;
      const pos =
        prefs.layoutMode === "freeform"
          ? getFreeCoords(item, metrics)
          : getCellCoords(cellIdx, metrics);

      el.style.left = `${Math.round(pos.x)}px`;
      el.style.top = `${Math.round(pos.y)}px`;

      const iconWrap = createIconVisual(item);
      const labelSpan = document.createElement("span");
      labelSpan.className = "desktop-shortcut-label";
      labelSpan.textContent = item.label;

      el.append(iconWrap, labelSpan);

      if (item.removable !== false) {
        const rmBtn = document.createElement("button");
        rmBtn.type = "button";
        rmBtn.className = "shortcut-remove-btn";
        rmBtn.setAttribute("aria-label", `Remove ${item.label}`);
        rmBtn.textContent = "×";
        rmBtn.addEventListener("pointerdown", (e) => e.stopPropagation());
        rmBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          removeShortcut(item.id);
        });
        el.appendChild(rmBtn);
      }

      attachShortcutPointerHandlers(el, item);
      el.addEventListener("click", (e) => {
        if (editMode || Date.now() < suppressClickUntil) {
          e.preventDefault();
          return;
        }
        if (typeof openHandler === "function") {
          const handled = openHandler(item, el, e);
          if (handled === true) {
            e.preventDefault();
          }
        }
      });

      shortcutsHostEl.appendChild(el);
    });

    updateEditBar();
  }

  function updateEditBar() {
    if (!stageEl || !editBarEl) return;
    stageEl.classList.toggle("is-edit-mode", editMode);
    editBarEl.hidden = !editMode;
    if (!editMode) return;

    const prefs = global.DashPrefs.get();
    const gridBtn = editBarEl.querySelector('[data-layout-mode="grid"]');
    const freeBtn = editBarEl.querySelector('[data-layout-mode="freeform"]');
    if (gridBtn) gridBtn.classList.toggle("is-active", prefs.layoutMode === "grid");
    if (freeBtn) freeBtn.classList.toggle("is-active", prefs.layoutMode === "freeform");

    const motionBtn = editBarEl.querySelector("#edit-motion-perm-btn");
    if (motionBtn) {
      motionBtn.hidden = motionStatus !== "permission-needed";
    }
  }

  function setEditMode(next) {
    const target = Boolean(next);
    if (editMode === target) return;
    editMode = target;
    if (!editMode) suppressClickUntil = 0;
    if (canvasEl) {
      canvasEl.style.removeProperty("--pinch-scale");
    }
    render();
    showStatusToast(
      editMode
        ? "Edit Mode enabled — drag icons to customize, or shake to tidy empty cells."
        : "Layout saved to LocalStorage."
    );
  }

  function attachShortcutPointerHandlers(el, item) {
    let pressTimer = null;
    let startX = 0;
    let startY = 0;
    let activePid = null;

    el.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || e.target.closest(".shortcut-remove-btn")) return;
      if (activePointers.size >= 1) return; // multi-finger pinch in progress

      activePid = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;

      if (!editMode) {
        el.classList.add("is-long-pressing");
        pressTimer = setTimeout(() => {
          pressTimer = null;
          el.classList.remove("is-long-pressing");
          if (global.navigator && typeof global.navigator.vibrate === "function") {
            try {
              global.navigator.vibrate(18);
            } catch (_err) {}
          }
          setEditMode(true);
          suppressClickUntil = Date.now() + 450;
          const freshEl = shortcutsHostEl.querySelector(`[data-shortcut-id="${item.id}"]`);
          if (freshEl) {
            beginDrag(freshEl, item, activePid, startX, startY);
          }
        }, LONG_PRESS_MS);
      } else {
        el.classList.add("is-long-pressing");
      }
    });

    el.addEventListener("pointermove", (e) => {
      if (activePid !== e.pointerId || activePointers.size >= 2) {
        clearTimeout(pressTimer);
        pressTimer = null;
        el.classList.remove("is-long-pressing");
        return;
      }

      const dist = Math.hypot(e.clientX - startX, e.clientY - startY);
      if (pressTimer && dist > 9) {
        clearTimeout(pressTimer);
        pressTimer = null;
        el.classList.remove("is-long-pressing");
      }

      if (editMode && !dragState && dist > 6) {
        el.classList.remove("is-long-pressing");
        beginDrag(el, item, e.pointerId, startX, startY);
      }

      if (dragState && dragState.pointerId === e.pointerId) {
        updateDrag(e.clientX, e.clientY);
      }
    });

    const cancelOrEnd = (e) => {
      if (pressTimer) {
        clearTimeout(pressTimer);
        pressTimer = null;
      }
      el.classList.remove("is-long-pressing");
      if (dragState && dragState.pointerId === e.pointerId) {
        finishDrag(e.clientX, e.clientY);
      }
      activePid = null;
    };

    el.addEventListener("pointerup", cancelOrEnd);
    el.addEventListener("pointercancel", cancelOrEnd);
  }

  function beginDrag(el, item, pointerId, originX, originY) {
    const prefs = global.DashPrefs.get();
    const metrics = computeGridMetrics(prefs.shortcuts);
    const scale = getCanvasScale();
    const startLeft = parseFloat(el.style.left) || 0;
    const startTop = parseFloat(el.style.top) || 0;

    try {
      el.setPointerCapture(pointerId);
    } catch (_err) {}
    el.classList.add("is-dragging");

    dragState = {
      id: item.id,
      el,
      pointerId,
      originX,
      originY,
      startLeft,
      startTop,
      scaleX: scale.sx,
      scaleY: scale.sy,
      lastDx: 0,
      lastDy: 0,
      layoutMode: prefs.layoutMode,
      metrics,
      hoverCell: Number.isInteger(item.gridCell) ? item.gridCell : 0,
    };
  }

  function updateDrag(clientX, clientY) {
    if (!dragState) return;
    const dx = (clientX - dragState.originX) / (dragState.scaleX || 1);
    const dy = (clientY - dragState.originY) / (dragState.scaleY || 1);
    dragState.lastDx = dx;
    dragState.lastDy = dy;
    dragState.el.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(1.06)`;

    if (dragState.layoutMode === "grid") {
      const m = dragState.metrics;
      const centerX = dragState.startLeft + dx + 40;
      const centerY = dragState.startTop + dy + 44;
      const col = clamp(Math.floor((centerX - m.padX) / m.stepX), 0, m.cols - 1);
      const row = clamp(Math.floor((centerY - m.padY) / m.stepY), 0, m.rows - 1);
      const nextCell = row * m.cols + col;
      if (nextCell !== dragState.hoverCell) {
        dragState.hoverCell = nextCell;
        if (gridOverlayEl) {
          for (const cellEl of gridOverlayEl.children) {
            cellEl.classList.remove("is-drop-target");
          }
          if (gridOverlayEl.children[nextCell]) {
            gridOverlayEl.children[nextCell].classList.add("is-drop-target");
          }
        }
      }
    }
  }

  function finishDrag(clientX, clientY) {
    if (!dragState) return;
    const d = dragState;
    dragState = null;
    suppressClickUntil = Date.now() + 260;

    try {
      d.el.releasePointerCapture(d.pointerId);
    } catch (_err) {}
    d.el.classList.remove("is-dragging");
    d.el.style.transform = "";

    const dx = (clientX - d.originX) / (d.scaleX || 1);
    const dy = (clientY - d.originY) / (d.scaleY || 1);
    const m = d.metrics;

    if (d.layoutMode === "freeform") {
      const usableW = Math.max(80, m.availW - 84);
      const usableH = Math.max(84, m.availH - 90);
      const nextPxX = clamp(d.startLeft + dx, m.padX, m.padX + usableW);
      const nextPxY = clamp(d.startTop + dy, m.padY, m.padY + usableH);
      const freeX = Number((((nextPxX - m.padX) / usableW) * 100).toFixed(2));
      const freeY = Number((((nextPxY - m.padY) / usableH) * 100).toFixed(2));

      global.DashPrefs.update((prefs) => ({
        shortcuts: prefs.shortcuts.map((s) => (s.id === d.id ? { ...s, freeX, freeY } : s)),
      }));
    } else {
      const targetCell = Math.max(0, d.hoverCell);
      global.DashPrefs.update((prefs) => {
        const list = prefs.shortcuts.map((s) => ({ ...s }));
        const dragged = list.find((s) => s.id === d.id);
        if (!dragged) return { shortcuts: list };
        const oldCell = dragged.gridCell;
        const occupant = list.find((s) => s.id !== d.id && s.gridCell === targetCell);
        dragged.gridCell = targetCell;
        if (occupant) {
          occupant.gridCell = oldCell;
        }
        return { shortcuts: list };
      });
    }
    render();
  }

  function rearrangeGrid(sourceLabel = "Manual tidy") {
    if (!shortcutsHostEl) return { packed: false, filledEmptyCount: 0 };
    const prefs = global.DashPrefs.get();
    const { emptyCells } = getEmptyCellsInfo();
    const wasFreeform = prefs.layoutMode === "freeform";

    const beforeRects = new Map();
    if (!prefs.reduceMotion) {
      for (const node of shortcutsHostEl.querySelectorAll(".desktop-shortcut")) {
        beforeRects.set(node.dataset.shortcutId, node.getBoundingClientRect());
      }
    }

    const sorted = prefs.shortcuts
      .slice()
      .sort((a, b) =>
        wasFreeform
          ? a.freeY - b.freeY || a.freeX - b.freeX
          : (a.gridCell ?? 0) - (b.gridCell ?? 0)
      )
      .map((s, idx) => ({ ...s, gridCell: idx }));

    global.DashPrefs.update({
      layoutMode: "grid",
      shortcuts: sorted,
    });
    render();

    if (!prefs.reduceMotion) {
      for (const node of shortcutsHostEl.querySelectorAll(".desktop-shortcut")) {
        const prev = beforeRects.get(node.dataset.shortcutId);
        if (!prev) continue;
        const next = node.getBoundingClientRect();
        const dx = prev.left - next.left;
        const dy = prev.top - next.top;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
          node.animate(
            [{ transform: `translate3d(${dx}px, ${dy}px, 0)` }, { transform: "none" }],
            { duration: 320, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
          );
        }
      }
    }

    const filledCount = wasFreeform ? sorted.length : emptyCells.length;
    if (wasFreeform) {
      showStatusToast(`${sourceLabel}: aligned ${sorted.length} icons into clean grid.`);
    } else if (filledCount > 0) {
      showStatusToast(
        `${sourceLabel}: filled ${filledCount} empty grid cell${filledCount === 1 ? "" : "s"}.`
      );
    } else {
      showStatusToast(`${sourceLabel}: grid is already compact (0 empty cells).`);
    }
    return { packed: true, filledEmptyCount: filledCount };
  }

  function addShortcut({ label, url, badge, color }) {
    const cleanLabel = String(label || "").trim().slice(0, 28);
    let cleanUrl = String(url || "").trim().slice(0, 500);
    if (!cleanLabel || !cleanUrl) return { ok: false, error: "Name and URL are required." };
    if (!/^https?:\/\//i.test(cleanUrl)) {
      cleanUrl = `https://${cleanUrl}`;
    }
    try {
      const parsed = new URL(cleanUrl);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        throw new Error("Invalid protocol");
      }
    } catch (_err) {
      return { ok: false, error: "Please enter a valid http(s) website URL." };
    }

    global.DashPrefs.update((prefs) => {
      const used = new Set(prefs.shortcuts.map((s) => s.gridCell));
      let nextCell = 0;
      while (used.has(nextCell)) nextCell += 1;

      const newItem = {
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label: cleanLabel,
        actionType: "url",
        actionTarget: cleanUrl,
        iconType: "badge",
        iconBadge: String(badge || cleanLabel.slice(0, 2)).trim().slice(0, 3).toUpperCase(),
        iconColor: /^#[0-9a-fA-F]{6}$/.test(String(color || "")) ? color : "#16a34a",
        tileClass: "is-tile-rounded",
        gridCell: nextCell,
        freeX: clamp(16 + (nextCell % 5) * 14, 4, 86),
        freeY: clamp(8 + Math.floor(nextCell / 5) * 18, 4, 82),
        removable: true,
        localCustom: true,
      };
      return { shortcuts: [...prefs.shortcuts, newItem] };
    });

    render();
    showStatusToast(`Added shortcut "${cleanLabel}" to Home Screen.`);
    return { ok: true };
  }

  function removeShortcut(id) {
    if (id === "builtin-terminal") return;
    global.DashPrefs.update((prefs) => ({
      shortcuts: prefs.shortcuts.filter((s) => s.id !== id),
    }));
    render();
    showStatusToast("Shortcut removed (empty cell can be tidied with Shake).");
  }

  function reorderShortcut(id, delta) {
    global.DashPrefs.update((prefs) => {
      const list = prefs.shortcuts.slice();
      const idx = list.findIndex((s) => s.id === id);
      if (idx === -1) return {};
      const nextIdx = clamp(idx + delta, 0, list.length - 1);
      if (nextIdx === idx) return {};
      const [moved] = list.splice(idx, 1);
      list.splice(nextIdx, 0, moved);
      return {
        shortcuts: list.map((s, i) => ({ ...s, gridCell: i })),
      };
    });
    render();
  }

  // ===========================
  // Pinch to Edit & Shake Listeners
  // ===========================
  function setupPinchGestures() {
    if (!stageEl) return;

    stageEl.addEventListener("pointerdown", (e) => {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        pinchDidTrigger = false;
        if (dragState) finishDrag(e.clientX, e.clientY);
      }
    });

    stageEl.addEventListener("pointermove", (e) => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size === 2 && pinchStartDist > 12) {
        const pts = Array.from(activePointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const ratio = dist / pinchStartDist;
        const previewScale = clamp(editMode ? 0.92 * ratio : ratio, 0.78, 1.06);
        if (canvasEl) {
          canvasEl.style.setProperty("--pinch-scale", previewScale.toFixed(3));
        }

        if (!pinchDidTrigger) {
          if (!editMode && ratio < 0.88) {
            pinchDidTrigger = true;
            setEditMode(true);
          } else if (editMode && ratio > 1.12) {
            pinchDidTrigger = true;
            setEditMode(false);
          }
        }
      }
    });

    const clearPointer = (e) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) {
        pinchStartDist = 0;
        pinchDidTrigger = false;
        if (canvasEl) canvasEl.style.removeProperty("--pinch-scale");
      }
    };
    stageEl.addEventListener("pointerup", clearPointer);
    stageEl.addEventListener("pointercancel", clearPointer);

    // Touch Events fallback for Safari / Touch browsers
    stageEl.addEventListener(
      "touchstart",
      (e) => {
        if (e.touches.length === 2) {
          const [t1, t2] = e.touches;
          touchPinchStartDist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
          touchPinchTriggered = false;
        }
      },
      { passive: true }
    );

    stageEl.addEventListener(
      "touchmove",
      (e) => {
        if (e.touches.length === 2 && touchPinchStartDist > 12) {
          const [t1, t2] = e.touches;
          const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
          const ratio = dist / touchPinchStartDist;
          if (!touchPinchTriggered) {
            if (!editMode && ratio < 0.86) {
              touchPinchTriggered = true;
              setEditMode(true);
            } else if (editMode && ratio > 1.14) {
              touchPinchTriggered = true;
              setEditMode(false);
            }
          }
        }
      },
      { passive: true }
    );

    stageEl.addEventListener(
      "touchend",
      () => {
        touchPinchStartDist = 0;
        touchPinchTriggered = false;
      },
      { passive: true }
    );

    // Trackpad Ctrl+Wheel pinch support on laptops
    stageEl.addEventListener(
      "wheel",
      (e) => {
        if (!e.ctrlKey) return;
        e.preventDefault();
        wheelPinchAccum += e.deltaY;
        clearTimeout(pinchResetTimer);
        pinchResetTimer = setTimeout(() => {
          wheelPinchAccum = 0;
        }, 280);

        if (!editMode && wheelPinchAccum > 30) {
          wheelPinchAccum = 0;
          setEditMode(true);
        } else if (editMode && wheelPinchAccum < -30) {
          wheelPinchAccum = 0;
          setEditMode(false);
        }
      },
      { passive: false }
    );
  }

  function emitMotionStatus() {
    for (const cb of Array.from(motionListeners)) {
      try {
        cb(getShakeStatus());
      } catch (_err) {}
    }
  }

  function handleDeviceMotion(e) {
    if (document.visibilityState !== "visible") return;
    const acc =
      e.acceleration && typeof e.acceleration.x === "number"
        ? e.acceleration
        : e.accelerationIncludingGravity;
    if (!acc || typeof acc.x !== "number") return;

    const x = acc.x || 0;
    const y = acc.y || 0;
    const z = acc.z || 0;

    if (lastAccel) {
      const delta = Math.abs(x - lastAccel.x) + Math.abs(y - lastAccel.y) + Math.abs(z - lastAccel.z);
      const now = Date.now();
      if (delta > SHAKE_DELTA_THRESHOLD && now - lastShakeAt > SHAKE_COOLDOWN_MS) {
        shakePeaks = shakePeaks.filter((t) => now - t < SHAKE_WINDOW_MS);
        shakePeaks.push(now);
        if (shakePeaks.length >= 3) {
          shakePeaks = [];
          lastShakeAt = now;
          rearrangeGrid("Device shake detected");
        }
      }
    }
    lastAccel = { x, y, z };
  }

  function bindMotionListener() {
    if (motionBound) return;
    motionBound = true;
    window.addEventListener("devicemotion", handleDeviceMotion);
  }

  async function initShakeSensor() {
    if (typeof global.DeviceMotionEvent === "undefined") {
      motionStatus = "unsupported";
      emitMotionStatus();
      updateEditBar();
      return;
    }
    if (typeof global.DeviceMotionEvent.requestPermission === "function") {
      try {
        const res = await global.DeviceMotionEvent.requestPermission();
        if (res === "granted") {
          motionStatus = "listening";
          bindMotionListener();
        } else {
          motionStatus = "permission-needed";
        }
      } catch (_err) {
        motionStatus = "permission-needed";
      }
      emitMotionStatus();
      updateEditBar();
      return;
    }
    motionStatus = "listening";
    bindMotionListener();
    emitMotionStatus();
    updateEditBar();
  }

  async function requestShakePermission() {
    if (typeof global.DeviceMotionEvent === "undefined") {
      motionStatus = "unsupported";
      emitMotionStatus();
      return motionStatus;
    }
    if (typeof global.DeviceMotionEvent.requestPermission === "function") {
      try {
        const res = await global.DeviceMotionEvent.requestPermission();
        if (res === "granted") {
          motionStatus = "listening";
          bindMotionListener();
        } else {
          motionStatus = "denied";
        }
      } catch (_err) {
        motionStatus = "denied";
      }
    } else {
      motionStatus = "listening";
      bindMotionListener();
    }
    emitMotionStatus();
    updateEditBar();
    return motionStatus;
  }

  function getShakeStatus() {
    return {
      status: motionStatus,
      label:
        motionStatus === "listening"
          ? "DeviceMotion Listening"
          : motionStatus === "permission-needed"
          ? "Permission Required"
          : motionStatus === "denied"
          ? "Motion Permission Denied"
          : "DeviceMotion Unavailable",
    };
  }

  function init({ onOpenShortcut, onRequestAddShortcut } = {}) {
    stageEl = document.getElementById("desktop-stage");
    canvasEl = document.getElementById("desktop-canvas");
    gridOverlayEl = document.getElementById("desktop-grid-overlay");
    shortcutsHostEl = document.getElementById("desktop-shortcuts");
    editBarEl = document.getElementById("desktop-edit-bar");
    statusBannerEl = document.getElementById("desktop-status-banner");
    openHandler = onOpenShortcut || null;
    addShortcutHandler = onRequestAddShortcut || null;

    if (editBarEl) {
      editBarEl.addEventListener("click", (e) => {
        const layoutBtn = e.target.closest("[data-layout-mode]");
        if (layoutBtn) {
          global.DashPrefs.update({ layoutMode: layoutBtn.dataset.layoutMode });
          render();
          return;
        }
        if (e.target.closest("#edit-done-btn")) {
          setEditMode(false);
          return;
        }
        if (e.target.closest("#edit-shake-btn")) {
          rearrangeGrid("Rearranged");
          return;
        }
        if (e.target.closest("#edit-add-btn") && typeof addShortcutHandler === "function") {
          addShortcutHandler();
          return;
        }
        if (e.target.closest("#edit-reset-btn")) {
          global.DashPrefs.resetShortcuts();
          render();
          showStatusToast("Restored default Home Screen apps & grid layout.");
          return;
        }
        if (e.target.closest("#edit-motion-perm-btn")) {
          requestShakePermission();
        }
      });
    }

    setupPinchGestures();
    initShakeSensor();

    const addModal = document.getElementById("add-shortcut-modal-backdrop");
    const addForm = document.getElementById("home-add-shortcut-form");
    const closeAddBtn = document.getElementById("add-sc-close-btn");
    const cancelAddBtn = document.getElementById("add-sc-cancel-btn");
    const closeAddModal = () => {
      if (addModal) addModal.hidden = true;
    };
    if (closeAddBtn) closeAddBtn.addEventListener("click", closeAddModal);
    if (cancelAddBtn) cancelAddBtn.addEventListener("click", closeAddModal);
    if (addModal) {
      addModal.addEventListener("click", (e) => {
        if (e.target === addModal) closeAddModal();
      });
    }
    if (addForm) {
      addForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const msgEl = document.getElementById("dash-shortcut-msg");
        const res = addShortcut({
          label: document.getElementById("sc-name-input").value,
          url: document.getElementById("sc-url-input").value,
          badge: document.getElementById("sc-badge-input").value,
          color: document.getElementById("sc-color-input").value,
        });
        if (!res.ok) {
          if (msgEl) msgEl.textContent = res.error;
          return;
        }
        addForm.reset();
        document.getElementById("sc-color-input").value = "#16a34a";
        if (msgEl) msgEl.textContent = "";
        closeAddModal();
      });
    }

    let resizeTimer = null;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (shortcutsHostEl) shortcutsHostEl.classList.remove("is-revealing");
        render();
      }, 80);
    });

    global.DashPrefs.subscribe(() => {
      if (shortcutsHostEl) shortcutsHostEl.classList.remove("is-revealing");
      render();
    });
    render();
  }

  global.HomeCustomizer = {
    init,
    render,
    isEditMode: () => editMode,
    setEditMode,
    rearrangeGrid,
    addShortcut,
    removeShortcut,
    reorderShortcut,
    getEmptyCellsInfo,
    getShakeStatus,
    requestShakePermission,
    onMotionStatus: (cb) => {
      motionListeners.add(cb);
      cb(getShakeStatus());
      return () => motionListeners.delete(cb);
    },
  };
})(window);
