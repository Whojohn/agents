# ChatGPT agent / ChatGPT Atlas（OpenAI，闭源）

调研日期 2026-12-04。所有内容来自官方页面（经 WebFetch 或 curl 获取），没有源码。

## 热度
- ChatGPT 每周活跃用户：2026-02 为 9 亿，2025-10 为 8 亿。来源是第三方报道 TechCrunch https://techcrunch.com/2026/02/27/chatgpt-reaches-900m-weekly-active-users ，文中引用 OpenAI 公布的数字，OpenAI 原文未直接核实。
- 2026 年中有多家媒体报道突破 10 亿，日期互相矛盾（第三方，未核实）。
- 这是 ChatGPT 整体用户数，不是 agent 或 Atlas 的单独用户数。agent 和 Atlas 的单独数字**未核实**。

## ChatGPT agent（2025-07-17 发布）
- https://openai.com/index/introducing-chatgpt-agent/ 说 agent 的工具有："a visual browser that interacts with the web through a graphical-user interface"、"a text-based browser for simpler reasoning-based web queries, a terminal, and direct API access"。
- 系统卡 https://deploymentsafety.openai.com/chatgpt-agent 第 1 节提到 "Operator's capacity to execute tasks through a remote visual browser environment"；但系统卡没有写感知方式和操作方式（WebFetch 读了前 100000 字符）。
- visual browser 来自 Operator/CUA 的能力。https://openai.com/index/computer-using-agent/（2025-01-23）写道：
  - "Screenshots from the computer are added to the model's context"
  - "CUA processes raw pixel data"
  - "uses a virtual mouse and keyboard"
  - "without using OS-or web-specific APIs"
  
  该文没有明确写“坐标”。

## ChatGPT Atlas（OWL 架构，2025-10-30）
- https://openai.com/index/building-chatgpt-atlas/ 的 "Agent mode: Special cases" 一节写道：
  - computer use 模型以 "a single image of the screen as input"；
  - `<select>` 等下拉框会 "render outside the tab's bounds in separate windows"，所以 OpenAI 把弹出层 "back into the main page image at the correct coordinates"；
  - agent 生成的输入事件 "directly to the renderer, never through the privileged browser layer"。
- 浏览器本体是 Chromium：通过 OWL 把 Chromium browser process 放到 Atlas 主进程之外，两边用 Mojo IPC 通信（同一文章，WebSearch 摘要）。

## 2026 年的现状
- ChatGPT 桌面 app 有内置浏览器，并提供 "Computer Use in the browser"。见 https://learn.chatgpt.com/docs/browser.md（本地 `codex-browser.md`）：
  - 第 130–135 行："open pages, click, type, inspect rendered state, take screenshots"；
  - 第 250–251 行：Developer mode 提供 CDP。
- Atlas 与这个桌面内置浏览器是什么关系，**未核实**。

## 汇总
- 底层：自研。agent 用远程 visual browser；Atlas 基于 Chromium + OWL。没有证据显示用了 Playwright、Puppeteer 或 browser-use，但官方也没有否认（未核实）。
- 页面表示：visual browser 和 Atlas agent mode 都是**截图**（CUA 原文；Atlas 原文 "single image of the screen"）。text-based browser 返回什么格式，**未核实**。
- 定位方式：Atlas 原文只说弹出层会合成到图像中 "at the correct coordinates"。CUA 原文只说 "virtual mouse and keyboard"。坐标点击合理但**未直接核实**。同源的 OpenAI computer use API 用的是 x/y 坐标，见 notes-openai-computer-use.md。
- 没有 role 的可点击 div：截图表示与 role 无关，元素渲染出来就能看到。Atlas 还专门把原生 `<select>` 弹出层合成进截图，这是它相对 DOM/AX 表示的不同之处（原文）。
- 视口外元素：Atlas 原文是 "a single image of the screen"，可推断只覆盖视口，视口外元素需要滚动。没有更细的来源。
