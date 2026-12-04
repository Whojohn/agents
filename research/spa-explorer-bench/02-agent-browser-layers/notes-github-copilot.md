# GitHub Copilot（cloud agent，原名 coding agent）

调研日期 2026-12-04。

## 热度
- npm `@github/copilot`（Copilot CLI）周下载量 2,001,833（2026-11-26 至 12-02，api.npmjs.org）。
- 二手报道：Microsoft FY26 Q2（2026-01）时 Copilot 付费订阅 470 万；2026-07 财报电话会提到约 5000 万用户，但口径未定义。来源是 WebSearch 汇总的第三方报道，例如 https://techcrunch.com/2025/07/30/github-copilot-crosses-20-million-all-time-users/ ，属于二手来源，**未核实原始财报**。

## 底层：默认开启 Playwright MCP
- 官方文档：用 curl 访问 https://docs.github.com/en/copilot/how-tos/use-copilot-agents/coding-agent/extend-coding-agent-with-mcp ，会重定向到 https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/configure-mcp-servers 。文中原话："The GitHub MCP server and Playwright MCP server are enabled by default. You can add your own MCP servers alongside these defaults."。
- 这个配置由 "Copilot cloud agent (including automations) and Copilot code review" 共用（同一页面）。
- IDE 里的 Copilot agent mode 用什么浏览器层：**未核实**。

## Playwright MCP 本身（npm `@playwright/mcp@0.0.86`，依赖 `playwright-core 1.66.0-alpha-2026-11-18`）
- 文件位置：`~/bench/src/npm-playwright-mcp/package/README.md`、`~/bench/src/npm-playwright-core/package/lib/coreBundle.js`。
- README 第 3 行："interact with web pages through structured accessibility snapshots, bypassing the need for screenshots"；第 15 行："Uses Playwright's accessibility tree, not pixel-based input."。
- 定位方式：README 第 949 行，`target` 的说明是 "Exact target element reference from the page snapshot, or a unique element selector"，即 **ref**（也可以用选择器）。
- 页面表示：Playwright 的 **aria snapshot**（ai 模式）。coreBundle.js 第 21340 行是注入脚本的源码字符串（source5），里面 `options.mode === "ai"` 分支的配置为：
  - `visibility: "ariaOrVisible"`
  - `refs: "interactable"`
  - `includeGenericRole: true`
  - `renderCursorPointer: true`
  
  渲染时，带 ref 的节点如果 CSS `cursor` 为 pointer，会追加 ` [cursor=pointer]`。
- 更完整的 Playwright MCP 分析由 03 组负责，这里只记录与本表相关的部分。

## 没有 role 的可点击 div
（源码推断，未实测）
- ai 模式会保留 generic role（`includeGenericRole: true`），并给能接收指针事件的元素分配 ref（`refs: "interactable"`）。所以没有 role 的 div 可以以 `generic [ref=eN]` 的形式出现；如果它的 CSS 是 `cursor:pointer`，还会带上 `[cursor=pointer]` 标记（同在第 21340 行）。
- 代码不检查事件监听器本身，`cursor:pointer` 是唯一的“可点击”线索。

## 视口外元素
- `visibility: "ariaOrVisible"` 的可见性判定用 `getBoundingClientRect` 的宽高是否大于 0（同一行的 `computeBox`：`visible: rect.width > 0 && rect.height > 0`），并不判断是否与视口相交，所以**视口外元素会出现**（源码推断）。
- 基线实测也一致：同一个已展开的侧栏，aria snapshot 能看到 48/49。
- display:none 的元素（例如折叠的子菜单、未打开的 Element UI 下拉）不会出现，与基线“aria snapshot 0”一致。
