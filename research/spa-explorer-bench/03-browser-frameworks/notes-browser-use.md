# browser-use（browser-use/browser-use），含 browser-harness

调研日期 2026-12-04。源码（均为 shallow clone）：
- browser-use HEAD `f109c3840b`（2026-12-02T00:06:29-08:00），位于 ~/bench/src/browser-use/repo
- browser-harness HEAD `83bd754882`（2026-11-29T17:21:03-08:00），位于 ~/bench/src/browser-harness/repo

已有结论：browser-use 1.0.11 通过 browser-harness / cdp-use 直连 CDP；2025-08-14 起不再用 Playwright；2026-11-04 删掉了旧 DOM 引擎；没有探索模式。以下只补充新信息。

## 热度
- GitHub stars：browser-use 122,684（deps.dev 为 122,175）；browser-harness 19,365；browser-use/web-ui 16,672
- PyPI 上月下载量（pypistats recent）：
  - browser-use 8,136,023
  - browser-harness 9,257,962
  - cdp-use 14,437,898

## 维护状态
- 仓库 pyproject 第 5 行写 version = "1.0.11"，第 7 行写 license = "MIT"
- PyPI 上最新正式版是 1.0.9（2026-11-26T23:16:49），近期版本为 1.0.5 → 1.0.6 → 1.0.7 → 1.0.8rc1 → 1.0.8 → 1.0.9
- 也就是说，已有结论里的 1.0.11 是仓库版本，截至 2026-12-04 尚未发布到 PyPI
- pyproject 第 19 行锁定依赖 `browser-harness==0.1.14`；第 30 行注释说明它会带入 cdp-use、fetch-use、websockets
- browser-harness：PyPI 版本 0.1.15（2026-11-25），MIT（pyproject 第 7、11 行），依赖 `cdp-use==1.4.5`（第 25 行）
- browser-harness README 开头的 NOTE：“Browser Harness is now the engine inside Browser Use.”

## 底层引擎
- 直连 CDP（browser-harness daemon + cdp-use）。README 第 42 行：“the model does it in a real browser by writing Python: one persistent REPL, the browser-harness helpers and raw Chrome DevTools Protocol (CDP)”

## 模型收到的页面表示（1.0 与 0.x 完全不同）
默认模式（`mode='default'`）不自动给出页面状态，由模型自己写代码去取：
- `browser_use/agent/prompt.py` 第 18 行：“Prefer the accessibility tree for discovery: cdp('Accessibility.getFullAXTree')['nodes'] has role, name and backendDOMNodeId”
- 第 15 行：用 `screenshot()` 截取视口给模型看
- 第 26 行：“Use js(...) for DOM extraction. Use screenshots for visual questions”

ultrafast 模式（`mode='ultrafast'`）：
- README 第 182 行：“acts on accessibility-tree ids”；在 bu-fast 和 bu-ultrafast 模型上默认开启（`agent/service.py` 第 313–315 行）
- 实现在 `browser_use/ax.py`：`state()` 在第 490 行，调用 `Accessibility.getFullAXTree`（第 467 行）
- 只有 role 属于 `CONTROLS` 集合（第 27–30 行），或者“可聚焦且有名字、值或可编辑”的节点，才被列为控件（第 549–556 行）。CONTROLS 的内容是：button、link、textbox、searchbox、combobox、listbox、option、checkbox、radio、switch、slider、spinbutton、tab、menuitem、menuitemcheckbox、menuitemradio、treeitem
- 控件 id 就是 `backendDOMNodeId`（第 548 行）

## 元素定位方式
- 默认模式由模型自己写：用 backendNodeId 调 `DOM.getBoxModel` 求中心点，再 `click_at_xy`，即坐标点击（prompt.py 第 18–21 行附近的示例；第 14 行 `click_at_xy(x, y)`）
- ultrafast：`bu.click(id)`，内部先 `_point(id)` 再 `_click_at(x, y)`，即按 backendDOMNodeId 求坐标后点击（ax.py 第 805–811 行）

## 对本项目的推断（只读了代码，未实跑）
- Element UI 下拉选项和子菜单标题在 AX 树里分别是 `listitem` 和 generic，二者都不在 CONTROLS 集合里，也通常不可聚焦。所以 ultrafast 的 `state()` 很可能不会把它们列为可操作控件
- 这一点没有运行验证。browser-use 1.0 的 `state()` 依赖 browser-harness daemon，本次没有测（见 perception-test.md 的“未测”项）
- 已有结论中“0.13 感知层 34/49”测的是 1.0 之前已被删除的旧 DOM 引擎，不能代表 1.0

## 有没有探索模式
- 没有新发现，维持已有结论：没有探索模式，必须给任务
