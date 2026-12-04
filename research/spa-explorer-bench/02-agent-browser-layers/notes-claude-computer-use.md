# Claude computer use（Anthropic API）及同期的 browser use tool

调研日期 2026-12-04。文档用 `curl` 下载到 `~/bench/src/docs/`，下文行号均为该文件中的行号。

## 热度
- 没有公开的用量数据（未核实），按说明书点名纳入。

## A. computer use tool（`computer_toolset_20260801`）
- 文档：https://platform.claude.com/docs/en/agents-and-tools/tool-use/computer-use-tool.md（本地文件 `claude-computer-use-tool.md`）。
- **底层**：客户端工具集，由开发者自己的环境执行，例如 Xvfb 虚拟显示（第 444 行）。参考实现是 anthropic-quickstarts 的 `computer-use-demo`，git commit 4a4224bd（2026-11-06）：
  - `computer-use-demo/computer_use_demo/tools/computer.py` 第 126 行使用 `xdotool`；
  - 第 259–264 行用 `gnome-screenshot`，没有时回退到 `scrot` 截图；
  - Dockerfile 第 12 行安装 xdotool。
  - 不涉及 Playwright/CDP，是操作系统层面的鼠标键盘。
- **页面表示**：只有截图。第 739 行：`screenshot` "Capture the full display and return it as an image"；`zoom` 可以按区域放大（第 740 行）。
- **定位方式**：坐标。第 755 行："Coordinates are in screenshot pixels"；`left_click.coordinate: [x, y]`（第 741 行）。
- **没有 role 的可点击 div**：截图表示与 DOM、role 无关，元素只要渲染在屏幕上就可见、可以按坐标点击。依据是第 739 和 741 行的定义。
- **视口外元素**：截图只覆盖当前显示内容，视口外元素要先 `scroll`（第 747 行）才能看到。

## B. browser use tool（`browser_toolset_20260801`，2026 年新增）
- 文档：
  - https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-tool.md（本地 `claude-browser-use-tool.md`）；
  - SDK 文档 https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-sdk.md（本地 `claude-browser-use-sdk.md`）。
- **底层**：同样是客户端工具集，浏览器自动化由应用自己实现（第 40 行："Your application runs every call against its own browser automation"）。
  - SDK 提供抽象类 `BetaAbstractBrowserToolset20260801`，driver 由开发者写（SDK 文档第 199 行）。
  - 文档推荐用 Playwright 一类的库实现（SDK 文档第 34、364 行）。
  - 官方示例 driver 走原生 CDP（SDK 文档第 38 行；`anthropic-quickstarts/browser-toolset/python/cdp_browser.py`）。
- **页面表示**：
  - 第 38 行："through its structure (the accessibility tree, elements, forms, and tabs) and through screenshots and viewport coordinates"。
  - `read_page` 的规格（第 1208 行）："Return the page's accessibility tree as text with each element tagged with a reference such as `[ref_2]`. With `filter` omitted, return every visible element; with "interactive", only visible interactive elements; with "all", also elements outside the viewport."
- **定位方式**：target 可以是 `{"type":"ref"}` 或 `{"type":"coordinate", x, y}`（第 1110–1117 行，坐标为视口像素）。
- **没有 role 的可点击 div**：协议没有规定，取决于 driver 实现（未核实）。官方示例 driver 用选择器 `'h1, h2, h3, a[href], button, input, select, textarea, [role=button], [role=link]'`（cdp_browser.py 第 273 行），不会收录没有 role 的 div。但该示例自称 "isn't production code"（SDK 文档第 38 行）。
- **视口外元素**：按规格，filter="all" 才包含（第 1208 行）；filter 省略或为 interactive 时只给可见元素。
