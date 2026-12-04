# Nanobrowser（nanobrowser/nanobrowser）

调研日期 2026-12-04。源码：shallow clone，HEAD `f24c0cb720`（2026-11-23T14:33:48+00:00），位于 ~/bench/src/nanobrowser/repo。

## 热度
- GitHub stars 14,456（ungh.cc；deps.dev 为 14,462）
- 没有找到对应的 npm 或 PyPI 包，发布渠道是 Chrome 扩展。Chrome Web Store 安装量未核实

## 维护状态
- package.json 第 3 行 version 0.3.0
- 许可证 Apache-2.0（LICENSE）
- 代码结构已经重写：用 wxt 构建，`src/browser-control/` 是新的浏览器控制层；仓库里已没有旧版 buildDomTree 一类的文件，只按文件名搜索确认过，未逐行比对

## 底层引擎
- 浏览器扩展，通过 `chrome.debugger` 发 CDP 命令，用 puppeteer-core 跟踪 frame
  - README 第 143 行：“The layer talks to the page only through Chrome's chrome.debugger API, and uses Puppeteer to keep track of frames on the page.”
  - package.json 第 36 行依赖 `puppeteer-core ^25.16.0`
  - `src/browser-control/host/cdp-session.ts` 第 1 行：“Raw CDP commands through chrome.debugger…”

## 页面表示（分两层）
- 第 1 层：`Accessibility.getFullAXTree`，每个 frame 取一次（`src/browser-control/core/perception/capture.ts` 第 1 行与第 261 行）
- 第 2 层：`DOMSnapshot.captureSnapshot`（capture.ts 第 217–230 行）
  - `layout.ts` 第 1–3 行：“finds what the accessibility tree leaves out (a clickable div is a nameless generic node there)”
  - 请求的计算样式包括 cursor、pointer-events 等（`LAYOUT_STYLES`，第 6–15 行）
- `enrich.ts` 第 1–4 行：只靠布局信号发现的节点，会挂到最近的可访问性祖先节点下面

## 定位方式
- ref：`src/browser-control/core/refs.ts` 第 1–2 行：“Refs: a durable label bound to (session, frame, document, backend node).”
- 结论：ref 绑定到 backendNodeId

## 对本项目
- 两层设计在思路上能覆盖 AX 树遗漏的、带 cursor:pointer 的 div（如 Element UI 下拉选项）。没有实测：它只以扩展形式运行，而且需要 LLM
