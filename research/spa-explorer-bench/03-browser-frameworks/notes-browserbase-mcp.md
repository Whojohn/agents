# Browserbase MCP（browserbase/mcp-server-browserbase）——已归档，热度低，未列入主表

调研日期 2026-12-04。源码：shallow clone，HEAD `3e6f534619`（2026-07-20T14:48:13-07:00），位于 ~/bench/src/mcp-server-browserbase/repo。

## 核实结果
- 仓库存在，但已经归档：
  - README 第 3–7 行：“# Archived — This repository is archived and no longer maintained … retained for historical purposes”
  - repos.ecosyste.ms 显示 archived=True（raw/ecosystems_archived.txt）
- 热度：stars 3,396（ungh.cc）；npm `@browserbasehq/mcp-server-browserbase` 月下载量 3,306（统计区间 2026-11-03..12-02）
- 版本：npm 最新 2.4.3，发布于 2026-01-23；仓库 package.json 第 3 行写 3.0.0，但这个版本没有发布到 npm 的 latest
- 许可证 Apache-2.0（package.json 第 6 行）

## 底层、表示与定位
- 本质是 Stagehand 的包装：package.json 第 53 行依赖 `@browserbasehq/stagehand ^3.3.0`，浏览器跑在 Browserbase 云上
- 工具共 6 个：start、end、navigate、act、observe、extract（README 第 19–30 行）
  - act 和 observe 的参数都是自然语言（`{ action: string }`、`{ instruction: string }`），不暴露 ref 或选择器
  - 页面表示和定位方式由 Stagehand v3 决定，见 notes-stagehand.md
- README 第 15 行推荐改用托管版 `https://mcp.browserbase.com/mcp`

## 为什么不列入主表
- stars 3.4k，npm 月下载量 3.3k，远低于其他候选；仓库已归档；能力上只是 Stagehand 的子集
