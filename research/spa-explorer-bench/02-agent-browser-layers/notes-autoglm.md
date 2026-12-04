# 智谱 AutoGLM（Z.ai / 智谱清言；含 Open-AutoGLM）

调研日期 2026-12-04。没有做任何实测。AutoGLM 有三个东西，别混：(1) 浏览器扩展 AutoGLM Web / 沉思；(2) 开源 Open-AutoGLM（**手机 agent，不是浏览器**）；(3) 2024 论文。

## 热度
- Chrome Web Store "AutoGLM"（id jelniggicmclhfgnlapbkgfibmgelfnp）：500,000 users，版本 0.1.6，最后更新 2026-06-29（2026-12-04 WebFetch https://chromewebstore.google.com/detail/autoglm/jelniggicmclhfgnlapbkgfibmgelfnp ）。
- Open-AutoGLM（zai-org/Open-AutoGLM）：26,715 star，最后 push 2026-03-06（repos.ecosyste.ms API，2026-12-04 查询；与 table.md 的 26.7k 一致）。
- MIT AI Agent Index 对 AutoGLM 无用户数。

## 1. 浏览器扩展（Chrome 扩展包 0.1.6，静态阅读）
- 包在 `~/bench/src/crx-autoglm/x/`，格式化副本 `~/bench/src/crx-autoglm/pretty/content.js`（行号是格式化后的）。manifest 权限含 `debugger`、`scripting`、`tabs`、`cookies`、`webNavigation`，host `<all_urls>`。
- **底层：自研扩展，直接 CDP（chrome.debugger）**，不是 Playwright/Puppeteer。
  - content.js 第 1177–1185 行 `chrome.debugger.attach(t, "1.3", ...)`。
  - 第 1290–1311 行 `Input.dispatchMouseEvent`，x、y 取整后直接发；第 1317–1318 行 `Input.insertText`；`Input.dispatchKeyEvent`。
  - 整个 background.js、content.js 里的 CDP 调用只有 `Page.captureScreenshot`、`Input.*` 三类（grep 结果），**没有 `Accessibility.*`、`DOM.*`、`DOMSnapshot.*`**。
- **页面表示：截图**。第 1558–1580 行：`chrome.scripting.executeScript` 取 `innerWidth/innerHeight/devicePixelRatio`，再 `Page.captureScreenshot`（png，`captureBeyondViewport:false`，即只截视口）；第 1124–1137 行保存 `viewportWidth/Height` 与 `screenshotWidth/Height` 的映射，用于把模型给的坐标换回视口坐标。
- **定位：坐标**（截图像素坐标 → 视口坐标 → `Input.dispatchMouseEvent`）。
- 局限：模型实际 prompt 文本没抓到；是否另外把页面文本传给模型 **未核实**（扩展 UI 有 "页面对话/总结" 功能，另有 getCurrentState、click/type/scroll/hover/drag 等动作名，见 locale JSON）。
- 论文 arXiv 2411.00820（2024-10-28，https://arxiv.org/html/2411.00820v1 ，WebFetch）：Web 端通过 Qingyan Browser Plugin（Chrome/Edge）提供；planner 输出自然语言 `element_description`，grounder 返回像素坐标（示例 `find_coordinates_by_instruction` 返回 "[823,684]"）；强调高分辨率视觉输入。与扩展包的静态证据一致（论文是 2024 版，扩展是 2026 版，细节是否沿用以扩展包为准）。

## 2. Open-AutoGLM（手机 agent）
- 源码 `~/bench/src/open-autoglm/repo`，commit 86f55382，2026-03-06。
- README_en.md 第 26 行："controls devices via ADB (Android Debug Bridge), perceives screens using vision-language models"；另支持 HarmonyOS（`phone_agent/hdc/`）和 iOS（`ios.py`、`phone_agent/xctest`）。
- 页面表示：截图（`phone_agent/agent.py` 第 144 行 `device_factory.get_screenshot`，第 158、167 行把 `image_base64` 放进消息）。
- 定位：相对坐标 0–1000，换算成像素后 ADB tap（`phone_agent/actions/handler.py` 第 110–115 行 `_convert_relative_to_absolute`，第 130–148 行 `_handle_tap`）。
- 没有浏览器层。README 中 "Open Chrome browser" 只是示例任务（第 178 行），即用手机截图 + 点击去操作手机上的 Chrome。

## 3. 其他
- AutoGLM 沉思（2025-03，ifanr 报道，二手）：桌面端 agent，通过智谱清言浏览器插件操作 Chrome；我没找到官方技术文档。

## 汇总
- 底层：扩展 = 自研，直接 CDP；开源版 = ADB（手机）。
- 表示：截图（扩展包代码 + 论文 + Open-AutoGLM 代码一致）。
- 定位：坐标。
