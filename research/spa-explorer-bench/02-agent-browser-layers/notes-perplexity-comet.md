# Perplexity Comet（闭源，Chromium 系浏览器）

调研日期 2026-12-04。没有做任何实测。**底层、页面表示、定位方式在公开资料里都没有找到官方说明，全部标未核实。**

## 热度
- 用户数没有官方数字。MIT AI Agent Index 的 Comet 条目写 "No user counts"（https://aiagentindex.mit.edu/2025/comet ，WebFetch）。
- 第三方估计互相矛盾（辅证，均未核实）：Similarweb 约 300 万 MAU（2026 Q1，经 tech-insider.org 转述）；presenc.ai 约 1800 万（同期）。来源是 WebSearch 摘要，原文未逐段核对。
- 发布时间：2025-07-09（TechCrunch https://techcrunch.com/2025/07/09/perplexity-launches-comet-an-ai-powered-web-browser/ ）；2026-03-23 起对所有用户免费（单一第三方评测站，未核实）。

## 官方资料里能确认的
- Perplexity 博客 "The new Comet Assistant"（2025-11-06，https://www.perplexity.ai/hub/blog/the-new-comet-assistant ，WebFetch）：写了 "new tools for perceiving and interacting with web environments"、跨标签页、在浏览器里执行任务前先问用户；**没有**写截图、DOM、AX 树、模型名。
- Perplexity BrowseSafe 博客（2025-12-02，https://www.perplexity.ai/hub/blog/building-safer-ai-browsers-with-browsesafe ）：写 "given a page's HTML, does it contain malicious instructions aimed at the agent?"、工具返回的原始内容会先过 BrowseSafe。说明**至少有一部分工具把页面 HTML 交给 agent 链路**，但没有说主观察是不是 HTML，也没有写定位方式。
- Comet 是 Chromium 浏览器，支持 Chrome 扩展：TechCrunch 报道（辅证，二手）。

## 第三方安全研究（辅证）
- Brave（2025-10-21，https://brave.com/blog/unseeable-prompt-injections/ ，WebFetch）：Comet 的"截图提问"功能会从图片里提文字（作者推测是 OCR，"we can't tell for sure since the Comet browser is not open-source"）。这只证明有截图输入通道，不证明 agent 浏览用截图。
- Brave（2025-08，https://brave.com/blog/comet-prompt-injection/ ）："Summarize the current webpage" 会把页面文本（含隐藏文本）喂给模型。是摘要功能，不是 agent 操作。
- SquareX（2025-11-19，经 SiliconANGLE/HelpNetSecurity 等转述）：Comet 内置两个隐藏扩展 "Analytics" 和 "Agentic"，并有 `chrome.perplexity.mcp.addStdioServer` 私有 API。说明 agent 逻辑在内置扩展里，但**没有说明它用 chrome.debugger/CDP 还是别的方式**。Perplexity 对该研究有争议。

## 汇总
- 底层：Chromium 魔改浏览器 + 内置（隐藏）扩展，具体控制接口 **未核实**（不是 Playwright 的证据没有，也无证据是）。
- 页面表示：**未核实**（HTML 扫描、截图通道各有一处旁证，但不是 agent 观察格式的证据）。
- 定位方式：**未核实**。
- 源码不公开，无法进一步取证。
