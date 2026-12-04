# Stagehand（browserbase/stagehand）

调研日期 2026-12-04。源码：shallow clone，HEAD `7720c3fdac`（2026-12-03T12:43:14-08:00），位于 ~/bench/src/stagehand/repo。

已有结论（v3）：通过 ws + devtools-protocol 直连 CDP；`observe()` 只看当前单页；agent 必须给指令，默认 20 步。以下只补充新信息。

## 热度
- GitHub stars 26,237（ungh.cc；deps.dev 为 26,133）
- npm `@browserbasehq/stagehand` 月下载量 11,086,743（统计区间 2026-11-03..12-02）

## 维护状态
- 已经发布 v4：`packages/sdk-ts/package.json` 第 3 行 version 4.5.0，npm 发布于 2026-11-25T18:57:16Z
- 许可证 MIT（sdk-ts package.json 第 24 行）
- monorepo 的其他包：`packages/cli`（包名 `browse`，0.12.0）、`packages/extension`（1.4.0）、`packages/protocol`（3.2.0）、`packages/sdk-python`（4.5.0）；README 第 165 行还有 Go SDK

## 底层引擎（v4 有变化）
- v4 的 TS SDK（sdk-ts）运行时依赖只有 `@browserbasehq/sdk`、opentelemetry 和 zod，已经不含 devtools-protocol 或 ws（sdk-ts package.json 第 53–58 行）
- 实际逻辑在 `packages/extension`：
  - 它的 README 写“Stagehand application code and Chrome extension service-worker runtime”
  - manifest.json 第 5 行声明的权限是 `["debugger", "offscreen", "scripting", "tabs", "declarativeNetRequest"]`
  - 依赖 devtools-protocol；`understudy/browserWebSocketTransport.ts` 实现了 CDP WebSocket transport
- README 第 321 行：“Stagehand runs as an extension next to the browser, cutting round-trip latency on every action.”
- 结论：仍然是 CDP，但 v4 把执行层搬进了 Chrome 扩展的 service worker
- 未核实：SDK 与扩展之间的具体通信路径（本地启动时由谁加载扩展）

## 页面表示
- README 第 317 行：“Hybrid accessibility-tree trimming”
- `packages/extension/understudy/a11y/snapshot/a11yTree.ts` 第 33–36 行调用 `Accessibility.getFullAXTree`
- `capture.ts` 第 217 行 `domMapsForSession` 生成 tagNameMap、xpathMap、scrollableMap，与 AX 树合并
- 节点编码为“帧序号-backendNodeId”：`capture.ts` 第 756–757 行 `parseEncodedBackendNodeId`，按 "-" 切分

## 定位方式
- `observe()` 返回 xpath 选择器：`services/observeService.ts` 第 151 行 `selector: \`xpath=${sourceXpath}\``
- 模型输出的是 elementId，即编码后的 backendNodeId，再查 xpathMap 换成 xpath（同文件第 113–117 行）

## 本次没做
- 没有实跑：v4 需要加载扩展，而且 act/observe 要调 LLM
