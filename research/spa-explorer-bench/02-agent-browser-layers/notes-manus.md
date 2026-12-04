# Manus（闭源；Meta 收购公告 2025-12-29）

调研日期 2026-12-04。没有做任何实测。Manus 有两条浏览器路径：云端沙箱浏览器、本地 Browser Operator 扩展。

## 热度
- Chrome Web Store 的 "Manus AI Browser Operator"：500,000 users，版本 0.0.70，最后更新 2026-11-25（2026-12-04 WebFetch 抓取 https://chromewebstore.google.com/detail/cecngibhkljoiafhjfmcgbmikfogdiko ）。
- ARR 超过 1 亿美元、"millions of users"：来自 Manus 公开说法，经第三方报道转述（辅证，TechCrunch https://techcrunch.com/2025/12/29/meta-just-bought-manus-an-ai-startup-everyone-has-been-talking-about 的搜索摘要，原文未逐段核对）。没有可核实的 MAU。
- Sacra 称 2026-04 中国阻止收购、2026-06 与 Meta 拆分，估计年化收入 4.5 亿美元：Sacra 是二手研究站，**未核实**，不采信。

## 路径 A：本地 Browser Operator 扩展（官方文档 + 扩展包）
- 官方文档 https://manus.im/docs/features/browser-operator.md ：浏览器扩展，"Manus works in a dedicated tab"，"uses your logged-in sessions"，Chrome 和 Edge；文档**没有**写 CDP、截图、DOM、ref。另有 Cloud Browser："Isolated, sandboxed cloud environment"。
- 扩展包（CRX 0.0.70，buildTime 2026-11-25，下载到 `~/bench/src/crx-manus/x/`；格式化副本 `~/bench/src/crx-manus/pretty/S6YxpfKc.js`，行号是格式化后的）：
  - manifest 权限含 `debugger`、`tabs`、`tabGroups`、`cookies`、`scripting`，host `<all_urls>`。
  - 第 421 行 `chrome.debugger.attach(n, "1.3", ...)`；第 447 行 `chrome.debugger.sendCommand`。**底层是直接 CDP（chrome.debugger），不是 Playwright/Puppeteer**。
  - 点击/键盘：第 2243–2291 行 `Input.dispatchMouseEvent`，第 1604、1953 行 `Input.dispatchKeyEvent`，第 1968 行 `Input.insertText`。
  - 页面扫描：第 2495 行 `DOMSnapshot.captureSnapshot` 找可点击候选（最多 500 个，按 paintOrder 和位置排序，第 2564–2578 行）；用 `data-manus_clickable` / `data-manus_click_id` 属性标记（第 2430、15086–15087 行）。
  - 返回给上层的结构（第 15690–15720 行）：`markdownContent`（页面转成 markdown 文本）、`elements`（带 index）、`elementRects`、`elementHashes`；还有“带高亮框的截图”（第 15877 行 `getHighlightedSnapshot`）和视口截图（第 15920 行 "Captured viewport screenshot via CDP"）。
  - 动作参数里有 `coordinateX/coordinateY`（第 2014、2232、15443 行）。

## 路径 B：云端沙箱浏览器（只有第三方重建代码，辅证）
- `whit3rabbit/manus-open`（`~/bench/src/manus-open/repo`，commit 9b619acaf，2025-03-31）。自述 README 第 7 行："The code is reconstructed from bytecode with Claude 3.7's help"，即**非官方源码、由字节码重建**，只能作辅证。
  - requirements.txt 第 93 行 `playwright==1.50.0`；仓库内带一份修改过的 `browser_use/`（`browser_use/browser/browser.py` 第 7–9 行 import playwright）。
  - `app/tools/browser/browser_actions.py` 第 172–209 行：click 接受 `index`（按可点击元素下标）或坐标，二者都没有则报错；第 402 行 `page.screenshot(full_page=True)`。
- TechCrunch（2025-03-12，二手）报道 Browser Use 是驱动 Manus 的工具之一，Browser Use 联合创建者称下载量一周内从约 5,000 升到 28,000/天。https://techcrunch.com/2025/03/12/browser-use-one-of-the-tools-powering-manus-is-also-going-viral （搜索摘要，原文未逐段核对）。
- 官方博客 https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus 只提到工具命名前缀 browser_* 等，没有写浏览器实现（搜索摘要）。

## 汇总
- 底层：本地 = 自研 Chrome 扩展，直接 CDP（chrome.debugger）；云端 = Playwright + 改过的 browser-use（仅第三方重建代码，官方未确认）。
- 页面表示：本地 = 页面 markdown 文本 + 带 index 的可点击元素表 + 高亮截图；云端（重建代码）= browser-use 式 DOM 索引 + 截图。
- 定位：元素 index，或视口坐标。
- 未核实：官方是否确认云端用 Playwright/browser-use；模型实际收到的 prompt 文本格式（上面只是扩展内部数据结构）。
