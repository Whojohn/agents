# Playwright MCP（microsoft/playwright-mcp，npm `@playwright/mcp`）

调研日期 2026-12-04。源码为 shallow clone：
- `microsoft/playwright-mcp` HEAD `1c3292069e`（2026-12-01T15:33:59-07:00），位于 ~/bench/src/playwright-mcp/repo
- 核心实现已不在这个仓库，而在 `microsoft/playwright` HEAD `2b9f878491`（2026-12-03T18:34:02-08:00）。只做了 sparse checkout，位于 ~/bench/src/playwright/repo

## 热度
- GitHub stars 40,474（ungh.cc，2026-12-04 取数；deps.dev 为 40,223）。原始数据：raw/stars_out_1.tsv
- npm `@playwright/mcp` 月下载量 45,278,196（api.npmjs.org，统计区间 2026-11-03..2026-12-02）。原始数据：raw/downloads_out.tsv

## 维护状态
- 最新版本 0.0.86，npm 发布于 2026-11-18T18:54:16Z；许可证 Apache-2.0（package.json 第 3 行与第 16 行）
- 依赖 `playwright` / `playwright-core` `1.66.0-alpha-2026-11-18`（package.json 的 dependencies 段）
- 本仓库只是一层壳：`cli.js` 第 19、30 行调用 `require('playwright-core/lib/coreBundle').tools.decorateMCPCommand`；`index.js` 第 18–19 行导出 `tools.createConnection`

## 底层引擎
- Playwright，即 playwright-core 内的 `src/tools/backend/*`。`--browser` 可选 chrome、firefox、webkit、msedge（README 第 414 行）

## 模型收到的页面表示
- README 第 3 行：“interact with web pages through structured accessibility snapshots, bypassing the need for screenshots”
- 抓快照：`packages/playwright-core/src/tools/backend/tab.ts` 第 495–523 行 `captureSnapshot()`，第 514–516 行调用 `page.ariaSnapshot({ mode: 'ai', depth, boxes })`，返回 YAML 文本；也可以用 json 格式（第 504–506 行）
- ai 模式参数：`packages/injected/src/ariaSnapshot.ts` 第 58–71 行
  - `visibility: 'ariaOrVisible'`，即 ARIA 可见或在渲染上可见，二者满足其一即可（第 119–124 行）
  - `refs: 'interactable'`
  - `includeGenericRole: true`
  - `renderCursorPointer: true`
- ref 分配规则：只给“box 可见且能接收指针事件”的节点分配 ref（第 224–236 行，`computeAriaRef`）；ref 形如 `e123`，iframe 内带前缀，如 `f1e5`
- 链接节点带 `/url` 属性（第 202–204 行）
- 可选 `--snapshot-boxes`，给每个元素附上 `[box=x,y,w,h]`（README 第 455 行）

## 元素定位方式
- 首选 ref。`tab.ts` 第 600–613 行：参数匹配 `/^(f\d+)?e\d+$/` 时走 `page.getByRef(ref)`；不匹配时把参数当作 CSS 选择器或任意语言的 locator 字符串解析（第 601–606 行，以及第 637–644 行的 `targetAsSelector`）
- 工具参数说明写的是 “Exact target element reference from the page snapshot, or a unique element selector”（README 第 949 行等处）
- 坐标方式需要 `--caps=vision` 才开启，提供 `browser_mouse_click_xy` 等工具（README 第 415、1578–1582 行）
- README 工具列表中 `- **browser_` 开头的条目共 72 个（命令：`grep -c '^- \*\*browser_' README.md`），其中包括 opt-in 的 caps

## 与本项目相关的新信息（已有结论里没有）
- 核心代码已经迁进 microsoft/playwright 主仓库；Playwright MCP 和 Playwright CLI 共用同一个 backend，见 notes-playwright-cli.md
- 已有结论写“aria snapshot 看不到 Element UI 下拉选项”。但在 ai 模式下（`includeGenericRole` + `cursor=pointer` + 按可交互性分配 ref），本次实测 4/4 个已展开的选项都带 ref，并且能按 ref 点中，见 perception-test.md
- 这和已有结论的差别可能来自口径不同：default 模式不分配 ref，选项是 `listitem`，不是 `option` 角色。需要主 agent 核对之前用的是哪种模式

## 有没有探索或爬取能力
- README 的工具列表里没有 crawl 或 explore 类工具；README 第 11 行只把 “exploratory automation” 列为 MCP 的适用场景（文案）
