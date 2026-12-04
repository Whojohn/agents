# D 组：爬虫 / 探索器候选扩充与实测（说明书第 4 步-3）

- 日期：2026-12-04。执行人：D 组组长（Agent 工具在本会话不可用，组员活由组长自己做）。
- 靶子：`http://127.0.0.1:9530/vue-element-admin/`（hash 路由）。打分：`python3 ~/bench/score.py urls.txt ~/bench/gt.json`（说明书第 2 步原样）。
- 每个工具的目录 `<工具>/` 里有：
  - `urls_<变体>.txt`：从工具输出里抽出的 URL，一行一个；
  - `score_<变体>.json`：score.py 的原始输出；
  - `urls.txt` / `score.json`：该工具**默认配置**那次运行的副本。
- 自己写的脚本：`~/bench/scripts/D/`，副本在 `scripts/`。大日志：`~/bench/runs/D/<工具>/`。源码：`~/bench/src/<名字>/repo`（2026-12-04 `git clone --depth 1`）。
- 浏览器：一律用现成的 Chrome 158（`/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`）。
  - Python Playwright 1.65.3 / patchright 1.64.4 期望的 revision 是 1255 / 1248。做法：在 `~/bench/pwlinks/` 建 `chromium-1255`、`chromium-1248` 等符号链接指向 1243，再设 `PLAYWRIGHT_BROWSERS_PATH=~/bench/pwlinks`。
  - root 下 Chrome 必须带 `--no-sandbox`。不能传参的工具用包装脚本 `scripts/chrome-nosandbox*.sh`。
  - 唯一的意外下载：OpenCrawler（go-rod）第一次运行时自己下载了 Chromium 1131657（479 MB），发现后已删除，改为在 rod 缓存路径放 Chrome 158 的包装脚本（见 §2 OpenCrawler）。
- 同一时刻只跑了 1 个浏览器类爬虫。

---

## 1. 候选清单

- 选取口径：从主流 agent / 浏览器方案的底层出发，找“不给任务也能爬或探索整站”的项目。
  - 底层包括 Playwright、Playwright MCP、直接 CDP、Puppeteer、扩展；WebDriver 类作为对照。
  - 已测过的不重测：spa_recon、Crawlee（含 crawlee-python，同一项目的 Python 版）、qa-agent、WebChallenger、htcrawl、browser-use 感知层。
  - katana、crawlergo 归 A 组。
  - 已有结论里已写明“没有探索模式、必须给任务”的不列为候选：browser-use、Stagehand、chrome-devtools-mcp、workflow-use、testzeus-hercules。
- 热度：star、最后 push 日期、许可证都取自 repos.ecosyste.ms API（`https://repos.ecosyste.ms/api/v1/hosts/GitHub/repositories/<owner>%2F<repo>`，2026-12-04 抓取，脚本 `scripts/eco.sh`）。github.com 和 api.github.com 对这些仓库返回 403。
- commit：本组 clone 到的 HEAD 及其提交日期。
- 排序：两组分开，组内按 star 降序。

### 1a. 不依赖 LLM、可无任务爬取（本组都尝试实跑）

| # | 项目 | 底层 | star / 最后 push / 许可证 | commit | 本组处理 | 来源 |
|---|---|---|---|---|---|---|
| 1 | Firecrawl（firecrawl/firecrawl）crawl / map | Playwright（自带 playwright-service） | 211,599 / 2026-11-27 / AGPL-3.0 | dcff969 2026-12-03 | **未实跑**：自托管 compose 要 api、playwright-service、redis、rabbitmq、nuq-postgres 五个服务（docker-compose.yaml 第 56–161 行），本机 docker daemon 没跑，也没有 postgres server 和 rabbitmq；云端要 key | 源码见 §3 |
| 2 | Scrapling（D4Vinci/Scrapling）CrawlSpider | patchright（Playwright 分支）1.64.4 | 106,867 / 2026-11-28 / BSD-3 | 6c61f60 2026-12-03 | 实跑，3 个变体 | PyPI scrapling 0.5.2 |
| 3 | Crawl4AI（unclecode/crawl4ai）BFS deep crawl | Playwright 1.65.3 | 88,438 / 2026-11-30 / Apache-2.0 | 4e4bab5 2026-11-23 | 实跑 | PyPI crawl4ai 0.9.6 |
| 4 | Scrapy（65,756 star）+ scrapy-playwright | Playwright 1.65.3 | 1,476 / 2026-12-03 / BSD-3 | f01bc9a 2026-12-03 | 实跑，2 个变体 | PyPI scrapy 2.20.0、scrapy-playwright 0.0.48 |
| 5 | Maxun（getmaxun/maxun）crawl 型 robot | Playwright（自带 browser 服务） | 18,602 / 2026-12-01 / AGPL-3.0 | 2cfd394 2026-11-30 | **未实跑**：compose 要 postgres、minio、backend、frontend、browser（docker-compose.yml 第 2–91 行）；robot 类型里有 'crawl'（server/src/models/Robot.ts 第 14 行） | — |
| 6 | ZAP AJAX Spider（zaproxy/zaproxy 2.17.1，spiderAjax 23.33.0） | **Selenium WebDriver + Crawljax**（对照组，底层不同） | 16,318 / 2026-11-27 / Apache-2.0 | zap-extensions 19d3626 | 实跑 | ZAP_2.17.1_Linux.tar.gz（GitHub release 资产） |
| 7 | headless-chrome-crawler（yujiosaka） | Puppeteer 1.5.0（npm 依赖锁定） | 5,631 / 2023-04-29 / MIT | f4004f6 2020-10-26 | 实跑，2 个变体 | npm 1.8.0 |
| 8 | spider（spider-rs/spider）CLI | chromey（Rust CDP 客户端） | 2,855 / 2026-11-19 / MIT | bcda18b 2026-12-03 | 实跑，2 个变体 | crates.io spider_cli 2.54.6 |
| 9 | Wapiti `--headless` | Playwright **Firefox** + mitmproxy | 1,925 / 2026-11-27 / GPL-2.0 | eb075c7 2026-12-03 | **未实跑**：headless 爬虫只支持 Firefox（commandline.py 第 106–109 行：“Use a Firefox headless crawler”），本机没有 Playwright 的 Firefox，也不下载新浏览器 | — |
| 10 | rad（chaitin/rad 1.0，闭源二进制） | CDP：二进制字符串里有 `github.com/go-rod/rod@v0.112.0` 和 `github.com/chromedp/chromedp`（`strings` 实测） | 1,522 / 2023-04-28 / 无许可证字段 | 二进制 2022-11-04 构建 | 实跑 | release 资产 rad_linux_amd64.zip（sha256 3b4b2ce6…d2b8） |
| 11 | Browsertrix Crawler（webrecorder） | Puppeteer-core ^25.11 | 1,199 / 2026-11-19 / AGPL-3.0 | 819c7c5 2026-12-02 | 实跑（不用 docker，源码直接跑），2 个变体 | 源码 1.16.0-beta.0 |
| 12 | Brozzler（internetarchive） | 自带 CDP websocket 客户端 | 826 / 2026-11-25 / Apache-2.0 | 65d433f 2026-11-25 | **未实跑**：整站爬取要 RethinkDB（README.rst 第 11–12、21 行），本机没有；`brozzle-page` 只处理单页 | — |
| 13 | Crawljax（crawljax/crawljax，5.2.3） | **Selenium WebDriver 4.9**（对照） | 559 / 2023-09-18 / Apache-2.0 | 5771f61 2023-06-19 | 实跑，2 个变体 | Maven Central crawljax-cli 5.2.3 |
| 14 | Black Widow（SecuringWeb/BlackWidow） | Selenium（对照） | 66 / 2023-04-24 / 无许可证字段 | 19d813c 2021-04-26 | **未实跑**：用的是 Selenium 4.10 起已删除的 `webdriver.Chrome(chrome_options=...)`（crawl.py 第 29 行）；它还会往表单注入 XSS payload。时间不够，放弃 | — |
| 15 | OpenCrawler（PentesterFlow） | go-rod v0.114.5（CDP） | 28 / 2026-02-01 / MIT | 6a1ffea 2026-02-01 | 实跑，2 个变体 | 源码 `go build` |
| 16 | qualstate（qualweb） | 未核实（仓库里带着 node_modules） | 0 / 2024-02-07 / 无 | 3a65fd3 2024-02-07 | **未实跑**：0 star，2024-02 后无更新 | — |
| — | archiveweb.page 扩展（webrecorder） | Chrome 扩展 | 1,638 / 2026-11-28 / AGPL-3.0 | 未 clone | **未实跑**：扩展需要有头 Chrome 加人工开始录制；它的 autopilot 是否跨页爬取，**未核实** | — |

### 1b. LLM 驱动的探索器（一律“未实跑（无 key）”）

| # | 项目 | 底层 | star / 最后 push / 许可证 | commit | 无任务入口 | 来源 |
|---|---|---|---|---|---|---|
| 17 | Playwright Test Agents 的 planner（microsoft/playwright） | Playwright MCP 工具集（playwright-test/browser_*） | 101,399 / 2026-11-30 / Apache-2.0 | 本机 playwright 1.63.0 包 | 要给 seed test，planner 自己 “Navigate and Explore” | `/opt/node-tools/node_modules/playwright/lib/agents/playwright-test-planner.agent.md` 第 6–28、35–42 行 |
| 18 | ScrapeGraphAI DepthSearchGraph | Playwright（ChromiumLoader） | 33,022 / 2026-10-06 / MIT | 194055e 2026-10-06 | **必须给 prompt**，按深度抓链接后由 LLM 回答 | scrapegraphai/graphs/depth_search_graph.py 第 84–119 行；nodes/fetch_node_level_k.py 第 11、141 行 |
| 19 | SkillWeaver（说明书点名） | Playwright | 164 / 2025-04-14 / MIT | f2a63d6 | explore | 已有结论 |
| 20 | Explorbot `/freesail`（说明书点名） | codeceptjs + Playwright | 112 / 2026-11-30 / other（ELv2） | 5f82b22 2026-12-01 | /freesail | 已有结论 |
| 21 | YuraScanner（CISPA，NDSS 2025） | Puppeteer ^20.5.0 + openai ^4.19 | 87 / 2025-02-13 / GPL-3.0 | 707b274 | 任务驱动（LLM 生成任务再执行） | package.json dependencies |
| 22 | WALT discover（说明书点名） | playwright + patchright | 81 / 2026-06-02 / MIT | 5b2b216 | discover | 已有结论 |
| 23 | NNetNav（Stanford） | BrowserGym（Playwright） | 57 / 2025-04-29 / Apache-2.0 | 9d64248 | 以“探索指令 / persona”代替具体任务 | pyproject.toml 第 12 行；src/run_nnetnav.py 第 188 行 |
| 24 | profiq/ai-web-explorer | Playwright（sync） | 2 / 2024-10-10 / 无 | 258d0ca | 无任务，构建状态机 | src/ai_web_explorer/executor.py 第 7、145–160 行 |
| 25 | Go-Browse（CMU，ICLR 2026） | BrowserGym（Playwright） | 0（ecosyste.ms 数值）/ 2025-06-05 / 无 | 8742490 2025-10-08 | 图搜索：节点是 URL | webexp/explore/core/graph.py 第 20、52 行 |
| — | AutoE2E（UBC，ICSE 2025） | 未核实 | ecosyste.ms 查不到 parsaalian/autoe2e | 未 clone | 论文称特征覆盖率比 Crawljax 高 558%（arxiv 2408.01894）；仓库是否公开生成代码**未核实** | arxiv.org/abs/2408.01894 |

---

## 2. 实测

### 2a. 实测表（全部 55 / 菜单可见 49 / 嵌套 5）

“能否自行结束”：20 分钟内工具自己退出算“是”。被 `timeout 1200` 杀掉的记为“否（20 分钟上限被杀）”。

| 工具 | 底层 | 安装方式 | 命令（简写，完整命令见 2b） | 耗时 | 能否自行结束 | 全部 | 菜单 | 嵌套 | missed |
|---|---|---|---|---|---|---|---|---|---|
| Crawl4AI 0.9.6（默认） | Playwright 1.65.3 | `uv pip install crawl4ai` | `run_crawl4ai.py <url> out.json 5`（BFSDeepCrawlStrategy max_depth=5） | 3 秒 | 是 | 1/55 | 1/49 | 0/5 | 54 个（只命中 /dashboard） |
| Scrapy 2.20 + scrapy-playwright 0.0.48，A（默认指纹） | Playwright 1.65.3 | `uv pip install scrapy-playwright` | `scrapy runspider scrapy_pw_spider.py -O items_A.jsonl` | 2.4 秒 | 是 | 1/55 | 1/49 | 0/5 | 54 个。<br>提取到但被 dupefilter 丢掉的链接算进来是 49/55、49/49、5/5 |
| 同上，B（`keep_fragments=True` 指纹） | 同上 | 同上 | 同上，加 `-s REQUEST_FINGERPRINTER_CLASS=scrapy_fragfp.FragmentFingerprinter` | 19.4 秒 | 是 | **51/55** | **49/49** | **5/5** | /login、/auth-redirect、/404、/401 |
| Scrapling 0.5.2，A（默认） | patchright 1.64.4 | `uv pip install "scrapling[fetchers]"` | `scrapling_spider.py items_A.jsonl` | 1.8 秒 | 是 | 1/55 | 1/49 | 0/5 | 54 个 |
| 同上，B（keep_fragment + network_idle） | 同上 | 同上 | `scrapling_spider.py items_B.jsonl keepfrag idle` | 1200 秒 | 否（20 分钟上限被杀） | 20/55 | 20/49 | 2/5 | 35 个。<br>加上提取到的链接是 49/55、49/49、5/5 |
| 同上，C（只开 network_idle） | 同上 | 同上 | `scrapling_spider.py items_C.jsonl idle` | 3.4 秒 | 是 | 1/55 | 1/49 | 0/5 | 54 个 |
| ZAP 2.17.1 AJAX Spider（spiderAjax 23.33.0） | **Selenium + Crawljax**（对照） | 官方 tar.gz 加 chromedriver 158 | `run_zap.sh <out> 20`（daemon + API，chrome-headless，其余默认） | 111 秒（从 scan 开始算） | 是 | 0/55 | 0/49 | 0/5 | 全部 55 个（输出是 HTTP 请求，没有 `#/` 路由） |
| headless-chrome-crawler 1.8.0，A（默认，不设 allowedDomains） | Puppeteer 1.5.0 | `npm install headless-chrome-crawler@1.8.0`（跳过 Chromium 下载） | `node run_hccrawler.js out.jsonl` | 139 秒 | 否（Node 22 下崩溃，退出码 1） | 1/55 | 1/49 | 0/5 | 54 个。<br>跑到了站外（822 页 akveo.com），只按 127.0.0.1 的 URL 打分 |
| 同上，B（allowedDomains=127.0.0.1） | 同上 | 同上 | `node run_hccrawler.js out_B.jsonl 127.0.0.1` | 2 秒 | 是 | 1/55 | 1/49 | 0/5 | 54 个 |
| spider-rs CLI 2.54.6，A | chromey（Rust CDP） | `cargo install spider_cli` | `spider --url <u> --headless --cookie … crawl -o` | 5 秒 | 是 | 1/55 | 1/49 | 0/5 | 54 个 |
| 同上，B（加 `--wait-for-selector .el-menu`） | 同上 | 同上 | 同上，加 `--wait-for-selector ".el-menu"` | 66 秒 | 是 | 1/55 | 1/49 | 0/5 | 54 个（页面没渲染出来，等待超时） |
| rad 1.0 | CDP（rod / chromedp，闭源） | release zip | `rad -c rad_config.yml -t <u> --json-output out.json` | 43 秒 | 是 | 0/55 | 0/49 | 0/5 | 全部 55 个（Cookie 请求头没让 SPA 登录，输出是请求级） |
| Browsertrix Crawler 1.16.0-beta.0，A（默认 scopeType=prefix） | Puppeteer-core | 源码 `yarn install` 加 `tsc`，不用 docker | `run_browsertrix.sh <out>`（`--headless --profile profile.tar.gz`） | 8 秒 | 是 | 1/55 | 1/49 | 0/5 | 54 个 |
| 同上，B（`--scopeType page-spa`） | 同上 | 同上 | `run_browsertrix.sh <out> --scopeType page-spa` | 805 秒 | 是 | **51/55** | **49/49** | **5/5** | /login、/auth-redirect、/404、/401 |
| Crawljax 5.2.3，A（无头默认窗口） | **Selenium WebDriver 4.9**（对照） | Maven Central 加 javac 自写 runner | `java … BenchRunner <u> <out>` | 35 秒 | 是 | 1/55 | 1/49 | 0/5 | 54 个（移动布局，侧栏点不到，61 个事件失败） |
| 同上，B（1360×1020 加同源 cookie） | 同上 | 同上 | 同上，加 `-Dbench.window=1360,1020 -Dbench.cookieUrl=http://127.0.0.1:9530/` | 11 秒 | 是 | 1/55 | 1/49 | 0/5 | 54 个（回溯失败，index 判为不可达，候选全丢） |
| OpenCrawler 6a1ffea，A（CLI 表单登录） | go-rod v0.114.5 | `go build ./cmd/...` | `opencrawler crawl <u> --auth-type form --login-url … -u admin -p 111111 -o out_A.json` | 1142 秒 | 否（卡在找 submit 按钮；1142 秒时发 SIGQUIT 取栈） | 0/55 | 0/49 | 0/5 | 全部 55 个 |
| 同上，B（配置文件指定 submit_button） | 同上 | 同上 | `opencrawler crawl <u> -c config_B.yaml` | 18 秒 | 是 | 0/55 | 0/49 | 0/5 | 全部 55 个（第一页就报 context deadline exceeded） |

### 2b. 逐个工具的细节（命令、URL 抽取字段、登录方式、关键观察）

#### Crawl4AI 0.9.6
- 安装：`uv venv --python 3.12` 后执行 `uv pip install crawl4ai`，装上的是 crawl4ai 0.9.6、playwright 1.65.3、patchright 1.64.4。浏览器用 pwlinks。
- 命令：`PLAYWRIGHT_BROWSERS_PATH=~/bench/pwlinks venv/bin/python -I scripts/run_crawl4ai.py "http://127.0.0.1:9530/vue-element-admin/#/dashboard" out.json 5`。
  - 脚本内容：`BFSDeepCrawlStrategy(max_depth=5)`（max_depth 是必填参数），其余默认，`CacheMode.BYPASS`。
- 登录：`BrowserConfig(cookies=[Admin-Token])`，**有效**。证据：返回的 html 里有 `el-menu`，`redirected_url` 是 `#/dashboard`。
- URL 抽取字段：`CrawlResult.url`、`redirected_url`、`links.internal[].href`。
- 结果：只抓了 2 页（`#/dashboard` 和根 URL）。侧栏的 hash 链接在提取时就被规范化成了根 URL。
- 源码依据（已核对 site-packages 0.9.6 与 repo HEAD 行号一致）：
  - `crawl4ai/utils.py` 第 2307–2317 行：`normalize_url(..., keep_fragment=False)`，提取链接时（content_scraping_strategy.py 第 293 行）调用，没传 keep_fragment；
  - 第 2436–2437 行：`normalize_url_for_deep_crawl` 里 “Remove fragment entirely”，deep crawl 去重用的就是它（deep_crawling/bfs_strategy.py 第 173 行）；
  - `grep keep_fragment` 在 utils.py 以外没有任何引用，**没有配置项能保留片段**。

#### Scrapy 2.20.0 + scrapy-playwright 0.0.48
- 安装：`uv pip install scrapy-playwright`，装上的是 playwright 1.65.3。
- 命令：`PLAYWRIGHT_BROWSERS_PATH=~/bench/pwlinks venv/bin/scrapy runspider scripts/scrapy_pw_spider.py -O items_A.jsonl:jsonlines`。
  - 爬虫写法：标准 CrawlSpider，`Rule(LinkExtractor(), follow=True)`，每个请求 `meta["playwright"]=True`。
- 变体 B：同一命令加 `-s REQUEST_FINGERPRINTER_CLASS=scrapy_fragfp.FragmentFingerprinter`（`scripts/scrapy_fragfp.py`，只是调用 Scrapy 自带的 `fingerprint(request, keep_fragments=True)`）。Scrapy 源码注释原话：keep_fragments 适用于 “for instance when handling requests with a headless browser”（scrapy/utils/request.py 第 36–68 行）。
- 登录：
  - 只给 Scrapy 的 `cookies=` **无效**：它只变成 Cookie 请求头，SPA 读的是 document.cookie，结果跳到了 `#/login?redirect=%2Fdashboard`（实测 dbg.jsonl）；
  - 改用 `PLAYWRIGHT_CONTEXTS={"default":{"storage_state":{"cookies":[...]}}}` 后**有效**（has_sidebar=True）。
- 另一个坑：Scrapy 2.13 起入口是 `async def start()`，只覆写 `start_requests()` 时 meta 没生效，请求走了普通 HTTP 下载器（日志里没有 `['playwright']` 标记）。
- URL 抽取字段：
  - “visited” = 每个 item 的 `url`（即 `response.url`，来自 `page.url`，handler.py 第 580 行）加 `request_url`；
  - “plus_links” = 再加上同一页面经 `LinkExtractor().extract_links()` 得到的 `links`。
- 结果：
  - A：只下载了 1 页，`dupefilter/filtered: 51`。LinkExtractor 其实拿到了 57 个链接，包括全部 `#/...`（LinkExtractor 规范化时 `keep_fragments=True`，linkextractors/lxmlhtml.py 第 57 行），但默认指纹忽略片段（utils/request.py 第 40 行 `keep_fragments: bool = False`），全被当成重复丢掉了。主分数按 visited 算 1/55；如果把“提取到但没访问”的也算上，是 49/55。
  - B：72 个请求、19.4 秒，自行结束；visited 51/55、49/49、5/5。

#### Scrapling 0.5.2
- 安装：`uv pip install "scrapling[fetchers]"`。0.5.2 的浏览器会话类是 `AsyncStealthySession`（基于 patchright），文档里写的 `AsyncDynamicSession` 在这个版本里不存在（ImportError）。
- 命令：`PLAYWRIGHT_BROWSERS_PATH=~/bench/pwlinks venv/bin/python -I scripts/scrapling_spider.py items_X.jsonl [keepfrag] [idle]`。
  - 爬虫写法：官方模板 `scrapling.spiders.templates.crawler.CrawlSpider` 加 `CrawlRule(LinkExtractor())`，会话 `AsyncStealthySession(headless=True, cookies=[Admin-Token])`。
- 坑：`allowed_domains` 要写成 `127.0.0.1:9530`。它比较的是带端口的 netloc（spiders/request.py 第 72–73 行，engine.py 第 96–105 行）；写成 `127.0.0.1` 时所有站内链接都被算成 offsite（实测 offsite_requests_count=57）。
- 登录：会话 cookies 参数，**有效**（has_sidebar=True）。
- URL 抽取字段：item 的 `url`（response.url）。plus_links 另加同页 `LinkExtractor(keep_fragment=…).extract()`。
- 结果：
  - A（默认）：1 页，1.8 秒。默认 `fp_keep_fragments=False`（spider.py 第 97 行），LinkExtractor 默认 `keep_fragment=False`（links.py 第 206 行），链接都被规范化成根 URL。
  - 不加 idle、只开 keepfrag 时（第一次尝试，结果文件已被覆盖）：抓到的页面还没渲染完（has_sidebar=False，59,888 字节，对比渲染后 110,635 字节），0 个链接。默认在 `load` 后就取内容，存在竞态。
  - B（keepfrag + `network_idle=True`）：20 分钟被杀，只访问了 20 页（20/55、20/49、2/5）。日志里有 20 次 `Failed to get response for …#/…`，每页约 1 分钟。源码原因：`_stealth.py` 第 599–604 行在 `page.goto()` 返回 None 时直接 raise，而同一文档内只改 hash 的跳转 goto 返回 None，与基线里 WebChallenger 的问题同类。plus_links 49/55。
  - C（只开 idle）：1/55，3.4 秒。

#### ZAP 2.17.1 AJAX Spider（对照：Selenium + Crawljax）
- 安装：
  - `curl -L https://github.com/zaproxy/zaproxy/releases/download/v2.17.1/ZAP_2.17.1_Linux.tar.gz`（252 MB，release 资产直链 200）；
  - chromedriver 158.0.8127.88 来自 `storage.googleapis.com/chrome-for-testing-public/158.0.8127.88/linux64/chromedriver-linux64.zip`，与 Chrome 版本完全一致。
  - 注意：ZAP 启动时自动更新了 selenium 15.61→15.62、webdriverlinux 235→237、commonlib、pscanrules 等 add-on（zap.log 中的 ExtensionAutoUpdate 行）。spiderAjax 保持 23.33.0。
- 命令：`scripts/run_zap.sh <out> 20`。
  - daemon 加 REST API；`-config selenium.chromeDriver=… selenium.chromeBinary=… selenium.chromeArgs.arg(0..1).argument=--no-sandbox / --proxy-bypass-list=<-loopback> ajaxSpider.browserId=chrome-headless`；
  - 然后调 `ajaxSpider/action/scan/?url=…#/dashboard`，其余参数全默认：clickDefaultElems=true、maxDuration=60 分钟、maxCrawlDepth=10、states 不限（AjaxSpiderParam.java 第 173–189 行）。
- 登录：Replacer 规则给所有响应加 `Set-Cookie: Admin-Token=admin-token; Path=/`（RESP_HEADER 类型不存在就添加，ExtensionReplacer.java 第 345–357 行）。有效性**未核实**，因为输出里看不到页面状态。
- URL 抽取字段：`ajaxSpider/view/fullResults` 的 `inScope[].url`。
- 结果：
  - 111 秒自行结束（status=stopped，从 scan 开始计，不含 ZAP 启动约 25 秒），64 条 inScope 消息，**全部是 HTTP 请求**（index、js/css chunk、favicon），没有 `#/` 路由，0/55。
  - 源码依据：AJAX Spider 只通过代理监听器上报 HTTP 消息（SpiderThread.java 第 436–524 行 `SpiderProxyListener` → `notifySpiderListenersFoundMessage`）。Crawljax 内部的状态 URL 不对外输出。
  - 靶子路由切换不发 HTTP 请求（Mock.js 在前端），所以这类“请求级”输出天然拿不到路由。

#### rad 1.0（闭源）
- 安装：`curl -L https://github.com/chaitin/rad/releases/download/1.0/rad_linux_amd64.zip`。
- 命令：`rad --no-banner -c rad_config.yml -t "http://127.0.0.1:9530/vue-element-admin/#/dashboard" --text-output out.txt --json-output out.json`。
  - 配置里只改了两项：`exec_path` 指向 `scripts/chrome-nosandbox-proxyloopback.sh`；`domain_headers` 加 `Cookie: Admin-Token=admin-token`。其余为首次运行生成的默认值（max_interactive 1000、max_interactive_depth 10 等）。
  - 包装脚本原因：
    - 不加 `--no-sandbox` 时报 “Running as root without --no-sandbox is not supported”；
    - 不加 `--proxy-bypass-list=<-loopback>` 时，Chrome 默认不让 127.0.0.1 走 rad 的 MITM 代理，40 秒跑完但输出为空。
- 登录：请求头 Cookie **无效**。输出里内部 URL 的 base64 段解码后是 `http://127.0.0.1:9530/vue-element-admin/#/login?redirect=%2Fdashboard`。
- URL 抽取字段：`--json-output` 的 `URL`。
- 结果：43 秒自行结束，11 条请求（含 static 目录的“父目录探测”和 rad 内部端口 URL），0/55。输出是请求级，不带片段。

#### Browsertrix Crawler 1.16.0-beta.0（源码直跑，不用 docker）
- 安装：
  - `yarn install --frozen-lockfile --ignore-scripts`，再 `node_modules/.bin/tsc`；
  - 按 Dockerfile 补齐：从 jsDelivr 下载 replaywebpage@2.5.4 的 ui.js、sw.js、adblock.gz 放进 html/rwp/（Dockerfile 第 60–63 行）；写一个空的 `ad-hosts.json`（Dockerfile 第 31–34 行原本下载 StevenBlack hosts，只在 `--blockAds` 时用）；
  - 环境变量 `GEOMETRY BROWSER_BIN BROWSER_VERSION DETACHED_CHILD_PROC`（Dockerfile 第 15–20 行），另加 `NO_XVFB=1`。
- 命令：`scripts/run_browsertrix.sh <out> [--scopeType page-spa]`，实际调用 `node dist/main.js --url … --headless --profile profile.tar.gz --cwd <out> --collection <唯一名>`。
- 坑：
  - 同一个 collection 名第二次运行会立即 exit 0，什么都不抓。原因：redis 状态从 `os.tmpdir()/dump.rdb` 恢复，键按 collection 区分（crawler.ts 第 505–509 行）。改成每次用唯一的 collection 名。
  - profile 里的 cookie 必须带 expires。第一次用会话 cookie，Chrome 不落盘，结果跳到 `#/login`（日志中 autoscroll 的 page 字段可见）。
- 登录：`--profile` 指向用 `scripts/make_profile.js` 生成的 Chrome 用户目录 tar.gz（Playwright `launchPersistentContext` 加 `addCookies(Admin-Token, expires=+30 天)`）。**有效**：B 的日志里没有 `login?redirect`，访问了全部菜单页。
- URL 抽取字段：`collections/<c>/pages/pages.jsonl` 和 `extraPages.jsonl` 每行的 `url`。
- 结果：
  - A（默认 scopeType=prefix）：8 秒，2 个 URL，1/55。源码原因：`allowHash` 默认 false 时，seeds.ts 第 111–113、278–280 行把 hash 去掉。
  - B（`--scopeType page-spa`，官方为 SPA 准备的范围，会把 allowHash 设为 true，seeds.ts 第 202–211 行）：805 秒自行结束，73 页（含 `#/example/edit/1..20`），51/55、49/49、5/5。默认行为 autoplay/autofetch/autoscroll/siteSpecific 都开着；autoclick 默认不开（argParser.ts 第 399–404 行），本次没开。

#### spider（spider-rs）CLI 2.54.6
- 安装：`cargo install --root ~/bench/src/spider-cli/inst -j 2 spider_cli`（crates.io，默认 features 含 chrome），约 15 分钟。
- 命令：
  - A：`spider --url "…#/dashboard" --headless --cookie "Admin-Token=admin-token" -v crawl -o`；
  - B：再加 `--wait-for-selector ".el-menu"`。
- 登录：`--cookie`。有效性**未核实**，因为页面根本没渲染（见下）。
- URL 抽取字段：`crawl -o` 输出到 stdout 的链接。
- 结果：两次都只有起始 URL，1/55。
- 诊断：
  - 用 `scrape --output-html` 看到的内容是 10,695 字节、没有 `el-menu`、没有任何 `#/`，基本就是原始 index.html（curl 实测 10,626 字节）；
  - 加 `--wait-for-selector .el-menu` 等了约 60 秒仍超时；
  - 改用 `--chrome-connection-url` 连本组自己起的 Chrome 158，结果相同。
  - 结论：Vue 应用在 spider 的 chrome 模式下没有渲染出来，原因**未查明**。
  - 此外源码层面它无条件丢片段：`spider/src/utils/abs.rs` 第 111、141 行 `set_fragment(None)`。

#### headless-chrome-crawler 1.8.0（Puppeteer 1.5.0）
- 安装：`PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=1 npm install --no-audit --no-fund headless-chrome-crawler@1.8.0`（放在 `~/bench/src/headless-chrome-crawler/pkg`；跳过 Puppeteer 自带 Chromium 的下载）。实际装上的 Puppeteer 是 **1.5.0**（`node_modules/puppeteer/package.json`），由 hccrawler 的 package.json 锁定。
- 命令：`node scripts/run_hccrawler.js out.jsonl [allowedDomains]`。
  - 选项：除 `maxDepth: 10`（库默认是 1，只爬起始页）和 `executablePath` / `--no-sandbox` / cookies 外，其余都是库默认值。
  - `evaluatePage` 只用来记录页面状态，不影响爬取。
- 登录：库自带的 `cookies` 选项，**有效**。B 次运行 `evaluatePage` 返回 `has_sidebar: true`、`href …#/dashboard`、页面里有 50 个 `a[href^="#/"]`。
- URL 抽取字段：`onSuccess` 结果的 `options.url`、`response.url`；plus_links 再加 `links`。
- 结果：
  - A（不设 allowedDomains，即库默认）：**跑到站外**。抓了 865 页，其中 822 页在 www.akveo.com，还有 chatgpt.com、claude.ai、github.com 等，都是靶子页面上的外链。139 秒时在 Node 22 下崩溃（`TypeError [ERR_INVALID_ARG_TYPE]: The "url" argument must be of type string. Received function url`），退出码 1。
    - score.py 不看主机名，站外 URL 会产生误命中（如 github.com 的 `/404`）。所以只取 127.0.0.1:9530 的 URL 打分：1/55。
  - B（`allowedDomains: ['127.0.0.1']`）：2 秒自行结束，2 页，1/55。
- 源码原因：`lib/helper.js` 第 72–80 行 `resolveUrl`：
  - `if (startsWith(url, '#')) return null;`
  - 其余 URL 一律 `.split('#')[0]`。
  - 侧栏的 `href="#/…"` 在提取阶段就被丢弃。`links` 只剩 7 个外链和根 URL。

#### OpenCrawler（PentesterFlow，commit 6a1ffea）
- 安装：`cd ~/bench/src/opencrawler/repo && go build -o ~/bench/src/opencrawler/opencrawler ./cmd/...`（go.mod 写的是 go 1.23.0，本机 go 1.24.7 直接编过）。
- 浏览器（**违规事件**）：
  - 第一次运行时，go-rod v0.114.5 的 launcher 自己从网上下载了 Chromium 1131657（约 479 MB）到 `~/.cache/rod/browser/`。原因：`internal/browser/browser.go` 第 130–150 行 `launcher.New()` 没有指定 Bin；rod 的 browser.go 第 154–165 行在自己的 revision 目录校验不过时会下载。
  - 发现后立即删除了下载内容，改为在 `~/.cache/rod/browser/chromium-1131657/chrome` 放 `scripts/chrome-nosandbox.sh`（exec Chrome 158 加 `--no-sandbox`），rod 的 Validate 认可它。
  - 之后的运行都用的 Chrome 158。
- A 命令：`opencrawler crawl "…#/dashboard" --auth-type form --login-url "…#/login" -u admin -p 111111 -o out_A.json --no-progress`，其余为默认值（workers 50、max-depth 10、browser-pool 10）。
- A 结果：**卡死**。日志在 “Starting crawl...” 之后再无输出，out_A.json 为空。1142 秒时我发 SIGQUIT 取 goroutine 栈，进程退出码 2；否则会在 1200 秒被 timeout 杀掉。
  - 主 goroutine 停在 `internal/auth/formlogin.go:166` 的 `page.Element(selector)` → rod `query.go:143/167` 的 `ElementByJS` → `utils.Retry` / `BackoffSleeper`（栈摘录在 `opencrawler/run_A_goroutine1_excerpt.txt`）。
  - 源码：formlogin.go 第 154–170 行依次试 `button[type='submit']`、`input[type='submit']`。rod 的 `Page.Element` 找不到就无限重试，页面没设超时。
  - 靶子的登录按钮是 `<button type="button" class="el-button el-button--primary el-button--medium">`（Crawljax 的 result_A.json 边 “Login” 的 element 属性里实测到），所以永远匹配不上。
  - 此外这次运行开了 171 个 chrome 进程（browser-pool 加登录用的临时浏览器），但负载很低。
- B 命令：同上，但改用配置文件 `-c scripts/opencrawler/config_B.yaml`。只多给一个 `formfields.submit_button: "button.el-button--primary"`（formlogin.go 第 55–56 行支持）。
  - 注意：`AuthCredentials` 只有 json tag，配置文件先按 YAML（yaml.v3）解析，所以键名要写小写的 `loginurl` / `formfields`（pkg/crawler/types.go 第 136–146 行，config.go 第 290–306 行）。
- B 结果：
  - 18 秒自行结束，退出码 0。没有登录报错，说明登录这一步过了。
  - `endpoints: []`，`errors: [{url: "…#/dashboard", error: "failed to create page: context deadline exceeded"}]`，0/55。
  - 源码原因：`internal/browser/browser.go` 第 154 行在浏览器创建时调用一次 `browser.Timeout(config.Timeout)`（默认 15 秒，第 47 行）。rod 的 `Timeout` 在调用那一刻就生成 `context.WithTimeout`（rod context.go 第 31–34 行），所以这是绝对截止时间。
  - 结果：池里的浏览器启动 15 秒后，所有 `browser.Page(...)` 都会超时（第 180–182、808–810 行）。本次进程共 18 秒，第一次建页时已超过这个窗口（推断：池在登录前启动；**未逐一计时核实**）。
- URL 抽取字段：输出 JSON 里 endpoints 的 `url`（internal/output/result.go 第 33–45 行）。

#### Crawljax 5.2.3（Selenium WebDriver 4.9，对照）
- 安装：
  - `mvn -q -B dependency:copy-dependencies -DoutputDirectory=lib`（pom 只依赖 `com.crawljax:crawljax-cli:5.2.3`，来自 Maven Central），jar 放在 `~/bench/src/crawljax/cli/lib`；
  - chromedriver 158.0.8127.88 与 ZAP 共用；
  - 自写 runner `scripts/crawljax/BenchRunner.java`，用 `javac -cp "lib/*"` 编译。
  - 自写 runner 的原因：库默认通过 WebDriverManager 下载 driver，而且不加 `--no-sandbox`（WebDriverBrowserBuilder.java 第 188–220 行）。
- 命令：`java -Dwebdriver.chrome.driver=<chromedriver> -cp "classes:lib/*" BenchRunner "…#/dashboard" <out>`。
  - 除 browser provider 和登录 cookie 外都是库默认值：`clickDefaultElements()`、状态和深度不限、maxRuntime 1 小时（CrawljaxConfiguration.java 第 36–44 行）。
  - 插件：CrawlOverview，另加一个把新状态 URL 写进 states.tsv 的回调。
- 登录：在 WebDriver 会话里 `addCookie(Admin-Token)`，然后交给 Crawljax。
  - A：先 `get` SPA 本身再加 cookie，**无效**。index 状态是登录页（6 个候选元素）。Crawljax 点了预填好 admin/111111 的 “Login” 按钮才进到 dashboard。
  - B：先 `get http://127.0.0.1:9530/`（同源的非 SPA 页）再加 cookie，**有效**（index 的 DOM 是 `app-wrapper openSidebar`）。
- URL 抽取字段：状态的 `url`（states.tsv 第 3 列，即 result.json 的 `states.*.url`）。
- 结果：
  - A（无头默认窗口）：35 秒自行结束（EXHAUSTED），3 个状态，URL 全是 `#/dashboard`，1/55。
    - result.json 里 `failedEvents: 61`（共触发 62 个事件）。
    - 原因：state1 的 DOM 是 `class="app-wrapper hideSidebar withoutAnimation mobile"`。无头 Chrome 默认窗口小，靶子切到了移动布局，侧栏被隐藏，点不到。
  - B（加 `--window-size=1360,1020` 和上面的 cookie 修正）：11 秒自行结束（EXHAUSTED），2 个状态，1/55，`failedEvents: 10`。日志顺序：
    1. index（64 个候选）点 “Dashboard” 得到 state1；
    2. state1 只解析出 10 个候选，都失败；
    3. 回溯时 “Resetting the crawler and Going to state index” → “index has changed to: state1” → “index no path from state1” → “state unreachable: Removing from candidate actions index”（Crawler.java 第 344、404–411 行）。
    - index 剩下的 63 个候选全部被丢弃，爬取结束。即回溯靠“重载起始 URL 后 DOM 等于 index”，而 dashboard 重载后的 DOM 被判成了另一个状态。
- 复用检验（`scripts/xpath_reuse_check.js`，Playwright 1.63 加 Chrome 158，1360×1020，带 cookie）：把 Crawljax 记录的大写 XPath 直接写成 `xpath=/HTML[1]/BODY[1]/…` 给 Playwright：
  - dashboard 上的 “All” 链接、“Dashboard” 菜单都能定位到（count=1）；
  - 点击记录里第 2 个菜单项的 XPath 后，URL 变成 `#/documentation/index`；
  - 登录按钮的 XPath 在 dashboard 上 count=0：位置式 XPath 只在它被记录时的那个状态里有效。

### 2c. 横向事实（只汇总 2a、2b 的实测结果）

- **只有两个配置拿到 51/55、49/49、5/5：**
  - Scrapy + scrapy-playwright，用 keep_fragments 指纹，19.4 秒；
  - Browsertrix，`--scopeType page-spa`，805 秒。
  - 两者 missed 的 4 个都是页面上没有链接指向的路由：/login、/auth-redirect、/404、/401。两者都只是“跟 `<a href="#/…">`”，没有点击探索。
- **10 个实跑工具在默认配置下全部 ≤1/55。** 原因按源码分三类：
  - 去掉 URL 片段：Crawl4AI、Scrapy、Scrapling、hccrawler、spider-rs、Browsertrix prefix；
  - 输出只到 HTTP 请求级：ZAP AJAX Spider、rad；
  - 卡死或出 bug：OpenCrawler。
- **点击式状态探索器**（ZAP AJAX Spider 内置的 Crawljax、独立 Crawljax 5.2.3）在本靶 0–1/55。Crawljax 的两个变体分别败在移动布局（侧栏隐藏）和回溯（dashboard 重载后 DOM 判为新状态，index 候选全部丢弃）。
- **登录方式实测：**
  - 有效：浏览器侧 cookie，包括 Playwright storage_state / cookies 参数、Puppeteer cookies、Chrome profile（带 expires）、WebDriver addCookie（须先打开同源的非 SPA 页）；
  - 无效：只设 Cookie 请求头（Scrapy `cookies=`、rad `domain_headers`）。靶子读的是 document.cookie。

---

## 3. 表示与复用

“表示”指工具记录元素和路径时用的数据形式；“能直接复用的下游”指不经过 LLM 重新定位，就能把这份记录直接喂给哪类 agent 执行。

**判断复用时用到的下游事实（都有来源）：**

- **Playwright MCP（playwright-core 1.63.0 内置版本）的 `browser_click` 等工具，`target` 参数接受两种值：**
  - 快照里的 ref（`e12`）：通过 `aria-ref=` 解析；ref 不在当前快照里就报 “Ref … not found in the current page snapshot. Try capturing new snapshot.”；
  - “a unique element selector”：任何不匹配 `^(f\d+)?e\d+$` 的字符串都走 `locatorOrSelectorAsSelector("javascript", …)`，所以 CSS、`xpath=…`、`page.getByRole(…)` 这类 locator 字符串都能直接用。
  - 来源：`/opt/node-tools/node_modules/playwright-core/lib/coreBundle.js` 第 64332–64340 行（elementSchema / elementTargetDescription）、第 65019–65045 行（targetLocators）。
  - 结论：**ref 只在当次快照内有效，不能当知识库存；选择器可以。**
- **BrowserGym 的 bid**：由页面内计数器 `window.browsergym_elem_counter++` 现场分配（browsergym-core 0.14.3 `core/javascript/frame_mark_elements.js` 第 30–31、130–138 行）。页面重新加载就会重新编号。
- **C 组已核实：**
  - Stagehand observe 把模型选的 elementId 换成 `xpath=…` 选择器（03-browser-frameworks/table.md，observeService.ts 第 151 行）；
  - agent-browser 也接受 CSS 选择器；
  - chrome-devtools-mcp 用 uid；
  - page-agent、UI-TARS 的 dom 模式用索引；
  - Midscene 用坐标。
- **B 组已核实：** Claude in Chrome / Claude Code 用 `ref_N` 或坐标；GitHub Copilot 用 Playwright MCP 的 ref（也可用选择器）（02-agent-browser-layers/table.md）。
- **基线：** AX 树和 aria snapshot 看不到 Element UI 下拉选项（0/13）。所以用 role+name 表示的知识，对这类元素先天缺失。

### 3a. 各候选记录的表示（含未实跑的）

| 项目 | 记录的元素 / 路径表示 | 源码位置 | 能直接复用的下游（依据） |
|---|---|---|---|
| Firecrawl | **URL 列表 + 页面内容**。<br>crawl 的每个 Document 带 `metadata.sourceURL`。<br>`#/x` 形式（片段里含 `/`）在 `no_sections` 下保留，纯 `#section` 去掉。<br>不记录元素。 | apps/api/src/lib/entities.ts 第 74 行；native/crates/firecrawl-core/src/crawler.rs 第 202–214 行 | 任何能 `goto(url)` 的 agent（如 Playwright MCP `browser_navigate`）。<br>只能复用“去哪个页面”，不能复用“点什么”。 |
| Scrapling | **URL 列表**。<br>`Response.url`；`LinkExtractor.extract()` 返回 `List[str]`。<br>不记录元素。 | scrapling/spiders/links.py 第 226 行（0.5.2） | 同上（URL → navigate）。默认去片段，hash 路由会塌成 1 个 URL。 |
| Crawl4AI | **URL 列表**：<br>`CrawlResult.url` / `redirected_url`；<br>`links.internal[]` 是 `{href, text, title, base_domain}`。<br>不记录元素。 | crawl4ai/models.py 第 132、143、161 行；content_scraping_strategy.py 第 287–300 行 | 同上。但 href 已被去片段（utils.py 第 2307–2317 行），hash 路由这里不可用。 |
| Scrapy + scrapy-playwright | **URL 列表**。<br>`Link(url, text, fragment, nofollow)`，item 里存的是 `response.url`。<br>不记录元素。 | scrapy/link.py 第 29 行；scrapy_playwright/handler.py 第 580 行 | 同上（URL → navigate）。 |
| Maxun（未实跑） | **URL 列表 + 页面内容**。<br>crawl 结果是 `{metadata{url, sourceURL}, html, text, links[]}`。<br>去重用 `normalizeUrl`，它会 `replace(/#.*$/, '')`。 | maxun-core/src/interpret.ts 第 1361–1363 行（normalizeUrl）、第 1440–1452 行（结果）、第 1632–1640 行（按去片段后的 URL 去重） | 同上。从源码看，hash 路由会塌成 1 个（按代码推断，**未实跑**）。 |
| ZAP AJAX Spider | **HTTP 消息列表**（method、URL、状态码；`fullResults.inScope[]`）。<br>Crawljax 内部的 xpath 事件不对外输出。 | zap-extensions spiderAjax SpiderThread.java 第 436–524 行 | HTTP 层工具（ZAP 主动扫描、重放）。<br>没有路由，也没有元素，浏览器 agent 无法复用。 |
| headless-chrome-crawler | **URL 列表**：`onSuccess` 结果里有 `options.url`、`response.url`、`links: string[]`、`depth`、`previousUrl`。<br>链接解析时以 `#` 开头的直接丢弃，其余也会去片段。 | lib/crawler.js 第 63–73 行；lib/helper.js 第 72–80 行 | URL → navigate。hash 路由不可用。 |
| spider-rs | **URL 集合**（`HashSet`），无条件 `set_fragment(None)`。 | spider/src/website.rs 第 2981 行；utils/abs.rs 第 111、141 行 | URL → navigate。hash 路由不可用。 |
| Wapiti（未实跑） | **HTTP 请求对象**：mitmproxy flow 转成 wapiti `Request`（method、url、post 参数）。 | wapitiCore/net/intercepting_explorer.py 第 82–121 行 | HTTP 层扫描器。浏览器 agent 无法复用。 |
| rad | **HTTP 请求**：JSON 每条是 `Method`、`URL`、`Header`、`Body`（实测输出）。 | 闭源，以实测输出为准 | HTTP 层（xray 等被动扫描器）。浏览器 agent 无法复用。 |
| Browsertrix | **URL 列表 + WARC**。<br>pages.jsonl 每行 `{id, url, title, loadState, …}`；完整响应存进 WARC。<br>不记录元素。 | src/crawler.ts 第 3111–3124 行 | URL → navigate（page-spa 下保留 `#/` 路由，实测 49/49）。<br>WARC → replayweb.page 回放。 |
| Brozzler（未实跑） | **URL**：`browse_page` 返回 `final_page_url`、`outlinks`；另存 WARC。 | brozzler/browser.py 第 582–587 行 | URL → navigate。 |
| Crawljax | **状态图**：<br>节点 `StateVertex(id, name, url, dom, strippedDom)`；<br>边 `Eventable(eventType, Identification(how, value), element, source, target)`，`how` 取 xpath / name / id / tag / text / partialText / cssSelector 等。<br>默认点击元素用 **XPath** 识别。 | core/.../state/StateVertexImpl.java 第 34–39 行；Eventable.java 第 30–35 行；Identification.java 第 82–98、131–133 行 | **WebDriver / Selenium**：Crawljax 本身就用 `By.xpath` 回放。<br>**Playwright / Playwright MCP**：`target` 接受非 ref 选择器字符串，可写成 `xpath=…`（见上方下游事实）。<br>本组实测：Playwright 1.63 把 Crawljax 记录的大写 XPath 当 `xpath=` 选择器直接定位并点击，跳到了 `#/documentation/index`。<br>但位置式 XPath 依赖状态：登录页上记录的按钮 XPath 在 dashboard 上 count=0（§2b Crawljax）。 |
| Black Widow（未实跑） | **事件 + XPath**：<br>`Event(function_id, event, id, tag, addr, event_class)`，`addr = getXPath(elem)`；<br>`CrawlEdge` 连接图节点。 | Classes.py 第 379–386、1533–1536 行；js/lib.js 第 229–254、272–290 行 | XPath → WebDriver / Playwright 的 `xpath=` 选择器。 |
| OpenCrawler | **端点列表**：`Endpoint{url, method, source, depth, parameters, headers, discovered_from, status_code, …}`。<br>`isHashRoute` 的 URL 一律走浏览器。<br>不记录元素。 | internal/output/result.go 第 33–45 行；pkg/crawler/crawler.go 第 494–495、1591–1602 行 | URL → navigate；HTTP 层扫描器。 |
| qualstate（未实跑） | **未核实** | — | 未核实 |
| archiveweb.page（未实跑） | WARC（按产品定位推断，**未核实**） | — | 未核实 |
| Playwright planner | **自然语言测试计划**：`planner_save_plan` 的 schema 里每个 step 是 `{perform: string, expect: string[]}`；最终存成 markdown。<br>探索时临时用 ref，计划里不保存 ref。 | lib/mcp/test/plannerTools.js 第 58–70、92–97 行（playwright 1.63.0） | 只有 **LLM agent** 能用（Playwright generator agent 读计划再生成代码）。<br>非 LLM 执行器无法直接执行自然语言步骤。 |
| ScrapeGraphAI DepthSearchGraph | **URL + 文档**：`Document(page_content, metadata={"source": url})`，带 depth。 | nodes/fetch_node_level_k.py 第 141 行附近；graphs/depth_search_graph.py 第 84–119 行 | URL → navigate；文档 → RAG。 |
| SkillWeaver | **可执行的 Playwright Python 函数**，例如 `async def …(page): await page.get_by_role("link", name=…).click()`。<br>观察用 AX 树。 | skillnet/cms/cms_kb_post_code.py 第 1–20 行；environment/a11y.py 第 190–200、347 行 | **Playwright Python 运行时**可直接 `await skill(page)`。<br>Playwright MCP 的 target 解析的是 JS 语法 locator（`locatorOrSelectorAsSelector("javascript", …)`），Python 的 `get_by_role` 写法要先转写。<br>role+name 对 Element UI 下拉选项先天缺失（基线 0/13）。 |
| Explorbot | **CodeceptJS 代码块**，存在 `experience/<stateHash>.md`。<br>click 的 locator 依次尝试 ARIA JSON、文本、CSS、XPath。<br>探索时的 `clickRef("e14")` 是临时 ref，step-analyzer 不把 `I.clickXY` 和动态 id 写进经验。 | experience-tracker.ts 第 25–34、161–190 行；tools.ts 第 62–73、500–520 行；step-analyzer.ts 第 41–49 行 | **CodeceptJS（Playwright helper）**可直接执行。<br>其中的 CSS / XPath 可直接给 Playwright MCP 当 selector。 |
| YuraScanner | **XPath**（任务执行时定位元素）+ CSS 枚举的可点击元素（带事件监听器）。 | tasks-module.js 第 59–68 行；page-wrapper.js 第 148–157 行；black-widow-scripts/lib.js 第 239–261 行 | XPath → Puppeteer / Playwright 的 `xpath=`。 |
| WALT | **工具 JSON**：steps 里有 `cssSelector`、`xpath`、`elementTag`、`elementHash`，类型有 Click / Input / Select / KeyPress。<br>exploration_result.json 用自然语言描述元素。 | walt/.../schema/views.py 第 16–19、73–100 行；示例 walt-tools/shopping_admin/search_customers/search_customers.tool.json | **WALT 自带回放**（Playwright）。<br>其中的 CSS 和 `xpath=` 可直接给 Playwright MCP 当 selector。 |
| NNetNav | **轨迹**：动作是 `click [id]`，id 是当次观察里 AX 树节点的编号。 | prompts p_direct_id_actree_2s.py 第 14 行；src/run_nnetnav.py 第 188 行 | 只能用作训练数据或示例。<br>id 和 BrowserGym bid 一样每次加载都重新编号（frame_mark_elements.js 第 130–138 行），不能直接重放。 |
| ai-web-explorer | **状态机**：`WebState{title, urls, description, actions, transitions}`。<br>`Action` 里有 `function_calls`，执行时用 `page.locator(selector)`。 | webstate.py 第 10–75 行；executor.py 第 145–160 行 | Playwright `page.locator`；同样的 selector 字符串可给 Playwright MCP。 |
| Go-Browse | **图**：节点是 URL；轨迹里的动作是 BrowserGym bid，如 `click('12')`。 | webexp/explore/core/graph.py 第 20、52 行；node.py 第 33–49 行；solver_prompt_builder.py 第 173 行 | URL → navigate 可复用；bid 不能跨加载复用。 |
| AutoE2E | **未核实**（没 clone 到代码） | — | 未核实 |

### 3b. 归纳（只基于上表的源码事实）

- 只记录 **URL** 的有：Firecrawl、Scrapling、Crawl4AI、Scrapy、Maxun、hccrawler、spider-rs、Browsertrix、Brozzler、OpenCrawler、ScrapeGraphAI、Go-Browse 节点。
  - 下游复用只到“导航到路由”这一层；页面内的交互（下拉、tab、弹窗）没有记录。
  - 在 hash 路由站上，只有保留片段的配置能产出可用列表：Scrapy 的 keep_fragments 指纹、Browsertrix 的 page-spa、Firecrawl 的 no_sections 规则、OpenCrawler 的 isHashRoute。
- 只记录 **HTTP 请求** 的有：ZAP AJAX Spider、rad、Wapiti。这些只对 HTTP 层扫描器有用，浏览器 agent 无法复用；本靶上路由命中 0/55。
- 记录 **可持久的元素选择器**（XPath / CSS）的有：Crawljax、Black Widow、YuraScanner、WALT、Explorbot、ai-web-explorer。
  - 这类表示能直接交给 WebDriver、Playwright 或 Playwright MCP（`target` 接受选择器字符串）执行，无需 LLM 重新定位。
- 记录 **可执行代码** 的有：SkillWeaver（Playwright Python）和 Explorbot（CodeceptJS）。能在各自运行时直接执行。
- 记录 **临时 ID**（ref、bid、AX id）的有：NNetNav、Go-Browse 的动作、Explorbot 探索时的 ref。
  - 这些 ID 只在当次快照内有效：Playwright MCP 对过期 ref 会报 “not found in the current page snapshot”，BrowserGym bid 页面重载后重编号。所以都不能当知识库存。
- 记录 **自然语言** 的有：Playwright planner 计划、WALT 的 exploration_result、Explorbot 的经验文字。只有 LLM 下游能用。
