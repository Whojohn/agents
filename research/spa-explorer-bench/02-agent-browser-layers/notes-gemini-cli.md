# Gemini CLI（Google，开源）

调研日期 2026-12-04。
- 源码：`~/bench/src/google-gemini_gemini-cli`，commit d2d10b90a3213704c77c31b58cbb5669cfdadecd（2026-12-02）。`packages/core/package.json` 的版本为 `0.73.0-nightly.20261123.gaafdfdfb5`。
- chrome-devtools-mcp 源码取自 npm 包 `chrome-devtools-mcp@0.19.0`（`~/bench/src/npm-chrome-devtools-mcp-0.19.0/package/build/src/`）。

## 热度
- GitHub `google-gemini/gemini-cli` 有 109,258 star（ecosyste.ms，同步时间 2026-11-28）。
- npm `@google/gemini-cli` 周下载量 500,272（2026-11-26 至 12-02）。

## 底层：内置 browser_agent 子 agent，调用随包打包的 chrome-devtools-mcp（puppeteer-core）
- `packages/core/src/agents/browser/browserAgentDefinition.ts`：
  - 第 27 行 `BROWSER_AGENT_NAME = 'browser_agent'`；
  - 第 145 行 `experimental: true`；
  - 第 9–13 行注释：只能通过 delegate_to_agent 调用，工具在调用时动态配置。
- `docs/core/subagents.md`：
  - 第 124–127 行："The underlying chrome-devtools-mcp server is bundled with Gemini CLI and launched automatically"；
  - 第 129–131 行："The browser agent is disabled by default"，需要在 settings.json 里打开；
  - 第 122 行要求 Chrome 144 或更高版本。
- `packages/core/package.json` 第 113 行 `"chrome-devtools-mcp": "0.19.0"`（位于 devDependencies，构建时打包进去），第 82 行 `"puppeteer-core": "24.0.0"`。
- `browserManager.ts`：
  - 第 11–13 行："Browser management via chrome-devtools-mcp with --isolated mode / CDP connection via raw MCP SDK Client / Visual tools via --experimental-vision flag"；
  - 第 607 行 `const mcpArgs = ['--experimental-vision'];`。

## 页面表示：AX 树文本快照（chrome-devtools-mcp 的 take_snapshot）
- 系统提示词 `browserAgentDefinition.ts` 第 82–86 行："You will receive an accessibility tree snapshot showing elements with uid values (e.g., uid=87_4 button "Login") ... click(uid="87_4")"。
- chrome-devtools-mcp 0.19.0：
  - `tools/snapshot.js` 第 10–13 行 take_snapshot 的描述："Take a text snapshot of the currently selected page based on the a11y tree ... unique identifier (uid)"；
  - `McpContext.js` 第 521–525 行调用 `page.pptrPage.accessibility.snapshot({ includeIframes: true, interestingOnly: !verbose })`；
  - Puppeteer 的实现在 `third_party/index.js` 第 47243–47247 行，调用的是 CDP `Accessibility.getFullAXTree`。
- 可选的视觉能力：配置 `visualModel` 后启用 `analyze_screenshot`（截图分析，返回坐标），之后由 agent 调 `click_at(x,y)`（browserAgentDefinition.ts 第 43–50 行；subagents.md 第 228–231 行）。

## 定位方式
- 默认：**uid**。uid 是快照节点的 ID（例如 `87_4`），click 时用 uid 拿到元素句柄再点击（chrome-devtools-mcp `tools/input.js` 第 30–50 行 `getElementByUid(uid)` → `handle.asLocator().click()`）。
- 启用 vision 后可以用**坐标**：`click_at` 调用 `page.pptrPage.mouse.click(x, y)`（input.js 第 68–85 行）。

## 没有 role 的可点击 div
（源码推断，未实测）
- 默认 `interestingOnly: true`（McpContext.js 第 524 行，verbose 默认为 false）。按 Puppeteer `isInteresting`（third_party/index.js 第 47516–47541 行），满足以下任一条件的节点才保留：
  - landmark；
  - focusable、可编辑、live 区域等属性；
  - control role（第 47473–47500 行的列表）；
  - 有 name 的叶子节点。
- 没有 role、没有 tabindex 的 div 是 generic 且不可聚焦，本身不会成为节点；它的文字以 StaticText 叶子的形式出现。拿这个 StaticText 的 uid 点击能否触发外层 div 的监听器，**未核实**。

## 视口外元素
- `Accessibility.getFullAXTree` 取的是整棵树，`isInteresting` 只按 hidden/ignored 过滤（第 47518 行），代码里没有视口过滤，所以**视口外元素会出现**（源码推断）。
- display:none 的元素在 AX 树里是 hidden 或 ignored，不会出现。这与基线“AX 树 0/5 折叠菜单”一致。
