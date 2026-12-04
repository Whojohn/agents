# OpenAI Codex（CLI 开源 + 桌面 app / Cloud）

调研日期 2026-12-04。源码 `~/bench/src/openai_codex`，commit 8e5955ebab2f6a9d8a7d531cd2791d478d44b5ac（2026-12-04）。

## 热度
- GitHub `openai/codex` 有 136,594 star（ecosyste.ms，同步时间 2026-11-27）。
- npm `@openai/codex` 周下载量 27,054,326（2026-11-26 至 12-02，api.npmjs.org）。

## 底层
- **CLI（开源，codex-rs）**：没有浏览器驱动实现。
  - 用 grep 搜 `Input.dispatchMouseEvent`、`Accessibility.getFullAXTree`、chromiumoxide、headless_chrome、fantoccini、thirtyfour，在 codex-rs、codex-cli、sdk 下都没有结果。
  - 仓库里只有“桌面 app 浏览器能力”的开关，见 `codex-rs/features/src/lib.rs`：
    - 第 370–373 行 `InAppBrowser`（"Allow the in-app browser pane in desktop apps"）；
    - 第 408–419 行 `BrowserUse`（"Allow Browser Use agent integration in desktop apps"）、`BrowserUseFullCdpAccess`（"access the full Chrome DevTools Protocol surface"）、`BrowserUseExternal`；
    - 第 420–423 行 `ComputerUse`；
    - 第 2096–2100、2156–2172 行这些开关都是 Stable，`default_enabled: true`。
  - `codex-rs/config/src/browser_use.rs` 第 7–22 行定义了按 origin 配置的 access、downloads、uploads、`full_cdp_access` 策略。
  - `codex-rs/core/src/mcp_tool_call.rs` 第 1609–1636 行把 `browser_use` 和 `computer_use` 确认策略附加给 "node_repl-backed connector" 的 MCP 调用。也就是说，Browser Use 是通过 MCP 或 node_repl 连接器调用的，具体实现不在这个仓库里。
- **CLI 的官方 MCP 推荐**：文档 https://learn.chatgpt.com/docs/extend/mcp.md（本地 `chatgpt-mcp.md`）"Examples of useful MCP servers" 一节列出：
  - 第 657 行："Playwright (@playwright/mcp): Control and inspect a browser using Playwright."；
  - 第 658 行："Chrome Developer Tools (chrome-devtools-mcp): Control and inspect Chrome."。
  - 两者并列，没有说哪个是默认。
- **桌面 app（闭源）**：文档 https://developers.openai.com/codex/app/browser.md 会 308 跳转到 https://learn.chatgpt.com/docs/browser.md?surface=app（本地 `codex-browser.md`）：
  - 第 70–72 行：ChatGPT 桌面 app 有内置浏览器，与 Codex 共用；
  - 第 130–135 行："Computer Use lets ChatGPT Work or Codex operate the built-in browser directly. The selected experience can open pages, click, type, inspect rendered state, take screenshots"；
  - 第 250–251 行："Developer mode ... gives ChatGPT controlled access to the Chrome DevTools Protocol (CDP)"；
  - 第 27–31 行：Codex Cloud 有云端浏览器，"You don't need to install Playwright to use either one."；
  - 浏览器扩展文档 https://learn.chatgpt.com/docs/chrome-extension.md（本地 `codex-chrome-extension.md`）第 5–8 行支持 Chrome、Edge、Brave、Opera、Vivaldi，第 173 行安装时申请 "Access the page debugger" 权限。由此推断扩展用的是 chrome.debugger，未核实。
  - 内置浏览器、扩展、云端浏览器各自用什么引擎（Electron/Chromium？），**未核实**。

## 页面表示
- 桌面 app 和 Cloud：文档只提到 "take screenshots" 和 "inspect rendered state"（codex-browser.md 第 133–135 行）。是 AX 树、DOM 还是截图为主，**未核实**。
- CLI 接 MCP 时，表示取决于所接的 MCP：Playwright MCP 是 aria snapshot，chrome-devtools-mcp 是 AX 树 uid 快照（见 03 组）。

## 定位方式
- 桌面 app：**未核实**。
- CLI 接 MCP 时：Playwright MCP 用 ref，chrome-devtools-mcp 用 uid（另有 vision 坐标）。

## 没有 role 的可点击 div、视口外元素
- 桌面 app：**未核实**。
- CLI 接 MCP 时，取决于所接 MCP：Playwright MCP 见 notes-github-copilot.md，chrome-devtools-mcp 见 notes-gemini-cli.md。
