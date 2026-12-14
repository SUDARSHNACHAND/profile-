((global) => {
  "use strict";

  const WALLPAPER_LIBRARY = [
    {
      id: "ubuntu-2404-noble",
      name: "Ubuntu 24.04 LTS · Noble Numbat",
      category: "LTS Releases",
      src: "wallpaper%20linux/desktop/24.04-LTS-Noble-Numbat.png",
    },
    {
      id: "ubuntu-2504-puffin",
      name: "Ubuntu 25.04 · Plucky Puffin",
      category: "Minimal",
      src: "wallpaper%20linux/desktop/25.04-Plucky-Puffin.png",
    },
    {
      id: "ubuntu-2310-mantic",
      name: "Ubuntu 23.10 · Mantic Minotaur",
      category: "Artwork",
      src: "wallpaper%20linux/desktop/23.10-Mantic-Minotaur.png",
    },
    {
      id: "ubuntu-2304-lobster",
      name: "Ubuntu 23.04 · Lunar Lobster",
      category: "Minimal",
      src: "wallpaper%20linux/desktop/23.04-Lunar-Lobster.png",
    },
    {
      id: "ubuntu-2210-kudu",
      name: "Ubuntu 22.10 · Kinetic Kudu",
      category: "Minimal",
      src: "wallpaper%20linux/desktop/22.10-Kinetic-Kudu.png",
    },
    {
      id: "ubuntu-2204-jammy",
      name: "Ubuntu 22.04 LTS · Jammy Jellyfish",
      category: "LTS Releases",
      src: "wallpaper%20linux/desktop/22.04-LTS-Jammy-Jellyfish.png",
    },
    {
      id: "ubuntu-2010-gorilla",
      name: "Ubuntu 20.10 · Groovy Gorilla",
      category: "Artwork",
      src: "wallpaper%20linux/desktop/20.10-Groovy-Gorilla.png",
    },
    {
      id: "ubuntu-2004-focal",
      name: "Ubuntu 20.04 LTS · Focal Fossa",
      category: "LTS Releases",
      src: "wallpaper%20linux/desktop/20.04-LTS-Focal-Fossa.png",
    },
    {
      id: "ubuntu-1910-ermine",
      name: "Ubuntu 19.10 · Eoan Ermine",
      category: "Artwork",
      src: "wallpaper%20linux/desktop/19.10-Eoan-Ermine.png",
    },
  ];

  const DESTINATION_LABELS = {
    bg: "Background",
    lock: "Lock Screen",
    both: "Both (Background & Lock Screen)",
    profile: "Lock Screen Profile Avatar",
  };

  let backdropEl = null;
  let bodyEl = null;
  let bgLayerEl = null;
  let confirmEl = null;
  let fullscreenEl = null;
  let toastEl = null;
  let toastTimer = null;

  let currentView = "gallery"; // "gallery" | "editor"
  let searchQuery = "";
  let selectedCategory = "All";
  let onReturnToLockCallback = null;

  let editorState = {
    item: WALLPAPER_LIBRARY[0],
    fitMode: "cover",
    zoom: 1,
    posX: 50,
    posY: 50,
    destination: "both", // "bg" | "lock" | "both" | "profile"
  };

  function clamp(v, min, max) {
    return Math.min(max, Math.max(min, v));
  }

  function getDeviceViewportInfo() {
    const w = Math.max(240, window.innerWidth || 1280);
    const h = Math.max(240, window.innerHeight || 720);
    const orientation = h > w ? "Portrait" : "Landscape";
    const ratio = (w / h).toFixed(2);
    let deviceClass = "Desktop";
    if (w < 640) deviceClass = "Smartphone";
    else if (w < 1024) deviceClass = "Tablet";
    else if (w < 1440) deviceClass = "Laptop";
    return { w, h, orientation, ratio, deviceClass };
  }

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 4200);
  }

  function applyWallpaperToImageEl(imgEl, cfg) {
    if (!imgEl) return;
    if (!cfg || !cfg.src) {
      imgEl.hidden = true;
      imgEl.removeAttribute("src");
      return;
    }
    imgEl.hidden = false;
    if (imgEl.getAttribute("src") !== cfg.src) {
      imgEl.src = cfg.src;
    }
    imgEl.style.objectFit = cfg.fitMode || "cover";
    imgEl.style.objectPosition = `${cfg.posX ?? 50}% ${cfg.posY ?? 50}%`;
    const z = clamp(Number(cfg.zoom) || 1, 1, 3);
    imgEl.style.transformOrigin = `${cfg.posX ?? 50}% ${cfg.posY ?? 50}%`;
    imgEl.style.transform = z === 1 ? "none" : `scale(${z})`;
  }

  function syncDesktopBackground() {
    const prefs = global.DashPrefs ? global.DashPrefs.get() : null;
    if (!bgLayerEl) bgLayerEl = document.getElementById("desktop-wallpaper-img");
    if (!bgLayerEl || !prefs) return;
    applyWallpaperToImageEl(bgLayerEl, prefs.wallpaperBg);
    document.documentElement.classList.toggle("has-custom-wallpaper", Boolean(prefs.wallpaperBg));
  }

  function open(options = {}) {
    if (!backdropEl) return;
    onReturnToLockCallback = typeof options.onApplied === "function" ? options.onApplied : null;
    if (options.initialDestination && DESTINATION_LABELS[options.initialDestination]) {
      editorState.destination = options.initialDestination;
    } else {
      editorState.destination = "both";
    }
    currentView = "gallery";
    searchQuery = "";
    selectedCategory = "All";
    backdropEl.hidden = false;
    render();
  }

  function close() {
    if (!backdropEl) return;
    backdropEl.hidden = true;
    if (confirmEl) confirmEl.hidden = true;
    if (fullscreenEl) fullscreenEl.hidden = true;
  }

  function filterWallpapers() {
    const q = searchQuery.trim().toLowerCase();
    return WALLPAPER_LIBRARY.filter((item) => {
      const catOk = selectedCategory === "All" || item.category === selectedCategory;
      const qOk =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }

  function openFullscreenPreview(item) {
    if (!fullscreenEl) return;
    const img = fullscreenEl.querySelector("#wp-full-img");
    const title = fullscreenEl.querySelector("#wp-full-title");
    const editBtn = fullscreenEl.querySelector("#wp-full-customize-btn");
    if (img) {
      img.src = item.src;
      img.alt = item.name;
    }
    if (title) title.textContent = `${item.name} · Adapted to ${getDeviceViewportInfo().w}×${getDeviceViewportInfo().h}`;
    if (editBtn) {
      editBtn.onclick = () => {
        fullscreenEl.hidden = true;
        selectWallpaperForEditor(item);
      };
    }
    fullscreenEl.hidden = false;
  }

  function selectWallpaperForEditor(item) {
    editorState = {
      ...editorState,
      item,
      fitMode: "cover",
      zoom: 1,
      posX: 50,
      posY: 50,
    };
    currentView = "editor";
    render();
  }

  function renderGallery() {
    const vp = getDeviceViewportInfo();
    const list = filterWallpapers();
    const cats = ["All", "LTS Releases", "Minimal", "Artwork"];

    bodyEl.innerHTML = `
      <div class="wp-gallery-toolbar">
        <div class="wp-device-pill">
          <span class="wp-dot"></span>
          <span>Device Adapted: <strong>${vp.w}×${vp.h}</strong> · ${vp.orientation} (${vp.ratio}:1 · ${vp.deviceClass})</span>
        </div>
        <div class="wp-search-row">
          <input id="wp-search-input" class="wp-search-input" type="search" placeholder="Search common wallpaper gallery..." value="${searchQuery.replace(/"/g, "&quot;")}" />
          <div class="wp-cat-chips" role="tablist" aria-label="Wallpaper categories">
            ${cats
              .map(
                (c) =>
                  `<button type="button" class="wp-cat-chip${selectedCategory === c ? " is-active" : ""}" data-wp-cat="${c}">${c}</button>`
              )
              .join("")}
          </div>
        </div>
        <p class="wp-common-note">
          Unified common wallpaper library across all devices — selecting any artwork adapts live to your current viewport (${vp.orientation.toLowerCase()}).
          ${
            editorState.destination === "profile"
              ? " · Choosing image for Lock Screen Profile Avatar."
              : ""
          }
        </p>
      </div>
      <div class="wp-grid" id="wp-grid">
        ${
          list.length === 0
            ? '<div class="wp-empty">No matching wallpapers found in common gallery.</div>'
            : list
                .map(
                  (item) => `
          <article class="wp-card" data-wp-id="${item.id}">
            <div class="wp-thumb-wrap">
              <img class="wp-thumb" src="${item.src}" alt="${item.name}" loading="lazy" />
              <button type="button" class="wp-full-btn" data-wp-full="${item.id}" title="Full-Screen Preview" aria-label="Preview ${item.name} fullscreen">⤢</button>
            </div>
            <div class="wp-card-meta">
              <div class="wp-card-text">
                <strong>${item.name}</strong>
                <span>${item.category} · 1600×900</span>
              </div>
              <button type="button" class="wp-select-btn" data-wp-select="${item.id}">Customize</button>
            </div>
          </article>`
                )
                .join("")
        }
      </div>
    `;

    const searchInput = bodyEl.querySelector("#wp-search-input");
    if (searchInput) {
      searchInput.addEventListener("input", () => {
        searchQuery = searchInput.value;
        renderGallery();
        const fresh = bodyEl.querySelector("#wp-search-input");
        if (fresh) {
          fresh.focus();
          fresh.setSelectionRange(searchQuery.length, searchQuery.length);
        }
      });
    }

    bodyEl.querySelectorAll("[data-wp-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedCategory = btn.dataset.wpCat;
        renderGallery();
      });
    });

    bodyEl.querySelectorAll("[data-wp-full]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const found = WALLPAPER_LIBRARY.find((w) => w.id === btn.dataset.wpFull);
        if (found) openFullscreenPreview(found);
      });
    });

    bodyEl.querySelectorAll("[data-wp-select], .wp-thumb").forEach((el) => {
      el.addEventListener("click", () => {
        const card = el.closest("[data-wp-id]");
        const id = el.dataset.wpSelect || (card && card.dataset.wpId);
        const found = WALLPAPER_LIBRARY.find((w) => w.id === id);
        if (found) selectWallpaperForEditor(found);
      });
    });
  }

  function updateEditorPreviewLive() {
    const img = bodyEl.querySelector("#wp-editor-img");
    const zoomReadout = bodyEl.querySelector("#wp-zoom-readout");
    const posReadout = bodyEl.querySelector("#wp-pos-readout");
    applyWallpaperToImageEl(img, {
      src: editorState.item.src,
      fitMode: editorState.fitMode,
      zoom: editorState.zoom,
      posX: editorState.posX,
      posY: editorState.posY,
    });
    if (zoomReadout) zoomReadout.textContent = `${editorState.zoom.toFixed(2)}×`;
    if (posReadout) posReadout.textContent = `${Math.round(editorState.posX)}% · ${Math.round(editorState.posY)}%`;

    bodyEl.querySelectorAll("[data-wp-fit]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.wpFit === editorState.fitMode);
    });
    bodyEl.querySelectorAll("[data-wp-dest]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.wpDest === editorState.destination);
    });
  }

  function attachEditorInteractions() {
    const frame = bodyEl.querySelector("#wp-editor-frame");
    if (!frame) return;

    const pointers = new Map();
    let dragStart = null;
    let pinchStartDist = 0;
    let pinchStartZoom = 1;

    frame.addEventListener("pointerdown", (e) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try {
        frame.setPointerCapture(e.pointerId);
      } catch (_err) {}

      if (pointers.size === 1) {
        dragStart = {
          x: e.clientX,
          y: e.clientY,
          posX: editorState.posX,
          posY: editorState.posY,
        };
      } else if (pointers.size === 2) {
        dragStart = null;
        const pts = Array.from(pointers.values());
        pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        pinchStartZoom = editorState.zoom;
      }
    });

    frame.addEventListener("pointermove", (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size === 2 && pinchStartDist > 10) {
        const pts = Array.from(pointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        editorState.zoom = clamp(Number((pinchStartZoom * (dist / pinchStartDist)).toFixed(2)), 1, 3);
        const range = bodyEl.querySelector("#wp-zoom-range");
        if (range) range.value = String(editorState.zoom);
        updateEditorPreviewLive();
        return;
      }

      if (pointers.size === 1 && dragStart) {
        const rect = frame.getBoundingClientRect();
        const dxPct = ((dragStart.x - e.clientX) / Math.max(120, rect.width)) * 100;
        const dyPct = ((dragStart.y - e.clientY) / Math.max(120, rect.height)) * 100;
        editorState.posX = clamp(dragStart.posX + dxPct, 0, 100);
        editorState.posY = clamp(dragStart.posY + dyPct, 0, 100);
        updateEditorPreviewLive();
      }
    });

    const release = (e) => {
      pointers.delete(e.pointerId);
      try {
        frame.releasePointerCapture(e.pointerId);
      } catch (_err) {}
      if (pointers.size < 2) pinchStartDist = 0;
      if (pointers.size === 0) dragStart = null;
    };
    frame.addEventListener("pointerup", release);
    frame.addEventListener("pointercancel", release);

    frame.addEventListener(
      "wheel",
      (e) => {
        if (!e.ctrlKey) return;
        e.preventDefault();
        editorState.zoom = clamp(
          Number((editorState.zoom + (e.deltaY < 0 ? 0.1 : -0.1)).toFixed(2)),
          1,
          3
        );
        const range = bodyEl.querySelector("#wp-zoom-range");
        if (range) range.value = String(editorState.zoom);
        updateEditorPreviewLive();
      },
      { passive: false }
    );
  }

  function exportCroppedWallpaperPng() {
    const vp = getDeviceViewportInfo();
    const imgEl = bodyEl.querySelector("#wp-editor-img");
    if (!imgEl || !imgEl.naturalWidth) {
      showToast("Image is still loading — please try Save again in a moment.");
      return;
    }

    const scaleFactor = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    const canvas = document.createElement("canvas");
    canvas.width = Math.min(1920, Math.round(vp.w * scaleFactor));
    canvas.height = Math.min(1920, Math.round(vp.h * scaleFactor));
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#080b12";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const iw = imgEl.naturalWidth;
    const ih = imgEl.naturalHeight;
    const cw = canvas.width;
    const ch = canvas.height;
    const zoom = clamp(editorState.zoom, 1, 3);
    const ox = editorState.posX / 100;
    const oy = editorState.posY / 100;

    let drawW = cw;
    let drawH = ch;
    if (editorState.fitMode === "contain") {
      const s = Math.min(cw / iw, ch / ih);
      drawW = iw * s;
      drawH = ih * s;
    } else if (editorState.fitMode === "cover") {
      const s = Math.max(cw / iw, ch / ih);
      drawW = iw * s;
      drawH = ih * s;
    }

    drawW *= zoom;
    drawH *= zoom;
    const drawX = (cw - drawW) * ox;
    const drawY = (ch - drawH) * oy;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(imgEl, drawX, drawY, drawW, drawH);

    const triggerDownload = (url, revoke) => {
      const a = document.createElement("a");
      a.href = url;
      a.download = `${editorState.item.id}-${vp.w}x${vp.h}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      if (revoke) setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(`Exported customized ${vp.w}×${vp.h} wallpaper PNG.`);
    };

    if (typeof canvas.toBlob === "function") {
      canvas.toBlob((blob) => {
        if (!blob) return;
        triggerDownload(URL.createObjectURL(blob), true);
      }, "image/png");
    } else {
      triggerDownload(canvas.toDataURL("image/png"), false);
    }
  }

  function openConfirmationDialog() {
    if (!confirmEl) return;
    const nameEl = confirmEl.querySelector("#wp-confirm-name");
    const destEl = confirmEl.querySelector("#wp-confirm-dest");
    if (nameEl) nameEl.textContent = editorState.item.name;
    if (destEl) destEl.textContent = DESTINATION_LABELS[editorState.destination] || "Both";
    confirmEl.hidden = false;
  }

  function commitConfirmedWallpaper() {
    const dest = editorState.destination;
    const entry = {
      id: editorState.item.id,
      name: editorState.item.name,
      src: editorState.item.src,
      fitMode: editorState.fitMode,
      zoom: editorState.zoom,
      posX: Math.round(editorState.posX),
      posY: Math.round(editorState.posY),
    };

    const patch = {};
    if (dest === "bg") patch.wallpaperBg = entry;
    else if (dest === "lock") patch.wallpaperLock = entry;
    else if (dest === "both") {
      patch.wallpaperBg = entry;
      patch.wallpaperLock = entry;
    } else if (dest === "profile") {
      patch.lockProfileSrc = entry.src;
    }

    global.DashPrefs.update(patch);
    syncDesktopBackground();
    if (confirmEl) confirmEl.hidden = true;
    showToast(`Applied "${entry.name}" to ${DESTINATION_LABELS[dest]}!`);

    if (typeof onReturnToLockCallback === "function") {
      const cb = onReturnToLockCallback;
      onReturnToLockCallback = null;
      close();
      cb(dest, entry);
    }
  }

  function renderEditor() {
    const vp = getDeviceViewportInfo();
    const aspectStyle = `aspect-ratio: ${vp.w} / ${vp.h};`;
    const isProfileDest = editorState.destination === "profile";

    bodyEl.innerHTML = `
      <div class="wp-editor-layout">
        <div class="wp-editor-topbar">
          <button type="button" id="wp-back-gallery-btn" class="dash-btn dash-btn-sm">← Gallery</button>
          <div class="wp-editor-meta">
            <strong>${editorState.item.name}</strong>
            <span>Viewport ${vp.w}×${vp.h} (${vp.orientation}) · Zoom <em id="wp-zoom-readout">1.00×</em> · Pos <em id="wp-pos-readout">50% · 50%</em></span>
          </div>
          <button type="button" id="wp-save-export-btn" class="dash-btn dash-btn-sm">Save Wallpaper PNG ↓</button>
        </div>

        <div class="wp-editor-stage-wrap">
          <div id="wp-editor-frame" class="wp-editor-frame${isProfileDest ? " is-profile-frame" : ""}" style="${isProfileDest ? "" : aspectStyle}">
            <img id="wp-editor-img" class="wp-editor-img" src="${editorState.item.src}" alt="${editorState.item.name}" draggable="false" />
            <div class="wp-editor-hint">Drag to reposition · Pinch or slider to zoom</div>
          </div>
        </div>

        <div class="wp-editor-controls">
          <div class="wp-ctrl-group">
            <span class="wp-ctrl-label">Fit &amp; Position</span>
            <div class="wp-ctrl-row">
              <button type="button" class="wp-ctrl-btn" data-wp-fit="cover">Fill Screen</button>
              <button type="button" class="wp-ctrl-btn" data-wp-fit="contain">Fit to Screen</button>
              <button type="button" class="wp-ctrl-btn" id="wp-center-btn">Center</button>
              <button type="button" class="wp-ctrl-btn" data-wp-fit="fill">Stretch</button>
              <button type="button" class="wp-ctrl-btn" id="wp-reset-btn">Reset</button>
            </div>
          </div>

          <div class="wp-ctrl-group">
            <span class="wp-ctrl-label">Pinch / Zoom</span>
            <div class="wp-ctrl-row">
              <button type="button" class="wp-ctrl-btn" id="wp-zoom-out-btn">−</button>
              <input id="wp-zoom-range" type="range" min="1" max="3" step="0.05" value="${editorState.zoom}" aria-label="Wallpaper zoom" />
              <button type="button" class="wp-ctrl-btn" id="wp-zoom-in-btn">+</button>
            </div>
          </div>

          <div class="wp-ctrl-group wp-dest-group">
            <span class="wp-ctrl-label">Destination</span>
            <div class="wp-ctrl-row">
              <button type="button" class="wp-ctrl-btn" data-wp-dest="bg">Set as Background</button>
              <button type="button" class="wp-ctrl-btn" data-wp-dest="lock">Set as Lock Screen</button>
              <button type="button" class="wp-ctrl-btn" data-wp-dest="both">Set as Both</button>
              ${
                onReturnToLockCallback
                  ? '<button type="button" class="wp-ctrl-btn" data-wp-dest="profile">Lock Profile Photo</button>'
                  : ""
              }
              <button type="button" id="wp-apply-open-confirm-btn" class="dash-btn dash-btn-accent">Apply Wallpaper</button>
            </div>
          </div>
        </div>
      </div>
    `;

    updateEditorPreviewLive();
    attachEditorInteractions();

    bodyEl.querySelector("#wp-back-gallery-btn").addEventListener("click", () => {
      currentView = "gallery";
      render();
    });
    bodyEl.querySelector("#wp-save-export-btn").addEventListener("click", exportCroppedWallpaperPng);

    bodyEl.querySelectorAll("[data-wp-fit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        editorState.fitMode = btn.dataset.wpFit;
        updateEditorPreviewLive();
      });
    });

    bodyEl.querySelector("#wp-center-btn").addEventListener("click", () => {
      editorState.posX = 50;
      editorState.posY = 50;
      updateEditorPreviewLive();
    });

    bodyEl.querySelector("#wp-reset-btn").addEventListener("click", () => {
      editorState.fitMode = "cover";
      editorState.zoom = 1;
      editorState.posX = 50;
      editorState.posY = 50;
      const range = bodyEl.querySelector("#wp-zoom-range");
      if (range) range.value = "1";
      updateEditorPreviewLive();
    });

    const zoomRange = bodyEl.querySelector("#wp-zoom-range");
    zoomRange.addEventListener("input", () => {
      editorState.zoom = Number(zoomRange.value);
      updateEditorPreviewLive();
    });
    bodyEl.querySelector("#wp-zoom-out-btn").addEventListener("click", () => {
      editorState.zoom = clamp(Number((editorState.zoom - 0.15).toFixed(2)), 1, 3);
      zoomRange.value = String(editorState.zoom);
      updateEditorPreviewLive();
    });
    bodyEl.querySelector("#wp-zoom-in-btn").addEventListener("click", () => {
      editorState.zoom = clamp(Number((editorState.zoom + 0.15).toFixed(2)), 1, 3);
      zoomRange.value = String(editorState.zoom);
      updateEditorPreviewLive();
    });

    bodyEl.querySelectorAll("[data-wp-dest]").forEach((btn) => {
      btn.addEventListener("click", () => {
        editorState.destination = btn.dataset.wpDest;
        renderEditor();
      });
    });

    bodyEl.querySelector("#wp-apply-open-confirm-btn").addEventListener("click", openConfirmationDialog);
  }

  function render() {
    if (!bodyEl) return;
    if (currentView === "editor") renderEditor();
    else renderGallery();
  }

  function init() {
    backdropEl = document.getElementById("wp-modal-backdrop");
    bodyEl = document.getElementById("wp-modal-body");
    bgLayerEl = document.getElementById("desktop-wallpaper-img");
    confirmEl = document.getElementById("wp-confirm-backdrop");
    fullscreenEl = document.getElementById("wp-fullscreen-backdrop");
    toastEl = document.getElementById("wp-toast");

    const closeBtn = document.getElementById("wp-modal-close");
    if (closeBtn) closeBtn.addEventListener("click", close);
    if (backdropEl) {
      backdropEl.addEventListener("click", (e) => {
        if (e.target === backdropEl) close();
      });
    }

    if (confirmEl) {
      confirmEl.querySelector("#wp-confirm-cancel").addEventListener("click", () => {
        confirmEl.hidden = true;
      });
      confirmEl.querySelector("#wp-confirm-apply").addEventListener("click", commitConfirmedWallpaper);
      confirmEl.addEventListener("click", (e) => {
        if (e.target === confirmEl) confirmEl.hidden = true;
      });
    }

    if (fullscreenEl) {
      fullscreenEl.querySelector("#wp-full-close").addEventListener("click", () => {
        fullscreenEl.hidden = true;
      });
      fullscreenEl.addEventListener("click", (e) => {
        if (e.target === fullscreenEl) fullscreenEl.hidden = true;
      });
    }

    if (global.DashPrefs) {
      global.DashPrefs.subscribe(syncDesktopBackground);
    }

    window.addEventListener("resize", () => {
      if (backdropEl && !backdropEl.hidden) {
        if (currentView === "editor") {
          const frame = bodyEl && bodyEl.querySelector("#wp-editor-frame");
          const vp = getDeviceViewportInfo();
          if (frame && !frame.classList.contains("is-profile-frame")) {
            frame.style.aspectRatio = `${vp.w} / ${vp.h}`;
          }
          const metaSpan = bodyEl && bodyEl.querySelector(".wp-editor-meta span");
          if (metaSpan) {
            metaSpan.innerHTML = `Viewport ${vp.w}×${vp.h} (${vp.orientation}) · Zoom <em id="wp-zoom-readout">${editorState.zoom.toFixed(2)}×</em> · Pos <em id="wp-pos-readout">${Math.round(editorState.posX)}% · ${Math.round(editorState.posY)}%</em>`;
          }
        } else {
          renderGallery();
        }
      }
    });

    syncDesktopBackground();
  }

  global.WallpaperManager = {
    WALLPAPER_LIBRARY,
    init,
    open,
    close,
    isOpen: () => Boolean(backdropEl && !backdropEl.hidden),
    syncDesktopBackground,
    applyWallpaperToImageEl,
    getDeviceViewportInfo,
    selectWallpaperForEditor,
    openConfirmationDialog,
    commitConfirmedWallpaper,
  };
})(window);
