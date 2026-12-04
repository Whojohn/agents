# mcp-chrome（hangwin/mcp-chrome，“Chrome MCP Server”）

调研日期 2026-12-04。源码：shallow clone，HEAD `f48e71751e`（2026-01-06T21:05:39+08:00），位于 ~/bench/src/mcp-chrome/repo。

## 热度
- GitHub stars 12,572（ungh.cc；deps.dev 为 12,563）
- npm `mcp-chrome-bridge` 月下载量 3,317（统计区间 2026-11-03..12-02）

## 维护状态
- 最后提交 2026-01-06；截至 2026-12-04，已有约 11 个月没有提交
- `app/chrome-extension/package.json` 写 version 1.0.0，`app/native-server/package.json` 写 1.0.29
- npm `mcp-chrome-bridge` 最新 1.0.31，发布于 2025-12-30
- 许可证 MIT（deps.dev；npm license 字段）

## 底层引擎
- Chrome 扩展加 native messaging 服务（`app/chrome-extension`、`app/native-server`），在用户自己的 Chrome 里运行
- 页面内的信息靠注入脚本获取（`app/chrome-extension/inject-scripts/`）

## 页面表示
- `inject-scripts/accessibility-tree-helper.js` 第 3–4 行：“Injected script to generate an accessibility-like tree of the visible page. Elements receive stable refs (ref_*)”
- 这是在 DOM 上自己推断角色的树（`inferRole`，第 25 行起），不是 Chrome 的 AX 树
- 上限：MAX_DEPTH 30，MAX_NODES 4000，REF_MAP_LIMIT 1000（第 11–14 行）
- 可交互判定会看 onclick 属性（第 153 行）和一组交互选择器（第 189 行）

## 定位方式
- ref：`ref_${++window.__claudeRefCounter}`（第 547 行）
- 另有 `interactive-elements-helper.js`，未细看

## 备注
- 热度低于 Nanobrowser，而且近 11 个月没有更新。只作为“扩展 + 自建伪 AX 树”路线的样本列入
