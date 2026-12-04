# LaVague（lavague-ai/LaVague）——已停更，未列入主表

调研日期 2026-12-04。源码：shallow clone，HEAD `9024bb832c`（2025-01-21T14:41:48+01:00），位于 ~/bench/src/lavague/repo。

## 核实结果
- 热度：stars 6,402（ungh.cc）；PyPI `lavague` 上月下载量 176，上周 58（pypistats）
- 维护：默认分支最后提交 2025-01-21；PyPI `lavague` 最新 1.1.19，发布于 2024-08-05；`lavague-core` 为 0.2.35
- repos.ecosyste.ms 显示 archived=False；按提交时间看，已经约 22 个月没有更新
- 许可证 Apache-2.0（LICENSE；PyPI classifier）

## 底层引擎
- 默认用 Selenium：PyPI `lavague` 的 requires_dist 是 `lavague-drivers-selenium<0.3.0,>=0.2.12`
- 另有 Playwright driver（`lavague-integrations/drivers/lavague-drivers-playwright`）

## 页面表示与定位
- 用 RAG 检索 HTML 片段：`lavague-core/lavague/core/retrievers.py` 第 11 行导入 `extract_xpaths_from_html`，第 22–23 行组合 `InteractiveXPathRetriever` 与 `FromXPathNodesExpansionRetriever`
- 定位方式为 XPath（同文件第 61 行起 `UniqueXPathRetriever`）
- 没有实跑

## 为什么不列入主表
- 近 22 个月没有提交，PyPI 月下载量 176，已经不算主流
