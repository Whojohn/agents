# Cline 补充核实：当前最新开源代码是否还向模型提供 browser_action

调研日期 2026-12-04。静态阅读，没有运行。

## 版本
- 源码：`~/bench/src/cline-latest/repo`，`git clone --depth 1 https://github.com/cline/cline`。
- commit `fa6a3452b84b64cf6b04c59aebdb42f1386c540a`（2026-12-01，"Ship third-party notices in the JetBrains standalone package (#15892)"），与 notes-cline.md 是同一个 commit。
- VS Code 扩展 `apps/vscode/package.json` 版本 4.1.28；CLI `apps/cli/package.json` 版本 3.0.76。

## 结论
**在该 commit 中，没有任何工具注册处向模型暴露 `browser_action`。** 它只剩一个死枚举值和一批浏览器连接设置/UI 代码。这是静态结论；如果有我没扫到的动态注入（例如运行时拼接的工具名），无法排除。

## 证据
1. 现行工具注册处是 SDK 的 `createDefaultTools`：`sdk/packages/core/src/extensions/tools/definitions.ts` 第 955–1019 行。它依次注册 `read_files`（第 975–977 行）、`search_codebase`、`run_commands`、`fetch_web_content`、`editor`（或 `apply_patch`）、`skills`、`ask_question`、`submit_and_exit`。各工具的 `name:` 在第 275、372、530、576、670、719、789、854、886 行。**没有 browser 工具。**
2. 执行器名单 `HubToolExecutorName`（`sdk/packages/shared/src/hub.ts` 第 990–1000 行）：readFile、search、bash、webFetch、editor、applyPatch、skills、askQuestion、submit，同样没有 browser。
3. VS Code 扩展走 SDK：`apps/vscode/src/sdk/vscode-session-host.ts` 第 120–131 行在往 SDK 的 `toolExecutors` 里塞 editor/applyPatch/readFile，并显式把 `bash` 置空，注释引用 `createDefaultTools()`。没有 browser 执行器。
4. 旧工具名 `browser_action` 只剩 `apps/vscode/src/shared/tools.ts` 第 18 行的枚举 `BROWSER = "browser_action"`。`ClineDefaultTool` 在 `apps/` 和 `sdk/` 下只有这个文件引用（grep `ClineDefaultTool`），没有任何地方用 `ClineDefaultTool.BROWSER`。
5. 其余 `browser_action` 字符串只出现在：消息类型/UI（`shared/ExtensionMessage.ts`、`shared/proto-conversions/cline-message.ts`、`webview-ui/.../BrowserSessionRow.tsx` 等，用于回放历史任务）、一条 prompt 文案（`apps/vscode/src/core/prompts/responses.ts` 第 241 行："If the last tool was a browser_action, the browser has been closed ..."）和 dev 命令（`apps/vscode/src/dev/commands/tasks.ts` 第 249–265 行，造假数据）。
6. `BrowserSession`（`apps/vscode/src/services/browser/BrowserSession.ts`）仍在，但仅被 `core/controller/browser/*.ts`（discoverBrowser、testBrowserConnection、getDetectedChromePath、relaunchChromeDebugMode 等设置面板用的接口）实例化，没有被任何工具调用 `click`/`launch`。
7. `apps/vscode/src/core/prompts/` 下只有 `responses.ts` 和 `__tests__`，没有工具 schema/系统提示词。
8. 官方文档 https://docs.cline.bot/tools-reference/browser-automation （WebFetch，2026-12-04）：页面的内置工具表列了 9 个工具，没有 `browser_action`，也没有写截图/坐标/Puppeteer；只提到旧文档里有 XML 风格的旧工具名（二手转述，未逐字核对）。

## 如果工具存在，它用什么（历史实现，代码仍在）
- 截图：`BrowserSession.ts` 第 441–446 行 `this.page.screenshot(...)`（webp 或 png，只截视口）。
- 坐标：`click(coordinate)` 第 528–541 行 `page.mouse.click(x, y)`。
- puppeteer-core：`apps/vscode/package.json` 第 537–538 行（`puppeteer-chromium-resolver ^23.0.0`、`puppeteer-core ^23.4.0`）。

## 与 notes-cline.md / table.md 的关系
- 原结论“未核实（找不到调用点）”可以升级为：**当前 commit 没有注册处，不向模型提供 browser_action**（静态证据）。原表里的“截图 + 坐标”只描述遗留的 BrowserSession 实现，对当前版本的模型不适用。
- 局限：本地 clone 是 depth 1，没法查哪次提交移除了工具；也没验证通过 MCP 接浏览器的情况。
