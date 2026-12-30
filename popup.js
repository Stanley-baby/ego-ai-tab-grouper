const IS_EMBEDDED = new URLSearchParams(window.location.search).get("embedded") === "1";
window.addEventListener("resize", () => syncSegThumbs(true));
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => syncSegThumbs(true));
}

if (IS_EMBEDDED) {
  document.documentElement.classList.add("is-embedded");
}
let embeddedSyncRaf = null;

function postEmbeddedMetrics() {
  if (!IS_EMBEDDED || window.parent === window) return;
  if (embeddedSyncRaf) cancelAnimationFrame(embeddedSyncRaf);
  embeddedSyncRaf = requestAnimationFrame(() => {
    embeddedSyncRaf = null;
    const header = document.querySelector("body > header");
    const main = document.querySelector("body > main");
    const height = Math.ceil(
      (header ? header.getBoundingClientRect().height : 0) +
        (main ? main.getBoundingClientRect().height : 0)
    );
    const bg = getComputedStyle(document.documentElement).getPropertyValue("--canvas").trim();
    try {
      window.parent.postMessage(
        {
          type: "EGO_POPUP_METRICS",
          height: height > 0 ? height : document.body.scrollHeight,
          isDark: !isEffectiveLightTheme(),
          bg,
        },
        "*"
      );
    } catch {}
  });
}

const els = {
  toggleAppearance: document.getElementById("toggleAppearance"),
  appearancePanel: document.getElementById("appearancePanel"),
  demoScanBtn: document.getElementById("demoScanBtn"),
  toggleConfig: document.getElementById("toggleConfig"),
  configModelLabel: document.getElementById("configModelLabel"),
  configPanel: document.getElementById("configPanel"),
  toggleKeyVisibility: document.getElementById("toggleKeyVisibility"),
  eyeIcon: document.getElementById("eyeIcon"),
  baseUrl: document.getElementById("baseUrl"),
  apiKey: document.getElementById("apiKey"),
  model: document.getElementById("model"),
  thinkingWrap: document.getElementById("thinkingWrap"),
  enableThinking: document.getElementById("enableThinking"),
  keepExisting: document.getElementById("keepExisting"),
  autoCollapse: document.getElementById("autoCollapse"),
  autoApply: document.getElementById("autoApply"),
  heroCard: document.getElementById("heroCard"),
  scanStage: document.getElementById("scanStage"),
  scanTag: document.getElementById("scanTag"),
  scanStageText: document.getElementById("scanStageText"),
  scanTimer: document.getElementById("scanTimer"),
  scanPct: document.getElementById("scanPct"),
  scanPixelGrid: document.getElementById("scanPixelGrid"),
  scanFootText: document.getElementById("scanFootText"),
  statTotal: document.getElementById("statTotal"),
  statGrouped: document.getElementById("statGrouped"),
  statUngrouped: document.getElementById("statUngrouped"),
  statGroupsBadge: document.getElementById("statGroupsBadge"),
  statProgressFill: document.getElementById("statProgressFill"),
  run: document.getElementById("run"),
  runLabel: document.getElementById("runLabel"),
  ungroup: document.getElementById("ungroup"),
  previewCollapse: document.getElementById("previewCollapse"),
  previewBox: document.getElementById("previewBox"),
  previewMeta: document.getElementById("previewMeta"),
  autoApplySlot: document.getElementById("autoApplySlot"),
  autoApplyBar: document.getElementById("autoApplyBar"),
  autoApplyText: document.getElementById("autoApplyText"),
  pauseAutoApply: document.getElementById("pauseAutoApply"),
  pixelFuseSlot: document.getElementById("pixelFuseSlot"),
  pixelFuseBar: document.getElementById("pixelFuseBar"),
  pxCdLed: document.getElementById("pxCdLed"),
  pxCdTitle: document.getElementById("pxCdTitle"),
  pxCdClock: document.getElementById("pxCdClock"),
  pxCdPause: document.getElementById("pxCdPause"),
  pxCdGrid: document.getElementById("pxCdGrid"),
  pxCdBlocks: document.getElementById("pxCdBlocks"),
  previewList: document.getElementById("previewList"),
  applyPlan: document.getElementById("applyPlan"),
  applyPlanBar: document.getElementById("applyPlanBar"),
  applyPlanLabel: document.getElementById("applyPlanLabel"),
  applyPlanLabelSolid: document.getElementById("applyPlanLabelSolid"),
  btnPxBg: document.getElementById("btnPxBg"),
  btnPxTicks: document.getElementById("btnPxTicks"),
  dissolveCanvas: document.getElementById("dissolveCanvas"),
  emberCanvas: document.getElementById("emberCanvas"),
  discardPlan: document.getElementById("discardPlan"),
  bentoTools: document.getElementById("bentoTools"),
  scanDupes: document.getElementById("scanDupes"),
  closeDupes: document.getElementById("closeDupes"),
  exportSnapshot: document.getElementById("exportSnapshot"),
  undo: document.getElementById("undo"),
  cancel: document.getElementById("cancel"),
  statusCard: document.getElementById("statusCard"),
  status: document.getElementById("status"),
};

const paletteButtons = Array.from(document.querySelectorAll("[data-palette-opt]"));
const modeButtons = Array.from(document.querySelectorAll("[data-mode-opt]"));
const scanButtons = Array.from(document.querySelectorAll("[data-scan-opt]"));
const countdownButtons = Array.from(document.querySelectorAll("[data-countdown-opt]"));
const soundButtons = Array.from(document.querySelectorAll("[data-sound-opt]"));
const segGroups = Array.from(document.querySelectorAll(".seg-group"));
const scanPanelEl = document.querySelector(".scan-panel");

const COLOR_HEX = {
  grey: "#9a958d",
  blue: "#5b9bf8",
  red: "#ef665b",
  yellow: "#e7c94c",
  green: "#6ac96f",
  pink: "#e87aa4",
  purple: "#b282f0",
  cyan: "#5cc8dc",
  orange: "#f09b4e",
};

const THEME_CACHE_KEY = "egoTabGrouperThemeMode";
const APPEARANCE_CACHE_KEY = "egoTabGrouperAppearance";
const PALETTE_DEFAULT_SCAN = {
  botanical: "matrix",
  glass: "beam",
  nothing: "telemetry",
  retro: "fizz",
};

let themeMode = "auto";
let themePalette = "botanical";
let scanStyle = "auto";
let countdownStyle = "default";
let soundMode = "soft";
let idleGroupedPct = 0;

let pendingDupeIds = [];
let pendingPlan = null;
let tickTimer = null;
let countdownUiTimer = null;
let currentState = "idle";
let currentMessage = "";
let currentProgress = 0;
let currentProgressCap = 0;
let currentStartedAt = 0;
let currentStageStartedAt = 0;
let hasSnapshot = false;
let autoApplyState = null;
let renderedPlanKey = "";
const AUTO_APPLY_DURATION_MS = 10000;

let demoCountdownActive = false;
let demoCountdownPlan = null;
let demoCountdownState = null;
let demoCountdownCloseTimer = null;
let demoCountdownLastTickSec = 0;

// Countdown visual engine state (initialized before applyAppearance to avoid TDZ)
let countdownRafId = null;
let cdLastFrameTs = 0;
let cdLastPixelPaintTs = 0;
let cdTick = 0;
let cdClock = 0;
let pxFuseCells = [];
const pxFuseNoise = new Float32Array(40);
let btnPxCells = [];
let btnPxTickEls = [];
const btnPxNoise = new Float32Array(72);
let dissolveParticles = [];
let emberParticles = [];
let emberRng = 9021047;
let emberColorCacheKey = "";
let emberColors = {
  primary: [242, 114, 52],
  bright: [248, 134, 78],
  accent: [255, 206, 134],
  core: [255, 248, 232],
};
let emberSprites = null;
let emberBodyBuffer = null;
let dissolveBodyBuffer = null;
let themeSwitchTimer = null;
let previewSettleTimer = null;
let cdStyleSwitchAt = 0;

const DEMO_SCAN_DURATION_MS = 2600;
let demoScanActive = false;
let demoScanStartAt = 0;
let scanRafId = null;
let lastPixelFrameAt = 0;
let lastFizzNoiseAt = 0;
const fizzNoiseMap = new Float32Array(32 * 4);
let pixelGridKey = "";
let pixelCells = [];
let scanRunId = 0;
let lastRealPct = 0;

function normalizeThemeMode(v) {
  return v === "light" || v === "dark" ? v : "auto";
}

function normalizePalette(v) {
  return v === "glass" || v === "nothing" || v === "retro" ? v : "botanical";
}

function normalizeScanStyle(v) {
  return v === "matrix" || v === "beam" || v === "telemetry" || v === "fizz" ? v : "auto";
}

function normalizeCountdownStyle(v) {
  return v === "pixel-bar" || v === "pixel-btn" || v === "dissolve" || v === "ember" ? v : "default";
}

function normalizeSoundMode(v) {
  return v === "off" || v === "crisp" ? v : "soft";
}

function playLocalSound(cue, meta = {}) {
  try {
    if (globalThis.EgoSoundEngine && typeof globalThis.EgoSoundEngine.play === "function") {
      return globalThis.EgoSoundEngine.play(cue, {
        palette: themePalette,
        mode: soundMode,
        ...meta,
      });
    }
  } catch {}
  return false;
}

function isEffectiveLightTheme() {
  if (themeMode === "light") return true;
  if (themeMode === "dark") return false;
  return Boolean(window.matchMedia && !window.matchMedia("(prefers-color-scheme: dark)").matches);
}

function prefersReducedMotion() {
  return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}

function resolveEffectiveScanStyle() {
  return scanStyle === "auto" ? PALETTE_DEFAULT_SCAN[themePalette] || "matrix" : scanStyle;
}

function triggerThemeTransition() {
  if (prefersReducedMotion()) return;
  document.documentElement.classList.add("is-theme-switching");
  if (themeSwitchTimer) clearTimeout(themeSwitchTimer);
  themeSwitchTimer = setTimeout(() => {
    themeSwitchTimer = null;
    document.documentElement.classList.remove("is-theme-switching");
  }, 300);
}

function replayAnimClass(el, className) {
  if (!el || prefersReducedMotion()) return;
  el.classList.remove(className);
  void el.offsetWidth;
  el.classList.add(className);
}

function syncSegThumbs(instant = false) {
  for (const group of segGroups) {
    const thumb = group.querySelector(".seg-thumb");
    const active = group.querySelector(".seg-btn.is-active");
    if (!thumb || !active) continue;
    const width = active.offsetWidth;
    if (width <= 0) continue;
    const x = active.offsetLeft;
    const firstPaint = !thumb.classList.contains("is-ready");
    if (instant || firstPaint) {
      thumb.classList.add("is-instant");
    }
    thumb.style.width = `${width}px`;
    thumb.style.transform = `translateX(${x}px)`;
    thumb.classList.add("is-ready");
    if (instant || firstPaint) {
      void thumb.offsetWidth;
      thumb.classList.remove("is-instant");
    }
  }
}

function applyAppearance(next = {}) {
  if ("themeMode" in next) themeMode = normalizeThemeMode(next.themeMode);
  if ("themePalette" in next) themePalette = normalizePalette(next.themePalette);
  if ("scanStyle" in next) scanStyle = normalizeScanStyle(next.scanStyle);
  if ("countdownStyle" in next) countdownStyle = normalizeCountdownStyle(next.countdownStyle);
  if ("soundMode" in next) soundMode = normalizeSoundMode(next.soundMode);

  const effectiveScan = resolveEffectiveScanStyle();
  if (themeMode === "auto") {
    delete document.documentElement.dataset.theme;
  } else {
    document.documentElement.dataset.theme = themeMode;
  }
  document.documentElement.dataset.palette = themePalette;
  document.documentElement.dataset.scan = effectiveScan;
  document.documentElement.dataset.countdown = countdownStyle;
  document.documentElement.dataset.sound = soundMode;
  emberColorCacheKey = "";

  paletteButtons.forEach((btn) => {
    const active = btn.dataset.paletteOpt === themePalette;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
  modeButtons.forEach((btn) => {
    const active = btn.dataset.modeOpt === themeMode;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
  scanButtons.forEach((btn) => {
    const active = btn.dataset.scanOpt === scanStyle;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
  countdownButtons.forEach((btn) => {
    const active = btn.dataset.countdownOpt === countdownStyle;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
  soundButtons.forEach((btn) => {
    const active = btn.dataset.soundOpt === soundMode;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });

  if (typeof syncScanGridLayout === "function") {
    syncScanGridLayout();
  }
  syncSegThumbs(false);
  if (typeof renderAutoApplyUi === "function") {
    renderAutoApplyUi();
  }
  postEmbeddedMetrics();

  try {
    localStorage.setItem(THEME_CACHE_KEY, themeMode);
    localStorage.setItem(
      APPEARANCE_CACHE_KEY,
      JSON.stringify({ themeMode, themePalette, scanStyle, countdownStyle, soundMode })
    );
  } catch {}
}

function saveAppearance() {
  chrome.storage.local.set({ themeMode, themePalette, scanStyle, countdownStyle, soundMode });
}

function setAppearanceOpen(open) {
  if (open && typeof setConfigOpen === "function") setConfigOpen(false);
  els.appearancePanel.classList.toggle("is-open", open);
  els.toggleAppearance.setAttribute("aria-expanded", String(open));
  if (open) {
    requestAnimationFrame(() => syncSegThumbs(true));
  }
}

// Synchronous first-paint restore to avoid theme/palette flash on popup open
try {
  const cachedRaw = localStorage.getItem(APPEARANCE_CACHE_KEY);
  if (cachedRaw) {
    applyAppearance(JSON.parse(cachedRaw));
  } else {
    applyAppearance({ themeMode: localStorage.getItem(THEME_CACHE_KEY) || "auto" });
  }
} catch {
  applyAppearance({});
}

els.toggleAppearance.addEventListener("click", () => {
  stopAllDemoPreviews();
  setAppearanceOpen(!els.appearancePanel.classList.contains("is-open"));
  playLocalSound("tick");
});

paletteButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    triggerThemeTransition();
    applyAppearance({ themePalette: btn.dataset.paletteOpt });
    saveAppearance();
    replayAnimClass(scanPanelEl, "is-mode-switching");
    if (currentState !== "running") {
      startDemoScan();
      playLocalSound("scan_start");
    } else {
      playLocalSound("tick");
    }
  });
});

modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    triggerThemeTransition();
    applyAppearance({ themeMode: btn.dataset.modeOpt });
    saveAppearance();
    playLocalSound("tick");
  });
});

scanButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    applyAppearance({ scanStyle: btn.dataset.scanOpt });
    saveAppearance();
    replayAnimClass(scanPanelEl, "is-mode-switching");
    if (currentState !== "running") {
      startDemoScan();
      playLocalSound("scan_start");
    } else {
      playLocalSound("tick");
    }
  });
});

countdownButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const nextStyle = btn.dataset.countdownOpt;
    clearDemoCountdownCloseTimer();
    cdStyleSwitchAt = performance.now();
    applyAppearance({ countdownStyle: nextStyle });
    saveAppearance();
    playLocalSound("tick");
    emberParticles = [];
    dissolveParticles = [];
    replayAnimClass(els.applyPlan, "is-style-switching");
    if (!hasRealPreviewPlan() && currentState !== "running") {
      startDemoCountdownPreview();
    } else if (demoCountdownActive) {
      restartDemoCountdownClock();
    } else {
      renderAutoApplyUi();
    }
  });
});

soundButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const nextMode = normalizeSoundMode(btn.dataset.soundOpt);
    applyAppearance({ soundMode: nextMode });
    saveAppearance();
    if (nextMode !== "off") {
      playLocalSound("preview_sample");
    }
  });
});

els.demoScanBtn.addEventListener("click", () => {
  if (currentState === "running") return;
  if (demoScanActive) {
    stopDemoScan();
    playLocalSound("pause");
  } else {
    startDemoScan();
    playLocalSound("scan_start");
  }
});

async function refreshWindowStats() {
  try {
    const tabs = await chrome.tabs.query({ currentWindow: true });
    const total = tabs.length;
    const groupIds = new Set();
    let grouped = 0;
    for (const t of tabs) {
      if (t.groupId !== undefined && t.groupId !== -1) {
        grouped += 1;
        groupIds.add(t.groupId);
      }
    }
    const ungrouped = Math.max(0, total - grouped);
    const pct = total > 0 ? Math.round((grouped / total) * 100) : 0;
    idleGroupedPct = pct;
    els.statTotal.textContent = String(total);
    els.statGrouped.textContent = String(grouped);
    els.statUngrouped.textContent = String(ungrouped);
    els.statGroupsBadge.textContent = groupIds.size > 0 ? `${groupIds.size} 个分组` : "未建分组";
    if (!isScanVisualActive()) {
      els.statProgressFill.style.width = `${pct}%`;
    }
  } catch {
    idleGroupedPct = 0;
    els.statTotal.textContent = "--";
    els.statGrouped.textContent = "-";
    els.statUngrouped.textContent = "-";
    els.statGroupsBadge.textContent = "等待读取";
    if (!isScanVisualActive()) {
      els.statProgressFill.style.width = "0%";
    }
  }
}

const TRACKING_PARAMS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "spm", "fbclid", "gclid"];
const THINKING_MODEL_RE = /(z1|r1|thinking|reasoner|qwq|\bo[134]\b|glm-4\.[567]|glm-5)/i;

function updateThinkingVisibility() {
  const show = THINKING_MODEL_RE.test(els.model.value.trim());
  els.thinkingWrap.style.display = show ? "flex" : "none";
}

function setConfigOpen(open) {
  if (open) {
    els.appearancePanel.classList.remove("is-open");
    els.toggleAppearance.setAttribute("aria-expanded", "false");
  }
  els.configPanel.classList.toggle("is-open", open);
  els.toggleConfig.setAttribute("aria-expanded", String(open));
}

function updateConfigBadge() {
  const hasKey = Boolean(els.apiKey.value.trim());
  const hasUrl = Boolean(els.baseUrl.value.trim());
  const modelName = els.model.value.trim();
  const ready = hasKey && hasUrl && Boolean(modelName);
  els.toggleConfig.classList.toggle("is-missing", !ready);
  els.configModelLabel.textContent = ready ? modelName : "配置 API";
}

els.toggleConfig.addEventListener("click", () => {
  const isOpen = els.configPanel.classList.contains("is-open");
  setConfigOpen(!isOpen);
  playLocalSound("tick");
});

els.toggleKeyVisibility.addEventListener("click", () => {
  const isPassword = els.apiKey.type === "password";
  els.apiKey.type = isPassword ? "text" : "password";
  els.toggleKeyVisibility.setAttribute("aria-label", isPassword ? "隐藏 API Key" : "显示 API Key");
  els.eyeIcon.innerHTML = isPassword
    ? '<path d="M17.94 17.94A10.94 10.94 0 0 1 12 18.5c-6.5 0-10-6.5-10-6.5a19.7 19.7 0 0 1 4.18-4.88"/><path d="M9.9 4.24A9.9 9.9 0 0 1 12 4c6.5 0 10 6.5 10 6.5a19.6 19.6 0 0 1-2.5 3.45"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><path d="M3 3l18 18"/>'
    : '<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>';
});

function extractRealUrl(raw) {
  try {
    const u = new URL(raw || "");
    if (u.protocol === "chrome-extension:" && u.pathname.endsWith("/suspended.html")) {
      const hash = u.hash.replace(/^#/, "");
      const m = hash.match(/(?:^|&)uri=([\s\S]+)$/);
      if (m && m[1]) {
        const uri = m[1];
        try {
          return /%[0-9a-f]{2}/i.test(uri) ? decodeURIComponent(uri) : uri;
        } catch {
          return uri;
        }
      }
    }
  } catch {
    // 忽略异常 URL
  }
  return raw || "";
}

function normalizeUrl(raw) {
  const real = extractRealUrl(raw);
  try {
    const u = new URL(real);
    if (u.protocol === "chrome:" || u.protocol === "chrome-extension:") return "";
    u.hash = "";
    for (const k of TRACKING_PARAMS) u.searchParams.delete(k);
    u.pathname = u.pathname.replace(/\/+$/, "") || "/";
    return u.toString();
  } catch {
    return real || "";
  }
}

/* ---------- Unified Scan Animation Engine (Matrix / Beam / Telemetry) ---------- */
function isScanVisualActive() {
  return currentState === "running" || demoScanActive;
}

function getScanGridSpec(mode) {
  return mode === "telemetry" || mode === "fizz" ? { cols: 32, rows: 4 } : { cols: 26, rows: 3 };
}

function syncScanGridLayout() {
  const mode = resolveEffectiveScanStyle();
  if (mode === "beam") return;
  const { cols, rows } = getScanGridSpec(mode);
  const key = `${cols}x${rows}`;
  if (pixelGridKey === key && pixelCells.length === cols * rows) return;
  pixelGridKey = key;
  const frag = document.createDocumentFragment();
  pixelCells = [];
  for (let i = 0; i < cols * rows; i++) {
    const cell = document.createElement("span");
    cell.className = "scan-px-cell";
    pixelCells.push(cell);
    frag.appendChild(cell);
  }
  els.scanPixelGrid.innerHTML = "";
  els.scanPixelGrid.appendChild(frag);
}

function computeSyncedRunningPct(progress, progressCap, stageStartedAt, startedAt, now = Date.now()) {
  const base = Math.max(4, Math.min(98, Math.round(Number(progress) || 8)));
  const rawCap = Number(progressCap);
  const cap =
    Number.isFinite(rawCap) && rawCap >= base
      ? Math.min(98, Math.round(rawCap))
      : Math.min(98, base < 24 ? 22 : base < 44 ? 43 : base < 84 ? Math.min(84, base + 8) : Math.min(98, base + 3));
  const stageStart = Number(stageStartedAt) || Number(startedAt) || 0;
  if (!stageStart || cap <= base) return base;
  const stageElapsedSec = Math.max(0, (now - stageStart) / 1000);
  const ratio = 1 - Math.exp(-stageElapsedSec / 9);
  const creep = Math.floor((cap - base) * ratio);
  return Math.max(base, Math.min(cap, base + creep));
}

function parseRealScanTelemetry(message, startedAt) {
  const raw = String(message || "").split("\n")[0].trim();
  const now = Date.now();
  const elapsedSec = startedAt ? Math.max(0, (now - startedAt) / 1000) : 0;
  let tag = "SCAN · INIT";
  let text = raw || "正在唤醒 AI 引擎...";

  if (/\[1\/3\]/.test(raw)) {
    tag = "SCAN · 1/3";
  } else if (/\[2\/3\]/.test(raw)) {
    tag = "SCAN · 2/3";
  } else if (/\[3\/3\]/.test(raw)) {
    tag = "SCAN · 3/3";
  } else if (/应用|创建分组|正在分组/.test(raw)) {
    tag = "SCAN · APPLY";
  }

  const syncedPct = computeSyncedRunningPct(
    currentProgress || 8,
    currentProgressCap,
    currentStageStartedAt,
    startedAt,
    now
  );
  const pct = Math.max(lastRealPct, syncedPct);
  lastRealPct = pct;
  return { pct, tag, text, elapsedSec };
}

function computeDemoTelemetry(now) {
  const elapsedMs = Math.max(0, now - demoScanStartAt);
  const t = Math.min(1, elapsedMs / DEMO_SCAN_DURATION_MS);
  const eased = 1 - Math.pow(1 - t, 2.15);
  const pct = Math.min(99, Math.max(4, Math.round(eased * 98)));
  let tag = "DEMO · 1/3";
  let text = "试播 · 读取当前窗口标签...";
  if (t >= 0.72) {
    tag = "DEMO · 3/3";
    text = "试播 · 正在生成分组建议...";
  } else if (t >= 0.34) {
    tag = "DEMO · 2/3";
    text = "试播 · AI 语义聚类中...";
  }
  return { pct, tag, text, elapsedSec: elapsedMs / 1000, done: elapsedMs >= DEMO_SCAN_DURATION_MS };
}

function paintMatrixPixels(pct, phase) {
  const { cols, rows } = getScanGridSpec("matrix");
  const exactFilled = (pct / 100) * cols;
  const filledCols = Math.floor(exactFilled);
  const sweepCol = ((phase * 1.45) % (cols + 6)) - 3;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = pixelCells[r * cols + c];
      if (!cell) continue;
      if (c < filledCols) {
        const wave = 0.68 + 0.32 * Math.sin(phase * 0.42 - c * 0.34 + r * 0.9);
        cell.style.background = "var(--scan-primary)";
        cell.style.opacity = wave.toFixed(2);
        cell.style.boxShadow = wave > 0.88 ? "0 0 6px var(--scan-glow)" : "none";
        cell.style.transform = "scale(1)";
      } else if (c <= filledCols + 1) {
        const spark = Math.sin(phase * 1.15 + r * 2.1 + c * 1.7) > -0.2;
        cell.style.background = spark ? "var(--scan-secondary)" : "var(--scan-primary)";
        cell.style.opacity = spark ? "0.95" : "0.28";
        cell.style.boxShadow = spark ? "0 0 8px var(--scan-glow)" : "none";
        cell.style.transform = spark ? "scale(1.08)" : "scale(0.88)";
      } else {
        const dist = Math.abs(c - sweepCol);
        if (dist < 2.2) {
          cell.style.background = "var(--scan-secondary)";
          cell.style.opacity = ((1 - dist / 2.2) * 0.38).toFixed(2);
          cell.style.boxShadow = "none";
          cell.style.transform = "scale(1)";
        } else {
          cell.style.background = "var(--scan-cell-off)";
          cell.style.opacity = "1";
          cell.style.boxShadow = "none";
          cell.style.transform = "scale(1)";
        }
      }
    }
  }
}

function paintTelemetryPixels(pct, phase) {
  const { cols, rows } = getScanGridSpec("telemetry");
  const activeCols = Math.max(2, Math.floor((pct / 100) * cols));
  const head = (phase * 0.85) % cols;

  for (let c = 0; c < cols; c++) {
    const isFilled = c < activeCols;
    const headDist = Math.abs(c - head);
    const barEnergy = isFilled
      ? Math.max(1, Math.min(rows, Math.round(1.6 + 1.25 * Math.sin(phase * 0.55 + c * 0.42) + 0.95 * Math.cos(phase * 0.31 - c * 0.27))))
      : 0;

    for (let r = 0; r < rows; r++) {
      const cell = pixelCells[r * cols + c];
      if (!cell) continue;
      const fromBottom = rows - 1 - r;
      if (isFilled && fromBottom < barEnergy) {
        const isPeak = fromBottom === barEnergy - 1;
        const nearHead = headDist < 2.2;
        cell.style.background = nearHead || isPeak ? "var(--scan-secondary)" : "var(--scan-primary)";
        cell.style.opacity = nearHead ? "1" : isPeak ? "0.94" : "0.72";
        cell.style.boxShadow = nearHead || isPeak ? "0 0 7px var(--scan-glow)" : "none";
      } else if (!isFilled && headDist < 1.5 && r === Math.floor(rows / 2)) {
        cell.style.background = "var(--scan-primary)";
        cell.style.opacity = "0.42";
        cell.style.boxShadow = "none";
      } else {
        cell.style.background = "var(--scan-cell-off)";
        cell.style.opacity = "1";
        cell.style.boxShadow = "none";
      }
    }
  }
}

function paintFizzPixels(pct, now) {
  const { cols, rows } = getScanGridSpec("fizz");
  if (now - lastFizzNoiseAt > 110) {
    lastFizzNoiseAt = now;
    for (let i = 0; i < fizzNoiseMap.length; i++) {
      fizzNoiseMap[i] = Math.random();
    }
  }
  const activeCol = (pct / 100) * cols;
  const scanSweep = ((now * 0.018) % (cols + 8)) - 4;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const cell = pixelCells[idx];
      if (!cell) continue;
      const dist = c - activeCol;
      const n = fizzNoiseMap[idx];
      if (dist < -0.2) {
        const glint = Math.abs(c - scanSweep) < 1.8;
        cell.style.background = glint ? "var(--scan-secondary)" : "var(--scan-primary)";
        cell.style.opacity = glint ? "1" : (0.76 + (r === 1 || r === 2 ? 0.18 : 0)).toFixed(2);
        cell.style.boxShadow = glint ? "0 0 7px var(--scan-glow)" : "none";
        cell.style.transform = "scale(1)";
      } else if (dist <= 4.5) {
        const prob = Math.max(0.08, 1 - dist / 4.8);
        if (n < prob) {
          cell.style.background = dist < 1.2 ? "var(--scan-secondary)" : "var(--scan-primary)";
          cell.style.opacity = (0.35 + prob * 0.65).toFixed(2);
          cell.style.boxShadow = dist < 1.4 ? "0 0 8px var(--scan-glow)" : "none";
        } else {
          cell.style.background = "var(--scan-cell-off)";
          cell.style.opacity = "0.85";
          cell.style.boxShadow = "none";
        }
        cell.style.transform = "scale(1)";
      } else {
        const ping = Math.abs(c - scanSweep) < 1.2 && n > 0.72;
        cell.style.background = ping ? "var(--scan-primary)" : "var(--scan-cell-off)";
        cell.style.opacity = ping ? "0.28" : "0.75";
        cell.style.boxShadow = "none";
        cell.style.transform = "scale(1)";
      }
    }
  }
}

function syncScanUiState() {
  const isRealRunning = currentState === "running";
  const active = isRealRunning || demoScanActive;

  els.heroCard.classList.toggle("is-scanning", active);
  els.scanStage.setAttribute("aria-hidden", String(!active));
  els.demoScanBtn.classList.toggle("is-playing", demoScanActive);
  els.demoScanBtn.disabled = isRealRunning;
  els.demoScanBtn.textContent = isRealRunning ? "扫描中" : demoScanActive ? "停止试播" : "试播动效";

  if (!isRealRunning) {
    els.run.classList.toggle("is-running", demoScanActive);
    const hasPreview = Boolean(pendingPlan && Array.isArray(pendingPlan.groups) && pendingPlan.groups.length);
    els.runLabel.textContent = demoScanActive ? "动效试播中..." : hasPreview ? "重新扫描预览" : "AI 扫描预览";
  }

  if (active) {
    syncScanGridLayout();
    if (!scanRafId) {
      lastPixelFrameAt = 0;
      scanRafId = requestAnimationFrame(scanFrameLoop);
    }
  } else {
    if (scanRafId) {
      cancelAnimationFrame(scanRafId);
      scanRafId = null;
    }
    els.statProgressFill.style.width = `${idleGroupedPct}%`;
  }
}

function scanFrameLoop(now) {
  if (!isScanVisualActive()) {
    scanRafId = null;
    return;
  }

  let telemetry;
  if (currentState === "running") {
    demoScanActive = false;
    telemetry = parseRealScanTelemetry(currentMessage, currentStartedAt);
  } else {
    telemetry = computeDemoTelemetry(now);
    if (telemetry.done) {
      stopDemoScan();
      return;
    }
  }

  const mode = resolveEffectiveScanStyle();
  els.scanTag.textContent = telemetry.tag;
  els.scanStageText.textContent = telemetry.text;
  els.scanFootText.textContent = telemetry.text;
  els.scanPct.textContent = `${telemetry.pct}%`;
  els.scanTimer.textContent = `${telemetry.elapsedSec.toFixed(1).padStart(4, "0")}s`;

  if (mode === "beam") {
    els.statProgressFill.style.width = `${telemetry.pct}%`;
  } else if (now - lastPixelFrameAt >= 36) {
    lastPixelFrameAt = now;
    syncScanGridLayout();
    const phase = now / 90;
    if (mode === "fizz") {
      paintFizzPixels(telemetry.pct, now);
    } else if (mode === "telemetry") {
      paintTelemetryPixels(telemetry.pct, phase);
    } else {
      paintMatrixPixels(telemetry.pct, phase);
    }
  }

  scanRafId = requestAnimationFrame(scanFrameLoop);
}

function startDemoScan() {
  if (currentState === "running") return;
  demoScanActive = true;
  demoScanStartAt = performance.now();
  syncScanUiState();
}

function stopDemoScan() {
  if (!demoScanActive) return;
  demoScanActive = false;
  syncScanUiState();
}

function hasRealPreviewPlan() {
  return Boolean(pendingPlan && Array.isArray(pendingPlan.groups) && pendingPlan.groups.length);
}

function getActivePreviewPlan() {
  if (hasRealPreviewPlan()) return pendingPlan;
  if (demoCountdownActive && demoCountdownPlan && demoCountdownPlan.groups.length) return demoCountdownPlan;
  return null;
}

function getActiveAutoApplyState() {
  if (hasRealPreviewPlan()) return autoApplyState;
  if (demoCountdownActive) return demoCountdownState;
  return null;
}

function clearDemoCountdownCloseTimer() {
  if (demoCountdownCloseTimer) {
    clearTimeout(demoCountdownCloseTimer);
    demoCountdownCloseTimer = null;
  }
}

function stopAllDemoPreviews() {
  stopDemoScan();
  stopDemoCountdownPreview();
}

function startDemoCountdownPreview() {
  clearDemoCountdownCloseTimer();
  demoCountdownActive = true;
  demoCountdownLastTickSec = 0;
  demoCountdownPlan = {
    planId: "demo_countdown_preview",
    createdAt: Date.now(),
    groups: [
      { title: "AI 研发与文档", color: "blue", tabIds: [1001, 1002, 1003] },
      { title: "视觉设计参考", color: "orange", tabIds: [1004, 1005] },
      { title: "代码仓库与 PR", color: "green", tabIds: [1006, 1007] },
    ],
    tabMeta: {
      1001: { title: "OpenAI API Reference", host: "platform.openai.com" },
      1002: { title: "Chrome TabGroups API", host: "developer.chrome.com" },
      1003: { title: "GLM-4-Flash 接口文档", host: "open.bigmodel.cn" },
      1004: { title: "Warm Glass UI Exploration", host: "dribbble.com" },
      1005: { title: "Apple HIG · Materials", host: "developer.apple.com" },
      1006: { title: "ego-ai-tab-grouper · popup.css", host: "github.com" },
      1007: { title: "Dark-mode Token Contrast Fix", host: "github.com" },
    },
  };
  restartDemoCountdownClock();
  renderPreview(true);
  requestAnimationFrame(() => {
    els.previewBox?.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block: "end",
    });
  });
}

function restartDemoCountdownClock() {
  if (!demoCountdownPlan) return;
  clearDemoCountdownCloseTimer();
  demoCountdownLastTickSec = 0;
  demoCountdownState = {
    planId: demoCountdownPlan.planId,
    deadline: Date.now() + AUTO_APPLY_DURATION_MS,
    paused: false,
    reason: "",
  };
  emberParticles = [];
  dissolveParticles = [];
  renderAutoApplyUi();
}

function finishDemoCountdownPreview() {
  if (!demoCountdownActive || hasRealPreviewPlan()) return;
  if (demoCountdownCloseTimer) return;
  stopCountdownUiTimer();
  demoCountdownState = {
    planId: demoCountdownPlan?.planId || "demo_countdown_preview",
    deadline: 0,
    paused: true,
    reason: "试播完成，正在自动收起预览...",
  };
  renderAutoApplyTextsAndClasses(0, 0, 0, false, false);
  if (countdownStyle === "pixel-bar") {
    paintPixelFuse(0, false, false);
  } else if (countdownStyle === "pixel-btn") {
    paintPixelBtn(0, 0, false, false);
  } else if (countdownStyle === "dissolve") {
    paintDissolveCanvas(0, false, 0.016, false);
  } else if (countdownStyle === "ember") {
    paintEmber5A(0, false, 0.016, false);
  } else {
    els.applyPlanBar.style.width = "0%";
  }
  playLocalSound("apply_done");
  demoCountdownCloseTimer = setTimeout(() => {
    demoCountdownCloseTimer = null;
    stopDemoCountdownPreview();
  }, 420);
}

function stopDemoCountdownPreview() {
  clearDemoCountdownCloseTimer();
  demoCountdownLastTickSec = 0;
  if (!demoCountdownActive) return;
  demoCountdownActive = false;
  demoCountdownPlan = null;
  demoCountdownState = null;
  stopCountdownUiTimer();
  renderPreview(true);
}

/* ---------- 5-Style Countdown Visual Engine ---------- */
function nextEmberRand() {
  emberRng = (emberRng * 1664525 + 1013904223) >>> 0;
  return emberRng / 4294967296;
}

function parseCssRgb(cssStr, fallback) {
  if (!cssStr) return fallback;
  const c = document.createElement("canvas");
  c.width = 1;
  c.height = 1;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) return fallback;
  ctx.fillStyle = "#000000";
  ctx.fillStyle = cssStr.trim();
  ctx.fillRect(0, 0, 1, 1);
  const d = ctx.getImageData(0, 0, 1, 1).data;
  return [d[0], d[1], d[2]];
}

function mixRgbColor(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

function rgbaColor(rgb, a) {
  return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a.toFixed(3)})`;
}

function cdHash2(ix, iy) {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function cdVnoise(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = cdHash2(ix, iy);
  const b = cdHash2(ix + 1, iy);
  const c = cdHash2(ix, iy + 1);
  const d = cdHash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c + (d - c) * ux - (a + (b - a) * ux)) * uy;
}

function cdFbm1(y, t) {
  return (
    0.55 * cdVnoise(y * 0.14 + 1.3, t * 0.75 + 2.1) +
    0.30 * cdVnoise(y * 0.34 + 7.1, t * 1.35 + 5.7) +
    0.15 * cdVnoise(y * 0.78 + 13.4, t * 2.1 + 11.2)
  );
}

function ensurePixelFuseDom() {
  if (pxFuseCells.length === 40) return;
  const frag = document.createDocumentFragment();
  pxFuseCells = [];
  for (let i = 0; i < 40; i++) {
    const cell = document.createElement("span");
    cell.className = "px-cd-cell";
    pxFuseCells.push(cell);
    frag.appendChild(cell);
    pxFuseNoise[i] = Math.random();
  }
  els.pxCdGrid.innerHTML = "";
  els.pxCdGrid.appendChild(frag);
}

function ensurePixelBtnDom() {
  if (btnPxCells.length === 72 && btnPxTickEls.length === 10) return;
  const frag = document.createDocumentFragment();
  btnPxCells = [];
  for (let i = 0; i < 72; i++) {
    const cell = document.createElement("span");
    cell.className = "btn-px-cell";
    btnPxCells.push(cell);
    frag.appendChild(cell);
    btnPxNoise[i] = Math.random();
  }
  els.btnPxBg.innerHTML = "";
  els.btnPxBg.appendChild(frag);

  const tFrag = document.createDocumentFragment();
  btnPxTickEls = [];
  for (let i = 0; i < 10; i++) {
    const tick = document.createElement("span");
    tick.className = "btn-px-tick";
    btnPxTickEls.push(tick);
    tFrag.appendChild(tick);
  }
  els.btnPxTicks.innerHTML = "";
  els.btnPxTicks.appendChild(tFrag);
}

function paintPixelFuse(remainMs, paused, urgent) {
  ensurePixelFuseDom();
  const cols = 20;
  const rows = 2;
  const exactCols = (Math.max(0, remainMs) / AUTO_APPLY_DURATION_MS) * cols;
  const litCols = Math.floor(exactCols);
  const frac = exactCols - litCols;
  const primary = urgent ? "#ff5c52" : "var(--px-lit-primary)";
  const secondary = urgent ? "#ffd0cb" : "var(--px-lit-secondary)";
  const glow = urgent ? "rgba(255, 92, 82, 0.78)" : "var(--px-lit-glow)";

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const cell = pxFuseCells[idx];
      if (!cell) continue;
      if (paused) {
        if (c < Math.ceil(exactCols)) {
          cell.style.background = "var(--ink-3)";
          cell.style.opacity = "0.55";
        } else {
          cell.style.background = "var(--px-cell-off)";
          cell.style.opacity = "0.7";
        }
        cell.style.boxShadow = "none";
        cell.style.transform = "scale(1)";
        continue;
      }
      const n = pxFuseNoise[idx];
      if (c < litCols) {
        const wave = 0.74 + 0.24 * Math.sin(cdTick * (urgent ? 0.85 : 0.42) - c * 0.35 + r * 1.1);
        cell.style.background = primary;
        cell.style.opacity = wave.toFixed(2);
        cell.style.boxShadow = c === litCols - 1 ? `0 0 6px ${glow}` : "none";
        cell.style.transform = "scale(1)";
      } else if (c === litCols && exactCols > 0.04) {
        const spark = (cdTick + r) % 2 === 0 || n < Math.max(0.25, frac);
        cell.style.background = spark ? secondary : primary;
        cell.style.opacity = (0.42 + frac * 0.58).toFixed(2);
        cell.style.boxShadow = spark ? `0 0 8px ${glow}` : "none";
        cell.style.transform = spark ? "scale(1.06)" : "scale(0.9)";
      } else if (c === litCols + 1 && exactCols > 0.1 && n > 0.52) {
        cell.style.background = primary;
        cell.style.opacity = (0.18 + frac * 0.18).toFixed(2);
        cell.style.boxShadow = "none";
        cell.style.transform = "scale(1)";
      } else {
        cell.style.background = "var(--px-cell-off)";
        cell.style.opacity = "1";
        cell.style.boxShadow = "none";
        cell.style.transform = "scale(1)";
      }
    }
  }
  const activeCols = Math.ceil(exactCols);
  els.pxCdBlocks.textContent = `${String(activeCols).padStart(2, "0")}/20`;
  const ledPulse = paused ? 0.55 : urgent ? (cdTick % 2 === 0 ? 1 : 0.25) : 0.65 + 0.35 * Math.sin(cdTick * 0.5);
  els.pxCdLed.style.opacity = ledPulse.toFixed(2);
}

function paintPixelBtn(remainMs, remainSec, paused, urgent) {
  ensurePixelBtnDom();
  const cols = 24;
  const rows = 3;
  const exactCols = (Math.max(0, remainMs) / AUTO_APPLY_DURATION_MS) * cols;
  const litCols = Math.floor(exactCols);
  const frac = exactCols - litCols;
  const primary = urgent ? "#ff5c52" : "var(--px-lit-primary)";
  const secondary = urgent ? "#ffd0cb" : "var(--px-lit-secondary)";

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const cell = btnPxCells[idx];
      if (!cell) continue;
      if (paused) {
        cell.style.background = c < Math.ceil(exactCols) ? "var(--accent-soft)" : "var(--px-cell-off)";
        cell.style.opacity = "1";
        continue;
      }
      if (c < litCols) {
        const wave = 0.28 + 0.18 * Math.sin(cdTick * 0.45 - c * 0.3 + r * 0.9);
        cell.style.background = primary;
        cell.style.opacity = wave.toFixed(2);
      } else if (c <= litCols + 1 && exactCols > 0.04) {
        const dist = c - exactCols;
        const prob = Math.max(0.12, 1 - Math.abs(dist) * 0.55);
        if (btnPxNoise[idx] < prob) {
          cell.style.background = c === litCols ? secondary : primary;
          cell.style.opacity = (0.42 + frac * 0.45).toFixed(2);
        } else {
          cell.style.background = "var(--px-cell-off)";
          cell.style.opacity = "1";
        }
      } else {
        cell.style.background = "var(--px-cell-off)";
        cell.style.opacity = "1";
      }
    }
  }

  for (let i = 0; i < 10; i++) {
    const tick = btnPxTickEls[i];
    if (!tick) continue;
    const lit = i < remainSec;
    tick.style.background = lit ? (paused ? "var(--ink-3)" : primary) : "var(--px-tick-off)";
    tick.style.opacity = lit ? (paused ? "0.55" : "0.95") : "0.75";
  }
}

function setSolidLabelMask(frontFrac) {
  const pct = Math.max(0, Math.min(100, frontFrac * 100));
  const mask =
    pct <= 0.4
      ? "linear-gradient(90deg, transparent 0%, transparent 100%)"
      : pct >= 99.6
      ? "none"
      : `linear-gradient(90deg, #000 0%, #000 calc(${pct.toFixed(2)}% - 4px), transparent calc(${pct.toFixed(2)}% + 4px), transparent 100%)`;
  els.applyPlanLabelSolid.style.webkitMaskImage = mask;
  els.applyPlanLabelSolid.style.maskImage = mask;
  els.applyPlanLabelSolid.style.clipPath = "";
}

function createSoftDotSprite(rgb, haloAlpha) {
  const sz = 24;
  const c = document.createElement("canvas");
  c.width = sz;
  c.height = sz;
  const g = c.getContext("2d");
  if (!g) return c;
  const half = sz / 2;
  const grad = g.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, rgbaColor(rgb, 1));
  grad.addColorStop(0.28, rgbaColor(rgb, 0.86));
  grad.addColorStop(0.58, rgbaColor(rgb, haloAlpha));
  grad.addColorStop(1, rgbaColor(rgb, 0));
  g.fillStyle = grad;
  g.fillRect(0, 0, sz, sz);
  return c;
}

function createPixelGrainSprite(rgb) {
  const sz = 16;
  const c = document.createElement("canvas");
  c.width = sz;
  c.height = sz;
  const g = c.getContext("2d");
  if (!g) return c;
  g.fillStyle = rgbaColor(rgb, 0.96);
  if (g.roundRect) {
    g.beginPath();
    g.roundRect(3, 3, sz - 6, sz - 6, 3);
    g.fill();
  } else {
    g.fillRect(3, 3, sz - 6, sz - 6);
  }
  return c;
}

function refreshEmberColors(urgent) {
  const isLight = isEffectiveLightTheme();
  const key = `${themePalette}|${isLight ? "L" : "D"}|${urgent ? "1" : "0"}`;
  if (key === emberColorCacheKey && emberSprites) return;
  emberColorCacheKey = key;
  const cs = getComputedStyle(document.documentElement);
  const p = urgent ? [255, 92, 82] : parseCssRgb(cs.getPropertyValue("--confirm-bg"), [242, 114, 52]);
  const s = urgent ? [255, 204, 188] : parseCssRgb(cs.getPropertyValue("--scan-primary"), [255, 206, 134]);
  const s2 = urgent ? [255, 236, 228] : parseCssRgb(cs.getPropertyValue("--scan-secondary"), [255, 240, 212]);

  // Keep light-mode dark buttons airy instead of muddy black spots
  const luma = (0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]) / 255;
  const lightDustPrimary = luma < 0.24 ? mixRgbColor(p, [118, 122, 112], 0.42) : mixRgbColor(p, [255, 255, 255], 0.12);
  const lightDustAccent = luma < 0.24 ? mixRgbColor(s, [130, 146, 98], 0.48) : mixRgbColor(p, s, 0.45);

  emberColors = {
    primary: p,
    bright: mixRgbColor(p, [255, 255, 255], isLight ? 0.14 : 0.12),
    accent: isLight ? lightDustAccent : mixRgbColor(p, s2, 0.52),
    core: isLight ? mixRgbColor(lightDustPrimary, [255, 255, 255], 0.52) : mixRgbColor(s2, [255, 254, 248], 0.82),
    dustPrimary: isLight ? lightDustPrimary : p,
  };
  emberSprites = {
    primary: createSoftDotSprite(emberColors.dustPrimary, isLight ? 0.16 : 0.28),
    accent: createSoftDotSprite(emberColors.accent, isLight ? 0.18 : 0.34),
    core: createSoftDotSprite(emberColors.core, isLight ? 0.22 : 0.42),
    grainPrimary: createPixelGrainSprite(emberColors.dustPrimary),
    grainAccent: createPixelGrainSprite(emberColors.accent),
  };
}

function drawCapsulePath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.rect(x, y, w, h);
  }
}

function ensureOffscreenBuffer(buf, pw, ph) {
  if (!buf) buf = document.createElement("canvas");
  if (buf.width !== pw || buf.height !== ph) {
    buf.width = pw;
    buf.height = ph;
  }
  return buf;
}

// 2D finite-difference curl flow field for silky ribbon-like drift
function curlFlow(x, y, t) {
  const scale = 0.032;
  const sx = x * scale;
  const sy = y * scale;
  const e = 0.08;
  const nY1 = cdVnoise(sx + t * 0.42, sy + e - t * 0.18);
  const nY0 = cdVnoise(sx + t * 0.42, sy - e - t * 0.18);
  const nX1 = cdVnoise(sx + e + t * 0.42, sy - t * 0.18);
  const nX0 = cdVnoise(sx - e + t * 0.42, sy - t * 0.18);
  return [(nY1 - nY0) / (2 * e), -(nX1 - nX0) / (2 * e)];
}

function insideCapsule(lx, ly, btnW, btnH) {
  const r = btnH / 2;
  if (lx >= r && lx <= btnW - r) return ly >= 1 && ly <= btnH - 1;
  const cx = lx < r ? r : btnW - r;
  const dx = lx - cx;
  const dy = ly - r;
  return dx * dx + dy * dy <= (r - 1) * (r - 1);
}

// Render button solid body with soft erosive feather + peeling surface micro-pixels (zero hard stroke)
function renderErodedButtonBody(targetCtx, buf, dpr, cw, ch, padL, padT, btnW, btnH, frontX, cols, isLight, featherWidth, peelBand) {
  const pw = Math.round(cw * dpr);
  const ph = Math.round(ch * dpr);
  buf = ensureOffscreenBuffer(buf, pw, ph);
  const bctx = buf.getContext("2d");
  if (!bctx) return buf;

  bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  bctx.clearRect(0, 0, cw, ch);

  const radius = btnH / 2;
  bctx.save();
  drawCapsulePath(bctx, padL + 0.5, padT + 0.5, btnW - 1, btnH - 1, radius - 0.5);
  bctx.clip();

  // 1. Clean native matte solid + subtle 1px top highlight
  const bodyGrad = bctx.createLinearGradient(padL, padT, padL, padT + btnH);
  bodyGrad.addColorStop(0, rgbaColor(cols.bright, 1));
  bodyGrad.addColorStop(0.28, rgbaColor(cols.primary, 1));
  bodyGrad.addColorStop(1, rgbaColor(cols.primary, 1));
  bctx.fillStyle = bodyGrad;
  bctx.fillRect(padL, padT, Math.min(btnW, Math.max(0, frontX - padL + featherWidth)), btnH);

  bctx.fillStyle = isLight ? "rgba(255,255,255,0.34)" : "rgba(255,255,255,0.22)";
  bctx.fillRect(padL, padT + 0.5, Math.min(btnW, Math.max(0, frontX - padL + featherWidth)), 1);

  // 2. Soft horizontal fade-out instead of hard cut line
  const fadeStart = frontX - featherWidth;
  const fadeEnd = frontX + 2.5;
  bctx.globalCompositeOperation = "destination-out";
  const eraseGrad = bctx.createLinearGradient(fadeStart, 0, fadeEnd, 0);
  eraseGrad.addColorStop(0, "rgba(0,0,0,0)");
  eraseGrad.addColorStop(0.55, "rgba(0,0,0,0.42)");
  eraseGrad.addColorStop(1, "rgba(0,0,0,1)");
  bctx.fillStyle = eraseGrad;
  bctx.fillRect(fadeStart, padT - 1, cw - fadeStart + 2, btnH + 2);

  // 3. Organic micro-pixel erosion bites right inside the frontier so the surface visibly fractures
  const step = 2;
  const xMin = Math.max(padL + 1, Math.floor(frontX - peelBand));
  const xMax = Math.min(padL + btnW - 1, Math.ceil(frontX + 2));
  for (let gx = xMin; gx <= xMax; gx += step) {
    const tNorm = (gx - (frontX - peelBand)) / Math.max(1, peelBand + 2);
    for (let gy = padT + 1; gy < padT + btnH - 1; gy += step) {
      const n = cdVnoise(gx * 0.42, gy * 0.42 + cdClock * 1.6);
      const jitter = cdHash2(gx >> 1, gy >> 1);
      const erodeProb = tNorm * tNorm * 1.15;
      if (n * 0.65 + jitter * 0.35 < erodeProb) {
        bctx.fillStyle = `rgba(0,0,0,${Math.min(1, 0.55 + tNorm * 0.45).toFixed(2)})`;
        bctx.fillRect(gx, gy, step, step);
      }
    }
  }
  bctx.restore();

  // Blit eroded solid onto main canvas
  targetCtx.save();
  targetCtx.setTransform(1, 0, 0, 1, 0, 0);
  targetCtx.drawImage(buf, 0, 0);
  targetCtx.restore();
  return buf;
}

function clearParticleCanvases() {
  for (const canvas of [els.dissolveCanvas, els.emberCanvas]) {
    if (!canvas) continue;
    const ctx = canvas.getContext("2d");
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
}

/* ---------- Style C: 60fps In-Button Fine Sand Dissolve ---------- */
function spawnSandGrain(frontX, btnW, btnH) {
  const r1 = nextEmberRand();
  const r2 = nextEmberRand();
  const r3 = nextEmberRand();
  const r4 = nextEmberRand();
  const r5 = nextEmberRand();
  let y = 2 + r1 * (btnH - 4);
  let x = Math.max(3, Math.min(btnW - 3, frontX - 6 + r2 * 9));
  if (!insideCapsule(x, y, btnW, btnH)) {
    y = btnH * (0.24 + r1 * 0.52);
  }
  const tier = r3 > 0.86 ? 2 : r3 > 0.46 ? 1 : 0;
  return {
    x,
    y,
    vx: 16 + r4 * 52,
    vy: (r5 - 0.5) * 11,
    age: 0,
    maxAge: 0.55 + r1 * 0.85,
    size: tier === 2 ? 0.65 + r4 * 0.5 : tier === 1 ? 0.8 + r5 * 0.55 : 0.7 + r4 * 0.65,
    tier,
    isGrain: r2 > 0.48,
    phase: r5 * Math.PI * 2,
  };
}

function stepSandGrain(p, dt, urgent) {
  p.age += dt;
  const boost = urgent ? 1.25 : 1.0;
  const drag = Math.pow(0.45, dt);
  p.vx = p.vx * drag + (28 * boost) * dt;
  p.vy = p.vy * Math.pow(0.32, dt) + Math.sin(p.phase + p.age * 7.5) * 14 * dt;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
}

function paintDissolveCanvas(frontFrac, urgent, dt, allowAdvance) {
  const canvas = els.dissolveCanvas;
  if (!canvas) return;
  const cw = canvas.clientWidth;
  const ch = canvas.clientHeight;
  if (cw < 10 || ch < 10) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const pw = Math.round(cw * dpr);
  const ph = Math.round(ch * dpr);
  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw;
    canvas.height = ph;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cw, ch);

  setSolidLabelMask(frontFrac);
  refreshEmberColors(urgent);
  const isLight = isEffectiveLightTheme();
  const cols = emberColors;
  const sp = emberSprites;
  const frontX = frontFrac * cw;
  const activeEmit = frontFrac > 0.015;

  if (dissolveParticles.length === 0 && activeEmit) {
    for (let i = 0; i < 160; i++) {
      const p = spawnSandGrain(frontX, cw, ch);
      stepSandGrain(p, (i / 160) * p.maxAge * 0.9, urgent);
      if (p.age < p.maxAge && p.x < cw + 2) dissolveParticles.push(p);
    }
  }

  if (allowAdvance) {
    cdClock += dt;
    for (let i = dissolveParticles.length - 1; i >= 0; i--) {
      const pt = dissolveParticles[i];
      stepSandGrain(pt, dt, urgent);
      if (pt.age >= pt.maxAge || pt.x > cw + 4 || pt.y < -2 || pt.y > ch + 2) {
        dissolveParticles.splice(i, 1);
      }
    }
    if (activeEmit) {
      const rate = urgent ? 250 : 195;
      const toSpawn = Math.min(28, Math.floor(rate * dt + nextEmberRand()));
      for (let s = 0; s < toSpawn && dissolveParticles.length < 250; s++) {
        dissolveParticles.push(spawnSandGrain(frontX, cw, ch));
      }
    }
  }

  // 1. Eroded solid body inside button capsule
  if (frontFrac > 0.008) {
    dissolveBodyBuffer = renderErodedButtonBody(
      ctx, dissolveBodyBuffer, dpr, cw, ch, 0, 0, cw, ch, frontX, cols, isLight, 10, 9
    );
  }

  // 2. Soft fine-sand stream clipped cleanly inside button
  const styleEnterAlpha = cdStyleSwitchAt
    ? Math.min(1, Math.max(0.15, (performance.now() - cdStyleSwitchAt) / 220))
    : 1;
  ctx.save();
  drawCapsulePath(ctx, 0.5, 0.5, cw - 1, ch - 1, ch / 2 - 0.5);
  ctx.clip();
  if (!isLight) ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < dissolveParticles.length; i++) {
    const p = dissolveParticles[i];
    const life = 1 - p.age / p.maxAge;
    if (life <= 0.01) continue;
    const fadeIn = Math.min(1, p.age / 0.06);
    const rightFade = Math.max(0, Math.min(1, (cw - p.x) / 14));
    const a = Math.pow(life, 1.35) * fadeIn * rightFade * (isLight ? 0.68 : 0.88) * styleEnterAlpha;
    if (a <= 0.015) continue;
    ctx.globalAlpha = a;
    const r = p.size * (0.45 + life * 0.6);
    if (p.isGrain && life > 0.42) {
      const gsp = p.tier === 1 ? sp.grainAccent : sp.grainPrimary;
      const d = r * 2.1;
      ctx.drawImage(gsp, p.x - d / 2, p.y - d / 2, d, d);
    } else {
      const dsp = p.tier === 2 ? sp.core : p.tier === 1 ? sp.accent : sp.primary;
      const d = r * (p.tier === 2 ? 3.8 : 3.4);
      ctx.drawImage(dsp, p.x - d / 2, p.y - d / 2, d, d);
    }
  }
  ctx.restore();
}

/* ---------- Style 5A: Pixel-Peeling + Curl Flow Field Spillover Stardust ---------- */
function spawnEmberDust(frontFrac, btnW, btnH, padL, padT) {
  const r1 = nextEmberRand();
  const r2 = nextEmberRand();
  const r3 = nextEmberRand();
  const r4 = nextEmberRand();
  const r5 = nextEmberRand();

  // Sample directly from real button surface grid inside capsule
  const baseFront = frontFrac * btnW;
  let lx = Math.max(2, Math.min(btnW - 2, Math.round((baseFront - 9 + r2 * 11) * 0.5) * 2));
  let ly = Math.round((2 + r1 * (btnH - 4)) * 0.5) * 2;
  if (!insideCapsule(lx, ly, btnW, btnH)) {
    ly = btnH * (0.22 + r1 * 0.56);
    lx = Math.max(btnH * 0.25, Math.min(btnW - btnH * 0.25, baseFront - 3 + r2 * 5));
  }

  const tier = r3 > 0.85 ? 2 : r3 > 0.44 ? 1 : 0;
  // Compact micro-grain size: 0.48px ~ 1.25px radius
  const size =
    tier === 2
      ? 0.55 + r4 * 0.48
      : tier === 1
      ? 0.68 + r4 * 0.52
      : 0.52 + r4 * 0.58;

  return {
    x: padL + lx,
    y: padT + ly,
    vx: 6 + r2 * 22,
    vy: (r4 - 0.56) * 8 - 2.2,
    age: 0,
    maxAge: (tier === 2 ? 0.82 : 1.12) + r5 * 0.88,
    size,
    tier,
    isPixel: r5 > 0.42,
    phase: r1 * Math.PI * 2,
    swirlGain: 14 + r3 * 22,
  };
}

function stepEmberDust(p, dt, urgent) {
  p.age += dt;
  const boost = urgent ? 1.22 : 1.0;
  const [fx, fy] = curlFlow(p.x, p.y, cdClock);
  // Gentle initial peel -> accelerated laminar breeze + curl ribbon swirl
  const release = Math.min(1, p.age / 0.22);
  const breezeX = (14 + 30 * release) * boost;
  const breezeY = (-6.5 - 5.0 * release) * boost;

  const drag = Math.pow(0.28, dt);
  p.vx = p.vx * drag + (breezeX + fx * p.swirlGain) * (1 - drag);
  p.vy = p.vy * drag + (breezeY + fy * p.swirlGain) * (1 - drag);
  p.x += p.vx * dt;
  p.y += p.vy * dt;
}

function paintEmber5A(frontFrac, urgent, dt, allowAdvance) {
  const canvas = els.emberCanvas;
  if (!canvas) return;
  const cw = canvas.clientWidth;
  const ch = canvas.clientHeight;
  if (cw < 10 || ch < 10) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const pw = Math.round(cw * dpr);
  const ph = Math.round(ch * dpr);
  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw;
    canvas.height = ph;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cw, ch);

  setSolidLabelMask(frontFrac);

  const padL = 14;
  const padR = 6;
  const padT = 22;
  const padB = 22;
  const btnW = Math.max(40, cw - padL - padR);
  const btnH = Math.max(20, ch - padT - padB);

  refreshEmberColors(urgent);
  const isLight = isEffectiveLightTheme();
  const cols = emberColors;
  const sp = emberSprites;
  const activeEmit = frontFrac > 0.015;

  if (emberParticles.length === 0 && activeEmit) {
    for (let i = 0; i < 260; i++) {
      const p = spawnEmberDust(frontFrac, btnW, btnH, padL, padT);
      const pre = (i / 260) * p.maxAge * 0.92;
      stepEmberDust(p, pre, urgent);
      if (p.age < p.maxAge) emberParticles.push(p);
    }
  }

  if (allowAdvance) {
    cdClock += dt;
    for (let i = emberParticles.length - 1; i >= 0; i--) {
      const pt = emberParticles[i];
      stepEmberDust(pt, dt, urgent);
      if (pt.age >= pt.maxAge || pt.x > cw + 2 || pt.y < -4 || pt.y > ch + 4) {
        emberParticles.splice(i, 1);
      }
    }
    if (activeEmit) {
      const emitRate = urgent ? 340 : 275;
      const toSpawn = Math.min(36, Math.floor(emitRate * dt + nextEmberRand()));
      for (let s = 0; s < toSpawn && emberParticles.length < 440; s++) {
        emberParticles.push(spawnEmberDust(frontFrac, btnW, btnH, padL, padT));
      }
    }
  }

  // 1. Native matte solid body with smooth erosive pixel-fracture frontier (no cartoon stroke)
  if (frontFrac > 0.008) {
    const frontX = padL + frontFrac * btnW;
    emberBodyBuffer = renderErodedButtonBody(
      ctx, emberBodyBuffer, dpr, cw, ch, padL, padT, btnW, btnH, frontX, cols, isLight, 11, 11
    );
  }

  // 2. 440-particle pixel-peeled stardust in curl flow field with soft boundary fade
  const emberEnterAlpha = cdStyleSwitchAt
    ? Math.min(1, Math.max(0.15, (performance.now() - cdStyleSwitchAt) / 220))
    : 1;
  ctx.save();
  if (!isLight) ctx.globalCompositeOperation = "lighter";
  for (let j = 0; j < emberParticles.length; j++) {
    const p = emberParticles[j];
    const life = 1 - p.age / p.maxAge;
    if (life <= 0.01) continue;
    const fadeIn = Math.min(1, p.age / 0.07);
    const twinkle = 0.80 + 0.20 * Math.sin(p.phase + p.age * 10.5);
    // Soft spatial fade before reaching right/top/bottom canvas borders (never stains sibling button)
    const rightFade = Math.max(0, Math.min(1, (cw - 2 - p.x) / 18));
    const topFade = Math.max(0, Math.min(1, (p.y - 2) / 12));
    const botFade = Math.max(0, Math.min(1, (ch - 2 - p.y) / 12));
    const a = Math.pow(life, 1.45) * fadeIn * twinkle * rightFade * topFade * botFade * (isLight ? 0.72 : 0.94) * emberEnterAlpha;
    if (a <= 0.015) continue;

    ctx.globalAlpha = a;
    const r = p.size * (0.38 + life * 0.68);

    // Young particles retain crisp peeled micro-pixel identity; older ones melt into silky glowing dust
    if (p.isPixel && p.age < 0.28) {
      const gsp = p.tier === 1 ? sp.grainAccent : sp.grainPrimary;
      const d = r * 2.15;
      ctx.drawImage(gsp, p.x - d / 2, p.y - d / 2, d, d);
    } else {
      const dsp = p.tier === 2 ? sp.core : p.tier === 1 ? sp.accent : sp.primary;
      const speed = Math.hypot(p.vx, p.vy);
      const stretch = 1 + Math.min(0.65, speed / 75);
      const baseD = r * (p.tier === 2 ? 4.4 : 3.8);
      if (stretch > 1.12 && p.tier >= 1) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.atan2(p.vy, p.vx));
        ctx.drawImage(dsp, (-baseD * stretch) / 2, -baseD / 2, baseD * stretch, baseD);
        ctx.restore();
      } else {
        ctx.drawImage(dsp, p.x - baseD / 2, p.y - baseD / 2, baseD, baseD);
      }
    }
  }
  ctx.restore();
}

function setConfirmLabels(mainText, secNum, style) {
  if (style === "pixel-btn" && secNum > 0) {
    els.applyPlanLabel.innerHTML = `<span>${mainText}</span><span class="btn-sec-pill">${secNum}s</span>`;
    els.applyPlanLabelSolid.textContent = "";
    return;
  }
  if ((style === "dissolve" || style === "ember") && secNum > 0) {
    const html = `<span>${mainText}</span><span class="cd-sec-num">(${secNum}s)</span>`;
    els.applyPlanLabel.innerHTML = html;
    els.applyPlanLabelSolid.innerHTML = html;
    return;
  }
  const text = secNum > 0 ? `${mainText} (${secNum}s)` : mainText;
  els.applyPlanLabel.textContent = text;
  els.applyPlanLabelSolid.textContent = text;
}

function stopCountdownUiTimer() {
  if (countdownUiTimer) {
    clearInterval(countdownUiTimer);
    countdownUiTimer = null;
  }
  if (countdownRafId) {
    cancelAnimationFrame(countdownRafId);
    countdownRafId = null;
  }
  cdLastFrameTs = 0;
}

function isAutoApplyActive() {
  const plan = getActivePreviewPlan();
  const state = getActiveAutoApplyState();
  return Boolean(
    plan &&
    state &&
    state.planId === plan.planId &&
    !state.paused &&
    state.deadline > Date.now()
  );
}

function countdownFrameLoop(now) {
  if (!isAutoApplyActive()) {
    countdownRafId = null;
    renderAutoApplyUi();
    return;
  }
  const dt = cdLastFrameTs ? Math.min(0.05, Math.max(0.001, (now - cdLastFrameTs) / 1000)) : 0.016;
  cdLastFrameTs = now;

  const state = getActiveAutoApplyState();
  const remainMs = Math.max(0, state.deadline - Date.now());
  const remainSec = Math.ceil(remainMs / 1000);
  const pct = Math.max(0, Math.min(100, (remainMs / AUTO_APPLY_DURATION_MS) * 100));
  const urgent = remainMs > 0 && remainMs <= 3000;

  if (remainMs <= 0 && demoCountdownActive && !hasRealPreviewPlan()) {
    finishDemoCountdownPreview();
    return;
  }

  if (demoCountdownActive && !hasRealPreviewPlan() && remainSec >= 1 && remainSec <= 3 && remainSec !== demoCountdownLastTickSec) {
    demoCountdownLastTickSec = remainSec;
    playLocalSound("countdown_tick", { step: remainSec });
  }

  renderAutoApplyTextsAndClasses(remainMs, remainSec, pct, urgent, false);

  if (countdownStyle === "pixel-bar") {
    if (now - cdLastPixelPaintTs >= 90) {
      cdLastPixelPaintTs = now;
      cdTick += 1;
      for (let i = 0; i < 40; i++) pxFuseNoise[i] = Math.random();
      paintPixelFuse(remainMs, false, urgent);
    }
  } else if (countdownStyle === "pixel-btn") {
    if (now - cdLastPixelPaintTs >= 90) {
      cdLastPixelPaintTs = now;
      cdTick += 1;
      for (let i = 0; i < 72; i++) btnPxNoise[i] = Math.random();
      paintPixelBtn(remainMs, remainSec, false, urgent);
    }
  } else if (countdownStyle === "dissolve") {
    paintDissolveCanvas(pct / 100, urgent, dt, true);
  } else if (countdownStyle === "ember") {
    paintEmber5A(pct / 100, urgent, dt, true);
  } else {
    els.applyPlanBar.style.width = `${pct.toFixed(1)}%`;
  }

  countdownRafId = requestAnimationFrame(countdownFrameLoop);
}

function renderAutoApplyTextsAndClasses(remainMs, remainSec, pct, urgent, paused) {
  const isDemo = demoCountdownActive && !hasRealPreviewPlan();
  const mainLabel = remainSec > 0 ? "确认并分组" : isDemo ? "试播完成" : "正在自动分组...";
  const isCounting = !paused && remainMs > 0;

  els.applyPlan.classList.toggle("is-countdown-active", isCounting || (countdownStyle === "pixel-btn" && paused));
  els.applyPlan.classList.toggle("is-urgent", isCounting && urgent);

  setConfirmLabels(mainLabel, isCounting ? remainSec : 0, countdownStyle);

  if (countdownStyle === "pixel-bar") {
    els.autoApplySlot.classList.remove("is-open");
    els.pixelFuseSlot.classList.add("is-open");
    els.pixelFuseBar.classList.toggle("is-urgent", isCounting && urgent);
    els.pixelFuseBar.classList.toggle("is-paused", paused);
    els.pxCdClock.textContent = `${(remainMs / 1000).toFixed(1)}s`;
    els.pxCdTitle.textContent = paused
      ? (getActiveAutoApplyState()?.reason || "已暂停 · 像素引信已冻结")
      : isDemo
      ? (urgent ? "试播 · 即将归零（仅预览）" : "试播 · 像素引信倒计时（仅预览）")
      : urgent
      ? "即将自动执行 · 操作即暂停"
      : "自动分组倒计时 · 操作即暂停";
    if (isCounting) {
      els.pxCdPause.style.display = "inline-block";
      els.pxCdPause.textContent = "暂停";
    } else if (isDemo && paused) {
      els.pxCdPause.style.display = "inline-block";
      els.pxCdPause.textContent = "重播 10s";
    } else {
      els.pxCdPause.style.display = "none";
    }
  } else {
    els.pixelFuseSlot.classList.remove("is-open");
    els.autoApplySlot.classList.add("is-open");
    els.autoApplyBar.classList.toggle("paused", paused);
    els.autoApplyText.textContent = paused
      ? (getActiveAutoApplyState()?.reason || "已暂停自动确认，调整后请手动点击「确认并分组」。")
      : isDemo
      ? `试播 · ${remainSec} 秒后结束（仅预览）`
      : remainSec > 0
      ? `${remainSec} 秒后自动执行，编辑或展开即暂停`
      : "倒计时结束，正在自动执行...";
    if (isCounting) {
      els.pauseAutoApply.style.display = "inline-block";
      els.pauseAutoApply.textContent = "暂停";
    } else if (isDemo && paused) {
      els.pauseAutoApply.style.display = "inline-block";
      els.pauseAutoApply.textContent = "重播 10s";
    } else {
      els.pauseAutoApply.style.display = "none";
    }
  }
}

function renderAutoApplyUi() {
  const plan = getActivePreviewPlan();
  const state = getActiveAutoApplyState();

  if (!plan || !Array.isArray(plan.groups) || !plan.groups.length) {
    stopCountdownUiTimer();
    els.autoApplySlot.classList.remove("is-open");
    els.pixelFuseSlot.classList.remove("is-open");
    els.applyPlan.classList.remove("is-countdown-active", "is-urgent");
    els.applyPlanBar.style.width = "0%";
    els.applyPlanLabel.textContent = "确认并分组";
    els.applyPlanLabelSolid.textContent = "确认并分组";
    els.applyPlanLabelSolid.style.clipPath = "";
    els.applyPlanLabelSolid.style.webkitMaskImage = "";
    els.applyPlanLabelSolid.style.maskImage = "";
    clearParticleCanvases();
    return;
  }

  const stateMatches = state && state.planId === plan.planId;
  if (stateMatches && !state.paused && state.deadline > 0) {
    const remainMs = Math.max(0, state.deadline - Date.now());
    const remainSec = Math.ceil(remainMs / 1000);
    const pct = Math.max(0, Math.min(100, (remainMs / AUTO_APPLY_DURATION_MS) * 100));
    const urgent = remainMs > 0 && remainMs <= 3000;

    if (remainMs <= 0 && demoCountdownActive && !hasRealPreviewPlan()) {
      finishDemoCountdownPreview();
      return;
    }

    if (demoCountdownActive && !hasRealPreviewPlan() && remainSec >= 1 && remainSec <= 3 && remainSec !== demoCountdownLastTickSec) {
      demoCountdownLastTickSec = remainSec;
      playLocalSound("countdown_tick", { step: remainSec });
    }

    renderAutoApplyTextsAndClasses(remainMs, remainSec, pct, urgent, false);

    if (countdownStyle !== "ember" && countdownStyle !== "dissolve") {
      clearParticleCanvases();
    } else if (countdownStyle === "ember") {
      const dc = els.dissolveCanvas?.getContext("2d");
      if (dc) dc.clearRect(0, 0, els.dissolveCanvas.width, els.dissolveCanvas.height);
    } else if (countdownStyle === "dissolve") {
      const ec = els.emberCanvas?.getContext("2d");
      if (ec) ec.clearRect(0, 0, els.emberCanvas.width, els.emberCanvas.height);
    }

    if (countdownStyle === "pixel-bar") {
      paintPixelFuse(remainMs, false, urgent);
    } else if (countdownStyle === "pixel-btn") {
      paintPixelBtn(remainMs, remainSec, false, urgent);
    } else if (countdownStyle === "dissolve") {
      paintDissolveCanvas(pct / 100, urgent, 0.016, false);
    } else if (countdownStyle === "ember") {
      paintEmber5A(pct / 100, urgent, 0.016, false);
    } else {
      els.applyPlanBar.style.width = `${pct.toFixed(1)}%`;
    }

    if (prefersReducedMotion()) {
      if (!countdownUiTimer) {
        countdownUiTimer = setInterval(renderAutoApplyUi, 500);
      }
    } else if (!countdownRafId && remainMs > 0) {
      cdLastFrameTs = performance.now();
      cdLastPixelPaintTs = 0;
      countdownRafId = requestAnimationFrame(countdownFrameLoop);
    }
    return;
  }

  stopCountdownUiTimer();
  els.applyPlanBar.style.width = "0%";
  els.applyPlanLabelSolid.style.clipPath = "";
  els.applyPlanLabelSolid.style.webkitMaskImage = "";
  els.applyPlanLabelSolid.style.maskImage = "";
  clearParticleCanvases();

  if (stateMatches && state.paused && state.reason) {
    renderAutoApplyTextsAndClasses(0, 0, 0, false, true);
    if (countdownStyle === "pixel-bar") {
      paintPixelFuse(0, true, false);
    } else if (countdownStyle === "pixel-btn") {
      paintPixelBtn(0, 0, true, false);
    }
  } else {
    els.applyPlan.classList.remove("is-countdown-active", "is-urgent");
    els.applyPlanLabel.textContent = "确认并分组";
    els.applyPlanLabelSolid.textContent = "确认并分组";
    els.autoApplySlot.classList.remove("is-open");
    els.pixelFuseSlot.classList.remove("is-open");
  }
}

function pauseAutoApplyOnInteraction(reason) {
  if (!isAutoApplyActive()) return;
  const pauseReason = reason || "已暂停自动确认，调整后请手动点击「确认并分组」。";
  if (demoCountdownActive && !hasRealPreviewPlan()) {
    demoCountdownState = {
      planId: demoCountdownPlan.planId,
      deadline: 0,
      paused: true,
      reason: reason || "已暂停试播倒计时，可点「重播 10s」或切换倒计时动效。",
    };
    renderAutoApplyUi();
    return;
  }
  autoApplyState = {
    planId: pendingPlan.planId,
    deadline: 0,
    paused: true,
    reason: pauseReason,
  };
  renderAutoApplyUi();
  chrome.runtime.sendMessage({
    type: "PAUSE_AUTO_APPLY",
    payload: { planId: pendingPlan.planId, reason: pauseReason },
  });
}

function setPreviewCollapseOpen(open) {
  if (!els.previewCollapse) return;
  if (previewSettleTimer) {
    clearTimeout(previewSettleTimer);
    previewSettleTimer = null;
  }
  if (open) {
    const alreadyOpen = els.previewCollapse.classList.contains("is-open");
    els.previewCollapse.classList.add("is-open");
    if (alreadyOpen) {
      els.previewCollapse.classList.add("is-settled");
    } else {
      previewSettleTimer = setTimeout(() => {
        previewSettleTimer = null;
        if (els.previewCollapse.classList.contains("is-open")) {
          els.previewCollapse.classList.add("is-settled");
        }
      }, 290);
    }
  } else {
    els.previewCollapse.classList.remove("is-settled", "is-open");
  }
}

function renderPreview(force = false) {
  const plan = getActivePreviewPlan();
  if (!plan || !Array.isArray(plan.groups) || !plan.groups.length) {
    renderedPlanKey = "";
    document.body.classList.remove("has-preview");
    setPreviewCollapseOpen(false);
    renderAutoApplyUi();
    setTimeout(() => {
      if (!getActivePreviewPlan()) {
        els.previewList.innerHTML = "";
        els.previewMeta.textContent = "";
      }
    }, 280);
    return;
  }
  const isDemo = demoCountdownActive && !hasRealPreviewPlan();
  document.body.classList.add("has-preview");
  setPreviewCollapseOpen(true);
  const totalTabs = plan.groups.reduce((sum, g) => sum + (g.tabIds ? g.tabIds.length : 0), 0);
  els.previewMeta.textContent = isDemo ? `试播 · ${plan.groups.length} 组` : `${plan.groups.length} 组 · ${totalTabs} 页`;

  const planKey = `${plan.planId || plan.createdAt || ""}:${plan.groups.length}`;
  if (!force && planKey === renderedPlanKey) {
    renderAutoApplyUi();
    return;
  }
  renderedPlanKey = planKey;
  els.previewList.innerHTML = "";
  const tabMeta = plan.tabMeta || {};
  plan.groups.forEach((g, idx) => {
    const wrap = document.createElement("div");
    wrap.className = "preview-group";

    const row = document.createElement("div");
    row.className = "preview-item";

    const dot = document.createElement("span");
    dot.className = "color-dot";
    dot.style.background = COLOR_HEX[g.color] || COLOR_HEX.grey;

    const input = document.createElement("input");
    input.type = "text";
    input.value = g.title;
    input.setAttribute("aria-label", `分组名称：${g.title}`);
    input.addEventListener("focus", () => {
      pauseAutoApplyOnInteraction();
    });
    input.addEventListener("input", () => {
      pauseAutoApplyOnInteraction();
      plan.groups[idx].title = input.value;
    });

    const tabsWrap = document.createElement("div");
    tabsWrap.className = "preview-tabs-wrap";
    const tabsBox = document.createElement("div");
    tabsBox.className = "preview-tabs";
    const tabsInner = document.createElement("div");
    tabsInner.className = "preview-tabs-inner";

    for (const id of g.tabIds) {
      const m = tabMeta[id];
      const line = document.createElement("div");
      line.className = "preview-tab-line";
      if (m) {
        const titleSpan = document.createElement("span");
        titleSpan.className = "preview-tab-title";
        titleSpan.textContent = m.title || m.host || `#${id}`;
        const hostSpan = document.createElement("span");
        hostSpan.className = "preview-tab-host";
        hostSpan.textContent = m.host || "";
        line.append(titleSpan, hostSpan);
        line.title = `${m.title} (${m.host})`;
      } else {
        const titleSpan = document.createElement("span");
        titleSpan.className = "preview-tab-title";
        titleSpan.textContent = `#${id}`;
        line.append(titleSpan);
        line.title = `#${id}`;
      }
      tabsInner.appendChild(line);
    }
    tabsBox.appendChild(tabsInner);
    tabsWrap.appendChild(tabsBox);

    const count = document.createElement("button");
    count.type = "button";
    count.className = "preview-count";
    count.setAttribute("aria-expanded", "false");
    count.innerHTML = `<span>${g.tabIds.length} 页</span><svg class="chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>`;
    count.title = "点击展开/收起组内标签列表";
    count.addEventListener("click", () => {
      pauseAutoApplyOnInteraction();
      const opened = tabsWrap.classList.toggle("open");
      count.setAttribute("aria-expanded", String(opened));
    });

    const del = document.createElement("button");
    del.type = "button";
    del.className = "preview-del";
    del.textContent = "×";
    del.setAttribute("aria-label", `删除分组 ${g.title}`);
    del.title = "删除此组（标签页保持未分组）";
    del.addEventListener("click", () => {
      pauseAutoApplyOnInteraction();
      plan.groups.splice(idx, 1);
      if (isDemo && !plan.groups.length) {
        stopDemoCountdownPreview();
        return;
      }
      renderPreview(true);
    });

    row.append(dot, input, count, del);
    wrap.append(row, tabsWrap);
    els.previewList.appendChild(wrap);
  });
  renderAutoApplyUi();
}

function renderJob() {
  const isRunning = currentState === "running";
  if (isRunning && demoScanActive) {
    demoScanActive = false;
  }
  if (!isRunning) {
    lastRealPct = 0;
  } else if (currentStartedAt && currentStartedAt !== scanRunId) {
    scanRunId = currentStartedAt;
    lastRealPct = 0;
  }

  const hasPreview = Boolean(pendingPlan && Array.isArray(pendingPlan.groups) && pendingPlan.groups.length);
  const showUndo = !isRunning && hasSnapshot;
  els.run.disabled = isRunning;
  els.run.classList.toggle("is-running", isRunning || demoScanActive);
  els.runLabel.textContent = isRunning ? "正在分析标签页..." : demoScanActive ? "动效试播中..." : hasPreview ? "重新扫描预览" : "AI 扫描预览";
  els.cancel.style.display = isRunning ? "flex" : "none";
  els.undo.style.display = showUndo ? "flex" : "none";
  els.bentoTools.classList.toggle("has-undo", showUndo);
  renderPreview();
  syncScanUiState();

  let statusText = "";
  if (isRunning && currentStartedAt) {
    const elapsed = Math.max(0, Math.floor((Date.now() - currentStartedAt) / 1000));
    const staleHint = elapsed >= 90 ? "\n（已超过 90 秒，可能已中断，可点「取消 / 重置状态」重试）" : "";
    statusText = `${currentMessage}\n已运行 ${elapsed}s${staleHint}`;
  } else {
    statusText = currentMessage || "";
  }
  els.status.textContent = statusText;
  els.statusCard.dataset.state = currentState || "idle";
  els.statusCard.classList.toggle("has-message", Boolean(statusText.trim()));

  if (isRunning && !tickTimer) {
    tickTimer = setInterval(renderJob, 1000);
  } else if (!isRunning && tickTimer) {
    clearInterval(tickTimer);
    tickTimer = null;
  }
}

function loadJobState() {
  chrome.storage.local.get(
    [
      "jobState",
      "jobMessage",
      "jobProgress",
      "jobProgressCap",
      "jobStartedAt",
      "jobStageStartedAt",
      "lastSnapshot",
      "pendingPlan",
      "autoApplyState",
    ],
    (s) => {
      currentState = s.jobState || "idle";
      currentMessage = s.jobMessage || "";
      currentProgress = Number(s.jobProgress) || 0;
      currentProgressCap = Number(s.jobProgressCap) || 0;
      currentStartedAt = s.jobStartedAt || 0;
      currentStageStartedAt = s.jobStageStartedAt || s.jobStartedAt || 0;
      hasSnapshot = Boolean(s.lastSnapshot && s.lastSnapshot.tabs && s.lastSnapshot.tabs.length);
      pendingPlan = s.pendingPlan || null;
      if (hasRealPreviewPlan()) {
        demoCountdownActive = false;
        demoCountdownPlan = null;
        demoCountdownState = null;
      }
      autoApplyState = s.autoApplyState || null;
      renderJob();
      if (currentState !== "running") refreshWindowStats();
    }
  );
}

chrome.storage.local.get(
  [
    "themeMode",
    "themePalette",
    "scanStyle",
    "countdownStyle",
    "soundMode",
    "baseUrl",
    "apiKey",
    "model",
    "enableThinking",
    "keepExisting",
    "autoCollapse",
    "autoApply",
    "jobState",
    "jobMessage",
    "jobProgress",
    "jobProgressCap",
    "jobStartedAt",
    "jobStageStartedAt",
    "lastSnapshot",
    "pendingPlan",
    "autoApplyState",
  ],
  (cfg) => {
    applyAppearance({
      themeMode: cfg.themeMode || "auto",
      themePalette: cfg.themePalette || "botanical",
      scanStyle: cfg.scanStyle || "auto",
      countdownStyle: cfg.countdownStyle || "default",
      soundMode: cfg.soundMode || "soft",
    });
    els.baseUrl.value = cfg.baseUrl || "https://open.bigmodel.cn/api/paas/v4";
    els.apiKey.value = cfg.apiKey || "";
    els.model.value = cfg.model || "glm-4-flash";
    els.enableThinking.checked = Boolean(cfg.enableThinking);
    updateThinkingVisibility();
    updateConfigBadge();
    if (!els.apiKey.value.trim() || !els.baseUrl.value.trim() || !els.model.value.trim()) {
      setConfigOpen(true);
    }
    els.keepExisting.checked = Boolean(cfg.keepExisting);
    els.autoCollapse.checked = cfg.autoCollapse !== false;
    els.autoApply.checked = cfg.autoApply !== false;
    currentState = cfg.jobState || "idle";
    currentMessage = cfg.jobMessage || "";
    currentProgress = Number(cfg.jobProgress) || 0;
    currentProgressCap = Number(cfg.jobProgressCap) || 0;
    currentStartedAt = cfg.jobStartedAt || 0;
    currentStageStartedAt = cfg.jobStageStartedAt || cfg.jobStartedAt || 0;
    hasSnapshot = Boolean(cfg.lastSnapshot && cfg.lastSnapshot.tabs && cfg.lastSnapshot.tabs.length);
    pendingPlan = cfg.pendingPlan || null;
    autoApplyState = cfg.autoApplyState || null;
    renderJob();
    refreshWindowStats();
    if (currentState === "running" || (pendingPlan && autoApplyState && !autoApplyState.paused)) {
      chrome.runtime.sendMessage({ type: "PING_RECOVERY" }, () => void chrome.runtime.lastError);
    }
  }
);

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (changes.themeMode || changes.themePalette || changes.scanStyle || changes.countdownStyle || changes.soundMode) {
    applyAppearance({
      ...(changes.themeMode ? { themeMode: changes.themeMode.newValue || "auto" } : {}),
      ...(changes.themePalette ? { themePalette: changes.themePalette.newValue || "botanical" } : {}),
      ...(changes.scanStyle ? { scanStyle: changes.scanStyle.newValue || "auto" } : {}),
      ...(changes.countdownStyle ? { countdownStyle: changes.countdownStyle.newValue || "default" } : {}),
      ...(changes.soundMode ? { soundMode: changes.soundMode.newValue || "soft" } : {}),
    });
  }
  if (
    changes.jobState ||
    changes.jobMessage ||
    changes.jobProgress ||
    changes.jobProgressCap ||
    changes.jobStartedAt ||
    changes.jobStageStartedAt ||
    changes.lastSnapshot ||
    changes.pendingPlan
  ) {
    loadJobState();
    return;
  }
  if (changes.autoApplyState) {
    autoApplyState = changes.autoApplyState.newValue || null;
    renderAutoApplyUi();
  }
});

function saveCfg() {
  chrome.storage.local.set({
    baseUrl: els.baseUrl.value.trim().replace(/\/+$/, ""),
    apiKey: els.apiKey.value.trim(),
    model: els.model.value.trim(),
    enableThinking: els.enableThinking.checked,
    keepExisting: els.keepExisting.checked,
    autoCollapse: els.autoCollapse.checked,
    autoApply: els.autoApply.checked,
  });
}

[els.baseUrl, els.apiKey, els.model].forEach((input) => {
  input.addEventListener("input", () => {
    if (input === els.model) updateThinkingVisibility();
    updateConfigBadge();
    saveCfg();
  });
  input.addEventListener("change", () => {
    if (input === els.model) updateThinkingVisibility();
    updateConfigBadge();
    saveCfg();
  });
});
[els.enableThinking, els.keepExisting, els.autoCollapse, els.autoApply].forEach((cb) => {
  cb.addEventListener("change", () => {
    saveCfg();
    playLocalSound("tick");
    if (cb !== els.enableThinking) pauseAutoApplyOnInteraction();
  });
});

els.previewList.addEventListener("scroll", () => {
  if (els.previewList.scrollTop > 0) pauseAutoApplyOnInteraction();
}, { passive: true });

function handlePauseOrReplayCountdown() {
  if (demoCountdownActive && !hasRealPreviewPlan()) {
    if (demoCountdownState && demoCountdownState.paused) {
      playLocalSound("tick");
      restartDemoCountdownClock();
    } else {
      playLocalSound("pause");
      pauseAutoApplyOnInteraction("已暂停试播倒计时，可点「重播 10s」或切换倒计时动效。");
    }
    return;
  }
  pauseAutoApplyOnInteraction("已手动暂停自动确认，检查完成后请点击「确认并分组」。");
}

els.pauseAutoApply.addEventListener("click", handlePauseOrReplayCountdown);
els.pxCdPause.addEventListener("click", handlePauseOrReplayCountdown);

els.applyPlan.addEventListener("click", () => {
  if (demoCountdownActive && !hasRealPreviewPlan()) {
    playLocalSound("tick");
    stopDemoCountdownPreview();
    return;
  }
  if (!pendingPlan || !pendingPlan.groups.length) return;
  stopCountdownUiTimer();
  autoApplyState = null;
  chrome.runtime.sendMessage({
    type: "APPLY_PLAN",
    payload: {
      planId: pendingPlan.planId,
      groups: pendingPlan.groups,
      windowId: pendingPlan.windowId,
      keepExisting: Boolean(pendingPlan.keepExisting ?? els.keepExisting.checked),
      autoCollapse: els.autoCollapse.checked,
    },
  });
});

els.discardPlan.addEventListener("click", () => {
  if (demoCountdownActive && !hasRealPreviewPlan()) {
    playLocalSound("pause");
    stopDemoCountdownPreview();
    return;
  }
  playLocalSound("pause");
  stopCountdownUiTimer();
  pendingPlan = null;
  autoApplyState = null;
  renderPreview(true);
  chrome.runtime.sendMessage({ type: "DISCARD_PLAN" });
});

els.cancel.addEventListener("click", () => {
  playLocalSound("pause");
  chrome.runtime.sendMessage({ type: "CANCEL_GROUPING" });
});

els.exportSnapshot.addEventListener("click", async () => {
  try {
    const win = await chrome.windows.getCurrent();
    const [groups, tabs] = await Promise.all([
      chrome.tabGroups.query({ windowId: win.id }),
      chrome.tabs.query({ windowId: win.id }),
    ]);
    const gMap = Object.fromEntries(groups.map((g) => [g.id, g.title || "(无名)"]));
    const payload = {
      capturedAt: new Date().toISOString(),
      windowId: win.id,
      totalTabs: tabs.length,
      totalGroups: groups.length,
      groups: groups.map((g) => ({
        id: g.id,
        title: g.title || "(无名)",
        color: g.color,
        collapsed: Boolean(g.collapsed),
        count: tabs.filter((t) => t.groupId === g.id).length,
      })),
      tabs: tabs.map((t) => ({
        id: t.id,
        index: t.index,
        pinned: Boolean(t.pinned),
        active: Boolean(t.active),
        group: gMap[t.groupId] || null,
        title: t.title || "",
        url: t.url || "",
        realUrl: extractRealUrl(t.url || ""),
      })),
    };
    await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
    currentState = "done";
    currentMessage = `已复制快照：${groups.length} 个分组，${tabs.length} 个标签页 JSON。`;
    currentStartedAt = 0;
    playLocalSound("preview_ready");
    renderJob();
  } catch (err) {
    currentState = "error";
    currentMessage = `复制快照失败：${err.message}`;
    currentStartedAt = 0;
    playLocalSound("error");
    renderJob();
  }
});

els.undo.addEventListener("click", () => {
  chrome.runtime.sendMessage({ type: "UNDO_GROUPING" });
});

els.scanDupes.addEventListener("click", async () => {
  const tabs = await chrome.tabs.query({ currentWindow: true });
  const byUrl = new Map();
  const nonLoginHosts = new Set();
  for (const t of tabs) {
    if (!t.id || !t.url || String(t.url).startsWith("chrome://")) continue;
    const real = extractRealUrl(t.url);
    try {
      const u = new URL(real);
      if (u.protocol.startsWith("http") && !/^\/(login|signin|oauth|auth)\b/i.test(u.pathname)) {
        nonLoginHosts.add(u.hostname.replace(/^www\./, "").toLowerCase());
      }
    } catch {}
    const key = normalizeUrl(t.url);
    if (!key) continue;
    if (!byUrl.has(key)) byUrl.set(key, []);
    byUrl.get(key).push(t);
  }

  const dupes = [];
  const dupeIdSet = new Set();
  const pairs = [];
  for (const group of byUrl.values()) {
    if (group.length <= 1) continue;
    group.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (a.active !== b.active) return a.active ? -1 : 1;
      return (a.index || 0) - (b.index || 0);
    });
    const keeper = group[0];
    const reason = keeper.pinned ? "已固定" : keeper.active ? "当前页" : "最靠左";
    const toClose = [];
    for (let i = 1; i < group.length; i++) {
      if (!group[i].pinned && !group[i].active) {
        dupes.push(group[i]);
        dupeIdSet.add(group[i].id);
        toClose.push(group[i]);
      }
    }
    if (toClose.length) pairs.push({ keeper, reason, toClose });
  }

  const staleLogins = [];
  for (const t of tabs) {
    if (!t.id || t.pinned || t.active || dupeIdSet.has(t.id)) continue;
    const real = extractRealUrl(t.url || "");
    try {
      const u = new URL(real);
      const host = u.hostname.replace(/^www\./, "").toLowerCase();
      if (u.protocol.startsWith("http") && /^\/(login|signin)\b/i.test(u.pathname) && nonLoginHosts.has(host)) {
        staleLogins.push(t);
        dupes.push(t);
        dupeIdSet.add(t.id);
      }
    } catch {}
  }

  pendingDupeIds = dupes.map((t) => t.id);
  if (!dupes.length) {
    els.closeDupes.style.display = "none";
    currentState = "idle";
    currentMessage = "未检测到重复页或登录残页。";
    currentStartedAt = 0;
    renderJob();
    return;
  }

  const lines = [];
  for (const { keeper, reason, toClose } of pairs.slice(0, 4)) {
    const title = (keeper.title || keeper.url || "").slice(0, 30);
    lines.push(`• ${title}`);
    lines.push(`  保留(${reason}) | 将关闭 ${toClose.length} 个`);
  }
  if (staleLogins.length) {
    lines.push(`• 同域登录残页：${staleLogins.length} 个（如 ${(staleLogins[0].title || "").slice(0, 22)}）`);
  }
  const more = pairs.length > 4 ? `\n...等共 ${pairs.length} 组重复 + ${staleLogins.length} 个登录残页` : "";
  els.closeDupes.textContent = `关闭重复 / 残页（${dupes.length}）`;
  els.closeDupes.style.display = "flex";
  currentState = "idle";
  currentMessage = `发现 ${dupes.length} 个可清理页：\n${lines.join("\n")}${more}`;
  currentStartedAt = 0;
  renderJob();
});

els.closeDupes.addEventListener("click", async () => {
  if (!pendingDupeIds.length) return;
  const ids = pendingDupeIds.slice();
  pendingDupeIds = [];
  await chrome.tabs.remove(ids);
  els.closeDupes.style.display = "none";
  currentState = "done";
  currentMessage = `已关闭 ${ids.length} 个重复标签页。`;
  currentStartedAt = 0;
  playLocalSound("undo_done");
  renderJob();
  refreshWindowStats();
});

els.ungroup.addEventListener("click", async () => {
  const tabs = await chrome.tabs.query({ currentWindow: true });
  const ids = tabs.filter((t) => t.groupId !== -1).map((t) => t.id);
  if (ids.length) await chrome.tabs.ungroup(ids);
  await chrome.storage.local.set({
    jobState: "idle",
    jobMessage: `已解散 ${ids.length} 个标签页的分组。`,
    jobStartedAt: 0,
  });
  await chrome.action.setBadgeText({ text: "" });
  playLocalSound("undo_done");
  refreshWindowStats();
});

els.run.addEventListener("click", async () => {
  saveCfg();
  const baseUrl = els.baseUrl.value.trim().replace(/\/+$/, "");
  const apiKey = els.apiKey.value.trim();
  const model = els.model.value.trim();
  const enableThinking = THINKING_MODEL_RE.test(model) && els.enableThinking.checked;
  const keepExisting = els.keepExisting.checked;
  const autoCollapse = els.autoCollapse.checked;
  const autoApply = els.autoApply.checked;

  if (!baseUrl || !apiKey || !model) {
    setConfigOpen(true);
    if (!baseUrl) els.baseUrl.focus();
    else if (!apiKey) els.apiKey.focus();
    else els.model.focus();
    currentState = "error";
    currentMessage = "请先填好 Base URL、API Key 和 Model。";
    currentStartedAt = 0;
    playLocalSound("error");
    renderJob();
    return;
  }

  const win = await chrome.windows.getCurrent();
  stopAllDemoPreviews();
  stopCountdownUiTimer();
  autoApplyState = null;
  const nowTs = Date.now();
  currentState = "running";
  currentMessage = "正在唤醒后台服务...";
  currentProgress = 10;
  currentProgressCap = 24;
  currentStartedAt = nowTs;
  currentStageStartedAt = nowTs;
  lastRealPct = 0;
  playLocalSound("scan_start");
  renderJob();
  chrome.runtime.sendMessage(
    {
      type: "SCAN_PREVIEW",
      payload: { baseUrl, apiKey, model, enableThinking, keepExisting, autoCollapse, autoApply, windowId: win.id },
    },
    () => {
      if (chrome.runtime.lastError) {
        currentState = "error";
        currentMessage = `后台唤醒失败：${chrome.runtime.lastError.message}。请在 chrome://extensions 刷新扩展。`;
        currentStartedAt = 0;
        renderJob();
      }
    }
  );
});

window.addEventListener("resize", () => syncSegThumbs(true));
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => syncSegThumbs(true));
}

if (IS_EMBEDDED) {
  const headerEl = document.querySelector("body > header");
  const mainEl = document.querySelector("body > main");
  if (typeof ResizeObserver === "function") {
    const ro = new ResizeObserver(() => postEmbeddedMetrics());
    if (headerEl) ro.observe(headerEl);
    if (mainEl) ro.observe(mainEl);
  }
  window.addEventListener("load", () => postEmbeddedMetrics());
  if (window.matchMedia) {
    const darkMq = window.matchMedia("(prefers-color-scheme: dark)");
    if (darkMq.addEventListener) darkMq.addEventListener("change", () => postEmbeddedMetrics());
  }
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") {
      document.activeElement.blur();
      return;
    }
    try {
      window.parent.postMessage({ type: "EGO_POPUP_CLOSE" }, "*");
    } catch {}
  });
  postEmbeddedMetrics();
}
