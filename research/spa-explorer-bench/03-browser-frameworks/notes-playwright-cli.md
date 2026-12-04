# Playwright CLI（microsoft/playwright-cli，npm `@playwright/cli`）

调研日期 2026-12-04。源码：shallow clone `microsoft/playwright-cli`，HEAD `bca79d3697`（2026-11-30T15:36:14-07:00），位于 ~/bench/src/playwright-cli/repo。

## 热度
- GitHub stars 15,618（ungh.cc；deps.dev 为 15,565）
- ungh 显示这个仓库的 createdAt 是 2020-06-19，说明仓库名是复用旧仓库的；README 现在的内容是 “Playwright CLI with SKILLS”
- npm `@playwright/cli` 月下载量 7,815,313（统计区间 2026-11-03..12-02）

## 维护状态
- 版本 0.1.25，npm 发布于 2026-11-18T18:55:19Z；许可证 Apache-2.0（package.json）
- 依赖 playwright / playwright-core `1.66.0-alpha-2026-11-18`，与 Playwright MCP 0.0.86 是同一个版本

## 底层引擎
- Playwright。`playwright-cli.js` 第 24–26 行引用 `playwright-core/lib/tools/cli-client/program` 和 `coreBundle.tools`
- 在 playwright 主仓库里，`packages/playwright-core/src/tools/cli-daemon/commands.ts` 把 CLI 命令映射到 MCP 的同名 backend 工具：第 80、394 行是 `toolName: 'browser_snapshot'`，第 253、268 行是 `toolName: 'browser_click'`
- 结论：CLI 和 MCP 共用 `tools/backend`，页面表示和定位方式都相同

## 页面表示
- 与 Playwright MCP 相同：ai 模式 aria snapshot（YAML）
- 区别在于默认写到文件，不内联给模型。README 第 412–421 行的示例输出是 `- [Snapshot](.playwright-cli/page-....yml)`，并提供 `snapshot --depth=N` 和 `find <text>`（README 第 166–171、423–440 行）
- README 开头称 “Token-efficient. Does not force page data into LLM.”

## 定位方式
- ref：`playwright-cli click <ref>`、`fill <ref> <text>` 等（README 第 152–165 行）
- `generate-locator <ref>` 可以把 ref 转成 Playwright locator（README 第 330 行）

## 新信息
- Playwright MCP 的 README 第 5–11 行明确建议：编码类 agent 改用 CLI+SKILLS，理由是更省 token
- 所以 Claude Code、Copilot 这类 agent 通过 skill 调用 Playwright 时，看到的页面表示仍然是同一种 ai 模式 aria snapshot

## 有没有探索或爬取能力
- README 命令清单里没有 crawl 或 explore 命令
