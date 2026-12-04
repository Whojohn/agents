# AgentQL（tinyfish-io/agentql）——热度低，未列入主表

调研日期 2026-12-04。
- GitHub 仓库：shallow clone，HEAD `58d1bd1a5f`（2026-12-01T18:29:10+00:00），位于 ~/bench/src/agentql/repo。仓库里只有示例代码（examples/、.templates/），没有 SDK 源码
- SDK：用 `pip download agentql==1.19.0 --no-deps` 下载 wheel 并解压，位于 ~/bench/src/agentql/pkg/x/agentql

## 核实结果
- 热度：stars 1,517（ungh.cc）；npm `agentql` 月下载量 26,418；PyPI `agentql` 上月下载量 61,659
- 版本：PyPI 1.19.0，发布于 2026-05-13；npm 1.18.1，发布于 2026-02-21
- 许可证：SDK 为 MIT（PyPI classifier、npm license 字段）。实际做匹配的服务端是闭源 API，需要 API key（`async_api/_agentql_service.py` 第 51–53 行，缺 key 时抛 `APIKeyError`）

## 底层引擎
- Playwright。PyPI requires_dist 包含 `playwright>=1.0.0` 和 `tf-playwright-stealth`；npm 版依赖 `playwright ^1.51.1`

## 页面表示
- 客户端注入 `_core/_js_snippets/generate_accessibility_tree.js`，自己生成“accessibility tree”（`ext/playwright/async_api/_utils_async.py` 第 171–191、239–252 行），然后把它连同自然语言或 AgentQL 查询一起发给服务端
  - 请求体字段：`"prompt"`、`"accessibility_tree"`、`"metadata": {"url"}`（`_agentql_service.py` 第 56–60 行）
- 服务端怎样处理这棵树：未核实（闭源）

## 定位方式
- 服务端返回 `tf623_id`，客户端用 `[tf623_id='…']` 选择器定位（`ext/playwright/_utils.py` 第 82–105 行；`playwright_smart_locator.py` 第 152–154 行）

## 为什么不列入主表
- stars 1.5k，下载量为万级；核心匹配逻辑闭源，而且必须调用云端 API
