# Claude Code（Anthropic，CLI / IDE / Desktop）

调研日期 2026-12-04。只做了静态核查。

## 版本
- 本环境安装的是 `/opt/claude-code/bin/claude`，`claude --version` 输出 `2.1.336 (Claude Code)`。
- npm `@anthropic-ai/claude-code@2.1.336` 只是启动器，实际二进制在各平台的 optionalDependencies 里（见 package.json；包下载在 `~/bench/src/npm-claude-code/`）。

## 热度
- GitHub `anthropics/claude-code` 有 157,787 star。数据来自 repos.ecosyste.ms API，同步时间 2026-12-01T23:41Z。
- npm `@anthropic-ai/claude-code` 周下载量 11,973,166（2026-11-26 至 2026-12-02），来自 `https://api.npmjs.org/downloads/point/last-week/@anthropic-ai/claude-code`。注意：官方主推原生安装器，所以 npm 数字会偏低。

## 底层
- CLI 本身没有内置浏览器自动化，只有 WebFetch 这类不渲染页面的工具。
- 官方的浏览器路径是 **Claude in Chrome 扩展**，见 https://code.claude.com/docs/en/chrome.md：
  - 第 9 行："Claude Code integrates with the Claude in Chrome browser extension to give you browser automation capabilities from the CLI or the VS Code extension"；
  - 用 `--chrome` 或 `/chrome` 启用；
  - MCP server 名为 `claude-in-chrome`（第 99 行）；
  - 本地通过 native messaging host `com.anthropic.claude_code_browser_extension` 连接（第 265–280 行）；
  - 中继域名为 `bridge.claudeusercontent.com`（第 343 行）。
- CLI 的 computer use（macOS 原生桌面控制）见 https://code.claude.com/docs/en/computer-use.md：
  - 第 32 行："If the task is browser work and you have Claude in Chrome set up, Claude uses that."；
  - 第 91 行：对浏览器类 app 只给 "view only" 权限。
  - 所以浏览器任务仍然优先走 Claude in Chrome。
- Desktop 版有 Browser 面板，见 https://code.claude.com/docs/en/desktop.md：
  - 第 130 行："it takes screenshots, inspects the DOM, clicks elements, fills forms"；
  - 第 199 行：安全模型与 Claude in Chrome 相同。
  - 本环境内置的 skill 文件 `/mnt/skills/examples/built-in-browser/SKILL.md` 第 26 行列出的工具名是 `navigate`、`read_page`、`get_page_text`、`find`、`computer`、`form_input`，与 Claude in Chrome 一致。Browser 面板的 read_page 是否用的是同一份实现，**未核实**。

## 模型收到的页面表示与定位方式（Claude in Chrome 工具 schema）
- 来源是对 2.1.336 二进制做 `strings`（命令：`strings -n 6 /opt/claude-code/bin/claude > cc_strings.txt`，然后 grep `name:"read_page",description:`）。
- 以下是 schema 原文：
  - `read_page`："Get an accessibility tree representation of elements on the page. By default returns all elements including non-visible ones. ... Optionally filter for only interactive elements."；参数 `filter: interactive|all`（默认 all）、`depth`（默认 15）、`ref_id`、`max_chars`（默认 50000）。
  - `find`："Find elements on the page using natural language ... Returns up to 20 matching elements with references"。
  - `form_input.ref`："Element reference ID from the read_page tool (e.g., "ref_1", "ref_2")"。
  - `computer`：动作枚举为 left_click、right_click、type、screenshot、wait、scroll、key、left_click_drag、double_click、triple_click、zoom、scroll_to、hover。`coordinate` 是 "(x, y) ... pixels"；`ref` 的说明是 "Can be used as alternative to `coordinate` for click actions"。
  - `get_page_text`：返回纯文本。
- 结论：
  - 页面表示 = 扩展自己生成的 DOM 遍历式“accessibility tree”文本（带 ref_N）+ 截图；
  - 定位 = ref_N 或视口坐标。
  - 实现细节见 notes-claude-in-chrome.md。

## 没有 role 的可点击 div、视口外元素
- 都取决于 Claude in Chrome 的 read_page 实现，见 notes-claude-in-chrome.md。要点：
  - 默认 filter=all 会列出视口外元素和不可见元素；
  - 有 ≥3 字符自身文本的 div 会以 generic 加 ref 的形式出现；
  - filter=interactive 时，只靠 addEventListener 绑定的 div 不出现。
- Desktop Browser 面板：**未核实**。
