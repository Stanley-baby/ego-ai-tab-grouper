const assert = require("assert");
const path = require("path");
const g = require(path.join(__dirname, "../background.js"));

// 1. 禁词拦截与白名单放行测试
const badTitles = [
  "工具应用",
  "在线工具集",
  "MCP工具集",
  "开源项目",
  "搜索引擎与平台",
  "工具集",
  "代码库工具",
  "代码库资源",
  "云服务与API",
  "设计工具",
  "个人主页",
  "实用工具",
  "网络工具",
  "AI工具",
  "Google生态",
  "GitHub项目",
  "Notion文档",
];
for (const t of badTitles) {
  assert.strictEqual(g.isBadGroupTitle(t), true, `应拦截万金油/平台组名: ${t}`);
}

const goodTitles = [
  "公众号排版",
  "公众号与SVG",
  "SVG动效",
  "视频下载",
  "视频下载技能",
  "网络与VPS",
  "Antigravity",
  "Agent生态",
  "AI去水印",
  "设计灵感",
  "社媒阅读",
  "待整理",
];
for (const t of goodTitles) {
  assert.strictEqual(g.isBadGroupTitle(t), false, `不应误杀业务组名: ${t}`);
}

// 2. 真实 99 标签中的跨域名任务链与休眠 URL 测试样本
const wrap = (uri, title) =>
  `chrome-extension://noogafoofpebimajpfpamcfhoaifemoa/suspended.html#ttl=${encodeURIComponent(title)}&pos=0&uri=${uri}`;

const pinnedTabs = [
  {
    id: 100,
    pinned: true,
    title: "Node Subscription Editor · https://sub-a.netnode.test/juhedingyue",
    url: wrap("https://sub-a.netnode.test/juhedingyue", "Node Subscription Editor"),
  },
];

const targetTabs = [
  { id: 1, title: "AcmeStudio NEOFIT 公众号长图三版盲选", url: wrap("http://127.0.0.1:4800/a/art_1", "AcmeStudio NEOFIT 公众号长图三版盲选") },
  { id: 2, title: "AcmeStudio x Reverie Edge Editorial", url: wrap("http://127.0.0.1:4800/a/art_2", "AcmeStudio x Reverie Edge Editorial") },
  { id: 3, title: "新照片融合｜三版视觉方案", url: "file:///workspace/AcmeStudio-%E5%85%AC%E4%BC%97%E5%8F%B7%E9%A1%B9%E7%9B%AE/07-%E6%96%87%E7%AB%A0%E5%88%B6%E4%BD%9C/%E4%B8%89%E6%96%B9%E6%A1%88%E5%AF%B9%E6%AF%94.html" },
  { id: 4, title: "AcmeStudio | Store", url: wrap("https://acmestudio.store/product/69fecf07?color=Dark+Blue", "AcmeStudio | Store") },
  { id: 5, title: "media-downloader-skill/README.md at main · devdl/media-downloader-skill", url: wrap("https://github.com/devdl/media-downloader-skill/blob/main/README.md", "README") },
  { id: 6, title: "media-downloader-skill/references/bugpk/API_REFERENCE.md at main · devdl/media-downloader-skill", url: wrap("https://github.com/devdl/media-downloader-skill/blob/main/references/bugpk/API_REFERENCE.md", "API_REFERENCE") },
  { id: 7, title: "首页 - BugPk-Api", url: wrap("https://api.bugpk.cn/", "首页 - BugPk-Api") },
  { id: 8, title: "首页 - BugPk-Api", url: wrap("https://api-new.mirrorhost.test/", "首页 - BugPk-Api") },
  { id: 9, title: "sub-b.netnode.test/juhedingyue.", url: wrap("https://sub-b.netnode.test/juhedingyue.", "sub-b") },
  { id: 10, title: "frosty-frost-juhedingyue | Workers 和 Pages | Cloudflare", url: wrap("https://dash.cloudflare.com/000/workers/services/view/frosty-frost-juhedingyue/production/settings", "cf") },
  { id: 11, title: "Karing 代理配置指南 | Karing - Clash compatible & Powerful proxy utility", url: wrap("https://karing.app/blog/case/setup", "karing") },
  { id: 12, title: "账单编号 #100001 - 丽萨主机,lisahost, 美国CN2 VPS云主机, 美国CERA服务器, 跨境电商VPS", url: wrap("https://lisahost.com/viewinvoice.php?id=100001", "lisahost") },
  { id: 13, title: "ITDOG - 在线ping_在线tcping_网站测速", url: wrap("https://www.itdog.cn/", "itdog") },
  { id: 14, title: "tcp 198.51.100.42:40277 | ping.pe", url: wrap("https://tcp.ping.pe/198.51.100.42:40277", "ping.pe") },
  { id: 15, title: "ArgoSBX一键SSH命令生成器", url: wrap("https://netops.github.io/argosbx/", "argosbx") },
  { id: 16, title: "VPN | Notion", url: wrap("https://app.notion.com/p/demo/VPN-000001", "VPN | Notion") },
  { id: 17, title: "openbridge/codex-cu-bridge: 零依赖 macOS CLI & MCP 桥接工具", url: wrap("https://github.com/openbridge/codex-cu-bridge", "codex-cu-bridge") },
  { id: 18, title: "docklabs/geminidock: GeminiDock CLI 与 MCP 子代理", url: wrap("https://github.com/docklabs/geminidock", "geminidock") },
  { id: 19, title: "(1) Home / X", url: wrap("https://x.com/home", "(1) Home / X") },
];

const pinnedCompact = pinnedTabs.map((t) => ({ ...g.buildTabItem(t), _pinned: true }));
const compact = targetTabs.map(g.buildTabItem);
const { sharedEntities, hintText } = g.annotateSharedEntities(compact, pinnedCompact);
const entNames = sharedEntities.map((x) => x.entity);

// 验证自动发现了核心跨域名实体
assert(entNames.includes("acmestudio"), `应自动发现 acmestudio 跨域名实体，实际: ${entNames.join(",")}`);
assert(entNames.includes("bugpk"), `应自动发现 bugpk 跨域名实体，实际: ${entNames.join(",")}`);
assert(entNames.includes("juhedingyue"), `应结合 pinned 自动发现 juhedingyue 实体，实际: ${entNames.join(",")}`);

// 验证本地文件路径保留项目名，且 SEO 标题被压短
const localItem = compact.find((c) => c.id === 3);
assert(localItem.p.includes("AcmeStudio-公众号项目"), `本地路径应保留项目名，实际: ${localItem.p}`);
const lisaItem = compact.find((c) => c.id === 12);
assert(lisaItem.t.length < 40, `SEO 标题应被截断清洗，实际: ${lisaItem.t}`);

// 验证网络代理/VPS 自动打标
for (const netId of [9, 10, 11, 12, 13, 14, 15, 16]) {
  assert.strictEqual(compact.find((c) => c.id === netId).net, 1, `标签 ${netId} 应标记 net=1`);
}
assert.strictEqual(compact.find((c) => c.id === 17).net, undefined, "codex-cu-bridge 不应误标 net=1");

// 验证 buildMixedBatches 把同实体跨域名页放进同一批（batchSize=8 测试极端分批）
const batches = g.buildMixedBatches(compact, 8);
const batchOf = (id) => batches.findIndex((b) => b.some((x) => x.id === id));
assert.strictEqual(batchOf(6), batchOf(7), "bugpk API_REFERENCE 与 api.bugpk.cn 应进入同一批");
assert.strictEqual(batchOf(1), batchOf(4), "AcmeStudio 本地预览与 AcmeStudio Store 应进入同一批");

// 3. 模拟 V2 翻车输出，验证 reconcilePreviewGroups 确定性纠偏
const compactById = new Map(compact.map((c) => [c.id, c]));
const simulatedV2Broken = [
  { title: "待整理", color: "grey", tabIds: [3, 4, 9, 12, 13, 14, 16, 19] },
  { title: "公众号排版", color: "green", tabIds: [1, 2] },
  { title: "视频下载技能", color: "cyan", tabIds: [5, 6] },
  { title: "AI代理技能", color: "blue", tabIds: [11, 15, 17, 18] }, // karing(11) 和 argosbx(15) 被误分进 AI 代理
  { title: "在线工具集", color: "orange", tabIds: [7, 8, 10] }, // BugPk(7,8) 和 Cloudflare juhedingyue(10) 跑偏
];

g.reconcilePreviewGroups(simulatedV2Broken, compactById);

const groupOf = (id) => simulatedV2Broken.find((grp) => grp.tabIds.includes(id))?.title;
assert.strictEqual(groupOf(3), "公众号排版", "AcmeStudio 本地项目应被拉齐到公众号排版");
assert.strictEqual(groupOf(4), "公众号排版", "AcmeStudio Store 应被拉齐到公众号排版");
assert.strictEqual(groupOf(7), "视频下载技能", "api.bugpk.cn 应通过 bugpk 实体拉齐到视频下载技能");
assert.strictEqual(groupOf(8), "视频下载技能", "api-new.ifphp.com(BugPk-Api) 应拉齐到视频下载技能");
assert.strictEqual(groupOf(11), "网络与VPS", "karing 不应留在 AI代理技能，应自动收敛进 网络与VPS");
assert.strictEqual(groupOf(12), "网络与VPS", "lisahost 应收敛进 网络与VPS");
assert.strictEqual(groupOf(13), "网络与VPS", "itdog 应收敛进 网络与VPS");
assert.strictEqual(groupOf(14), "网络与VPS", "ping.pe 应收敛进 网络与VPS");
assert.strictEqual(groupOf(15), "网络与VPS", "argosbx 不应留在 AI代理技能，应收敛进 网络与VPS");
assert.strictEqual(groupOf(16), "网络与VPS", "VPN|Notion 应收敛进 网络与VPS");
assert.strictEqual(groupOf(17), "AI代理技能", "codex-cu-bridge 应保留在 AI代理技能");
assert.strictEqual(simulatedV2Broken[simulatedV2Broken.length - 1].title, "待整理", "待整理必须固定在最后一位");

console.log("ALL ASSERTIONS PASSED!");
console.log("Detected entity hints:\n" + hintText);
console.log("Reconciled groups:", simulatedV2Broken.map((x) => `${x.title}(${x.tabIds.length})`).join(" | "));

// 4. 真实 99 标签快照全量回归验证
const fs = require("fs");
const realSnapshotPath = path.join(__dirname, "space2_tabs_now.json");
if (fs.existsSync(realSnapshotPath)) {
  const raw99 = JSON.parse(fs.readFileSync(realSnapshotPath, "utf8"));
  const p99 = raw99.slice(0, 1).map((t, i) => ({ ...g.buildTabItem({ ...t, id: i + 1 }), _pinned: true }));
  const t99 = raw99.slice(1).filter((t) => !String(t.url).startsWith("chrome://")).map((t, i) => g.buildTabItem({ ...t, id: i + 2 }));
  const { sharedEntities: se99, hintText: ht99 } = g.annotateSharedEntities(t99, p99);
  const names99 = se99.map((x) => x.entity);

  assert(names99.includes("antigravity"), "99页应识别 antigravity");
  assert(names99.includes("watermark"), "99页应识别 watermark 跨站实体");
  assert(names99.includes("wechat_pub"), "99页应识别 wechat_pub 跨站实体");
  assert(!names99.includes("faak"), "公共子域噪音 faak 不应作为跨站实体");

  // 验证 O站破甲帖被 antigravity 语义规则连上
  const oPost = t99.find((x) => x.h === "openorigin.link");
  assert(oPost && (oPost._ents || []).includes("antigravity"), "O站破甲帖应关联到 antigravity");

  // 验证 Cloudflare 标题不再被 | 截坏
  const cfTab = t99.find((x) => x.h === "dash.cloudflare.com");
  assert(cfTab && cfTab.t.includes("Cloudflare"), `Cloudflare 标题应保留完整语义，实际: ${cfTab?.t}`);

  // 验证均衡分批无孤儿小批
  const b99 = g.buildMixedBatches(t99, 28);
  assert(b99.every((b) => b.length >= 12), `不应出现孤儿小批，实际批大小: ${b99.map((b) => b.length).join(",")}`);

  // 验证去水印 3 页从 SVG 排版/待整理中被纠偏收拢
  const wmTabs = t99.filter((x) => x.wm);
  assert.strictEqual(wmTabs.length, 3, `应识别 3 个 AI 去水印页，实际: ${wmTabs.length}`);
  const wmMap = new Map(t99.map((c) => [c.id, c]));
  const simWmGroups = [
    { title: "SVG排版", color: "blue", tabIds: [wmTabs[0].id] },
    { title: "AI代理技能", color: "orange", tabIds: [wmTabs[1].id] },
    { title: "待整理", color: "grey", tabIds: [wmTabs[2].id] },
  ];
  g.reconcilePreviewGroups(simWmGroups, wmMap);
  const wmGroup = simWmGroups.find((grp) => grp.title === "AI去水印");
  assert(wmGroup && wmGroup.tabIds.length === 3, `AI 去水印 3 页应收拢为独立组，实际: ${JSON.stringify(simWmGroups)}`);
  console.log("99-TAB REAL SNAPSHOT REGRESSION PASSED!");
  console.log("99-tab batch sizes:", b99.map((b) => b.length).join(", "));
  console.log("99-tab entities:\n" + ht99);
}

assert.strictEqual(g.canInjectFloatingHost("https://github.com/openai"), true);
assert.strictEqual(g.canInjectFloatingHost("http://127.0.0.1:4800/a/test"), true);
assert.strictEqual(g.canInjectFloatingHost("chrome://extensions/"), false);
assert.strictEqual(g.canInjectFloatingHost("chrome://newtab/"), false);
assert.strictEqual(g.canInjectFloatingHost("about:blank"), false);
assert.strictEqual(g.canInjectFloatingHost("file:///workspace/demo.html"), false);
assert.strictEqual(g.canInjectFloatingHost("https://chromewebstore.google.com/detail/xyz"), false);
assert.strictEqual(g.canInjectFloatingHost("https://chrome.google.com/webstore/detail/xyz"), false);
console.log("FLOATING HOST ROUTING ASSERTIONS PASSED!");

// 动态工具栏图标与角标状态机断言
assert.strictEqual(Object.keys(g.ACTION_THEMES).length, 4, "Must support all 4 themes");
const nowTs = 1700000000000;
const idleMeta = g.computeActionBadgeAndTitle({ mode: "idle", palette: "botanical" }, nowTs);
assert.strictEqual(idleMeta.badgeText, "");

const runMeta = g.computeActionBadgeAndTitle({
  mode: "running",
  palette: "glass",
  progress: 52,
  startedAt: nowTs - 4000,
  message: "[3/3] 已完成 2/4 批归类...",
}, nowTs);
assert.ok(/^\d+%$/.test(runMeta.badgeText), `Expected percent badge, got ${runMeta.badgeText}`);
assert.strictEqual(runMeta.badgeColor, g.ACTION_THEMES.glass.badge);
assert.ok(runMeta.title.includes("AI 扫描中"));

const cdNormal = g.computeActionBadgeAndTitle({
  mode: "countdown",
  palette: "botanical",
  deadline: nowTs + 7500,
}, nowTs);
assert.strictEqual(cdNormal.badgeText, "8s");
assert.strictEqual(cdNormal.isUrgent, false);

const cdUrgent = g.computeActionBadgeAndTitle({
  mode: "countdown",
  palette: "botanical",
  deadline: nowTs + 2400,
}, nowTs);
assert.strictEqual(cdUrgent.badgeText, "3s");
assert.strictEqual(cdUrgent.isUrgent, true);
assert.strictEqual(cdUrgent.badgeColor, "#dc2626");

const pausedMeta = g.computeActionBadgeAndTitle({ mode: "paused", palette: "retro", message: "用户手动暂停" }, nowTs);
assert.strictEqual(pausedMeta.badgeText, "||");

const doneMeta = g.computeActionBadgeAndTitle({ mode: "done", palette: "nothing", message: "已应用 5 组" }, nowTs);
assert.strictEqual(doneMeta.badgeText, "OK");

const errMeta = g.computeActionBadgeAndTitle({ mode: "error", palette: "nothing", message: "超时" }, nowTs);
assert.strictEqual(errMeta.badgeText, "!");
console.log("ACTION ICON & BADGE ASSERTIONS PASSED!");

// 主题联动微声引擎 & 后台倒计时最后3秒排程断言
const sound = require(path.join(__dirname, "../sound_engine.js"));
assert.strictEqual(sound.normalizeSoundMode(undefined), "soft", "默认音效档位应为柔和(soft)");
assert.strictEqual(sound.normalizeSoundMode("off"), "off");
assert.strictEqual(sound.normalizeSoundMode("crisp"), "crisp");
assert.strictEqual(sound.normalizeSoundMode("invalid"), "soft");
assert.strictEqual(g.normalizeSoundMode(undefined), "soft");
assert.strictEqual(g.normalizeSoundMode("off"), "off");
assert.strictEqual(g.normalizeSoundMode("crisp"), "crisp");
assert.strictEqual(Object.keys(sound.PALETTE_PROFILES).length, 4, "应包含4套主题声学人格");
assert.strictEqual(sound.play("apply_done", { palette: "botanical", mode: "off" }), false, "关闭档位应完全静音");

// 验证柔和与清脆声学塑形参数显著区分 + 泛音经由 overAmp 正确接入滤波器
assert.ok(sound.MODE_SHAPING.soft.filterMul < sound.MODE_SHAPING.crisp.filterMul * 0.5, "柔和截止频率应明显低于清脆");
assert.ok(sound.MODE_SHAPING.soft.attackMul > sound.MODE_SHAPING.crisp.attackMul * 3, "柔和起音应明显慢于清脆");
assert.ok(sound.MODE_SHAPING.soft.decayMul > sound.MODE_SHAPING.crisp.decayMul * 1.8, "柔和衰减应明显长于清脆");
assert.strictEqual(sound.MODE_SHAPING.soft.transientMul, 0, "柔和模式应零点击瞬态");
assert.ok(sound.MODE_SHAPING.crisp.transientMul >= 2, "清脆模式应有明显机械瞬态");
{
  const connections = [];
  const makeParam = () => ({ setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  let nodeId = 0;
  const makeNode = (kind) => ({
    _id: `${kind}#${++nodeId}`,
    _kind: kind,
    frequency: makeParam(),
    Q: makeParam(),
    gain: makeParam(),
    connect(dst) {
      connections.push([this._kind, dst?._kind || "dest"]);
    },
    disconnect() {},
    start() {},
    stop() {},
  });
  globalThis.AudioContext = function MockAudioContext() {
    this.state = "running";
    this.currentTime = 1;
    this.sampleRate = 48000;
    this.destination = { _kind: "destination" };
    this.createOscillator = () => makeNode("osc");
    this.createGain = () => makeNode("gain");
    this.createBiquadFilter = () => makeNode("filter");
    this.createBufferSource = () => makeNode("buf");
    this.createBuffer = (_ch, len) => ({ sampleRate: 48000, getChannelData: () => new Float32Array(len) });
  };
  assert.strictEqual(sound.play("preview_sample", { palette: "botanical", mode: "crisp" }), true);
  // overOsc 必须先连 overAmp(gain) 再连 filter，不得直接旁路
  assert.ok(
    connections.some(([a, b]) => a === "osc" && b === "gain") &&
      connections.some(([a, b]) => a === "gain" && b === "filter"),
    `泛音振荡器必须经由 overAmp 接入滤波器，实际连接: ${JSON.stringify(connections)}`
  );
  delete globalThis.AudioContext;
}

// 验证阶段内进度同步算法（新阶段不会因总耗时瞬间跳顶）
const pStageStart = g.computeSyncedRunningPct(
  { progress: 45, progressCap: 54, startedAt: nowTs - 30000, stageStartedAt: nowTs },
  nowTs
);
const pStageMid = g.computeSyncedRunningPct(
  { progress: 45, progressCap: 54, startedAt: nowTs - 35000, stageStartedAt: nowTs - 5000 },
  nowTs
);
const pStageLate = g.computeSyncedRunningPct(
  { progress: 45, progressCap: 54, startedAt: nowTs - 90000, stageStartedAt: nowTs - 60000 },
  nowTs
);
assert.strictEqual(pStageStart, 45, "刚进入新阶段应从起点开始而非直接跳顶");
assert.ok(pStageMid > 45 && pStageMid < 54, `阶段进行中应平滑推进，实际: ${pStageMid}`);
assert.ok(pStageLate <= 54 && pStageLate >= 53, `阶段后期应渐近上限不越界，实际: ${pStageLate}`);

const fullCues = g.computeCountdownCueDelays(nowTs + 10000, nowTs);
assert.deepStrictEqual(fullCues, [
  { step: 3, delayMs: 7000 },
  { step: 2, delayMs: 8000 },
  { step: 1, delayMs: 9000 },
]);
const partialCues = g.computeCountdownCueDelays(nowTs + 2400, nowTs);
assert.deepStrictEqual(partialCues, [
  { step: 2, delayMs: 400 },
  { step: 1, delayMs: 1400 },
]);
const expiredCues = g.computeCountdownCueDelays(nowTs + 500, nowTs);
assert.deepStrictEqual(expiredCues, []);
console.log("SOUND ENGINE & COUNTDOWN CUE ASSERTIONS PASSED!");
