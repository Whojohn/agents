# Kimi（月之暗面；Kimi 浏览器扩展 / WebBridge、OK Computer / Agent 模式、Kimi-Researcher）

调研日期 2026-12-04。没有做任何实测。Kimi 的“浏览器操作”有三块，证据强度差别很大。

## 热度
- Chrome Web Store "Kimi"（即 Kimi 浏览器扩展，原 Kimi WebBridge，id fldmhceldgbpfpkbgopacenieobmligc）：2,000,000 users，版本 2.0.37，最后更新 2026-11-15，75 个评分（2026-12-04 WebFetch https://chromewebstore.google.com/detail/kimi/fldmhceldgbpfpkbgopacenieobmligc ）。该商店条目来自 kimi.com 官网链接和 MoonshotAI/kimi-code 源码中的链接（`packages/app-components/src/settings/webBridgeExtension.ts` 第 4 行）。
- OK Computer 首发 2025-09-26（https://www.kimi.com/en/help/agent/agent-overview ）；MIT AI Agent Index 写 "Unable to monitor usage statistics"，无用户数（https://aiagentindex.mit.edu/2025/kimi-ok-computer ）。
- Kimi 整体用户数：未取到官方数字，**未核实**。
- Decrypt（2026-05-14，二手）报道 WebBridge 发布。

## A. Kimi 浏览器扩展 / WebBridge（有扩展包，证据强）
- 官方文档 https://www.kimi.com/help/kimi-browser-extension/kimi-browser-extension-how-it-works ：由"本地桥接服务"（在电脑上运行本地服务接收 Agent 指令）+ 浏览器扩展 +"安全隔离"组成；"基于 Chrome DevTools Protocol 在浏览器中执行具体操作"；使用场景表有"页面截图"。https://www.kimi.com/products/kimi-browser-extension ："扩展再通过 Chrome DevTools Protocol 在你当前使用的 Chrome 或 Edge 浏览器中完成页面跳转、点击、截图和内容读取"。官方页面**没有**写 snapshot/ref/选择器。
- 本地守护进程默认 `http://127.0.0.1:10086`（MoonshotAI/kimi-code `packages/agent-core-v2/src/app/capability/entries/kimiWebbridge.ts` 第 30 行；仓库 commit e5a18dfb，2026-12-03，`~/bench/src/kimi-code/repo`）。守护进程二进制从 CDN 下载（第 28–29、369–375 行），**不开源**；skill 压缩包 `cdn.kimi.com/plugins/official/kimi-webbridge.zip` 我这里 curl 返回 403，没拿到 SKILL.md。
- 扩展包 2.0.37（`~/bench/src/crx-kimi/x/`；格式化副本 `~/bench/src/crx-kimi/pretty/background.js`，行号为格式化后）：
  - manifest 含 `debugger` 权限。
  - **底层：自研扩展，直接 CDP**：第 1508 行 `chrome.debugger.attach({tabId}, "1.3")`，第 1575 行 `chrome.debugger.sendCommand`；另有通用 `cdp` 动作（第 6024 行，"cdp: method is required (e.g., "Input.dispatchMouseEvent")"）。不是 Playwright/Puppeteer。
  - **页面表示：AX 树文本快照 + 截图**。第 2005 行 `Accessibility.getFullAXTree`；`snapshot` 动作（第 3641–3667 行）：`format` 为 "aria" 出文本，缺省为 JSON，支持 `interactive`、`cursor` 分页、`ref`/`target` 缩小范围、4,000,000 字符上限（第 3577 行）；另有 `find(query)`（第 2018–2030 行，返回 `ref_policy: "stable-node"`）。截图第 6315 行 `Page.captureScreenshot`。
  - **定位：`@eN` ref（backendNodeId 映射）、CSS 选择器、语义 locator**：第 2537 行 `ref: "@${...backendNodeId...}"`；第 3237 行 "ref locator requires an @e number from a snapshot"；第 5441 行 "click: selector is required (CSS selector or @e ref)"；第 38221 行工具描述 `CSS selector (e.g. "button.submit") or @ref ID from snapshot (e.g. "@e3")`。点击最终落到 `Input.dispatchMouseEvent`（第 5805 行附近）。
- 注意：Decrypt（2026-05-14）称 agent 靠截图，且没提 snapshot/ref；与扩展包不一致，以扩展包为准（Decrypt 为二手）。

## B. OK Computer / Agent 模式（云端虚拟电脑，闭源，证据弱）
- 官方帮助 https://www.kimi.com/en/help/agent/agent-overview ：Agent 模式有 "more than 20 built-in tools covering code writing, terminal operations, web browsing, ..."；没有写浏览器如何驱动、没有截图/DOM 说明。
- MIT AI Agent Index：工具含 "file system, browser, terminal, coding, ..."，观察空间只写 "User instructions, interaction history"（https://aiagentindex.mit.edu/2025/kimi-ok-computer ）。
- 底层、页面表示、定位：**未核实**。

## C. Kimi-Researcher（2025-06-20，官方博客）
- https://moonshotai.github.io/Kimi-Researcher/ ：三个工具：并行实时内部搜索工具、"a text-based browser tool for interactive web tasks"、代码工具。只写了 text-based，没有写格式和定位。**这是 2025 年产品，当前是否沿用未核实。**

## 汇总
- 底层：扩展 = 自研 + 本地守护进程，直接 CDP；OK Computer / Researcher **未核实**（Researcher 官方称 text-based browser）。
- 表示：扩展 = AX 树文本快照（aria 格式）+ 截图。
- 定位：`@eN` ref，或 CSS 选择器 / 语义 locator。
