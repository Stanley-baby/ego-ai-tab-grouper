<p align="center">
  <img src="./assets/readme/hero.png" width="100%" alt="ego-ai-tab-grouper — Chrome MV3 AI 标签页自动分组扩展主界面与 10 秒粒子倒计时预览">
</p>

<p align="center">
  <strong>接入任意 OpenAI 兼容 API，按真实任务语义整理当前窗口标签页。</strong><br>
  零构建 Chrome MV3 扩展 · 跨域名实体聚类 · 10 秒可暂停预览与一键撤销 · 4 套主题动效与主题联动 WebAudio 音效
</p>

<p align="center">
  <a href="#实机交互与动效">实机动效</a> ·
  <a href="#4-套主题库与可定制动效">主题与动效</a> ·
  <a href="#后台可见进度悬浮胶囊与动态图标">胶囊与图标</a> ·
  <a href="#分组机制">分组机制</a> ·
  <a href="#快速开始">快速开始</a> ·
  <a href="#权限与隐私边界">权限与隐私</a>
</p>

---

## 实机交互与动效

点击「AI 扫描预览」后，扩展会在后台分析当前窗口标签页并展示实时扫描动效；方案就绪后进入 **10 秒可暂停倒计时预览**（任意编辑、展开或点击暂停即冻结），支持确认落盘或一键撤销恢复原状。

<p align="center">
  <img src="./assets/readme/demo-motion.gif" width="100%" alt="ego-ai-tab-grouper 实机交互动效：左侧展示暖雾橄榄点阵与极客点阵频谱扫描，右侧展示分组预览与粒子 5A 实时消散倒计时">
</p>

---

## 4 套主题库与可定制动效

点击面板顶部调色盘即可实时切换主题、明暗模式、扫描动效、倒计时样式与音效档位，设置持久化到 `chrome.storage.local` 并跨标签页同步。

<p align="center">
  <img src="./assets/readme/themes-showcase.png" width="100%" alt="ego-ai-tab-grouper 四套视觉主题实机截图：暖雾橄榄、极简玻璃、极客点阵、焦橙仪表">
</p>

| 视觉主题 | 默认扫描动效 | WebAudio 声学人格 | 适用氛围 |
| --- | --- | --- | --- |
| **暖雾橄榄 (`botanical`)** | 点阵 (`matrix`) | 温润木质马林巴 | 日常轻量、浅深色皆柔和 |
| **极简玻璃 (`glass`)** | 冰蓝流光 (`beam`) | 清透水晶双泛音 | 通透现代、低干扰 |
| **极客点阵 (`nothing`)** | 红黑频谱 (`telemetry`) | 短促机械微点滴 | 高对比工业仪表感 |
| **焦橙仪表 (`retro`)** | 模拟噪点 (`fizz`) | 复古物理拨钮阻尼 | 暖色调复古仪器风格 |

除主题外，面板还内置独立组合项：
- **5 种倒计时动效**：默认平滑泄压条、`像素 A`（独立 20×2 引信条）、`像素 B`（按钮内 24×3 像素矩阵 + 秒数刻度）、`粒子 C`（柔和边缘消散）、`粒子 5A`（60fps HiDPI Canvas 星尘溢散，最后 3 秒切警示红）。
- **3 档主题音效（默认柔和开启）**：`关闭` / `柔和`（纯正弦暖滤波、零瞬态咔哒）/ `清脆`（高通透谐波 + 机械微动瞬态），通过 MV3 Offscreen Document 在后台跨标签页稳定提示扫描就绪、最后 3 秒与完成状态。

---

## 后台可见进度：悬浮胶囊与动态图标

当窗口有几十上百个标签页、AI 需要等待数秒时，按 `Esc` 或点击页面空白处收起面板，任务会继续在后台运行，并通过两处原生反馈保持可见：

<p align="center">
  <img src="./assets/readme/floating-and-icons.png" width="100%" alt="网页右上角 Shadow DOM 悬浮毛玻璃进度胶囊与 4 主题 × 6 状态 OffscreenCanvas 动态工具栏图标矩阵">
</p>

- **Shadow DOM 悬浮胶囊（[floating_host.js](./floating_host.js)）**：收起面板后自动浮于网页角落显示实时进度与倒计时，支持**自由拖拽、松手自动吸附左右边缘、位置持久化**与**一键暂停**；采用单实例低频刷新与脏值缓存，切回后台自动停表，不阻塞宿主网页。
- **动态工具栏图标与角标（[background.js](./background.js)）**：在 Service Worker 中通过 `OffscreenCanvas` 按当前主题实时绘制 6 种状态（静默 / 扫描旋转弧 + 百分比 / 倒计时圆环 + 剩余秒数 / 最后 3 秒警示红 / 暂停虚线环 / 完成与异常），与面板、胶囊共享同一阶段进度数据源。

---

## 分组机制

不只是把标题丢给大模型——后台通过五步确定性流水线把「按网站乱堆」和「万金油组名」拦在落地之前：

<p align="center">
  <img src="./assets/readme/workflow.svg" width="100%" alt="ego-ai-tab-grouper 五步分组流水线：采集与休眠还原、跨域名实体聚类、并发语义归类、确定性反泛化纠偏、10 秒可暂停预览与一键撤销">
</p>

- **休眠标签页还原**：自动解析 `suspended.html#uri=...` 类休眠扩展的真实 URL，不把休眠页全部误判为同一扩展域名。
- **跨域名共享实体聚类**：自动识别同一项目的本地文件、开发预览、GitHub 仓库、文档与后台页面，优先打包进同一批次，防止跨批割裂。
- **确定性反泛化护栏**：过滤「工具集 / 开源项目 / GitHub / Notion」等空泛或平台名，将同类实体多数投票拉齐，并把「待整理」固定在末尾。
- **快捷工具箱**：除 AI 分组外，面板内置**检测并清理重复页 / 登录残页**、**一键解散分组**、**导出当前窗口分组快照 JSON** 与**一键撤销上次分组**。

---

## 快速开始

本扩展采用纯原生 HTML / CSS / JavaScript，无需 `npm install` 或打包构建：

1. **克隆仓库**

```bash
git clone https://github.com/Stanley-baby/ego-ai-tab-grouper.git
```

2. **加载到 Chrome / Edge / Chromium 浏览器**
   - 地址栏打开 `chrome://extensions`
   - 打开右上角 **开发者模式（Developer mode）**
   - 点击 **加载已解压的扩展程序（Load unpacked）**，选择克隆下来的 `ego-ai-tab-grouper` 文件夹

3. **配置 API 并运行首次分组**
   - 点击工具栏图标，点右上角模型下拉区展开 **API 与模型**
   - 填写任意 OpenAI 兼容接口的 `Base URL`、`API Key` 与 `Model`（自动识别 `r1 / o1 / o3 / qwq / z1 / thinking` 等推理模型并展示思考开关）
   - 点击 **「AI 扫描预览」**，预览分组方案并等待 10 秒自动执行（或手动点击确认）

| 常见兼容服务 | Base URL 示例 | 推荐轻量模型示例 |
| --- | --- | --- |
| 智谱 BigModel | `https://open.bigmodel.cn/api/paas/v4` | `glm-4-flash` |
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` |
| DeepSeek | `https://api.deepseek.com/v1` | `deepseek-chat` |
| 本地 Ollama | `http://127.0.0.1:11434/v1` | 任意已拉取 JSON 能力模型 |

---

## 权限与隐私边界

| 权限 | 用途 |
| --- | --- |
| `tabs` / `tabGroups` | 读取当前窗口标签页标题与 URL、创建/移动/折叠/撤销浏览器原生标签组 |
| `storage` | 本地保存 API 配置、主题外观、悬浮胶囊位置与上次分组快照（用于一键撤销） |
| `alarms` | 为 10 秒自动应用倒计时提供 MV3 Service Worker 休眠兜底唤醒 |
| `scripting` + `<all_urls>` | 在普通网页中注入 18px 真透明圆角悬浮面板与可拖拽进度胶囊 |
| `offscreen` | 在面板关闭或切换标签页后，通过离屏文档播放主题联动 WebAudio 提示音 |

- **数据流向**：仅在你主动点击「AI 扫描预览」时，将当前窗口非固定标签页的精简域名、路径与清洗后标题发送至你自己填写的 `Base URL`；扩展不包含任何第三方分析、埋点或中转服务器。
- **页面限制**：受 Chromium 安全策略限制，`chrome://`、`about:blank`、本地 `file://` 与 Chrome Web Store 页面无法注入页面浮层与胶囊，点击工具栏图标时会自动回退至原生扩展弹窗，后台进度仍可通过工具栏动态图标与角标查看。

---

## 项目结构与测试

```text
ego-ai-tab-grouper/
├── manifest.json          # Chrome MV3 清单与权限配置
├── background.js          # 语义聚类、并发归类、纠偏护栏、OffscreenCanvas 动态图标与后台调度
├── floating_host.js       # 网页内 Shadow DOM 悬浮容器与可拖拽贴边进度胶囊
├── popup.html / .css / .js# 4 主题 UI、5 种倒计时视觉引擎与分组预览交互
├── sound_engine.js        # 零外部音频资源的 WebAudio 主题微声合成器
├── offscreen.html / .js   # MV3 离屏音频宿主
├── icons/                 # 16 / 32 / 48 / 128px 静态品牌图标
└── tests/verify_grouper.js# 规则护栏、实体聚类、悬浮路由、动态图标与音效引擎回归测试
```

本地运行回归测试（需要 Node.js）：

```bash
node tests/verify_grouper.js
```

---

## 开源协议

本项目基于 [MIT License](./LICENSE) 开源。

