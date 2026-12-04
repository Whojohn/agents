# agent-browser（vercel-labs/agent-browser）

调研日期 2026-12-04。源码：shallow clone，HEAD `9026633823`（2026-12-03T20:28:25-03:00），位于 ~/bench/src/agent-browser/repo。另在 ~/bench/src/agent-browser/pkg 用 npm 装了 0.45.0，已实际运行。

## 是否真实存在 / 热度
- 存在。GitHub stars 55,305（ungh.cc；deps.dev 为 54,463），仓库创建于 2026-01-11
- npm `agent-browser` 月下载量 11,612,716（统计区间 2026-11-03..12-02）

## 维护状态
- 版本 0.45.0（package.json 第 3 行；cli/Cargo.toml 第 3 行），npm 发布于 2026-11-25T20:46:43Z
- 许可证 Apache-2.0（package.json 第 46 行）
- 实测 `agent-browser --version` 输出 `agent-browser 0.45.0`

## 底层引擎
- 原生 Rust CLI，直接走 CDP。README 第 13 行：“agent-browser is a native Rust CLI…”
- CHANGELOG 第 1463 行（属于 0.20.0 段，段标题在第 1457 行）：“100% native Rust — Removed the entire Node.js/Playwright daemon … No Node.js runtime or Playwright dependency required”。可见早期版本基于 Playwright
- 默认浏览器是 Chrome for Testing，也能用 `--cdp` 或 `--auto-connect` 连接已在运行的 Chrome
- 也可以通过 `--engine` 选 Lightpanda 或 Obscura（README 第 54 行）
- 仓库里另有 WebDriver/BiDi 后端：`cli/src/native/webdriver/snapshot.rs`、`cli/src/native/bidi/snapshot.rs`

## 页面表示
- `snapshot` 输出“带 ref 的精简可访问性树”（docs/content/docs/snapshots.mdx 第 6 行）
- `-i` 只保留可交互元素；MCP 模式默认就是 interactive（同文件第 12 行）
- 实现分两部分，都在 `cli/src/native/snapshot.rs`：
  1. `Accessibility.getFullAXTree`（第 802 行）
  2. 补充“cursor 可交互”元素（第 909–912 行 `find_cursor_interactive_elements`）。检测脚本 `CURSOR_DETECTION_JS` 在第 1438–1515 行，判定条件是：
     - 不是原生交互标签，也没有交互 role
     - 满足以下任一条件：`cursor: pointer`（且不是只从父元素继承来的）、`onclick`、`tabindex` 不为 -1、contenteditable
     - 宽和高都不为 0
- 名字为空或重名的控件会附加 hint，来源包括 icon、img、testid、name、id、所在行文本（snapshots.mdx 第 49–75 行）

## 定位方式
- ref，形如 `@e1`（README 第 13 行）
- ref 表里记录 `backend_node_id`、role、name、nth、selector、frame_id（`cli/src/native/element.rs` 第 14–22 行）
- 也接受 CSS 选择器：`click <sel>`

## 感知实测（详见 perception-test.md）
- 侧栏展开后，菜单可见路由 48/49（缺 /profile/index，它不在侧栏）；嵌套 5/5；子菜单标题 11/11，形如 `generic "Permission" [ref=…] clickable [cursor:pointer]`
- Element UI 下拉选项 4/4，形如 `listitem "Japan(JP)" [level=1, ref=e200] clickable [cursor:pointer]`
- 执行 `agent-browser click @e200` 后输出 `✓ Done`，select 的值变成 Japan(JP)

## 有没有探索或爬取能力
- `--help` 输出里没有 crawl 或 explore 命令（命令：`agent-browser --help | grep -i -E "crawl|explore"`，无结果）
- 有 `diff snapshot`（对比当前快照与上一次快照）和 `flow steps`（记录已执行的步骤），可以作为探索器的构件，但本身不会自主探索
