# opencode（anomalyco/opencode，原 sst/opencode）

调研日期 2026-12-04。
- 源码：`~/bench/src/sst_opencode`。用 `git clone https://github.com/sst/opencode.git` 克隆，仓库里的 package.json 指向 `github.com/anomalyco/opencode`。commit 793fe4fd055ba94834be98f276d6cc2d8810a6f6（2026-12-03），版本 2.4.4（根 package.json 和 packages/desktop/package.json）。

## 热度
- GitHub `anomalyco/opencode` 有 230,258 star（ecosyste.ms，同步时间 2026-12-01）。
- npm `opencode-ai` 周下载量 3,371,238（2026-11-26 至 12-02）。

## 底层
- **CLI/TUI**：没有自带浏览器。官方配置文档 `services/site/src/docs/content/config.mdx` 第 343–348 行的 MCP 示例只举了一个例子：
  ```
  "playwright": { "type": "local", "command": ["bunx", "@playwright/mcp"] }
  ```
  可以视为官方示例推荐 Playwright MCP，但文档没有用“推荐”二字。
- **桌面 app（Electron）**：内置 `browser` Code Mode 命名空间。
  - `services/site/src/docs/content/tools.mdx` 第 281–285 行："The `browser` Code Mode namespace controls the browser attached by the OpenCode desktop app"。
  - `packages/plugin-browser/README.md` 第 3–6 行："the desktop owns tabs, CDP, captured traffic, evaluations"。
  - 桌面端实现在 `packages/gui-plugins/src/browser/`，`packages/gui-plugins/package.json` 第 57–58 行依赖 `devtools-protocol 0.0.1687809`、`electron 44.9.1`。
  - 实现方式是在 Electron 的 Chromium 上**直接走 CDP**，不经过 Playwright 或 Puppeteer。

## 页面表示：基于 CDP AX 树的自定义文本快照（带 ref）
- `gui-plugins/src/browser/chromium.ts` 第 2726 行 `cdp.send("Accessibility.getFullAXTree", { frameId })`，第 2733 行把结果交给 `accessibilitySnapshot(...)`。
- `gui-plugins/src/browser/snapshot.ts` 第 102 行起是格式化逻辑：
  - 第 142 行把节点判为 interactive 的条件：`!!id && role !== "RootWebArea" && (editable || focusable || controls.test(role))`；
  - controls 正则在第 51–52 行；
  - 第 144–151 行：没有 name 的 generic/none/presentation 节点被当作 wrapper 隐藏。
- `plugin-browser/src/rpc.ts` 第 344–345 行，snapshot 工具的描述："Read one frame at all depths, or use interactive:true for controls only"。
- 另有 `screenshot`、`find`、`evaluate` 等工具（README 第 21–29 行）。

## 定位方式
- **ref**。rpc.ts 第 109–111 行："Element ref from this tab's latest snapshot or a user's browser comment"。
- click 的描述（第 381 行）："Click a ref from this tab's latest snapshot. The point must hit a verifiable page document"。
- 实现上是把 ref 解析成坐标点，再用 CDP `Input.dispatchMouseEvent` 发事件（chromium.ts 第 1819 行起）。

## 没有 role 的可点击 div
（源码推断，未实测）
- 这样的 div 在 AX 树里是 generic 节点。只要不可聚焦、也没有 name，就会被当作 wrapper 隐藏（snapshot.ts 第 144–151 行），不算 interactive（第 142 行）。它的文本以 StaticText 的形式出现。
- `interactive:true` 模式下不会列出这类 div。

## 视口外元素
- 数据来源是 `getFullAXTree`。snapshot.ts 第 102–170 行里没有看到视口过滤（visible 变量只表示“非 ignored、非 wrapper”），所以推断视口外元素会出现，**未实测**。
- 对 CLI 用户，要看所接的 MCP：Playwright MCP 见 notes-github-copilot.md。
