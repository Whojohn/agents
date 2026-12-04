# page-agent（alibaba/page-agent）

调研日期 2026-12-04。源码：shallow clone，HEAD `d8dd334487`（2026-11-18T20:12:33+08:00），位于 ~/bench/src/page-agent/repo。

## 热度
- GitHub stars 29,794（ungh.cc；deps.dev 为 29,744），仓库创建于 2025-09-23
- npm `page-agent` 月下载量 224,101（统计区间 2026-11-03..12-02）

## 维护状态
- 各包 version 都是 1.12.4（`packages/*/package.json`）
- npm `page-agent` 最新 1.12.4，发布于 2026-09-06T07:46:13Z（registry.npmjs.org）
- 许可证 MIT（README 徽章；npm license 字段）

## 底层引擎
- 不使用浏览器自动化框架，是页面内 JS。README Features 第一条：“No need for browser extension / python / headless browser. Just in-page javascript.”
- 跨页任务可以选装 Chrome 扩展，另有 MCP Server（Beta）
- 渊源：README 第 106–115 行写明 “DOM processing components and prompt are derived from browser-use”

## 页面表示
- 扁平化 DOM 树加可交互元素编号，即 browser-use 0.x 风格的 `[index]<tag>` 文本。实现在 `packages/page-controller/src/dom/dom_tree/index.js`（共 1745 行）
- 可交互判定 `isInteractiveElement`（第 699 行起）以 computed cursor 为主。第 695 行注释：“what actually worked best was just combining most things with computed cursor style”
- 第 901–940 行尝试 `getEventListeners`、`getEventListenersForNode`。注释说在 page.evaluate 环境里不可用，所以退回检查 onclick 等属性
- 视口范围：`dom/index.ts` 第 18 行 `DEFAULT_VIEWPORT_EXPANSION = -1`，即整页，不按视口裁剪；第 9–16 行有说明
  - 对比：browser-use 0.x 的 buildDomTree 会丢弃视口外超过 1000px 的元素（见已有结论）
- 第 1440–1444 行：`viewportExpansion === -1` 时，所有可交互节点都会得到 highlightIndex

## 定位方式
- 按索引：`packages/core/src/tools/index.ts` 第 94 行定义工具 `click_element_by_index`
- `packages/page-controller/src/actions.ts` 第 20–38 行：从 selectorMap 按 index 取出 DOM 引用（`node.ref`）后操作

## 感知实测（详见 perception-test.md）
做法：把 dom_tree/index.js 原样注入页面，参数照 `dom/index.ts` 第 77–87 行设置（viewportExpansion -1），唯一改动是关闭高亮。结果：
- 侧栏展开后，菜单可见路由 48/49（缺 /profile/index）；嵌套 5/5；子菜单标题 11/11
- 下拉选项 4/4 都有 index
- 对带 index 的节点调用 `element.click()`，select 的值随之改变。注意这一步没走 page-agent 自己的 `clickElement()`

## 有没有探索模式
- 没有。它是嵌入页面的任务型 agent，必须给自然语言指令
