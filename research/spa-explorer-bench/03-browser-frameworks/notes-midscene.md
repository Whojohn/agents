# Midscene.js（web-infra-dev/midscene）

调研日期 2026-12-04。源码：shallow clone（blob 大于 1MB 的文件跳过），HEAD `b9fe7dde7e`（2026-12-03T16:05:24+08:00），位于 ~/bench/src/midscene/repo。

## 热度
- GitHub stars 15,848（ungh.cc；deps.dev 为 15,753）
- npm `@midscene/web` 月下载量 390,736（统计区间 2026-11-03..12-02）

## 维护状态
- `packages/web-integration/package.json` 第 11 行 version 1.19.0，npm 发布于 2026-12-02T04:18:49Z
- 许可证 MIT（LICENSE 第 1 行，版权人 Bytedance）
- 覆盖多个平台，`packages/` 下有 android、ios、harmony、computer-*、webdriver 等

## 底层引擎（Web 端可选）
- `packages/web-integration/package.json` 提供以下 exports：
  - `./puppeteer`（第 33 行）
  - `./playwright`（第 48 行）
  - `./bridge-mode`（第 23 行，通过 Chrome 扩展桥接）
  - `./chrome-extension`（第 68 行）
- peerDependencies 写了 `playwright ^1.45.0` 和 `puppeteer >=20.0.0`（第 137–141 行）

## 页面表示
- 截图，属于视觉路线
  - README 第 23 行：“Midscene skips script translation, using vision models to look at the screen, act on what's visible”
  - README 第 29 行：“screenshot-based actions avoid sending large DOM trees”
- README 第 21 行明确拿 Playwright MCP 这类 DOM/选择器方案做反面对比

## 定位方式
- 坐标：模型返回 bbox 或 point
- `packages/core/src/ai-model/shared/model-locate-result/prompt-spec.ts` 第 77–79 行：`locateResultKey` 按坐标形状返回 'point' 或 'bbox'
- `default-locate-protocol.ts` 第 25 行：“Provide the coordinates of the element that matches the user's description.”

## 对本项目
- 感知完全依赖 VLM，本环境没有 key，无法脱离 LLM 单独测感知层，标“未测”
- 视觉路线不受 AX 树或 DOM 角色缺失的影响，但只能看到当前视口里渲染出来的内容（据截图原理推断，未实测）
