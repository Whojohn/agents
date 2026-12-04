# 01 katana / crawlergo 实测（说明书第 3 步）

- 运行时间：2026-12-04 03:11–03:33 UTC。靶子 http://127.0.0.1:9530/vue-element-admin/ （gh-pages 提交 9b5959ee，2020-09-07），标准答案和打分脚本是 `~/bench/gt.json` 和 `~/bench/score.py`（与说明书原文一致）。
- 版本：katana v1.9.0（Go module proxy 的 `.info` 显示：commit 886ef331c50a312f4494e4835aa5acf3614986c4，tag 时间 2026-12-02T11:55:34Z；用 go1.27.4 构建）；crawlergo v0.4.4（commit f96cbf1ddf3205f51b3ecbe778c1d3a19863b32c，2022-12-06）。浏览器统一用 `/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`（158.0.8127.88）。
- 下文的源码行号：katana 指 `~/bench/src/katana`（v1.9.0 模块原样拷贝），crawlergo 指 `~/bench/src/crawlergo`（v0.4.4 模块原样拷贝），rod 指 `~/go/pkg/mod/github.com/projectdiscovery/rod@v0.117.0`。
- 本组同时只跑一个浏览器爬虫。但 03:25–03:26 用 `ps` 看到别人的 Playwright 浏览器（`pw-udd-*` 用户目录，不是本组的），所以耗时可能受另一组影响。
- 每次运行的命令、耗时和退出码（`meta.txt`）、URL 列表（`urls.txt`）、打分结果（`score.json`）、去掉 ANSI 颜色码的 stderr，都在 `runs/<配置>/`。安装日志和 `-h` 输出在 `install/`，脚本在 `scripts/`（与 `~/bench/scripts/A/` 相同）。

## 汇总表

正式配置是 A、A2（A 的补充起始 URL）、B、C、D、E。带“变体”或“诊断”字样的行单独列出，不算正式成绩。

| 工具/配置 | 底层 | 安装方式 | 命令（省略 `-duc -nc -jsonl -o out.jsonl`，全文见 `runs/*/cmd.txt`） | 耗时 | 能否自行结束 | 全部 / 菜单 / 嵌套 | missed |
|---|---|---|---|---|---|---|---|
| katana A `-interactive`，从 `#/dashboard` 开始 | projectdiscovery/rod v0.117.0（CDP）+ Chrome 158 | `go install …@latest`（第 1 种方式） | `katana -u ".../#/dashboard" -interactive -sc -scp $CH -nos -H "Cookie: Admin-Token=admin-token" -ct 20m` | 90.7 s | 能，退出码 0；原因是连续失败 10 次（还剩 618 个动作没做），不是队列跑空 | 0/55 / 0/49 / 0/5 | 全部 55 个 |
| katana A2 `-interactive`，从根 URL 开始 | 同上 | 同上 | 同 A，起始 URL 换成 `.../vue-element-admin/` | 90.8 s | 能，退出码 0；连续失败 10 次（还剩 841 个） | 0/55 / 0/49 / 0/5 | 全部 55 个 |
| katana B `-interactive` + 扩展选择器 | 同上 | 同上 | 同 A，加 `-interaction-selector "button, input[type=button], input[type=submit], a, [role=button], [role=link], [role=tab], [onclick], .el-submenu__title, .el-dropdown-menu__item, .el-select-dropdown__item, .el-tabs__item"` | 83.4 s | 能，退出码 0；连续失败 10 次（还剩 615 个） | 0/55 / 0/49 / 0/5 | 全部 55 个 |
| katana C `-headless -xhr` | 同上 | 同上 | `katana -u ".../#/dashboard" -headless -xhr -sc -scp $CH -nos -H "Cookie: …" -ct 20m` | 128.3 s | 能，退出码 0；连续失败 10 次（还剩 93 个） | 0/55 / 0/49 / 0/5 | 全部 55 个 |
| katana D 标准模式 `-jc` | 纯 HTTP，不跑 JS | 同上 | `katana -u ".../#/dashboard" -jc -H "Cookie: …" -ct 20m` | 2.4 s | 能，退出码 0；队列跑空（“Crawl completed in 2s”） | 1/55 / 1/49 / 0/5（唯一命中的 /dashboard 是种子 URL 原样输出） | 54 个（除 /dashboard 外全部） |
| crawlergo E | chromedp v0.8.2（CDP）+ Chrome 158 | `go install …@latest` 失败，改用 Go proxy 下载 v0.4.4 源码后 `go build` | `crawlergo -c $CH -o json --output-json result.json --custom-headers '{"User-Agent":"…","Cookie":"Admin-Token=admin-token"}' ".../#/dashboard"` | 10.6 s | 能，退出码 0（“Task finished, 5 results, 153 requests”） | 1/55 / 1/49 / 0/5（命中的 /dashboard 是种子 URL） | 54 个（除 /dashboard 外全部） |
| 变体 D2：katana `-jc -duf` | 纯 HTTP | 同 D | 同 D，加 `-duf`（关掉“重复内容”过滤） | 2.2 s | 能，退出码 0 | 16/55 / 15/49 / 2/5（除种子外的 15 个都是 JS 正则抽出的路径形式 URL，服务器上全是 404，见下文） | 39 个，见 `runs/D2_standard_jc_duf/score.json` |
| 变体 E2：crawlergo + 浏览器里带 Cookie | 同 E | 同 E | 同 E，`-c` 换成包装脚本 `scripts/chrome_with_profile.sh`，让 Chrome 用预先写好 Cookie 的用户目录（环境变量 `CRAWLERGO_PROFILE_DIR`） | 38.5 s | 能，退出码 0 | 1/55 / 1/49 / 0/5（种子） | 54 个 |
| 诊断 E3：crawlergo 删掉源码 javascript.go 第 135–158 行 + 浏览器里带 Cookie | 同 E | 改过源码后自行构建（`~/bench/bin/crawlergo-nodom0`） | 同 E2，二进制换成改过的版本 | 108.2 s | 能，退出码 0（“Task finished, 180 results, 990 requests”） | 51/55 / 49/49 / 5/5 | /login /auth-redirect /404 /401 |
| 诊断：katana A 加 `-debug -ed` | 同 A | 同 A | 同 A，加 `-debug -ed` | 83.7 s | 能，连续失败 10 次（还剩 640 个） | 输出 0/55；浏览器内部到过的页面状态 URL 21/55 / 21/49 / 0/5（这些 URL 没有进输出） | 输出：全部 55 个 |
| 诊断：katana C 加 `-debug -ed` | 同 C | 同 A | 同 C，加 `-debug -ed` | 119.1 s | 能，连续失败 10 次（还剩 92 个） | 内部状态 URL 21/55 / 21/49 / 0/5（没有进输出） | — |

`$CH` = `/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`

## 安装

### katana（按说明书顺序）
1. `CGO_ENABLED=1 GOTOOLCHAIN=auto go install github.com/projectdiscovery/katana/cmd/katana@latest` **成功**，耗时 real 1m3.7s。日志里有 `go: github.com/projectdiscovery/katana@v1.9.0 requires go >= 1.27.4; switching to go1.27.4` 和 `go: downloading go1.27.4 (linux/amd64)`。产物 `~/go/bin/katana`（97 MB），`katana -version` 输出 `Current version: v1.9.0`，`go version -m` 显示用 go1.27.4 构建。日志：`install/install_katana_m1.log`。
2. GitHub Releases 预编译二进制：**没试**，因为第 1 种已经成功。setup.md 记录过 v1.1.0 的资产直链可以下载，v1.9.0 的资产未核实。
3. `docker run projectdiscovery/katana:latest`：**没试**，因为第 1 种已经成功。setup.md 记录 docker daemon 没在运行，本组也没有去启动 dockerd。

### crawlergo
- `GOTOOLCHAIN=auto go install -p 1 github.com/Qianlitp/crawlergo/cmd/crawlergo@latest` **失败**，退出码 1，报错原文：
  ```
  go: downloading github.com/Qianlitp/crawlergo v0.4.4
  go: github.com/Qianlitp/crawlergo/cmd/crawlergo@latest (in github.com/Qianlitp/crawlergo@v0.4.4):
  	The go.mod file for the module providing named packages contains one or
  	more replace directives. It must not contain directives that would cause
  	it to be interpreted differently than if it were the main module.
  ```
  原因是 go.mod 第 5 行 `replace git.apache.org/thrift.git => github.com/apache/thrift v0.13.0`。
- 替代做法：先 `go mod download -json github.com/Qianlitp/crawlergo@v0.4.4`（走 proxy.golang.org，Origin.Hash 是 f96cbf1d…），把源码拷到 `~/bench/src/crawlergo`，再在里面执行 `GOTOOLCHAIN=auto go build -p 1 -o ~/bench/bin/crawlergo ./cmd/crawlergo`，**成功**，real 27.5s（go.mod 写的是 go 1.16，所以实际用本机的 go1.24.7 构建）。没有访问 github.com。日志：`install/install_crawlergo.log`、`install/build_crawlergo.log`。

### Chrome 和 Cookie 参数（以 `-h` 实际输出和源码为准）
- katana `-h`（`install/katana_help.txt`）有这几个参数：`-sc, -system-chrome`、`-scp, -system-chrome-path`、`-nos, -no-sandbox`、`-ct, -crawl-duration value`。源码里，设了 `-sc` 加 `-scp` 就直接用这个可执行文件（pkg/engine/headless/browser/browser.go:177-188）；两个都不设时，会改用 chrome-headless-shell（browser.go:189-194，这条路径没试）。`-nos` 见 browser.go:169-171。
- katana 的 `-interactive` 会强制打开 Headless，并且不能和 `-hh` 一起用（internal/runner/options.go:24-28）；Headless 时走纯 headless 引擎（internal/runner/runner.go:106-117）。交互模式的默认参数在 cmd/katana/main.go:171-178：深度 4、最多 1000 个状态、10000 次动作、settle 2s、interaction-duration 0。
- katana 在 headless 模式下，把 `-H "Cookie: …"` 写进浏览器的 Cookie jar（URL 为起始 URL，Path "/"），其余请求头逐个请求附加（browser/headers.go:15-23、45-57）。README 原文：“`Cookie` values are seeded in the browser before navigation”（`~/bench/src/katana/README.md` 的 Interactive UI exploration 一节）。
- crawlergo `-h`（`install/crawlergo_help.txt`）：`-c` 指定 Chrome，`--custom-headers` 收一个 JSON，`-o json` 和 `--output-json` 控制输出；没有爬取时长参数，只有 `--max-crawled-count`（默认 200）和 `--tab-run-timeout`（默认 20s）。Cookie 的写法按 README 的 “Custom Cookies” 和 examples/request_with_cookie.py，即放进 `--custom-headers` 的 JSON 里。crawlergo 自己会给 Chrome 加 `no-sandbox`（pkg/engine/browser.go:35）。

### URL 的抽取方式（字段名以实际输出为准）
- katana：`jq -r '.request.endpoint // empty' out.jsonl > urls.txt`（`scripts/score_katana.sh`）。实际每行都有 `request.endpoint`，另有 `request.tag`、`request.attribute`、`request.source`。
- crawlergo：`jq -r '.all_req_list[].url, .req_list[].url' result.json | sort -u > urls.txt`（`scripts/score_crawlergo.sh`）。字段定义见 cmd/crawlergo/main.go:32-43。只用 `req_list` 打的分另存为 `score_req_list.json`。
- 打分统一用 `python3 -I ~/bench/score.py urls.txt ~/bench/gt.json`。

## 认证是否在无头浏览器里生效

- **katana：生效。** 诊断运行（`runs/A_diag_debug/stderr.txt`）里，首页解析出的导航有 `left_click on A.router-link-exact-active router-link-active (Dashboard)`，以及 Documentation … I18n、Profile 等侧栏和下拉菜单链接；`-ed` 记录的页面状态 URL 里有 21 个登录后才能进的路由，例如 `#/permission/page`、`#/components/tinymce`（`runs/A_diag_debug/internal_state_urls.txt`），全程没有 `/login`。所以 katana 没有另加 Cookie 变体。
- **crawlergo（E）：从输出看不出登录态。** 源码里，Cookie 只通过 `network.SetExtraHTTPHeaders` 作为请求头发出（pkg/engine/tab.go:77-81、185），不会进浏览器 Cookie jar。用同一个 Chrome 做对照实验（Playwright，`scripts/check_header_cookie.js` → `diag/check_header_cookie.txt`）：Cookie 只放在额外请求头里时，结果是 `{"hash":"#/login?redirect=%2Fdashboard","cookieHasToken":false,"sidebarLinks":0}`，和完全不带 Cookie 一样。所以加了变体 E2：用 Playwright 先把 Cookie 写进一个 Chrome 用户目录（`scripts/seed_profile.js`；写完后用该目录打开，`document.cookie` 里有 `Admin-Token=admin-token`，页面落在 `#/dashboard`），再用包装脚本让 crawlergo 启动的 Chrome 改用这个目录。`ps` 确认 Chrome 进程的 `--user-data-dir` 确实指向这个目录。E2 的得分仍是 1/55，原因见下文 E。

## 各配置细节与得分原因

### katana 的 headless 系列（A、A2、B、C）都是 0/55，共同原因
- **输出里只有网络请求，hash 路由天然进不去。** 纯 headless 引擎只在拦截到的请求回调里写结果，另外从响应体里解析出一些 URL 一起写（pkg/engine/headless/headless.go:166-225、338-350）。请求的 URL 取自 CDP `NetworkRequest.URL`（browser.go:709-722、827-829），而 rod 对这个字段的注释是 “Request URL (without fragment)”，片段另放在 `URLFragment` 字段里，katana 没有用这个字段（rod lib/proto/network.go:360-364）。从响应体解析出的链接，以 `#` 开头的直接丢弃，其余的清空 Fragment（pkg/navigation/response.go:64-72）。实际输出：4 份 urls.txt 都是 69 行，没有一行含 `#`。以 A 为例，57 行是浏览器真实发出的静态资源请求（tag 为 null），12 行是解析出来的。
- **浏览器其实到过这些页面，只是没写进输出。** 加 `-debug -ed` 后，诊断目录 index.json 里的页面状态 URL 有 21 个 hash 路由（A 和 C 各 21 个，按标准答案打分 21/55、21/49、0/5，见两个诊断目录下的 `internal_state_urls.txt` 和 `internal_state_score.json`）。pushState 和 hashchange 钩子记下的地址只会变成队列里的 load_url 动作（pkg/engine/headless/browser/element.go:300-318），不会写进输出。
- **四个配置都提前停了，原因都是“连续 10 次失败”。** MaxFailureCount 默认 10，见 crawler.go:310-316，`-h` 里也写着 `-mfc … (default 10)`。
  - A、A2、B 的交互阶段：A 是 `states=5 attempts=82 successful_clicks=5 failed_clicks=76`，A2 是 `states=5 attempts=19 successful_clicks=5 failed_clicks=12`，B 是 `states=5 attempts=88 successful_clicks=5 failed_clicks=82`。A 诊断运行的 76 次失败中，68 次是 `element disappeared`，6 次是 `element is not visible`，另外 2 次是 `could not restore interactive state … restored a different UI state`。点击时会用候选元素当初记下的 XPath 重新查找元素，查不到就报 element disappeared（pkg/engine/headless/crawler/interactive.go:309-311）；回退失败后，这一层剩下的候选全部放弃（interactive.go:94-99、391-397）。
  - A、A2、B 的普通爬取阶段：连续 10 次 `could not find path to origin page: could not find shortest path: target vertex not reachable from source`（crawler/state.go:311-321）。日志显示，第一个 load_url 执行前的当前状态哈希（ffd09d…）就是交互阶段留下的 dashboard 状态，之后所有动作的 origin 也都是 ffd09d…。crawler.go:492 把新状态的 OriginID 设成“执行前的当前哈希”，所以图里找不到从空白状态（e3b0c4…）通往它的路径。这一点是按日志和源码推断的，没有单独做实验验证。
  - C：连续 10 次 `failed to navigate back to origin page: fc40895b… != b173e980…`（state.go:23-64，SimHash 距离超过阈值后报错）。对比诊断目录里这两个 dashboard 状态的 dom.html：起点有 2 个 `tags-view-item`，回来时有 21 个（每访问一页标签栏就多一个页签），子菜单也多了 `aria-expanded="true"`。
- **B 和 A 的差别**：扩展选择器只让尝试次数从 82 变成 88，状态数都是 5，输出 URL 集合与 A 完全相同，得分仍为 0。原因同上：输出里只有网络请求。
- **C 的 `-xhr`**：这个参数只在 hybrid 引擎里用到（pkg/engine/hybrid/crawl.go:137），纯 headless 引擎不读它。C 的 out.jsonl 里没有一个 `xhr_requests` 字段，urls.txt 与 A 的 69 行完全相同。

### katana D（`-jc` 标准模式）：1/55
- 唯一的命中是种子 URL：输出第一行 `http://127.0.0.1:9530/vue-element-admin/#/dashboard`，它的 tag、attribute、source 都是 null。其余 126 行里，除静态资源外只有一条 `/vue-element-admin/search/user`（404）。
- JS 正则其实抽到了路由字符串，但被内容去重丢掉了。`-jc` 会注册 JS 正则解析器（pkg/engine/parser/parser_generic.go:32-36，parser.go:693-705）。正则 JsC2（pkg/utils/regex.go:24）能匹配 app.js 里的 `redirect:"/permission/page"`、`"/profile/index"` 这类字符串，拼成 `http://127.0.0.1:9530/permission/page` 后去请求，靶子日志 `~/bench/target.log` 里确实有 `GET /permission/page`、`/guide/index`、`/profile/index` 等请求，全都返回 404。python http.server 返回的 404 页面内容完全相同（两条 404 的 md5 都是 a2ae3eae…），标准模式默认按响应体 MD5 去重（pkg/engine/standard/crawl.go:114-119，pkg/utils/filters/simple.go:47-56），所以只留下第一条 404。
- 变体 D2 加了 `-duf` 关掉去重，得到 16/55、15/49、2/5，命中 /documentation/index、/guide/index、/profile/index、/permission/page、/icon/index、/nested/menu1/menu1-1、/nested/menu1/menu1-2/menu1-2-1、/table/complex-table、/example/create、/example/list、/excel/export-excel、/zip/download、/pdf/index、/pdf/download、/theme/index，加上种子 /dashboard。注意：这些都是 `http://127.0.0.1:9530/<路由>` 形式的真实路径，服务器返回 404，并不是 SPA 能打开的地址。能计分是因为 score.py 的 `route()` 对不含 `#` 的 URL 会去掉主机名和 `/vue-element-admin` 前缀后按路径比较。这是打分规则带来的效果，请主 agent 决定是否计入。

### crawlergo E：1/55
- 命中的 /dashboard 来自种子：all_req_list 里 source 为 `Target` 的两条，一条是原样的 http 种子，另一条是 crawlergo 自动加的 https 版本（pkg/task_main.go:57-68）。唯一一条 hash 地址 `#/` 来自 `HistoryAPI`。119 条 DOM 来源的 URL 全是 index.html 里 prefetch 的静态 chunk 和 carbonads 广告链接，一条 SPA 渲染出来的链接都没有（既没有侧栏 `#/…`，也没有登录页）。debug 日志（`runs/E_diag_debug/stderr.txt`）显示：03:27:00 开始导航，同一秒内执行 fillForm，报 `fillInput: get form input element err`，页面上连 input 都没有；03:27:03 `collectLinks end`，这个标签页结束。
- **直接原因：crawlergo 注入的 TabInitJS 让这个 SPA 什么都渲染不出来。** pkg/js/javascript.go:136-158 在 `HTMLElement.prototype` 上把 onclick、onload、onerror 等只定义了 setter，没有 getter，setter 里的赋值写到了全局变量上。靶子 index.html 里 webpack 运行时加载 CSS chunk 时用 `o.onload=e` 来 resolve，这个回调因此永远不会触发，按需加载的路由组件就一直出不来。对照实验（Playwright，Cookie 已在 jar 里，`scripts/check_crawlergo_initjs.js` → `diag/check_crawlergo_initjs.txt`）：不注入 TabInitJS 时，1 秒就有 48 个侧栏链接、23 个 input；注入后到 6 秒还是 0 个侧栏链接、0 个 input，也没有 pageerror。二分实验（`scripts/check_initjs_variants.js` → `diag/check_initjs_bisect.txt`；被注入的 JS 是 javascript.go 第 9–281 行原样取出的 `TabInitJS`，再用 awk 删掉相应行）：只删 javascript.go 第 135–158 行，侧栏链接恢复到 48 个；只删 history 钩子（第 56–64 行，这两个钩子只记录 URL，不调用原来的 pushState/replaceState），仍然是 0。
- 第二个原因：Cookie 只作为请求头发出（tab.go:185），见上文“认证”一节。E2 解决了 Cookie 问题，但因为上面的渲染问题，得分仍是 1/55。
- 诊断 E3 把第 135–158 行删掉，同时让浏览器带上 Cookie，得到 51/55、49/49、5/5，只漏掉 4 个没有链接指向的隐藏路由。hash 路由来自 DOM 链接收集（collect_links.go:24-37 收集 `href` 等属性，GetUrl 会保留 `#/…`，见 pkg/model/url.go:20-57）。但这是改过源码的结果，只能说明“去掉这个钩子后 crawlergo 能做到什么”，不算 crawlergo 原版的成绩。
- 运行中 stderr 一直有 chromedp 报的 `ERROR: could not unmarshal event: unknown IPAddressSpace value` 和 `unknown ClientNavigationReason value`（E 37 条，E2 129 条，E3 848 条）。这是 cdproto（2022 年版）不认识 Chrome 158 的新枚举值，进程照常结束。导出到仓库的 stderr.txt 已删掉这些行，并在文件开头注明了删除条数。

## 未核实 / 未做
- katana 的 Releases 二进制和 docker 两种安装方式没试（第 1 种已成功）。
- 没跑 katana 不带 `-sc`/`-scp` 时自动下载 chrome-headless-shell 的路径。
- crawlergo 原版加“只在请求头里带 Cookie”时，浏览器是否落到 /login：输出里既没有 `/login` 也没有任何渲染出来的链接，从 crawlergo 自己的输出无法判断。上面的结论来自独立的 Playwright 对照实验。
- 没有 LLM key，katana 的 `-ai-*` 参数没有用到。
