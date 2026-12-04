# 主流浏览器操控方案对照表（C 组，第 4 步-2）

- 调研日期：2026-12-04
- GitHub stars 取自 ungh.cc（2026-12-04 约 03:10 UTC 抓取），括号内是 deps.dev 的数值，作交叉核对；原始数据在 raw/stars_out_*.tsv
- npm 下载量取自 api.npmjs.org 的 last-month，统计区间 2026-11-03..2026-12-02
- PyPI 下载量取自 pypistats.org 的 recent.last_month
- “最后提交”是 2026-12-04 对默认分支 shallow clone 后 HEAD 的提交时间（raw/clone_out.txt）；版本号以 npm/PyPI 的 latest 为准
- 每行的详细证据（文件路径加行号）见对应的 notes-*.md
- 已有结论里查过的 browser-use、Stagehand、chrome-devtools-mcp，这里只补充新信息；workflow-use 本次没有新内容

## 主表（按 stars 排序，共 12 个）

| 方案 | 热度依据 | 底层引擎 | 页面表示 | 定位方式 | 最后提交 / 最新版本 | 许可证 | 来源 |
|---|---|---|---|---|---|---|---|
| browser-use（含 browser-harness） | stars 122,684（122,175）；PyPI 8,136,023/月；browser-harness 另有 19,365 stars、PyPI 9,257,962/月 | 直连 CDP：browser-harness daemon + cdp-use | 1.0 默认模式下，模型自己写 Python 去取，提示词建议用 `Accessibility.getFullAXTree`，再加截图和 js()；ultrafast 模式下 `bu.state()` 是一份 AX 控件列表，只收 CONTROLS 角色或可聚焦节点 | 默认：backendNodeId → `DOM.getBoxModel` → `click_at_xy` 坐标点击；ultrafast：`bu.click(backendDOMNodeId)`，内部也是求坐标后点击 | 2026-12-02（f109c38）；仓库 1.0.11，PyPI 最新 1.0.9（2026-11-26） | MIT | notes-browser-use.md；pyproject.toml 第 5/7/19 行；agent/prompt.py 第 14/15/18/26 行；ax.py 第 27–30/467/490/548/805 行 |
| chrome-devtools-mcp | stars 60,371（59,333）；npm 10,668,567/月 | Puppeteer 26.0.0（puppeteer-core） | AX 树文本快照：`accessibility.snapshot({interestingOnly:true})`，每个节点带 uid | uid；坐标点击需要 `--experimentalVision` | 2026-12-03（dff6128）；1.15.0（2026-12-02） | Apache-2.0 | notes-chrome-devtools-mcp.md；src/TextSnapshot.ts 第 124–127/159 行；docs/tool-reference.md 第 5–79 行，现有 63 个工具 |
| agent-browser（vercel-labs） | stars 55,305（54,463）；npm 11,612,716/月 | 原生 Rust，直连 CDP。0.20.0 起去掉了 Node/Playwright；可换用 Lightpanda 等引擎 | AX 树（`getFullAXTree`）再补上 cursor:pointer、onclick、tabindex、contenteditable 的元素，输出精简文本，可用 `-i` 只看可交互元素 | ref（`@e1`），映射到 backend_node_id；也接受 CSS 选择器 | 2026-12-03（9026633）；0.45.0（2026-11-25） | Apache-2.0 | notes-agent-browser.md；cli/src/native/snapshot.rs 第 802/909/1438–1515 行；element.rs 第 14–22 行；CHANGELOG 第 1463 行 |
| Playwright MCP | stars 40,474（40,223）；npm 45,278,196/月，本表最高 | Playwright（核心代码已迁进 microsoft/playwright 的 playwright-core/src/tools） | ai 模式 aria snapshot（YAML）：ARIA 可见或渲染可见、包含 generic 节点、标注 cursor=pointer；只给可见且能接收指针事件的元素分配 ref | ref（`e12`）→ `page.getByRef`；也接受 CSS 或 locator 字符串；坐标方式需要 `--caps=vision` | 2026-12-01（1c32920）；0.0.86（2026-11-18），依赖 playwright 1.66.0-alpha | Apache-2.0 | notes-playwright-mcp.md；tab.ts 第 514–516/600–613 行；injected/src/ariaSnapshot.ts 第 58–71/224–236 行 |
| UI-TARS-desktop / Agent TARS（含 UI-TARS 模型） | stars 39,596（39,590），UI-TARS 模型仓库 11,705；npm `@agent-tars/cli` 4,586/月，`@ui-tars/sdk` 2,801/月 | Puppeteer-core 24.7.2（@agent-infra/browser）；桌面 operator 用 nut-js | 三种模式：dom = buildDomTree（移植自 browser-use，viewportExpansion 0）；visual-grounding = 截图交给 VLM；默认 hybrid，两者都用 | dom 模式按索引（selectorMap）；视觉模式按坐标 `click(point='<point>x y</point>')` | desktop：2026-10-09（3ac2cb8），cli 0.3.1（2026-10-08）；UI-TARS 模型：2025-09-05，ecosyste.ms 标为 archived | Apache-2.0 | notes-ui-tars.md；agent-tars/interface/src/core.ts 第 14–18/46 行；mcp-servers/browser/src/context.ts 第 76–80 行 |
| page-agent（alibaba） | stars 29,794（29,744）；npm 224,101/月 | 无自动化框架，是注入页面的 JS；另有可选的扩展和 MCP | 扁平 DOM 树加 `[index]` 文本（DOM 处理部分源自 browser-use），viewportExpansion 默认 −1，即整页 | 索引（`click_element_by_index`）→ DOM 引用 | 2026-11-18（d8dd334）；1.12.4（npm 2026-09-06） | MIT | notes-page-agent.md；README 第 106–115 行；dom/index.ts 第 18 行；core/src/tools/index.ts 第 94 行 |
| Stagehand（browserbase） | stars 26,237（26,133）；npm 11,086,743/月 | CDP。v4 把执行层搬进 Chrome 扩展的 service worker（manifest 声明 debugger 权限）；SDK 已不依赖 devtools-protocol | “混合 AX 树”：`getFullAXTree` 加上 DOM 生成的 xpath / tag / scrollable 映射 | 模型输出 elementId（帧序号-backendNodeId），observe 把它换成 `xpath=…` 选择器 | 2026-12-03（7720c3f）；4.5.0（2026-11-25），已是 v4 | MIT | notes-stagehand.md；extension/manifest.json 第 5 行；a11yTree.ts 第 33–36 行；observeService.ts 第 151 行 |
| Skyvern | stars 23,605（23,583）；PyPI 9,174/月 | Playwright 1.61.0（Python） | domUtils.js 构建元素树，序列化成 HTML，元素带 ID；截图可选 | 按元素 ID，即 `[unique_id="…"]` | 2026-12-03（f458009）；1.0.58（2026-11-15） | AGPL-3.0（云端反爬部分不开源） | notes-skyvern.md；pyproject 第 3/40 行；extract-action.j2 第 3/8/36–37 行；domUtils.js 第 1251/1887–1891/1951 行 |
| Midscene.js | stars 15,848（15,753）；npm `@midscene/web` 390,736/月 | 可选 Puppeteer、Playwright 或 Chrome 扩展桥接；另支持 Android、iOS 和桌面 | 截图（纯视觉路线） | 坐标：模型返回 bbox 或 point | 2026-12-03（b9fe7dd）；1.19.0（2026-12-02） | MIT | notes-midscene.md；README 第 21/23/29 行；prompt-spec.ts 第 77–79 行 |
| Playwright CLI | stars 15,618（15,565）；npm 7,815,313/月 | Playwright，与 Playwright MCP 共用 tools/backend | 同 Playwright MCP 的 ai 模式快照，但默认写入 .yml 文件，不内联给模型 | ref（`click <ref>`）；`generate-locator <ref>` | 2026-11-30（bca79d3）；0.1.25（2026-11-18） | Apache-2.0 | notes-playwright-cli.md；playwright-cli.js 第 24–26 行；cli-daemon/commands.ts 第 80/253 行 |
| Nanobrowser | stars 14,456（14,462）；未找到 npm/PyPI 包，Chrome 商店安装量未核实 | Chrome 扩展：用 chrome.debugger 发 CDP，用 puppeteer-core ^25.16 跟踪 frame | 分两层：AX 树（每个 frame 调一次 `getFullAXTree`）加 `DOMSnapshot.captureSnapshot`（含 cursor 等样式），用来补 AX 树遗漏的可点 div | ref，绑定到 session / frame / document / backendNode | 2026-11-23（f24c0cb）；package.json 0.3.0 | Apache-2.0 | notes-nanobrowser.md；README 第 143 行；perception/capture.ts 第 1/217–230/261 行；refs.ts 第 1–2 行 |
| mcp-chrome（hangwin） | stars 12,572（12,563）；npm `mcp-chrome-bridge` 3,317/月 | Chrome 扩展加 native messaging 服务 | 注入脚本在 DOM 上推断角色，生成伪 AX 树（不是 Chrome 的 AX 树） | ref（`ref_N`） | 2026-01-06（f48e717），约 11 个月未更新；bridge 1.0.31（2025-12-30） | MIT | notes-mcp-chrome.md；inject-scripts/accessibility-tree-helper.js 第 3–4/11–14/547 行 |

## 核实过但未纳入主表（热度低或已停更）

| 方案 | 核实结果 | 来源 |
|---|---|---|
| Browserbase MCP（browserbase/mcp-server-browserbase） | 已归档：README 第 3–7 行，ecosyste.ms 显示 archived=True；stars 3,396；npm 3,306/月；只是 Stagehand v3 的包装，6 个工具都是自然语言参数 | notes-browserbase-mcp.md |
| AgentQL（tinyfish-io/agentql） | stars 1,517；npm 26,418/月；PyPI 61,659/月；基于 Playwright，客户端生成伪 AX 树发给闭源 API，用 `tf623_id` 定位 | notes-agentql.md |
| LaVague（lavague-ai/LaVague） | stars 6,402；最后提交 2025-01-21；PyPI 176/月；默认 Selenium，用 RAG 检索 HTML，按 XPath 定位 | notes-lavague.md |
| Browser MCP（BrowserMCP/mcp） | stars 7,446；npm `@browsermcp/mcp` 129,648/月；最新 2.5.0（2026-11-12）。页面表示和定位方式未核实 | raw/stars_out_1.tsv，raw/downloads_out.tsv |
| executeautomation/mcp-playwright | stars 5,684；npm 62,561/月；最后 push 2025-12-13。表示未核实 | 同上 |
| dev-browser（SawyerHood） | stars 6,764；npm 22,690/月。表示未核实 | 同上 |
| magnitudedev/browser-agent | stars 4,155，GitHub 仓库描述自称 “Open-source, vision-first browser agent”（ungh.cc 返回的 description 字段） | raw/stars_out_1.tsv |
| nottelabs/notte | stars 2,091；PyPI 6,659/月；PyPI 上的许可证是 SSPL-1.0 | raw/downloads_out.tsv |
| hyperbrowserai/HyperAgent | stars 1,622 | raw/stars_out_1.tsv |

热度更高、但不属于“浏览器操控层”的项目（只记录数字，不展开）：
- lightpanda-io/browser：42,843，是无头浏览器引擎，agent-browser 可以把它当作引擎
- trycua/cua：33,942，桌面 computer-use 沙箱
- browser-use/web-ui：16,672，browser-use 的 UI 外壳
- browseros-ai/BrowserOS：14,567，浏览器产品
- browserless：13,984，浏览器服务
- simular-ai/Agent-S：13,096，桌面 computer-use
- microsoft/magentic-ui：10,134
- steel-dev/steel-browser：8,054

底层库作为参照：microsoft/playwright 101,669 stars，npm `playwright` 757,207,941/月；puppeteer 95,933 stars，`puppeteer-core` 145,967,503/月。

## 汇总事实（只归纳上表和 notes 中的事实）

**底层引擎分布（12 个）**
- Playwright：Playwright MCP、Playwright CLI、Skyvern；Midscene 可选
- Puppeteer：chrome-devtools-mcp、Agent TARS；Nanobrowser 用来跟踪 frame
- 直连 CDP：browser-use、agent-browser（Rust）、Stagehand v4（扩展内）
- 页面内 JS 或扩展：page-agent、mcp-chrome、Nanobrowser

**页面表示分三类**
- 以 Chrome 或 Playwright 的 AX 树为基础：Playwright MCP/CLI、chrome-devtools-mcp、agent-browser、Stagehand、Nanobrowser、browser-use 1.0
- 其中 agent-browser 和 Nanobrowser 会额外用 cursor:pointer 等 DOM 信号补上 AX 树里遗漏的可点元素；Playwright 的 ai 模式本身就带 generic 节点和 cursor=pointer 标注
- 自建 DOM 序列化：page-agent、Agent TARS 的 dom 模式、Skyvern、mcp-chrome、AgentQL
- 纯截图：Midscene、UI-TARS 模型

**定位方式**
- ref：Playwright MCP/CLI、agent-browser、Nanobrowser、mcp-chrome
- uid：chrome-devtools-mcp
- xpath：Stagehand
- 索引：page-agent、Agent TARS 的 dom 模式
- 属性 ID：Skyvern
- 坐标：Midscene、UI-TARS；browser-use 的点击最终也是换算成坐标

**探索能力**
- 逐一核查过的方案都没有无任务探索或爬取模式：
  - Playwright MCP、Playwright CLI：查 README 工具 / 命令清单
  - chrome-devtools-mcp：查 tool-reference.md 的 63 个工具名
  - agent-browser：查 `--help`
  - Skyvern：grep 源码，`prompts.py` 第 515 行 “This is NOT a generic crawler”
- 其余方案只按 README 和代码结构判断为任务型（必须给指令），没有专门 grep

**感知实测（perception-test.md）**
- 4 种可以脱离 LLM 单独调用的表示：Playwright ai 快照、agent-browser `snapshot -i`、chrome-devtools-mcp `take_snapshot`、page-agent dom_tree
- 侧栏展开后都是菜单 48/49、嵌套 5/5、子菜单标题 11/11。漏掉的 /profile/index 不在侧栏里
- 已展开的 Element UI 下拉选项都是 4/4，而且用各自的句柄都能点中
- 这与已有结论“aria snapshot / AX 树看不到下拉选项”的说法不一致，原因可能是口径不同，需要核对
