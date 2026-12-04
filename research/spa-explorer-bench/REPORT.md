# 黑盒 SPA 探索工具实测与主流 agent 浏览器层调研：终稿（第 2 版）

- 日期：2026-12-04。靶子是 vue-element-admin（gh-pages 提交 9b5959ee，hash 路由），标准答案 55 个页面，其中菜单可见 49 个、嵌套菜单 5 个。方法见附录 A。
- 本文只合并各组产出，不补充新的实测。每条结论后面的【依据】指向本文的表格行或组文件，路径相对于本目录。
- 口径以 [DECISIONS.md](DECISIONS.md) 第 1–9 条为准：
  - **正式成绩**只取说明书第 3 步的配置 A–E，以及 D 组按工具默认用法或文档推荐用法跑出的结果。D 组补测取默认参数的首轮结果（第 9 条）。
  - 改参数、改源码、额外注入 Cookie 的运行算**变体**，单独成行，并写明改了什么。
  - **诊断**和**参考**行不是工具的正式输出。
- 第 2 版并入了：
  - DECISIONS 第 8、9 条；
  - D 组补测（[04-crawler-candidates/supplement.md](04-crawler-candidates/supplement.md)，含第 5 节“带登录态重跑”）；
  - E 组 LLM 工具实测（[06-llm-tools/results.md](06-llm-tools/results.md)、[shim.md](06-llm-tools/shim.md)）。
- 第 1 版的“待补”占位已全部去掉。
- **E 组各行的 LLM = Claude Sonnet via claude -p shim，不是这些工具的默认模型**（DECISIONS 第 6 条）。

---

## 1. 实测总表

行号说明：

| 前缀 | 含义 |
|---|---|
| H | 说明书“已有结论”的原表，沿用原口径 |
| A | 第 3 步正式配置（A 组） |
| D | D 组正式成绩，含补测首轮 |
| L | E 组 LLM 工具的正式成绩 |
| V | 变体 |
| R | E 组的参考或阶段性结果 |
| G | 诊断 |

- 分数格式为“全部 / 菜单 / 嵌套”，分母依次是 55 / 49 / 5。
- 凡是 1/55 且菜单为 1/49 的行，唯一命中都是种子 URL `#/dashboard` 本身；逐个 score JSON 核对过，见附录 D。
- `$CH` 指 `/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`，即 Chrome for Testing 158.0.8127.88。
- Cookie 统一是 `Admin-Token=admin-token`，这是靶子自带的测试值，说明书原文给出。

### 1a. 已有结论（来源：说明书“已有结论”）

| 行 | 工具 | 底层 | 安装方式 | 命令 | 耗时 | 能否自行结束 | 全部 / 菜单 / 嵌套 | missed | 备注 |
|---|---|---|---|---|---|---|---|---|---|
| H1 | spa_recon（自写脚本） | Playwright | — | — | — | — | 55/55 / 49/49 / 5/5 | 无 | 读框架内部路由表得到的清单，不是探索；只适用于它支持的框架 |
| H2 | Crawlee enqueueLinks + `keepUrlFragment` | Playwright / Puppeteer（两种都测过） | — | — | — | — | 51/55 / 49/49 / 5/5 | /login /auth-redirect /404 /401 | 一次都没点击，侧栏链接本来就在 DOM 里 |
| H3 | Crawlee 默认配置 | 同上 | — | — | — | — | 1/55 / 1/49 / 0/5 | 54 个（原表未列明细） | 默认丢掉 `#` 片段 |
| H4 | Crawlee 点击模式 | Puppeteer | — | — | — | — | 1/55 / 1/49 / 0/5 | 54 个（原表未列明细） | 在 `#` 和 `#/` 之间来回跳 |
| H5 | qa-agent 0.3.0 explore | Playwright | — | — | — | — | 1/55 / 1/49 / 0/5 | 54 个（原表未列明细） | 丢掉 `#` 片段（agent.py 第 794 行，本轮未复核） |
| H6 | WebChallenger 爬取部分 | Playwright | — | — | — | — | 0/55 / 0/49 / 0/5 | 全部 55 个 | hash 跳转时 goto 返回 None，被当成失败（agent.py 第 773–775 行，本轮未复核） |
| H7 | htcrawl | Puppeteer（CDP） | — | — | — | **否** | 2/55 / 2/49 / 0/5 | 53 个（原表未列明细） | 同一元素被触发 88 次 |
| H8 | browser-use 0.13 感知层 + 脚本展开菜单（不用 LLM） | CDP | — | — | — | — | — / 34/49 / 5/5 | — | 这是感知层测试，不是爬虫。C 组指出这个旧 DOM 引擎已被删除（[perception-test.md](03-browser-frameworks/perception-test.md) 第 80 行） |

### 1b. 第 3 步正式配置（A 组，[01-katana-crawlergo/results.md](01-katana-crawlergo/results.md) 第 13–27 行）

| 行 | 工具 / 配置 | 底层 | 安装方式 | 命令（简称，完整命令见链接） | 耗时 | 能否自行结束 | 全部 / 菜单 / 嵌套 | missed | 分数文件 |
|---|---|---|---|---|---|---|---|---|---|
| A1 | katana v1.9.0 配置 A：`-interactive`，起始 URL `#/dashboard` | projectdiscovery/rod v0.117.0（CDP）+ Chrome 158 | `CGO_ENABLED=1 GOTOOLCHAIN=auto go install …/katana@latest`（第 1 种方式，成功） | `katana -u …/#/dashboard -interactive -sc -scp $CH -nos -H "Cookie: …" -ct 20m …`（[cmd.txt](01-katana-crawlergo/runs/A_interactive_dashboard/cmd.txt)） | 90.7 s | 能，退出码 0。但停下的原因是**连续失败 10 次**（还剩 618 个动作没做），不是队列跑空 | 0/55 / 0/49 / 0/5 | 全部 55 个 | runs/A_interactive_dashboard/score.json |
| A2 | katana 配置 A，起始 URL 改为根 URL | 同上 | 同上 | 同 A1（[cmd.txt](01-katana-crawlergo/runs/A2_interactive_root/cmd.txt)） | 90.8 s | 能，连续失败 10 次（还剩 841 个） | 0/55 / 0/49 / 0/5 | 全部 55 个 | runs/A2_interactive_root/score.json |
| A3 | katana 配置 B：`-interactive` 加扩展选择器 | 同上 | 同上 | A1 加 `-interaction-selector "…"`（[cmd.txt](01-katana-crawlergo/runs/B_interactive_selector/cmd.txt)） | 83.4 s | 能，连续失败 10 次（还剩 615 个） | 0/55 / 0/49 / 0/5 | 全部 55 个 | runs/B_interactive_selector/score.json |
| A4 | katana 配置 C：`-headless -xhr` | 同上 | 同上 | `katana -u … -headless -xhr -sc -scp $CH -nos …`（[cmd.txt](01-katana-crawlergo/runs/C_headless_xhr/cmd.txt)） | 128.3 s | 能，连续失败 10 次（还剩 93 个） | 0/55 / 0/49 / 0/5 | 全部 55 个 | runs/C_headless_xhr/score.json |
| A5 | katana 配置 D：标准模式 `-jc` | 纯 HTTP，不执行 JS | 同上 | `katana -u …/#/dashboard -jc -H "Cookie: …" -ct 20m`（[cmd.txt](01-katana-crawlergo/runs/D_standard_jc/cmd.txt)） | 2.4 s | 能，队列跑空 | 1/55 / 1/49 / 0/5 | 54 个 | runs/D_standard_jc/score.json |
| A6 | crawlergo v0.4.4 配置 E | chromedp v0.8.2（CDP）+ Chrome 158 | `go install …@latest` **失败**（go.mod 里有 replace 指令）；改为从 Go proxy 取源码后 `go build` | `crawlergo -c $CH -o json --output-json result.json --custom-headers '{…"Cookie":…}' …/#/dashboard`（[cmd.txt](01-katana-crawlergo/runs/E_crawlergo/cmd.txt)） | 10.6 s | 能，退出码 0 | 1/55 / 1/49 / 0/5 | 54 个 | runs/E_crawlergo/score.json |

### 1c. D 组正式配置（[04-crawler-candidates/results.md](04-crawler-candidates/results.md) 第 74–93 行）

| 行 | 工具 / 配置 | 底层 | 安装方式 | 命令（简称，完整命令见 results.md 对应行） | 耗时 | 能否自行结束 | 全部 / 菜单 / 嵌套 | missed | 分数文件 |
|---|---|---|---|---|---|---|---|---|---|
| D1 | Crawl4AI 0.9.6（BFS deep crawl） | Playwright 1.65.3 | `uv pip install crawl4ai` | `run_crawl4ai.py <url> out.json 5`（max_depth 是必填参数；第 99–100 行） | 3 s | 是 | 1/55 / 1/49 / 0/5 | 54 个 | crawl4ai/score_default.json |
| D2 | Scrapy 2.20 + scrapy-playwright 0.0.48，默认指纹 | Playwright 1.65.3 | `uv pip install scrapy-playwright` | `scrapy runspider scrapy_pw_spider.py -O items_A.jsonl`（第 111–112 行） | 2.4 s | 是 | 1/55 / 1/49 / 0/5 | 54 个 | scrapy-playwright/score_A_visited.json |
| D3 | Scrapling 0.5.2 CrawlSpider（默认） | patchright 1.64.4 | `uv pip install "scrapling[fetchers]"` | `scrapling_spider.py items_A.jsonl`（第 127–128 行） | 1.8 s | 是 | 1/55 / 1/49 / 0/5 | 54 个 | scrapling/score_A_visited.json |
| D4 | ZAP 2.17.1 AJAX Spider（spiderAjax 23.33.0） | Selenium + Crawljax（对照组） | 官方 tar.gz + chromedriver 158 | `run_zap.sh <out> 20`（第 143–145 行） | 111 s（从扫描开始算） | 是 | 0/55 / 0/49 / 0/5 | 全部 55 个（输出只有 HTTP 请求） | zap-ajax-spider/score_A_chrome_headless.json |
| D5 | headless-chrome-crawler 1.8.0（不设 allowedDomains） | Puppeteer 1.5.0 | `npm install headless-chrome-crawler@1.8.0` | `node run_hccrawler.js out.jsonl`（第 196–197 行；maxDepth 从默认的 1 改为 10，否则只爬起始页） | 139 s | **否**（在 Node 22 下崩溃，退出码 1） | 1/55 / 1/49 / 0/5 | 54 个（爬到了站外，只用 127.0.0.1 的 URL 打分） | headless-chrome-crawler/score_A_nodomain_ontarget_only.json |
| D6 | spider-rs CLI 2.54.6 | chromey（Rust CDP） | `cargo install spider_cli` | `spider --url <u> --headless --cookie … crawl -o`（第 181–182 行） | 5 s | 是 | 1/55 / 1/49 / 0/5 | 54 个 | spider-rs/score_A_headless_cookie.json |
| D7 | rad 1.0（闭源） | CDP（二进制里有 rod 和 chromedp 的字符串） | release zip | `rad -c rad_config.yml -t <u> --json-output out.json`（第 155–156 行） | 43 s | 是 | 0/55 / 0/49 / 0/5 | 全部 55 个 | rad/score_A_cookieheader.json |
| D8 | Browsertrix Crawler 1.16.0-beta.0，默认 `scopeType=prefix` | Puppeteer-core | 源码 `yarn install` + `tsc`，不用 docker | `run_browsertrix.sh <out>`（第 169 行） | 8 s | 是 | 1/55 / 1/49 / 0/5 | 54 个 | browsertrix/score_A_default_prefix.json |
| D9 | **Browsertrix Crawler，`--scopeType page-spa`**（文档推荐的 SPA 用法；DECISIONS 第 8 条确认计为正式） | Puppeteer-core | 同上 | `run_browsertrix.sh <out> --scopeType page-spa`（第 169 行） | 805 s | 是 | **51/55 / 49/49 / 5/5** | /login /auth-redirect /404 /401 | browsertrix/score_B_page-spa.json |
| D10 | Crawljax 5.2.3（无头默认窗口） | Selenium WebDriver 4.9（对照组） | Maven Central + 自写 runner | `java … BenchRunner <u> <out>`（第 237–238 行） | 35 s | 是 | 1/55 / 1/49 / 0/5 | 54 个（移动布局，侧栏点不到） | crawljax/score_A_default_window.json |
| D11 | OpenCrawler 6a1ffea（CLI 表单登录） | go-rod v0.114.5 | `go build ./cmd/...` | `opencrawler crawl <u> --auth-type form … -o out_A.json`（第 216 行） | 1142 s（卡死后发 SIGQUIT） | **否** | 0/55 / 0/49 / 0/5 | 全部 55 个 | opencrawler/score_A_form_login_killed.json |

D9 为什么算正式：Browsertrix 文档 `docs/docs/user-guide/crawl-scope.md` 第 15 行说 page-spa “Useful for single-page apps”（终稿组核对过）。

### 1d. D 组补测的正式成绩（首轮默认，[supplement.md](04-crawler-candidates/supplement.md) 第 9–19 行）

这一轮 4 个工具**都没带上登录态**，页面全部停在 `#/login?redirect=%2Fdashboard`（supplement.md 第 7 行）。

| 行 | 工具 / 配置 | 底层 | 安装方式 | 命令（简称） | 耗时 | 能否自行结束 | 全部 / 菜单 / 嵌套 | missed | 分数文件 |
|---|---|---|---|---|---|---|---|---|---|
| D12 | Firecrawl（dcff969）crawl 默认 | Playwright（自带 playwright-service-ts） | redis、rabbitmq、nuq-postgres 用 docker 起；api 和 playwright-service 在本地用 node 构建。没有整体使用官方 compose，也没执行 playwright install（第 23–28 行） | POST `/v2/crawl`，`formats:["links"]` + `headers.Cookie`（第 29–30 行） | 5.2 s | 是（crawl 任务 completed） | 2/55 / 1/49 / 0/5 | 53 个（命中的是 /dashboard 种子和 /login） | supplement/firecrawl_default.score.json |
| D13 | Wapiti 3.3.5 `--headless hidden` | Playwright Firefox + mitmproxy | 源码 `uv pip install`；Firefox 161.0.1 用 Mozilla 官方 tar.xz | `wapiti -u … --scope folder --headless hidden -C "Admin-Token=…" …`（第 41 行） | 11 s | 退出码 0，但**无头浏览器没起来**：Playwright 需要带 Juggler 的补丁版 Firefox，只能靠 `playwright install firefox` 获得，而环境禁止这一步（第 42 行） | 0/55 / 0/49 / 0/5 | 全部 55 个 | supplement/wapiti.score.json |
| D14 | Brozzler（65d433f）+ RethinkDB 2.4.4 + warcprox 2.13.1 | 自带 CDP websocket 客户端 | RethinkDB 走官方 apt 源，brozzler 源码 pip 装。用了两个启动包装，没改源码：Chrome 版本号包装脚本；warcprox 放行回环地址（第 48–53 行） | `brozzler-new-job job3.yml` + `brozzler-worker -e chrome-brozzler.sh --proxy 127.0.0.1:8000 -n 1`（第 54 行） | 单页约 18 s；worker 在 240 s 被 `timeout` 杀掉 | **否**（worker 常驻，任务做完也不退出，退出码 124） | 1/55 / 1/49 / 0/5 | 54 个 | supplement/brozzler.score.json |
| D15 | Maxun（getmaxun/*:latest 镜像）crawl robot | Playwright（自带 browser 服务） | docker 官方镜像，host 网络；postgres:18 拉取时被限流，改用 17 | 通过 REST 建 crawl robot 并运行。crawlConfig 没有默认值，D 组按类型填了 mode domain、limit 100、maxDepth 5（第 63 行） | 29 s | 是（status=success） | 1/55 / 0/49 / 0/5（命中的是 /login） | 54 个 | supplement/maxun.score.json |

- 按 DECISIONS 第 9 条，Wapiti 和 Maxun 不再重跑，保留首轮结果和源码事实。
- Maxun 的 crawl 配置里没有 cookie、header 或登录选项。即使登录成功，也会用 `url.replace(/#.*$/, '')` 去重，所有 hash 路由会被合并成一个（maxun-core/src/interpret.ts 第 1361–1363 行，终稿组核对过）。

### 1e. LLM 驱动的工具（E 组正式成绩；LLM = Claude Sonnet via claude -p shim，不是这些工具的默认模型）

来源：[06-llm-tools/results.md](06-llm-tools/results.md) 第 11–17 行。E 组的正式成绩**只计实际访问过的 URL**。时限：Explorbot 40 min（中途主 agent 把上限改为 30 min 之前就已跑完），WALT 和 SkillWeaver 各 30 min。

| 行 | 工具 | 底层 | 安装方式 | 命令 | 耗时 / 退出码 | 能否自行结束 | 全部 / 菜单 / 嵌套 | missed | 分数文件 |
|---|---|---|---|---|---|---|---|---|---|
| L1 | Explorbot 0.7.1 `freesail` | CodeceptJS + Playwright（解析为 1.65.2） | `npm i explorbot@0.7.1` | `npx explorbot freesail --session auth.json`（官方登录选项，文件里只有那个 Cookie） | 2400 s / 124（到时限发 SIGINT） | **否**。到时限还停在首页 dashboard 的测试循环里，freesail 导航器一次都没被调用 | 2/55 / 2/49 / 0/5 | 53 个（只命中 /dashboard 和 /permission/page） | 06-llm-tools/explorbot/score.json |
| L2 | WALT 0.1.0 `discover` | 内置早期 browser_use + patchright 1.64.4 | `uv pip install -e ./repo`（PyPI wheel 缺 JS 文件，不能用），另补装 pillow | `walt discover --url …/vue-element-admin/ --output …`。没带 `--auth-file`，因为这个参数会触发 TypeError；agent 自己点了预填好账号的登录按钮 | 1860 s / 137（SIGINT 后 60 s 没退出，被 SIGKILL） | **否**。phase 1 用 17 步自行结束，phase 2 生成工具到时限还在跑 | 16/55 / 13/49 / 0/5 | 39 个（results.md 第 75 行） | 06-llm-tools/walt/score.json |
| L3 | SkillWeaver f2a63d6 `explore` | 自写的 Playwright 层（Python，1.65.3）+ AX 树 | `uv pip install -r requirements.txt`。没执行 playwright install，改为软链预装的 Chromium 和 ffmpeg；设 `DOCKER=1` 关闭沙箱 | `python -m skillweaver.explore 127.0.0.1:9530/vue-element-admin/ <out>`，其余参数都是默认值 | 1210 s / 0（工具在 finally 里调用 `os._exit(0)`） | **否**。E 组因 safeguards 拒绝写了 STOP，提前停止；此前 iteration 0 因工具自身的 TypeError 结束。**成绩不完整** | 3/55 / 2/49 / 0/5 | 52 个（只访问了 /login、/dashboard、/example/create） | 06-llm-tools/skillweaver/score.json |

LLM 调用量（HTTP 请求数 / claude -p 调用数，results.md 第 15–17 行）：

| 工具 | 调用量 | 补充 |
|---|---|---|
| Explorbot | 599 / 606 | — |
| WALT | 677 / 685 | 其中 634 次带截图 |
| SkillWeaver | 46 / 47 | 成功 22 次，被 safeguards 拒绝 24 次，超时 1 次 |

Explorbot 改过一个参数：`ai.config.timeout` 从默认的 30 s 改为 120 s，以适应 shim 的延迟（results.md 第 34 行）。E 组把它算作正式成绩。

### 1f. 变体（不计正式成绩，照实列出）

| 行 | 工具 / 变体 | 改了什么 | 底层 | 命令 | 耗时 | 能否自行结束 | 全部 / 菜单 / 嵌套 | missed | 分数文件 |
|---|---|---|---|---|---|---|---|---|---|
| V1 | katana D2：`-jc -duf` | 关掉内容去重 | 纯 HTTP | A5 加 `-duf`（[cmd.txt](01-katana-crawlergo/runs/D2_standard_jc_duf/cmd.txt)） | 2.2 s | 能 | 16/55 / 15/49 / 2/5（score.py 原始结果） | 39 个 | runs/D2_standard_jc_duf/score.json |
| V2 | crawlergo E2：浏览器里带 Cookie | 额外注入 Cookie：用包装脚本让 Chrome 使用预先写好 Cookie 的用户目录 | 同 A6 | `-c scripts/chrome_with_profile.sh`（[cmd.txt](01-katana-crawlergo/runs/E2_crawlergo_cookiejar/cmd.txt)） | 38.5 s | 能 | 1/55 / 1/49 / 0/5 | 54 个 | runs/E2_crawlergo_cookiejar/score.json |
| V3 | crawlergo E3 | **改源码（删去 pkg/js/javascript.go 第 135–158 行；第 135 行是注释，代码在 136–158 行）+ 浏览器内注入 Cookie。非官方行为** | 同 A6 | 用改过的源码自建 `crawlergo-nodom0`，其余同 V2（[cmd.txt](01-katana-crawlergo/runs/E3_diag_nodom0_cookiejar/cmd.txt)） | 108.2 s | 能 | 51/55 / 49/49 / 5/5 | /login /auth-redirect /404 /401 | runs/E3_diag_nodom0_cookiejar/score.json |
| V4 | Scrapy + scrapy-playwright，保留片段的指纹 | 改参数、改代码：自写 fingerprinter 类，调用 `fingerprint(request, keep_fragments=True)`（DECISIONS 第 8 条） | Playwright 1.65.3 | 见 results.md 第 113 行 | 19.4 s | 是 | 51/55 / 49/49 / 5/5 | /login /auth-redirect /404 /401 | scrapy-playwright/score_B_visited.json |
| V5 | Scrapling：keep_fragment + network_idle | 改参数 | patchright 1.64.4 | `scrapling_spider.py items_B.jsonl keepfrag idle` | 1200 s | **否**（到 20 min 上限被杀） | 20/55 / 20/49 / 2/5 | 35 个 | scrapling/score_B_visited.json |
| V6 | Scrapling：只开 network_idle | 改参数 | 同上 | `scrapling_spider.py items_C.jsonl idle` | 3.4 s | 是 | 1/55 / 1/49 / 0/5 | 54 个 | scrapling/score_C_visited.json |
| V7 | headless-chrome-crawler：allowedDomains=127.0.0.1 | 改参数 | Puppeteer 1.5.0 | `node run_hccrawler.js out_B.jsonl 127.0.0.1` | 2 s | 是 | 1/55 / 1/49 / 0/5 | 54 个 | headless-chrome-crawler/score_B_visited.json |
| V8 | spider-rs：`--wait-for-selector .el-menu` | 改参数 | chromey | 见 results.md 第 183 行 | 66 s | 是 | 1/55 / 1/49 / 0/5 | 54 个 | spider-rs/score_B_wait_for_selector.json |
| V9 | Crawljax：窗口 1360×1020 + 同源 Cookie | 改参数，并修正 Cookie 注入方式 | Selenium 4.9 | 见 results.md 第 91、248 行 | 11 s | 是 | 1/55 / 1/49 / 0/5 | 54 个 | crawljax/score_B_window1360_cookie.json |
| V10 | OpenCrawler：配置文件指定 submit_button | 改参数 | go-rod | `opencrawler crawl <u> -c config_B.yaml` | 18 s | 是 | 0/55 / 0/49 / 0/5 | 全部 55 个 | opencrawler/score_B_submit_selector.json |
| V11 | Firecrawl 首轮变体 B（未登录） | 改参数：crawlEntireDomain、maxDiscoveryDepth=5、limit=100、waitFor=3000，formats 加 rawHtml | 同 D12 | supplement.md 第 31 行 | 20.3 s | 是 | 2/55 / 1/49 / 0/5 | 53 个 | supplement/firecrawl_B.score.json |
| V12 | Firecrawl 登录 A | 只用官方参数 `formats:["links"]` + `headers.Cookie`；靶子改用 /etc/hosts 里的别名 `spa.example.com` 访问 | 同 D12 | supplement.md 第 79、89 行 | 10.1 s | 是 | 1/55 / 1/49 / 0/5 | 54 个 | supplement/firecrawl_login_LA.score.json |
| V13 | Firecrawl 登录 B | 在 V12 基础上加 crawlEntireDomain:true、maxDiscoveryDepth:5、limit:100 | 同 D12 | supplement.md 第 80 行 | 15.1 s | 是 | 1/55 / 1/49 / 0/5 | 54 个 | supplement/firecrawl_login_LB.score.json |
| V14 | **Firecrawl 登录 C** | 在 V13 基础上加 `scrapeOptions.waitFor:3000`；**没改源码**；靠 hosts 别名登录（DECISIONS 第 9 条） | 同 D12 | supplement.md 第 81 行 | 60.2 s（70 页） | 是 | **51/55 / 49/49 / 5/5** | /login /auth-redirect /404 /401 | supplement/firecrawl_login_LC.score.json |
| V15 | Brozzler 官方表单登录 | seed 里加 username/password | 同 D14 | supplement.md 第 82 行 | worker 在 240 s 被杀 | 否 | **未单独打分**：页面仍是登录页，`0 new links` | — | supplement/brozzler_login_formfill.worker.log |
| V16 | **Brozzler cookie_db** | 把 Chrome 的 Cookies sqlite 直接写进 RethinkDB 的 site 记录（改的是数据，不是源码） | 同 D14 | supplement.md 第 83、100 行 | 首页约 21 s；worker 在 240 s 被杀 | **否** | 49/55 / 49/49 / 5/5 | /login /auth-redirect /404 /401 /example/edit/:id /pdf/download | supplement/brozzler_login.score.json |

各变体的补充说明：

- **V1**：16 条命中里，除种子外的 15 条都是不带 `#` 的路径，静态服务器全部返回 404。能计分只是因为路由字符串匹配上了，页面并不能直接打开（DECISIONS 第 2 条）。配置 D 的正式成绩是 A5 的 1/55。
- **V3**：DECISIONS 第 3 条写的是“删去 javascript.go:136-158”。用 `diff` 比对 crawlergo 和 crawlergo-nodom0，实际删掉的是第 135–158 行，其中第 135 行是注释，两种写法指同一段代码。crawlergo 的官方成绩是 A6 的 1/55。
- **V12–V14 的 hosts 别名**：Firecrawl 的 playwright-service 会把 Cookie 头拆开，用 `context.addCookies` 写进浏览器。但 Cookie 的域名取的是“主机名的最后两段”，对 127.0.0.1 算出来是 `.0.1`，所以 Cookie 根本没落到靶子上（apps/playwright-service-ts/api.ts 第 450 行，终稿组核对过）。改用 hosts 别名后 Cookie 才生效。
  - 不加 waitFor 时，页面抓得太早，`links` 是空的，只有 1/55（V12、V13）。
  - V14 只按 `metadata.url` 实际访问到的页面算，也是 51/55（firecrawl_login_LC_visited.score.json）。
- **V16**：这 49 个路由只是被**发现**：作为 hashtags 记在同一个 page 上，`brozzle_count=1`，并没有逐个访问；worker 也不能自行结束（DECISIONS 第 9 条；supplement.md 第 101–103 行）。
- **“提取到但没访问”的链接**只作参考：D2 算上后是 49/55，V5 算上后也是 49/55。

### 1g. E 组的参考和阶段性结果（不计正式成绩）

| 行 | 内容 | 全部 / 菜单 / 嵌套 | 说明 | 文件 |
|---|---|---|---|---|
| R1 | Explorbot 研究报告里**提到**的链接 | 13/55 / 13/49 / 0/5 | output/research/*.md 里出现的 `#/…` 链接。**没有访问过** | 06-llm-tools/explorbot/score_links_in_research.json |
| R2 | Explorbot 运行到 30 min 时的状态 | 2/55 / 2/49 / 0/5 | 与 40 min 时相同。/permission/page 首次出现在 11.7 min | 由 output/states 文件名中的时间戳算出（results.md 第 24 行） |
| R3 | WALT 只算 phase 1（探索 agent） | 13/55 / 12/49 / 0/5 | 阶段性结果：17 步后 agent 调用 done 自行结束 | 06-llm-tools/walt/score_phase1_explore_only.json |

### 1h. 诊断（不是工具输出）

| 行 | 内容 | 分数 | 依据 |
|---|---|---|---|
| G1 | katana A 加 `-debug -ed`，统计浏览器内部到过的页面状态 URL | 内部 21/55 / 21/49 / 0/5，工具输出仍是 0/55 | runs/A_diag_debug/internal_state_score.json |
| G2 | katana C 加 `-debug -ed`，同上 | 内部 21/55 / 21/49 / 0/5 | runs/C_diag_debug/internal_state_score.json |

---

## 2. 主流 agent 浏览器层对照表

本节与第 1 版相同。来源是 [02-agent-browser-layers/table.md](02-agent-browser-layers/table.md)（第 1–13 行）和 [table-supplement.md](02-agent-browser-layers/table-supplement.md)（第 14–18 行，以及替代原第 9 行的 9′）。

- B 组的方法是静态阅读，**没有实测**。
- 标“（抽查核实）”或“（抽查修正）”的内容见附录 C。
- omp 指 can1357/oh-my-pi。

| # | agent | 底层 | 页面表示 | 定位方式 | 来源 |
|---|---|---|---|---|---|
| 1 | ChatGPT agent / Atlas | 自研：agent 用远程 visual browser；Atlas 基于 Chromium + OWL；桌面内置浏览器在开发者模式下开放 CDP | **截图**（CUA “processes raw pixel data”，抽查核实）。text-based browser 的格式**未核实** | 虚拟鼠标键盘；是否按坐标定位**未直接核实** | openai.com/index/computer-using-agent（2025-01-23）等；[notes](02-agent-browser-layers/notes-chatgpt-agent-atlas.md) |
| 2 | Claude in Chrome | **浏览器扩展（自研）**：内容脚本遍历 DOM，用 `chrome.debugger` 调 CDP | 扩展自己遍历 DOM 生成的 “accessibility tree” 文本（`role "name" [ref_N]`），**不是 Chromium AX 树**；另有截图和 get_page_text | **ref_N** 或视口坐标 | CRX 1.0.110 accessibility-tree.js（格式化后第 190–228、557 行，抽查核实）；[notes](02-agent-browser-layers/notes-claude-in-chrome.md) |
| 3 | OpenAI Codex | CLI **没有内置浏览器**，官方 MCP 示例里并列 Playwright MCP 和 chrome-devtools-mcp；桌面 app 和 Cloud 是闭源 | 桌面端**未核实**；CLI 取决于接的 MCP | 桌面端**未核实**；CLI 接 Playwright MCP 用 ref，接 chrome-devtools-mcp 用 uid | codex-rs features/src/lib.rs 第 370–423 行；[notes](02-agent-browser-layers/notes-openai-codex.md) |
| 4 | Claude Code | CLI 本身没有浏览器，官方路径是 Claude in Chrome 扩展（`--chrome`，native messaging）；computer use 对浏览器只有 view only 权限 | 同 #2 | 同 #2 | code.claude.com/docs/en/chrome.md 第 9、99、265–280 行，computer-use.md 第 32、91 行（抽查核实）；[notes](02-agent-browser-layers/notes-claude-code.md) |
| 5 | opencode | CLI 没有浏览器，官方配置示例用 Playwright MCP；桌面 app 内置 browser，**直连 CDP** | 桌面端：基于 `Accessibility.getFullAXTree` 的**自定义 AX 文本快照** + 截图 | **ref**（换算成坐标后用 CDP 发鼠标事件） | gui-plugins/src/browser/snapshot.ts 第 142–151 行（抽查核实）；[notes](02-agent-browser-layers/notes-opencode.md) |
| 6 | GitHub Copilot（cloud agent） | **Playwright MCP，默认开启** | Playwright **aria snapshot**（ai 模式） | **ref**（也接受选择器） | docs.github.com …/configure-mcp-servers（WebFetch 抽查核实）；[notes](02-agent-browser-layers/notes-github-copilot.md) |
| 7 | Cursor | 自研内置浏览器，引擎**未核实** | **截图**；“Read page content”的格式**未核实** | **未核实** | docs.grok.com/build/agents-window/agent/tools/browser.md；[notes](02-agent-browser-layers/notes-cursor.md) |
| 8 | Gemini CLI | 内置 `browser_agent`（实验性，**默认关闭**），调用打包进来的 **chrome-devtools-mcp 0.19.0**（puppeteer-core） | **AX 树文本**；可选 vision 截图 | **uid**；开启 vision 后可用坐标 | browserAgentDefinition.ts 第 27、82–86、145 行（抽查核实）；[notes](02-agent-browser-layers/notes-gemini-cli.md) |
| 9′ | Cline | 当前 commit 没有地方向模型注册 `browser_action`（静态证据）；遗留的旧实现用 puppeteer-core | 当前不适用；遗留实现用截图 | 当前不适用；遗留实现用坐标 | definitions.ts 第 955–1019 行（抽查）；[notes](02-agent-browser-layers/notes-cline-supplement.md) |
| 10 | omp（oh-my-pi） | 内置 browser 工具，puppeteer-core 25.18.1（打过补丁） | 默认 `observe()` 是 **Puppeteer AX 树，只保留交互 role**；另有 ariaSnapshot 和截图 | id / ref、各类选择器、坐标 | tab-worker.ts 第 345–363、4056 行（抽查核实）；[notes](02-agent-browser-layers/notes-omp.md) |
| 11 | Claude computer use（API） | 客户端工具，参考实现在 OS 层用 xdotool + 截图；browser tool 的 driver 由开发者自己写 | computer 只有**截图**；browser tool 是 accessibility tree 文本（带 ref）+ 截图 | computer 用**屏幕坐标**；browser tool 用 ref 或坐标 | computer-use-tool.md 第 739–755 行；[notes](02-agent-browser-layers/notes-claude-computer-use.md) |
| 12 | OpenAI computer use（API） | 客户端 driver：TypeScript 示例用 **Playwright**，Python/Ruby/Go 示例用 **PyAutoGUI**（**抽查修正**） | computer tool：**截图** | **坐标**（action.x/y） | tools-computer-use.md 第 22–31、830–869 行；[notes](02-agent-browser-layers/notes-openai-computer-use.md) |
| 13 | Gemini computer use / Mariner | API 由客户端执行，参考实现用 **Playwright**；Mariner 是 Chrome 扩展（已关停，二手消息） | API：**截图** | API 用**归一化坐标**：参数表写 0–999，正文和参考实现按 1000 换算（**抽查修正**）；Mariner **未核实** | aistudio.google.com/docs/computer-use.md；computer-use-preview agent.py 第 582–585 行；[notes](02-agent-browser-layers/notes-gemini-computer-use-mariner.md) |
| 14 | Manus | 本地是自研扩展，**直连 CDP**；云端的情况只有第三方重建代码作证，**官方未确认** | 本地：markdown + 带 index 的元素表 + 高亮截图 | index 或坐标 | [notes](02-agent-browser-layers/notes-manus.md) |
| 15 | Perplexity Comet | Chromium 系浏览器 + 隐藏扩展（二手）；控制接口**未核实** | **未核实** | **未核实** | perplexity.ai/hub/blog/the-new-comet-assistant（抽查核实）；[notes](02-agent-browser-layers/notes-perplexity-comet.md) |
| 16 | 豆包 | **未核实** | **未核实** | **未核实** | [notes](02-agent-browser-layers/notes-doubao.md) |
| 17 | 智谱 AutoGLM 扩展 | 自研扩展，**直连 CDP** | **截图**（只截视口） | **坐标** | CRX 0.1.6 content.js 第 1177–1185、1290–1311 行（抽查核实）；[notes](02-agent-browser-layers/notes-autoglm.md) |
| 18 | Kimi 扩展 / WebBridge | 自研扩展 + 本地守护进程，**直连 CDP** | **AX 树文本快照** + 截图 | **`@eN` ref**、CSS、语义 locator | CRX 2.0.37 background.js（抽查核实）；[notes](02-agent-browser-layers/notes-kimi.md) |

按表示归类：

| 表示 | agent |
|---|---|
| AX 树或 aria 文本 + ref/uid | #5 桌面、#6、#8、#10、#18；#3 视所接 MCP 而定 |
| DOM 遍历生成的伪 AX 树 + ref | #2、#4 |
| 截图 + 坐标 | #1、#11、#12、#13、#17、遗留的 #9′；#7 也是截图 |
| DOM 文本 + index | #14 |
| 未核实 | #15、#16 |

---

## 3. 主流浏览器方案对照表

本节与第 1 版相同，来源是 [03-browser-frameworks/table.md](03-browser-frameworks/table.md) 第 13–26 行。

| 行 | 方案 | 底层 | 表示 | 定位 | 最后提交 | 许可证 | 来源 |
|---|---|---|---|---|---|---|---|
| F1 | browser-use（含 browser-harness） | 直连 CDP | 1.0 默认模式：模型自己写 Python 去取（提示词建议用 getFullAXTree）+ 截图；ultrafast 模式只收 CONTROLS 角色或可聚焦节点 | backendNodeId → 坐标 | 2026-12-02（f109c38） | MIT | [notes](03-browser-frameworks/notes-browser-use.md) |
| F2 | chrome-devtools-mcp | Puppeteer 26.0.0 | AX 树文本快照，默认 interestingOnly（verbose 时关闭；**抽查后修正措辞**），每个节点有 uid | uid | 2026-12-03（dff6128） | Apache-2.0 | TextSnapshot.ts 第 124–127、157–160 行；[notes](03-browser-frameworks/notes-chrome-devtools-mcp.md) |
| F3 | agent-browser | Rust，直连 CDP | AX 树，再补上 cursor:pointer、onclick 等元素 | ref；也接受 CSS 选择器 | 2026-12-03（9026633） | Apache-2.0 | snapshot.rs（抽查核实）；[notes](03-browser-frameworks/notes-agent-browser.md) |
| F4 | Playwright MCP | Playwright | ai 模式 aria snapshot | ref；也接受 CSS 或 locator 字符串 | 2026-12-01（1c32920） | Apache-2.0 | tab.ts 第 514–516 行（抽查核实）；[notes](03-browser-frameworks/notes-playwright-mcp.md) |
| F5 | UI-TARS-desktop / Agent TARS | Puppeteer-core 24.7.2 | dom 模式、视觉模式、两者混合 | 索引或坐标 | 2026-10-09（3ac2cb8） | Apache-2.0 | [notes](03-browser-frameworks/notes-ui-tars.md) |
| F6 | page-agent | 注入页面的 JS | 扁平 DOM 树 + `[index]`，覆盖整页 | 索引 | 2026-11-18（d8dd334） | MIT | [notes](03-browser-frameworks/notes-page-agent.md) |
| F7 | Stagehand | CDP（v4 起执行层在扩展里） | 混合 AX 树 | elementId → `xpath=…` | 2026-12-03（7720c3f） | MIT | observeService.ts 第 151 行（抽查核实）；[notes](03-browser-frameworks/notes-stagehand.md) |
| F8 | Skyvern | Playwright 1.61.0 | 序列化成带 ID 的 HTML | `[unique_id]` | 2026-12-03（f458009） | AGPL-3.0 | [notes](03-browser-frameworks/notes-skyvern.md) |
| F9 | Midscene.js | Puppeteer、Playwright 或扩展桥接 | 截图 | 坐标 | 2026-12-03（b9fe7dd） | MIT | [notes](03-browser-frameworks/notes-midscene.md) |
| F10 | Playwright CLI | Playwright | 同 F4，但快照写进文件 | ref | 2026-11-30（bca79d3） | Apache-2.0 | [notes](03-browser-frameworks/notes-playwright-cli.md) |
| F11 | Nanobrowser | Chrome 扩展：chrome.debugger 发 CDP，puppeteer-core 跟踪 frame | getFullAXTree + DOMSnapshot 两层 | ref | 2026-11-23（f24c0cb） | Apache-2.0 | capture.ts（抽查核实）；[notes](03-browser-frameworks/notes-nanobrowser.md) |
| F12 | mcp-chrome | Chrome 扩展 + native messaging | 在 DOM 上推断出的伪 AX 树 | ref_N | 2026-01-06（f48e717），约 11 个月没有更新 | MIT | [notes](03-browser-frameworks/notes-mcp-chrome.md) |

- chrome-devtools-mcp 的工具从 33 个增加到 63 个，仍然没有爬取或探索工具。
- Stagehand 已经是 v4（4.5.0）。
- browser-use 仓库版本是 1.0.11，PyPI 最新版本是 1.0.9。
- 12 个方案都是任务型，没有无任务探索模式（table.md 第 76–82 行）。Skyvern 那句 “This is NOT a generic crawler” 出自它的 MCP 验证提示词（prompts.py 第 515 行），说的是那个提示词的用途。
- C 组感知层实测（perception-test.md 第 33–72 行）：
  - 侧栏折叠时，菜单 10/49；
  - 用脚本展开侧栏后，菜单 48/49，嵌套 5/5；
  - 下拉展开后选项 4/4，用各自的句柄都能点中。

---

## 4. 结论

### 4.1 下游 agent 用哪种底层和表示时，用哪个探索器建知识库

先列出选型依据的实测事实：

**事实 1：路由层覆盖最高的工具，做的都是“跟着 `<a href="#/…">` 走、保留片段”，没有点击探索。**

| 工具 | 类别 | 成绩 | 耗时 / 结束方式 |
|---|---|---|---|
| Crawlee keepUrlFragment（H2） | 已有结论 | 51/55、49/49、5/5 | — |
| Browsertrix page-spa（D9） | **正式** | 51/55、49/49、5/5 | 805 s |
| Scrapy 保留片段指纹（V4） | 变体 | 51/55、49/49、5/5 | 19.4 s |
| Firecrawl 登录 C（V14） | 变体：hosts 别名 + waitFor | 51/55、49/49、5/5 | 60.2 s |
| crawlergo 改源码版（V3） | 非官方 | 51/55、49/49、5/5 | — |
| Brozzler cookie_db（V16） | 变体 | 49/55，只“发现”未访问 | 不能自行结束 |

- 前五个 51/55 的工具漏掉的都是同样 4 个没有链接指向的路由。
- Firecrawl 默认就保留 `#/` 和 `#!/` 开头的片段（apps/api/src/lib/crawl-redis.ts 第 667–681 行，终稿组核对过），但必须配 waitFor，并且浏览器里要真有 Cookie。

【依据：表 1 H2、D9、V4、V14、V3、V16；04 results.md 第 260–263 行；supplement.md 第 81、88–92 行】

**事实 2：点击式状态探索器全部 ≤2/55。**
- katana `-interactive`（A1–A3）0/55；
- Crawljax（D10、V9）1/55；
- ZAP AJAX Spider（D4）0/55；
- htcrawl（H7）2/55；
- Crawlee 点击模式（H4）1/55。

【依据：表 1 对应行】

**事实 3：LLM 驱动的探索器，在“Claude Sonnet via claude -p shim + 30–40 min 时限”这个条件下，路由覆盖远低于链接爬虫，而且三个都没能在时限内自行结束。**

| 工具 | 底层 | 成绩 | 情况 |
|---|---|---|---|
| WALT（L2） | patchright | 16/55、13/49、0/5 | 唯一访问到 /404 的工具 |
| SkillWeaver（L3） | Playwright | 3/55 | 被提前停止，成绩不完整 |
| Explorbot（L1） | Playwright | 2/55 | 首页的 explore 在不设 `--max-tests` 时没有上限，freesail 导航器一次都没被调用（results.md 第 42 行） |

这些结果不代表工具在默认模型下的表现。【依据：表 1 L1–L3；06-llm-tools/results.md 第 3–17 行】

**事实 4：大多数工具默认丢掉 `#` 片段，hash 路由站上默认成绩都 ≤1/55。**
- 已核对源码、且没有选项可以保留片段的：Crawl4AI（utils.py 第 2436–2437 行）、spider-rs（abs.rs 第 111、141 行）、headless-chrome-crawler（helper.js 第 72–80 行）、Maxun（interpret.ts 第 1361–1363 行）。
- katana 的问题在别处：输出里只有网络请求，而请求 URL 本身不含片段（response.go 第 64–72 行；rod 的 `NetworkRequest.URL`）。

**事实 5：51/55 这一档的工具产出的都是 URL 清单，不记录元素。**
- Firecrawl 记的是页面级文档；Brozzler 记的是 Page 记录加 `hashtags` 数组（supplement.md 第 35、104 行）。
- 任何能导航到 URL 的 agent 都能复用，但复用的只是“去哪个页面”。

【依据：04 results.md 第 300–310、330–332 行】

**事实 6：ref 和 uid 是临时句柄，选择器才能持久保存。**
- Playwright MCP 的 `target` 参数接受选择器字符串（coreBundle.js 第 64332–64340 行）。
- chrome-devtools-mcp 的 uid 是在会话内分配的（TextSnapshot.ts 第 157–160 行）。

**事实 7：下拉框的裁决结论**（DECISIONS 第 4、7 条；[05-adjudication/dropdown-visibility.md](05-adjudication/dropdown-visibility.md) 第 61–64、80–93、105–113 行）。
- 收起时，AX 树、aria snapshot 和 chrome-devtools-mcp 都是 0/13，监听器法是 13/13。
- 先点开触发器、再重新取快照，就能看到并点中：Playwright aria-ref 10/10，chrome-devtools-mcp uid 9/10。
- 两个例外：
  - 远程搜索下拉在收起时，DOM 里还没有选项，监听器法也是 0；
  - checkbox 类选项没有 click 监听，监听器法 0/3，而 aria 展开后是 3/3。
- 已有结论里“下游 agent 点不到这些选项”一句，应改为：**收起时这类表示看不到选项，需要先展开；展开后能看到，也能点中**。
- D 组 results.md 第 294、319 行引用了“先天缺失”的说法，也应加上“收起态”这个限定。
- 方法论：探索阶段用监听器法发现元素，下游执行时按“先展开、再取快照”操作。

据此给出的选型：

| 下游的底层 / 表示 | 代表 agent（表 2） | 路由层：用哪个探索器建清单 | 元素层：知识库存什么 |
|---|---|---|---|
| **Playwright / Playwright MCP 的 aria snapshot + ref** | #6 Copilot；接 Playwright MCP 时的 #5 opencode CLI、#3 Codex CLI | 同底层的 **Crawlee（Playwright）+ keepUrlFragment**（H2）。如果接受变体，可用 **Scrapy + scrapy-playwright 保留片段指纹**（V4，19.4 s，最快），或 **Firecrawl**（V14，靠 playwright-service，60.2 s，前提是主机名能让 Cookie 域名生效，并且加 waitFor）。同底层的 LLM 探索器，路由覆盖只有 2–16/55（L1–L3），**按本轮证据不推荐用它们建路由清单**。【依据：表 1 H2、V4、V14、L1–L3】 | 没有实测工具能产出高覆盖的元素级知识。应存“路由 + 持久选择器（CSS 或 `xpath=`）+ 展开路径”，不要存 ref（事实 6）。下拉存成“触发器 → 展开 → 选项”的序列（事实 7）。LLM 工具产出的元素级材料：Explorbot 是 CodeceptJS 代码（`I.click('<xpath/css>')`）；WALT 是带 `cssSelector`/`xpath` 的工具 JSON；SkillWeaver 是只用 `get_by_role` 的 Playwright Python 代码（environment/patches.py 第 148 行强制使用 AX 选择器）。这些选择器形式上可以交给 Playwright 或 Playwright MCP，但本轮**没有评估能否回放**。SkillWeaver 的 role 定位在下拉收起时同样看不到选项（事实 7）。 |
| **Puppeteer / 直连 CDP + Chrome AX 树**（uid、`@eN`、数字 id） | #8 Gemini CLI、#18 Kimi、#5 opencode 桌面、#10 omp | Puppeteer 系的 **Browsertrix page-spa**（D9，**正式**，805 s），或 **Crawlee（Puppeteer）+ keepUrlFragment**（H2）。同为 CDP 系的 crawlergo 原版 1/55（A6）、katana 0–1/55（A1–A5）、Brozzler 正式 1/55（D14），**都不能用**；Brozzler 的变体 V16 只做到“发现”，而且不能自行结束 | 同上一行。chrome-devtools-mcp 展开后用 uid 点选项 9/10（事实 7） |
| **扩展 + DOM 遍历式伪 AX 树**（ref_N） | #2 Claude in Chrome、#4 Claude Code | 没有实测基于扩展的探索器。路由层可以复用上面任何一个 51/55 工具的 URL 清单（事实 5） | 裁决实验没有覆盖这种表示；收起状态下能否列出选项，**未实测** |
| **截图 + 坐标** | #1、#11、#12、#13、#17；#7 | 只能复用 URL 清单（事实 5） | 本轮没有实测以截图或坐标记录元素的探索器，**没有依据可推荐**。WALT 探索时 634 次请求带截图，但它记录的是 DOM 索引和选择器，不是坐标（results.md 第 16 行） |
| **DOM 序列化 + 索引** | #14 Manus | 只能复用 URL 清单 | page-agent 感知层在侧栏展开后菜单 48/49、选项 4/4；索引能否跨快照保持稳定，**未核实** |
| **只要路由清单，而且框架路由表可读** | 任意 | spa_recon 55/55（H1），但它不是黑盒探索，而且只适用于特定框架 | — |

其他结论：

- **katana v1.9.0 目前不适合在 hash 路由 SPA 上建知识库**。
  - 输出里只有网络请求，hash 片段被丢掉；
  - 浏览器内部其实到过 21/55 个路由（G1、G2），但没有写进输出；
  - 交互模式提前停下，是因为元素重新查找失败、状态恢复失败。

  【依据：01 results.md 第 66–72 行】
- **crawlergo 原版在这个靶子上失效**。它注入的 dom0 钩子让 webpack 的 CSS chunk 无法加载完成。删掉这段钩子后能到 51/55（V3）。【依据：01 results.md 第 83–85 行】
- **Maxun、Wapiti 在本靶上不可用**。
  - Maxun 的去重会丢掉 hash，也没有选项可以保留，同时没有设置登录态的入口（D15）；
  - Wapiti 的无头模式只能用 Playwright 的补丁版 Firefox，本环境起不来（D13）。

### 4.2 仍然没有现成工具解决的问题

以下只限本轮实测和源码调研的范围。

**1. 没有链接指向的路由。**
- /auth-redirect 和 /401 没有任何工具命中，只有读路由表的 spa_recon 例外（H1）。
- /404 只有 WALT 访问到了（L2）。
- 命中 /login 的，要么是本身就停在登录页的运行（D12、D15、V11），要么是自己点了登录的 LLM 工具（L2、L3）。
- 51/55 那一档的工具全部漏掉这 4 个路由。

【依据：终稿组对全部 score JSON 的汇总，见附录 D】

**2. 点击式状态探索在这个 SPA 上不可用，核心卡在“回到某个状态”。**
- katana 报 `restored a different UI state`，或 SimHash 不匹配：标签栏每次多一个页签，导致状态对不上；
- Crawljax 回溯时重载起始 URL，得到的被判成新状态，于是丢掉了全部 63 个候选；
- 已有结论：按记录的路径重放 4/4，重新加载 URL 只有 1/4。

本轮没有一个点击式工具成功按路径重放。LLM 工具也没有做系统性的覆盖：WALT phase 1 只走了 17 步就自己结束（R3）。【依据：01 results.md 第 70–72 行；04 results.md 第 248–252 行；06 results.md 第 66–68 行】

**3. 没有工具产出“能持久保存、带状态限定”的高覆盖元素级知识。**
- 只记 URL 的工具，不记录元素；
- ref、uid、bid 只在当次快照内有效；
- Crawljax 的位置式 XPath 依赖记录时的状态，而它本身只有 1/55；
- LLM 工具记录了选择器或代码（Explorbot、WALT、SkillWeaver），但路由覆盖只有 2–16/55，选择器能否回放也没有评估。

【依据：04 results.md 第 256、330–338 行；06 results.md 第 15–17 行】

**4. 发现阶段和执行阶段用的表示对不上。** 没有哪一种表示能覆盖所有情况（事实 7）。本轮没有工具同时具备“用监听器法发现”和“先展开再取快照执行”这两步。【依据：05 dropdown-visibility.md 第 111–113 行】

**5. 主流 agent 的浏览器层上，没有可用的无任务探索器。**
- 不依赖 LLM 的：C 组看过的 12 个方案都是任务型；已有结论里的 browser-use、Stagehand、chrome-devtools-mcp、workflow-use 也都必须给任务。
- 依赖 LLM 的：同为 Playwright 系的 Explorbot、WALT、SkillWeaver 本轮实测都 ≤16/55，没有一个在时限内自行结束。具体原因：
  - Explorbot 的 freesail 在首页无限做测试（L1）；
  - WALT 的 `--auth-file` 有 TypeError（tools/discovery/utils.py 第 40–44 行传了 `storage_state`，而 BrowserContextConfig 没有这个字段）；含 "admin" 的候选会被过滤（generate.py 第 57 行）；
  - SkillWeaver 在 iteration 0 因 FileChooser 序列化报 TypeError 而结束，非 WebArena 站点也不能传登录态；此后又遇到 safeguards 拒绝（L3）。
- 限定条件：模型不是工具默认的，有时间上限，并且主 agent 已经停止了 shim 路线。所以这条结论只适用于本轮的配置，不能代表这些工具在其默认模型下的上限。

【依据：03 table.md 第 76–82 行；06 results.md 第 42、61–68、86–89 行】

**6. 接口在前端被 Mock 时，网络层拿不到接口。**
- 已有结论：网络层看到 0 个 XHR。
- 只输出 HTTP 请求的 ZAP、rad 都是 0/55（D4、D7）。
- Wapiti 的无头模式没起来，无法验证（D13）。

### 4.3 E 组与 D 组补测的结果（第 1 版的“待补”）

**E 组**（LLM = Claude Sonnet via claude -p shim，不是这些工具的默认模型）
- 正式成绩：Explorbot 2/55，WALT 16/55，SkillWeaver 3/55（成绩不完整），三个都不能自行结束（表 1 L1–L3）。
- 参考和阶段性结果：Explorbot 研究报告里提到的链接 13/55（没访问过）、WALT phase 1 13/55（R1–R3）。
- 各工具记录元素和路径用的表示：

| 工具 | 状态 | 元素 / 路径 |
|---|---|---|
| Explorbot | URL（含 hash）+ 标题 | ARIA snapshot，以及带 CSS / XPath 的 CodeceptJS 经验 |
| WALT | — | 探索时用 DOM 高亮索引；生成的工具里带 cssSelector / xpath |
| SkillWeaver | 状态里有 url / DOM / AX 树 | 动作是用 get_by_role 写的 Python 代码 |

（results.md 第 15–17 行）

**D 组补测**
- 正式成绩：Firecrawl 2/55、Wapiti 0/55、Brozzler 1/55、Maxun 1/55，全部没有登录态（D12–D15）。
- 带登录态的变体：Firecrawl 登录 C 51/55（V14）、Brozzler cookie_db 49/55（V16，只做到“发现”）。
- supplement.md 前后说法不一致：第 32 行把 Firecrawl 首轮失败归因于“头不进 `document.cookie`”，第 5 节（第 88 行）更正为 Cookie 域名被错算成 `.0.1`。本文以第 5 节为准，终稿组也核对了源码（附录 C 第 32 条）。

---

## 附录 A：方法说明

**靶子与打分**
- 靶子：`http://127.0.0.1:9530/vue-element-admin/`，用 python http.server 提供，gh-pages 提交 9b5959ee。
- 标准答案 `~/bench/gt.json` 和打分脚本 `~/bench/score.py` 都与说明书原文一致（附录 D）。
- 打分方式：把每个工具的输出抽成一行一个 URL 的文件，再执行 `python3 ~/bench/score.py urls.txt ~/bench/gt.json`。
- 打分规则的副作用：不含 `#` 的路径也会按路由字符串比较（这就是 V1 能计分的原因）；站外 URL 可能误命中，所以 D5 只用 127.0.0.1 的 URL 打分；主机名不同不影响分数，所以 V12–V14 用 `spa.example.com` 照样能计分。
- E 组的 URL 抽取：只认“实际访问过”的证据，即 run.log 里的导航行、状态文件里的 `url`、shim 转储里的 `Current url:` 等（results.md 第 49、74、94 行）。

**自行结束与时限**

| 组 | 时限 |
|---|---|
| A 组 | `-ct 20m`，外加 1800 s 硬超时 |
| D 组 | `timeout 1200`；补测中 Brozzler 的 worker 用 `timeout 240` |
| E 组 | 40 min，中途被主 agent 改成 30 min（results.md 第 6 行） |

**浏览器**：统一用 Chrome for Testing 158。Wapiti 另外用了 Mozilla 官方 Firefox 161.0.1，但没能启动。Maxun 用的是它镜像里自带的浏览器。

**并发**
- 机器是 4 核、15 GiB。
- 各组都声明同一时刻只跑 1 个浏览器类工具。但 A 组在 03:25–03:26 看到了别的组的浏览器。
- E 组 shim 的并发：Explorbot、WALT 运行时是 4；SkillWeaver 第 4 次运行时是 1，这是主 agent 的要求（shim.md）。

**登录方式实测**
- 有效：在浏览器侧放 Cookie，包括 Playwright storage_state 或 cookies、Puppeteer cookies、带 expires 的 profile、WebDriver addCookie、Explorbot 的 `--session`，以及 Brozzler 的 site cookie_db（只能直接写数据库）。
- 无效：
  - 只放 Cookie 请求头的：crawlergo、rad、Scrapy `cookies=`；
  - Firecrawl 用 IP 访问时，`headers.Cookie` 会被转成浏览器 Cookie，但域名算成 `.0.1`，因此无效；改用主机名后有效（api.ts 第 450 行）；
  - Brozzler 官方表单登录只处理 `method=post` 的表单，靶子的表单不是（try-login.js.j2 第 12 行）；
  - WALT `--auth-file` 有 TypeError；
  - SkillWeaver 对非 WebArena 站点不能传登录态；
  - Maxun 没有登录选项。

【依据：04 results.md 第 269–271 行；supplement.md 第 88、98–99 行；06 results.md 第 61–63、84 行】

## 附录 B：团队与执行说明

**团队**
- 子 agent 都没有 Agent 工具，各组都由组长一人独立完成（DECISIONS 第 5 条）。终稿组也一样。

**LLM 工具的实跑方式**
- 环境里没有 LLM API key。E 组用本地 shim 把 OpenAI Chat、Responses 和 Anthropic Messages 三种请求转给官方 `claude -p --model sonnet`（[shim.md](06-llm-tools/shim.md)）。
- 请求里的模型名一律忽略，所以结果都是 “Claude Sonnet via claude -p shim”，不是各工具的默认模型（DECISIONS 第 6 条）。

**运行中的中断与停止**（照实记录）

1. **用量上限中断**
   - WALT 第 3 次运行，从 04:45:54 起，claude -p 返回 `You've hit your 5-hour limit · resets 6:30am (UTC)`，共有 315 个请求返回 502。
   - 之后工作进程重启，这次运行作废。正式成绩用的是第 4 次运行（06:34–07:05）。
   - 【依据：06 results.md 第 103 行；shim.md “模型侧拒绝与停用”】
2. **模型被临时停用到 08:14Z**
   - SkillWeaver 第 3 次运行（07:07–07:19），先有 48 次 safeguards 拒绝，接着有 63 次返回 `403 model: "claude-sonnet-5-5" is suspended for this organization until 2026-12-04T08:14:13Z`。
   - 两个模型都被停用过，两条记录都对：
     - E 组 shim 日志记录的是 **claude-sonnet-5-5**，停用到 08:14:13Z；
     - 同一时段，E 组组长自身的 API 调用也失败了，任务失败通知原文为 `403 model: "claude-opus-5-5" is suspended for this organization until 2026-12-04T08:14:14Z`（来源：主 agent 收到的子 agent 失败通知）。
   - 【依据：06 results.md 第 106 行；shim.md】
3. **safeguards 拒绝 24 个请求，E 组主动停止 SkillWeaver**
   - SkillWeaver 第 4 次运行时 shim 并发为 1。08:41:42–08:43:58 之间，24 个请求被拒，报错为 `safeguards flagged … [reasoning_extraction]`，这次没有出现停用。
   - 组长在 08:43:55 写了 STOP，工具随即停止，没有等待也没有重试。
   - 可能与 SkillWeaver 要求输出 `step_by_step_reasoning` 字段有关，但**未核实**。
   - 【依据：06 results.md 第 9、87–89 行；shim.md】
4. **主 agent 决定停止 shim 路线**
   - 原因是上面三件事。来源是主 agent 给终稿组的指令，DECISIONS.md 里没有记载。
   - 因此 LLM 工具的成绩只代表本轮受限条件下的结果。
5. **D 组补测改了 /etc/hosts**
   - 为了让 Firecrawl 的 Cookie 域名生效，在 /etc/hosts 里加了 `127.0.0.1 spa.example.com`（supplement.md 第 89 行；DECISIONS 第 9 条）。
   - 终稿组在 08:47Z 查看时，/etc/hosts 里已经没有这一行（文件修改时间 08:21）。谁、在什么时候移除的，**未核实**。

**其他副作用**
- D 组：
  - OpenCrawler 自己下载了 Chromium，发现后已删除；
  - ZAP 自动更新了 add-on；
  - 补测时启动了 dockerd，拉取了镜像，从官方 apt 源装了 RethinkDB，装了 foundationdb-clients；
  - 补测中工作进程重启过一次，重启前没跑完的运行都作废了（supplement.md 第 5 行）。
- E 组：
  - 留下一个 claude 会话文件（03:39:38）；
  - SkillWeaver 生成的代码在 `/tmp/tmpdx5jzay2/cover.png` 留下一个临时文件；
  - 结束时没有残留进程（06 results.md 第 108–115 行）。
- 没有执行 git commit 或 push。终稿组没有改动各组的原文件。环境不允许子 agent 写报告文件，本文由主 agent 落盘。

## 附录 C：来源抽查（终稿组，2026-12-04）

核对方法：文件路径加行号的，打开 `~/bench/src` 下的源码或文档快照核对；URL 用 WebFetch 核对。第 1–30 条是第 1 版的抽查，第 31–40 条是第 2 版新增的。

| # | 组 | 原文引用 | 核对方式 | 结果 | 处理 |
|---|---|---|---|---|---|
| 1 | A | crawlergo javascript.go 第 135/136–158 行 | 读源码 + diff | 一致：第 135 行是注释，第 136–158 行是 defineProperties | 正文注明两种行号写法指同一段 |
| 2 | A | katana response.go 第 64–72 行 | 读源码 | 一致 | — |
| 3 | A | katana main.go 第 171–178 行 | 读源码 | 一致 | — |
| 4 | A | rod network.go 第 360–364 行 | 读源码 | 一致 | — |
| 5 | A | crawlergo tab.go 第 77–81、185 行；chromedp v0.8.2 | 读源码 | 一致 | — |
| 6 | B | Gemini CLI browserAgentDefinition.ts、subagents.md | 读源码 | 一致 | — |
| 7 | B | omp tab-worker.ts 第 345–363、4056 行 | 读源码 | 一致 | — |
| 8 | B | opencode snapshot.ts 第 142–151 行 | 读源码 | 一致 | — |
| 9 | B | Claude in Chrome accessibility-tree.js | 读扩展代码 | 一致 | — |
| 10 | B | Kimi background.js | 读扩展代码 | 一致 | — |
| 11 | B | AutoGLM content.js | 读扩展代码 | 一致 | — |
| 12 | B | docs.github.com Playwright MCP 默认开启 | WebFetch | 一致 | — |
| 13 | B | openai.com computer-using-agent | WebFetch | 一致 | — |
| 14 | B | OpenAI computer use 示例用 Playwright | 本地快照 + WebFetch | 部分一致：TypeScript 示例用 Playwright，Python/Ruby/Go 示例用 PyAutoGUI | **修正后注明**（表 2 #12） |
| 15 | B | Gemini computer use 坐标 0–999、参考实现用 Playwright | WebFetch + 读源码 | 坐标两种说法并存；Playwright 一致 | **修正后注明**（表 2 #13） |
| 16 | B | Claude Code chrome.md、computer-use.md | 读本地快照 | 一致 | — |
| 17 | B | Perplexity Comet 博客 | WebFetch | 一致 | — |
| 18 | B | Cline definitions.ts | grep | 该文件里没有 browser | — |
| 19 | C | chrome-devtools-mcp TextSnapshot.ts 的 interestingOnly | 读源码 | 实际是 `interestingOnly: !verbose` | **修正措辞**（表 3 F2） |
| 20 | C | Playwright tab.ts 第 514–516 行 | 读源码 | 一致 | — |
| 21 | C | agent-browser snapshot.rs | 读源码 | 一致 | — |
| 22 | C | Skyvern prompts.py 第 515 行 | grep | 一致，但上下文是 MCP 验证提示词 | 注明上下文 |
| 23 | C | Stagehand observeService.ts 第 151 行 | 读源码 | 一致 | — |
| 24 | C | mcp-chrome 最后提交；Nanobrowser capture.ts | git log、读源码 | 一致 | — |
| 25 | D | Crawl4AI utils.py 第 2436–2437 行 | 读源码 | 一致 | — |
| 26 | D | Scrapy keep_fragments | 读 site-packages | 一致 | — |
| 27 | D | Browsertrix seeds.ts 第 202–211 行；crawl-scope.md 第 15 行 | 读源码和文档 | 一致 | 作为 D9 计为正式的依据 |
| 28 | D | hccrawler helper.js；spider-rs abs.rs | 读源码 | 一致 | — |
| 29 | D | Scrapling _stealth.py 第 599–604 行 | 读源码 | 一致 | — |
| 30 | 裁决 | pw 10/10、cdm 9/10；ct-type 收起时为 0 | 读 raw/results.json | 一致 | — |
| 31 | D 补测 | Firecrawl crawl-redis.ts 第 667–681 行：保留 `#/` 和 `#!/` 开头的片段 | 读源码（firecrawl-D2） | 一致：片段以 `#/` 或 `#!/` 开头且长度大于 2 时保留，否则清空 | — |
| 32 | D 补测 | playwright-service-ts api.ts 第 426–480 行：Cookie 域名取最后两段 | 读源码 | 一致：第 450 行 `labels.slice(-2).join('.')`，再拼成 `` `.${cookieDomain}` `` 后调用 `addCookies` | 依据此条，以 supplement 第 5 节的解释为准 |
| 33 | D 补测 | Maxun interpret.ts 第 1361–1363 行：normalizeUrl 去掉 hash | 读源码 | 一致：`url.replace(/#.*$/, '')` | — |
| 34 | D 补测 | Brozzler model.py 第 134–152 行，hashtag 单独存放；browser.py 第 660–661 行 visit_hashtags | 读源码 | 一致 | — |
| 35 | D 补测 | Brozzler try-login.js.j2 只处理 post 表单；worker.py 第 554 行读取 cookie_db | 读源码 | 一致：模板第 12 行 `if (form.method != 'post')`；worker.py 第 554 行 `cookie_db=site.get("cookie_db")` | — |
| 36 | E | Explorbot freesail-command.ts 第 58、72 行；state-manager.ts 状态哈希用 URL + 标题 | 读 node_modules 里 0.7.1 的源码 | 一致：第 58 行先 ExploreCommand，第 72 行才 `navigator.freeSail`；第 235–242 行用 url 和 title 生成哈希 | — |
| 37 | E | WALT utils.py 第 40–44 行传 `storage_state`，而 BrowserContextConfig 没有这个字段 | 读源码 + grep | 一致：context.py 里没有 storage_state | — |
| 38 | E | WALT generate.py 第 57 行过滤 "admin" | 读源码 | 一致 | — |
| 39 | E | SkillWeaver browser.py 第 192 行沙箱开关；explore.py 第 529 行 `os._exit(0)` | 读源码 | 一致 | — |
| 40 | E | SkillWeaver patches.py 第 148 行强制使用 AX 选择器 | 读源码 | 一致：“Please use Accessibility Tree-centric selectors, like `page.get_by_role()` …” | — |

小结：
- 40 条里，36 条完全一致，3 条修正后注明（第 14、15、19 条），1 条补充了上下文（第 22 条）。
- 没有需要改成“未核实”的条目。
- 另外发现 supplement.md 第 32 行和第 88 行对 Firecrawl 首轮失败原因的说法前后不一致。经第 32 条源码核对，以第 88 行为准。

## 附录 D：分数核对

- `~/bench/score.py` 与说明书原文 diff 无差异；`~/bench/gt.json` 与说明书原文逐项相同。
- 读取了 01、04（含 supplement/）、06 下的全部 score JSON。表 1 中 A、D、L、V、R、G 各行的分数和 missed 都与文件一致。
- 用 `python3 -I ~/bench/score.py <urls> ~/bench/gt.json` 重算，与存档 JSON 比较：第 1 版重算 11 个，第 2 版新增 16 个，**全部 27 个一致（MATCH）**。

| 表 1 行 | urls 文件 | 重算结果 |
|---|---|---|
| A1 | 01…/runs/A_interactive_dashboard/urls.txt | 0/55 0/49 0/5 MATCH |
| A5 | runs/D_standard_jc/urls.txt | 1/55 1/49 0/5 MATCH |
| A6 | runs/E_crawlergo/urls.txt | 1/55 1/49 0/5 MATCH |
| V1 | runs/D2_standard_jc_duf/urls.txt | 16/55 15/49 2/5 MATCH |
| V3 | runs/E3_diag_nodom0_cookiejar/urls.txt | 51/55 49/49 5/5 MATCH |
| D1 | crawl4ai/urls_default.txt | 1/55 1/49 0/5 MATCH |
| D4 | zap-ajax-spider/urls_A_chrome_headless.txt | 0/55 0/49 0/5 MATCH |
| D9 | browsertrix/urls_B_page-spa.txt | 51/55 49/49 5/5 MATCH |
| D10 | crawljax/urls_A_default_window.txt | 1/55 1/49 0/5 MATCH |
| V4 | scrapy-playwright/urls_B_visited.txt | 51/55 49/49 5/5 MATCH |
| V5 | scrapling/urls_B_visited.txt | 20/55 20/49 2/5 MATCH |
| D12 | supplement/firecrawl_default.urls.txt | 2/55 1/49 0/5 MATCH（命中 /dashboard、/login） |
| D13 | supplement/wapiti.urls.txt | 0/55 0/49 0/5 MATCH |
| D14 | supplement/brozzler.urls.txt | 1/55 1/49 0/5 MATCH |
| D15 | supplement/maxun.urls.txt | 1/55 0/49 0/5 MATCH（命中 /login） |
| V11 | supplement/firecrawl_B.urls.txt | 2/55 1/49 0/5 MATCH |
| V12 | supplement/firecrawl_login_LA.urls.txt | 1/55 1/49 0/5 MATCH |
| V13 | supplement/firecrawl_login_LB.urls.txt | 1/55 1/49 0/5 MATCH |
| V14 | supplement/firecrawl_login_LC.urls.txt | 51/55 49/49 5/5 MATCH |
| V14（只算访问过的） | supplement/firecrawl_login_LC_visited.urls.txt | 51/55 49/49 5/5 MATCH |
| V16 | supplement/brozzler_login.urls.txt | 49/55 49/49 5/5 MATCH |
| L1 | 06…/explorbot/urls.txt | 2/55 2/49 0/5 MATCH（/dashboard、/permission/page） |
| L2 | walt/urls.txt | 16/55 13/49 0/5 MATCH |
| L3 | skillweaver/urls.txt | 3/55 2/49 0/5 MATCH（/login、/dashboard、/example/create） |
| R1 | explorbot/urls_links_in_research.txt | 13/55 13/49 0/5 MATCH |
| R3 | walt/urls_phase1_explore_only.txt | 13/55 12/49 0/5 MATCH |

- 另外核对了 firecrawl_login_LA_visited，也是 MATCH（1/55）。
- 汇总全部 JSON 后，各隐藏路由的命中情况：
  - /auth-redirect、/401：没有任何运行命中；
  - /404：只有 WALT（L2）命中；
  - /login：D12、V11、D15、L2、R3、L3 命中。

## 附录 E：未核实事项汇总

**A 组**
- katana 的 Releases 和 docker 两种安装方式没试；
- chrome-headless-shell 自动下载的路径没跑；
- crawlergo 原版是否会落到 /login，结论来自对照实验；
- katana 报 “could not find path” 的原因是推断的；
- `-ai-*` 参数没用到。

**B 组**
- ChatGPT agent 的定位方式，以及 text-based browser 的格式；
- Codex 桌面端；
- Cursor 的引擎和定位方式；
- Mariner 的定位方式；
- Comet、豆包 App、Kimi OK Computer 三项全部未核实；
- Manus 云端的说法只有第三方重建代码作证；
- Cline 是否在别处注册了浏览器工具；
- 各家的用量数字；
- 全部是静态阅读，没有实测。

**C 组**
- Nanobrowser 的安装量；
- Browser MCP 等三个方案的表示方式；
- browser-use 1.0 ultrafast、Stagehand v4、Nanobrowser、mcp-chrome、Agent TARS dom 模式、Skyvern、Midscene/UI-TARS 的感知层都没有实测；
- 除 5 个方案外，其余“没有探索模式”的判断只依据 README。

**D 组**
- 首轮没跑：Black Widow、qualstate、archiveweb.page；
- ZAP、spider-rs 的登录是否生效；
- OpenCrawler B 的超时时序；
- AutoE2E 的代码；
- 补测：
  - Firecrawl 的 `actions` 需要 fire-engine，自托管版没有，所以没试；
  - Wapiti 需要补丁版 Firefox，所以没跑通；
  - Brozzler 官方表单登录没有单独的分数文件；
  - Maxun 的 crawlConfig 没有默认值，由 D 组自己填写；
  - /etc/hosts 别名是谁、在什么时候移除的。

**E 组**
- SkillWeaver 的成绩不完整：它被提前停止，API 合成和技能文件都没有产生；
- `[reasoning_extraction]` 拒绝是否与 `step_by_step_reasoning` 字段有关；
- selftest2 r00004 的来源；
- WALT 生成的 34 个 tool.json 能否回放，没有评估；
- Explorbot 30 min 时点的成绩，是按文件名时间戳推算的；
- 这些结果不代表各工具在默认模型下的表现。

**终稿组**
- chrome-devtools-mcp 的 uid 能否跨会话使用；
- page-agent 的索引是否稳定；
- Claude in Chrome 在收起状态下能否看到选项；
- 已有结论里的源码事实（qa-agent、WebChallenger、Explorbot、WALT、SkillWeaver、testzeus-hercules 各条）本轮没有复核；
- 停用涉及的模型：shim 日志是 claude-sonnet-5-5，E 组组长自身调用是 claude-opus-5-5，两条记录都在附录 B 列出，并不矛盾。
