(() => {
  const CONTROLLER_KEY = "__egoTabGrouperFloating";
  const initMode = window.__egoTabGrouperInitMode || "open";
  delete window.__egoTabGrouperInitMode;

  if (window[CONTROLLER_KEY]) {
    if (initMode === "pill") {
      window[CONTROLLER_KEY].syncPill();
    } else {
      window[CONTROLLER_KEY].toggle();
    }
    return;
  }

  const HOST_ID = "ego-tab-grouper-floating-host";
  const PILL_HOST_ID = "ego-tab-grouper-pill-host";
  const IFRAME_URL = chrome.runtime.getURL("popup.html?embedded=1");
  const EXT_ORIGIN = new URL(IFRAME_URL).origin;
  const PANEL_WIDTH = 380;
  const DEFAULT_HEIGHT = 540;
  const VIEWPORT_MARGIN = 28;
  const CLOSE_ANIM_MS = 140;
  const PILL_HIDE_ANIM_MS = 170;
  const PILL_EDGE_GAP = 16;
  const PILL_TOP_GAP = 14;
  const PILL_MIN_Y_GAP = 10;
  const PILL_DRAG_THRESHOLD = 4;
  const PILL_SNAP_ANIM_MS = 280;
  const AUTO_APPLY_DURATION_MS = 10000;
  const DONE_PILL_TTL_MS = 2800;

  const PILL_PALETTES = {
    botanical: { lightAccent: "#4d6b1c", darkAccent: "#dcee88", lightTint: "rgba(116, 152, 46, 0.14)", darkTint: "rgba(220, 238, 136, 0.16)" },
    glass: { lightAccent: "#2563eb", darkAccent: "#72e4ff", lightTint: "rgba(37, 99, 235, 0.13)", darkTint: "rgba(114, 228, 255, 0.16)" },
    nothing: { lightAccent: "#e8362a", darkAccent: "#ff4538", lightTint: "rgba(232, 54, 42, 0.13)", darkTint: "rgba(255, 69, 56, 0.18)" },
    retro: { lightAccent: "#d96b27", darkAccent: "#f08a4b", lightTint: "rgba(217, 107, 39, 0.14)", darkTint: "rgba(240, 138, 75, 0.17)" },
  };

  let hostEl = null;
  let shellEl = null;
  let iframeEl = null;
  let closeTimer = null;
  let openState = false;
  let hasFirstMetrics = false;
  let lastDesiredHeight = DEFAULT_HEIGHT;

  // Mini capsule state
  let pillHostEl = null;
  let pillBtnEl = null;
  let pillRingArcEl = null;
  let pillGlyphEl = null;
  let pillTextEl = null;
  let pillSubEl = null;
  let pillPauseBtnEl = null;
  let pillBarFillEl = null;
  let pillTickTimer = null;
  let pillHideTimer = null;
  let pillDoneTimer = null;
  let pillSnapTimer = null;
  let pillDragState = null;
  let pillSuppressClickUntil = 0;
  let pillResizeBound = false;
  let pillVisible = false;
  let pillLastRender = null;
  let latestStore = {
    themePalette: "botanical",
    themeMode: "auto",
    jobState: "idle",
    jobMessage: "",
    jobProgress: 0,
    jobProgressCap: 0,
    jobStartedAt: 0,
    jobStageStartedAt: 0,
    jobUpdatedAt: 0,
    pendingPlan: null,
    autoApplyState: null,
    pillDismissedKey: "",
    pillPosition: null,
  };

  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function isDarkResolved() {
    if (latestStore.themeMode === "dark") return true;
    if (latestStore.themeMode === "light") return false;
    return Boolean(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  }

  function clampHeight(rawHeight) {
    const h = Number(rawHeight) || DEFAULT_HEIGHT;
    const maxH = Math.max(260, window.innerHeight - VIEWPORT_MARGIN);
    return Math.round(Math.max(240, Math.min(h, maxH)));
  }

  function applyShellHeight(rawHeight, immediate = false) {
    lastDesiredHeight = Number(rawHeight) || lastDesiredHeight || DEFAULT_HEIGHT;
    if (!shellEl) return;
    const clamped = clampHeight(lastDesiredHeight);
    if (immediate || prefersReducedMotion()) {
      shellEl.classList.add("no-height-anim");
      shellEl.style.height = `${clamped}px`;
      void shellEl.offsetHeight;
      shellEl.classList.remove("no-height-anim");
    } else {
      shellEl.style.height = `${clamped}px`;
    }
  }

  function getActiveRunKey(s = latestStore) {
    if (s.jobState === "running") return `run:${s.jobStartedAt || 0}`;
    if (s.jobState === "preview" && s.pendingPlan?.planId) return `plan:${s.pendingPlan.planId}`;
    if (s.jobState === "done") return `done:${s.jobUpdatedAt || 0}`;
    return "";
  }

  function computePillMode(s = latestStore, now = Date.now()) {
    if (openState) return "hidden";
    const key = getActiveRunKey(s);
    if (key && s.pillDismissedKey && s.pillDismissedKey === key) return "hidden";
    if (s.jobState === "running") return "running";
    if (s.jobState === "preview" && s.pendingPlan) {
      const aa = s.autoApplyState;
      if (aa && !aa.paused && aa.planId === s.pendingPlan.planId && aa.deadline > now) {
        return "countdown";
      }
      return "paused";
    }
    if (s.jobState === "done" && s.jobUpdatedAt && now - s.jobUpdatedAt < DONE_PILL_TTL_MS) {
      return "done";
    }
    return "hidden";
  }

  function computeSmoothPct(s = latestStore, now = Date.now()) {
    const base = Math.max(4, Math.min(98, Math.round(Number(s.jobProgress) || 8)));
    const rawCap = Number(s.jobProgressCap);
    const cap =
      Number.isFinite(rawCap) && rawCap >= base
        ? Math.min(98, Math.round(rawCap))
        : Math.min(98, base < 24 ? 22 : base < 44 ? 43 : base < 84 ? Math.min(84, base + 8) : Math.min(98, base + 3));
    const stageStart = Number(s.jobStageStartedAt) || Number(s.jobStartedAt) || 0;
    if (!stageStart || cap <= base) return base;
    const stageElapsedSec = Math.max(0, (now - stageStart) / 1000);
    const ratio = 1 - Math.exp(-stageElapsedSec / 9);
    const creep = Math.floor((cap - base) * ratio);
    return Math.max(base, Math.min(cap, base + creep));
  }

  function normalizePillPosition(raw) {
    if (!raw || typeof raw !== "object") {
      return { side: "right", y: PILL_TOP_GAP };
    }
    const side = raw.side === "left" ? "left" : "right";
    const rawY = Number(raw.y);
    return { side, y: Number.isFinite(rawY) ? rawY : PILL_TOP_GAP };
  }

  function getViewportSize() {
    const docEl = document.documentElement;
    return {
      width: (docEl && docEl.clientWidth) || window.innerWidth,
      height: (docEl && docEl.clientHeight) || window.innerHeight,
    };
  }

  function clampPillY(y, height = 38) {
    const h = Math.max(24, Number(height) || 38);
    const maxY = Math.max(PILL_MIN_Y_GAP, getViewportSize().height - h - PILL_MIN_Y_GAP);
    return Math.round(Math.max(PILL_MIN_Y_GAP, Math.min(y, maxY)));
  }

  function clampPillX(x, width = 160) {
    const w = Math.max(48, Number(width) || 160);
    const edge = 8;
    const maxX = Math.max(edge, getViewportSize().width - w - edge);
    return Math.round(Math.max(edge, Math.min(x, maxX)));
  }

  function clearPillSnapTimer() {
    if (pillSnapTimer) {
      clearTimeout(pillSnapTimer);
      pillSnapTimer = null;
    }
  }

  function applyPillDockedPosition() {
    if (!pillBtnEl || pillDragState) return;
    clearPillSnapTimer();
    pillBtnEl.classList.remove("is-snapping");
    const pos = normalizePillPosition(latestStore.pillPosition);
    const y = clampPillY(pos.y, pillBtnEl.offsetHeight || 38);
    pillBtnEl.dataset.side = pos.side;
    pillBtnEl.style.top = `${y}px`;
    if (pos.side === "left") {
      pillBtnEl.style.left = `${PILL_EDGE_GAP}px`;
      pillBtnEl.style.right = "auto";
    } else {
      pillBtnEl.style.right = `${PILL_EDGE_GAP}px`;
      pillBtnEl.style.left = "auto";
    }
  }

  function onPillWindowResize() {
    if (!pillBtnEl || !pillVisible || pillDragState) return;
    applyPillDockedPosition();
  }

  function detachPillDragListeners() {
    window.removeEventListener("pointermove", onPillPointerMove);
    window.removeEventListener("pointerup", onPillPointerUp);
    window.removeEventListener("pointercancel", onPillPointerUp);
  }

  function onPillPointerDown(e) {
    if (e.button !== 0 || !pillBtnEl || pillBtnEl.classList.contains("is-leaving")) return;
    if (e.target && typeof e.target.closest === "function" && e.target.closest("button")) return;
    detachPillDragListeners();
    const rect = pillBtnEl.getBoundingClientRect();
    pillDragState = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startLeft: rect.left,
      startTop: rect.top,
      curLeft: rect.left,
      curTop: rect.top,
      width: rect.width || pillBtnEl.offsetWidth || 160,
      height: rect.height || pillBtnEl.offsetHeight || 38,
      moved: false,
    };
    window.addEventListener("pointermove", onPillPointerMove, { passive: false });
    window.addEventListener("pointerup", onPillPointerUp);
    window.addEventListener("pointercancel", onPillPointerUp);
  }

  function onPillPointerMove(e) {
    if (!pillDragState || e.pointerId !== pillDragState.pointerId || !pillBtnEl) return;
    const dx = e.clientX - pillDragState.startX;
    const dy = e.clientY - pillDragState.startY;
    if (!pillDragState.moved) {
      if (Math.hypot(dx, dy) < PILL_DRAG_THRESHOLD) return;
      pillDragState.moved = true;
      clearPillSnapTimer();
      pillBtnEl.classList.remove("is-snapping");
      pillBtnEl.classList.add("is-dragging");
      pillBtnEl.style.left = `${Math.round(pillDragState.startLeft)}px`;
      pillBtnEl.style.right = "auto";
      pillBtnEl.style.top = `${Math.round(pillDragState.startTop)}px`;
      try {
        pillBtnEl.setPointerCapture(e.pointerId);
      } catch {}
    }
    e.preventDefault();
    const nextLeft = clampPillX(pillDragState.startLeft + dx, pillDragState.width);
    const nextTop = clampPillY(pillDragState.startTop + dy, pillDragState.height);
    pillDragState.curLeft = nextLeft;
    pillDragState.curTop = nextTop;
    pillBtnEl.style.left = `${nextLeft}px`;
    pillBtnEl.style.top = `${nextTop}px`;
  }

  function onPillPointerUp(e) {
    if (!pillDragState) return;
    if (e && e.pointerId !== undefined && e.pointerId !== pillDragState.pointerId) return;
    const state = pillDragState;
    pillDragState = null;
    detachPillDragListeners();
    if (pillBtnEl) {
      try {
        pillBtnEl.releasePointerCapture(state.pointerId);
      } catch {}
    }
    if (!state.moved || !pillBtnEl) return;

    pillSuppressClickUntil = Date.now() + 260;
    pillBtnEl.classList.remove("is-dragging");

    const vw = getViewportSize().width;
    const w = pillBtnEl.offsetWidth || state.width;
    const h = pillBtnEl.offsetHeight || state.height;
    const side = state.curLeft + w / 2 < vw / 2 ? "left" : "right";
    const targetTop = clampPillY(state.curTop, h);
    const targetLeft = side === "left" ? PILL_EDGE_GAP : Math.max(PILL_EDGE_GAP, Math.round(vw - w - PILL_EDGE_GAP));
    const nextPos = { side, y: targetTop };
    latestStore.pillPosition = nextPos;
    if (typeof chrome !== "undefined" && chrome.storage?.local) {
      chrome.storage.local.set({ pillPosition: nextPos }).catch(() => {});
    }

    if (prefersReducedMotion()) {
      applyPillDockedPosition();
      return;
    }

    pillBtnEl.dataset.side = side;
    pillBtnEl.classList.add("is-snapping");
    void pillBtnEl.offsetWidth;
    pillBtnEl.style.left = `${targetLeft}px`;
    pillBtnEl.style.right = "auto";
    pillBtnEl.style.top = `${targetTop}px`;
    clearPillSnapTimer();
    pillSnapTimer = setTimeout(() => {
      pillSnapTimer = null;
      applyPillDockedPosition();
    }, PILL_SNAP_ANIM_MS + 20);
  }

  function stopPillLoop() {
    if (pillTickTimer !== null) {
      clearTimeout(pillTickTimer);
      pillTickTimer = null;
    }
  }

  function schedulePillTick(delayMs) {
    stopPillLoop();
    if (document.hidden || !pillVisible || openState) return;
    pillTickTimer = setTimeout(() => {
      pillTickTimer = null;
      if (!pillVisible || openState || document.hidden) return;
      renderPillFrame();
    }, delayMs);
  }

  function destroyPillDom() {
    stopPillLoop();
    clearPillSnapTimer();
    detachPillDragListeners();
    pillDragState = null;
    if (pillResizeBound) {
      window.removeEventListener("resize", onPillWindowResize);
      pillResizeBound = false;
    }
    if (pillHideTimer) {
      clearTimeout(pillHideTimer);
      pillHideTimer = null;
    }
    if (pillDoneTimer) {
      clearTimeout(pillDoneTimer);
      pillDoneTimer = null;
    }
    if (pillHostEl && pillHostEl.parentNode) {
      pillHostEl.parentNode.removeChild(pillHostEl);
    }
    pillHostEl = null;
    pillBtnEl = null;
    pillRingArcEl = null;
    pillGlyphEl = null;
    pillTextEl = null;
    pillSubEl = null;
    pillPauseBtnEl = null;
    pillBarFillEl = null;
    pillVisible = false;
    pillLastRender = null;
  }

  function hidePill(immediate = false) {
    stopPillLoop();
    if (!pillHostEl) {
      pillVisible = false;
      return;
    }
    pillVisible = false;
    if (immediate || !pillBtnEl || prefersReducedMotion()) {
      destroyPillDom();
      return;
    }
    pillBtnEl.classList.remove("is-visible");
    pillBtnEl.classList.add("is-leaving");
    if (pillHideTimer) clearTimeout(pillHideTimer);
    pillHideTimer = setTimeout(destroyPillDom, PILL_HIDE_ANIM_MS);
  }

  function ensurePillDom() {
    if (pillHostEl && pillHostEl.isConnected && pillBtnEl) return;
    destroyPillDom();
    const stale = document.getElementById(PILL_HOST_ID);
    if (stale && stale.parentNode) stale.parentNode.removeChild(stale);

    pillHostEl = document.createElement("div");
    pillHostEl.id = PILL_HOST_ID;
    pillHostEl.setAttribute("data-ego-tab-grouper-pill", "true");
    pillHostEl.style.cssText =
      "all: initial !important; position: fixed !important; inset: 0 !important; z-index: 2147483646 !important; pointer-events: none !important; display: block !important;";

    const shadow = pillHostEl.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = `
      :host {
        all: initial;
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif;
      }
      .ego-pill {
        --pill-accent: #4d6b1c;
        --pill-tint: rgba(116, 152, 46, 0.14);
        --pill-bg: rgba(250, 249, 246, 0.86);
        --pill-fg: #18181b;
        --pill-sub: #52525b;
        --pill-border: rgba(20, 20, 22, 0.10);
        --pill-track: rgba(20, 20, 22, 0.08);
        position: fixed;
        top: ${PILL_TOP_GAP}px;
        right: ${PILL_EDGE_GAP}px;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        height: 36px;
        max-width: min(320px, calc(100vw - 32px));
        padding: 0 10px 0 11px;
        border-radius: 999px;
        background: var(--pill-bg);
        color: var(--pill-fg);
        border: 1px solid var(--pill-border);
        box-shadow:
          0 12px 32px -6px rgba(0, 0, 0, 0.18),
          0 2px 8px rgba(0, 0, 0, 0.08),
          inset 0 1px 0 rgba(255, 255, 255, 0.65);
        backdrop-filter: blur(18px) saturate(145%);
        -webkit-backdrop-filter: blur(18px) saturate(145%);
        pointer-events: auto;
        cursor: grab;
        touch-action: none;
        user-select: none;
        overflow: hidden;
        opacity: 0;
        transform: translateY(-8px) scale(0.94);
        transition:
          opacity 200ms cubic-bezier(0.22, 1, 0.36, 1),
          transform 220ms cubic-bezier(0.22, 1, 0.36, 1),
          box-shadow 180ms ease,
          border-color 180ms ease;
      }
      .ego-pill[data-theme="dark"] {
        --pill-bg: rgba(24, 24, 28, 0.84);
        --pill-fg: #f4f4f6;
        --pill-sub: #a1a1aa;
        --pill-border: rgba(255, 255, 255, 0.13);
        --pill-track: rgba(255, 255, 255, 0.12);
        box-shadow:
          0 14px 36px -6px rgba(0, 0, 0, 0.56),
          0 3px 10px rgba(0, 0, 0, 0.28),
          inset 0 1px 0 rgba(255, 255, 255, 0.10);
      }
      .ego-pill.is-visible {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
      .ego-pill.is-leaving {
        opacity: 0;
        transform: translateY(-6px) scale(0.95);
        transition:
          opacity ${PILL_HIDE_ANIM_MS}ms ease-out,
          transform ${PILL_HIDE_ANIM_MS}ms ease-out;
        pointer-events: none;
      }
      .ego-pill:not(.is-dragging):hover {
        border-color: color-mix(in srgb, var(--pill-accent) 44%, var(--pill-border));
        transform: translateY(-1px) scale(1);
      }
      .ego-pill.is-dragging {
        cursor: grabbing;
        transform: scale(1.02);
        border-color: color-mix(in srgb, var(--pill-accent) 52%, var(--pill-border));
        box-shadow:
          0 18px 42px -6px rgba(0, 0, 0, 0.28),
          0 4px 14px rgba(0, 0, 0, 0.12),
          inset 0 1px 0 rgba(255, 255, 255, 0.72);
        transition:
          box-shadow 140ms ease,
          border-color 140ms ease;
      }
      .ego-pill[data-theme="dark"].is-dragging {
        box-shadow:
          0 22px 48px -6px rgba(0, 0, 0, 0.68),
          0 6px 16px rgba(0, 0, 0, 0.36),
          inset 0 1px 0 rgba(255, 255, 255, 0.14);
      }
      .ego-pill.is-snapping {
        transition:
          left ${PILL_SNAP_ANIM_MS}ms cubic-bezier(0.22, 1, 0.36, 1),
          top ${PILL_SNAP_ANIM_MS}ms cubic-bezier(0.22, 1, 0.36, 1),
          transform 220ms cubic-bezier(0.22, 1, 0.36, 1),
          box-shadow 180ms ease,
          border-color 180ms ease;
      }
      .ego-pill.is-urgent {
        --pill-accent: #e53935;
        --pill-tint: rgba(229, 57, 53, 0.16);
      }
      .ego-pill.is-done {
        --pill-accent: #16a34a;
        --pill-tint: rgba(22, 163, 74, 0.14);
      }
      .ego-pill-icon {
        position: relative;
        width: 18px;
        height: 18px;
        flex: 0 0 18px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .ego-pill-svg {
        width: 18px;
        height: 18px;
        transform: rotate(-90deg);
        overflow: visible;
      }
      .ego-pill-svg.is-spinning {
        animation: egoPillSpin 1.35s linear infinite;
      }
      @keyframes egoPillSpin {
        from { transform: rotate(-90deg); }
        to { transform: rotate(270deg); }
      }
      .ego-pill-track {
        fill: none;
        stroke: var(--pill-track);
        stroke-width: 2.2;
      }
      .ego-pill-arc {
        fill: none;
        stroke: var(--pill-accent);
        stroke-width: 2.2;
        stroke-linecap: round;
        transition: stroke-dashoffset 120ms linear, stroke 180ms ease;
      }
      .ego-pill-glyph {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 9px;
        font-weight: 700;
        color: var(--pill-accent);
        pointer-events: none;
      }
      .ego-pill-copy {
        display: inline-flex;
        align-items: baseline;
        gap: 6px;
        min-width: 0;
        white-space: nowrap;
      }
      .ego-pill-title {
        font-size: 12px;
        font-weight: 600;
        letter-spacing: -0.01em;
        line-height: 1;
        color: var(--pill-fg);
      }
      .ego-pill-sub {
        font-size: 11px;
        font-weight: 500;
        font-variant-numeric: tabular-nums;
        line-height: 1;
        color: var(--pill-accent);
      }
      .ego-pill-action {
        appearance: none;
        border: 0;
        height: 22px;
        padding: 0 9px;
        border-radius: 999px;
        background: var(--pill-tint);
        color: var(--pill-accent);
        font: 600 11px/22px inherit;
        cursor: pointer;
        flex: 0 0 auto;
        transition: background 140ms ease, transform 120ms ease;
      }
      .ego-pill-action:hover {
        background: color-mix(in srgb, var(--pill-accent) 24%, transparent);
      }
      .ego-pill-action:active {
        transform: scale(0.95);
      }
      .ego-pill-action[hidden] {
        display: none;
      }
      .ego-pill-close {
        appearance: none;
        border: 0;
        width: 20px;
        height: 20px;
        padding: 0;
        border-radius: 999px;
        background: transparent;
        color: var(--pill-sub);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 13px;
        line-height: 1;
        cursor: pointer;
        flex: 0 0 20px;
        transition: background 140ms ease, color 140ms ease;
      }
      .ego-pill-close:hover {
        background: var(--pill-track);
        color: var(--pill-fg);
      }
      .ego-pill-bar {
        position: absolute;
        left: 10px;
        right: 10px;
        bottom: 0;
        height: 2px;
        border-radius: 2px;
        background: var(--pill-track);
        overflow: hidden;
        pointer-events: none;
      }
      .ego-pill-bar-fill {
        height: 100%;
        width: 100%;
        transform-origin: left center;
        background: var(--pill-accent);
        border-radius: 2px;
        transition: transform 200ms linear;
        will-change: transform;
      }
      .ego-pill.is-countdown .ego-pill-bar-fill {
        transition: transform 80ms linear;
      }
      @media (prefers-reduced-motion: reduce) {
        .ego-pill,
        .ego-pill.is-leaving,
        .ego-pill.is-snapping,
        .ego-pill-svg.is-spinning {
          animation: none;
          transition: none;
          transform: none;
        }
      }
    `;

    pillBtnEl = document.createElement("div");
    pillBtnEl.className = "ego-pill";
    pillBtnEl.setAttribute("role", "status");
    pillBtnEl.setAttribute("aria-live", "polite");
    pillBtnEl.title = "点击展开面板 · 拖动可调整位置";

    const iconWrap = document.createElement("span");
    iconWrap.className = "ego-pill-icon";
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 20 20");
    svg.classList.add("ego-pill-svg");
    const track = document.createElementNS(svgNS, "circle");
    track.setAttribute("cx", "10");
    track.setAttribute("cy", "10");
    track.setAttribute("r", "7.5");
    track.classList.add("ego-pill-track");
    pillRingArcEl = document.createElementNS(svgNS, "circle");
    pillRingArcEl.setAttribute("cx", "10");
    pillRingArcEl.setAttribute("cy", "10");
    pillRingArcEl.setAttribute("r", "7.5");
    pillRingArcEl.classList.add("ego-pill-arc");
    const circum = 2 * Math.PI * 7.5;
    pillRingArcEl.setAttribute("stroke-dasharray", circum.toFixed(2));
    pillRingArcEl.setAttribute("stroke-dashoffset", circum.toFixed(2));
    svg.append(track, pillRingArcEl);

    pillGlyphEl = document.createElement("span");
    pillGlyphEl.className = "ego-pill-glyph";
    iconWrap.append(svg, pillGlyphEl);

    const copy = document.createElement("span");
    copy.className = "ego-pill-copy";
    pillTextEl = document.createElement("span");
    pillTextEl.className = "ego-pill-title";
    pillSubEl = document.createElement("span");
    pillSubEl.className = "ego-pill-sub";
    copy.append(pillTextEl, pillSubEl);

    pillPauseBtnEl = document.createElement("button");
    pillPauseBtnEl.type = "button";
    pillPauseBtnEl.className = "ego-pill-action";
    pillPauseBtnEl.textContent = "暂停";
    pillPauseBtnEl.hidden = true;
    pillPauseBtnEl.addEventListener("click", (e) => {
      e.stopPropagation();
      const planId = latestStore.pendingPlan?.planId || latestStore.autoApplyState?.planId || "";
      chrome.runtime.sendMessage({
        type: "PAUSE_AUTO_APPLY",
        payload: { planId, reason: "已从迷你胶囊暂停自动确认。" },
      }).catch(() => {});
    });

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "ego-pill-close";
    closeBtn.setAttribute("aria-label", "隐藏进度胶囊");
    closeBtn.title = "仅隐藏胶囊（后台继续运行）";
    closeBtn.textContent = "×";
    closeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const key = getActiveRunKey();
      latestStore.pillDismissedKey = key;
      if (key && chrome.storage?.local) {
        chrome.storage.local.set({ pillDismissedKey: key }).catch(() => {});
      }
      hidePill();
    });

    const bar = document.createElement("span");
    bar.className = "ego-pill-bar";
    pillBarFillEl = document.createElement("span");
    pillBarFillEl.className = "ego-pill-bar-fill";
    bar.appendChild(pillBarFillEl);

    pillBtnEl.append(iconWrap, copy, pillPauseBtnEl, closeBtn, bar);
    pillBtnEl.addEventListener("pointerdown", onPillPointerDown);
    pillBtnEl.addEventListener("click", (e) => {
      if (Date.now() < pillSuppressClickUntil || pillDragState?.moved) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      open();
    });

    shadow.append(style, pillBtnEl);
    (document.documentElement || document.body).appendChild(pillHostEl);
    applyPillDockedPosition();
    if (!pillResizeBound) {
      window.addEventListener("resize", onPillWindowResize);
      pillResizeBound = true;
    }
  }

  function renderPillFrame() {
    const now = Date.now();
    const mode = computePillMode(latestStore, now);
    if (mode === "hidden") {
      hidePill();
      return;
    }
    if (pillHideTimer) {
      clearTimeout(pillHideTimer);
      pillHideTimer = null;
    }
    ensurePillDom();

    const dark = isDarkResolved();
    const paletteKey = latestStore.themePalette || "botanical";
    const pal = PILL_PALETTES[paletteKey] || PILL_PALETTES.botanical;
    const svgEl = pillRingArcEl?.parentElement;
    const circum = 2 * Math.PI * 7.5;

    let title = "";
    let sub = "";
    let glyph = "";
    let pauseHidden = true;
    let spinning = false;
    let urgent = false;
    let done = false;
    let arcOffset = "0";
    let barScale = "1";

    if (mode === "running") {
      const pct = computeSmoothPct(latestStore, now);
      const ratio = pct / 100;
      title = "AI 扫描中";
      sub = `${pct}%`;
      spinning = true;
      arcOffset = (circum * (1 - Math.max(0.22, ratio * 0.78))).toFixed(2);
      barScale = Math.max(0.06, ratio).toFixed(4);
    } else if (mode === "countdown") {
      const remainMs = Math.max(0, (latestStore.autoApplyState?.deadline || 0) - now);
      const remainSec = Math.max(1, Math.ceil(remainMs / 1000));
      const ratio = Math.max(0, Math.min(1, remainMs / AUTO_APPLY_DURATION_MS));
      urgent = remainMs <= 3200;
      title = "自动分组";
      sub = `${remainSec}s`;
      pauseHidden = false;
      arcOffset = (circum * (1 - Math.max(0.04, ratio))).toFixed(2);
      barScale = ratio.toFixed(4);
    } else if (mode === "paused") {
      title = "预览已就绪";
      sub = "待确认";
      glyph = "||";
    } else if (mode === "done") {
      done = true;
      title = "分组已完成";
      glyph = "✓";
      if (!pillDoneTimer) {
        const left = Math.max(200, DONE_PILL_TTL_MS - (now - (latestStore.jobUpdatedAt || now)));
        pillDoneTimer = setTimeout(() => {
          pillDoneTimer = null;
          renderPillFrame();
        }, left);
      }
    }

    const prev = pillLastRender || {};
    const themeKey = dark ? "dark" : "light";
    if (prev.themeKey !== themeKey || prev.paletteKey !== paletteKey) {
      pillBtnEl.dataset.theme = themeKey;
      pillBtnEl.style.setProperty("--pill-accent", dark ? pal.darkAccent : pal.lightAccent);
      pillBtnEl.style.setProperty("--pill-tint", dark ? pal.darkTint : pal.lightTint);
    }
    pillBtnEl.classList.remove("is-leaving");
    if (prev.mode !== mode) pillBtnEl.classList.toggle("is-countdown", mode === "countdown");
    if (prev.urgent !== urgent) pillBtnEl.classList.toggle("is-urgent", urgent);
    if (prev.done !== done) pillBtnEl.classList.toggle("is-done", done);
    if (prev.spinning !== spinning) svgEl?.classList.toggle("is-spinning", spinning);
    if (prev.title !== title) pillTextEl.textContent = title;
    if (prev.sub !== sub) pillSubEl.textContent = sub;
    if (prev.glyph !== glyph) pillGlyphEl.textContent = glyph;
    if (prev.pauseHidden !== pauseHidden) pillPauseBtnEl.hidden = pauseHidden;
    if (prev.arcOffset !== arcOffset) pillRingArcEl.setAttribute("stroke-dashoffset", arcOffset);
    if (prev.barScale !== barScale) pillBarFillEl.style.transform = `scaleX(${barScale})`;

    const pos = normalizePillPosition(latestStore.pillPosition);
    const posKey = `${pos.side}:${Math.round(pos.y)}`;
    if (!pillDragState && !pillSnapTimer && prev.posKey !== posKey) {
      applyPillDockedPosition();
    }

    pillLastRender = {
      mode,
      themeKey,
      paletteKey,
      posKey,
      urgent,
      done,
      spinning,
      title,
      sub,
      glyph,
      pauseHidden,
      arcOffset,
      barScale,
    };

    if (!pillVisible) {
      pillVisible = true;
      requestAnimationFrame(() => {
        if (pillBtnEl && pillVisible) pillBtnEl.classList.add("is-visible");
      });
    }

    if (mode === "running") {
      schedulePillTick(250);
    } else if (mode === "countdown") {
      schedulePillTick(80);
    } else {
      stopPillLoop();
    }
  }

  async function syncPillFromStorage() {
    if (typeof chrome === "undefined" || !chrome.storage?.local) return;
    try {
      const data = await chrome.storage.local.get([
        "themePalette",
        "themeMode",
        "jobState",
        "jobMessage",
        "jobProgress",
        "jobProgressCap",
        "jobStartedAt",
        "jobStageStartedAt",
        "jobUpdatedAt",
        "pendingPlan",
        "autoApplyState",
        "pillDismissedKey",
        "pillPosition",
      ]);
      latestStore = { ...latestStore, ...data };
      renderPillFrame();
    } catch {}
  }

  function onWindowMessage(event) {
    if (!iframeEl || event.source !== iframeEl.contentWindow || event.origin !== EXT_ORIGIN) return;
    const data = event.data;
    if (!data || typeof data !== "object") return;

    if (data.type === "EGO_POPUP_METRICS") {
      if (shellEl) {
        shellEl.dataset.theme = data.isDark ? "dark" : "light";
        if (typeof data.bg === "string" && data.bg.trim()) {
          shellEl.style.background = data.bg.trim();
        }
      }
      if (typeof data.height === "number" && data.height > 0) {
        applyShellHeight(data.height, !hasFirstMetrics);
        hasFirstMetrics = true;
      }
      return;
    }

    if (data.type === "EGO_POPUP_CLOSE") {
      close();
    }
  }

  function onWindowKeyDown(event) {
    if (!openState) return;
    if (event.key === "Escape") {
      event.stopPropagation();
      close();
    }
  }

  function onWindowResize() {
    if (!openState || !shellEl) return;
    applyShellHeight(lastDesiredHeight, true);
  }

  function destroyDom() {
    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
    window.removeEventListener("message", onWindowMessage);
    window.removeEventListener("keydown", onWindowKeyDown, true);
    window.removeEventListener("resize", onWindowResize);
    if (hostEl && hostEl.parentNode) {
      hostEl.parentNode.removeChild(hostEl);
    }
    hostEl = null;
    shellEl = null;
    iframeEl = null;
    hasFirstMetrics = false;
  }

  function close() {
    if (!openState && !hostEl) return;
    openState = false;
    if (!shellEl || prefersReducedMotion()) {
      destroyDom();
      syncPillFromStorage();
      return;
    }
    shellEl.classList.remove("is-open");
    shellEl.classList.add("is-closing");
    if (closeTimer) clearTimeout(closeTimer);
    closeTimer = setTimeout(() => {
      destroyDom();
      syncPillFromStorage();
    }, CLOSE_ANIM_MS);
  }

  function open() {
    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
    hidePill(true);
    if (openState && hostEl && hostEl.isConnected) return;
    destroyDom();

    const existing = document.getElementById(HOST_ID);
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);

    const isSystemDark = isDarkResolved();
    hostEl = document.createElement("div");
    hostEl.id = HOST_ID;
    hostEl.setAttribute("data-ego-tab-grouper", "true");
    hostEl.style.cssText =
      "all: initial !important; position: fixed !important; inset: 0 !important; z-index: 2147483647 !important; pointer-events: none !important; display: block !important;";

    const shadow = hostEl.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = `
      :host {
        all: initial;
        position: fixed;
        inset: 0;
        z-index: 2147483647;
        pointer-events: none;
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif;
      }
      .ego-backdrop {
        position: fixed;
        inset: 0;
        background: transparent;
        pointer-events: auto;
      }
      .ego-shell {
        position: fixed;
        top: 12px;
        right: 16px;
        width: ${PANEL_WIDTH}px;
        max-width: calc(100vw - 24px);
        height: ${clampHeight(DEFAULT_HEIGHT)}px;
        max-height: calc(100vh - ${VIEWPORT_MARGIN}px);
        border-radius: 18px;
        overflow: hidden;
        pointer-events: auto;
        background: ${isSystemDark ? "#18171a" : "#f2f0ec"};
        box-shadow:
          0 24px 64px -12px rgba(0, 0, 0, 0.36),
          0 8px 24px -6px rgba(0, 0, 0, 0.16),
          0 0 0 1px rgba(20, 20, 22, 0.09);
        transform-origin: top right;
        opacity: 0;
        transform: translateY(-8px) scale(0.984);
        transition:
          opacity 180ms cubic-bezier(0.22, 1, 0.36, 1),
          transform 180ms cubic-bezier(0.22, 1, 0.36, 1),
          height 170ms cubic-bezier(0.22, 1, 0.36, 1);
        will-change: opacity, transform;
        isolation: isolate;
      }
      .ego-shell[data-theme="dark"] {
        box-shadow:
          0 28px 72px -12px rgba(0, 0, 0, 0.62),
          0 10px 28px -6px rgba(0, 0, 0, 0.36),
          0 0 0 1px rgba(255, 255, 255, 0.12);
      }
      .ego-shell.no-height-anim {
        transition:
          opacity 180ms cubic-bezier(0.22, 1, 0.36, 1),
          transform 180ms cubic-bezier(0.22, 1, 0.36, 1);
      }
      .ego-shell.is-open {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
      .ego-shell.is-closing {
        opacity: 0;
        transform: translateY(-6px) scale(0.988);
        transition:
          opacity ${CLOSE_ANIM_MS}ms ease-out,
          transform ${CLOSE_ANIM_MS}ms ease-out;
        pointer-events: none;
      }
      .ego-frame {
        display: block;
        width: 100%;
        height: 100%;
        border: 0;
        margin: 0;
        padding: 0;
        border-radius: 18px;
        background: transparent;
        color-scheme: normal;
      }
      @media (prefers-reduced-motion: reduce) {
        .ego-shell,
        .ego-shell.is-closing {
          transition: none;
          transform: none;
        }
      }
    `;

    const backdrop = document.createElement("div");
    backdrop.className = "ego-backdrop";
    backdrop.addEventListener("pointerdown", () => close());

    shellEl = document.createElement("div");
    shellEl.className = "ego-shell";
    shellEl.dataset.theme = isSystemDark ? "dark" : "light";

    iframeEl = document.createElement("iframe");
    iframeEl.className = "ego-frame";
    iframeEl.title = "AI 标签分组";
    iframeEl.setAttribute("allow", "clipboard-write");
    iframeEl.src = IFRAME_URL;

    shellEl.appendChild(iframeEl);
    shadow.append(style, backdrop, shellEl);
    (document.documentElement || document.body).appendChild(hostEl);

    openState = true;
    window.addEventListener("message", onWindowMessage);
    window.addEventListener("keydown", onWindowKeyDown, true);
    window.addEventListener("resize", onWindowResize);

    requestAnimationFrame(() => {
      if (shellEl && openState) {
        shellEl.classList.add("is-open");
      }
    });
  }

  function toggle() {
    if (openState && hostEl && hostEl.isConnected) {
      close();
    } else {
      open();
    }
  }

  const controller = {
    open,
    close,
    toggle,
    syncPill: syncPillFromStorage,
    isOpen: () => Boolean(openState && hostEl && hostEl.isConnected),
    isPillVisible: () => Boolean(pillVisible && pillHostEl && pillHostEl.isConnected),
  };

  window[CONTROLLER_KEY] = controller;

  if (typeof chrome !== "undefined" && chrome.storage?.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      let touched = false;
      for (const k of [
        "themePalette",
        "themeMode",
        "jobState",
        "jobMessage",
        "jobProgress",
        "jobProgressCap",
        "jobStartedAt",
        "jobStageStartedAt",
        "jobUpdatedAt",
        "pendingPlan",
        "autoApplyState",
        "pillDismissedKey",
        "pillPosition",
      ]) {
        if (k in changes) {
          latestStore[k] = changes[k].newValue;
          touched = true;
        }
      }
      if (touched) {
        renderPillFrame();
      }
    });
  }

  if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (msg?.type === "EGO_TOGGLE_FLOATING") {
        toggle();
        sendResponse({ ok: true, open: controller.isOpen() });
        return false;
      }
      if (msg?.type === "EGO_CLOSE_FLOATING") {
        close();
        sendResponse({ ok: true, open: false });
        return false;
      }
      if (msg?.type === "EGO_SYNC_PILL") {
        syncPillFromStorage();
        sendResponse({ ok: true, pill: controller.isPillVisible() });
        return false;
      }
    });
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopPillLoop();
    } else if (!openState) {
      renderPillFrame();
    }
  });

  if (initMode === "pill") {
    syncPillFromStorage();
  } else {
    open();
    syncPillFromStorage();
  }
})();
