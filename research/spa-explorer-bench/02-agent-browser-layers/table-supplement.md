# 补充：Manus / Perplexity Comet / 豆包 / 智谱 AutoGLM / Kimi / Cline 复核（说明书第 4 步-1）

- 调研日期：2026-12-04。方法同 table.md：静态阅读源码、官方文档、扩展包，**没有任何实测**。
- 详细证据：同目录 `notes-manus.md`、`notes-perplexity-comet.md`、`notes-doubao.md`、`notes-autoglm.md`、`notes-kimi.md`、`notes-cline-supplement.md`。扩展包下载在 `~/bench/src/crx-*/`，格式化副本的行号是格式化后的行号。
- 标“二手”的来自第三方报道，只作辅证。
- 本表替代 table.md 中 Manus、Comet、豆包、Kimi、AutoGLM 的“未查”状态，并升级 Cline 一行。

| # | agent | 热度依据（数据日期） | 底层 | 页面表示 | 定位方式 | 来源 |
|---|---|---|---|---|---|---|
| 14 | Manus（本地 Browser Operator 扩展 + 云端沙箱浏览器） | 扩展 500,000 users，v0.0.70，更新 2026-11-25（Chrome Web Store，2026-12-04 抓取）；ARR 超 1 亿美元（二手 TechCrunch，2025-12-29） | 本地：自研 Chrome 扩展，**直接 CDP（chrome.debugger）**。云端：Playwright 1.50 + 改过的 browser-use，**仅来自第三方字节码重建仓库，官方未确认** | 本地：页面转 markdown 文本 + 带 index 的可点击元素表（DOMSnapshot 扫描，最多 500 个）+ 带高亮框的截图。云端（重建代码）：browser-use 式 DOM 索引 + 截图 | 元素 index，或视口坐标（coordinateX/Y） | 扩展 CRX 0.0.70 `S6YxpfKc.js`（格式化后第 421、2243–2291、2495、2430、15086–15087、15690–15720、15877 行）；manus.im/docs/features/browser-operator.md；whit3rabbit/manus-open commit 9b619acaf requirements.txt 第 93 行、browser_actions.py 第 172–209 行（二手） |
| 15 | Perplexity Comet | 无官方用户数；第三方估计 300 万–1800 万 MAU（2026 Q1，互相矛盾，二手） | Chromium 系浏览器 + 内置隐藏扩展 "Agentic"（SquareX，二手）；控制接口**未核实** | **未核实**。旁证：官方称有 "tools for perceiving and interacting with web environments"；BrowseSafe 扫描页面 HTML；截图提问功能会读图中文字（Brave，二手） | **未核实** | perplexity.ai/hub/blog/the-new-comet-assistant（2025-11-06）；…/building-safer-ai-browsers-with-browsesafe（2025-12-02）；brave.com/blog/unseeable-prompt-injections（2025-10-21，二手） |
| 16 | 豆包（工作任务“操作电脑”、AI 浏览器、浏览器插件） | 插件约 10 万用户（搜索摘要，未直接抓取到，日期未知）；豆包整体用户数未核实 | 豆包 App：**未核实**（二手：隔离虚拟桌面 + 模拟键鼠）。插件 v1.38.0 无 debugger 权限，不是 CDP agent。关联：开源 UI-TARS-desktop 用 Puppeteer，**与豆包 App 的关系未核实** | 豆包 App：**未核实**。关联：doubao-1.5-ui-tars 和 UI-TARS-desktop 为截图输入 | 豆包 App：**未核实**。关联：坐标（`click(point=...)`；`page.mouse.click(x,y)`） | 凤凰网 2026-08-21、新浪 2026-10-28（均二手）；docs.volcengine.com/docs/82379/1536429（细节来自搜索摘要，未直接读到）；UI-TARS-desktop commit 3ac2cb8d `operator-browser/src/browser-operator.ts` 第 160–181、322–324 行；CRX 1.38.0 manifest |
| 17 | 智谱 AutoGLM（浏览器扩展） | 扩展 500,000 users，v0.1.6，更新 2026-06-29（Chrome Web Store，2026-12-04 抓取）；Open-AutoGLM 26,715 star，最后 push 2026-03-06（ecosyste.ms，2026-12-04） | **自研 Chrome 扩展，直接 CDP（chrome.debugger）**。开源 Open-AutoGLM 是手机 agent（ADB），不是浏览器 | **截图**（`Page.captureScreenshot`，只截视口；代码里没有 Accessibility/DOM 类 CDP 调用）。Open-AutoGLM：手机截图 | **坐标**（截图像素 → 视口坐标 → `Input.dispatchMouseEvent`）。Open-AutoGLM：0–1000 相对坐标 → ADB tap | CRX 0.1.6 `static/js/content.js`（格式化后第 1177–1185、1290–1311、1558–1580 行）；arxiv.org/abs/2411.00820；Open-AutoGLM commit 86f55382 `phone_agent/agent.py` 第 144 行、`actions/handler.py` 第 110–148 行 |
| 18 | Kimi（浏览器扩展 / WebBridge；OK Computer；Researcher） | 扩展 2,000,000 users，v2.0.37，更新 2026-11-15（Chrome Web Store，2026-12-04 抓取）；OK Computer 首发 2025-09-26，无用户数 | 扩展：**自研 Chrome 扩展 + 本地守护进程（127.0.0.1:10086，闭源二进制），直接 CDP**。OK Computer：**未核实**。Researcher（2025-06）：官方称 text-based browser | 扩展：**AX 树文本快照（`Accessibility.getFullAXTree`，aria 格式或 JSON）+ 截图**。OK Computer：**未核实** | 扩展：**`@eN` ref**（backendNodeId 映射）、CSS 选择器、语义 locator；底层点击为 `Input.dispatchMouseEvent`。OK Computer：**未核实** | CRX 2.0.37 `background.js`（格式化后第 1508、2005、2537、3237、3641–3667、5441、6024、6315 行）；kimi.com/help/kimi-browser-extension/kimi-browser-extension-how-it-works；MoonshotAI/kimi-code commit e5a18dfb `kimiWebbridge.ts` 第 28–30 行；moonshotai.github.io/Kimi-Researcher（2025-06-20） |
| 9′ | Cline（复核，替代 table.md 第 9 行） | GitHub 71,969 star；npm `cline` 70,152/周（沿用 table.md，数据日期同前） | **当前 commit 没有工具注册处向模型提供 `browser_action`**（静态证据）。历史实现是 puppeteer-core ^23.4.0，代码仍留在仓库里但只被设置面板使用 | 当前：不适用。遗留 BrowserSession：**截图**（`page.screenshot`，仅视口） | 当前：不适用。遗留 BrowserSession：**坐标**（`page.mouse.click(x,y)`） | cline/cline commit fa6a3452（2026-12-01，VS Code 4.1.28）：注册处 `sdk/packages/core/src/extensions/tools/definitions.ts` 第 955–1019 行（无 browser）；`apps/vscode/src/shared/tools.ts` 第 18 行（仅死枚举）；`BrowserSession.ts` 第 441–446、528–541 行；docs.cline.bot/tools-reference/browser-automation |

## 一眼看结论
- 这批国内/新进入者里，**直接用 chrome.debugger 的扩展**占多数：Manus、AutoGLM、Kimi 三家都有扩展包可证；Comet、豆包 App 无法证实。
- 页面表示分两派：AutoGLM = 纯截图 + 坐标；Kimi = AX 树文本 + ref；Manus = markdown 文本 + index + 高亮截图。
- 没有任何一家被证实使用 Playwright 驱动用户的真实浏览器；Manus 云端的 Playwright 只有非官方重建代码作证。

## 未核实项
- Comet：全部三项。豆包 App：全部三项。Kimi OK Computer：全部三项。Manus 云端：官方确认。
- 数字类：豆包整体用户数、Kimi 整体用户数、Comet 用户数；豆包插件 10 万用户未直接抓取到。
- 阻塞：`cdn.kimi.com` 的 skill 包 403；`hub-prod.perplexity.ai` 域名不可解析（改用 www.perplexity.ai 可读）；Chrome Web Store 豆包页面 WebFetch 重定向过多。
