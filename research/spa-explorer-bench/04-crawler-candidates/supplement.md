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
