# 主流 agent 浏览器层对照表（说明书第 4 步-1）

- 调研日期：2026-12-04。
- 方法：静态阅读源码、官方文档和扩展包，**没有做任何实测**。
- 每个 agent 的详细证据在同目录 `notes-<名字>.md`。下载的源码在 `~/bench/src/<名字>/`，文档快照在 `~/bench/src/docs/`。
- 热度口径：
  - GitHub star 取自 repos.ecosyste.ms API（github.com/api.github.com 返回 403），同步日期 2026-11-27 至 12-01；
  - npm 周下载量取自 api.npmjs.org，统计区间 2026-11-26 至 12-02；
  - 标“二手”的数字来自第三方报道。
- 入选方式：说明书点名的 10 个全部纳入，另外按热度补了 Cursor、GitHub Copilot、Cline 三个。
- 未入选的候选：
  - Roo Code：已归档，2026-05-15 起只读，24.2k star；
  - 智谱 Open-AutoGLM：26.7k star，最后 push 2026-03-06；
  - Manus、Perplexity Comet、豆包、Kimi：没有收集到可比的热度数据，浏览器层也没有查（**未核实**）。

| # | agent | 热度依据（数据日期） | 底层 | 页面表示 | 定位方式 | 来源 |
|---|---|---|---|---|---|---|
| 1 | ChatGPT agent / Atlas | ChatGPT 9 亿 WAU（2026-02，二手 TechCrunch）；agent 与 Atlas 的单独用户数未核实 | 自研：agent 用远程 visual browser（继承 Operator/CUA）；Atlas 基于 Chromium + OWL（Mojo IPC）；2026 年的 ChatGPT 桌面内置浏览器带 Computer Use，开发者模式开放 CDP | **截图**（CUA："screenshots ... raw pixel data"；Atlas："a single image of the screen"，原生 `<select>` 弹层会合成进截图）。text-based browser 的格式未核实 | 虚拟鼠标键盘。坐标点击合理但**未直接核实** | openai.com/index/introducing-chatgpt-agent（2025-07-17）；/index/computer-using-agent（2025-01-23）；/index/building-chatgpt-atlas（2025-10-30）；learn.chatgpt.com/docs/browser.md 第 130–135、250–251 行 |
| 2 | Claude in Chrome | Chrome Web Store 显示 26,000,000 users（2026-12-04 抓取，v1.0.110） | **浏览器扩展（自研）**：内容脚本遍历 DOM，`chrome.debugger` 调 CDP（`Input.dispatchMouseEvent`、`Page.captureScreenshot`） | 扩展自己 DOM 遍历生成的 **“accessibility tree”文本**（`role "name" [ref_N]`），不是 Chromium AX 树；另有截图和 get_page_text | **ref**（`ref_N`）或**视口坐标** | CRX 1.0.110 `assets/accessibility-tree.js`（格式化后第 26–71、210–276、503–557 行）；`ShortcutExecutionService-*.js` |
| 3 | OpenAI Codex | GitHub 136,594 star；npm `@openai/codex` 27,054,326/周 | CLI（开源）**没有内置浏览器**，官方 MCP 示例列了 Playwright MCP 和 chrome-devtools-mcp（并列）。桌面 app 和 Cloud（闭源）有内置浏览器 + Browser/Computer Use，开发者模式开放 CDP，扩展需要 "page debugger" 权限 | 桌面端：文档只写了 "take screenshots, inspect rendered state"，**未核实**。CLI 接 MCP 时取决于所接的 MCP | 桌面端**未核实**；CLI 接 Playwright MCP 用 ref，接 chrome-devtools-mcp 用 uid | codex-rs `features/src/lib.rs` 第 370–423 行（commit 8e5955eb）；learn.chatgpt.com/docs/extend/mcp.md 第 657–658 行；docs/browser.md 第 27–31、130–135、250–251 行 |
| 4 | Claude Code | GitHub 157,787 star；npm 11,973,166/周（主推原生安装器，npm 数偏低） | CLI 本身没有浏览器；官方路径是 **Claude in Chrome 扩展**（`--chrome`，MCP 名 `claude-in-chrome`，通过 native messaging 连接）。Desktop 版 Browser 面板的工具名与之相同。CLI 的 computer use 对浏览器只给 view only 权限 | 同 Claude in Chrome：DOM 遍历式 accessibility tree 文本 + 截图 | ref_N 或坐标 | claude 2.1.336 二进制 `strings` 中的工具 schema；code.claude.com/docs/en/chrome.md 第 9、99、265–280 行；computer-use.md 第 32、91 行；desktop.md 第 130 行 |
| 5 | opencode | GitHub `anomalyco/opencode` 230,258 star；npm `opencode-ai` 3,371,238/周 | CLI 没有浏览器，官方配置示例用 Playwright MCP（`bunx @playwright/mcp`）。桌面 app（Electron 44）内置 browser 命名空间，**直接走 CDP** | 基于 CDP `Accessibility.getFullAXTree` 的**自定义 AX 文本快照**，可选 interactive 模式；另有截图 | **ref**（点击时把 ref 解析成坐标点，用 CDP 发鼠标事件） | config.mdx 第 343–348 行；tools.mdx 第 281–285 行；gui-plugins/src/browser/chromium.ts 第 2726–2733、1819 行；snapshot.ts 第 142–151 行；plugin-browser/src/rpc.ts 第 344、381 行（commit 793fe4fd） |
| 6 | GitHub Copilot（cloud agent） | npm `@github/copilot` 2,001,833/周；付费订阅 470 万（FY26Q2，二手） | **Playwright MCP，默认开启**（cloud agent 与 code review 共用） | Playwright **aria snapshot**（ai 模式：保留 generic、给可交互元素分配 ref、标记 cursor=pointer） | **ref**（也可用选择器） | docs.github.com …/configure-mcp-servers（"Playwright MCP server are enabled by default"）；@playwright/mcp 0.0.86 README 第 3、15、949 行；playwright-core 1.66.0-alpha coreBundle.js 第 21340 行 |
| 7 | Cursor（文档已迁到 docs.grok.com，名为 "Grok Build"） | 年化收入 40 亿美元以上（2026-06，二手 Dealroom）；日活 100 万以上（2025-12，二手） | 自研内置浏览器："secure web view ... controlled using an MCP server running as an extension"，引擎未核实 | **截图**（"sees the browser state as images"）；另有 "Read page content"，格式未核实 | **未核实** | docs.grok.com/build/agents-window/agent/tools/browser.md 第 20、24、34–36、116、203 行；cursor.com/docs 会跳转到该处（curl 实测） |
| 8 | Gemini CLI | GitHub 109,258 star；npm `@google/gemini-cli` 500,272/周 | 内置 `browser_agent` 子 agent（实验性，**默认关闭**），调用打包进来的 **chrome-devtools-mcp 0.19.0**（底层 puppeteer-core） | chrome-devtools-mcp `take_snapshot`：**AX 树文本**（Puppeteer `accessibility.snapshot`，interestingOnly）。可选 vision：analyze_screenshot | **uid**；启用 vision 后可用坐标 `click_at` | browserAgentDefinition.ts 第 27、82–86、145 行；browserManager.ts 第 11–13、607 行；docs/core/subagents.md 第 124–131 行（commit d2d10b90）；chrome-devtools-mcp 0.19.0 McpContext.js 第 521–525 行、tools/input.js 第 30–85 行 |
| 9 | Cline | GitHub 71,969 star；npm `cline` 70,152/周 | 历史上的 `browser_action` 基于 **puppeteer-core** ^23.4.0。当前 4.1.28 是否还向模型暴露这个工具，**未核实**（找不到调用点） | **截图** | **坐标**（`page.mouse.click(x,y)`） | apps/vscode/package.json 第 537–538 行；BrowserSession.ts 第 430–446、528–541 行；CHANGELOG 第 2838 行（commit fa6a3452） |
| 10 | omp（= oh-my-pi，can1357/oh-my-pi；歧义见下） | GitHub 40,155 star；npm `@oh-my-pi/pi-coding-agent` 353,967/周 | 内置 browser 工具，基于 **puppeteer-core 25.18.1（打了补丁）**。后端可以是托管 Chromium、CDP URL、经 relay 扩展连接的用户 Chrome，或 WebKit（ABKit，只有 mac 和 Windows 构建） | 默认 `observe()`：**Puppeteer AX 树，只保留交互 role**，带数字 id。另有 `ariaSnapshot()`（打包了 Playwright 1.61 的 aria snapshot，带 eN ref）和截图 | **id(n) / ref(eN)**，以及 CSS/aria/text/xpath 选择器、坐标 `clickAt`。另有 `act(intent)`，由模型挑元素，候选包含隐藏的菜单项 | prompts/tools/browser.md 第 21–44、53、76、123–138、231 行；tab-worker.ts 第 345–363、608–617、1877–1888、4046–4076 行（commit 95ebe3e6） |
| 11 | Claude computer use（API） | 没有公开用量（未核实），因说明书点名而纳入 | 客户端工具集，由开发者的环境执行；参考实现用 xdotool + gnome-screenshot/scrot（OS 层）。2026 年另有 `browser_toolset_20260801`，driver 由开发者自己写（官方示例走原生 CDP，文档建议用 Playwright） | computer：**只有截图**。browser tool：**accessibility tree 文本（带 ref）+ 截图** | computer：**屏幕坐标**。browser tool：**ref 或视口坐标** | platform.claude.com computer-use-tool.md 第 739–755 行；browser-use-tool.md 第 38、1110–1117、1208 行；anthropic-quickstarts computer.py 第 126、259–264 行（commit 4a4224bd） |
| 12 | OpenAI computer use（API） | 没有公开用量（未核实），因说明书点名而纳入 | 客户端 driver，官方示例用 **Playwright**；另有 BrowserToolset（driver 自定义）、`exec_js` 代码执行、托管浏览器（Agents API，未展开） | computer tool：**截图**。BrowserToolset：由 driver 定义（示例为 innerText + `{ref, role, label}`） | computer：**坐标**（action.x/y）。BrowserToolset：ref | developers.openai.com/api/docs/guides/tools-computer-use.md 第 22–31、776–780、830–869、1064–1075 行；openai-cua-sample-app README 第 7 行 |
| 13 | Gemini computer use / Project Mariner | API 没有公开用量（未核实）；Mariner 已于 **2026-05-04 关停**（二手报道；deepmind.google 的原页面现在跳转到首页，curl 实测） | API：客户端执行，参考实现用 **Playwright**。Mariner：**Chrome 扩展** | API：**截图**。Mariner："pixels and web elements like text, code, images and forms" | API：**归一化坐标 0–999**。Mariner：未核实 | aistudio.google.com/docs/computer-use.md 第 9、179、424、1317 行；google/computer-use-preview playwright.py 第 153–157、378 行，agent.py 第 581–585 行；blog.google（2024-12-11） |

## 额外记录：两类元素能不能被看到
- 只写有来源的条目，没有来源的写“未核实”。全部来自源码或文档推断，**没有实测**。

| agent | 没有 role 的可点击 div | 视口外元素 | 依据 |
|---|---|---|---|
| Claude in Chrome / Claude Code | 默认 filter=all：自身文本 ≥3 字符的 div 会以 `generic "…" [ref_N]` 出现。filter=interactive：只认 a/button/input 等标签和 onclick 属性、tabindex、role=button/link，**只靠 addEventListener 的 div 不出现**；不检查 cursor 或监听器 | filter=all **包含**视口外元素和不可见元素；interactive 模式剔除视口外和不可见元素。depth 默认 15 | accessibility-tree.js 第 190–197、210–228、249–276、557 行 |
| Claude computer use | 截图与 role 无关，渲染出来就能看到 | 截图只有当前屏幕内容，需要 scroll | computer-use-tool.md 第 739、747 行 |
| Claude browser use tool | 取决于开发者写的 driver（未核实）；官方示例的选择器不收录 | 规格：filter="all" 才包含 | browser-use-tool.md 第 1208 行；cdp_browser.py 第 273 行 |
| GitHub Copilot（Playwright MCP） | ai 模式保留 generic 并给可交互元素分配 ref；CSS 为 cursor:pointer 时标 `[cursor=pointer]`。不检查监听器 | **包含**（可见性只看宽高 >0，不看视口）；与基线 48/49 一致 | coreBundle.js 第 21340 行 |
| Gemini CLI（chrome-devtools-mcp） | 不可聚焦的 generic div 不算 interesting，本身不成为节点，只留下 StaticText 文本。拿它的 uid 点击能否生效，未核实 | **包含**（getFullAXTree，代码里没有视口过滤） | chrome-devtools-mcp 0.19.0 third_party/index.js 第 47243–47247、47516–47541 行 |
| opencode 桌面 | 没有 name 的 generic 被当作 wrapper 隐藏，不算 interactive | 推断**包含**（没有视口过滤），未实测 | snapshot.ts 第 142–151 行 |
| omp | observe 默认**不出现**（只列 INTERACTIVE_AX_ROLES）；includeAll 时出现 | 默认**包含**（viewportOnly 默认 false） | tab-worker.ts 第 345–363、608–617、1877–1888、4056 行 |
| ChatGPT agent / Atlas | 截图，与 role 无关；Atlas 会把原生 select 弹层合成进截图 | 只有单张屏幕图像，推断需要滚动 | building-chatgpt-atlas |
| OpenAI computer use / Gemini computer use / Cline | 截图，与 role 无关 | 示例都只截视口（Playwright 默认、`full_page=False`、Cline 不传 fullPage），需要滚动 | 见各自的 notes |
| OpenAI Codex 桌面、Cursor、Mariner | 未核实 | 未核实 | — |

## omp 歧义（详见 notes-omp.md）
- 候选有三个：
  1. **can1357/oh-my-pi**：coding agent，CLI 命令就是 `omp`，官网 omp.sh；
  2. open-horizon-labs/oh-omp：另一个 Pi fork，15 star；
  3. Oh My Posh：提示符主题工具，主题后缀为 `.omp.json`，不是 agent。
- 在 agent 语境下取 oh-my-pi。

## 质检说明
- Agent 子 agent 工具在本会话里不可用，全部调研由组长自己完成，没有组员产出需要抽查。
- 关键引用都重新打开源码核对过行号，并修正了若干处偏差（Claude in Chrome、omp、opencode、Cursor、Cline）。
- 未核实项主要集中在闭源产品的表示和定位细节：Codex 桌面端、Cursor、ChatGPT agent 的定位方式、Mariner、Gemini Agent。
