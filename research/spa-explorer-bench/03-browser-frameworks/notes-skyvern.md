# Skyvern（Skyvern-AI/skyvern）

调研日期 2026-12-04。源码：shallow clone，HEAD `f45800904e`（2026-12-03T18:45:54-08:00），位于 ~/bench/src/skyvern/repo。

## 热度
- GitHub stars 23,605（ungh.cc；deps.dev 为 23,583）
- PyPI `skyvern` 上月下载量 9,174（pypistats）

## 维护状态
- version 1.0.58（pyproject 第 3 行），PyPI 发布于 2026-11-15T00:18:00Z
- 许可证 AGPL-3.0：LICENSE 第 1 行是 “GNU AFFERO GENERAL PUBLIC LICENSE”
- README 第 593 行：核心逻辑都在开源仓库里，以 AGPL-3.0 发布，“with the exception of anti-bot measures available in our managed cloud offering”

## 底层引擎
- Playwright（Python）：pyproject 第 40 行与第 111 行均为 `playwright==1.61.0`；PyPI 元数据中放在 `local` 和 `server` 两个 extra 下
- `skyvern/webeye/` 下另有一批 `cdp_*.py` 模块（cdp_connection.py、cdp_discovery.py 等），用于连接已有浏览器。本次未深入核实这些模块的具体用途

## 页面表示
- 注入 `skyvern/webeye/scraper/domUtils.js` 构建元素树（`buildTreeFromBody` 在第 2584 行），给元素打 `unique_id` 属性（第 1951–1962 行）
- 可交互判定 `isInteractable` 在第 1251 行，会参考 `cursor: pointer`，包括 hover 样式带来的 pointer（第 1080–1106 行）
- 元素树由 `scraped_page.py` 第 66 行的 `json_to_html()` 序列化成 HTML
- prompt `skyvern/forge/prompts/skyvern/extract-action.j2` 的组成：
  - 第 3 行：“using the DOM elements given in the list{% if llm_screenshots_enabled %} and the screenshot of the website{% endif %}”
  - 第 8 行：“Each interactable element is tagged with an ID”
  - 第 36–37 行：“Clickable elements: {{ elements }}”
- 结论：给模型的是 HTML 化的元素列表加 ID，截图可选

## 定位方式
- 按元素 ID（`unique_id`）。domUtils.js 第 1887–1891 行用 `document.querySelector('[unique_id="…"]')` 取元素
- 另有基于截图的 computer-use 动作（forge/agent.py 第 525 行附近的 prompt 文案）

## 有没有探索模式
- 没有无任务探索。用命令 `grep -rn -i "explore\|crawl" skyvern --include=*.py` 检索，唯一命中的文件是 `skyvern/cli/mcp_tools/prompts.py`：
  - 第 515 行：“This is NOT a generic crawler.”
  - 第 990–999 行的 “Fallback: Explore Mode” 是 QA 提示词里的一个回退步骤，第 1 步就是 “Ask what behavior should be validated”，不是爬虫
- 未实跑：需要 LLM
