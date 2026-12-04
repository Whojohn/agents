# 黑盒 SPA 探索工具实测与主流 agent 浏览器层调研：终稿

- 日期：2026-12-04。靶子是 vue-element-admin（gh-pages 提交 9b5959ee，hash 路由），标准答案 55 个页面，其中菜单可见 49 个、嵌套菜单 5 个。方法见附录 A。
- 本文只合并各组产出，不补充新的实测。每条结论后面的【依据】指向本文的表格行或组文件（路径相对于本目录）。
- 口径以 [DECISIONS.md](DECISIONS.md) 为准：
  - **正式成绩**只取说明书第 3 步的配置 A–E，以及 D 组按工具默认用法或文档推荐用法跑出的结果；
  - 改参数、改源码、额外注入 Cookie 的运行算**变体**，单独成行；
  - **诊断**行不是工具自己的输出，只用来解释原因。
- **还没合并进来的两块（待补）**：E 组用 claude -p 作为模型实跑的 LLM 工具（Explorbot / WALT / SkillWeaver，目录 06-llm-tools/）；D 组的 Firecrawl / Wapiti / Brozzler 补测（04-crawler-candidates/supplement.md）。表 1 的 P1–P6 行和 §4.3 先留空。

---

## 1. 实测总表

行号说明：
- H = 说明书“已有结论”的原表（沿用原口径，未按 DECISIONS 第 1 条重新分类）；
- A = 第 3 步正式配置（A 组）；D = D 组正式；V = 变体；G = 诊断；P = 待补。

分数格式：全部 / 菜单 / 嵌套，分母依次为 55 / 49 / 5。凡是 1/55 的行，唯一命中都是 `/dashboard`，也就是种子 URL `#/dashboard` 本身（逐个 score JSON 核对过，见附录 D）。

`$CH` = `/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`（Chrome for Testing 158.0.8127.88）。Cookie 统一为 `Admin-Token=admin-token`（靶子自带的测试值，说明书原文给出）。

### 1a. 已有结论（来源：说明书“已有结论”）

| 行 | 工具 | 底层 | 安装方式 | 命令 | 耗时 | 能否自行结束 | 全部 / 菜单 / 嵌套 | missed | 备注 |
|---|---|---|---|---|---|---|---|---|---|
| H1 | spa_recon（自写脚本） | Playwright | — | — | — | — | 55/55 / 49/49 / 5/5 | 无 | 读框架内部路由表得到清单，不是探索；只适用于它支持的框架 |
| H2 | Crawlee enqueueLinks + `keepUrlFragment` | Playwright / Puppeteer（两种都测过） | — | — | — | — | 51/55 / 49/49 / 5/5 | /login /auth-redirect /404 /401 | 一次都没点击；侧栏链接本来就在 DOM 里 |
| H3 | Crawlee 默认配置 | 同上 | — | — | — | — | 1/55 / 1/49 / 0/5 | 54 个（原表未列明细） | 默认丢掉 `#` 片段 |
| H4 | Crawlee 点击模式 | Puppeteer | — | — | — | — | 1/55 / 1/49 / 0/5 | 54 个（原表未列明细） | 在 `#` 和 `#/` 之间来回跳 |
| H5 | qa-agent 0.3.0 explore | Playwright | — | — | — | — | 1/55 / 1/49 / 0/5 | 54 个（原表未列明细） | 丢掉 `#` 片段（agent.py 第 794 行，本轮未复核） |
| H6 | WebChallenger 爬取部分 | Playwright | — | — | — | — | 0/55 / 0/49 / 0/5 | 全部 55 个 | hash 跳转时 goto 返回 None，被当成失败（agent.py 第 773–775 行，本轮未复核）；爬取部分也会调用视觉模型或 LLM |
| H7 | htcrawl | Puppeteer（CDP） | — | — | — | **否** | 2/55 / 2/49 / 0/5 | 53 个（原表未列明细） | 同一元素被触发 88 次 |
| H8 | browser-use 0.13 感知层 + 脚本展开菜单（不用 LLM） | CDP | — | — | — | — | — / 34/49 / 5/5 | — | 感知层测试，不是爬虫。丢弃视口外超过 1000px 的元素。C 组指出这个旧 DOM 引擎已被删除（[perception-test.md](03-browser-frameworks/perception-test.md) 第 80 行） |

“—”表示已有结论里没有给出这一项。

### 1b. 第 3 步正式配置（A 组，[01-katana-crawlergo/results.md](01-katana-crawlergo/results.md) 第 13–27 行）

| 行 | 工具 / 配置 | 底层 | 安装方式 | 命令（简称；完整命令见链接） | 耗时 | 能否自行结束 | 全部 / 菜单 / 嵌套 | missed | 分数文件 |
|---|---|---|---|---|---|---|---|---|---|
| A1 | katana v1.9.0 配置 A：`-interactive`，从 `#/dashboard` 开始 | projectdiscovery/rod v0.117.0（CDP）+ Chrome 158 | `CGO_ENABLED=1 GOTOOLCHAIN=auto go install …/katana@latest`（第 1 种方式，成功） | `katana -u …/#/dashboard -interactive -sc -scp $CH -nos -H "Cookie: …" -ct 20m …`（[cmd.txt](01-katana-crawlergo/runs/A_interactive_dashboard/cmd.txt)） | 90.7 s | 能，退出码 0。但停止原因是**连续失败 10 次**（还剩 618 个动作没做），不是队列跑空 | 0/55 / 0/49 / 0/5 | 全部 55 个 | runs/A_interactive_dashboard/score.json |
| A2 | katana 配置 A，起始 URL 换成根 URL | 同上 | 同上 | 同 A1（[cmd.txt](01-katana-crawlergo/runs/A2_interactive_root/cmd.txt)） | 90.8 s | 能，连续失败 10 次（还剩 841 个） | 0/55 / 0/49 / 0/5 | 全部 55 个 | runs/A2_interactive_root/score.json |
| A3 | katana 配置 B：`-interactive` + 扩展选择器 | 同上 | 同上 | A1 加 `-interaction-selector "…"`（[cmd.txt](01-katana-crawlergo/runs/B_interactive_selector/cmd.txt)） | 83.4 s | 能，连续失败 10 次（还剩 615 个） | 0/55 / 0/49 / 0/5 | 全部 55 个 | runs/B_interactive_selector/score.json |
| A4 | katana 配置 C：`-headless -xhr` | 同上 | 同上 | `katana -u … -headless -xhr -sc -scp $CH -nos …`（[cmd.txt](01-katana-crawlergo/runs/C_headless_xhr/cmd.txt)） | 128.3 s | 能，连续失败 10 次（还剩 93 个） | 0/55 / 0/49 / 0/5 | 全部 55 个 | runs/C_headless_xhr/score.json |
| A5 | katana 配置 D：标准模式 `-jc` | 纯 HTTP，不执行 JS | 同上 | `katana -u …/#/dashboard -jc -H "Cookie: …" -ct 20m`（[cmd.txt](01-katana-crawlergo/runs/D_standard_jc/cmd.txt)） | 2.4 s | 能，队列跑空 | 1/55 / 1/49 / 0/5 | 54 个（命中的 /dashboard 是种子） | runs/D_standard_jc/score.json |
| A6 | crawlergo v0.4.4 配置 E | chromedp v0.8.2（CDP）+ Chrome 158 | `go install …@latest` **失败**（go.mod 里有 replace 指令）；改为从 Go proxy 下载源码后 `go build` | `crawlergo -c $CH -o json --output-json result.json --custom-headers '{…"Cookie":…}' …/#/dashboard`（[cmd.txt](01-katana-crawlergo/runs/E_crawlergo/cmd.txt)） | 10.6 s | 能，退出码 0 | 1/55 / 1/49 / 0/5 | 54 个（命中的 /dashboard 是种子） | runs/E_crawlergo/score.json |

### 1c. D 组正式配置（[04-crawler-candidates/results.md](04-crawler-candidates/results.md) 第 74–93 行）

| 行 | 工具 / 配置 | 底层 | 安装方式 | 命令（简称；完整命令见 results.md 对应行） | 耗时 | 能否自行结束 | 全部 / 菜单 / 嵌套 | missed | 分数文件 |
|---|---|---|---|---|---|---|---|---|---|
| D1 | Crawl4AI 0.9.6（BFS deep crawl） | Playwright 1.65.3 | `uv pip install crawl4ai` | `run_crawl4ai.py <url> out.json 5`（max_depth 是必填参数；第 99–100 行） | 3 s | 是 | 1/55 / 1/49 / 0/5 | 54 个 | crawl4ai/score_default.json |
| D2 | Scrapy 2.20 + scrapy-playwright 0.0.48，默认指纹 | Playwright 1.65.3 | `uv pip install scrapy-playwright` | `scrapy runspider scrapy_pw_spider.py -O items_A.jsonl`（第 111–112 行） | 2.4 s | 是 | 1/55 / 1/49 / 0/5 | 54 个 | scrapy-playwright/score_A_visited.json |
| D3 | Scrapling 0.5.2 CrawlSpider（默认） | patchright 1.64.4 | `uv pip install "scrapling[fetchers]"` | `scrapling_spider.py items_A.jsonl`（第 127–128 行） | 1.8 s | 是 | 1/55 / 1/49 / 0/5 | 54 个 | scrapling/score_A_visited.json |
| D4 | ZAP 2.17.1 AJAX Spider（spiderAjax 23.33.0） | Selenium + Crawljax（对照组） | 官方 tar.gz + chromedriver 158 | `run_zap.sh <out> 20`（第 143–145 行） | 111 s（从开始扫描算） | 是 | 0/55 / 0/49 / 0/5 | 全部 55 个（输出只有 HTTP 请求） | zap-ajax-spider/score_A_chrome_headless.json |
| D5 | headless-chrome-crawler 1.8.0（不设 allowedDomains） | Puppeteer 1.5.0 | `npm install headless-chrome-crawler@1.8.0` | `node run_hccrawler.js out.jsonl`（第 196–197 行；把 maxDepth 从默认的 1 改成 10，否则只爬起始页） | 139 s | **否**（在 Node 22 下崩溃，退出码 1） | 1/55 / 1/49 / 0/5 | 54 个（跑到了站外，只按 127.0.0.1 的 URL 打分） | headless-chrome-crawler/score_A_nodomain_ontarget_only.json |
| D6 | spider-rs CLI 2.54.6 | chromey（Rust CDP） | `cargo install spider_cli` | `spider --url <u> --headless --cookie … crawl -o`（第 181–182 行） | 5 s | 是 | 1/55 / 1/49 / 0/5 | 54 个 | spider-rs/score_A_headless_cookie.json |
| D7 | rad 1.0（闭源） | CDP（二进制里能看到 rod 和 chromedp 的字符串） | release zip | `rad -c rad_config.yml -t <u> --json-output out.json`（第 155–156 行） | 43 s | 是 | 0/55 / 0/49 / 0/5 | 全部 55 个 | rad/score_A_cookieheader.json |
| D8 | Browsertrix Crawler 1.16.0-beta.0，默认 `scopeType=prefix` | Puppeteer-core | 源码 `yarn install` + `tsc`，不用 docker | `run_browsertrix.sh <out>`（第 169 行） | 8 s | 是 | 1/55 / 1/49 / 0/5 | 54 个 | browsertrix/score_A_default_prefix.json |
| D9 | **Browsertrix Crawler，`--scopeType page-spa`**（文档推荐的 SPA 用法，见注 1） | Puppeteer-core | 同上 | `run_browsertrix.sh <out> --scopeType page-spa`（第 169 行） | 805 s | 是 | **51/55 / 49/49 / 5/5** | /login /auth-redirect /404 /401 | browsertrix/score_B_page-spa.json |
| D10 | Crawljax 5.2.3（无头默认窗口） | Selenium WebDriver 4.9（对照组） | Maven Central + 自写 runner | `java … BenchRunner <u> <out>`（第 237–238 行） | 35 s | 是 | 1/55 / 1/49 / 0/5 | 54 个（无头窗口小，页面切到移动布局，侧栏点不到） | crawljax/score_A_default_window.json |
| D11 | OpenCrawler 6a1ffea（CLI 表单登录） | go-rod v0.114.5 | `go build ./cmd/...` | `opencrawler crawl <u> --auth-type form … -o out_A.json`（第 216 行） | 1142 s（卡死后手动发 SIGQUIT） | **否** | 0/55 / 0/49 / 0/5 | 全部 55 个 | opencrawler/score_A_form_login_killed.json |

**注 1（D9 的分类）**：Browsertrix 官方文档 `docs/docs/user-guide/crawl-scope.md` 第 15 行写道：“`page-spa` — … load any links that include different hashtags. Useful for single-page apps …”（终稿组在 ~/bench/src/browsertrix-crawler/repo 里核对过）。所以按 DECISIONS 第 1 条的“文档推荐用法”计为正式。如果主 agent 认为这属于“改参数”，把 D9 移到变体即可，其余各行不受影响。

### 1d. 变体（不计正式成绩，照实列出）

| 行 | 工具 / 变体 | 改了什么 | 底层 | 命令 | 耗时 | 能否自行结束 | 全部 / 菜单 / 嵌套 | missed | 分数文件 |
|---|---|---|---|---|---|---|---|---|---|
| V1 | katana D2：`-jc -duf` | 关掉内容去重 | 纯 HTTP | A5 加 `-duf`（[cmd.txt](01-katana-crawlergo/runs/D2_standard_jc_duf/cmd.txt)） | 2.2 s | 能 | 16/55 / 15/49 / 2/5（score.py 原始结果） | 39 个 | runs/D2_standard_jc_duf/score.json |
| V2 | crawlergo E2：浏览器里带 Cookie | 额外注入 Cookie：用包装脚本让 Chrome 使用预先写好 Cookie 的用户目录 | 同 A6 | `-c scripts/chrome_with_profile.sh`（[cmd.txt](01-katana-crawlergo/runs/E2_crawlergo_cookiejar/cmd.txt)） | 38.5 s | 能 | 1/55 / 1/49 / 0/5 | 54 个 | runs/E2_crawlergo_cookiejar/score.json |
| V3 | crawlergo E3 | **改源码（删去 pkg/js/javascript.go 第 135–158 行，第 135 行是注释，代码在 136–158 行）+ 浏览器内注入 Cookie。非官方行为** | 同 A6 | 改源码后自建 `crawlergo-nodom0`，其余同 V2（[cmd.txt](01-katana-crawlergo/runs/E3_diag_nodom0_cookiejar/cmd.txt)） | 108.2 s | 能 | 51/55 / 49/49 / 5/5 | /login /auth-redirect /404 /401 | runs/E3_diag_nodom0_cookiejar/score.json |
| V4 | Scrapy + scrapy-playwright，保留片段的指纹 | 改参数：`-s REQUEST_FINGERPRINTER_CLASS=scrapy_fragfp.FragmentFingerprinter`，这个类是自写的，只调用 `fingerprint(request, keep_fragments=True)` | Playwright 1.65.3 | 见 results.md 第 113 行 | 19.4 s | 是 | 51/55 / 49/49 / 5/5 | /login /auth-redirect /404 /401 | scrapy-playwright/score_B_visited.json |
| V5 | Scrapling：keep_fragment + network_idle | 改参数 | patchright 1.64.4 | `scrapling_spider.py items_B.jsonl keepfrag idle` | 1200 s | **否**（到 20 分钟上限被杀） | 20/55 / 20/49 / 2/5 | 35 个 | scrapling/score_B_visited.json |
| V6 | Scrapling：只开 network_idle | 改参数 | 同上 | `scrapling_spider.py items_C.jsonl idle` | 3.4 s | 是 | 1/55 / 1/49 / 0/5 | 54 个 | scrapling/score_C_visited.json |
| V7 | headless-chrome-crawler：allowedDomains=127.0.0.1 | 改参数（限定范围） | Puppeteer 1.5.0 | `node run_hccrawler.js out_B.jsonl 127.0.0.1` | 2 s | 是 | 1/55 / 1/49 / 0/5 | 54 个 | headless-chrome-crawler/score_B_visited.json |
| V8 | spider-rs：加 `--wait-for-selector .el-menu` | 改参数 | chromey | 见 results.md 第 183 行 | 66 s | 是 | 1/55 / 1/49 / 0/5 | 54 个（页面没渲染出来，等待超时） | spider-rs/score_B_wait_for_selector.json |
| V9 | Crawljax：1360×1020 窗口 + 同源 Cookie | 改参数，并修正 Cookie 注入方式 | Selenium 4.9 | 见 results.md 第 91、248 行 | 11 s | 是 | 1/55 / 1/49 / 0/5 | 54 个（回溯失败，index 状态的候选全被丢弃） | crawljax/score_B_window1360_cookie.json |
| V10 | OpenCrawler：配置文件指定 submit_button | 改参数 | go-rod | `opencrawler crawl <u> -c config_B.yaml` | 18 s | 是 | 0/55 / 0/49 / 0/5 | 全部 55 个（第一页就报 context deadline exceeded） | opencrawler/score_B_submit_selector.json |

各变体的补充说明：
- **V1**：16 条命中里，除种子外的 15 条都是 `http://127.0.0.1:9530/<路由>` 这种不带 `#` 的路径，静态服务器对它们全部返回 404。能计分只是因为路由字符串匹配上了，这些页面并不能直接打开（DECISIONS 第 2 条；[results.md](01-katana-crawlergo/results.md) 第 79 行）。配置 D 的正式成绩是 A5 的 1/55。
- **V3**：DECISIONS 第 3 条写的是“删去 javascript.go:136-158”。终稿组用 `diff` 比对了 ~/bench/src/crawlergo 和 crawlergo-nodom0：删掉的是第 135–158 行，其中第 135 行是注释 `// hook dom0 级事件监听`，两种写法说的是同一处代码。crawlergo 的官方成绩是 A6 的 1/55。
- **“提取到但没访问”的链接**：只作参考，不进上表。D2 算上后是 49/55、49/49、5/5（score_A_visited_plus_links.json），V5 算上后也是 49/55、49/49、5/5（score_B_visited_plus_links.json）。

### 1e. 诊断（不是工具输出）

| 行 | 内容 | 分数 | 依据 |
|---|---|---|---|
| G1 | katana A 加 `-debug -ed`，统计浏览器内部到过的页面状态 URL | 内部 21/55 / 21/49 / 0/5，但工具输出仍是 0/55 | runs/A_diag_debug/internal_state_score.json；results.md 第 24、68 行 |
| G2 | katana C 加 `-debug -ed`，同上 | 内部 21/55 / 21/49 / 0/5 | runs/C_diag_debug/internal_state_score.json |

### 1f. 待补

| 行 | 工具 | 负责 | 状态 |
|---|---|---|---|
| P1 | Explorbot `/freesail` | E 组（06-llm-tools/） | **待补**。将注明“LLM = Claude Sonnet via claude -p shim，不是该工具的默认模型”（DECISIONS 第 6 条） |
| P2 | WALT `discover` | E 组 | **待补**（注明方式同上） |
| P3 | SkillWeaver `explore` | E 组 | **待补**（注明方式同上） |
| P4 | Firecrawl crawl / map | D 组补测（supplement.md） | **待补**。D 组主表标为未实跑：自托管要 5 个服务，本机 docker daemon 没在运行（results.md 第 33 行） |
| P5 | Wapiti `--headless` | D 组补测 | **待补**。主表标为未实跑：headless 只支持 Firefox（第 41 行） |
| P6 | Brozzler | D 组补测 | **待补**。主表标为未实跑：整站爬取要 RethinkDB（第 44 行） |

---

## 2. 主流 agent 浏览器层对照表

来源：[02-agent-browser-layers/table.md](02-agent-browser-layers/table.md)（第 1–13 行）和 [table-supplement.md](02-agent-browser-layers/table-supplement.md)（第 14–18 行，以及替代原第 9 行的 9′）。

- B 组的方法是静态阅读源码、文档和扩展包，**没有做实测**。每行的详细证据在对应的 `notes-*.md`。
- 标“（抽查核实）”或“（抽查修正）”的单元格，是终稿组在附录 C 里核对过的。
- omp 指 can1357/oh-my-pi（CLI 命令就是 `omp`）。另外两个候选是 oh-omp（一个 Pi fork，15 star）和 Oh My Posh（不是 agent），见 notes-omp.md。

| # | agent | 底层 | 页面表示 | 定位方式 | 来源 |
|---|---|---|---|---|---|
| 1 | ChatGPT agent / Atlas | 自研。agent 用远程 visual browser（继承 Operator/CUA）；Atlas 基于 Chromium + OWL；桌面内置浏览器在开发者模式下开放 CDP | **截图**（CUA 原文 “processes raw pixel data”，抽查核实）。text-based browser 的格式**未核实** | 虚拟鼠标键盘。是否按坐标点击**未直接核实** | openai.com/index/computer-using-agent（2025-01-23）；/index/introducing-chatgpt-agent；/index/building-chatgpt-atlas；learn.chatgpt.com/docs/browser.md 第 130–135、250–251 行；[notes](02-agent-browser-layers/notes-chatgpt-agent-atlas.md) |
| 2 | Claude in Chrome | **浏览器扩展（自研）**：内容脚本遍历 DOM，`chrome.debugger` 调 CDP | 扩展自己遍历 DOM 生成的 “accessibility tree” 文本（`role "name" [ref_N]`），**不是 Chromium 的 AX 树**；另有截图和 get_page_text | **ref_N** 或视口坐标 | CRX 1.0.110 `accessibility-tree.js`（格式化后第 26–71、210–276、503–557 行，第 190–228、557 行抽查核实）；[notes](02-agent-browser-layers/notes-claude-in-chrome.md) |
| 3 | OpenAI Codex | CLI **没有内置浏览器**，官方 MCP 示例并列 Playwright MCP 和 chrome-devtools-mcp；桌面 app 和 Cloud（闭源）有内置浏览器 | 桌面端**未核实**；CLI 取决于接的 MCP | 桌面端**未核实**；CLI 接 Playwright MCP 用 ref，接 chrome-devtools-mcp 用 uid | codex-rs features/src/lib.rs 第 370–423 行；learn.chatgpt.com/docs/extend/mcp.md 第 657–658 行；[notes](02-agent-browser-layers/notes-openai-codex.md) |
| 4 | Claude Code | CLI 本身没有浏览器。官方路径是 Claude in Chrome 扩展（`--chrome`，通过 native messaging 连接）；computer use 对浏览器只有 view only 权限 | 同 #2 | 同 #2 | code.claude.com/docs/en/chrome.md 第 9、99、265–280 行，computer-use.md 第 32、91 行（本地快照，抽查核实）；claude 2.1.336 二进制里的工具 schema；[notes](02-agent-browser-layers/notes-claude-code.md) |
| 5 | opencode | CLI 没有浏览器，官方配置示例用 Playwright MCP。桌面 app（Electron）内置 browser，**直接走 CDP** | 桌面端：基于 CDP `Accessibility.getFullAXTree` 的**自定义 AX 文本快照**，另有截图 | **ref**（点击时把 ref 换算成坐标，再用 CDP 发鼠标事件） | gui-plugins/src/browser/snapshot.ts 第 142–151 行（抽查核实）；chromium.ts 第 2726–2733 行；[notes](02-agent-browser-layers/notes-opencode.md) |
| 6 | GitHub Copilot（cloud agent） | **Playwright MCP，默认开启**（cloud agent 与 code review 共用这份配置） | Playwright **aria snapshot**（ai 模式） | **ref**（也接受选择器） | docs.github.com …/configure-mcp-servers，原文 “The GitHub MCP server and Playwright MCP server are enabled by default.”（WebFetch 抽查核实）；[notes](02-agent-browser-layers/notes-github-copilot.md) |
| 7 | Cursor | 自研内置浏览器（“secure web view … controlled using an MCP server running as an extension”），引擎**未核实** | **截图**；另有 “Read page content”，格式**未核实** | **未核实** | docs.grok.com/build/agents-window/agent/tools/browser.md 第 20、24、34–36 行；[notes](02-agent-browser-layers/notes-cursor.md) |
| 8 | Gemini CLI | 内置 `browser_agent`（实验性，**默认关闭**），调用打包进来的 **chrome-devtools-mcp 0.19.0**（puppeteer-core） | chrome-devtools-mcp `take_snapshot` 的 **AX 树文本**；可选 vision 截图 | **uid**；开启 vision 后可用坐标 `click_at` | browserAgentDefinition.ts 第 27、82–86、145 行，docs/core/subagents.md 第 124–131 行（抽查核实）；[notes](02-agent-browser-layers/notes-gemini-cli.md) |
| 9′ | Cline（复核后替代原第 9 行） | 当前 commit 没有任何工具注册处向模型提供 `browser_action`（静态证据）；历史实现基于 puppeteer-core，代码还在仓库里 | 当前：不适用。遗留实现：截图（只截视口） | 当前：不适用。遗留实现：坐标 | sdk/packages/core/src/extensions/tools/definitions.ts 第 955–1019 行（抽查：整个文件没有 “browser” 字样）；[notes](02-agent-browser-layers/notes-cline-supplement.md) |
| 10 | omp（oh-my-pi） | 内置 browser 工具，基于 puppeteer-core 25.18.1（打了补丁）。后端可以是托管 Chromium、CDP URL、经 relay 扩展连接的用户 Chrome，或 WebKit | 默认 `observe()`：**Puppeteer AX 树，只保留交互 role**，带数字 id。另有 `ariaSnapshot()`（eN ref）和截图 | id / ref、CSS/aria/text/xpath 选择器、坐标；另有 `act(intent)` | tab-worker.ts 第 345–363、4056 行（抽查核实，commit 95ebe3e）；[notes](02-agent-browser-layers/notes-omp.md) |
| 11 | Claude computer use（API） | 客户端工具，由开发者的环境执行；参考实现用 xdotool + 截图（OS 层）。另有 browser tool，driver 由开发者自己写 | computer：**只有截图**。browser tool：accessibility tree 文本（带 ref）+ 截图 | computer：**屏幕坐标**。browser tool：ref 或视口坐标 | computer-use-tool.md 第 739–755 行；browser-use-tool.md 第 38、1110–1117、1208 行；[notes](02-agent-browser-layers/notes-claude-computer-use.md) |
| 12 | OpenAI computer use（API） | 客户端 driver。文档的 TypeScript 示例 driver 用 **Playwright**；文档的 Python/Ruby/Go 代码执行示例用 **PyAutoGUI** 操作桌面（**抽查修正**，见附录 C 第 14 条）。另有 BrowserToolset 和托管浏览器 | computer tool：**截图**。BrowserToolset：由 driver 决定 | computer：**坐标**（action.x/y）。BrowserToolset：ref | tools-computer-use.md 第 22–31、830–869 行（本地快照，抽查核实）；WebFetch 2026-12-04；[notes](02-agent-browser-layers/notes-openai-computer-use.md) |
| 13 | Gemini computer use / Project Mariner | API：客户端执行，参考实现用 **Playwright**（抽查核实）。Mariner：Chrome 扩展，已于 2026-05-04 关停（二手报道） | API：**截图**。Mariner：“pixels and web elements …” | API：**归一化坐标**。文档参数表写 0–999，正文和参考实现按 1000 换算（agent.py 第 582–585 行 `x / 1000 * width`）（**抽查修正**）。Mariner：**未核实** | aistudio.google.com/docs/computer-use.md（WebFetch）；google/computer-use-preview playwright.py 第 153–157、378 行；[notes](02-agent-browser-layers/notes-gemini-computer-use-mariner.md) |
| 14 | Manus | 本地：自研 Chrome 扩展，**直接 CDP**。云端：Playwright 1.50 + 改过的 browser-use，**这一点只有第三方字节码重建仓库作证，官方未确认** | 本地：页面转成的 markdown + 带 index 的可点击元素表 + 带高亮框的截图 | 元素 index，或视口坐标 | 扩展 CRX 0.0.70；manus.im 文档；[notes](02-agent-browser-layers/notes-manus.md) |
| 15 | Perplexity Comet | Chromium 系浏览器 + 内置隐藏扩展（二手）；控制接口**未核实** | **未核实** | **未核实** | perplexity.ai/hub/blog/the-new-comet-assistant（2025-11-06，原文 “tools for perceiving and interacting with web environments”，WebFetch 抽查核实）；[notes](02-agent-browser-layers/notes-perplexity-comet.md) |
| 16 | 豆包 | App：**未核实**（二手报道称是隔离虚拟桌面 + 模拟键鼠）。浏览器插件没有 debugger 权限 | **未核实** | **未核实** | [notes](02-agent-browser-layers/notes-doubao.md) |
| 17 | 智谱 AutoGLM（浏览器扩展） | 自研 Chrome 扩展，**直接 CDP** | **截图**（只截视口） | **坐标**，通过 `Input.dispatchMouseEvent` 点击 | CRX 0.1.6 content.js 第 1177–1185、1290–1311 行，截图在约 1574 行（抽查核实）；[notes](02-agent-browser-layers/notes-autoglm.md) |
| 18 | Kimi（浏览器扩展 / WebBridge） | 自研扩展 + 本地守护进程，**直接 CDP** | **AX 树文本快照**（`Accessibility.getFullAXTree`）+ 截图 | **`@eN` ref**、CSS 选择器、语义 locator | CRX 2.0.37 background.js 第 1508、2005、2537、3237、5441、6315 行（抽查核实）；[notes](02-agent-browser-layers/notes-kimi.md) |

按表示归类（只依据上表）：
- **AX 树或 aria 文本 + ref/uid**：#5 opencode 桌面、#6 Copilot、#8 Gemini CLI、#10 omp、#18 Kimi；#3 Codex CLI 取决于接的 MCP。
- **DOM 遍历的自建伪 AX 树 + ref**：#2、#4。
- **截图 + 坐标**：#1、#11、#12、#13（API 部分）、#17、遗留的 #9′，以及只提供截图的 #7。
- **DOM 文本 + index**：#14。
- **未核实**：#15、#16。

---

## 3. 主流浏览器方案对照表

来源：[03-browser-frameworks/table.md](03-browser-frameworks/table.md) 第 13–26 行。

- “最后提交”是 2026-12-04 对默认分支 shallow clone 后 HEAD 的提交时间（raw/clone_out.txt）。
- 热度（stars 和下载量）见原表，这里不再重复。

| 行 | 方案 | 底层 | 表示 | 定位 | 最后提交 | 许可证 | 来源 |
|---|---|---|---|---|---|---|---|
| F1 | browser-use（含 browser-harness） | 直连 CDP（browser-harness daemon + cdp-use） | 1.0 默认模式下，模型自己写 Python 去取，提示词建议 `Accessibility.getFullAXTree`，再加截图；ultrafast 模式的 `bu.state()` 只收 CONTROLS 角色或可聚焦节点 | backendNodeId → 盒模型 → 坐标点击 | 2026-12-02（f109c38）；仓库版本 1.0.11，PyPI 最新 1.0.9 | MIT | [notes-browser-use.md](03-browser-frameworks/notes-browser-use.md) |
| F2 | chrome-devtools-mcp | Puppeteer 26.0.0（抽查核实） | AX 树文本快照：`accessibility.snapshot`，默认 `interestingOnly`（`verbose` 时关闭），每个节点带 uid（**抽查后修正措辞**） | uid；坐标点击需要 `--experimentalVision` | 2026-12-03（dff6128，抽查核实） | Apache-2.0（抽查核实） | src/TextSnapshot.ts 第 124–127、157–160 行；[notes](03-browser-frameworks/notes-chrome-devtools-mcp.md) |
| F3 | agent-browser（vercel-labs） | 原生 Rust，直连 CDP | AX 树（`getFullAXTree`），再补上 cursor:pointer、onclick 等信号的元素 | ref（`@e1`）；也接受 CSS 选择器 | 2026-12-03（9026633） | Apache-2.0 | cli/src/native/snapshot.rs 第 802、909、1438 行起（抽查核实）；[notes](03-browser-frameworks/notes-agent-browser.md) |
| F4 | Playwright MCP | Playwright（核心代码已迁进 playwright-core/src/tools） | ai 模式 aria snapshot（YAML），包含 generic 节点，标注 cursor=pointer | ref（`e12`）；也接受 CSS 或 locator 字符串 | 2026-12-01（1c32920）；0.0.86 | Apache-2.0 | tools/backend/tab.ts 第 514–516 行（抽查核实）；[notes](03-browser-frameworks/notes-playwright-mcp.md) |
| F5 | UI-TARS-desktop / Agent TARS | Puppeteer-core 24.7.2；桌面 operator 用 nut-js | dom 模式（buildDomTree，移植自 browser-use）、视觉模式（截图）、默认两者混合 | dom 模式按索引；视觉模式按坐标 | 2026-10-09（3ac2cb8）；UI-TARS 模型仓库 2025-09-05 | Apache-2.0 | [notes-ui-tars.md](03-browser-frameworks/notes-ui-tars.md) |
| F6 | page-agent（alibaba） | 注入页面的 JS，不依赖自动化框架 | 扁平 DOM 树加 `[index]` 文本，默认整页（viewportExpansion −1） | 索引 → DOM 引用 | 2026-11-18（d8dd334） | MIT | [notes-page-agent.md](03-browser-frameworks/notes-page-agent.md) |
| F7 | Stagehand（browserbase） | CDP。v4 把执行层搬进 Chrome 扩展的 service worker | “混合 AX 树”：`getFullAXTree` 加 DOM 生成的 xpath 映射 | elementId → `xpath=…` 选择器 | 2026-12-03（7720c3f）；4.5.0 | MIT | packages/extension/services/observeService.ts 第 151 行（抽查核实）；[notes](03-browser-frameworks/notes-stagehand.md) |
| F8 | Skyvern | Playwright 1.61.0（Python） | domUtils.js 构建元素树，序列化成带 ID 的 HTML；截图可选 | `[unique_id="…"]` | 2026-12-03（f458009） | AGPL-3.0 | [notes-skyvern.md](03-browser-frameworks/notes-skyvern.md) |
| F9 | Midscene.js | Puppeteer、Playwright 或 Chrome 扩展桥接，三选一 | 截图（纯视觉） | 坐标（bbox 或 point） | 2026-12-03（b9fe7dd） | MIT | [notes-midscene.md](03-browser-frameworks/notes-midscene.md) |
| F10 | Playwright CLI | Playwright（与 Playwright MCP 共用 backend） | 同 F4，但快照默认写进 .yml 文件 | ref；`generate-locator <ref>` | 2026-11-30（bca79d3） | Apache-2.0 | [notes-playwright-cli.md](03-browser-frameworks/notes-playwright-cli.md) |
| F11 | Nanobrowser | Chrome 扩展：chrome.debugger 发 CDP，用 puppeteer-core 跟踪 frame | 两层：每个 frame 一次 `getFullAXTree`，加 `DOMSnapshot.captureSnapshot` 补 AX 树漏掉的可点元素 | ref | 2026-11-23（f24c0cb，抽查核实） | Apache-2.0 | perception/capture.ts 第 1、217–231、261 行（抽查核实）；[notes](03-browser-frameworks/notes-nanobrowser.md) |
| F12 | mcp-chrome（hangwin） | Chrome 扩展 + native messaging | 注入脚本在 DOM 上推断角色，生成伪 AX 树 | ref（`ref_N`） | 2026-01-06（f48e717，抽查核实），约 11 个月没有更新 | MIT | [notes-mcp-chrome.md](03-browser-frameworks/notes-mcp-chrome.md) |

对“已有结论”的补充：
- chrome-devtools-mcp 的工具数从已有结论记录的 33 个增加到 63 个，仍然没有爬取或探索工具（table.md 第 16、79 行）。
- Stagehand 已升到 v4（4.5.0），执行层搬进了扩展，SDK 不再依赖 devtools-protocol（第 21 行）。
- browser-use 仓库版本是 1.0.11，PyPI 最新是 1.0.9（第 15 行）。
- workflow-use 本轮没有新信息，已有结论记为 AGPL，只有录制、回放和按提示运行，没有探索模式。
- 已归档或热度低的 Browserbase MCP、AgentQL、LaVague 等，见原表第 28–40 行。

**探索能力**：12 个方案都是任务型，没有无任务探索或爬取模式（table.md 第 76–82 行）。
- 逐一核查过的：Playwright MCP / CLI、chrome-devtools-mcp、agent-browser、Skyvern；
- 其余只按 README 判断；
- Skyvern 的那句 “This is NOT a generic crawler” 出自它的 MCP 验证提示词（skyvern/cli/mcp_tools/prompts.py 第 515 行，抽查核实），说的是这个提示词的用途，不是整个产品的声明。

**感知层实测**（C 组，不用 LLM，[perception-test.md](03-browser-frameworks/perception-test.md) 第 33–72 行）：Playwright ai 快照、agent-browser `snapshot -i`、chrome-devtools-mcp `take_snapshot`、page-agent dom_tree 四种表示：
- 侧栏折叠时：菜单 10/49、嵌套 0/5；
- 用脚本展开全部子菜单后：菜单 48/49、嵌套 5/5、子菜单标题 11/11，漏掉的 /profile/index 不在侧栏里；
- 已展开的下拉：选项 4/4，用各自的句柄都能点中。

---

## 4. 结论

### 4.1 下游 agent 用哪种底层和表示时，用哪个探索器建知识库

先列出选型依据的实测事实：

1. **路由层覆盖最高的黑盒工具，做的都是“跟着 `<a href="#/…">` 走并保留片段”，没有点击探索**。成绩都是 51/55、49/49、5/5，漏掉的都是同样 4 个没有链接指向的路由：
   - Crawlee keepUrlFragment（H2）；
   - Browsertrix page-spa（D9，正式，805 s）；
   - Scrapy + scrapy-playwright 保留片段指纹（V4，变体，19.4 s）；
   - crawlergo 改源码版（V3，非官方）。

   【依据：表 1 H2、D9、V4、V3；04-crawler-candidates/results.md 第 260–263 行】
2. **点击式状态探索器在这个靶子上全部 ≤2/55**：katana `-interactive`（A1–A3，0/55）、Crawljax（D10、V9，1/55）、ZAP AJAX Spider（D4，0/55）、htcrawl（H7，2/55，不会自行结束）、Crawlee 点击模式（H4，1/55）。【依据：表 1 对应行】
3. **工具默认配置几乎都丢掉 `#` 片段**，所以 hash 路由站上默认成绩都 ≤1/55：
   - 新跑的 10 个工具默认配置全部 ≤1/55（04 results.md 第 264–267 行）；
   - 有源码为证、不可配置的：Crawl4AI（utils.py 第 2436–2437 行，抽查核实）、spider-rs（abs.rs 第 111、141 行，抽查核实）、headless-chrome-crawler（helper.js 第 72–80 行，抽查核实）、katana（response.go 第 64–72 行，加上 rod 的 `NetworkRequest.URL` 本身就不含片段，抽查核实）。
4. **这些 51/55 工具产出的都是 URL 清单，不记录元素**，任何能导航到 URL 的 agent 都能用，但只能复用“去哪个页面”。【依据：04 results.md 第 300–310、330–332 行】
5. **ref/uid 是临时句柄，选择器才能持久保存**：
   - Playwright MCP 的 `target` 参数既接受快照 ref，也接受选择器字符串（coreBundle.js 第 64332–64340 行，抽查核实）；ref 过期会报 “not found in the current page snapshot”；
   - chrome-devtools-mcp 的 uid 由 `${snapshotId}_${idCounter++}` 在会话内分配（TextSnapshot.ts 第 157–160 行，抽查核实）。它能不能跨会话保持稳定，本轮**没有实测**，按代码推断不能。

   【依据：04 results.md 第 281–286 行】
6. **下拉可见性的裁决**（DECISIONS 第 4、7 条；[05-adjudication/dropdown-visibility.md](05-adjudication/dropdown-visibility.md) 第 61–64、80–93、105–113 行）：
   - **收起时**：AX 树、aria snapshot、chrome-devtools-mcp 都是 0/13，监听器法是 13/13。选项其实在 DOM 里，只是 popper 容器 `display:none`，浏览器不渲染。
   - **先点开触发器、再重新取快照**：所有表示都能看到选项并点中，Playwright aria-ref 10/10，chrome-devtools-mcp uid 9/10（点 checkbox label 内文字的 uid 超时）。终稿组用 raw/results.json 复数核实过。
   - **两个例外**：一是远程搜索下拉在收起时 DOM 里根本没有选项，监听器法也是 0/72；二是 checkbox 选项上没有 click 监听，监听器法 0/3，而 aria 展开后是 3/3。
   - 所以已有结论里那句“下游 agent 如果用这类表示，它自己也点不到这些选项”应改为：**收起时这类表示看不到选项，要先展开；展开后能看到也能点中**。D 组 results.md 第 294、319 行引用了这条基线（“先天缺失”），也要加上“收起态”这个限定。
   - 方法论：**探索器在发现阶段用监听器法，下游执行时按“先展开、再取快照”操作**。

据此给出的选型：

| 下游的底层 / 表示 | 代表 agent（表 2） | 路由层：用哪个探索器建清单（实测依据） | 元素层（下拉、弹窗、tab 等）：知识库存什么 |
|---|---|---|---|
| **Playwright / Playwright MCP 的 aria snapshot + ref** | #6 GitHub Copilot；#5 opencode CLI、#3 Codex CLI 接 Playwright MCP 时 | 用同底层的 **Crawlee（Playwright）+ keepUrlFragment**（H2，51/55，已有结论）。如果接受变体，可用 **Scrapy + scrapy-playwright + keep_fragments 指纹**（V4，51/55，19.4 s，能自行结束）。【依据：表 1 H2、V4】 | 本轮实测**没有**工具产出可用的元素级知识（事实 2）。知识库应存“路由 + 持久选择器（CSS 或 `xpath=`）+ 展开路径”，不要存 ref（事实 5）。下拉要记成“触发器 → 展开 → 选项”，执行时先展开再取快照；Playwright 这样操作实测 10/10（事实 6）。Crawljax 记录的 XPath 交给 Playwright 能直接定位并点击，但位置式 XPath 依赖状态：登录页记录的按钮在 dashboard 上找不到（count=0）【依据：04 results.md 第 253–256 行】 |
| **Puppeteer / 直连 CDP + Chrome AX 树**（uid、`@eN`、数字 id） | #8 Gemini CLI（chrome-devtools-mcp）、#18 Kimi、#5 opencode 桌面、#10 omp；方案 F2、F3 | 用 Puppeteer 系的 **Browsertrix Crawler `--scopeType page-spa`**（D9，51/55，805 s，正式，文档推荐用法），或 **Crawlee（Puppeteer）+ keepUrlFragment**（H2）。同为 CDP 系的 crawlergo 原版只有 1/55（A6），katana 所有模式输出都是 0/55（A1–A5），**都不能用**。【依据：表 1 D9、H2、A1–A6】 | 同上一行。chrome-devtools-mcp 展开后用 uid 点击 9/10，失败的一次是 checkbox（事实 6） |
| **扩展 + DOM 遍历式伪 AX 树**（ref_N） | #2 Claude in Chrome、#4 Claude Code；方案 F12 mcp-chrome | 本轮**没有实测**任何基于扩展的探索器（archiveweb.page 未跑，04 results.md 第 49 行）。路由层可以复用上面任一 51/55 工具的 URL 清单（事实 4） | 这类表示不是 Chromium AX 树，裁决实验**没有覆盖**。B 组读源码认为 filter=all 包含不可见元素（table.md 第 37 行），那么收起时能不能列出选项，**未实测** |
| **截图 + 坐标** | #1 ChatGPT agent / Atlas、#11 #12 #13 三家 computer use API、#17 AutoGLM；#7 Cursor（表示是截图，定位方式未核实）；方案 F9 Midscene | 只能复用 URL 清单（事实 4） | 本轮没有实测任何以截图或坐标记录元素的探索器，**没有依据可以推荐** |
| **DOM 序列化 + 索引** | #14 Manus 本地扩展；方案 F5 Agent TARS dom 模式、F6 page-agent、F8 Skyvern | 只能复用 URL 清单（事实 4） | page-agent 感知层展开后菜单 48/49、选项 4/4（perception-test.md 第 52、64 行）。索引能不能跨快照保持稳定，**未核实** |
| **只要路由清单，而且框架的路由表可读** | 任意 | spa_recon 读框架路由表，55/55（H1），但只适用于它支持的框架，不是黑盒探索 | — |

其他结论：
- **katana v1.9.0 目前不适合在这类 hash 路由 SPA 上建知识库**：
  - 输出只有网络请求，片段被丢掉，所以 A1–A5 都是 0–1/55；
  - 浏览器内部其实到过 21/55 个路由，但这些 URL 没有进输出（G1、G2）；
  - 交互模式提前停止，是因为元素重新查找失败（A 诊断运行 76 次失败中 68 次是 `element disappeared`）以及状态恢复失败。

  【依据：01 results.md 第 66–72 行】
- **crawlergo 原版在这个靶子上失效**：它注入的 dom0 钩子让 webpack 的 CSS chunk 永远加载不完，侧栏渲染不出来；删掉这段代码后能到 51/55（V3）。另外它只把 Cookie 放在请求头里，不进浏览器 Cookie jar。【依据：01 results.md 第 62、83–85 行；源码抽查见附录 C 第 1、5 条】
- **LLM 驱动的探索器（Explorbot / WALT / SkillWeaver）**：**待补（E 组）**，见 §4.3。

### 4.2 仍然没有现成工具解决的问题

以下只限本轮实测和源码调研的范围：

1. **没有链接指向的路由**：/login、/auth-redirect、/404、/401 被所有 51/55 工具漏掉（H2、D9、V4、V3）。只有读框架路由表的 spa_recon 拿到了 55/55（H1），而它不是黑盒工具，只支持特定框架。【依据：表 1 对应行的 missed 列】
2. **点击式状态探索在这个 SPA 上不可用，核心卡在“回到某个状态”**：
   - katana 回退时报 `restored a different UI state`，或者 SimHash 不匹配。原因是每访问一页标签栏就多一个页签，子菜单展开状态也变了；
   - Crawljax 回溯时重载起始 URL，得到的 DOM 被判成新状态，结果 index 状态的 63 个候选全被丢弃；
   - 已有结论的底层实测是：按记录的操作路径重放 4/4，重新加载 URL 只有 1/4。

   本轮测到的点击式工具没有一个按操作路径重放成功，成绩都 ≤2/55。【依据：01 results.md 第 70–72 行；04 results.md 第 248–252、268 行；表 1 A1–A3、D10、V9、H7】
3. **没有工具产出“能持久保存、带状态限定”的元素级知识**：
   - 只记 URL 的工具不记录元素（04 results.md 第 330–331 行）；
   - ref、uid、BrowserGym bid 只在当次快照或加载内有效（第 337–338 行）；
   - 记 XPath 的 Crawljax，位置式 XPath 依赖记录时的状态（第 256 行），而且它在本靶上只有 1/55。
4. **发现阶段和执行阶段的表示错位，没有哪一种表示能覆盖所有情况**：
   - 收起时，监听器法能看到 13/13，AX、aria、chrome-devtools-mcp 都是 0/13；
   - 远程搜索下拉在收起时任何表示都是 0；
   - checkbox 选项监听器法是 0/3，而 aria 展开后是 3/3。

   本轮测到的工具没有一个同时具备“用监听器法发现”和“先展开、再取快照执行”这两步。katana 用了监听器法找候选（已有结论），但实测 0/55。【依据：05-adjudication/dropdown-visibility.md 第 61–64、74–76、111–113 行；表 1 A1–A3】
5. **主流 agent 的浏览器层上，没有不依赖 LLM 的无任务探索器**：
   - C 组 12 个浏览器方案都是任务型（table.md 第 76–82 行）；
   - 已有结论里的 browser-use、Stagehand、chrome-devtools-mcp、workflow-use 也都必须给任务；
   - 能跑出 51/55 的非 LLM 工具，底层是 Playwright 或 Puppeteer，但它们输出的是 URL，而不是这些 agent 用的快照表示。
   - 同一底层上的 LLM 探索器（Explorbot、WALT、SkillWeaver）效果如何，**待 E 组补充**。
6. **前端 Mock 接口时，网络层拿不到接口**：靶子的接口由 Mock.js 在前端拦截，网络层看到 0 个 XHR（已有结论）。本轮只输出 HTTP 请求的 ZAP AJAX Spider、rad 都是 0/55（D4、D7）。本轮没有测到能在这种情况下发现接口的工具。

### 4.3 待补（E 组与 D 组补测）

- **E 组（06-llm-tools/）**：Explorbot `/freesail`、WALT `discover`、SkillWeaver `explore` 的成绩、耗时、能否自行结束、missed，以及它们记录的表示能否复用。合并时并入表 1 的 P1–P3，并按 DECISIONS 第 6 条注明“LLM = Claude Sonnet via claude -p shim，不是这些工具的默认模型”。合并后再看 §4.1 和 §4.2 第 5 条要不要修改。**本稿没有采用 E 组目录里的任何中间文件。**
- **D 组补测（04-crawler-candidates/supplement.md）**：Firecrawl / Wapiti / Brozzler，合并时并入 P4–P6。

---

## 附录 A：方法说明

- **靶子**：按说明书第 1 步搭建，`http://127.0.0.1:9530/vue-element-admin/`，由 python http.server 提供，gh-pages 提交 9b5959ee（2020-09-07）。登录 Cookie 为 `Admin-Token=admin-token`。【依据：00-setup/setup.md；01 results.md 第 3 行】
- **标准答案**：`~/bench/gt.json`，55 条，其中菜单可见（hidden=0）49 条，以 `/nested/` 开头的 5 条。终稿组把它与说明书原文逐项比对，内容相同（附录 D）。
- **打分脚本**：`~/bench/score.py`，与说明书原文 `diff` 无差异。所有工具都把输出抽成一行一个的 URL 文件，再执行 `python3 ~/bench/score.py urls.txt ~/bench/gt.json`。
  - 自测：55 条全集得 55/55，只给根 URL 得 0/55（setup.md）。
  - 规则的副作用：不含 `#` 的 URL 会去掉主机名和 `/vue-element-admin` 前缀后按路径比较。所以静态服务器返回 404 的路径也能计分（V1），站外 URL 也可能误命中（D5 因此只用 127.0.0.1 的 URL 打分）。
  - 各工具的 URL 抽取字段：katana 用 `request.endpoint`；crawlergo 用 `all_req_list[].url` 加 `req_list[].url`（01 results.md 第 54–57 行）；D 组各工具见 04 results.md 第 2b 节每个工具的“URL 抽取字段”一条。
- **“能否自行结束”**：工具在时间上限内自己退出算“能”。A 组的上限是 `-ct 20m`，外加 1800 s 硬超时（meta.txt）；D 组是 `timeout 1200`。katana 的“能”是被连续失败 10 次触发提前停止，不是队列跑空，已在表里注明。
- **浏览器**：统一用 Chrome for Testing 158.0.8127.88（/opt/pw-browsers/chromium-1243）。Python Playwright / patchright 期望的 revision 不同，D 组用符号链接指到这一个浏览器（04 results.md 第 10–13 行）。
- **并发限制**：
  - 机器是 4 核、15 GiB 内存（setup.md）；
  - A 组和 D 组各自声明同一时刻只跑 1 个浏览器类爬虫（01 results.md 第 6 行，04 results.md 第 14 行）；
  - 但 A 组在 03:25–03:26 看到了别的组的 Playwright 浏览器，所以组和组之间有过重叠，耗时可能受影响；
  - E 组的 shim 最多同时跑 4 个 claude 进程（06-llm-tools/shim.md）。
- **登录方式实测**：
  - 有效：浏览器侧 Cookie，包括 Playwright storage_state 或 cookies 参数、Puppeteer cookies、带 expires 的 Chrome profile、WebDriver addCookie（必须先打开同源的非 SPA 页）；
  - 无效：只设 Cookie 请求头（crawlergo、rad、Scrapy `cookies=`），因为靶子读的是 document.cookie。

  【依据：04 results.md 第 269–271 行；01 results.md 第 62 行】

## 附录 B：团队与执行说明

- **子 agent 没有 Agent 工具**，各组都由组长一人独立完成，没有分派组员（DECISIONS 第 5 条；02 table.md 第 56 行；04 results.md 第 3 行）。终稿组同样由组长一人完成合并和抽查。
- **LLM 工具通过 claude -p shim 实跑**（DECISIONS 第 6 条；[06-llm-tools/shim.md](06-llm-tools/shim.md)）：
  - 环境里没有 LLM API key（setup.md “LLM keys”一节）。E 组写了一个本地 HTTP shim，接受 OpenAI Chat、Responses 和 Anthropic Messages 格式的请求，转给本机官方 `claude -p --model sonnet` 处理；
  - 工具调用的参数和 json_schema 输出都用 jsonschema 校验，失败最多重试 3 次；
  - 请求里的模型名一律忽略，所以结果代表的是“Claude Sonnet via claude -p shim”，**不是这些工具的默认模型**；
  - E 组的成绩尚未合并（§4.3）。
- **执行中的违规或意外事件**（照实记录）：
  - D 组：OpenCrawler（go-rod）第一次运行时自己下载了 Chromium 1131657（约 479 MB），发现后已删除，之后改用 Chrome 158（04 results.md 第 13、212–215 行）；
  - D 组：ZAP 启动时自动更新了若干 add-on（第 142 行）；
  - E 组：第一次探测时有一次 `claude -p` 没加 `--no-session-persistence`，留下了一个会话文件（shim.md）。
- 没有执行 git commit 或 push。终稿组没有改动各组的原文件。

## 附录 C：来源抽查（终稿组，2026-12-04）

核对方式：文件路径加行号的，打开 `~/bench/src` 下的源码（或 `~/bench/src/docs` 的文档快照）核对；URL 用 WebFetch 核对。共抽查 30 条，覆盖 A、B、C、D 组和裁决组。

| # | 组 | 原文引用 | 核对方式 | 结果 | 处理 |
|---|---|---|---|---|---|
| 1 | A | crawlergo pkg/js/javascript.go 第 135/136–158 行：在 `HTMLElement.prototype` 上只定义 setter | 读源码 + `diff crawlergo crawlergo-nodom0` | 一致。第 135 行是注释，第 136 行是 `Object.defineProperties(HTMLElement.prototype, {`，第 158 行收尾；E3 删掉的正是 135–158 | DECISIONS 写的 136–158 与 A 组写的 135–158 指同一段代码，正文已注明 |
| 2 | A | katana pkg/navigation/response.go 第 64–72 行丢 `#` 链接 | 读源码 | 一致：以 `#` 开头的返回 ""，其余 `absURL.Fragment = ""` | — |
| 3 | A | katana cmd/katana/main.go 第 171–178 行：交互模式默认参数 | 读源码 | 一致：深度 4、默认选择器、1000 个状态、10000 次动作、settle 2s、duration 0 | — |
| 4 | A | rod v0.117.0 lib/proto/network.go 第 360–364 行：“Request URL (without fragment)” | 读源码 | 一致 | — |
| 5 | A | crawlergo pkg/engine/tab.go 第 77–81、185 行：Cookie 只经 `SetExtraHTTPHeaders` 发出；go.mod 依赖 chromedp v0.8.2 | 读源码 | 一致 | — |
| 6 | B | Gemini CLI browserAgentDefinition.ts 第 27、82–86、145 行；subagents.md 第 124–131 行 | 读源码 | 一致：`browser_agent`、uid 用法、`experimental: true`、“The browser agent is disabled by default” | — |
| 7 | B | omp tab-worker.ts 第 345–363 行 INTERACTIVE_AX_ROLES；第 4056 行 viewportOnly 默认 false | 读源码（commit 95ebe3e） | 一致 | — |
| 8 | B | opencode gui-plugins/src/browser/snapshot.ts 第 142–151 行：没有 name 的 generic 当作 wrapper | 读源码（commit 793fe4fd） | 一致 | — |
| 9 | B | Claude in Chrome accessibility-tree.js（格式化后）第 190–197、210–228、557 行 | 读格式化后的扩展代码（manifest 版本 1.0.110） | 一致：文本 ≥3 字符；interactive 判定为 a/button/input…、onclick、tabindex、role=button/link；filter 默认 "all" | — |
| 10 | B | Kimi CRX 2.0.37 background.js 第 1508、2005、2537、3237、5441、6315 行 | 读格式化后的扩展代码 | 一致：debugger.attach、`Accessibility.getFullAXTree`、`@` ref、`Page.captureScreenshot` | — |
| 11 | B | AutoGLM CRX content.js 第 1177–1185、1290–1311、1558–1580 行 | 读格式化后的扩展代码 | 一致：debugger.attach、`Input.dispatchMouseEvent`、`Page.captureScreenshot`（约第 1574 行） | — |
| 12 | B | docs.github.com …/configure-mcp-servers：Playwright MCP 默认开启 | WebFetch | 一致：“The GitHub MCP server and Playwright MCP server are enabled by default.” | — |
| 13 | B | openai.com/index/computer-using-agent（2025-01-23）：基于截图 | WebFetch | 一致：“CUA processes raw pixel data …”，“uses a virtual mouse and keyboard”，日期 2025-01-23 | — |
| 14 | B | OpenAI computer use：“官方示例用 Playwright”（tools-computer-use.md 第 830–869 行） | 读本地快照 + WebFetch 当前页面 | 本地快照的行号一致（TypeScript driver `import { chromium } from "playwright"`、`page.mouse.click(action.x, action.y)`）。当前页面另写明 Python/Ruby/Go 的代码执行示例用 PyAutoGUI | **修正后注明**：表 2 #12 改为“TypeScript 示例用 Playwright，Python/Ruby/Go 示例用 PyAutoGUI” |
| 15 | B | Gemini computer use：“归一化坐标 0–999”；参考实现用 Playwright | WebFetch + 读 google_computer-use-preview 源码 | 坐标：文档参数表写 0–999，正文写 “normalized 1000x1000”，示例写 0–1000，agent.py 第 582–585 行按 `/1000` 换算。Playwright：playwright.py 第 153–157 行 `self._page.mouse.click(x, y)`，一致 | **修正后注明**：表 2 #13 写明两种说法并存 |
| 16 | B | Claude Code chrome.md 第 9、99、265–280 行；computer-use.md 第 32、91 行 | 读本地文档快照 | 一致：Claude in Chrome 集成、`claude-in-chrome` MCP、native messaging host、浏览器只有 view only | — |
| 17 | B | perplexity.ai/hub/blog/the-new-comet-assistant（2025-11-06） | WebFetch | 一致：有原文 “tools for perceiving and interacting with web environments”，日期 2025-11-06 | — |
| 18 | B | Cline 当前注册处没有 browser_action（definitions.ts 第 955–1019 行） | grep 源码 | 一致：该文件没有 “browser” 字样（只能证明这个文件里没有，不能排除别处注册） | — |
| 19 | C | chrome-devtools-mcp src/TextSnapshot.ts 第 124–127 行：`accessibility.snapshot({interestingOnly:true})` | 读源码（dff6128） | 实际代码是 `interestingOnly: !verbose`，也就是默认为 true、verbose 时为 false；puppeteer 26.0.0；Apache-2.0 | **修正措辞**：表 3 F2 写成“默认 interestingOnly（verbose 时关闭）” |
| 20 | C | Playwright tools/backend/tab.ts 第 514–516 行：`ariaSnapshot({ mode: 'ai' })` | 读源码 | 一致 | — |
| 21 | C | agent-browser snapshot.rs 第 802、909、1438 行起 | 读源码 | 一致：`Accessibility.getFullAXTree`、预先收集 cursor 可交互元素、CURSOR_DETECTION_JS | — |
| 22 | C | Skyvern prompts.py 第 515 行 “This is NOT a generic crawler” | grep 源码 | 行号和原文一致，但上下文是 MCP 验证提示词 | 表 3 下方注明上下文 |
| 23 | C | Stagehand observeService.ts 第 151 行转成 `xpath=` | 读源码（packages/extension/services/observeService.ts） | 一致 | — |
| 24 | C | mcp-chrome 最后提交 2026-01-06（f48e717）；Nanobrowser capture.ts 两层感知 | `git log`、读源码 | 一致 | — |
| 25 | D | Crawl4AI utils.py 第 2436–2437 行 “Remove fragment entirely” | 读源码 | 一致 | — |
| 26 | D | Scrapy utils/request.py `keep_fragments: bool = False`，docstring 建议无头浏览器时设为 True | 读 site-packages | 一致（第 40 行；docstring 原文 “for instance when handling requests with a headless browser”） | — |
| 27 | D | Browsertrix seeds.ts 第 202–211 行：page-spa 设 allowHash=true | 读源码；另读 docs crawl-scope.md 第 15 行 | 一致；文档写明 “Useful for single-page apps” | 用作 D9 计为正式的依据 |
| 28 | D | headless-chrome-crawler lib/helper.js 第 72–80 行；spider-rs abs.rs 第 111、141 行 | 读源码 | 一致：`startsWith(url,'#') → null`、`.split('#')[0]`；`set_fragment(None)` | — |
| 29 | D | Scrapling _stealth.py 第 599–604 行：goto 返回 None 时 raise | 读源码（6c61f60） | 一致：第 600 行 goto，第 603–604 行 `raise RuntimeError("Failed to get response …")` | — |
| 30 | 裁决 | 展开后 pw aria-ref 10/10、cdm uid 9/10；ct-type 收起态各表示为 0、监听器 4/4 | 读 05-adjudication/raw/results.json 复数 | 一致：pw ok 10/10；cdm 只有 cr-platform 报 “did not become interactive”；ct-type 收起时 pwDefault/pwAiText/pwAiRef/axOptNode/cdm 都是 0，hookOpts=4、cdpOpts=4 | — |

抽查小结：
- 30 条里 26 条完全一致，3 条修正措辞或补充（第 14、15、19 条），1 条补充上下文（第 22 条）；
- 没有发现核对不上、需要改成“未核实”的条目；
- 已有结论里的源码事实（qa-agent、WebChallenger、Explorbot、WALT 等）本轮没有复核，照原文沿用。

## 附录 D：分数核对

- **说明书原文与本地文件**：`~/bench/score.py` 与说明书第 2 步的代码 `diff` 无差异；`~/bench/gt.json` 与说明书原文逐项相同（55 条，可见 49 条，嵌套 5 条）。
- **表中分数在 score JSON 里都能找到**：终稿组读取了 01-katana-crawlergo/runs/*/score*.json、internal_state_score.json 和 04-crawler-candidates/*/score*.json 全部 49 个文件，表 1 的 A、D、V、G 各行分数和 missed 都与文件一致。
- **重算**：对其中 11 个配置用 `python3 -I ~/bench/score.py <urls 文件> ~/bench/gt.json` 重算，与存档的 JSON **全部一致（MATCH）**。

| 表 1 行 | urls 文件 | 重算结果 |
|---|---|---|
| A1 | 01-katana-crawlergo/runs/A_interactive_dashboard/urls.txt | 0/55 0/49 0/5，MATCH |
| A5 | runs/D_standard_jc/urls.txt | 1/55 1/49 0/5，MATCH |
| A6 | runs/E_crawlergo/urls.txt | 1/55 1/49 0/5，MATCH |
| V1 | runs/D2_standard_jc_duf/urls.txt | 16/55 15/49 2/5，MATCH |
| V3 | runs/E3_diag_nodom0_cookiejar/urls.txt | 51/55 49/49 5/5，MATCH |
| D1 | 04-crawler-candidates/crawl4ai/urls_default.txt | 1/55 1/49 0/5，MATCH |
| D4 | zap-ajax-spider/urls_A_chrome_headless.txt | 0/55 0/49 0/5，MATCH |
| D9 | browsertrix/urls_B_page-spa.txt | 51/55 49/49 5/5，MATCH |
| D10 | crawljax/urls_A_default_window.txt | 1/55 1/49 0/5，MATCH |
| V4 | scrapy-playwright/urls_B_visited.txt | 51/55 49/49 5/5，MATCH |
| V5 | scrapling/urls_B_visited.txt | 20/55 20/49 2/5，MATCH |

- **H 行**（已有结论）没有 score JSON，照说明书原文抄录。
- 1/55 各行的唯一命中都是 `/dashboard`（逐个 JSON 核对）。

## 附录 E：未核实事项汇总

**A 组**（01 results.md 第 88–92 行）
- katana 的 Releases 二进制和 docker 两种安装方式没试，因为第 1 种已经成功；
- 没跑 katana 不带 `-sc`/`-scp` 时自动下载 chrome-headless-shell 的路径；
- crawlergo 原版只带请求头 Cookie 时浏览器是否落到 /login：结论来自独立的 Playwright 对照实验，crawlergo 自己的输出看不出来；
- katana 普通爬取阶段报 “could not find path to origin page” 的原因，是按日志和源码推断的，没有单独做实验（第 71 行）；
- katana 的 `-ai-*` 参数没有用到。

**B 组**
- ChatGPT agent 的定位方式，以及 text-based browser 的格式；
- Codex 桌面端的表示和定位；
- Cursor 的引擎和定位，以及 “Read page content” 的格式；
- Mariner 的定位；
- Perplexity Comet、豆包 App、Kimi OK Computer 三项全部未核实；
- Manus 云端用 Playwright + browser-use 一事，只有第三方重建代码作证，官方未确认；
- Cline 当前是否还在别处注册 browser_action（只有静态证据）；
- Claude、OpenAI、Gemini 三家 computer use 的用量，豆包插件 10 万用户，Comet、豆包、Kimi 的用户数；
- “没有 role 的可点击 div / 视口外元素”那张表里 Codex 桌面、Cursor、Mariner 三行；
- 全部来自静态阅读，没有实测（table.md 第 4、14 行；table-supplement.md 第 22–25 行）。

**C 组**
- Nanobrowser 的 Chrome 商店安装量；
- Browser MCP、executeautomation/mcp-playwright、dev-browser 的表示和定位；
- 感知层没有实测的：browser-use 1.0 ultrafast、Stagehand v4、Nanobrowser、mcp-chrome、Agent TARS 的 DOM 模式、Skyvern domUtils、Midscene / UI-TARS；
- 除逐一核查的 5 个方案外，其余方案“没有探索模式”只按 README 判断（table.md 第 35–37、82 行；perception-test.md 第 82–87 行）。

**D 组**
- 未实跑：Firecrawl、Maxun、Wapiti、Brozzler、Black Widow、qualstate、archiveweb.page（其中 Firecrawl、Wapiti、Brozzler 待补测）；
- ZAP 登录是否生效；
- spider-rs 登录是否生效，以及页面不渲染的原因；
- OpenCrawler B 的超时时序（推断，没有逐一计时）；
- Maxun 的 hash 路由行为（按代码推断）；
- AutoE2E 是否公开代码；qualstate 的底层；
- 1b 表里的 LLM 工具当时一律标为“未实跑”，现由 E 组覆盖（DECISIONS 第 6 条），待补。

**终稿组本轮新增**
- chrome-devtools-mcp 的 uid 能否跨会话保持稳定，未实测；
- page-agent 的索引能否跨快照保持稳定，未核实；
- Claude in Chrome（filter=all）收起时能否列出下拉选项，未实测；
- 已有结论里的源码事实（qa-agent agent.py 第 794 行、WebChallenger agent.py 第 773–775 行，以及 Explorbot、WALT、SkillWeaver、testzeus-hercules 各条）本轮没有复核。
