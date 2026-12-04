# UI-TARS（模型）与 UI-TARS-desktop（含 Agent TARS）

调研日期 2026-12-04。源码（shallow clone）：
- bytedance/UI-TARS-desktop HEAD `3ac2cb8d94`（2026-10-09T09:29:51+08:00），位于 ~/bench/src/ui-tars-desktop/repo
- bytedance/UI-TARS HEAD `582f3a7ea5`（2025-09-05T11:28:26+08:00），位于 ~/bench/src/ui-tars/repo

## 热度
- UI-TARS-desktop stars 39,596（ungh.cc；deps.dev 为 39,590）
- UI-TARS stars 11,705（deps.dev 为 11,698）
- npm 月下载量（统计区间 2026-11-03..12-02）：`@agent-tars/cli` 4,586；`@ui-tars/sdk` 2,801
- PyPI `ui-tars` 上月下载量 4,249
- stars 很高，但 npm 下载量在本表各方案中最低

## 维护状态
- UI-TARS-desktop：
  - 默认分支最后提交 2026-10-09
  - `multimodal/agent-tars/cli/package.json` 写 version 0.3.1，npm `@agent-tars/cli` 0.3.1 发布于 2026-10-08
  - 桌面应用 `apps/ui-tars/package.json` 写 version 0.2.4
  - 许可证 Apache-2.0（LICENSE）
- UI-TARS（模型仓库）：
  - 默认分支最后提交 2025-09-05；ungh 显示 pushedAt 为 2026-01-27，可能是推到了其他分支
  - repos.ecosyste.ms 显示 archived=True（raw/ecosystems_archived.txt）
  - 许可证 Apache-2.0

## 底层引擎
- Agent TARS 的浏览器层用 `@agent-infra/browser`，依赖 `puppeteer-core` 24.7.2（`packages/agent-infra/browser/package.json`）
- DOM 工具来自 `@agent-infra/mcp-server-browser` 1.2.29，同样依赖 puppeteer-core 24.7.2
- UI-TARS 桌面应用有几种 operator：
  - `browser-operator`（基于 @agent-infra/browser）
  - `nut-js`（基于 `@computer-use/nut-js` ^4.2.0，用于本机桌面）
  - adb、browserbase（目录见 `packages/ui-tars/operators/`）

## 页面表示（Agent TARS 有三种模式）
`multimodal/agent-tars/interface/src/core.ts` 第 14–18 行定义了 `BrowserControlMode = 'dom' | 'visual-grounding' | 'hybrid'`，第 46 行默认值为 `'hybrid'`：
- **dom**：由 `@agent-infra/mcp-server-browser` 注入 buildDomTree（移植自 browser-use）
  - 调用参数为 `viewportExpansion: 0`（`packages/agent-infra/mcp-servers/browser/src/context.ts` 第 76–80 行）
  - 输出 `clickableElementsToString()`（第 86 行），并建立 selectorMap（第 87 行）
- **visual-grounding**：截图交给 VLM（UI-TARS）
- **hybrid**：`browser-hybrid-strategy.ts` 第 13–14 行说明，同时注册基于视觉的 GUI Agent 工具和基于 DOM 的 MCP Browser 工具

UI-TARS 模型本身：
- 输入是截图：`codes/ui_tars/prompt.py` 第 3 行 “You are a GUI agent. You are given a task and your action history, with screenshots.”

## 定位方式
- dom 模式按索引：`browser_click` 等工具配合 selectorMap
- 视觉模式按坐标：
  - `browser-gui-agent.ts` 第 103 行 `click(point='<point>x1 y1</point>')`
  - UI-TARS prompt.py 第 13 行使用同一格式
  - UI-TARS README 第 18 行：Qwen2.5-VL 系列使用绝对坐标

## 对本项目的推断（只读了代码，未实跑）
- dom 模式下 `viewportExpansion: 0` 只保留视口内的元素。侧栏展开后会超出视口，视口外的菜单项预计看不到（未实测）
- 视觉模式依赖 VLM，本环境没有 key，无法测试
