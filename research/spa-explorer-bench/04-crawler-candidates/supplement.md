# D 组补测（Firecrawl / Wapiti / Brozzler / Maxun）

- 日期：2026-12-04。靶子 `http://127.0.0.1:9530/vue-element-admin/`，打分 `python3 ~/bench/score.py urls.txt ~/bench/gt.json`（原样）。
- 文件都在 `supplement/`：`<工具>[_变体].urls.txt`、`.score.json`，原始输出（`firecrawl_*.raw.json`、`maxun.run.json`、`brozzler.pages.json`、`wapiti.log`、`brozzler.worker.log`），脚本在 `supplement/scripts/`（原件在 `~/bench/scripts/D2/`），大日志在 `~/bench/runs/D2/`。
- 会话中途工作进程重启过：Firecrawl 的 api 构建（`pnpm install`）已跑完，其余服务重启后重新起；重启前未跑完的运行均作废，下面都是重启后的重跑结果。
- 同一时刻只跑 1 个浏览器类爬虫；各工具串行。
- **共同结论：4 个工具这次都没带上登录态，全部停在 `#/login?redirect=%2Fdashboard`。** 分数只反映“种子页 + 登录页”，不反映它们的链接发现能力。原因见各节。

## 总表

| 工具 | 安装 | 耗时 | 退出 / 自行结束 | 全部 | 菜单 | 嵌套 | missed |
|---|---|---|---|---|---|---|---|
| Firecrawl（dcff969）默认 | docker 跑 redis/rabbitmq/nuq-postgres，api 与 playwright-service 本地 node | 5.2 秒（crawl 任务 completed） | 任务自行结束 | 2/55 | 1/49 | 0/5 | 53 个（含 /login 以外的全部） |
| Firecrawl 变体 B（crawlEntireDomain、maxDiscoveryDepth=5、limit=100、waitFor=3000） | 同上 | 20.3 秒 | 自行结束 | 2/55 | 1/49 | 0/5 | 同上 |
| Wapiti 3.3.5 `--headless hidden` | pip 装源码，Firefox 161.0.1（Mozilla 官方 tar.xz） | 11 秒 | 退出码 0，自行结束，但浏览器没起来 | 0/55 | 0/49 | 0/5 | 全部 55 个 |
| Brozzler（65d433f）+ RethinkDB 2.4.4 + warcprox 2.13.1 | RethinkDB 来自官方 apt 源，brozzler 源码 pip 装 | 单页 brozzle 约 18 秒；worker 不会自行退出，被 `timeout 240` 杀（退出码 124） | 否 | 1/55 | 1/49 | 0/5 | 54 个 |
| Maxun（getmaxun/*:latest 镜像） | docker 官方镜像，host 网络 | 29 秒（run 的 startedAt→finishedAt） | run 自行结束，status=success | 1/55 | 0/49 | 0/5 | 54 个 |

注意：分数里的 1 或 2 都来自种子页 `#/dashboard`（Firecrawl 的 sourceURL、Brozzler 的 hashtag）或登录页，不是探索出来的。Maxun 的 1/55 是 `/login`（隐藏路由）。

## 1. Firecrawl

- Docker：`dockerd`（后台 nohup）直接起来了，`docker run hello-world` 成功，镜像从 Docker Hub 拉取正常。重启后需再起一次 dockerd。
- 没用官方 compose 整体构建。原因：api 镜像要在容器里下 Rust、Go、FoundationDB 的 deb 等，且 playwright-service 的 Dockerfile 里有 `playwright install chromium`（任务禁止）。改为：
  - redis（`redis:alpine`）、rabbitmq（`rabbitmq:3-management`）、nuq-postgres 用 docker `--network host`；nuq-postgres 按官方 `apps/nuq-postgres/Dockerfile` 构建，只改了 apt 走代理和 CA（`scripts/Dockerfile.nuq`，加 `Acquire::https::CaInfo` / `Proxy`）；
  - api：`cd apps/api && pnpm install --frozen-lockfile && pnpm run build`。第一次 `foundationdb` 的 gyp 报 `foundationdb/fdb_c.h: No such file`，装上官方 `foundationdb-clients_7.3.63-1_amd64.deb`（sha256 与 Dockerfile 里的一致）后通过，Rust native 一并编译；
  - playwright-service：`pnpm install && pnpm run build`，`PLAYWRIGHT_BROWSERS_PATH=~/bench/pwlinks`，新建符号链接 `chromium-1254`、`chromium_headless_shell-1254` 指向 1243（playwright 1.65 要的 revision），没运行 playwright install；`ALLOW_LOCAL_WEBHOOKS=TRUE`（否则 SSRF 防护拦 127.0.0.1，api.ts 第 29–62 行）。
- api 启动：`node dist/src/harness.js --start-docker`，环境变量照 compose（REDIS_URL、POSTGRES_HOST=127.0.0.1、NUQ_RABBITMQ_URL、PLAYWRIGHT_MICROSERVICE_URL=http://127.0.0.1:3000/scrape、ENV=local 等）。
- 运行：`scripts/fc_crawl.py`，POST `/v2/crawl`，轮询 `/v2/crawl/<id>`。
  - 默认：`{"url": ".../#/dashboard", "scrapeOptions": {"formats":["links"], "headers":{"Cookie":"Admin-Token=admin-token"}}}`；
  - 变体 B：加 `crawlEntireDomain:true, maxDiscoveryDepth:5, limit:100`，`waitFor:3000`，formats 加 rawHtml。
- 登录失败的原因：v2 crawl 只能传 HTTP 头（`scrapeOptions.headers`），playwright-service 只把它当请求头发，SPA 读的是 `document.cookie`；`actions` 需要 fire-engine，自托管没有。结果 `metadata.url` 是 `#/login?redirect=%2Fdashboard`，`links` 为空，crawl 只有 1 页。
- 与 hash / SPA 相关的官方参数：没有对应的请求参数。源码里 `normalizeURL`（`apps/api/src/lib/crawl-redis.ts` 第 667–681 行）有 “allow hash-based routes”：片段以 `#/` 或 `#!/` 开头且长度大于 2 时保留，否则清空。所以默认就保留 hash 路由，变体 B 只是换了发现范围和等待时间，结果相同。
- URL 抽取字段：`data[].metadata.sourceURL`、`data[].metadata.url`、`data[].links[]`（`scripts/fc_urls.py`）。
- 记录元素和路径的表示：页面级文档 `{markdown/links/rawHtml, metadata{url, sourceURL, statusCode...}}`，没有元素级定位，路径就是 URL 字符串（crawl-redis.ts 里 `crawl:<id>:jobs_qualified` 等 Redis 集合）。

## 2. Wapiti

- 安装：`uv venv ~/bench/venvs/wapiti` 后 `uv pip install ~/bench/src/wapiti/repo`（wapiti3 3.3.5，playwright 1.5x Python 包）；Firefox：`https://download.mozilla.org/?product=firefox-latest&os=linux64&lang=en-US` 下载的 Mozilla 官方 tar.xz（Firefox 161.0.1），解压到 `~/bench/src/wapiti-D2-ff/`。
- 它不用 geckodriver：`wapitiCore/net/intercepting_explorer.py` 第 636 行 `p.firefox.launch(...)`，是 Playwright 的 Firefox。浏览器要 `PLAYWRIGHT_BROWSERS_PATH/firefox-1572/firefox/firefox`，我把官方 Firefox 链接到这个位置。
- 运行：`PLAYWRIGHT_BROWSERS_PATH=~/bench/pwlinks-wapiti wapiti -u "http://127.0.0.1:9530/vue-element-admin/#/dashboard" --scope folder --headless hidden -C "Admin-Token=admin-token" -m "" --flush-session --store-session … -f json -o … --max-scan-time 300 --no-bugreport -v 2`。
- 结果：11 秒退出码 0，日志 “Headless browser stopped prematurely due to exception: playwright._impl.channel_owner.Error”。单独用同样环境调 `p.firefox.launch(headless=True)`，Firefox 进程 `exitCode=0` 直接退出：Playwright 需要带 Juggler 管道的补丁版 Firefox，官方 Firefox 不支持。要得到补丁版只能 `playwright install firefox`，任务禁止，所以停在这里。
- 打分用的 URL：从 `wapiti_sess/*.db` 的 `paths` 表取（2 行，都是 `http://127.0.0.1:9530/vue-element-admin/`，即普通爬虫只看了入口页），0/55。
- 表示：`Request` 对象（URL + 方法 + 参数），无头浏览器通过 mitmproxy 拦截生成；`to_explore` 是 deque（intercepting_explorer.py 第 631–660 行附近），见源码注释 “URLs with anchors that the proxy can't catch”。

## 3. Brozzler

- RethinkDB：Ubuntu 24.04 自带 apt 没有；加官方源 `deb [signed-by=/usr/share/keyrings/rethinkdb.gpg] https://download.rethinkdb.com/repository/ubuntu-noble noble main`（公钥 `https://download.rethinkdb.com/repository/raw/pubkey.gpg`），`apt-get install rethinkdb` 得到 2.4.4。
- Brozzler：`uv pip install "~/bench/src/brozzler/repo[rethinkdb]"`，另装 `warcprox`。`brozzler-easy` 要 pywb，缺失时自己的 `logger.critical` 还有格式化 bug（easy.py 第 50 行附近 TypeError），所以不用 easy，手动起 warcprox + worker。
- 步骤和遇到的问题：
  1. `brozzler-worker` 直接报 “unable to parse browser version”：`chrome.py` 第 51 行正则只认 `Chromium N` / `Google Chrome N`，Chrome for Testing 输出 `Google Chrome for Testing 158…`。写包装脚本 `scripts/chrome-brozzler.sh`：`--version` 时输出 `Google Chrome 158.0.8127.88`，其余加 `--no-sandbox --proxy-bypass-list=<-loopback>` 后转给 Chrome 158；
  2. warcprox 拒绝回环地址（`warcproxy.py` 第 53、203 行 `allow_localhost=False`，没有命令行开关），首轮 worker 4 分钟全是 502、`Chrome Error page`。写 `scripts/warcprox_allowlocal.py`（把类属性改成 True 再调官方 `main()`）；
  3. RethinkDB 默认占 8080 的管理端口，之后与 Maxun 的 8080 冲突，已在 Maxun 前停掉。
- 运行：`warcprox -p 8000 …`（用上面的包装脚本），`brozzler-new-job scripts/job3.yml`（`seeds: [http://127.0.0.1:9530/vue-element-admin/#/dashboard]`，time_limit 600），`brozzler-worker -e scripts/chrome-brozzler.sh --proxy 127.0.0.1:8000 -n 1 -v`，`timeout 240`。worker 是常驻服务，任务做完后一直打 “nothing to claim”，不会自行退出（退出码 124）。
- 结果：只有 1 个 page（`brozzle_count=1`），`outlinks` 抽取后没有新链接，因为页面是登录页。brozzler 没有设置 Cookie 的任务选项（`brozzle-page` 只有 `--username/--password`，用于自带的站点行为）。
- URL 抽取字段：`brozzler-list-pages --job spa-bench3` 的 `url` 加 `hashtags[]`（`url + hashtag` 才是 `#/dashboard`）；1/55。
- 表示：Page 记录（rethinkdb 表 `pages`）。**brozzler 把 URL 片段单独存成 `hashtags`**：`brozzler/model.py` 第 134–152 行 `new_seed_page` 用 `urlcanon.canon.remove_fragment` 去掉 URL 里的 fragment，把 `#…` 放进 `page.hashtags`；`browser.py` 第 660–661 行 `visit_hashtags` 在页面里逐个跳转到 hashtag（`--skip-visit-hashtags` 可关）。这是本次看到的、唯一把 hash 路由作为一等概念的爬虫，但它只访问同一页面带过来的 hashtag，不会根据 SPA 自己生成的菜单链接再拓展。

## 4. Maxun

- Docker 可用，所以实测。用官方镜像 `getmaxun/maxun-backend`、`maxun-browser`（含其自带浏览器，我没有运行 playwright install），`pgsty/silo`；compose 里的 `postgres:18` 拉取时被 Docker Hub 限流 429，改用 `postgres:17`。没起 frontend，直接调 REST。全部 `--network host`（浏览器容器要访问宿主的 127.0.0.1:9530），`.env` 里的口令随机生成，未打印。
- `ALLOW_PRIVATE_NAVIGATION_URLS=true`（`server/src/utils/navigation-guard.ts` 第 16–19 行）放行回环地址，否则创建 robot 时就被拒。
- 流程：`POST /auth/register`、`/auth/login`（cookie）→ `POST /storage/recordings/crawl`（`storage.ts` 第 1950 行）建 crawl robot，`crawlConfig={mode:"domain",limit:100,maxDepth:5,includePaths:[],excludePaths:[],useSitemap:false,followLinks:true,respectRobots:false}`（这个没有默认值，是我按 interpret.ts 第 1149–1157 行的类型填的）→ `POST /auth/generate-api-key` → `POST /api/robots/<id>/runs`（`record.ts` 第 1556 行）。
- 结果：29 秒 success，`crawlData["Crawl Results"]` 只有 1 条，`metadata.url=#/login?redirect=%2Fdashboard`。crawl 配置里没有 cookie / header / 登录选项，所以和 Firecrawl 一样没登录。
- URL 抽取字段：`runs.items[0].data.crawlData["Crawl Results"][].metadata.url`。
- 表示与 hash：BFS 队列元素 `{url, depth}`（`maxun-core/src/interpret.ts` 第 1586–1595 行）；链接只从 `document.querySelectorAll('a')` 的 `anchor.href` 取（第 1370–1380 行）；去重用 `normalizeUrl = url.replace(/#.*$/, '')`（第 1361–1363 行），**即使登录了，所有 `#/xxx` 也会被当成同一个 URL 去重掉**，配置里没有保留 hash 的选项。

## 未完成与后续建议

- 四个工具都缺“登录态注入”这一步，需要在能设置 `document.cookie` 的层面解决（例如给靶子加一个只读的免登录开关，或用能预置 storage_state 的工具）。本次未做，因为任务要求靶子保持原样。
- Wapiti 在不运行 `playwright install firefox` 的前提下无法启动无头模式。

## 5. 带登录态重跑（Firecrawl、Brozzler）

靶子用 js-cookie 读 `document.cookie`，必须让浏览器自己带上 `Admin-Token=admin-token`。Wapiti、Maxun 本轮不再跑。文件：`supplement/firecrawl_login_*`、`supplement/brozzler_login*`，脚本在 `supplement/scripts/`。登录是否生效都看输出里有没有非登录页的路由。

| 工具 / 配置 | 登录方式 | 改源码 | 耗时 | 自行结束 | 全部 | 菜单 | 嵌套 | missed |
|---|---|---|---|---|---|---|---|---|
| Firecrawl A：默认（只有 `formats:["links"]` 和 Cookie 头） | `scrapeOptions.headers.Cookie`，URL 主机名换成 `spa.example.com` | 否 | 10.1 秒 | 是 | 1/55 | 1/49 | 0/5 | 54 个 |
| Firecrawl B：`crawlEntireDomain:true, maxDiscoveryDepth:5, limit:100` | 同上 | 否 | 15.1 秒 | 是 | 1/55 | 1/49 | 0/5 | 54 个 |
| **Firecrawl C：B 再加 `scrapeOptions.waitFor:3000`** | 同上 | 否 | 60.2 秒（70 页） | 是 | **51/55** | **49/49** | **5/5** | /login、/auth-redirect、/404、/401 |
| Brozzler 官方表单登录（seed 加 `username: admin`、`password: "111111"`） | 官方 `try-login.js.j2` | 否 | 240 秒被杀（退出码 124） | 否 | 未改变（页面仍是单页，`0 new links`） | | | 同第 3 节 |
| **Brozzler 用 site 的 `cookie_db`** | 在 RethinkDB 的 site 记录里写入 Chrome 的 Cookies sqlite | 否（改的是数据，不是源码） | 首页 brozzle 约 21 秒；worker 240 秒被杀（退出码 124） | 否 | 49/55 | 49/49 | 5/5 | /login、/auth-redirect、/404、/401、/example/edit/:id、/pdf/download |

### Firecrawl

- 官方 API 里没有 cookies 参数。`actions`（executeJavascript、click）在 `scrapeURL/index.ts` 第 298–299 行会加 `actions` 标志，自托管只有 playwright 和 fetch 引擎，我没有继续试。
- 官方参数能做到：`scrapeOptions.headers.Cookie`。上一轮失败原因找到了：`apps/playwright-service-ts/api.ts` 第 426–480 行把 Cookie 头拆开 `context.addCookies`，域名取“主机名的最后两段”（第 450 行 `labels.slice(-2).join('.')`）。对 `127.0.0.1` 得到 `.0.1`，cookie 根本没落到靶子上；上一轮的失败是这个，不是“头不进 `document.cookie`”。
- 做法：`/etc/hosts` 加 `127.0.0.1 spa.example.com`，请求 URL 用 `http://spa.example.com:9530/vue-element-admin/#/dashboard`（域名取 `.example.com`，cookie 生效；直接用 `localhost` 会被 API 校验拒绝：“URL must have a valid top-level domain or be an IP address”）。分数按路由算，主机名不同不影响。
- 登录生效的证据：C 的 70 个页面里 0 个是登录页，`links` 含全部侧栏 hash 路由；单页 scrape 时 `metadata.url` 保持 `#/dashboard`。
- 为什么 A、B 没发现链接：不加 `waitFor` 时 `links` 为空（页面抓得太早，菜单还没渲染）；加 `waitFor:3000` 才出现 51 个链接。结论：Firecrawl 保留 `#/` hash 路由（`crawl-redis.ts` 第 667–681 行）是对的，但必须配 `waitFor`。
- URL 抽取字段同前：`data[].metadata.sourceURL`、`data[].metadata.url`、`data[].links[]`。C 只看 `metadata.url` 访问到的页面也是 51/55（`firecrawl_login_LC_visited.*`），所以这 51 个是真正被抓取的页面，不只是提取到的链接。
- 栈的启动脚本：`scripts/fc_up.sh`（重启后重起 redis、rabbitmq、nuq-postgres 容器和本地 api、playwright-service）。没有改 Firecrawl 或 playwright-service 的源码。

### Brozzler

- 官方登录支持有两条：
  1. seed 的 `username`/`password`（`job_schema.yaml` 第 92–96 行）。`browser.py` 第 616 行调用 `try_login`，用 `js-templates/try-login.js.j2`：只处理 `form.method == 'post'`、且恰有一个文本框和一个密码框的 `<form>`，再 `requestSubmit()`。靶子的登录表单没有 method 属性（默认 get），模板直接跳过，日志有 `trying to login` 约 30 秒后超时，结果 `0 new links`，登录没生效；
  2. site 的 `cookie_db`（`worker.py` 第 554 行读 `site.get("cookie_db")`，`chrome.py` 第 102–112 行把它写到 Chrome 用户目录的 `Default/Cookies`）。没有命令行或 job 的 yaml 入口，只能直接写 RethinkDB 的 site 记录。
- 做法：`scripts/mkcookies.js` 用 Playwright 的持久化上下文（Chrome 158）写入 `Admin-Token`（`expires` 30 天），产出 `Default/Cookies`（Chrome 自己写的 sqlite，值是加密的，同一台机器同一密钥能解）；`scripts/set_cookie_db.py` 把文件作为 `r.binary` 写入 job `spa-bench5` 的 site；再用同样的 worker 命令跑。
- 登录生效的证据：`brozzler-list-pages` 里这个 page 的 `hashtags` 有 50 个，覆盖整个侧栏（含 `#/nested/...`、`#/error/404`）；未登录时只有 `#/dashboard`。
- **如何计分要说明**：49/55 是“页面 URL + 该页面抽取出的所有 `hashtags`”。brozzler 只把这些 hashtag 记在同一个 page 上，没有为每个 hashtag 建新 page（`brozzle_count=1`，日志里只对 `#/dashboard` 做了 `navigating to hashtag`，`0 new links added, 6 links rejected`）。所以这是“发现”，不是“逐个访问”。
- worker 跑满 240 秒不退出（`nothing to claim`，退出码 124），记为不能自行结束。
- 表示：Page 记录加 `hashtags` 数组；`url` 去掉了 fragment（`model.py` 第 134–152 行）。
- 本节没有改 Brozzler 源码，沿用第 3 节的两个辅助（Chrome 版本包装脚本、warcprox 放行回环）。RethinkDB 的 8080 和 Maxun 不会再同时运行。
