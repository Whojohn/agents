# Cursor（Anysphere；2026 年的官方文档位于 docs.grok.com，产品名为 "Grok Build"）

调研日期 2026-12-04。闭源。

## 身份核查
- 用 `curl -sSL -o /dev/null -w "%{http_code} %{url_effective}" https://cursor.com/docs/agent/browser` 访问，输出 `200 https://docs.grok.com/build/agents-window/agent/tools/browser`，说明 cursor.com 的文档已经跳转到 docs.grok.com。
- 该页的 deep link 仍然是 `cursor://anysphere.cursor-deeplink/...`（本地 `~/bench/src/docs/cursor-browser.md` 第 112 行）。
- 收购相关的说法，例如 SpaceX 收购 Anysphere，只有第三方报道（WebSearch：Dealroom、Enterprise DNA 等），彼此还有矛盾，**未核实**。

## 热度
- 都是第三方报道：年化收入 2026-06 超过 40 亿美元（https://dealroom.co/news/134107-cursor-tops-4b-annualized-revenue/ ）；2025-12 日活超过 100 万（WebSearch 汇总）。属于二手来源，**未核实**。

## 底层
- 第 116 行："Browser runs as a secure web view and is controlled using an MCP server running as an extension."。
- 第 24 行："You can use Browser without installing or configuring any external tools."。
- 第 203 行提到工具名 `browser_navigate`。
- 归类为自研内置浏览器（web view）加 MCP 扩展。具体用什么引擎、是否走 CDP，**未核实**。

## 页面表示
- 截图。第 20 行："Screenshots are integrated directly with the file reading tool, so Agent sees the browser state as images rather than relying on text descriptions."。
- 另外，帮助页 `cursor-browser-help.md` 第 21 行列出了 "Read page content"，但具体格式（AX 树、DOM 还是文本）**未核实**。

## 定位方式
- 第 34–36 行只说 "Agent can identify and interact with page elements, performing click ... on any visible element"。用 ref、选择器还是坐标，**未核实**。

## 没有 role 的可点击 div、视口外元素
- **未核实**。如果主要靠截图，元素可见与否与 role 无关；但能否点到，取决于定位方式，而定位方式未核实。
