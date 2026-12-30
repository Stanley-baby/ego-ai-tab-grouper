const COLORS = ["grey", "blue", "red", "yellow", "green", "pink", "purple", "cyan", "orange"];
const REQUEST_TIMEOUT_MS = 40000;
const REASONING_TIMEOUT_MS = 60000;
const REASONING_MODEL_RE = /(?:^|[-_/.])(?:z1|r1|o1|o3|o4|qwq|reasoner|thinking)(?:$|[-_/.])/i;
const BATCH_SIZE = 28;
const BATCH_CONCURRENCY = 2;
const BANNED_GROUP_RE = /^(?:(?:IT|AI|API|MCP|CLI|Web|网络|常用|实用|技术|开发|办公|效率|在线|系统|综合|其他|杂项|网页|账号|社交|媒体|开源|项目|插件|代码库|代码|仓库|设计|云服务|个人|日常|软件|工具|应用|浏览器|搜索|引擎|平台)\s*[与和及/·\-]?\s*)*(?:工具资源|资源工具|工具应用|工具集|工具箱|应用集|软件工具|开源项目|搜索引擎|搜索平台|信息平台|工具|应用|资源|服务|项目|合集|集锦|网站|页面|主页|平台|相关|杂项|其他|综合|常用)$|(?:与(?:工具|资源|服务|API|平台|其他|杂项))$|(?:工具资源|资源工具|工具集|工具箱)$/i;
const PLATFORM_GROUP_RE = /^(?:google|谷歌|notion|cloudflare|github|gitlab|twitter|推特|youtube|油管|bilibili|哔哩哔哩|b站|知乎|小红书|抖音|微博|chrome|代码库|开源仓库|开源项目|搜索引擎)(?:$|[\s\-_/·A-Za-z]|与|搜索|应用|服务|生态|项目|仓库|集锦|开发|插件|工具|资源|平台|相关|文档|笔记|视频|主页|商店)/i;
const CONTAINER_HOSTS = new Set([
  "github.com",
  "gist.github.com",
  "app.notion.com",
  "notion.so",
  "youtube.com",
  "x.com",
  "twitter.com",
  "bilibili.com",
  "search.bilibili.com",
  "google.com",
  "chatgpt.com",
  "claude.ai",
  "chromewebstore.google.com",
]);
const ENTITY_STOP_WORDS = new Set([
  "http", "https", "www", "com", "net", "org", "app", "dev", "io", "cn", "hk", "us", "cc", "work", "store", "pages", "site", "link", "fun",
  "github", "gist", "google", "chrome", "chromewebstore", "notion", "youtube", "bilibili", "pinterest", "chatgpt", "claude", "codex", "cursor", "gemini", "openai", "deepseek", "cloudflare",
  "main", "master", "blob", "tree", "docs", "doc", "document", "readme", "references", "examples", "detail", "search", "pins", "status", "watch", "view", "home", "index", "login", "signin", "signup", "account", "dashboard", "settings", "production", "services", "workers", "prompts", "project", "product", "download", "release", "releases", "tag", "tags", "commit", "repositories", "history", "help", "topic", "blog", "case", "tools", "tool", "skills", "skill", "agent", "agents", "free", "open", "source", "with", "from", "your", "that", "this", "have", "into", "over", "more", "local", "file", "html", "json", "text", "image", "images", "video", "videos", "audio", "media", "design", "style", "styles", "color", "palette", "editor", "studio", "web", "cli", "mcp", "api", "keys", "new", "chat", "all", "list", "info", "page", "user", "users", "desktop", "documents", "downloads", "macos", "windows", "linux", "true", "false", "none", "flag", "lang", "utm_source", "authuser", "visit_id", "planid", "slug", "color", "dark", "blue", "green", "editorial", "film", "photography", "muted", "lookbook", "cream", "sage", "denim", "bring", "computers", "spaces", "portable", "across", "arbitrary", "based", "pure", "zero", "native", "computer", "model", "agnostic", "plain", "files", "edit", "comment", "export", "slides", "whiteboards", "sheets", "dashboards", "motion", "direct", "like", "boss", "management", "framework", "rigorous", "engineering", "evaluation", "governance", "portability", "system", "reusable", "outcomes", "yielding", "keep", "meaning", "find", "voice", "connect", "sidebar", "overview", "apple", "grade", "official", "typography", "click", "import", "draft", "sync", "compare", "interactive", "prototypes", "canvas", "share", "pinned", "feedback", "coding", "remove", "visible", "invisible", "provenance", "metadata", "python", "library", "common", "generative", "marks", "self", "hosted", "music", "manager", "match", "albums", "organize", "browser", "menu", "hide", "icons", "including", "ones", "stuck", "behind", "notch", "lightweight", "alternative", "guard", "sweep", "stale", "temp", "directories", "safely", "uses", "lsof", "link", "shortener", "analytics", "detector", "service", "translate", "instagram", "caption", "generator", "hot", "ranking", "country", "association", "form", "wallet", "community", "powered", "built", "plugin", "generate", "membership", "credits", "session", "turn", "popup", "background", "subagent", "reproduction", "methodology", "japanese", "aesthetic", "conversational", "direction", "concepts", "proof", "visual", "draws", "artboards", "decks", "verify", "reports", "pick", "pass", "right", "made", "decide", "turns", "podcast", "transcripts", "publishable", "articles", "compatible", "powerful", "proxy", "utility", "viewinvoice", "cgi", "bin", "appmsgpublish", "paper", "cube", "minimal"
]);
const NETWORK_PROXY_RE = /(?:karing|clash|v2ray|xray|sing-?box|mihomo|amneziawg|\bwarp\b|小火箭|argosbx|juhedingyue|lisahost|ping\.pe|itdog|\bvpn\b|\bvps\b|代理软件|节点订阅|聚合订阅|在线ping|在线tcping|测速|cn2|gia)/i;
const WATERMARK_RE = /(?:watermark|synthid|\braiw\b|去水印|移除[^，。]{0,12}水印)/i;
const AI_OR_SVG_GROUP_RE = /(?:AI|Agent|代理技能|智能体|大模型|SVG|排版|艺术|创作)/i;
const SVG_OR_LAYOUT_GROUP_RE = /(?:SVG|排版|公众号|图文|编辑|设计)/i;
const WATERMARK_GROUP_RE = /(?:水印|去水印|图像|媒体|下载)/i;
const NETWORK_GROUP_RE = /(?:网络|代理软件|节点|翻墙|VPS|运维|测速|订阅|服务器)/i;
const ANTIGRAVITY_GROUP_RE = /(?:antigravity|反重力|破甲)/i;
const SHARED_HOST_NOISE = new Set(["faak", "de5", "pages", "workers", "vercel", "netlify", "herokuapp", "blogspot", "wordpress"]);
const SEMANTIC_ENTITY_RULES = [
  { key: "gflow", re: /(?:flow\.google\.com|gflow-cli|xiaoer-flowapi|antigravity-flow|google flow)/i },
  { key: "watermark", re: WATERMARK_RE },
  { key: "wechat_pub", re: /(?:公众号|微信公众号|mp\.weixin\.qq\.com|xiumi|秀米|ipaiban|mars-editor|wechat-layout|md2wechat|wxsvg)/i },
  { key: "media_dl", re: /(?:media-downloader|视频下载技能|全网视图下载|bugpk)/i },
  { key: "design_ref", re: /(?:pinterest\.com\/search\/pins|artstudio-design|stringers\.io\/styles|art-director|color palette|editorial palette|lookbook|视觉美学|编辑美学)/i },
  { key: "antigravity", re: /(?:antigravity|反重力|无限N代|破甲插件|破甲系统)/i },
  { key: "agent_bridge", re: /(?:\bmcp\b|local-mcp|computer use|cua\.ai|codex-cu-bridge|geminidock|agent-desktop|ego\(lite\)|lite\.ego\.app)/i },
  { key: "agent_canvas", re: /(?:open-artifact|artideck|html-canvas)/i },
  { key: "agent_skills", re: /(?:yao-meta-skill|vercel-labs\/skills|shenqingchuan\/skills|podcast-to-article|less-ai-tone|dsh-purge|agent skill|\/skills\/)/i },
];
const SEMANTIC_LOCAL_LABELS = {
  gflow: "Google Flow工具",
  agent_bridge: "MCP与桌面桥接",
  agent_canvas: "AI画布与原型",
  agent_skills: "Agent技能治理",
  antigravity: "Antigravity生态",
  media_dl: "媒体下载技能",
  design_ref: "视觉设计灵感",
  watermark: "AI去水印",
};

function isSuspendedUrl(raw) {
  try {
    const u = new URL(raw || "");
    return u.protocol === "chrome-extension:" && u.pathname.endsWith("/suspended.html");
  } catch {
    return false;
  }
}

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
  } catch {}
  return raw || "";
}

function cleanTitle(rawTitle) {
  let t = String(rawTitle || "")
    .replace(/\s+·\s+https?:\/\/\S+$/i, "")
    .replace(/^\(\d+[^)]*\)\s*/, "")
    .replace(/\s+---\s+[\s\S]*$/, "")
    .trim();
  const commaParts = t.split(/[，,]/);
  if (commaParts.length >= 5) {
    t = commaParts.slice(0, 2).join(" - ").trim();
  } else if (t.length > 84) {
    const pipeParts = t.split(/\s*\|\s*/);
    if (pipeParts.length >= 3) {
      t = `${pipeParts[0]} | ${pipeParts[pipeParts.length - 1]}`.trim();
    } else {
      const clauses = t.split(/[，,。；;]/).slice(0, 2).join("，").trim();
      t = clauses.length >= 14 ? clauses : t;
    }
  }
  return t;
}

function getRepoKey(host, path) {
  if (host !== "github.com") return "";
  const parts = String(path || "").split("/").filter(Boolean);
  return parts.length >= 2 ? `github.com/${parts[0].toLowerCase()}/${parts[1].toLowerCase()}` : "github.com";
}

function extractRawEntities(host, path, title) {
  const hostCore = String(host || "")
    .replace(/\.(com|cn|net|org|io|app|dev|cc|hk|us|work|store|pages|fun|link|site|de5)(\.[a-z]{2,})?$/i, "")
    .split(".")
    .filter((seg) => seg && !SHARED_HOST_NOISE.has(seg.toLowerCase()));
  const text = `${hostCore.join(" ")} ${path || ""} ${title || ""}`.toLowerCase();
  const out = [];
  const seen = new Set();
  const fullForRule = `${host || ""}${path || ""} ${title || ""}`;
  for (const rule of SEMANTIC_ENTITY_RULES) {
    if (rule.re.test(fullForRule) && !seen.has(rule.key)) {
      seen.add(rule.key);
      out.push(rule.key);
    }
  }
  const tokens = text.match(/[a-z][a-z0-9]{3,}/g) || [];
  for (const tok of tokens) {
    if (ENTITY_STOP_WORDS.has(tok) || SHARED_HOST_NOISE.has(tok) || /^\d+$/.test(tok) || /^[0-9a-f]{12,}$/.test(tok)) continue;
    if (seen.has(tok)) continue;
    seen.add(tok);
    out.push(tok);
    if (out.length >= 10) break;
  }
  return out;
}

function buildTabItem(tab) {
  const realUrl = extractRealUrl(tab.url || "");
  let host = "";
  let path = "";
  let isWeak = false;
  try {
    const u = new URL(realUrl);
    if (u.protocol === "file:") {
      host = "local";
      const segs = decodeURIComponent(u.pathname || "").split("/").filter(Boolean);
      const meaningful = segs.filter((s, idx) => !(idx <= 2 && /^(Users|Desktop|Documents|Downloads)$/i.test(s)) && !(idx === 1 && segs[0] === "Users"));
      path = "/" + meaningful.slice(0, 4).join("/").slice(0, 72);
    } else {
      host = u.hostname.replace(/^www\./, "").toLowerCase();
      path = decodeURIComponent(u.pathname || "").slice(0, 56);
      const q = u.searchParams.get("q") || u.searchParams.get("keyword") || u.searchParams.get("search");
      if (q) path = `${path}?q=${q.slice(0, 36)}`;
      const lowerUrl = (host + path + u.search).toLowerCase();
      isWeak = /^(\/login|\/signin|\/oauth|\/auth|\/captcha|\/verify)/.test(path.toLowerCase()) ||
        /(oauth|captcha|verify|login\?|signin\?)/.test(lowerUrl);
    }
  } catch {}
  const title = cleanTitle(tab.title).slice(0, 84);
  const item = { id: tab.id, h: host, p: path, t: title };
  if (CONTAINER_HOSTS.has(host)) item.c = 1;
  const repo = getRepoKey(host, path);
  if (repo && repo !== "github.com") item.r = repo;
  if (isWeak) item.w = 1;
  const rawEntities = extractRawEntities(host, path, title);
  if (rawEntities.length) item._ents = rawEntities;
  const fullSignal = `${host}${path} ${title}`;
  if (NETWORK_PROXY_RE.test(fullSignal)) item.net = 1;
  if (WATERMARK_RE.test(fullSignal)) item.wm = 1;
  return item;
}

// 纯本地跨标签共享实体发现（支持把置顶标签作为只读背景），用于打通跨域名同任务关联
function annotateSharedEntities(compact, pinnedCompact = []) {
  const all = [...compact, ...pinnedCompact];
  const entityToItems = new Map();
  const entityToHosts = new Map();
  for (const item of all) {
    for (const e of item._ents || []) {
      if (!entityToItems.has(e)) entityToItems.set(e, []);
      entityToItems.get(e).push(item);
      if (!entityToHosts.has(e)) entityToHosts.set(e, new Set());
      if (item.h) entityToHosts.get(e).add(item.h);
    }
  }

  const ranked = [];
  for (const [e, list] of entityToItems.entries()) {
    const inTargetCount = list.filter((x) => !x._pinned).length;
    if (inTargetCount < 1 || list.length < 2) continue;
    // 排除覆盖面过大（>30%标签）的泛词，保留精准任务实体
    if (list.length > Math.max(14, Math.floor(all.length * 0.3))) continue;
    const hostCount = entityToHosts.get(e)?.size || 0;
    const score = (hostCount >= 2 ? 10 : 0) + Math.min(list.length, 8);
    ranked.push({ entity: e, list, hostCount, score });
  }
  ranked.sort((a, b) => b.score - a.score || b.list.length - a.list.length);
  const topShared = ranked.slice(0, 28);
  const sharedSet = new Set(topShared.map((x) => x.entity));
  const sharedRank = new Map(topShared.map((x, idx) => [x.entity, idx]));

  for (const item of compact) {
    const hits = (item._ents || [])
      .filter((e) => sharedSet.has(e))
      .sort((a, b) => (sharedRank.get(a) ?? 99) - (sharedRank.get(b) ?? 99))
      .slice(0, 2);
    if (hits.length) item.e = hits;
  }

  const hintLines = topShared
    .filter((x) => x.hostCount >= 2 || x.list.length >= 3)
    .slice(0, 14)
    .map((x) => {
      const sampleHosts = Array.from(entityToHosts.get(x.entity) || []).slice(0, 3).join("/");
      return `- ${x.entity}（共 ${x.list.length} 页，跨 ${sampleHosts}）`;
    });

  return { sharedEntities: topShared, hintText: hintLines.join("\n") };
}

// 优先把共享跨域名实体、同仓或同子域的标签绑成微簇放入同一批，防止跨批割裂任务链
function buildMixedBatches(compact, batchSize) {
  const entCounts = new Map();
  for (const c of compact) {
    const primaryEnt = c.e?.[0];
    if (primaryEnt) entCounts.set(primaryEnt, (entCounts.get(primaryEnt) || 0) + 1);
  }
  const keyCounts = new Map();
  const clusterKey = (c) => {
    const primaryEnt = c.e?.[0];
    if (primaryEnt && (entCounts.get(primaryEnt) || 0) >= 2 && (entCounts.get(primaryEnt) || 0) <= batchSize) {
      return `ent:${primaryEnt}`;
    }
    return c.h === "github.com" ? c.r || "" : c.h || "";
  };
  for (const c of compact) {
    const k = clusterKey(c);
    if (k) keyCounts.set(k, (keyCounts.get(k) || 0) + 1);
  }
  const seen = new Set();
  const chunks = [];
  for (const c of compact) {
    if (seen.has(c.id)) continue;
    const k = clusterKey(c);
    if (k && (keyCounts.get(k) || 0) >= 2) {
      const group = compact.filter((x) => !seen.has(x.id) && clusterKey(x) === k);
      group.forEach((x) => seen.add(x.id));
      for (let i = 0; i < group.length; i += batchSize) {
        chunks.push(group.slice(i, i + batchSize));
      }
    } else {
      seen.add(c.id);
      chunks.push([c]);
    }
  }
  const batches = [];
  const targetBatchCount = Math.max(1, Math.ceil(compact.length / batchSize));
  const balancedCap = Math.max(batchSize, Math.ceil(compact.length / targetBatchCount) + 2);
  let cur = [];
  for (const ch of chunks) {
    const remainingBatches = targetBatchCount - batches.length;
    const cap = remainingBatches <= 1 ? balancedCap + 6 : Math.ceil(compact.length / targetBatchCount);
    if (cur.length && cur.length + ch.length > cap && batches.length < targetBatchCount - 1) {
      batches.push(cur);
      cur = [];
    }
    cur.push(...ch);
  }
  if (cur.length) batches.push(cur);
  return batches;
}

function isBadGroupTitle(title) {
  const t = String(title || "").trim();
  if (!t || t === "待整理") return false;
  return BANNED_GROUP_RE.test(t) || PLATFORM_GROUP_RE.test(t);
}

function formatTabLine(c, displayId) {
  const loc = `${c.h}${c.p}`.slice(0, 68);
  const title = c.t.slice(0, 72);
  const tags = [
    c.c ? "[载体]" : "",
    c.w ? "[弱信号]" : "",
    c.net ? "[网络代理/VPS]" : "",
    c.wm ? "[AI去水印]" : "",
    c.e?.length ? `[关联:${c.e.join(",")}]` : "",
  ].filter(Boolean).join("");
  const suffix = tags ? ` ${tags}` : "";
  if (displayId === false || displayId === undefined || displayId === null) {
    return `${loc} | ${title}${suffix}`;
  }
  const prefix = displayId === true ? c.id : displayId;
  return `${prefix} | ${loc} | ${title}${suffix}`;
}

async function runWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let nextIdx = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (nextIdx < items.length) {
      const idx = nextIdx++;
      results[idx] = await worker(items[idx], idx);
    }
  });
  await Promise.all(runners);
  return results;
}

let activeController = null;
let currentRunId = 0;
const AUTO_APPLY_DELAY_MS = 10000;
const AUTO_APPLY_UNSORTED_LIMIT = 0.45;
const KEEP_ALIVE_INTERVAL_MS = 20000;
const AUTO_APPLY_ALARM_NAME = "ego_auto_apply";
let autoApplyTimer = null;
let autoApplyTickTimer = null;
let autoApplySoundTimers = [];
let autoApplyPlanId = null;
let applyingPlanId = null;
let keepAliveTimer = null;

const OFFSCREEN_DOCUMENT_PATH = "offscreen.html";
const OFFSCREEN_IDLE_CLOSE_MS = 15000;
let soundModeSetting = "soft";
let offscreenCreatePromise = null;
let offscreenIdleTimer = null;
let lastStatusForSound = "idle";

function normalizeSoundMode(raw) {
  return raw === "off" || raw === "crisp" ? raw : "soft";
}

function computeCountdownCueDelays(deadline, now = Date.now()) {
  const out = [];
  for (const sec of [3, 2, 1]) {
    const fireAt = deadline - sec * 1000;
    const delayMs = fireAt - now;
    if (delayMs >= -120) {
      out.push({ step: sec, delayMs: Math.max(0, delayMs) });
    }
  }
  return out;
}

function scheduleOffscreenIdleClose() {
  if (offscreenIdleTimer) {
    clearTimeout(offscreenIdleTimer);
    offscreenIdleTimer = null;
  }
  if (typeof chrome === "undefined" || !chrome.offscreen?.closeDocument) return;
  offscreenIdleTimer = setTimeout(async () => {
    offscreenIdleTimer = null;
    if (actionUiState.mode === "running" || actionUiState.mode === "countdown") {
      scheduleOffscreenIdleClose();
      return;
    }
    try {
      await chrome.offscreen.closeDocument();
    } catch {}
  }, OFFSCREEN_IDLE_CLOSE_MS);
}

async function ensureOffscreenDocument() {
  if (typeof chrome === "undefined" || !chrome.offscreen?.createDocument) return false;
  const offscreenUrl = chrome.runtime.getURL(OFFSCREEN_DOCUMENT_PATH);
  if (chrome.runtime.getContexts) {
    const existing = await chrome.runtime.getContexts({
      contextTypes: ["OFFSCREEN_DOCUMENT"],
      documentUrls: [offscreenUrl],
    });
    if (existing.length > 0) return true;
  }
  if (offscreenCreatePromise) {
    await offscreenCreatePromise;
    return true;
  }
  offscreenCreatePromise = chrome.offscreen
    .createDocument({
      url: OFFSCREEN_DOCUMENT_PATH,
      reasons: ["AUDIO_PLAYBACK"],
      justification: "Play subtle theme-matched completion and final countdown audio cues in the background.",
    })
    .catch((err) => {
      if (!/single offscreen document/i.test(String(err?.message || err))) {
        throw err;
      }
    })
    .finally(() => {
      offscreenCreatePromise = null;
    });
  try {
    await offscreenCreatePromise;
    return true;
  } catch {
    return false;
  }
}

async function playBackgroundSound(cue, meta = {}) {
  if (typeof chrome === "undefined" || !chrome.runtime?.sendMessage) return false;
  try {
    if (chrome.storage?.local) {
      const s = await chrome.storage.local.get(["soundMode", "themePalette"]);
      soundModeSetting = normalizeSoundMode(s.soundMode);
      if (s.themePalette) actionUiState.palette = normalizeActionPalette(s.themePalette);
    }
    if (soundModeSetting === "off") return false;
    const ready = await ensureOffscreenDocument();
    if (!ready) return false;
    await chrome.runtime.sendMessage({
      target: "offscreen",
      type: "OFFSCREEN_PLAY_SOUND",
      cue,
      palette: actionUiState.palette,
      mode: soundModeSetting,
      step: Number(meta.step) || 0,
    });
    scheduleOffscreenIdleClose();
    return true;
  } catch {
    return false;
  }
}

const ACTION_THEMES = {
  botanical: {
    bgTop: "#364e14",
    bgBot: "#587822",
    darkTop: "#1c2411",
    darkBot: "#2a3818",
    accent: "#dcee88",
    badge: "#4d6b1c",
  },
  glass: {
    bgTop: "#143573",
    bgBot: "#2563eb",
    darkTop: "#101e3c",
    darkBot: "#1a3365",
    accent: "#72e4ff",
    badge: "#2563eb",
  },
  nothing: {
    bgTop: "#1b1c21",
    bgBot: "#2d2f37",
    darkTop: "#141519",
    darkBot: "#22242b",
    accent: "#ff4538",
    badge: "#e8362a",
  },
  retro: {
    bgTop: "#332015",
    bgBot: "#573520",
    darkTop: "#1e140e",
    darkBot: "#312016",
    accent: "#f08a4b",
    badge: "#d96b27",
  },
};

const ACTION_ICON_FPS_MS = 125; // 8fps while active; zero timer overhead when idle
const actionUiState = {
  mode: "idle", // idle | running | countdown | paused | done | error
  palette: "botanical",
  progress: 0,
  progressCap: 0,
  startedAt: 0,
  stageStartedAt: 0,
  deadline: 0,
  message: "",
  phase: 0,
};
let actionAnimTimer = null;
let actionDoneResetTimer = null;
let actionRenderInFlight = false;
let actionLastBadgeText = null;
let actionLastBadgeColor = null;
let actionLastTitle = null;

function normalizeActionPalette(raw) {
  return raw && ACTION_THEMES[raw] ? raw : "botanical";
}

function getActionTheme(palette) {
  return ACTION_THEMES[normalizeActionPalette(palette)];
}

function computeSyncedRunningPct(state, now = Date.now()) {
  const base = Math.max(4, Math.min(98, Math.round(Number(state?.progress) || 8)));
  const rawCap = Number(state?.progressCap);
  const cap =
    Number.isFinite(rawCap) && rawCap >= base
      ? Math.min(98, Math.round(rawCap))
      : Math.min(98, base < 24 ? 22 : base < 44 ? 43 : base < 84 ? Math.min(84, base + 8) : Math.min(98, base + 3));
  const stageStart = Number(state?.stageStartedAt) || Number(state?.startedAt) || 0;
  if (!stageStart || cap <= base) return base;
  const stageElapsedSec = Math.max(0, (now - stageStart) / 1000);
  const ratio = 1 - Math.exp(-stageElapsedSec / 9);
  const creep = Math.floor((cap - base) * ratio);
  return Math.max(base, Math.min(cap, base + creep));
}

function computeActionBadgeAndTitle(ui, now = Date.now()) {
  const theme = getActionTheme(ui.palette);
  const cleanMsg = String(ui.message || "").replace(/\s+/g, " ").trim().slice(0, 72);
  if (ui.mode === "running") {
    const pct = computeSyncedRunningPct(ui, now);
    const elapsed = ui.startedAt ? Math.max(0, Math.round((now - ui.startedAt) / 1000)) : 0;
    return {
      badgeText: `${pct}%`,
      badgeColor: theme.badge,
      title: `AI 扫描中 (${pct}% · ${elapsed}s)${cleanMsg ? `\n${cleanMsg}` : ""}`,
      ringRatio: pct / 100,
      isUrgent: false,
    };
  }
  if (ui.mode === "countdown") {
    const remainMs = Math.max(0, (ui.deadline || 0) - now);
    const remainSec = Math.max(1, Math.ceil(remainMs / 1000));
    const isUrgent = remainMs <= 3200;
    return {
      badgeText: `${remainSec}s`,
      badgeColor: isUrgent ? "#dc2626" : theme.badge,
      title: `${remainSec} 秒后自动分组（点击图标展开或暂停）`,
      ringRatio: Math.max(0.02, Math.min(1, remainMs / AUTO_APPLY_DELAY_MS)),
      isUrgent,
    };
  }
  if (ui.mode === "paused") {
    return {
      badgeText: "||",
      badgeColor: "#d97706",
      title: `自动分组已暂停${cleanMsg ? `\n${cleanMsg}` : ""}`,
      ringRatio: 1,
      isUrgent: false,
    };
  }
  if (ui.mode === "done") {
    return {
      badgeText: "OK",
      badgeColor: "#16a34a",
      title: `AI 分组已完成${cleanMsg ? `\n${cleanMsg}` : ""}`,
      ringRatio: 1,
      isUrgent: false,
    };
  }
  if (ui.mode === "error") {
    return {
      badgeText: "!",
      badgeColor: "#dc2626",
      title: `AI 分组异常${cleanMsg ? `\n${cleanMsg}` : ""}`,
      ringRatio: 1,
      isUrgent: true,
    };
  }
  return {
    badgeText: "",
    badgeColor: theme.badge,
    title: "AI 自动分组",
    ringRatio: 0,
    isUrgent: false,
  };
}

function drawRoundedPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, w, h, rad);
  } else {
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }
}

function drawMiniGrid(ctx, cx, cy, halfSpan, cellSize, rad, accentColor, alpha = 1) {
  const coords = [
    [-halfSpan, -halfSpan, accentColor],
    [halfSpan, -halfSpan, "rgba(248, 250, 245, 0.94)"],
    [-halfSpan, halfSpan, "rgba(248, 250, 245, 0.94)"],
    [halfSpan, halfSpan, "rgba(220, 228, 212, 0.78)"],
  ];
  ctx.save();
  ctx.globalAlpha = alpha;
  for (const [dx, dy, fill] of coords) {
    drawRoundedPath(ctx, cx + dx - cellSize / 2, cy + dy - cellSize / 2, cellSize, cellSize, rad);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.restore();
}

function renderActionIconImageData(size, ui, meta) {
  if (typeof OffscreenCanvas === "undefined") return null;
  const canvas = new OffscreenCanvas(size, size);
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const theme = getActionTheme(ui.palette);
  const pad = size * 0.045;
  const box = size - pad * 2;
  const radius = size * 0.24;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Base rounded tile
  const grad = ctx.createLinearGradient(pad, pad, size - pad, size - pad);
  if (ui.mode === "error") {
    grad.addColorStop(0, "#7f1d1d");
    grad.addColorStop(1, "#dc2626");
  } else if (ui.mode === "done") {
    grad.addColorStop(0, "#15803d");
    grad.addColorStop(1, "#22c55e");
  } else if (ui.mode === "running" || ui.mode === "countdown" || ui.mode === "paused") {
    grad.addColorStop(0, theme.darkTop);
    grad.addColorStop(1, theme.darkBot);
  } else {
    grad.addColorStop(0, theme.bgTop);
    grad.addColorStop(1, theme.bgBot);
  }
  drawRoundedPath(ctx, pad, pad, box, box, radius);
  ctx.fillStyle = grad;
  ctx.fill();

  // Crisp subtle specular rim
  ctx.lineWidth = Math.max(1, size * 0.032);
  ctx.strokeStyle = ui.mode === "idle" ? "rgba(255, 255, 255, 0.20)" : "rgba(255, 255, 255, 0.14)";
  ctx.stroke();

  if (ui.mode === "idle") {
    drawMiniGrid(ctx, cx, cy, size * 0.145, size * 0.21, size * 0.045, theme.accent, 1);
  } else if (ui.mode === "running") {
    const r = size * 0.34;
    const lw = Math.max(2, size * 0.095);
    ctx.lineCap = "round";
    // Track ring
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = lw;
    ctx.stroke();

    // Real progress arc
    const startA = -Math.PI / 2;
    const endA = startA + Math.max(0.12, meta.ringRatio) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, startA, endA);
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = lw;
    ctx.stroke();

    // Orbiting highlight comet
    const sweepStart = ui.phase;
    const sweepEnd = sweepStart + 1.15;
    ctx.beginPath();
    ctx.arc(cx, cy, r, sweepStart, sweepEnd);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
    ctx.lineWidth = Math.max(1.5, lw * 0.72);
    ctx.stroke();

    // Breathing micro grid inside ring
    const pulse = 0.72 + 0.28 * Math.sin(ui.phase * 1.4);
    drawMiniGrid(ctx, cx, cy, size * 0.088, size * 0.115, size * 0.026, theme.accent, pulse);
  } else if (ui.mode === "countdown") {
    const r = size * 0.34;
    const lw = Math.max(2, size * 0.1);
    const ringCol = meta.isUrgent ? "#ff4d42" : theme.accent;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
    ctx.lineWidth = lw;
    ctx.stroke();

    // Clockwise draining ring
    const startA = -Math.PI / 2;
    const sweep = Math.max(0.08, meta.ringRatio) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, startA, startA + sweep);
    ctx.strokeStyle = ringCol;
    ctx.lineWidth = lw;
    ctx.stroke();

    // Bright tip dot
    const tipX = cx + Math.cos(startA + sweep) * r;
    const tipY = cy + Math.sin(startA + sweep) * r;
    ctx.beginPath();
    ctx.arc(tipX, tipY, Math.max(1.2, lw * 0.52), 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();

    drawMiniGrid(ctx, cx, cy, size * 0.085, size * 0.11, size * 0.025, ringCol, 0.9);
  } else if (ui.mode === "paused") {
    const r = size * 0.34;
    ctx.save();
    ctx.setLineDash([Math.max(2, size * 0.09), Math.max(1.5, size * 0.07)]);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = Math.max(1.8, size * 0.082);
    ctx.stroke();
    ctx.restore();

    const barW = Math.max(2, size * 0.095);
    const barH = size * 0.28;
    const gap = size * 0.075;
    ctx.fillStyle = "#ffffff";
    drawRoundedPath(ctx, cx - gap - barW / 2, cy - barH / 2, barW, barH, barW / 2);
    ctx.fill();
    drawRoundedPath(ctx, cx + gap - barW / 2, cy - barH / 2, barW, barH, barW / 2);
    ctx.fill();
  } else if (ui.mode === "done") {
    ctx.beginPath();
    ctx.moveTo(size * 0.27, size * 0.52);
    ctx.lineTo(size * 0.44, size * 0.68);
    ctx.lineTo(size * 0.74, size * 0.34);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = Math.max(2.2, size * 0.115);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
  } else if (ui.mode === "error") {
    const barW = Math.max(2, size * 0.11);
    ctx.fillStyle = "#ffffff";
    drawRoundedPath(ctx, cx - barW / 2, size * 0.24, barW, size * 0.34, barW / 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, size * 0.71, Math.max(1.4, size * 0.068), 0, Math.PI * 2);
    ctx.fill();
  }

  return ctx.getImageData(0, 0, size, size);
}

async function flushActionVisualFrame() {
  if (typeof chrome === "undefined" || !chrome.action || actionRenderInFlight) return;
  actionRenderInFlight = true;
  try {
    const now = Date.now();
    const meta = computeActionBadgeAndTitle(actionUiState, now);
    const img16 = renderActionIconImageData(16, actionUiState, meta);
    const img32 = renderActionIconImageData(32, actionUiState, meta);
    if (img16 && img32 && chrome.action.setIcon) {
      await chrome.action.setIcon({ imageData: { 16: img16, 32: img32 } }).catch(() => {});
    }
    if (meta.badgeText !== actionLastBadgeText) {
      actionLastBadgeText = meta.badgeText;
      await chrome.action.setBadgeText({ text: meta.badgeText }).catch(() => {});
    }
    if (meta.badgeText && meta.badgeColor !== actionLastBadgeColor) {
      actionLastBadgeColor = meta.badgeColor;
      await chrome.action.setBadgeBackgroundColor({ color: meta.badgeColor }).catch(() => {});
      if (chrome.action.setBadgeTextColor) {
        await chrome.action.setBadgeTextColor({ color: "#ffffff" }).catch(() => {});
      }
    }
    if (meta.title !== actionLastTitle) {
      actionLastTitle = meta.title;
      await chrome.action.setTitle({ title: meta.title }).catch(() => {});
    }
  } finally {
    actionRenderInFlight = false;
  }
}

function stopActionIconLoop() {
  if (actionAnimTimer) {
    clearInterval(actionAnimTimer);
    actionAnimTimer = null;
  }
}

function clearActionDoneTimer() {
  if (actionDoneResetTimer) {
    clearTimeout(actionDoneResetTimer);
    actionDoneResetTimer = null;
  }
}

function setActionUiMode(mode, patch = {}) {
  clearActionDoneTimer();
  actionUiState.mode = mode;
  if ("palette" in patch) actionUiState.palette = normalizeActionPalette(patch.palette);
  if ("progress" in patch) actionUiState.progress = Number(patch.progress) || 0;
  if ("progressCap" in patch) actionUiState.progressCap = Number(patch.progressCap) || 0;
  if ("startedAt" in patch) actionUiState.startedAt = Number(patch.startedAt) || 0;
  if ("stageStartedAt" in patch) actionUiState.stageStartedAt = Number(patch.stageStartedAt) || 0;
  if ("deadline" in patch) actionUiState.deadline = Number(patch.deadline) || 0;
  if ("message" in patch) actionUiState.message = String(patch.message || "");

  const needsAnim = mode === "running" || mode === "countdown";
  if (needsAnim) {
    if (!actionAnimTimer) {
      actionAnimTimer = setInterval(() => {
        actionUiState.phase = (actionUiState.phase + 0.36) % (Math.PI * 2);
        flushActionVisualFrame();
      }, ACTION_ICON_FPS_MS);
    }
  } else {
    stopActionIconLoop();
    actionUiState.phase = 0;
  }

  flushActionVisualFrame();

  if (mode === "done") {
    actionDoneResetTimer = setTimeout(() => {
      if (actionUiState.mode === "done") {
        setActionUiMode("idle", { progress: 0, deadline: 0, message: "" });
      }
    }, 2500);
  }
}

async function syncActionUiFromStorage() {
  if (typeof chrome === "undefined" || !chrome.storage?.local) return;
  try {
    const s = await chrome.storage.local.get([
      "themePalette",
      "soundMode",
      "jobState",
      "jobMessage",
      "jobProgress",
      "jobProgressCap",
      "jobStartedAt",
      "jobStageStartedAt",
      "pendingPlan",
      "autoApplyState",
    ]);
    actionUiState.palette = normalizeActionPalette(s.themePalette);
    soundModeSetting = normalizeSoundMode(s.soundMode);
    lastStatusForSound = s.jobState || "idle";
    if (s.jobState === "running") {
      setActionUiMode("running", {
        progress: s.jobProgress || 10,
        progressCap: s.jobProgressCap || 0,
        startedAt: s.jobStartedAt || Date.now(),
        stageStartedAt: s.jobStageStartedAt || s.jobStartedAt || Date.now(),
        message: s.jobMessage || "",
      });
    } else if (s.jobState === "preview" && s.pendingPlan) {
      const aa = s.autoApplyState;
      if (aa && !aa.paused && aa.planId === s.pendingPlan.planId && aa.deadline > Date.now()) {
        setActionUiMode("countdown", { deadline: aa.deadline, message: s.jobMessage || "" });
      } else {
        setActionUiMode("paused", { deadline: 0, message: aa?.reason || s.jobMessage || "" });
      }
    } else if (s.jobState === "error") {
      setActionUiMode("error", { message: s.jobMessage || "" });
    } else {
      setActionUiMode("idle", { progress: 0, deadline: 0, message: "" });
    }
  } catch {}
}

async function ensurePillOnTab(tabId, rawUrl) {
  if (!tabId || !canInjectFloatingHost(rawUrl) || typeof chrome === "undefined") return;
  try {
    const res = await chrome.tabs.sendMessage(tabId, { type: "EGO_SYNC_PILL" });
    if (res?.ok) return;
  } catch {}
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      func: () => {
        window.__egoTabGrouperInitMode = "pill";
      },
    });
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ["floating_host.js"],
    });
  } catch {}
}

async function ensurePillOnActiveTab() {
  if (typeof chrome === "undefined" || !chrome.tabs?.query) return;
  const activeMode = actionUiState.mode;
  if (activeMode !== "running" && activeMode !== "countdown" && activeMode !== "paused") return;
  try {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (tab?.id) await ensurePillOnTab(tab.id, tab.url);
  } catch {}
}

function stopKeepAlive() {
  if (keepAliveTimer) {
    clearInterval(keepAliveTimer);
    keepAliveTimer = null;
  }
}

function startKeepAlive() {
  stopKeepAlive();
  const beat = () => {
    if (typeof chrome === "undefined") return;
    try {
      chrome.runtime?.getPlatformInfo?.(() => {});
    } catch {}
    chrome.storage?.local?.set({ jobHeartbeatAt: Date.now() }).catch(() => {});
  };
  beat();
  keepAliveTimer = setInterval(beat, KEEP_ALIVE_INTERVAL_MS);
}

function clearAutoApplyTimers() {
  if (autoApplyTimer) {
    clearTimeout(autoApplyTimer);
    autoApplyTimer = null;
  }
  if (autoApplyTickTimer) {
    clearInterval(autoApplyTickTimer);
    autoApplyTickTimer = null;
  }
  if (autoApplySoundTimers.length) {
    for (const tid of autoApplySoundTimers) clearTimeout(tid);
    autoApplySoundTimers = [];
  }
  autoApplyPlanId = null;
  if (typeof chrome !== "undefined" && chrome.alarms) {
    chrome.alarms.clear(AUTO_APPLY_ALARM_NAME).catch(() => {});
  }
}

function evaluateAutoApplyGuard(previewGroups, totalTabs, { autoApplyEnabled = true, hasDegraded = false } = {}) {
  if (!autoApplyEnabled) return { shouldAutoApply: false, reason: "disabled", pauseReason: "" };
  if (!Array.isArray(previewGroups) || !previewGroups.length || !totalTabs) {
    return { shouldAutoApply: false, reason: "empty", pauseReason: "" };
  }
  if (hasDegraded) {
    return {
      shouldAutoApply: false,
      reason: "degraded",
      pauseReason: "部分批次异常，已暂停自动确认，请检查后手动执行。",
    };
  }
  const unsorted = previewGroups.find((g) => g.title === "待整理");
  const unsortedCount = unsorted && Array.isArray(unsorted.tabIds) ? unsorted.tabIds.length : 0;
  if (totalTabs >= 8 && unsortedCount / totalTabs > AUTO_APPLY_UNSORTED_LIMIT) {
    const pct = Math.round((unsortedCount / totalTabs) * 100);
    return {
      shouldAutoApply: false,
      reason: "high_unsorted",
      pauseReason: `未分类页占比 ${pct}% 偏高，已暂停自动确认，请检查后手动执行。`,
    };
  }
  return { shouldAutoApply: true, reason: "ok", pauseReason: "" };
}

async function pauseAutoApply(planId, reason) {
  if (planId && autoApplyPlanId && planId !== autoApplyPlanId) return;
  const hadActive = Boolean(autoApplyTimer || autoApplyPlanId);
  const activeId = planId || autoApplyPlanId || null;
  clearAutoApplyTimers();
  if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
    await chrome.storage.local.set({
      autoApplyState: {
        planId: activeId,
        deadline: 0,
        paused: true,
        reason: reason || "已暂停自动确认，调整后请手动点击「确认并分组」。",
      },
    });
  }
  setActionUiMode("paused", {
    deadline: 0,
    message: reason || "已暂停自动确认，调整后请手动点击「确认并分组」。",
  });
  if (hadActive) {
    playBackgroundSound("pause").catch(() => {});
  }
}

async function triggerAutoApply(planId, { fromAlarm = false } = {}) {
  if (!planId || applyingPlanId === planId) return;
  if (!fromAlarm && planId !== autoApplyPlanId) return;
  clearAutoApplyTimers();
  const { pendingPlan, autoApplyState, autoCollapse } = await chrome.storage.local.get([
    "pendingPlan",
    "autoApplyState",
    "autoCollapse",
  ]);
  if (!pendingPlan || pendingPlan.planId !== planId) return;
  if (autoApplyState && autoApplyState.planId === planId && autoApplyState.paused) return;
  if (fromAlarm && autoApplyState?.deadline && Date.now() < autoApplyState.deadline - 500) return;
  await applyPendingPlan({
    planId,
    groups: pendingPlan.groups,
    windowId: pendingPlan.windowId,
    keepExisting: Boolean(pendingPlan.keepExisting),
    autoCollapse: pendingPlan.autoCollapse !== undefined ? Boolean(pendingPlan.autoCollapse) : autoCollapse !== false,
    autoTriggered: true,
  });
}

async function scheduleAutoApply(plan, customDeadline = 0) {
  clearAutoApplyTimers();
  const deadline = customDeadline > Date.now() ? customDeadline : Date.now() + AUTO_APPLY_DELAY_MS;
  const delayMs = Math.max(500, deadline - Date.now());
  autoApplyPlanId = plan.planId;
  await chrome.storage.local.set({
    autoApplyState: {
      planId: plan.planId,
      deadline,
      paused: false,
      reason: "",
    },
  });
  if (typeof chrome !== "undefined" && chrome.alarms) {
    // 闹钟作为 MV3 Service Worker 被回收时的兜底唤醒
    chrome.alarms.create(AUTO_APPLY_ALARM_NAME, { when: deadline });
  }
  setActionUiMode("countdown", { deadline, message: "10 秒后自动分组" });
  ensurePillOnActiveTab().catch(() => {});
  for (const cue of computeCountdownCueDelays(deadline)) {
    const tid = setTimeout(() => {
      if (autoApplyPlanId !== plan.planId) return;
      playBackgroundSound("countdown_tick", { step: cue.step }).catch(() => {});
    }, cue.delayMs);
    autoApplySoundTimers.push(tid);
  }
  autoApplyTimer = setTimeout(() => {
    triggerAutoApply(plan.planId);
  }, delayMs);
}

async function setStatus(state, message, extra = {}) {
  const { soundCue, ...storageExtra } = extra || {};
  const prevState = lastStatusForSound;
  lastStatusForSound = state;
  const now = Date.now();
  const payload = {
    jobState: state,
    jobMessage: message,
    jobUpdatedAt: now,
    ...storageExtra,
  };
  if (state === "running") {
    const nextProgress = Number(payload.jobProgress ?? actionUiState.progress ?? 10) || 10;
    const progressChanged = prevState !== "running" || nextProgress !== actionUiState.progress;
    payload.jobProgress = nextProgress;
    if (!("jobProgressCap" in payload)) {
      payload.jobProgressCap = actionUiState.progressCap >= nextProgress ? actionUiState.progressCap : 0;
    }
    if (!("jobStageStartedAt" in payload)) {
      payload.jobStageStartedAt = progressChanged
        ? now
        : actionUiState.stageStartedAt || payload.jobStartedAt || now;
    }
  } else {
    if (!("jobProgress" in payload)) {
      payload.jobProgress = state === "done" ? 100 : 0;
    }
    if (!("jobProgressCap" in payload)) payload.jobProgressCap = 0;
    if (!("jobStageStartedAt" in payload)) payload.jobStageStartedAt = 0;
  }
  await chrome.storage.local.set(payload);
  if (state === "running") {
    setActionUiMode("running", {
      progress: payload.jobProgress,
      progressCap: payload.jobProgressCap,
      startedAt: payload.jobStartedAt || actionUiState.startedAt || now,
      stageStartedAt: payload.jobStageStartedAt,
      message,
    });
    ensurePillOnActiveTab().catch(() => {});
  } else if (state === "preview") {
    // scheduleAutoApply will upgrade to countdown immediately when auto-apply is active
    setActionUiMode("paused", { progress: 0, progressCap: 0, stageStartedAt: 0, deadline: 0, message });
    ensurePillOnActiveTab().catch(() => {});
    if (soundCue !== false && prevState !== "preview") {
      playBackgroundSound(soundCue || "preview_ready").catch(() => {});
    }
  } else if (state === "done") {
    setActionUiMode("done", { progress: 100, progressCap: 100, stageStartedAt: 0, deadline: 0, message });
    if (soundCue !== false) {
      playBackgroundSound(soundCue || "apply_done").catch(() => {});
    }
  } else if (state === "error") {
    setActionUiMode("error", { progress: 0, progressCap: 0, stageStartedAt: 0, deadline: 0, message });
    if (soundCue !== false && prevState !== "error") {
      playBackgroundSound(soundCue || "error").catch(() => {});
    }
  } else {
    setActionUiMode("idle", { progress: 0, progressCap: 0, stageStartedAt: 0, deadline: 0, message: "" });
  }
}

function extractLastJsonObject(text) {
  let depth = 0;
  let inStr = false;
  let esc = false;
  let start = -1;
  let last = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === "{") {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === "}" && depth > 0) {
      depth--;
      if (depth === 0 && start !== -1) last = text.slice(start, i + 1);
    }
  }
  return last;
}

function parseLLMJson(content, label) {
  let raw = String(content || "").replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenced) raw = fenced[1].trim();
  const obj = extractLastJsonObject(raw);
  const candidate = (obj || raw)
    .replace(/[“”]/g, '"')
    .replace(/,\s*([}\]])/g, "$1");
  try {
    return JSON.parse(candidate);
  } catch (err) {
    const pos = Number((err.message.match(/position\s+(\d+)/i) || [])[1]);
    const snippet = Number.isFinite(pos)
      ? candidate.slice(Math.max(0, pos - 40), pos + 40)
      : candidate.slice(0, 80);
    throw new Error(`${label} JSON 解析失败：${err.message} | 片段：${snippet}`);
  }
}

function computeRequestTimeoutMs(model, enableThinking, attempt = 0) {
  const isReasoning = Boolean(enableThinking) || REASONING_MODEL_RE.test(String(model || ""));
  const base = isReasoning ? REASONING_TIMEOUT_MS : REQUEST_TIMEOUT_MS;
  return attempt > 0 ? Math.min(Math.round(base * 1.5), 90000) : base;
}

function parseSingleShotSplitGroups(rawGroups, splitItems, parentTitle, compactById) {
  const idxToTabId = new Map(splitItems.map((c, idx) => [idx, c.id]));
  const validSet = new Set(splitItems.map((c) => c.id));
  const rawList = [];
  const seenTitle = new Set();
  for (const ng of Array.isArray(rawGroups) ? rawGroups : []) {
    const title = String(ng?.title || "").trim().slice(0, 18);
    if (
      !title ||
      title === "待整理" ||
      title === parentTitle ||
      seenTitle.has(title) ||
      PLATFORM_GROUP_RE.test(title) ||
      /(?:工具资源|资源工具|工具集|工具箱)$/.test(title)
    ) {
      continue;
    }
    seenTitle.add(title);
    const ids = [];
    for (const rawId of ng.indices || ng.tabIds || []) {
      const num = Number(String(rawId).trim().replace(/^#/, ""));
      const id = idxToTabId.has(num) ? idxToTabId.get(num) : (validSet.has(num) ? num : null);
      if (id !== null) ids.push(id);
    }
    if (ids.length >= 2) rawList.push({ title, ids });
  }
  const strictList = rawList.filter((x) => !isBadGroupTitle(x.title));
  const chosen = strictList.length >= 2 ? strictList : rawList;
  const used = new Set();
  const replacements = [];
  for (const item of chosen) {
    const dedupIds = item.ids.filter((id) => !used.has(id));
    if (dedupIds.length < 2) continue;
    dedupIds.forEach((id) => used.add(id));
    replacements.push({ title: item.title, color: "blue", tabIds: dedupIds });
  }
  const leftover = splitItems.map((c) => c.id).filter((id) => !used.has(id));
  if (replacements.length < 2 || leftover.length / splitItems.length > 0.2) {
    return null;
  }
  if (leftover.length) {
    replacements.sort((a, b) => b.tabIds.length - a.tabIds.length);
    for (const lid of leftover) {
      const lItem = compactById.get(lid);
      let matched = null;
      if (lItem) {
        matched = replacements.find((r) =>
          r.tabIds.some((rid) => {
            const rItem = compactById.get(rid);
            if (!rItem) return false;
            if (lItem.r && lItem.r === rItem.r) return true;
            if (lItem.h && !CONTAINER_HOSTS.has(lItem.h) && lItem.h === rItem.h) return true;
            return (lItem.e || []).some((e) => (rItem.e || []).includes(e));
          })
        );
      }
      (matched || replacements[0]).tabIds.push(lid);
    }
  }
  return replacements;
}

function stripDominantEntities(items, threshold = 0.35) {
  if (!Array.isArray(items) || !items.length) return [];
  const counts = new Map();
  for (const item of items) {
    for (const e of item.e || []) counts.set(e, (counts.get(e) || 0) + 1);
  }
  const minCount = Math.max(3, Math.ceil(items.length * threshold));
  const dominant = new Set();
  for (const [e, cnt] of counts.entries()) {
    if (cnt >= minCount) dominant.add(e);
  }
  if (!dominant.size) return items;
  return items.map((item) => {
    const filtered = (item.e || []).filter((e) => !dominant.has(e));
    return filtered.length === (item.e || []).length ? item : { ...item, e: filtered };
  });
}

function fallbackLocalSplit(group, compactById) {
  const items = (group?.tabIds || []).map((id) => compactById.get(id)).filter(Boolean);
  if (items.length < 8) return null;
  const buckets = new Map();
  const assigned = new Set();
  // 优先按精准语义子实体切分，其次按微信项目/本地预览 vs 仓库切分
  for (const item of items) {
    const semKey = (item.e || []).find((k) => SEMANTIC_LOCAL_LABELS[k]);
    if (semKey) {
      const label = SEMANTIC_LOCAL_LABELS[semKey];
      if (!buckets.has(label)) buckets.set(label, []);
      buckets.get(label).push(item.id);
      assigned.add(item.id);
    }
  }
  const validBuckets = Array.from(buckets.entries())
    .filter(([, ids]) => ids.length >= 2)
    .sort((a, b) => b[1].length - a[1].length);
  if (validBuckets.length < 2) return null;
  const replacements = validBuckets.slice(0, 4).map(([title, tabIds]) => ({ title, color: "blue", tabIds: [...tabIds] }));
  const used = new Set(replacements.flatMap((r) => r.tabIds));
  const leftover = items.map((x) => x.id).filter((id) => !used.has(id));
  if (leftover.length >= 3 && replacements.length < 4) {
    replacements.push({ title: `${group.title.slice(0, 5)}其他`, color: "blue", tabIds: leftover });
  } else if (leftover.length) {
    replacements[0].tabIds.push(...leftover);
  }
  return replacements.length >= 2 ? replacements : null;
}

async function callLLM(opts) {
  const {
    baseUrl,
    apiKey,
    model,
    enableThinking,
    systemPrompt,
    userContent,
    controller,
    label,
    maxTokens,
    maxTimeoutRetries = 1,
    timeoutCapMs = 0,
  } = opts;
  const isPureReasoning = REASONING_MODEL_RE.test(String(model || ""));
  const isReasoning = Boolean(enableThinking) || isPureReasoning;
  const body = {
    model,
    temperature: 0.2,
    max_tokens: maxTokens || (isReasoning ? 3072 : 1600),
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userContent },
    ],
  };
  if (!isPureReasoning) {
    if (enableThinking === true) body.thinking = { type: "enabled" };
    else if (enableThinking === false) body.thinking = { type: "disabled" };
  }

  let lastErr;
  for (let attempt = 0; attempt < 4; attempt++) {
    if (controller.signal.aborted) {
      throw new Error(controller.signal.reason === "cancelled" ? "已取消" : "请求已中止");
    }
    let timeoutMs = computeRequestTimeoutMs(model, enableThinking, attempt);
    if (timeoutCapMs > 0) timeoutMs = Math.min(timeoutMs, timeoutCapMs);
    const reqController = new AbortController();
    const onParentAbort = () => reqController.abort(controller.signal.reason || "cancelled");
    controller.signal.addEventListener("abort", onParentAbort, { once: true });
    const timer = setTimeout(() => reqController.abort("timeout"), timeoutMs);
    let res;
    try {
      res = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        signal: reqController.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(body),
      });
    } catch (err) {
      if (controller.signal.aborted) throw err;
      if (reqController.signal.aborted && reqController.signal.reason === "timeout") {
        lastErr = new Error(`${label} 超时（超过 ${Math.round(timeoutMs / 1000)}s 未响应）`);
        if (attempt < maxTimeoutRetries) continue;
        throw lastErr;
      }
      throw err;
    } finally {
      clearTimeout(timer);
      controller.signal.removeEventListener("abort", onParentAbort);
    }
    if (res.status === 429 && attempt < 3) {
      const retryAfter = Number(res.headers.get("retry-after"));
      const delayMs = Number.isFinite(retryAfter) && retryAfter > 0
        ? Math.min(retryAfter * 1000, 15000)
        : 2000 * Math.pow(2, attempt);
      await new Promise((r) => setTimeout(r, delayMs));
      continue;
    }
    if (!res.ok) {
      const errText = (await res.text()).slice(0, 200);
      throw new Error(`${label} API ${res.status}: ${errText}`);
    }
    const data = await res.json();
    try {
      return parseLLMJson(data.choices?.[0]?.message?.content || "", label);
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr;
}

async function saveSnapshot(windowId, targetTabs) {
  const allGroups = await chrome.tabGroups.query({ windowId });
  const groupMeta = {};
  for (const g of allGroups) {
    groupMeta[g.id] = { title: g.title || "", color: g.color || "grey", collapsed: Boolean(g.collapsed) };
  }
  const snapshot = {
    windowId,
    savedAt: Date.now(),
    groupMeta,
    tabs: targetTabs.map((t) => ({ id: t.id, groupId: t.groupId })),
  };
  await chrome.storage.local.set({ lastSnapshot: snapshot });
}

async function undoLastGrouping() {
  const { lastSnapshot } = await chrome.storage.local.get(["lastSnapshot"]);
  if (!lastSnapshot || !Array.isArray(lastSnapshot.tabs) || !lastSnapshot.tabs.length) {
    await setStatus("idle", "没有可撤销的快照。", { jobStartedAt: 0 });
    return;
  }
  try {
    const { windowId, groupMeta = {}, tabs } = lastSnapshot;
    const currentTabs = await chrome.tabs.query({ windowId });
    const existingIds = new Set(currentTabs.filter((t) => !t.pinned).map((t) => t.id));

    const toUngroup = [];
    const byOldGroup = new Map();
    for (const item of tabs) {
      if (!existingIds.has(item.id)) continue;
      if (item.groupId === -1 || item.groupId === undefined) {
        toUngroup.push(item.id);
      } else {
        if (!byOldGroup.has(item.groupId)) byOldGroup.set(item.groupId, []);
        byOldGroup.get(item.groupId).push(item.id);
      }
    }

    if (toUngroup.length) await chrome.tabs.ungroup(toUngroup);
    let restoredGroups = 0;
    for (const [oldGid, ids] of byOldGroup.entries()) {
      if (!ids.length) continue;
      const newGid = await chrome.tabs.group({ tabIds: ids, createProperties: { windowId } });
      const meta = groupMeta[oldGid];
      if (meta) {
        await chrome.tabGroups.update(newGid, {
          title: meta.title || "",
          color: COLORS.includes(meta.color) ? meta.color : "grey",
          collapsed: Boolean(meta.collapsed),
        });
      }
      restoredGroups++;
    }

    await chrome.storage.local.remove("lastSnapshot");
    await setStatus("done", `已撤销：恢复 ${restoredGroups} 个原分组，解组 ${toUngroup.length} 个标签页。`, {
      jobStartedAt: 0,
      soundCue: "undo_done",
    });
  } catch (err) {
    await setStatus("error", `撤销失败：${err.message}`, { jobStartedAt: 0 });
  }
}

async function scanAndPreview({ baseUrl, apiKey, model, enableThinking, keepExisting, autoCollapse, autoApply = true, windowId }) {
  if (activeController) activeController.abort();
  clearAutoApplyTimers();
  const runId = ++currentRunId;
  const startedAt = Date.now();
  const controller = new AbortController();
  activeController = controller;
  startKeepAlive();

  try {
    await chrome.storage.local.remove(["pendingPlan", "autoApplyState", "pillDismissedKey"]);
    await setStatus("running", "[1/3] 正在扫描当前窗口标签页...", {
      jobStartedAt: startedAt,
      jobProgress: 10,
      jobProgressCap: 24,
    });
    const allTabs = await chrome.tabs.query({ windowId });
    const tabs = allTabs.filter((t) => {
      if (!t.id || t.pinned) return false;
      const rawUrl = String(t.url || "");
      if (rawUrl.startsWith("chrome://")) return false;
      if (rawUrl.startsWith("chrome-extension://") && !isSuspendedUrl(rawUrl)) return false;
      if (keepExisting && t.groupId !== -1) return false;
      return true;
    });

    if (!tabs.length) {
      await setStatus(
        "done",
        keepExisting ? "没有未分组的可整理标签页（已保留所有手动分组）。" : "没有可分组的标签页。",
        { jobStartedAt: 0 }
      );
      return;
    }

    const existingGroupsRaw = await chrome.tabGroups.query({ windowId });
    const existingGroups = existingGroupsRaw
      .map((g) => ({
        title: String(g.title || "").trim().slice(0, 18),
        color: COLORS.includes(g.color) ? g.color : "grey",
      }))
      .filter((g) => g.title);

    const pinnedCompact = allTabs
      .filter((t) => t.id && t.pinned && !String(t.url || "").startsWith("chrome://"))
      .map((t) => ({ ...buildTabItem(t), _pinned: true }));
    const compact = tabs.map(buildTabItem);
    const { hintText: sharedEntityHints } = annotateSharedEntities(compact, pinnedCompact);
    const pinnedHintText = pinnedCompact.length
      ? pinnedCompact.map((p) => `- ${p.h}${p.p} | ${p.t}`).slice(0, 5).join("\n")
      : "";

    // 阶段 1：AI 动态规划纯主题分组（随标签量弹性至 10 业务组 + 待整理，屏蔽泛词与平台名）
    await setStatus(
      "running",
      `[2/3] 正在让 ${model} 分析 ${tabs.length} 个标签页并生成预览方案...`,
      { jobStartedAt: startedAt, jobProgress: 26, jobProgressCap: 43 }
    );

    const minGroups = tabs.length <= 20 ? 3 : 5;
    const maxGroups = tabs.length <= 20 ? 6 : Math.min(10, Math.max(8, Math.round(tabs.length / 10)));
    const briefLines = compact.map((c) => formatTabLine(c, false)).join("\n");
    const planSystem = [
      `你是浏览器标签页任务架构师。请根据所有标签页的真实任务与工作流，规划 ${minGroups}~${maxGroups} 个互斥的中文短组名（2~7 字）。`,
      keepExisting && existingGroups.length
        ? `当前窗口已有这些分组，优先复用完全相同的组名（放不下再新建，总组数仍不超过 ${maxGroups} 个）：${existingGroups.map((g) => g.title).join("、")}。`
        : "",
      "必须按用户正在推进的【具体任务/主题】划分，绝不按网站形态或托管平台建组：",
      "1. 容器域名穿透：标有 [载体] 的页面（GitHub、Notion、YouTube、X、B站、Google、ChatGPT 等）只是外壳，必须按其具体业务内容归入对应主题组（例如 X/B站里搜或谈 AI Agent 的帖子归 AI 组，YouTube 交易课归交易学习或待整理），严禁把所有 GitHub 堆进「代码库工具」，也严禁用「社交媒体」吞掉带明确技术/学习主题的帖子或搜索页（仅首页/历史/纯娱乐归「社媒信息流」）。",
      "2. 跨域名同源聚合：带相同 [关联:xxx] 标记的页面（源码仓库、API 官网、部署后台、本地 local 预览、商品页、笔记）属于同一任务链，必须规划在同一任务组内，并在 desc 中点名该关键词；视觉配色/Pinterest/编辑美学类可规划为「视觉设计灵感」或「美学参考」。",
      "3. 单组粒度控制：单个主题超过 15 页时，优先按【在办项目/预览 vs 排版工具库】或核心子生态拆成两个互补组（如「公众号项目」与「公众号排版库」），避免单个组膨胀到 20+ 页。",
      "4. 严禁万金油垃圾桶与平台名：禁止出现 Google/Notion/Cloudflare/GitHub/Chrome 及「工具应用」「在线工具集」「MCP工具集」「工具集」「工具箱」「开源项目」「搜索引擎与平台」「代码库工具」「代码库资源」「云服务与API」「设计工具」「个人主页」「项目管理与协作」「IT工具」「API服务」「实用工具」「网络工具」「其他工具」「合集」「综合」「其他」「杂项」。",
      "5. 防字面撞词红线：标有 [网络代理/VPS] 的页面（VPN、Clash、Karing 代理软件、VPS 账单、节点聚合订阅、ping/itdog 测速、SSH 脚本）必须独立归为「网络与VPS」类组，严禁与「AI代理/Agent技能」混为一谈；标有 [AI去水印] 的页面（remove-ai-watermarks/RAIW/SynthID）严禁混入 SVG 排版。",
      "6. 禁止输出意思重叠的双胞胎组名（例如同时出现两个“XX工具”与“XX资源”）。",
      "desc 用 20~60 字写清该组包含哪些具体任务/关联词、明确排除什么。",
      '只输出合法 JSON，不要 markdown 代码块，格式：{"plan":[{"title":"短组名","color":"blue","desc":"包含哪类页面与关键词、排除哪类"}]}',
      `color 只能取自：${COLORS.join(", ")}。`,
      sharedEntityHints ? `\n已检测到的跨页共享任务线索（请确保同线索页面落入同一主题）：\n${sharedEntityHints}` : "",
      pinnedHintText ? `\n置顶标签背景（仅供语义参考，不参与移动）：\n${pinnedHintText}` : "",
    ].filter(Boolean).join("\n");

    const planParsed = await callLLM({
      baseUrl,
      apiKey,
      model,
      enableThinking,
      systemPrompt: planSystem,
      userContent: briefLines,
      controller,
      label: "动态规划",
      maxTokens: REASONING_MODEL_RE.test(String(model || "")) || enableThinking ? 4096 : 1800,
    });

    if (runId !== currentRunId) return;
    if (!Array.isArray(planParsed.plan) || !planParsed.plan.length) {
      throw new Error("AI 未返回有效的分组方案");
    }

    const rawCandidates = [];
    const seenTitle = new Set();
    const seenPrefix = new Set();
    for (const p of planParsed.plan) {
      const title = String(p.title || "").trim().slice(0, 18);
      if (!title || title === "待整理" || seenTitle.has(title)) continue;
      const prefix3 = title.length >= 4 ? title.slice(0, 3) : "";
      if (prefix3 && seenPrefix.has(prefix3)) continue;
      seenTitle.add(title);
      if (prefix3) seenPrefix.add(prefix3);
      rawCandidates.push({
        title,
        color: COLORS.includes(p.color) ? p.color : "grey",
        desc: String(p.desc || "").trim().slice(0, 90),
      });
    }
    const cleanCandidates = rawCandidates.filter((p) => !isBadGroupTitle(p.title));
    const chosen = (cleanCandidates.length >= 3 ? cleanCandidates : rawCandidates).slice(0, maxGroups);
    const plan = [...chosen, { title: "待整理", color: "grey", desc: "信息流首页、一次性搜索或无法明确归入以上主题的零散页面" }];

    // 分配短编号 G1..Gk，G0 固定为「待整理」，降低小模型组名漂移与幻觉
    const codeToTitle = new Map();
    const menuLines = [];
    let gSeq = 1;
    for (const p of plan) {
      const code = p.title === "待整理" ? "G0" : `G${gSeq++}`;
      codeToTitle.set(code, p.title);
      menuLines.push(`${code}: ${p.title} — ${p.desc}`);
    }
    const validCodes = Array.from(codeToTitle.keys());
    const merged = new Map();
    for (const p of plan) merged.set(p.title, { color: p.color, ids: new Set() });

    const normTitle = (s) => String(s || "").toLowerCase().replace(/[\s/\\|·•\-—_，,、:：()（）[\]【】]/g, "");
    const resolveTargetTitle = (rawVal) => {
      const val = String(rawVal || "").trim();
      const upper = val.toUpperCase();
      if (codeToTitle.has(upper)) return codeToTitle.get(upper);
      if (merged.has(val)) return val;
      const n = normTitle(val);
      if (!n) return "待整理";
      for (const k of merged.keys()) {
        if (k !== "待整理" && normTitle(k) === n) return k;
      }
      for (const k of merged.keys()) {
        if (k === "待整理") continue;
        const nk = normTitle(k);
        if (nk && (n.includes(nk) || nk.includes(n))) return k;
      }
      return "待整理";
    };

    const parseMapAssignments = (parsed, allowedIdSet, idxToTabId = null) => {
      const resolveId = (rawKey) => {
        const cleaned = String(rawKey || "").trim().replace(/^#/, "");
        const num = Number(cleaned);
        if (!Number.isInteger(num)) return null;
        if (idxToTabId && idxToTabId.has(num)) return idxToTabId.get(num);
        if (allowedIdSet.has(num)) return num;
        return null;
      };
      const pairs = [];
      if (parsed && parsed.map && typeof parsed.map === "object" && !Array.isArray(parsed.map)) {
        for (const [k, v] of Object.entries(parsed.map)) {
          const id = resolveId(k);
          if (id !== null) pairs.push([id, resolveTargetTitle(v)]);
        }
        return pairs;
      }
      // 兼容模型偶发退回 groups 数组
      if (parsed && Array.isArray(parsed.groups)) {
        for (const g of parsed.groups) {
          const t = resolveTargetTitle(g.code || g.title);
          for (const rawId of g.tabIds || g.indices || []) {
            const id = resolveId(rawId);
            if (id !== null) pairs.push([id, t]);
          }
        }
      }
      return pairs;
    };

    // 阶段 2：微聚簇混批（消灭纯 GitHub 字母批），逐行短序号 0..k 映射归类（杜绝 9 位 tabId 漏写）
    const batches = buildMixedBatches(compact, BATCH_SIZE);

    let finishedBatches = 0;
    const firstBatchCap = Math.min(84, Math.round(45 + (1 / Math.max(1, batches.length)) * 35));
    await setStatus(
      "running",
      `[3/3] 正在归类 ${batches.length} 批（短索引模式，${Math.min(BATCH_CONCURRENCY, batches.length)} 并发）...`,
      { jobStartedAt: startedAt, jobProgress: 45, jobProgressCap: Math.max(52, firstBatchCap) }
    );

    const assignSystem = [
      "你是浏览器标签页任务分类器。请根据每条的标题、路径与 [关联:xxx] 标记（真实业务主题优先于域名），给每个序号选一个组编号：",
      menuLines.join("\n"),
      `只允许使用编号：${validCodes.join(", ")}。`,
      "规则：",
      "1. 容器域名穿透：标有 [载体] 的页面（GitHub、Notion、YouTube、X、B站、Google 等）忽略网站外壳，只看标题和搜索词的实际主题；不同用途的 GitHub 仓库必须分流到各自任务组；X/B站/YouTube 中讨论 AI/工具/搜索词的页面穿透到对应业务组，仅信息流首页/历史才归社媒组或 G0。",
      "2. 共享实体一致：带有相同 [关联:xxx] 标记的跨域名页面（如同一项目源码、API 官网、本地文件、商品页）必须分入同一个任务组。",
      "3. 防撞词红线：标有 [网络代理/VPS] 的页面（VPN/Karing/Clash/VPS账单/ping测速/节点订阅）严禁归入 AI 代理/Agent 技能组；Cua/MCP/Computer Use 类页面属于 AI 代理，严禁归入网络与VPS；URL 含 /project/ 不代表项目管理；标有 [AI去水印] 的页面严禁归入 SVG 排版；看 YouTube/B站视频不代表内容创作。",
      "4. 合理归类、控制 G0：只要标题、路径或 [关联] 明确指向某个业务组，就归入该组；仅把真正的首页、一次性杂项搜索、或与所有业务组均无关的页面放进 G0。",
      "5. 输入每行格式为：序号 | 域名+路径 | 标题 [标记]。",
      '只输出合法 JSON，不要 markdown 代码块，格式：{"map":{"0":"G1","1":"G2"}}',
      "确保输入中的每一个序号都在 map 中恰好出现一次。",
    ].join("\n");

    const batchResults = await runWithConcurrency(batches, BATCH_CONCURRENCY, async (batch, b) => {
      if (runId !== currentRunId) return null;
      const allowedSet = new Set(batch.map((c) => c.id));
      const idxToTabId = new Map(batch.map((c, idx) => [idx, c.id]));
      const userLines = batch.map((c, idx) => formatTabLine(c, idx)).join("\n");

      const assigned = await callLLM({
        baseUrl,
        apiKey,
        model,
        enableThinking: false,
        systemPrompt: assignSystem,
        userContent: userLines,
        controller,
        label: `第${b + 1}批归类`,
      });
      finishedBatches++;
      if (runId === currentRunId) {
        const totalB = Math.max(1, batches.length);
        const batchPct = Math.round(45 + (finishedBatches / totalB) * 35);
        const nextBatchCap =
          finishedBatches < totalB
            ? Math.min(84, Math.round(45 + ((finishedBatches + 1) / totalB) * 35))
            : 84;
        await setStatus(
          "running",
          `[3/3] 已完成 ${finishedBatches}/${batches.length} 批归类...`,
          { jobStartedAt: startedAt, jobProgress: batchPct, jobProgressCap: Math.max(batchPct, nextBatchCap) }
        );
      }
      const pairs = parseMapAssignments(assigned, allowedSet, idxToTabId);
      if (!pairs.length) throw new Error(`第 ${b + 1} 批未返回有效的 map 映射`);
      return pairs;
    });

    if (runId !== currentRunId) return;
    for (const pairs of batchResults) {
      if (!pairs) continue;
      for (const [id, targetTitle] of pairs) {
        merged.get(targetTitle)?.ids.add(id);
      }
    }

    const validIds = new Set(tabs.map((t) => t.id));
    const used = new Set();
    const previewGroups = [];
    for (const [title, entry] of merged.entries()) {
      const ids = Array.from(entry.ids).filter((id) => validIds.has(id) && !used.has(id));
      if (!ids.length) continue;
      ids.forEach((id) => used.add(id));
      previewGroups.push({ title, color: entry.color, tabIds: ids });
    }

    const missingIds = tabs.map((t) => t.id).filter((id) => !used.has(id));
    if (missingIds.length) {
      const existing = previewGroups.find((g) => g.title === "待整理");
      if (existing) existing.tabIds.push(...missingIds);
      else previewGroups.push({ title: "待整理", color: "grey", tabIds: missingIds });
    }

    // 兜底 1：严格复用已有 G1..Gk 重归类「待整理」（严禁造新词）
    let rescueNote = "";
    const compactById = new Map(compact.map((c) => [c.id, c]));
    let unsortedIdx = previewGroups.findIndex((g) => g.title === "待整理");
    if (unsortedIdx !== -1 && previewGroups[unsortedIdx].tabIds.length >= 3 && gSeq > 1 && runId === currentRunId) {
      const unsortedIds = [...previewGroups[unsortedIdx].tabIds];
      const unsortedItems = unsortedIds.map((id) => compactById.get(id)).filter(Boolean);
      const nonZeroCodes = validCodes.filter((c) => c !== "G0");
      const nonZeroMenu = menuLines.filter((l) => !l.startsWith("G0:"));
      const rescueBatches = [];
      for (let i = 0; i < unsortedItems.length; i += BATCH_SIZE) {
        rescueBatches.push(unsortedItems.slice(i, i + BATCH_SIZE));
      }
      await setStatus(
        "running",
        `[3/3] 正在用现有分组重归类「待整理」中的 ${unsortedItems.length} 页...`,
        { jobStartedAt: startedAt, jobProgress: 86, jobProgressCap: 90 }
      );
      const rescueAssignSystem = [
        "下面这些页面刚才被放进了「待整理」（或因批处理被遗漏）。请逐条复核并积极召回与已有组【同源或属于同一工作流】的页面（尤其是带 [关联:xxx] 标记、MCP/Agent 工具、同源项目 Release/文档、AI 相关搜索）：",
        nonZeroMenu.join("\n"),
        `可用编号：${validCodes.join(", ")}。`,
        "规则：明确属于上述某主题的直接改分过去；仅把真正的通用首页、一次性无关搜索、或确实无对应主题的独立小工具保留在 G0。",
        '只输出合法 JSON，不要 markdown 代码块，格式：{"map":{"0":"G1","1":"G0"}}',
      ].join("\n");
      let failedRescue = 0;
      let firstRescueErr = "";
      const reassigned = new Set();
      const unsortedSet = new Set(unsortedIds);
      for (let b = 0; b < rescueBatches.length; b++) {
        if (runId !== currentRunId) break;
        const batch = rescueBatches[b];
        const allowedSet = new Set(batch.map((c) => c.id));
        const idxToTabId = new Map(batch.map((c, idx) => [idx, c.id]));
        try {
          const res = await callLLM({
            baseUrl,
            apiKey,
            model,
            enableThinking: false,
            systemPrompt: rescueAssignSystem,
            userContent: batch.map((c, idx) => formatTabLine(c, idx)).join("\n"),
            controller,
            label: `重归类第${b + 1}批`,
            maxTimeoutRetries: 0,
            timeoutCapMs: 45000,
          });
          for (const [id, targetTitle] of parseMapAssignments(res, allowedSet, idxToTabId)) {
            if (targetTitle === "待整理" || !unsortedSet.has(id) || reassigned.has(id)) continue;
            reassigned.add(id);
            const target = previewGroups.find((pg) => pg.title === targetTitle);
            if (target) target.tabIds.push(id);
          }
        } catch (err) {
          failedRescue++;
          if (!firstRescueErr) firstRescueErr = String(err?.message || err).slice(0, 60);
        }
      }
      if (runId === currentRunId) {
        const remain = unsortedIds.filter((id) => !reassigned.has(id));
        if (remain.length) previewGroups[unsortedIdx].tabIds = remain;
        else previewGroups.splice(unsortedIdx, 1);
        if (failedRescue > 0) {
          rescueNote = `（重归类有 ${failedRescue}/${rescueBatches.length} 批失败：${firstRescueErr}）`;
        }
      }
    }

    // 兜底 2：若仍剩 >= 5 页「待整理」，单批短索引补建（最多 2 组，总业务组 <= 12）
    unsortedIdx = previewGroups.findIndex((g) => g.title === "待整理");
    const nonUnsortedCount = previewGroups.filter((g) => g.title !== "待整理").length;
    const addSlots = Math.min(2, Math.max(0, 12 - nonUnsortedCount));
    if (unsortedIdx !== -1 && previewGroups[unsortedIdx].tabIds.length >= 5 && addSlots > 0 && runId === currentRunId) {
      const remainIds = [...previewGroups[unsortedIdx].tabIds];
      const sampleItems = remainIds.slice(0, 32).map((id) => compactById.get(id)).filter(Boolean);
      const idxToTabId = new Map(sampleItems.map((c, idx) => [idx, c.id]));
      const supplementSystem = [
        `下面 ${sampleItems.length} 页尚未归入现有分组。请识别其中是否有 >= 3 页共享具体主题的簇，最多补建 ${addSlots} 个中文短组名（2~7 字，如「视觉设计灵感」「账号与支付」「社媒信息流」），其余零散页留在待整理。`,
        "禁止使用泛词（工具应用/在线工具集/MCP工具集/工具集/开源项目/搜索引擎与平台/设计工具/代码库工具/IT工具/API服务/其他工具/工具资源/工具/资源/服务/项目/平台/集锦/综合/其他）或纯平台名（Google/Notion/Cloudflare/GitHub/Chrome/哔哩哔哩/B站/知乎/推特/YouTube）。",
        "每行以短序号开头，请只返回能明确成组的序号。",
        '只输出合法 JSON，不要 markdown 代码块，格式：{"groups":[{"title":"视觉设计灵感","indices":[0,1,2]}]}',
      ].join("\n");
      await setStatus(
        "running",
        `[3/3] 正在检查「待整理」中 ${sampleItems.length} 页是否可补建新组...`,
        { jobStartedAt: startedAt, jobProgress: 91, jobProgressCap: 94 }
      );
      try {
        const supp = await callLLM({
          baseUrl,
          apiKey,
          model,
          enableThinking: false,
          systemPrompt: supplementSystem,
          userContent: sampleItems.map((c, idx) => formatTabLine(c, idx)).join("\n"),
          controller,
          label: "补建新组",
          maxTimeoutRetries: 0,
          timeoutCapMs: 45000,
        });
        const remainSet = new Set(remainIds);
        const moved = new Set();
        let added = 0;
        for (const ng of Array.isArray(supp.groups) ? supp.groups : []) {
          if (added >= addSlots) break;
          const nt = String(ng.title || "").trim().slice(0, 18);
          if (!nt || nt === "待整理" || isBadGroupTitle(nt)) continue;
          const rawList = ng.indices || ng.tabIds || [];
          const nids = rawList
            .map((v) => {
              const num = Number(v);
              if (idxToTabId.has(num)) return idxToTabId.get(num);
              return remainSet.has(num) ? num : null;
            })
            .filter((id) => id !== null && remainSet.has(id) && !moved.has(id));
          if (nids.length < 3) continue;
          nids.forEach((id) => moved.add(id));
          const existing = previewGroups.find((pg) => normTitle(pg.title) === normTitle(nt));
          if (existing) existing.tabIds.push(...nids);
          else {
            previewGroups.push({ title: nt, color: "blue", tabIds: nids });
            added++;
          }
        }
        const finalRemain = remainIds.filter((id) => !moved.has(id));
        if (finalRemain.length) previewGroups[unsortedIdx].tabIds = finalRemain;
        else previewGroups.splice(unsortedIdx, 1);
      } catch (err) {
        if (!rescueNote) rescueNote = `（补建新组失败：${String(err?.message || err).slice(0, 50)}）`;
      }
    }

    // 先做确定性护栏拉齐跨域名实体，避免拉齐后单组涨破阈值却漏掉拆分
    reconcilePreviewGroups(previewGroups, compactById);

    // 兜底拆分：命中泛词/平台名且 >=6 页，或单组 > 15 页时，<=28 页一步拆分；纯推理模型串行防限流
    let splitNote = "";
    const splitTargets = previewGroups.filter(
      (g) => g.title !== "待整理" && g.tabIds.length >= 6 && (g.tabIds.length > 15 || isBadGroupTitle(g.title))
    );
    if (splitTargets.length && runId === currentRunId) {
      const splitConcurrency = REASONING_MODEL_RE.test(String(model || "")) ? 1 : BATCH_CONCURRENCY;
      const splitLabel = splitTargets.length === 1
        ? `[3/3] 正在拆分宽泛/超大组「${splitTargets[0].title}」（${splitTargets[0].tabIds.length} 页）...`
        : `[3/3] 正在拆分 ${splitTargets.length} 个超大组（${splitTargets.map((g) => g.title).join("、")}）...`;
      await setStatus("running", splitLabel, { jobStartedAt: startedAt, jobProgress: 95, jobProgressCap: 98 });

      const splitOutcomes = await runWithConcurrency(splitTargets, splitConcurrency, async (g) => {
        if (runId !== currentRunId) return { target: g, replacements: null, err: "" };
        const rawSplitItems = g.tabIds.map((id) => compactById.get(id)).filter(Boolean);
        // 剥离组内覆盖率 >= 35% 的高频父标签，防止「拆开它 vs 同关联同组」造成推理死锁
        const splitItems = stripDominantEntities(rawSplitItems, 0.35);
        const maxSubGroups = splitItems.length >= 20 ? 4 : 3;
        try {
          if (splitItems.length <= BATCH_SIZE) {
            const singleSplitSystem = [
              `分组「${g.title}」（共 ${splitItems.length} 页）过大或偏宽泛。请一次性按真实工作流拆成 2~${maxSubGroups} 个互斥且【全量覆盖】的中文短子组（2~7 字），并把每页短序号分配进去。`,
              "优先拆分维度：1）正在做的具体项目/本地预览/草稿后台 vs 长期收藏的开源仓库与在线工具库（如「公众号在办稿件」与「公众号排版库」）；2）或不同的核心子生态（如「Antigravity生态」「MCP与桥接」「技能与提示词」「AI画布与文档」）。",
              "规则：仅需保持局部小簇 [关联:xxx] 在同一子组，不要因共同父主题而拒绝拆分；每个输入序号恰好出现一次；子组名必须是具体领域名词，禁止以“工具/资源/工具资源/工具集/服务/平台”结尾，严禁使用纯平台名（Google/Notion/Cloudflare/GitHub/Chrome/哔哩哔哩/知乎）。",
              '只输出合法 JSON，不要 markdown 代码块，格式：{"groups":[{"title":"子组名","indices":[0,1,2]}]}',
            ].join("\n");
            const singleRes = await callLLM({
              baseUrl,
              apiKey,
              model,
              enableThinking: false,
              systemPrompt: singleSplitSystem,
              userContent: splitItems.map((c, idx) => formatTabLine(c, idx)).join("\n"),
              controller,
              label: `拆分${g.title}`,
              maxTimeoutRetries: 0,
              timeoutCapMs: 45000,
            });
            const replacements = parseSingleShotSplitGroups(singleRes.groups, splitItems, g.title, compactById);
            return { target: g, replacements, err: "" };
          }

          const splitPlanSystem = [
            `分组「${g.title}」（共 ${splitItems.length} 页）过大或偏宽泛。请按真实工作流规划 2~${maxSubGroups} 个互斥且【全量覆盖】的中文短子组名（2~7 字）。`,
            "优先拆分维度：1）正在做的具体项目/本地预览/草稿后台 vs 长期收藏的开源仓库与在线工具库（如「公众号在办稿件」与「公众号排版库」）；2）或不同的核心子生态（如「Antigravity生态」「MCP与桥接」「技能与提示词」「AI画布与文档」）。",
            "必须覆盖该组内所有页面及每个局部 [关联:xxx] 簇，禁止漏掉子生态导致页面无处可去。",
            "子组名必须是具体领域名词，禁止以“工具/资源/工具资源/工具集/服务/平台”结尾，也严禁使用纯平台名（Google/Notion/Cloudflare/GitHub/Chrome/哔哩哔哩/知乎）。",
            '只输出合法 JSON，不要 markdown 代码块，格式：{"plan":[{"title":"子组名","desc":"包含哪类页面"}]}',
          ].join("\n");
          const subPlanRes = await callLLM({
            baseUrl,
            apiKey,
            model,
            enableThinking: false,
            systemPrompt: splitPlanSystem,
            userContent: splitItems.map((c) => formatTabLine(c, false)).join("\n"),
            controller,
            label: `规划拆分${g.title}`,
            maxTimeoutRetries: 0,
            timeoutCapMs: 45000,
          });
          const rawSub = [];
          const seenSub = new Set();
          for (const sp of Array.isArray(subPlanRes.plan) ? subPlanRes.plan : []) {
            const st = String(sp.title || "").trim().slice(0, 18);
            if (!st || st === "待整理" || st === g.title || seenSub.has(st) || PLATFORM_GROUP_RE.test(st) || /(?:工具资源|资源工具|工具集|工具箱)$/.test(st)) continue;
            seenSub.add(st);
            rawSub.push({ title: st, desc: String(sp.desc || "").trim().slice(0, 50) });
          }
          const strictSub = rawSub.filter((sp) => !isBadGroupTitle(sp.title));
          const subCandidates = strictSub.length >= 2 ? strictSub : rawSub;
          if (subCandidates.length < 2) return { target: g, replacements: null, err: "" };

          const subChosen = subCandidates.slice(0, maxSubGroups);
          const subCodeMap = new Map();
          const subMenu = [];
          subChosen.forEach((sc, idx) => {
            const code = `S${idx + 1}`;
            subCodeMap.set(code, sc.title);
            subMenu.push(`${code}: ${sc.title} — ${sc.desc}`);
          });
          const subCodes = Array.from(subCodeMap.keys());
          const subAssignSystem = [
            `请将下列原属「${g.title}」的全部页面按业务主题分流到子组编号：`,
            subMenu.join("\n"),
            `只允许使用编号：${subCodes.join(", ")}（严禁输出 S0 或待整理，每页必须归入最贴近的子组）。`,
            "带有相同 [关联:xxx] 标记的页面必须归入同一个子组。",
            '只输出合法 JSON，不要 markdown 代码块，格式：{"map":{"0":"S1","1":"S2"}}',
            "确保输入的每个序号在 map 中恰好出现一次。",
          ].join("\n");

          const subBatches = [];
          for (let i = 0; i < splitItems.length; i += BATCH_SIZE) {
            subBatches.push(splitItems.slice(i, i + BATCH_SIZE));
          }
          const subBatchAssigned = await runWithConcurrency(subBatches, BATCH_CONCURRENCY, async (batch, sb) => {
            if (runId !== currentRunId) return [];
            const allowed = new Set(batch.map((c) => c.id));
            const idxToTabId = new Map(batch.map((c, idx) => [idx, c.id]));
            const subAssigned = await callLLM({
              baseUrl,
              apiKey,
              model,
              enableThinking: false,
              systemPrompt: subAssignSystem,
              userContent: batch.map((c, idx) => formatTabLine(c, idx)).join("\n"),
              controller,
              label: `拆分${g.title}第${sb + 1}批`,
              maxTimeoutRetries: 0,
              timeoutCapMs: 45000,
            });
            const pairs = [];
            if (subAssigned && subAssigned.map && typeof subAssigned.map === "object") {
              for (const [k, v] of Object.entries(subAssigned.map)) {
                const num = Number(String(k).trim().replace(/^#/, ""));
                const id = idxToTabId.has(num) ? idxToTabId.get(num) : (allowed.has(num) ? num : null);
                if (id === null) continue;
                const code = String(v || "").trim().toUpperCase();
                const targetTitle = subCodeMap.get(code) || (subChosen.some((sc) => sc.title === String(v || "").trim()) ? String(v).trim() : null);
                if (targetTitle) pairs.push([id, targetTitle]);
              }
            }
            return pairs;
          });

          const subBuckets = new Map(subChosen.map((sc) => [sc.title, []]));
          const moved = new Set();
          for (const pairs of subBatchAssigned) {
            for (const [id, targetTitle] of pairs || []) {
              if (moved.has(id) || !subBuckets.has(targetTitle)) continue;
              moved.add(id);
              subBuckets.get(targetTitle).push(id);
            }
          }

          const replacements = [];
          for (const [title, ids] of subBuckets.entries()) {
            if (ids.length >= 2) replacements.push({ title, color: "blue", tabIds: ids });
          }
          const keptIds = new Set(replacements.flatMap((r) => r.tabIds));
          const leftover = g.tabIds.filter((id) => !keptIds.has(id));
          if (replacements.length >= 2 && leftover.length / g.tabIds.length <= 0.2) {
            if (leftover.length) {
              replacements.sort((a, b) => b.tabIds.length - a.tabIds.length);
              for (const lid of leftover) {
                const lItem = compactById.get(lid);
                let matched = null;
                if (lItem) {
                  matched = replacements.find((r) =>
                    r.tabIds.some((rid) => {
                      const rItem = compactById.get(rid);
                      if (!rItem) return false;
                      if (lItem.r && lItem.r === rItem.r) return true;
                      if (lItem.h && !CONTAINER_HOSTS.has(lItem.h) && lItem.h === rItem.h) return true;
                      return (lItem.e || []).some((e) => (rItem.e || []).includes(e));
                    })
                  );
                }
                (matched || replacements[0]).tabIds.push(lid);
              }
            }
            return { target: g, replacements, err: "" };
          }
          return { target: g, replacements: null, err: "" };
        } catch (err) {
          const localReplacements = fallbackLocalSplit(g, compactById);
          if (localReplacements) {
            return { target: g, replacements: localReplacements, err: "" };
          }
          return { target: g, replacements: null, err: `（拆分「${g.title}」失败：${String(err?.message || err).slice(0, 50)}）` };
        }
      });

      if (runId === currentRunId) {
        for (const out of splitOutcomes) {
          if (out.err && !splitNote) splitNote = out.err;
          if (!out.replacements) continue;
          const gi = previewGroups.indexOf(out.target);
          if (gi !== -1) previewGroups.splice(gi, 1, ...out.replacements);
        }
      }
    }

    // 拆分后做轻量窄实体收口（对齐同仓/同域/窄实体，跳过宽泛实体避免合回）
    reconcilePreviewGroups(previewGroups, compactById, { narrowOnly: true });

    // 颜色自动分散，「待整理」固定灰色
    const palette = ["blue", "cyan", "green", "orange", "purple", "pink", "yellow", "red"];
    let colorIdx = 0;
    for (const g of previewGroups) {
      if (g.title === "待整理") g.color = "grey";
      else g.color = palette[colorIdx++ % palette.length];
    }

    const elapsed = Math.round((Date.now() - startedAt) / 1000);
    const tabMeta = {};
    for (const c of compact) {
      tabMeta[c.id] = { title: c.t, host: c.h };
    }
    const planId = `${Date.now()}_${runId}`;
    const pendingPlanObj = {
      planId,
      windowId,
      keepExisting: Boolean(keepExisting),
      autoCollapse: Boolean(autoCollapse),
      targetTabIds: tabs.map((t) => t.id),
      tabMeta,
      groups: previewGroups,
      createdAt: Date.now(),
    };
    const guard = evaluateAutoApplyGuard(previewGroups, tabs.length, {
      autoApplyEnabled: autoApply !== false,
      hasDegraded: Boolean(rescueNote || splitNote),
    });

    await chrome.storage.local.set({ pendingPlan: pendingPlanObj });
    if (guard.shouldAutoApply) {
      await setStatus(
        "preview",
        `预览已就绪（耗时 ${elapsed}s）：共 ${previewGroups.length} 组，${tabs.length} 页。10 秒后自动分组，编辑或展开即暂停。`,
        { jobStartedAt: 0 }
      );
      await scheduleAutoApply(pendingPlanObj);
    } else {
      await chrome.storage.local.set({
        autoApplyState: {
          planId,
          deadline: 0,
          paused: true,
          reason: guard.pauseReason || "",
        },
      });
      const tail = guard.pauseReason || "可改名或删除组后确认执行。";
      await setStatus(
        "preview",
        `预览已就绪（耗时 ${elapsed}s）：共 ${previewGroups.length} 组，${tabs.length} 页${rescueNote}${splitNote}。${tail}`,
        { jobStartedAt: 0 }
      );
    }
  } catch (err) {
    if (runId !== currentRunId) return;
    const elapsed = Math.round((Date.now() - startedAt) / 1000);
    if (controller.signal.aborted && controller.signal.reason === "timeout") {
      await setStatus("error", `失败（超时 ${elapsed}s）：单次请求超过 25 秒未响应，请检查网络或换更快模型。`, {
        jobStartedAt: 0,
      });
    } else if (controller.signal.aborted) {
      await setStatus("idle", `已取消（${elapsed}s）。`, { jobStartedAt: 0 });
    } else {
      await setStatus("error", `失败（${elapsed}s）：${err.message}`, { jobStartedAt: 0 });
    }
  } finally {
    if (activeController === controller) {
      activeController = null;
      stopKeepAlive();
    }
  }
}

// 确定性后处理护栏：合并双胞胎网络组、纠偏 Proxy/Agent 撞词、拉齐同仓/同子域/跨域名共享实体、清理碎片并固定组序
function reconcilePreviewGroups(previewGroups, compactById, { narrowOnly = false } = {}) {
  const BROAD_SEMANTIC_KEYS = new Set(["wechat_pub", "agent_infra"]);
  const findGroupOf = (id) => previewGroups.find((g) => g.tabIds.includes(id));
  const moveTab = (id, targetTitle) => {
    const src = findGroupOf(id);
    if (!src || src.title === targetTitle) return;
    src.tabIds = src.tabIds.filter((x) => x !== id);
    let dst = previewGroups.find((g) => g.title === targetTitle);
    if (!dst) {
      dst = { title: targetTitle, color: targetTitle === "待整理" ? "grey" : "blue", tabIds: [] };
      previewGroups.push(dst);
    }
    if (!dst.tabIds.includes(id)) dst.tabIds.push(id);
  };

  // 1) 合并双胞胎网络组 + 防 Proxy/VPS 与 AI Agent/SVG 撞词纠偏
  const netGroups = previewGroups
    .filter((g) => g.title !== "待整理" && NETWORK_GROUP_RE.test(g.title))
    .sort((a, b) => b.tabIds.length - a.tabIds.length);
  let netGroup = netGroups[0] || null;
  if (netGroups.length >= 2) {
    for (let i = 1; i < netGroups.length; i++) {
      for (const id of [...netGroups[i].tabIds]) moveTab(id, netGroup.title);
    }
  }
  const allNetIds = [];
  for (const [id, item] of compactById.entries()) {
    if (item.net) allNetIds.push(id);
  }
  if (allNetIds.length) {
    const misplacedNetIds = allNetIds.filter((id) => {
      const g = findGroupOf(id);
      return g && (
        g.title === "待整理" ||
        isBadGroupTitle(g.title) ||
        (AI_OR_SVG_GROUP_RE.test(g.title) && !NETWORK_GROUP_RE.test(g.title))
      );
    });
    if (!netGroup && misplacedNetIds.length >= 3) {
      netGroup = { title: "网络与VPS", color: "cyan", tabIds: [] };
      previewGroups.push(netGroup);
    }
    for (const id of misplacedNetIds) {
      if (netGroup) moveTab(id, netGroup.title);
      else moveTab(id, "待整理");
    }
  }

  // 1b) 防 AI 去水印/检测页误入 SVG/排版组或流落待整理
  const allWmIds = [];
  for (const [id, item] of compactById.entries()) {
    if (item.wm) allWmIds.push(id);
  }
  if (allWmIds.length >= 2) {
    let wmGroup = previewGroups.find((g) => g.title !== "待整理" && WATERMARK_GROUP_RE.test(g.title));
    const misplacedWmIds = allWmIds.filter((id) => {
      const g = findGroupOf(id);
      return g && (
        g.title === "待整理" ||
        isBadGroupTitle(g.title) ||
        (SVG_OR_LAYOUT_GROUP_RE.test(g.title) && !WATERMARK_GROUP_RE.test(g.title))
      );
    });
    if (!wmGroup && allWmIds.length >= 3) {
      wmGroup = { title: "AI去水印", color: "pink", tabIds: [] };
      previewGroups.push(wmGroup);
      for (const id of allWmIds) moveTab(id, wmGroup.title);
    } else if (wmGroup) {
      for (const id of misplacedWmIds) moveTab(id, wmGroup.title);
    }
  }

  // 1c) 防 Antigravity 生态被反向拉进设计灵感等非相关组
  const allAgIds = [];
  for (const [id, item] of compactById.entries()) {
    if ((item.e || []).includes("antigravity")) allAgIds.push(id);
  }
  if (allAgIds.length >= 4) {
    let agGroup = previewGroups.find((g) => g.title !== "待整理" && ANTIGRAVITY_GROUP_RE.test(g.title));
    if (!agGroup) {
      agGroup = { title: "Antigravity生态", color: "purple", tabIds: [] };
      previewGroups.push(agGroup);
      for (const id of allAgIds) moveTab(id, agGroup.title);
    }
  }

  // 2) 同源簇（同 GitHub 仓库 / 同非容器域 / 跨域名高区分度实体）多数投票拉齐
  const strongClusters = new Map();
  const entityClusters = new Map();
  for (const [id, item] of compactById.entries()) {
    if (item.r) {
      const k = `repo:${item.r}`;
      if (!strongClusters.has(k)) strongClusters.set(k, []);
      strongClusters.get(k).push(id);
    } else if (item.h && !CONTAINER_HOSTS.has(item.h) && item.h !== "local") {
      const k = `host:${item.h}`;
      if (!strongClusters.has(k)) strongClusters.set(k, []);
      strongClusters.get(k).push(id);
    }
    for (const ent of item.e || []) {
      if (!entityClusters.has(ent)) entityClusters.set(ent, { ids: [], hosts: new Set() });
      entityClusters.get(ent).ids.push(id);
      if (item.h) entityClusters.get(ent).hosts.add(item.h);
    }
  }

  const alignCluster = (ids, mode) => {
    if (ids.length < 2) return;
    const votes = new Map();
    for (const id of ids) {
      const g = findGroupOf(id);
      if (!g || g.title === "待整理" || isBadGroupTitle(g.title)) continue;
      votes.set(g.title, (votes.get(g.title) || 0) + 1);
    }
    if (!votes.size) return;
    const ranked = Array.from(votes.entries()).sort((a, b) => b[1] - a[1]);
    const [winnerTitle, winnerVotes] = ranked[0];
    const totalValidVotes = ranked.reduce((s, x) => s + x[1], 0);
    if (ranked.length > 1 && ranked[0][1] === ranked[1][1] && mode !== "strong") return;
    const threshold = mode === "semantic" ? 0.5 : 0.6;
    const strongMajority = winnerVotes / totalValidVotes >= threshold;
    for (const id of ids) {
      const item = compactById.get(id);
      const cur = findGroupOf(id);
      if (!cur || cur.title === winnerTitle) continue;
      if (item?.net && AI_OR_SVG_GROUP_RE.test(winnerTitle) && !NETWORK_GROUP_RE.test(winnerTitle)) continue;
      if (mode === "strong" || cur.title === "待整理" || isBadGroupTitle(cur.title) || strongMajority) {
        moveTab(id, winnerTitle);
      }
    }
  };

  for (const ids of strongClusters.values()) alignCluster(ids, "strong");
  const ruleOrder = new Map(SEMANTIC_ENTITY_RULES.map((r, idx) => [r.key, idx]));
  const orderedEntities = Array.from(entityClusters.entries()).sort(([a], [b]) => {
    const ra = ruleOrder.has(a) ? ruleOrder.get(a) : 99;
    const rb = ruleOrder.has(b) ? ruleOrder.get(b) : 99;
    return ra - rb;
  });
  for (const [ent, { ids, hosts }] of orderedEntities) {
    if (narrowOnly && BROAD_SEMANTIC_KEYS.has(ent)) continue;
    const isSemanticKey = ruleOrder.has(ent);
    const maxClusterSize = isSemanticKey ? 26 : 10;
    if ((hosts.size >= 2 || isSemanticKey) && ids.length >= 2 && ids.length <= maxClusterSize) {
      alignCluster(ids, isSemanticKey ? "semantic" : "entity");
    }
  }

  normalizeGroupOrder(previewGroups);
}

function normalizeGroupOrder(previewGroups) {
  const singletonIds = [];
  for (let i = previewGroups.length - 1; i >= 0; i--) {
    const g = previewGroups[i];
    if (!g.tabIds.length) {
      previewGroups.splice(i, 1);
      continue;
    }
    if (g.title !== "待整理" && (g.tabIds.length < 2 || (g.tabIds.length <= 2 && isBadGroupTitle(g.title)))) {
      singletonIds.push(...g.tabIds);
      previewGroups.splice(i, 1);
    }
  }
  if (singletonIds.length) {
    const existingUnsorted = previewGroups.find((g) => g.title === "待整理");
    if (existingUnsorted) existingUnsorted.tabIds.push(...singletonIds);
    else previewGroups.push({ title: "待整理", color: "grey", tabIds: singletonIds });
  }

  previewGroups.sort((a, b) => {
    if (a.title === "待整理") return 1;
    if (b.title === "待整理") return -1;
    return b.tabIds.length - a.tabIds.length;
  });
}

function getTabWorkPriority(realUrl, host, path) {
  const lower = `${host}${path}`.toLowerCase();
  if (/^(\/login|\/signin|\/oauth|\/auth)/.test(path.toLowerCase())) return 3;
  if (
    realUrl.startsWith("file://") ||
    host === "127.0.0.1" ||
    host === "localhost" ||
    /(mp\.weixin\.qq\.com|xiumi\.us|flow\.google\.com|aistudio\.google\.com|dash\.cloudflare\.com)/.test(host)
  ) {
    return 0;
  }
  if (/(notion\.com|notion\.so|docs\.|\/docs\/|\/dashboard)/.test(lower)) return 1;
  if (host === "github.com" || host === "gist.github.com") return 2;
  return 1;
}

function sortTabIdsByHostAndTitle(ids, tabById) {
  const meta = new Map();
  const hostCount = new Map();
  for (const id of ids) {
    const tab = tabById.get(id);
    const realUrl = extractRealUrl(tab?.url || "");
    let host = "";
    let path = "";
    let repo = "";
    try {
      const u = new URL(realUrl);
      host = u.protocol === "file:" ? "local" : u.hostname.replace(/^www\./, "").toLowerCase();
      path = u.pathname || "";
      if (host === "github.com") {
        repo = path.split("/").filter(Boolean).slice(0, 2).join("/").toLowerCase();
      }
    } catch {}
    const title = cleanTitle(tab?.title || "");
    const priority = getTabWorkPriority(realUrl, host, path);
    meta.set(id, { host, repo, title, priority });
    hostCount.set(host, (hostCount.get(host) || 0) + 1);
  }
  return [...ids].sort((a, b) => {
    const ma = meta.get(a);
    const mb = meta.get(b);
    if (ma.priority !== mb.priority) return ma.priority - mb.priority;
    const ga = (hostCount.get(ma.host) || 0) >= 2 ? 0 : 1;
    const gb = (hostCount.get(mb.host) || 0) >= 2 ? 0 : 1;
    if (ga !== gb) return ga - gb;
    const h = ma.host.localeCompare(mb.host, "en");
    if (h !== 0) return h;
    if (ma.repo || mb.repo) {
      const r = ma.repo.localeCompare(mb.repo, "en");
      if (r !== 0) return r;
    }
    return ma.title.localeCompare(mb.title, "zh-CN");
  });
}

async function applyPendingPlan({ planId, groups, windowId, autoCollapse, keepExisting, autoTriggered = false }) {
  const lockKey = planId || `manual_${Date.now()}`;
  if (applyingPlanId && (planId ? applyingPlanId === planId : true)) return;
  applyingPlanId = lockKey;
  clearAutoApplyTimers();
  try {
    const allTabs = await chrome.tabs.query({ windowId });
    const tabById = new Map(allTabs.map((t) => [t.id, t]));
    const activeTab = allTabs.find((t) => t.active);
    const validIds = new Set(allTabs.filter((t) => !t.pinned).map((t) => t.id));
    const targetIds = new Set();
    for (const g of groups || []) {
      for (const id of g.tabIds || []) if (validIds.has(id)) targetIds.add(id);
    }
    const targetTabs = allTabs.filter((t) => targetIds.has(t.id));
    if (!targetTabs.length) {
      await chrome.storage.local.remove(["pendingPlan", "autoApplyState"]);
      await setStatus("idle", "没有可应用的分组。", { jobStartedAt: 0 });
      return;
    }

    await saveSnapshot(windowId, targetTabs);

    const existingGroupByTitle = new Map();
    if (keepExisting) {
      const existingGroups = await chrome.tabGroups.query({ windowId });
      for (const eg of existingGroups) {
        const key = String(eg.title || "").trim();
        if (key && !existingGroupByTitle.has(key)) existingGroupByTitle.set(key, eg.id);
      }
    }

    const used = new Set();
    const summary = [];
    const orderedGroupIds = [];
    let activeGroupId = null;
    for (const g of groups || []) {
      const title = String(g.title || "").trim().slice(0, 20) || "待整理";
      const color = COLORS.includes(g.color) ? g.color : "grey";
      const rawIds = (g.tabIds || []).filter((id) => validIds.has(id) && !used.has(id));
      if (!rawIds.length) continue;
      const ids = sortTabIdsByHostAndTitle(rawIds, tabById);
      ids.forEach((id) => used.add(id));
      const existingGroupId = keepExisting ? existingGroupByTitle.get(title) : undefined;
      if (existingGroupId !== undefined) {
        await chrome.tabs.group({ groupId: existingGroupId, tabIds: ids });
        summary.push(`- ${title}（+${ids.length}）`);
        continue;
      }
      const hasActive = Boolean(activeTab && ids.includes(activeTab.id));
      const groupId = await chrome.tabs.group({ tabIds: ids, createProperties: { windowId } });
      await chrome.tabGroups.update(groupId, {
        title,
        color,
        collapsed: autoCollapse ? !hasActive : false,
      });
      const groupTabs = await chrome.tabs.query({ groupId });
      const startIndex = Math.min(...groupTabs.map((t) => t.index));
      await chrome.tabs.move(ids, { windowId, index: startIndex });
      if (hasActive && title !== "待整理") activeGroupId = groupId;
      orderedGroupIds.push(groupId);
      summary.push(`- ${title}（${ids.length}）`);
    }

    // 活跃业务组置最左，其余业务组按页数降序，「待整理」钉死在最右侧
    if (!keepExisting && orderedGroupIds.length > 1) {
      const finalOrder = activeGroupId
        ? [activeGroupId, ...orderedGroupIds.filter((gid) => gid !== activeGroupId)]
        : orderedGroupIds;
      for (const gid of finalOrder) {
        try {
          await chrome.tabGroups.move(gid, { index: -1 });
        } catch {}
      }
    }

    await chrome.storage.local.remove(["pendingPlan", "autoApplyState"]);
    await setStatus(
      "done",
      `${autoTriggered ? "已自动应用" : "已应用"}：处理 ${summary.length} 组，归类 ${used.size} 页。\n${summary.join("\n")}`,
      { jobStartedAt: 0 }
    );
  } catch (err) {
    await setStatus("error", `应用分组失败：${err.message}`, { jobStartedAt: 0 });
  } finally {
    if (applyingPlanId === lockKey) applyingPlanId = null;
  }
}

async function recoverOrphanedState() {
  if (typeof chrome === "undefined" || !chrome.storage?.local) return;
  const s = await chrome.storage.local.get([
    "jobState",
    "jobHeartbeatAt",
    "jobUpdatedAt",
    "jobStartedAt",
    "pendingPlan",
    "autoApplyState",
  ]);
  if (activeController) return;
  if (s.jobState === "running") {
    const lastAlive = Math.max(s.jobHeartbeatAt || 0, s.jobUpdatedAt || 0, s.jobStartedAt || 0);
    if (!lastAlive || Date.now() - lastAlive >= 3000) {
      await setStatus("error", "后台任务因浏览器休眠被中断，请重新点击「AI 扫描预览」。", {
        jobStartedAt: 0,
      });
    }
    return;
  }
  if (
    s.pendingPlan &&
    s.autoApplyState &&
    !s.autoApplyState.paused &&
    s.autoApplyState.planId === s.pendingPlan.planId &&
    s.autoApplyState.deadline > 0
  ) {
    if (Date.now() >= s.autoApplyState.deadline - 500) {
      await triggerAutoApply(s.pendingPlan.planId, { fromAlarm: true });
    } else {
      await scheduleAutoApply(s.pendingPlan, s.autoApplyState.deadline);
    }
  }
}

if (typeof chrome !== "undefined" && chrome.alarms?.onAlarm) {
  chrome.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm?.name !== AUTO_APPLY_ALARM_NAME) return;
    const { pendingPlan, autoApplyState } = await chrome.storage.local.get(["pendingPlan", "autoApplyState"]);
    if (!pendingPlan || !autoApplyState || autoApplyState.paused) return;
    if (autoApplyState.planId !== pendingPlan.planId) return;
    await triggerAutoApply(pendingPlan.planId, { fromAlarm: true });
  });
}

function canInjectFloatingHost(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== "http:" && u.protocol !== "https:") return false;
    const host = u.hostname.toLowerCase();
    if (
      host === "chromewebstore.google.com" ||
      (host === "chrome.google.com" && u.pathname.startsWith("/webstore")) ||
      (host === "microsoftedge.microsoft.com" && u.pathname.startsWith("/addons")) ||
      host === "addons.mozilla.org"
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function syncActionPopupForTab(tabId, rawUrl) {
  if (!tabId || typeof chrome === "undefined" || !chrome.action?.setPopup) return;
  const popup = canInjectFloatingHost(rawUrl) ? "" : "popup.html";
  try {
    await chrome.action.setPopup({ tabId, popup });
  } catch {}
}

async function syncAllTabsActionPopup() {
  if (typeof chrome === "undefined" || !chrome.tabs?.query) return;
  try {
    const tabs = await chrome.tabs.query({});
    await Promise.all(tabs.map((t) => syncActionPopupForTab(t.id, t.url)));
  } catch {}
}

async function openFallbackPopup(tab) {
  if (typeof chrome === "undefined") return;
  if (tab?.id && chrome.action?.setPopup) {
    try {
      await chrome.action.setPopup({ tabId: tab.id, popup: "popup.html" });
    } catch {}
  }
  if (chrome.action?.openPopup) {
    try {
      await chrome.action.openPopup(tab?.windowId ? { windowId: tab.windowId } : undefined);
      return;
    } catch {}
  }
  if (chrome.windows?.create) {
    try {
      await chrome.windows.create({
        url: chrome.runtime.getURL("popup.html"),
        type: "popup",
        width: 396,
        height: 640,
        focused: true,
      });
    } catch {}
  }
}

async function handleActionClick(tab) {
  if (actionUiState.mode === "done" || actionUiState.mode === "error") {
    setActionUiMode("idle", { progress: 0, deadline: 0, message: "" });
  }
  if (!tab?.id || !canInjectFloatingHost(tab.url)) {
    await openFallbackPopup(tab);
    return;
  }
  try {
    const res = await chrome.tabs.sendMessage(tab.id, { type: "EGO_TOGGLE_FLOATING" });
    if (res?.ok) return;
  } catch {}
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["floating_host.js"],
    });
  } catch {
    await openFallbackPopup(tab);
  }
}

if (typeof chrome !== "undefined" && chrome.action?.onClicked) {
  chrome.action.onClicked.addListener((tab) => {
    handleActionClick(tab);
  });
}

if (typeof chrome !== "undefined" && chrome.tabs?.onUpdated) {
  chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if ("url" in changeInfo || changeInfo.status === "loading") {
      syncActionPopupForTab(tabId, changeInfo.url ?? tab?.url);
    }
  });
}

if (typeof chrome !== "undefined" && chrome.tabs?.onActivated) {
  chrome.tabs.onActivated.addListener(async ({ tabId }) => {
    try {
      const tab = await chrome.tabs.get(tabId);
      await syncActionPopupForTab(tabId, tab?.url);
      if (actionUiState.mode === "running" || actionUiState.mode === "countdown" || actionUiState.mode === "paused") {
        await ensurePillOnTab(tabId, tab?.url);
      }
    } catch {}
  });
}

if (typeof chrome !== "undefined" && chrome.storage?.onChanged) {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.themePalette) {
      actionUiState.palette = normalizeActionPalette(changes.themePalette.newValue);
      flushActionVisualFrame();
    }
    if (changes.soundMode) {
      soundModeSetting = normalizeSoundMode(changes.soundMode.newValue);
    }
  });
}

if (typeof chrome !== "undefined" && chrome.runtime?.onInstalled) {
  chrome.runtime.onInstalled.addListener(() => {
    syncAllTabsActionPopup();
    syncActionUiFromStorage();
  });
}

if (typeof chrome !== "undefined" && chrome.runtime?.onStartup) {
  chrome.runtime.onStartup.addListener(() => {
    syncAllTabsActionPopup();
    syncActionUiFromStorage();
  });
}

if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.onMessage) {
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type === "START_GROUPING" || msg?.type === "SCAN_PREVIEW") {
      scanAndPreview(msg.payload);
      sendResponse({ ok: true });
    } else if (msg?.type === "APPLY_PLAN") {
      applyPendingPlan(msg.payload);
      sendResponse({ ok: true });
    } else if (msg?.type === "PAUSE_AUTO_APPLY") {
      pauseAutoApply(msg.payload?.planId, msg.payload?.reason);
      sendResponse({ ok: true });
    } else if (msg?.type === "DISCARD_PLAN") {
      clearAutoApplyTimers();
      chrome.storage.local.remove(["pendingPlan", "autoApplyState"]);
      setStatus("idle", "已丢弃预览方案。", { jobStartedAt: 0 });
      sendResponse({ ok: true });
    } else if (msg?.type === "CANCEL_GROUPING") {
      currentRunId++;
      clearAutoApplyTimers();
      stopKeepAlive();
      if (activeController) {
        activeController.abort("cancelled");
        activeController = null;
      }
      chrome.storage.local.remove("autoApplyState");
      setStatus("idle", "已取消 / 状态已重置。", { jobStartedAt: 0 });
      sendResponse({ ok: true });
    } else if (msg?.type === "PING_RECOVERY") {
      recoverOrphanedState().catch(() => {});
      sendResponse({ ok: true });
    } else if (msg?.type === "UNDO_GROUPING") {
      clearAutoApplyTimers();
      chrome.storage.local.remove("autoApplyState");
      undoLastGrouping();
      sendResponse({ ok: true });
    }
  });
  recoverOrphanedState().catch(() => {});
  syncAllTabsActionPopup().catch(() => {});
  syncActionUiFromStorage().catch(() => {});
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    extractRealUrl,
    cleanTitle,
    buildTabItem,
    annotateSharedEntities,
    buildMixedBatches,
    isBadGroupTitle,
    formatTabLine,
    reconcilePreviewGroups,
    normalizeGroupOrder,
    sortTabIdsByHostAndTitle,
    evaluateAutoApplyGuard,
    computeRequestTimeoutMs,
    parseSingleShotSplitGroups,
    stripDominantEntities,
    fallbackLocalSplit,
    callLLM,
    canInjectFloatingHost,
    ACTION_THEMES,
    computeSyncedRunningPct,
    computeActionBadgeAndTitle,
    normalizeSoundMode,
    computeCountdownCueDelays,
  };
}
