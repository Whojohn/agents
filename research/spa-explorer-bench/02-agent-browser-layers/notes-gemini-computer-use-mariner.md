# Gemini computer use（Gemini API）与 Project Mariner

调研日期 2026-12-04。

## 热度
- Gemini API 的 computer use 没有公开用量（未核实），按说明书点名纳入。
- Project Mariner 已于 **2026-05-04 关停**。这是第三方报道，例如 https://www.androidheadlines.com/2026/05/google-shuts-down-project-mariner-ai-agent.html 、https://www.gigazine.net/gsc_news/en/20260507-google-shuts-down-project-mariner ；报道说能力并入了 Gemini Agent 和 Gemini API。
- 实测：`curl -sSL -o /dev/null -w "%{http_code} %{url_effective}" https://deepmind.google/models/project-mariner/` 输出 `200 https://deepmind.google/`，原页面已经重定向到 DeepMind 首页。

## Gemini API computer use tool
- 文档：https://ai.google.dev/gemini-api/docs/computer-use （用 curl 取 `.md.txt` 时被重定向到 https://aistudio.google.com/docs/computer-use.md ，本地文件 `~/bench/src/docs/gemini-computer-use.md`）。
- **底层**：客户端执行，文档用 **Playwright** 作为示例 handler（第 179、204–228 行）。参考实现是 `google/computer-use-preview`，commit 77c9797e（2026-07-28）：
  - `requirements.txt` 第 4 行 `playwright==1.55.0`，第 5 行 `browserbase==1.4.0`；
  - `computers/playwright/playwright.py` 第 153–157 行 `click_at` 调用 `self._page.mouse.click(x, y)`。
- **页面表示**：**截图**。
  - 文档第 9 行："Using screenshots, the model can "see" a"；
  - 参考实现 playwright.py 第 378 行 `self._page.screenshot(type="png", full_page=False)`，每步返回截图和 URL。
- **定位方式**：**归一化坐标**。
  - 文档第 424 行："scale them from the normalized 1000x1000 coordinates"；
  - 第 1317 行：click 的参数为 `y: int (0-999) x: int (0-999) intent: str`；
  - 参考实现 agent.py 第 581–585 行把坐标换算回像素：`x / 1000 * screen_size`。
- **没有 role 的可点击 div**：截图表示，与 role 无关。
- **视口外元素**：参考实现用 `full_page=False`（playwright.py 第 378 行），只截视口，视口外元素要先滚动。

## Project Mariner（已关停）
- 2024-12-11 的官方博客 https://blog.google/technology/google-deepmind/google-gemini-ai-update-december-2024/ 原话：
  - 它 "understand and reason across information in your browser screen, including pixels and web elements like text, code, images and forms"；
  - 并且 "uses that information via an experimental Chrome extension"。
- **底层**：浏览器扩展。
- **页面表示**：像素（截图）加 web elements。原文没有说是 DOM 序列化还是 AX 树。
- **定位方式**：**未核实**。
- **没有 role 的可点击 div、视口外元素**：**未核实**。
- 后继产品 Gemini Agent 的浏览器层：**未核实**。
