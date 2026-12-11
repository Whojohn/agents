# scripts/measure — 统一 DOM 测量脚本

本目录是项目里**唯一一套**线上站点测量脚本。所有站点都用它跑，口径以本文件为准。
写于 2026-12-11；Playwright 1.63.0 / Chromium 158（headless，默认 UA，不伪装），Node 22。

## 1. 用法

```bash
# 采集 + 每站自动分析（并发上限 3，超过会被截到 3）
node scripts/measure/run.mjs --sites data/sites.csv --concurrency 3 [--only id1,id2] [--resume] [--retry-failed]
     [--raw-dir raw] [--log logs/measure-run.log] [--site-timeout 240] [--no-analyze]

# 只重算指标（改了分类规则之后；不需要浏览器，几秒钟）
node scripts/measure/analyze.mjs --all raw            # 或 analyze.mjs raw/<site_id> ...

# 汇总 → results/（--reanalyze 先重算 analysis.json）
node scripts/measure/summarize.mjs --raw-dir raw --out results --reanalyze
# 加 --audit 另外生成分类器核查样本；输出文件已存在时直接报错退出、不写任何文件（第 1 轮样本已在 results/，不要再加裸 --audit）
# 第 2 轮核查样本：新种子，排除第 1 轮已抽过的 token（§5.4）
node scripts/measure/summarize.mjs --raw-dir raw --out results --audit --audit-seed "20261211|audit-round2" \
  --audit-out classifier_audit_sample_r2.csv --audit-exclude results/classifier_audit_sample.csv

# 框架词表（AdminLTE / Tabler / Nebular）从 npm 包重新生成 lib/vendor_vocab.mjs（命令见脚本头注释）
python3 -I scripts/measure/build_vendor_vocab.py <解包目录> scripts/measure/lib/vendor_vocab.mjs

# 把 lib/ 里的正则重新生成到本 README 第 6 节
node scripts/measure/print_rules.mjs --update-readme

# 数据健全性检查（status / 文件齐全 / 检测 vs expected_tech / 骨架 / 原始文件抽查），markdown 输出
python3 -I scripts/measure/qa.py . > /tmp/qa.md      # 可在末尾列出要抽查的 site_id；默认按种子 20261211 随机抽 4 个

# Playwright MCP 对照（见 §8）
node scripts/measure/mcp_verify.mjs https://react.dev https://element-plus.org/zh-CN/component/button.html
```

试点：`scripts/measure/pilot_sites.csv`，输出到 `raw/_pilot/`（汇总在 `raw/_pilot/_results/`，日志 `logs/measure-pilot.log`），**不进入 `results/`**。
`summarize.mjs` / `analyze.mjs --all` 会跳过以 `_` 开头的目录。

- `--resume`：跳过 `raw/<site_id>/status.json` 中 `finished:true` 的站点；加 `--retry-failed` 时 `failed`/`timeout` 的重跑。
- 重跑某站时会先删掉 `raw/<site_id>/` 再采集（不混入旧数据）。
- 单站失败不影响其他站：每站独立 Chromium 进程、try/catch、总超时（默认 240 s，超时即关闭该站浏览器，已完成的 run 保留，`status=timeout`）。
- `pre_steps` 不是合法 JSON 时会记 WARN 并忽略。

## 2. 输出

```
raw/<site_id>/
  site.json            输入行（pre_steps 已解析）
  status.json          status: ok | partial(run2 失败) | blocked | failed | timeout；reason；各 run 摘要；duration_s
  analysis.json        全部指标（由 analyze.mjs 从原始数据计算，可随时重算）
  run1/ run2/ run3/
    page.html          page.content()
    aria.yml           page.locator('body').ariaSnapshot()
    aria_ai.yml        page.ariaSnapshot({mode:'ai'})  —— Playwright MCP browser_snapshot 的同源输出（带 [ref=eN]）
    aria_ai_before.yml (仅 run3) 点击导航前的 AI 快照
    screenshot.jpg     JPEG q70；文档高 ≤ 8000px 全页，否则只截首屏（meta.screenshot_mode 记录）
    dom.json.gz        元素记录（见下）+ 骨架识别结果（采集时版本）
    ax.json.gz         交互元素的 CDP 可访问性结果（role / name / 名称来源 / ignored 原因）
    evidence.json      技术栈运行时证据计数
    meta.json          时间、HTTP 状态、是否到达 networkidle、pre_steps、run3 过程、错误
results/site_metrics.csv  每站一行（列说明 §9）
results/by_tech.csv       按运行时检测到的技术分组：tech,metric,n,median,min,max,n_sites_in_group,sites
results/by_group.csv      按 group（A/B/C/ADMIN）和 expected:<预期技术> 分组，同上（另有 ALL 行）
results/classifier_audit_sample.csv  每个 class 类别 50 个 token（§5.4）
logs/measure-run.log      运行日志
```

`dom.json.gz` 中每个元素一条：`t` 标签，`p` 父元素序号（穿透 shadow root 时父为宿主），`sd` shadow 深度，`id`，`c` class 原文，
`a` 属性子集（aria-*、data-*、role、href、type、name、title、alt、placeholder、tabindex、for、target、download、rel、src、lang、slot、is；值截断 120 字符；
`__styleVars` 是 style 属性里出现的 `--xx-` 变量前缀），`o` 其他属性名（不含值），`h` 解析后的绝对 href，`v` 是否可见，`b` 文档坐标包围盒，
`x` 文本（规范化空白、截断 200），`it` 交互类型（`s` 标准 / `f` 假按钮），`cp` 自身 cursor:pointer，`ps` position fixed/sticky，`k` 采集时骨架根序号。
**不保存 `value` 属性**（避免记录登录框里预填的口令），svg 内部元素不记录（只记 svg 根，内部数量记在 counts.svgInternalSkipped）。

## 3. 采集流程（每站）

每站一个新的 Chromium 进程；每个 run 一个全新 BrowserContext，视口 1440×900，默认 UA（headless Chrome 自带 UA，**未伪装**）。

**run1 / run2**（相同流程，run2 在 run1 结束 ≥5 s 后开始，新上下文）
1. `page.goto(url, {waitUntil:'domcontentloaded', timeout:30s})`（goto 超时但页面已提交则继续，记录 `goto_error`）；
2. `waitForLoadState('networkidle', {timeout:30s})`，超时不报错，`meta.networkidle_reached` 记录是否真的到达；
3. 再等 2 s；
4. 反爬/验证码检查（§3.1），命中则只存截图和 HTML，站点记 `blocked`，不继续；HTTP ≥400 记 `failed: http_<code>`；
5. 有 `pre_steps` 时执行（`click` 或 `fill_and_click`；点击后等 URL 变化≤10 s、networkidle≤30 s、网络静默≤30 s、再 2 s）；
6. 采集：HTML → aria 快照 → AI 快照 → 页面内 DOM 遍历与证据收集 → CDP 可访问性 → 截图。
   页面内脚本只在 `window.__dsm*` 上挂变量，**不改 DOM**（HTML/快照不受影响）。

**run3**（run2 结束 ≥5 s 后；新上下文，打开与等待同 run1，有 pre_steps 也同样执行）
1. 先取一次 AI 快照（模拟 agent 先 snapshot 再操作），存 `aria_ai_before.yml`；
2. `window.__dsm_marker = 随机串`；
3. 在**骨架区域**（§7，与离线分析同一函数）内选同源导航链接：排除 `href` 为空/`#`、`javascript:`/`mailto:`/`tel:`、`target` 非 `_self`、`download`、跨域、
   文件扩展名（pdf/zip/图片/xml/json…）、文字/aria-label/title/URL 命中
   `/(log\s*-?\s*out|sign\s*-?\s*out|logoff|log-in|login|log\s+in|sign\s*-?\s*in|signin|sign\s*-?\s*up|signup|register|delete|remove|destroy|unsubscribe|reset|lock|退出|注销|删除|登出|登录|移除|清空|锁屏|注册)/i`、
   指向当前页（URL 规范化：去尾 `/`、`index.html`；hash 只有 `#/`、`#!` 开头时保留，用于 hash 路由）。
   排序：**有可见文字的链接优先**，再按文档顺序；
4. 用 ElementHandle 点击（不改 DOM）→ 等 URL 变化≤8 s、load≤15 s、**网络静默**（无在途请求 500 ms，≤15 s；SPA 路由不会再触发 load-state networkidle，所以自己跟踪 request）→ 再 2 s；
   - 标记变量丢失 → `run3_status=not_spa`（整页刷新），不参与 SPA 指标；
   - URL 没变（如 logo 链接被路由重定向回原页、菜单展开按钮）→ 换下一个候选，最多试 3 个；都不变 → `nav_no_url_change`；
5. 「点回来」：优先点击骨架里 href 规范化后等于原页面的链接（`back_method=click_link`），否则 `page.goBack()`（`goBack`）；同样等待；
6. 标记丢失 → `not_spa`；URL 不等于原页 → `back_url_mismatch`（不参与比较）；否则 `ok` 并采集。
   没有候选链接 → `no_nav_link`；点击全部失败 → `nav_click_failed`。**只有 `run3_status=ok` 的 run3 进入 r1↔r3 指标。**

### 3.1 反爬 / 验证码判定（命中即跳过，不绕过）
HTTP 403 / 429 / 451；或 503 且有下列信号；或：标题匹配 `just a moment|attention required|checking your browser|verify(ing) you are human|ddos-guard|pardon our interruption|access denied|请稍候|安全验证|人机验证|are you a robot|captcha`；
HTML 含挑战页标记 `cf-chl-|_cf_chl_opt|cf_chl_|challenge-platform/h/` 且正文 <800 字（Cloudflare 往普通页面注入的被动脚本 `/cdn-cgi/challenge-platform/scripts/jsd/main.js` 不算——正式运行中 demo.filamentphp.com 登录页因此被误判，已修正并重测）；真正显示出来（≥100×60、`checkVisibility` 含 opacity/visibility 为真、且位于文档范围内）且非 `size=invisible` 的 Cloudflare Turnstile / hCaptcha / reCAPTCHA / DataDome iframe（invisible reCAPTCHA 预载的 `api2/bframe` 挑战框藏在 `visibility:hidden; top:-10000px` 容器里，不算拦截——正式运行中 esa.io 因此被误判，已修正并重测）；
正文 <1500 字且含 `verify you are human|enable javascript and cookies to continue|请完成安全验证|访问验证|滑动验证`。原因写进 `status.reason`。

HTTP ≥400 记 `failed`（`reason=http_<码>`），一个例外：**404 但页面是完整渲染的 SPA**（按执行 pre_steps 后采集时的页面判断：正文 ≥500 字、标题不含 404/not found/找不到/不存在；GitHub Pages 式 404.html 回退）照常测量，`run*.spa_fallback_404=true`，`http_status` 列仍记 404。正式运行中 demo.akveo.com/ngx-admin/themes 属此类，已按此规则重测。

## 4. 技术栈检测（3.1）

全部基于 run1（run1 无效时用 run2）的**运行时证据**，证据计数写在 `analysis.json → tech.techs[].evidence` 和 CSV 的 `tech_evidence` 列。

| 技术 | 判定（满足任一） |
|---|---|
| React | 元素自有属性 `__reactFiber$*`（17+）、`__reactContainer$*`、`__reactInternalInstance$*`（≤16）、`_reactRootContainer`。版本只能从 useId 格式推断（`version_hint`：`:r0:`→18.x–19.0，`«r0»`→19.1，`_r_0_`→≥19.2；没看到 useId 就写“≥17”） |
| Preact | 容器上 `__k`（Preact 10 的 `_children`，值含 `__e/__k/type`）、元素 `l` 监听表（键形如 `clickfalse`）≥3、`__preactattr_`（Preact 8）、`window.preact` |
| Vue 3 / Vue 2 | `__vue_app__`（记录 `app.version`、globalProperties、全局组件名）/ `__vue__`（记录版本、组件名）；只有 `data-v-*`≥5 时记 `vue:unknown-version` |
| Angular | `[ng-version]`（记版本）或 `_ngcontent-*/_nghost-*` ≥5 或 `__ngContext__`；AngularJS：`window.angular.version`、`ng-*` 指令属性、`ng-scope` 类 |
| Svelte / SvelteKit | `svelte-xxxx` 类 ≥3、`data-svelte-h`、`__svelte_meta`；SvelteKit：`window.__sveltekit_*`、`/_app/immutable/` 资源、`data-sveltekit-*` |
| Solid | `window._$HY`、`data-hk`≥5、元素 `$$click` 类委托属性 ≥3 |
| Lit / Web Components | `window.litElementVersions / litHtmlVersions / reactiveElementVersions`；open shadow root ≥3 或已定义自定义元素 ≥3；Stencil：`hydrated` 类≥3 |
| Astro | `astro-island`、`data-astro-cid-*`、`/_astro/` 资源、`astro-XXXXXXXX` 类、meta generator |
| Next.js | `/_next/` 资源、`__NEXT_DATA__`（pages router）、`self.__next_f`/`/_next/static/chunks/app/`（app router）、`#__next`；版本 `window.next.version` |
| Nuxt | `/_nuxt/` 资源、`window.__NUXT__`/`$nuxt`/`useNuxtApp`、`script#__NUXT_DATA__`（3+） |
| TanStack Router / Start | `window.__TSR_ROUTER__`（router-core 在客户端设置）或 `window.$_TSR`；Start 的 `$_TSR` 引导脚本水合后自删，故 **Start 与单独 Router 不区分**，统一记 `tanstack-router` |
| 其他 | Gatsby、Remix/React Router、Qwik、Ember、Alpine（`window.Alpine` 或 `x-*` 属性≥2）、htmx（`window.htmx` 或 `hx-*` ≥2）、Hotwire、Livewire、jQuery（`jQuery.fn.jquery` 版本）、meta generator（Docusaurus/VitePress/…） |
| Tailwind | 见下 |
| UnoCSS | 计算样式里 `--un-*` 变量 ≥5，或 `style[data-unocss*]`，或可读样式表里 `--un-` ≥20 次 |
| CSS Modules | 命中 cssmod-* 哈希规则（§6 R1）的 token 实例 ≥3 |
| styled-components / emotion / antd-cssinjs / JSS / styled-jsx / Stitches / Griffel | `style[data-styled]`（版本 `data-styled-version`）或 `sc-` 类≥3 / `style[data-emotion]`（记 key）/ `style[data-css-hash]` 或 `[data-token-hash]` / `style[data-jss]` 或 jss 类≥3 / `jsx-数字` 类≥3 或 `style#__jsx-*` / stitches 类≥3 / `style[data-make-styles-bucket]` |
| goober | `style#_goober` 或 `go<32位无符号整数>` 类（`/^go\d{5,10}$/`）≥3；来源 goober `src/core/to-hash.js`、`get-sheet.js` |
| vanilla-extract、Panda | 只做弱判定（标 `confidence: weak(推测)`）：VE debug 类名≥3；Panda 风格 `d_flex` 等≥10 |
| Sass / Less / Stylus | **编译后运行时不可检测**，每站固定记 `css_preprocessor=undetectable`（tech 名 `sass/less/stylus`，不进 tech_detected/by_tech），不猜 |
| UI 库 | 类名前缀注册表 + anchor（§6 R2），以及：Bootstrap（`window.bootstrap`、jQuery 插件 `Constructor.VERSION`、`--bs-*` 变量≥5、或类组合≥3组 / ≥2组且有 `--breakpoint-*` 变量或 bootstrap 资源）；Element 用 `--el-*` 变量或 Vue 3 判为 Element Plus，Vue 2 且无变量判为 Element UI；`ant-` 在 Vue 站点判 ant-design-vue、否则 antd，并用 cssinjs 证据给出 `≥5 / ≤4`；Prime 按框架分 PrimeReact/PrimeVue/PrimeNG；TDesign 需要 `--td-*` 变量（或 ≥3 个不同 anchor）；Naive 需要 `n-config-provider` 或内联 `--n-*` 变量≥3；Mantine/Chakra 也接受 `--mantine-*` / `--chakra-*` 变量≥5；Mantine v5/v6 自定义 `classNamesPrefix` 时，按 `<前缀>-<Mantine 组件名>-<部位>` 静态类（如 `mktl-Text-root`）在同一前缀下命中 ≥3 个不同 Mantine 组件名判定，并把该前缀的 `<前缀>-<大写开头>` 类归 library:mantine；HeroUI/NextUI：`--heroui-*`/`--nextui-*` 变量≥3 或 React displayName `HeroUI.*`；Radix：`data-radix-*` 或 `radix-` id；Headless UI：`data-headlessui-state` 或 `headlessui-` id；React Aria：`data-rac` 或 `react-aria` id；Reka UI：`data-reka-*` 属性或 `reka-`/`radix-vue-` id（reka-ui `shared/useId.js` 前缀 `reka`）；Base UI：`base-ui-` id（@base-ui/react `internals/useBaseUiId.js` 前缀）；Kobalte：`data-kb-*` 属性，或（仅 Solid 页面，弱判定）Kobalte 式 id `<组件名>-<Solid createUniqueId>[-部位]`（如 `contextmenu-1020…-trigger`，组件名表取自 @kobalte/core dist）；Nebular：`nb-*` 自定义元素标签≥3；Ark/Zag（弱）：`data-scope/data-part`≥4；shadcn/ui（弱推测）：Radix + Tailwind + `data-slot`≥3；React-Bootstrap：Bootstrap+React、无 `window.bootstrap`，且 fiber displayName 命中 React-Bootstrap 组件名；daisyUI（弱）：Tailwind + daisy 主题变量 + ≥3 个 daisy 组件类；（第 1 轮核查后新增，供 §6 R2b 与框架词表使用）AdminLTE：`--lte-*` 变量 ≥5 或 `data-lte-*` 属性；Tabler：`--tblr-*` 变量 ≥20；Filament：≥10 个 `fi-*` 类且 ≥2 个不同布局钩子类 |

**Tailwind 阈值与依据。** “Tailwind 风格 token”= `isTailwindish()`（variant 前缀、任意值、Tailwind 数值/关键字语法，**排除** Bootstrap 专有工具类）。
判定：tailwindish 实例数 ≥30 且（（`--tw-*` 计算样式变量 ≥5 或样式表 `--tw-` ≥20 次或 Tailwind CDN）且占比 ≥0.05，或无变量证据时占比 ≥0.30）。
试点实测：Tailwind 站 react.dev 占比 0.696（`--tw-` 变量 49 个）、tailwindcss.com 0.781（75 个）；非 Tailwind 站 0.000–0.098（element-plus.org 用 UnoCSS 为 0.098、getbootstrap.com 0.080；mui.com 有 13 个 `--tw-` 变量但占比 0.000，正确不判）。
阈值以变量证据为主、占比为辅；0.30 的无变量阈值留给 Tailwind CDN/预编译后剥离了变量的情况，试点没有这类样本，**是推测值，全量后需复核**。

**覆盖率 / minor。** 对 React（`__reactFiber$` 节点数＋React ≤16 的 `__reactInternalInstance$` 节点数 / 元素数）、Preact、Vue 2/3、Angular（根容器后代数 / body 全部元素数）、Lit（开放 shadow root 内元素数 / 元素数——Lit 由全局版本数组检出，只说明库已加载；Lit 组件默认渲染进 shadow root，故以此作覆盖率代理，可能混入其他 Web Components 库，属推测性口径）计算 `coverage`；<0.05 记 `minor`（例如 element-plus.org 上 coverage=0.002 的 Preact 根——推测是 DocSearch 搜索框小部件），minor 技术不进 `tech_detected` 和 by_tech 分组，单列在 `tech_minor`。

## 5. 指标口径

### 5.1 class 分类（3.2）
每个 class token 按优先级归入 **hash → library → atomic → semantic** 四类（规则全文见 §6）。按“全页面”和“骨架区域”各算一遍，
同时给出 **token 实例口径**（`*_inst`、`*_inst_ratio`，分母=该范围全部 token 实例）和 **去重口径**（`*_uniq`、`*_uniq_ratio`，分母=该范围内不同 token 数）。

分类是**站点上下文相关**的：library 规则只对本站检测到的库生效（同一个 `v-btn` 在 Vuetify 站是 library，在别处走后续规则）；
WEAK_UTIL（如 `bg-primary`、`text-muted-foreground`）和歧义关键字（`container/hidden/border/...`）只在“原子类站点”（检测到 tailwind/unocss/bootstrap/vuetify/quasar/panda）算 atomic。

**library 的含义**（第 1 轮核查后明确）：**UI 组件库 + 第三方组件/插件/小部件/图标库 + 被检测到的 CSS/后台框架自带的类**。即：不是本站开发者手写、而是由某个依赖（npm 包、CDN/厂商脚本、后台框架）定义或注入的类。
具体包括 §6 R2 的组件库与图标库、R2b 的第三方前缀表（DocSearch、OneTrust、Swiper、ApexCharts、Leaflet、CodeMirror、highlight.js 等，每条注明核对来源）、元素级的 Nebular 宿主修饰类与 Prism token 类、以及 AdminLTE / Tabler 发布 CSS 里的无前缀类（词表由 npm 包生成）。
复制进项目源码的后台模板（vue-element-admin、Gentelella）的类仍按 semantic；WordPress 核心类边界未定，暂按原规则（见 §11）。

**Bootstrap 这类无前缀库的规则：** 检测到 Bootstrap 时，Bootstrap 词表里的组件/内容/状态类（`btn`、`btn-primary`、`navbar*`、`nav-link`、`card*`、`form-control`、`fade/show/collapse`、`h1`、`lead` 等）归 **library:bootstrap**；
Bootstrap 栅格、helper 和工具类归 **atomic**：栅格的严格语法（`col-md-6`、`col-12`、`offset-md-1`、`row-cols-3`，子规则 `bs-grid`）在所有站点都算 atomic；`container`、`row`、`col`、`g-3`、`sr-only`、`visually-hidden`、`clearfix`、`vstack`、`ratio`、`sticky-top`、`pull-left`、`hidden-xs` 等（`bs-grid/helper`）只在检测到 Bootstrap 时算 atomic；
工具类（`d-flex`、`mb-3`、`justify-content-between`、`fw-bold`、`text-center`、`w-100`、`d-print-none`…）子规则 `bs/vuetify/quasar-util` 或 `tw-value`。
没检测到 Bootstrap 的站点，`btn`、`card`、`row` 等一律按 semantic。Vuetify / Quasar 的工具类（`ma-2`、`pa-md-6`、`text-h6`、`q-pa-md`）同样归 atomic；短前缀库（p-/t-/n-/v-/q-/k-）中符合严格原子语法的（`p-4`）归 atomic。
Element 的 `is-*` 状态类只有同元素上有 `el-*` 类时才算 library:element。

**站点级同形态短哈希族**（第 1 轮核查后新增）：有些生成器产出的短类名单看不出随机性（`oh19`、`Tj19`、`c0235`），但同一站点里会大量出现同一形态。
analyze 先用其余规则分类 tech run，在本会归 semantic 的 token 里找两种族：共享 2–3 位数字后缀且词干不透明（React Spectrum style macro 给所有类加版本后缀 `19`），
或同一字母前缀的连续计数器（JSS minify 的 `c<moduleId><jssId><counter>`）；找到的族存进 `analysis.json` 的 `tech.families`，三个 run 都按它判 hash。
全量 108 站上这两条只在 C-react-aria-components-official（后缀 `19`）和 B-jss-official（`c`）触发，其他站点没有 ≥8 个共享数字后缀的短 token。

### 5.2 id 分类（3.3）
auto（自动生成）vs semantic，规则见 §6 R5。React useId 的三种格式是从 react-dom 18.0.0 / 18.3.1 / 19.0.0 / 19.1.0 / 19.1.1 / 19.2.0 / 19.3.1 的 npm 包源码确认的
（`":"+prefix+"r"+n.toString(32)+":"`、`"«"…"»"`、`"_"+prefix+"r_"+…+"_"`；服务端/水合为 `R`+treeId，可带 `H`+计数）。编写时 `experiments/02-auto-id/useid_formats.md` 尚不存在；其后该文件给出实测结果（18.2–19.3.1，CSR/SSR），与上述源码结论一致，并据它补上了库后缀形式（antd 6 Select 的 `_r_4__list`、MUI 的 `_r_0_-label`）。identifierPrefix（如 `:px-R1:`）未纳入，实际站点罕见。
另外按源码确认：Vue 3.5 `useId()` = `v-0`、`v-0-1`…；Element Plus `el-id-<随机 0–10000>-<计数>`。库前缀规则（`radix-`、`headlessui-`、`react-aria-`、`base-ui-`、`reka-`）排在 React 格式之前，因为这些库把 useId 包在自己的前缀里（`radix-_r_1_`），前缀更能说明是谁生成的；Solid `createUniqueId()` 的客户端 id `cl-<n>`（Kobalte 用作后缀）记 `solid-uniqueid`。规则要求“含 4 位以上数字即 auto”，因此 `year-2024` 这类语义 id 会被误判（已知、按要求保留）。

第 1 轮核查后补充两条随机 id 规则（§6 R5 末尾）：单段随机（某段 ≥8 个字母数字、含数字且 `looksRandom`，如 Livewire 的 `global-search-1dp1BKZqglHN7KgJQRKQ-input`、Filament 的 `fi-dropdown-trigger-lpnxp03k`、`uid_9t1igq0afll`）
和站点级随机族（同一模板 ≥3 个 id 只在一个随机段上不同，如 `uid_lwarhv4mow`、`uid_7jlygakvcj8`）。不含数字的驼峰 id（`goToTSABtn`、`LblFirstName`）和只变 1 个字符的计数 id（`panel1a-header`）不受影响。
另：class 里嵌入的 React useId（三种格式）现归 hash（R1 的 `styled-components-useid` 与 `react-useid-embedded`）。

### 5.3 交互元素（3.4）
- **标准交互元素**：`a[href], button, input:not([type=hidden]), select, textarea, [role=button|link|menuitem|tab|checkbox], [tabindex]:not([tabindex="-1"])`（排除 `type=hidden` 是唯一偏离：它永远不可见）。
- **假按钮**：标签为 div/span，且同时满足：可见；自身计算样式 `cursor:pointer`；**组合树父元素**（shadow 内则宿主）不是 pointer；自身不是标准交互元素且不在任何标准交互元素内部；
  自身 `role` 不在交互角色集（button/link/menuitem*/tab/checkbox/radio/switch/option/treeitem/combobox/textbox/searchbox/slider/spinbutton）；且不在另一个假按钮内部（只取最外层）。
- **可见**：`getBoundingClientRect` 宽高 >0 且 `checkVisibility({visibilityProperty:true})`。屏幕外但已渲染的算可见。只对可见元素算占比；不可见的标准交互元素数记 `*_it_invisible`。
- **可访问名称**：CDP `Accessibility.getFullAXTree`，用 `DOM.describeNode` 把每个交互元素映射到 `backendDOMNodeId`（缺失的再用 `getPartialAXTree`）。
  名称来源 = `name.sources` 中第一个有 `value` 且未 `superseded`/`invalid` 的来源：aria-labelledby / aria-label / label（`nativeSource` label/labelfor/labelwrapped）/ contents（文字内容，含子孙 img 的 alt）/ title / alt / placeholder / value/implicit / other。
  **重要处理**：`content-visibility:auto` 的屏幕外子树在 Chrome AX 树里是 `ignored: notRendered`（react.dev 试点：不处理时可见交互元素的 named_ratio 为 0.389，处理后 0.809）。查询 AX 前通过 CDP `CSS.createStyleSheet`（inspector 样式表，不是 DOM 节点）临时加 `*{content-visibility:visible!important}`，查询后清空；HTML、快照、DOM 记录都在此之前采集。
  仍被 ignored 的（如 `aria-hidden`）计入“无名”，数量和原因记在 `*_it_ax_ignored` / `analysis.json` 的 `ax_ignored_reasons`。CDP 失败时 `ax_method=aria-snapshot-fallback`，只能从 aria 快照统计无名 link/button（`ariafb_*` 列）。
- 各占比分母：`*_testid_ratio`、`*_fake_ratio`、`*_fake_generic_ratio`、`*_id_ratio`、`*_nonauto_id_ratio`、`*_nonhash_class_ratio`、`*_semantic_class_ratio`、`*_shadow_ratio` = 可见交互元素数；
  `*_named_ratio` = 有 AX 结果的可见交互元素数；`*_namesrc_*` = 有名称的元素数；`*_btnlink_nameless_ratio` = AX role 为 button 或 link 的元素数；`*_link_href_ratio` = 标签 a 或 role=link 的元素数。
  testid = `data-testid|data-test|data-cy|data-qa`；`testid_ext` 另外接受 `data-(test|qa|cy|e2e|automation|testing)*`。
- **Shadow DOM**：遍历穿透 open shadow root（closed 无法从页面访问，记录“已定义自定义元素且无内容、无 open root”的数量 `closedShadowHint` 作提示）；iframe 不进入，只计数。

### 5.4 分类器核查样本
`summarize.mjs --audit` → `classifier_audit_sample.csv`：总体 = 所有已分析站点主 run 中不同的 (site_id, token) 对，按类别分组；
按 (site_id, token) 排序后用 mulberry32（种子串 `"<种子>|<类别>"`，FNV-1a 哈希成 32 位）Fisher–Yates 洗牌取前 50；上下文实例用 `"<种子>|<类别>|instance"` 的随机数选一个出现位置。
种子默认 `20261211`（第 1 轮）。参数：`--audit-seed` 换种子；`--audit-out` 换输出文件（裸文件名放在 `--out` 目录下）；`--audit-exclude a.csv[,b.csv]` 把这些文件 `token` 列里的 token 字符串从总体中整体剔除（不分站点），再抽样，并在写出前复查样本中没有被剔除的 token。
输出文件已存在时直接报错退出，不覆盖。第 2 轮：`--audit-seed "20261211|audit-round2" --audit-out classifier_audit_sample_r2.csv --audit-exclude results/classifier_audit_sample.csv`（在第 1 轮核查后的全部规则修改完成、`--reanalyze` 之后抽）。
列：sample_id, category, rule, token, site_id, population_size, tag, elem_id, other_classes_same_element, parent_tag, parent_classes, elem_text, in_skeleton, token_instances_on_site, **human_label（空，留给核查 agent）**。
试点版在 `raw/_pilot/_results/`；正式版全量跑完后生成到 `results/`。

### 5.5 骨架区域（3.5）
规则见 §6 R6（与页面内 run3 选链接用的是**同一个函数**，离线可重算）。要点：
1. 地标：`nav`/`[role=navigation]`；`header`（不在 main/article/section 内）或 `[role=banner]`；`aside`（不在 article 内）。
2. 类名：token 按 `-`/`_`/驼峰切词，词以 menu/nav 开头或结尾、含 sidebar/layout、或等于 sider；**排除**原子类形态的 token（如 react.dev 的 `shadow-nav`）和 tab/tabs/pagination/pager 词（页内 tab 栏、分页不是骨架）；在 `article` 内只接受 sidebar/sider。
3. 候选必须可见且含 ≥1 个可见交互元素；取最外层。
4. **防护（wrapper）**：候选面积 ≥ 文档面积 60%，或（类名规则且全页可见交互元素 ≥20 且它包含 ≥90%）→ 不当骨架，继续在它内部找（如 `section.ant-layout`、AdminLTE 的 `body.sidebar-mini`），被跳过的记在 `sk_guards`。
5. 兜底（只在 1–4 都没找到时）：position fixed/sticky 的顶栏（top≤10、宽≥90% 文档宽、高≤160、≥2 交互）或侧栏（left≤10、高≥500、宽≤400、≥3 交互），规则名 `fallback:*`。tailwindcss.com 没有任何语义标签/语义类，靠此识别出顶栏。
6. 记录：`sk_rules`（命中的规则集合，`none`=识别不出）、`sk_roots`、`sk_inter_share`（骨架内可见交互元素 / 全页可见交互元素）。

### 5.6 刷新稳定性（3.6）
对 r1↔r2、r1↔r3（仅 run3_status=ok）分别比较三种元素集合：`sk`=骨架内全部元素，`ski`=骨架内可见交互元素，`pgi`=全页可见交互元素。
- **对齐**：key = 标签 + `|` + 文本（规范化空白后取前 60 字符）+ `|` + 解析后 href；同 key 按文档顺序加 `#序号`。
  `align_ratio` = 对齐上的 / run1 元素数；`ambiguous_ratio` = 对齐上的元素中 key 在任一边重复（靠序号对齐）的比例。
- 对齐后比较（分母都只计“至少一边有该项”的配对）：
  `id_change_rate`（id 字符串不同，含出现/消失；另按 id 类别 auto/semantic 拆分）；
  `class_elem_change_rate`（class token 集合有差异的元素比例）、`class_token_change_rate`（对称差 token 数 / 并集 token 数，累加）、`class_<类别>_token_change_rate`（按 token 类别拆分）；
  `aria_elem_change_rate` / `aria_attr_change_rate`（aria-* 名值对）；`data_*`（全部 data-*）；`datav_elem_change_rate`（data-v-* 属性名集合）；
  `name_change_rate`（两边都是交互元素且都有 AX 结果的配对中，可访问名称不同的比例）。
- `*_aria_snapshot_changed_line_ratio`：两次 `aria.yml` 行级 Myers diff，编辑行数（删除+插入）/（两边行数之和）。

## 6. 分类与识别规则全文（由代码生成，勿手改）

<!-- RULES:BEGIN -->
### R1. hash / 生成类（优先级 1，命中即归 hash）

| 子规则 | 正则 | 附加条件 |
|---|---|---|
| cssmod-webpack | `/^[A-Za-z][\w-]*_[\w-]+__([\w-]{5})$/` | `m => /[A-Z0-9_-]/.test(m[1])` |
| cssmod-turbopack | `/^[\w-]+-module__[\w-]{5,10}__[\w-]+$/` |  |
| cssmod-vite | `/^_[A-Za-z][\w-]*_[a-z0-9]{5}_\d+$/` |  |
| cssmod-gatsby | `/^[\w]+-module--[\w-]+--[\w-]{5}$/` |  |
| cssmod-local_hash4 | `/^[a-z][a-zA-Z0-9]*_([\w-]{4})$/` | `m => /[A-Z0-9]/.test(m[1])` |
| cssmod-lightningcss | `/^([A-Za-z0-9_-]{6})_[\w-]+$/` | `m => /\d/.test(m[1]) && /[a-z]/i.test(m[1]) \|\| /^[A-Za-z][a-z]*[A-Z]/.test(m[1]) && /[A-Z].*[A-Z]/.test(m[1].slice(1))` |
| vanilla-extract-debug | `/^[\w-]+__[a-z0-9]{6,9}\d$/` |  |
| cssmod-triple-underscore | `/^[\w-]+___[A-Za-z0-9_-]{5}$/` |  |
| hash5-suffix | `/^[A-Za-z][\w-]*-([A-Za-z0-9]{5})$/` | `m => /[a-z]/.test(m[1]) && ((m[1].match(/[A-Z]/g) \|\| []).length >= 2 \|\| (/\d/.test(m[1]) && /[A-Z]/.test(m[1])))` |
| cssmod-local__hash | `/^[A-Za-z][\w-]*__([A-Za-z0-9_-]{5,6})$/` | `m => /[A-Za-z]/.test(m[1]) && (/\d/.test(m[1]) \|\| /[A-Z].*[A-Z]/.test(m[1]) && /[a-z]/.test(m[1]))` |
| hex-hash-suffix | `/[-_]([0-9a-f]{8,})$/` | `m => (m[1].match(/\d/g) \|\| []).length >= 2 && /[a-f]/.test(m[1])` |
| jss-dev | `/^[a-zA-Z][\w-]*-\d+-\d+-\d+$/` |  |
| styled-components | `/(^\|-)sc-([A-Za-z0-9]{5,})(-\d+)?$/` | `m => /[A-Z0-9]/.test(m[2])` |
| styled-components-useid | `/(^\|-)sc-(:(?:r[0-9a-v]+\|R[0-9a-v]*(?:H[0-9a-v]+)?):\|«(?:r[0-9a-v]+\|R[0-9a-v]*(?:H[0-9a-v]+)?)»\|_(?:r_[0-9a-v]+\|R_[0-9a-v]*(?:H[0-9a-v]+)?)_)(-[\w-]+)?$/` |  |
| emotion/cssinjs | `/^css-(dev-only-do-not-override-)?[a-z0-9]{4,}(-[\w-]+)?$/` |  |
| antd-cssvar | `/^css-var-[\w:«»-]+$/` |  |
| antd-style | `/^acss-[a-z0-9]{4,}(-[\w-]+)?$/` |  |
| jss | `/^jss\d+$/` |  |
| jss-named | `/^(makeStyles\|withStyles\|Private[A-Z]\w*\|Mui[A-Z]\w*\|[A-Z][A-Za-z]*)-[A-Za-z]\w*-\d+$/` |  |
| styled-jsx | `/^jsx-\d+$/` |  |
| goober | `/^go\d{5,10}$/` |  |
| stitches | `/^c-[A-Za-z0-9]{5,6}(-[A-Za-z0-9]{5,6})?(-[\w-]+)?$/` | `m => /[A-Z0-9]/.test(m[0].slice(2))` |
| mantine-hash | `/^m_[0-9a-f]{7,8}$/` |  |
| emotion-keyed | `/^(mantine\|chakra\|mui\|emotion\|tss\|cx)-[a-z0-9]{5,8}$/` | `m => /\d/.test(m[0])` |
| svelte | `/^svelte-[a-z0-9]{4,}$/` |  |
| astro | `/^astro-[A-Za-z0-9]{8}$/` |  |
| angular-anim | `/^ng-tns-c\d+-\d+$/` |  |
| ember-view-id | `/^ember\d+$/` |  |
| react-useid-embedded | `/(^\|[^\w:]):(?:r[0-9a-v]+\|R[0-9a-v]*(?:H[0-9a-v]+)?):(?![A-Za-z0-9:])\|«(?:r[0-9a-v]+\|R[0-9a-v]*(?:H[0-9a-v]+)?)»\|(^\|[-:«])_(?:r_[0-9a-v]+\|R_[0-9a-v]*(?:H[0-9a-v]+)?)_($\|[-:»_])/` |  |
| griffel（仅 Fluent UI 被检测到时） | `/^[fr][a-z0-9]{5,8}$/` | 含数字 |

`looksRandom(s)`（随机串判定，用于 R4 与库前缀尾段）：
```js
export function looksRandom(s) {
  s = s.replace(/^[_-]+/, '');
  if (s.length < 5 || /[^A-Za-z0-9]/.test(s)) return false;
  // digits interleaved between letters (a1b2, x7i8k90) — trailing/leading numbers (item12, 2xl) are fine
  if (/[A-Za-z]\d+[A-Za-z]/.test(s) && (s.match(/\d/g) || []).length >= 2) return true;
  // irregular letter-case flips (kPYgRe); camelCase words flip rarely
  let flips = 0, letters = 0, prev = null;
  for (const ch of s) {
    if (!/[A-Za-z]/.test(ch)) { prev = null; continue; }
    letters++;
    const up = ch >= 'A' && ch <= 'Z';
    if (prev !== null && up !== prev) flips++;
    prev = up;
  }
  return letters >= 5 && flips / letters >= 0.4;
}
```

### R2. 组件库类（优先级 2；仅当该库在本站被检测到时生效）

| lib id | 名称 | token 正则 | anchor（去误判：必须出现的组件类） | 最少 token 实例 | 最少不同 anchor |
|---|---|---|---|---|---|
| antd | Ant Design / ant-design-vue | `/^(ant-[a-z][\w-]*\|anticon(-[\w-]+)?)$/` | `/^ant-(btn\|layout\|menu\|row\|col\|space\|typography\|input\|select\|table\|card\|tabs\|dropdown\|form\|app\|flex\|pro-[\w-]+\|image\|avatar\|badge\|tag\|divider\|breadcrumb\|pagination\|modal\|drawer\|tooltip\|popover\|switch\|checkbox\|radio\|list\|collapse\|steps\|result\|spin\|alert\|segmented\|float-btn\|anchor\|affix\|cascader\|picker\|tree\|upload\|descriptions\|statistic\|empty)$/` | 5 | 1 |
| element | Element Plus / Element UI | `/^(el-[a-z][\w-]*\|is-[a-z][\w-]*)$/` | `/^el-(button\|menu\|menu-item\|sub-menu\|submenu\|container\|input\|select\|table\|form\|dialog\|scrollbar\|popper\|icon\|link\|row\|col\|card\|tabs\|dropdown\|header\|aside\|main\|breadcrumb\|tooltip\|switch\|pagination\|tag\|divider\|backtop\|avatar\|badge\|collapse\|tree\|upload\|checkbox\|radio\|date-editor\|loading-mask\|space\|text\|segmented\|affix\|anchor)$/` | 3 | 1 |
| mui | MUI (Material UI / Joy / Base) | `/^(Mui[A-Z]\w*-[\w-]+\|Mui-[a-zA-Z]+\|Private[A-Z]\w*-[\w-]+\|Joy[A-Z]\w*-[\w-]+\|Joy-[a-zA-Z]+\|base-[A-Z]\w*-[\w-]+\|Base[A-Z]\w*-[\w-]+)$/` | `/^(Mui\|Joy)[A-Z]\w*-root$/` | 3 | 1 |
| chakra | Chakra UI | `/^chakra-[a-z][\w-]*$/` | `/^chakra-[a-z][\w-]*$/` | 3 | 1 |
| vuetify | Vuetify | `/^v-[a-z][\w-]*$/` | `/^v-(application\|app\|btn\|app-bar\|navigation-drawer\|main\|list\|list-item\|card\|toolbar\|container\|sheet\|icon\|layout\|row\|col\|chip\|tabs\|menu\|overlay\|field\|text-field\|theme--light\|theme--dark\|locale--is-ltr)$/` | 5 | 2 |
| naive | Naive UI | `/^n-[a-z][\w-]*$/` | `/^n-(config-provider\|button\|layout\|layout-sider\|menu\|menu-item\|input\|select\|data-table\|card\|space\|icon\|scrollbar\|base-icon\|tabs\|dropdown\|popover\|grid\|gi\|form\|form-item\|switch\|tag\|breadcrumb\|message-container)$/` | 5 | 2 |
| prime | PrimeReact / PrimeVue / PrimeNG | `/^(p-[a-z]{2,}[\w-]*\|pi\|pi-[\w-]+)$/` | `/^p-(component\|button\|menubar\|menu\|panelmenu\|datatable\|inputtext\|dropdown\|select\|card\|toolbar\|sidebar\|drawer\|tabview\|tabs\|dialog\|link\|ink)$/` | 3 | 1；必须含 p-component |
| quasar | Quasar | `/^q-[a-z][\w-]*$/` | `/^q-(layout\|btn\|page\|page-container\|item\|drawer\|toolbar\|card\|header\|footer\|list\|icon\|tabs\|tab\|field\|input\|scrollarea\|focus-helper\|ripple\|avatar)$/` | 5 | 2 |
| tdesign | TDesign | `/^t-[a-z][\w-]*$/` | `/^t-(button\|layout\|menu\|head-menu\|default-menu\|input\|select\|table\|dialog\|card\|tabs\|space\|icon\|link\|menu__item\|submenu\|aside\|header\|content\|row\|col\|popup\|tag\|divider\|form\|form__item\|loading)$/` | 5 | 2；或 --td- 变量 |
| arco | Arco Design | `/^arco-[a-z][\w-]*$/` | `/^arco-[a-z][\w-]*$/` | 3 | 1 |
| vant | Vant | `/^van-[a-z][\w-]*$/` | `/^van-(button\|cell\|tabbar\|nav-bar\|icon\|popup\|field\|tabs\|tab\|grid\|image\|swipe\|search\|list\|loading\|hairline[\w-]*)$/` | 3 | 1 |
| layui | Layui | `/^layui-[a-z][\w-]*$/` | `/^layui-[a-z][\w-]*$/` | 3 | 1 |
| semi | Semi Design | `/^semi-[a-z][\w-]*$/` | `/^semi-[a-z][\w-]*$/` | 3 | 1 |
| iview | iView / View UI | `/^ivu-[a-z][\w-]*$/` | `/^ivu-[a-z][\w-]*$/` | 3 | 1 |
| nutui | NutUI | `/^nut-[a-z][\w-]*$/` | `/^nut-[a-z][\w-]*$/` | 3 | 1 |
| mantine | Mantine | `/^mantine-([A-Z][\w-]*\|[a-z][a-z-]+)$/` | `/^mantine-[A-Z]\w*-root$/` | 3 | 1 |
| radix-themes | Radix Themes | `/^(rt-[\w-]+\|radix-themes)$/` | `/^radix-themes$/` | 3 | 1 |
| fluent | Fluent UI | `/^(fui-[A-Z][\w-]*\|ms-[A-Z][\w-]*)$/` | `/^(fui-[A-Z]\w*\|ms-Fabric\|ms-Button)$/` | 3 | 1 |
| blueprint | Blueprint | `/^bp[3-6]-[\w-]+$/` | `/^bp[3-6]-[\w-]+$/` | 3 | 1 |
| carbon | Carbon | `/^(cds--\|bx--)[\w-]+$/` | `/^(cds--\|bx--)[\w-]+$/` | 3 | 1 |
| spectrum | Adobe Spectrum | `/^spectrum-[\w-]+$/` | `/^spectrum-[\w-]+$/` | 3 | 1 |
| angular-material | Angular Material / CDK / MDC | `/^(mat-[\w-]+\|mdc-[\w-]+\|cdk-[\w-]+\|mat-mdc-[\w-]+)$/` | `/^(mat-[\w-]+\|mdc-[\w-]+)$/` | 5 | 1 |
| kendo | Kendo UI | `/^k-[a-z][\w-]*$/` | `/^k-(widget\|button\|grid\|menu\|panelbar\|drawer\|input\|dropdown\|window\|toolbar\|tabstrip)$/` | 5 | 2 |
| daisyui | daisyUI | `/^(btn\|btn-[a-z]+\|navbar\|navbar-(start\|center\|end)\|menu\|menu-[a-z]+\|dropdown\|dropdown-content\|card\|card-body\|card-title\|drawer\|drawer-[a-z]+\|badge\|badge-[a-z]+\|join\|join-item\|swap\|tab\|tabs\|tabs-[a-z]+\|footer\|hero\|hero-content\|stat\|stats\|alert\|modal\|modal-box\|collapse\|collapse-[a-z]+\|divider\|avatar\|loading\|loading-[a-z]+)$/` | signal: daisyui | 0 |  |
| bootstrap | Bootstrap | (见 Bootstrap 词表) | signal: bootstrap | 0 |  |
| angular | Angular framework classes | `/^(ng-(star-inserted\|animating\|trigger[\w-]*\|untouched\|touched\|pristine\|dirty\|valid\|invalid\|pending\|submitted\|scope\|binding\|isolate-scope\|hide\|show\|enter\|leave)\|cdk-[\w-]+)$/` | signal: angular-any | 0 |  |
| vue-router | Vue Router link classes | `/^router-link-(exact-)?active$/` | signal: vue-any | 0 |  |
| stencil | Stencil hydrated class | `/^hydrated$/` | signal: webcomponents | 0 |  |
| icons:fontawesome | Font Awesome | `/^(fa\|fas\|far\|fab\|fal\|fad\|fat\|fa-[\w-]+)$/` | `/^(fa\|fas\|far\|fab\|fa-solid\|fa-regular\|fa-brands\|fa-light)$/` | 2 | 1 |
| icons:bootstrap-icons | Bootstrap Icons | `/^(bi\|bi-[\w-]+)$/` | `/^bi$/` | 2 | 1 |
| icons:material | Material Icons/Symbols | `/^(material-icons[\w-]*\|material-symbols-[\w-]+)$/` | `/^material-(icons\|symbols)[\w-]*$/` | 1 | 1 |
| icons:mdi | Material Design Icons | `/^(mdi\|mdi-[\w-]+)$/` | `/^mdi$/` | 2 | 1 |
| icons:iconfont | iconfont.cn | `/^(iconfont\|icon-[\w-]+)$/` | `/^iconfont$/` | 2 | 1 |
| icons:lucide | Lucide | `/^(lucide\|lucide-[\w-]+)$/` | `/^lucide$/` | 2 | 1 |
| icons:remix | Remix Icon | `/^ri-[\w-]+-(line\|fill)$/` | `/^ri-[\w-]+-(line\|fill)$/` | 2 | 1 |
| icons:glyphicon | Glyphicons | `/^(glyphicon\|glyphicon-[\w-]+)$/` | `/^glyphicon$/` | 2 | 1 |
| icons:tabler | Tabler Icons | `/^(ti\|ti-[\w-]+\|tabler-icon\|tabler-icon-[\w-]+)$/` | `/^(ti\|tabler-icon)$/` | 2 | 1 |
| icons:boxicons | Boxicons | `/^(bx\|bxs\|bxl\|bx-[\w-]+\|bxs-[\w-]+\|bxl-[\w-]+)$/` | `/^(bx\|bxs\|bxl)$/` | 2 | 1 |
| icons:iconify | Iconify | `/^(iconify\|iconify--[\w-]+)$/` | `/^iconify$/` | 1 | 1 |
| icons:octicons | GitHub Octicons (@primer/octicons index.js: `octicon octicon-${key}`) | `/^(octicon\|octicon-[\w-]+)$/` | `/^octicon$/` | 2 | 1 |
| icons:eva | Eva Icons (eva-icons style/eva-icons.css: .eva, .eva-*) | `/^(eva\|eva-[\w-]+)$/` | `/^eva$/` | 3 | 1 |

Bootstrap 词表（无前缀；仅当 Bootstrap 被检测到时归 library:bootstrap；只含组件/内容类，栅格和 helper 见 R3 的 BS_GRID / BS_HELPER）：

`/^(btn\|btn-[\w-]+\|btn-group[\w-]*\|btn-toolbar\|navbar\|navbar-[\w-]+\|nav\|nav-(link\|item\|tabs\|pills\|fill\|justified\|underline\|scroller)\|dropdown\|dropdown-[\w-]+\|dropup\|dropend\|dropstart\|card\|card-[\w-]+\|form-[\w-]+\|input-group[\w-]*\|invalid-feedback\|valid-feedback\|invalid-tooltip\|valid-tooltip\|is-valid\|is-invalid\|was-validated\|modal\|modal-[\w-]+\|fade\|show\|collapse\|collapsing\|collapsed\|alert\|alert-[\w-]+\|badge\|badge-[\w-]+\|breadcrumb\|breadcrumb-[\w-]+\|list-group\|list-group-[\w-]+\|list-unstyled\|list-inline\|list-inline-item\|pagination\|pagination-[\w-]+\|page-item\|page-link\|progress\|progress-[\w-]+\|spinner-(border\|grow)(-sm)?\|toast\|toast-[\w-]+\|tooltip\|tooltip-[\w-]+\|popover\|popover-[\w-]+\|carousel\|carousel-[\w-]+\|accordion\|accordion-[\w-]+\|offcanvas\|offcanvas-[\w-]+\|placeholder\|placeholder-[\w-]+\|table\|table-[\w-]+\|img-fluid\|img-thumbnail\|figure\|figure-[\w-]+\|lead\|display-[1-6]\|h[1-6]\|small\|mark\|initialism\|blockquote\|blockquote-[\w-]+\|close\|btn-close[\w-]*\|jumbotron[\w-]*\|custom-[\w-]+\|form-group\|media\|media-body\|nav-justified\|tab-content\|tab-pane\|active-indicator\|navbar-toggler-icon)$/`

Bootstrap **检测**仍用第 1 轮核查前的完整词表（组件 + 栅格 + helper），检测结果不受上面拆分影响：

`/^(btn\|btn-[\w-]+\|btn-group[\w-]*\|btn-toolbar\|navbar\|navbar-[\w-]+\|nav\|nav-(link\|item\|tabs\|pills\|fill\|justified\|underline\|scroller)\|dropdown\|dropdown-[\w-]+\|dropup\|dropend\|dropstart\|card\|card-[\w-]+\|container\|container-(fluid\|sm\|md\|lg\|xl\|xxl)\|row\|row-cols-[\w-]+\|col\|col-[\w-]+\|g-[0-5]\|g[xy]-[0-5]\|g-(sm\|md\|lg\|xl\|xxl)-[0-5]\|offset-[\w-]+\|form-[\w-]+\|input-group[\w-]*\|invalid-feedback\|valid-feedback\|invalid-tooltip\|valid-tooltip\|is-valid\|is-invalid\|was-validated\|modal\|modal-[\w-]+\|fade\|show\|collapse\|collapsing\|collapsed\|alert\|alert-[\w-]+\|badge\|badge-[\w-]+\|breadcrumb\|breadcrumb-[\w-]+\|list-group\|list-group-[\w-]+\|list-unstyled\|list-inline\|list-inline-item\|pagination\|pagination-[\w-]+\|page-item\|page-link\|progress\|progress-[\w-]+\|spinner-(border\|grow)(-sm)?\|toast\|toast-[\w-]+\|tooltip\|tooltip-[\w-]+\|popover\|popover-[\w-]+\|carousel\|carousel-[\w-]+\|accordion\|accordion-[\w-]+\|offcanvas\|offcanvas-[\w-]+\|placeholder\|placeholder-[\w-]+\|table\|table-[\w-]+\|img-fluid\|img-thumbnail\|figure\|figure-[\w-]+\|lead\|display-[1-6]\|h[1-6]\|small\|mark\|initialism\|blockquote\|blockquote-[\w-]+\|close\|btn-close[\w-]*\|jumbotron[\w-]*\|custom-[\w-]+\|form-group\|media\|media-body\|embed-responsive[\w-]*\|ratio\|ratio-[\w-]+\|nav-justified\|tab-content\|tab-pane\|active-indicator\|navbar-toggler-icon\|stretched-link\|vstack\|hstack\|clearfix\|visually-hidden(-focusable)?\|sr-only(-focusable)?\|focus-ring\|icon-link[\w-]*)$/`

### R2b. 第三方组件 / 插件 / 小部件（library；判定顺序在 R2 组件库之前，紧跟 R1 及 R4 前两条）

library 的含义 = UI 组件库 + 第三方组件/插件/小部件/图标库 + 被检测到的 CSS/后台框架自带的类。门槛：无 = 前缀本身是品牌名，直接生效；anchor = 本站（tech run）必须至少有一个 token 匹配该正则；tech = 必须检测到该技术。命中 token 若整体或最后一段 `looksRandom` → hash:lib-prefixed-random。来源 = 核对过类名的 npm 包文件（npm pack，2026-12-11 的最新版）或实测 DOM（非 npm 的厂商脚本）。

| id | 名称 | token 正则 | 门槛 | 来源 |
|---|---|---|---|---|
| docsearch | Algolia DocSearch | `/^DocSearch(-[\w-]+)?$/` | 无 | @docsearch/css@5.2.0 dist/style.* (.DocSearch-Button-Container) |
| osano | Osano consent manager | `/^osano-cm-[\w-]+$/` | 无 | 实测 DOM：B-emotion-react-prod-1 body > div.osano-cm-window |
| onetrust | OneTrust cookie consent | `/^(onetrust-[\w-]+\|optanon-[\w-]+)$/` | 无 | 实测 DOM：5 个站点的 OneTrust SDK（onetrust-pc-dark-filter 等） |
| onetrust | OneTrust cookie consent (ot-*) | `/^ot-[\w-]+$/` | anchor `/^(onetrust-[\w-]+\|optanon-[\w-]+)$/` | 同上；ot- 太短，须本站同时有 onetrust-/optanon- 类 |
| cookieyes | CookieYes | `/^cky-[\w-]+$/` | 无 | 实测 DOM：B-bootstrap-prod-1 body > div.cky-overlay / .cky-consent-container |
| cookieconsent | Osano cookieconsent (open source) | `/^cc-[\w-]+$/` | anchor `/^cc-(window\|revoke\|banner)$/` | cookieconsent@3.1.1 src/cookieconsent.js (class="cc-window ...") |
| iubenda | iubenda | `/^iubenda-[\w-]+$/` | 无 | 实测 DOM：B-less-prod-2 a.iubenda-cs-uspr-link（iubenda 约定的钩子类） |
| hubspot | HubSpot forms / banner | `/^hbspt-[\w-]+$/` | 无 | 实测 DOM：B-styled-components-prod-1 div#first-news-free-signup-form.hbspt-form |
| hubspot | HubSpot forms (hs-*) | `/^hs-[\w-]+$/` | anchor `/^(hbspt-[\w-]+\|hs-form)$/` | 同上；hs- 太短，须本站同时有 hbspt-*/hs-form |
| marketo | Marketo Forms 2.0 | `/^mkto[A-Z][\w-]*$/` | 无 | 实测 DOM：C-mui-material-prod-1 form#mktoForm_1206.mktoForm |
| recaptcha | Google reCAPTCHA | `/^(g-recaptcha[\w-]*\|grecaptcha-[\w-]+)$/` | 无 | 实测 DOM：A-vue-prod-2 div.g-recaptcha（reCAPTCHA v2 文档约定的容器类） |
| carbon-ads | Carbon Ads | `/^carbon-[\w-]+$/` | anchor `/^carbon-poweredby$/` | 实测 DOM：B-bootstrap-official div#carbonads > … .carbon-poweredby（carbon- 也可能是手写词，须有 carbon-poweredby） |
| atwho | At.js | `/^atwho-[\w-]+$/` | 无 | at.js@1.5.4 dist/js/jquery.atwho.js (<div class="atwho-container">) |
| swiper | Swiper | `/^swiper(-[\w-]+)?$/` | 无 | swiper@14.5.0 swiper-bundle.css (.swiper-button-prev) |
| slick | slick carousel | `/^slick-[\w-]+$/` | anchor `/^slick-(slider\|track\|list\|slide)$/` | slick-carousel@2.0.0 slick/slick.css (.slick-slide) |
| owl | Owl Carousel | `/^owl-[\w-]+$/` | anchor `/^owl-(carousel\|stage\|stage-outer\|item)$/` | owl.carousel@2.3.4 dist/assets/owl.carousel.css (.owl-carousel) |
| splide | Splide | `/^splide(__[\w-]+\|--[\w-]+)?$/` | 无 | @splidejs/splide@4.1.4 dist/css/splide.min.css (.splide__track) |
| glide | Glide.js | `/^glide(__[\w-]+\|--[\w-]+)?$/` | anchor `/^glide__(track\|slides)$/` | @glidejs/glide@3.7.1 dist/css/glide.core.css (.glide__slides)；单横线的 glide-xxx 不是 Glide.js |
| lightbox2 | Lightbox2 | `/^(lightbox\|lightboxOverlay\|lb-[\w-]+)$/` | anchor `/^lightboxOverlay$/` | lightbox2@2.12.0 dist/css/lightbox.css (.lightboxOverlay, .lb-*) |
| plyr | Plyr | `/^plyr(__[\w-]+\|--[\w-]+)?$/` | 无 | plyr@3.8.5 src/sass (.plyr__controls) |
| flowplayer | Flowplayer | `/^(flowplayer\|fp-[\w-]+)$/` | anchor `/^flowplayer$/` | flowplayer@7.2.7 dist/flowplayer.min.js (".fp-duration") |
| aos | AOS (animate on scroll) | `/^aos-(init\|animate)$/` | 无 | aos@2.3.4 src/sass/_core.scss (.aos-animate) |
| lazyload | lazysizes / lazyload 插件 | `/^(lazyload\|lazyloading\|lazyloaded)$/` | 无 | lazysizes@5.3.2 lazysizes.min.js (lazyClass:"lazyload", loadedClass:"lazyloaded") |
| wpbakery | WPBakery Page Builder (js_composer) | `/^(vc_[\w-]+\|wpb_[\w-]+\|wpb-[\w-]+)$/` | anchor `/^(wpb_wrapper\|vc_row)$/` | 实测 DOM：B-styled-components-prod-1 div.vc_row > div.wpb_wrapper（非 npm 插件） |
| apexcharts | ApexCharts | `/^apexcharts[\w-]*$/` | 无 | apexcharts@8.10.0 src/modules/tooltip (.apexcharts-tooltip-arrow) |
| highcharts | Highcharts | `/^highcharts-[\w-]+$/` | 无 | highcharts@13.1.1 (highcharts-tooltip) |
| mapbox-gl | Mapbox GL JS | `/^mapboxgl-[\w-]+$/` | 无 | mapbox-gl@3.37.0 dist/mapbox-gl.css (.mapboxgl-ctrl-top-left) |
| maplibre-gl | MapLibre GL JS | `/^maplibregl-[\w-]+$/` | 无 | maplibre-gl@6.22.0 (.maplibregl-ctrl-top-left) |
| leaflet | Leaflet | `/^leaflet-[\w-]+$/` | anchor `/^leaflet-(container\|pane\|control-container)$/` | leaflet@1.9.4 dist/leaflet.css (.leaflet-control-zoom) |
| jsvectormap | jsVectorMap | `/^jvm-[\w-]+$/` | anchor `/^jvm-(container\|tooltip\|zoom-btn)$/` | jsvectormap@1.7.0 src/scss/jsvectormap.scss (.jvm-zoomin) |
| select2 | Select2 | `/^select2(-[\w-]+)?$/` | 无 | select2@4.2.0 src/scss/core.scss (.select2-container) |
| flatpickr | flatpickr | `/^flatpickr(-[\w-]+)?$/` | 无 | flatpickr@4.6.13 dist/flatpickr.css (.flatpickr-calendar) |
| tippy | Tippy.js | `/^tippy-[\w-]+$/` | 无 | tippy.js@6.3.7 dist/*.css (.tippy-box) |
| overlayscrollbars | OverlayScrollbars | `/^os-(scrollbar\|theme\|size-observer\|trinsic-observer\|viewport\|padding\|content\|environment\|host)([\w-]*)$/` | 无 | overlayscrollbars@2.17.1 styles/overlayscrollbars.css (.os-scrollbar-handle, .os-theme-light) |
| pace | PACE progress bar | `/^pace(-[\w-]+)?$/` | anchor `/^pace-(progress\|activity)$/` | pace-js@1.3.1 pace-theme-default.css (.pace-progress) |
| react-tabs | react-tabs | `/^react-tabs(__[\w-]+)?(--[\w-]+)?$/` | 无 | react-tabs@6.1.3 esm/components/TabPanel.js (DEFAULT_CLASS="react-tabs__tab-panel") |
| rc-components | react-component (rc-*, antd 底层) | `/^rc-[a-z][\w-]*$/` | anchor `/^ant-[a-z][\w-]*$/` | rc-footer@0.6.8 assets/index.css (.rc-footer)；须本站有 ant- 类 |
| codemirror | CodeMirror 6 | `/^cm-[\w-]+$/` | anchor `/^cm-(editor\|content\|line\|scroller\|gutters)$/` | @codemirror/view@6.44.3 dist/index.js (".cm-content") |
| codemirror5 | CodeMirror 5 | `/^CodeMirror(-[\w-]+)?$/` | 无 | codemirror@5.65.21 src/display/Display.js ("CodeMirror-lines") |
| monaco | Monaco editor | `/^monaco-[\w-]+$/` | 无 | 实测 DOM：C-react-aria-components-prod-1 body.monaco-enable-motion、.monaco-editor（monaco 其余无前缀类未收录） |
| prosemirror | ProseMirror / Tiptap | `/^(ProseMirror(-[\w-]+)?\|tiptap)$/` | 无 | prosemirror-view@1.44.3 src/input.ts ("ProseMirror-focused")；@tiptap/core@3.35.2 src/Editor.ts (className = 'tiptap') |
| sandpack | Sandpack (CodeSandbox) | `/^sp-[\w-]+$/` | anchor `/^sp-(wrapper\|layout\|stack\|code-editor\|cm\|preview-container)$/` | @codesandbox/sandpack-react@2.20.0 dist/index.mjs (THEME_PREFIX = "sp") |
| highlight.js | highlight.js | `/^hljs(-[\w-]+)?$/` | 无 | highlight.js@11.12.0 styles/*.css (.hljs-keyword) |
| shiki | Shiki | `/^shiki$/` | 无 | @shikijs/core@4.6.1 dist/index.mjs (class: `shiki ${themeName}`) |
| prism | Prism line-numbers 插件 | `/^line-numbers-rows$/` | 无 | prismjs@1.30.0 plugins/line-numbers (.line-numbers-rows)；Prism 的 token 类见元素级规则 |
| filament | Filament (CSS hook classes) | `/^fi-[\w-]+$/` | tech: filament | Filament 文档 packages/support/docs/05-style-customization.md: "All hook classes are prefixed with `fi-`" |
| nebular | Nebular (nb- 前缀类) | `/^nb-[\w-]+$/` | tech: nebular | @nebular/theme@17.0.0 fesm2022/nebular-theme.mjs |

未收录：ECharts（echarts@6.1.0 不给 DOM 加默认类，只有 `_echarts_instance_` 属性）；WordPress 核心类（wp-block-*、is-style-*、has-*-color；第 1 轮人工把 `is-style-post-grid-4`、`has-post-thumbnail` 标为 semantic，边界未定，暂不改）；图标库见 R2 表的 icons:*。

**元素级规则**（`elementSig(同元素其他类, 标签)` 进入 annotate 的缓存键）：

- Nebular 宿主：检测到 nebular，且元素标签以 nb- 开头或同元素有 ≥2 个 `/^(appearance\|status\|shape\|size)-[a-z]+$/` 类时，token 属于 @nebular/theme 的 host-binding 类表（124 个，@nebular/theme@17.0.0: fesm2022/nebular-theme.mjs "class.<name>" host bindings）→ library:nebular；
- Prism：本站 `token` 类 ≥3 次（signal prism），且同元素有 `token` 时，`token` 与同元素的小写词 `/^[a-z][a-z-]*$/` → library:prism（prismjs@1.30.0 prism.js: `classes: ['token', o.type]`）。

**框架词表**（在 R3 原子类之后判定，框架自带的工具类仍归 atomic）：检测到 adminlte / tabler 时，token 在该框架发布的 CSS 类表中 → library:adminlte / library:tabler。类表由 `scripts/measure/build_vendor_vocab.py` 从 npm 包生成到 `lib/vendor_vocab.mjs`：

- adminlte: 436 个类，admin-lte@4.10.5: dist/css/adminlte.css minus bootstrap@5.3.9 dist/css/bootstrap.css
- tabler: 2932 个类，@tabler/core@1.8.2: dist/css/tabler.css, dist/css/tabler-flags.css, dist/css/tabler-payments.css, dist/css/tabler-socials.css minus bootstrap@5.3.9 dist/css/bootstrap.css
- nebular: 124 个类，@nebular/theme@17.0.0: fesm2022/nebular-theme.mjs "class.<name>" host bindings

### R3. 原子类（优先级 3）

（下列为 JS 源码原文：字符串常量里的 `\\` 即正则中的 `\`；TW_STRONG 由前面几个片段拼成。）

- **TW_COLOR** = `'(?:slate\|gray\|grey\|zinc\|neutral\|stone\|red\|orange\|amber\|yellow\|lime\|green\|emerald\|teal\|cyan\|sky\|blue\|indigo\|violet\|purple\|fuchsia\|pink\|rose\|mauve\|olive\|mist\|taupe)-(?:50\|[1-9]00\|950)(?:\\/\\d+)?\|white\|black\|transparent\|current\|inherit'`
- **TW_NUM** = `'\\d+(?:\\.\\d+)?\|\\d+\\/\\d+\|px\|full\|screen\|auto\|min\|max\|fit\|none\|svh\|lvh\|dvh\|svw\|lvw\|dvw\|prose\|0\\.5\|1\\.5\|2\\.5\|3\\.5'`
- **TW_SIZE** = `'3xs\|2xs\|xs\|sm\|md\|lg\|xl\|[2-9]xl\|base'`
- **TW_ARB** = `'\\[.+\\]\|\\(--[\\w-]+\\)'`
- **TW_SPACING_PREFIX** = `'-?(?:m\|mx\|my\|mt\|mr\|mb\|ml\|ms\|me\|p\|px\|py\|pt\|pr\|pb\|pl\|ps\|pe\|gap\|gap-x\|gap-y\|space-x\|space-y\|w\|h\|min-w\|min-h\|max-w\|max-h\|size\|inset\|inset-x\|inset-y\|top\|right\|bottom\|left\|start\|end\|translate-x\|translate-y\|z\|order\|basis\|indent\|scroll-m[trblxyse]?\|scroll-p[trblxyse]?\|columns\|leading\|tracking\|rotate\|scale\|scale-x\|scale-y\|skew-x\|skew-y\|opacity\|duration\|delay\|line-clamp\|grid-cols\|grid-rows\|col-span\|row-span\|col-start\|col-end\|row-start\|row-end\|border\|border-[trblxyse]\|rounded\|rounded-[trblse]{1,2}\|ring\|ring-offset\|outline\|outline-offset\|divide-x\|divide-y\|underline-offset\|decoration\|stroke\|blur\|brightness\|contrast\|grayscale\|hue-rotate\|invert\|saturate\|sepia\|backdrop-blur\|backdrop-brightness\|backdrop-opacity\|drop-shadow\|shadow\|text\|font\|bg\|from\|via\|to\|fill\|accent\|caret\|placeholder\|aspect\|flex\|grow\|shrink\|auto-cols\|auto-rows\|origin\|perspective)'`
- **TW_STRONG** = `new RegExp('^(?:${TW_SPACING_PREFIX})-(?:${TW_NUM}\|${TW_SIZE}\|${TW_COLOR}\|${TW_ARB})$')`
- **TW_PREFIX_KEYWORD** = `/^(items-(start\|end\|center\|baseline\|stretch)\|justify-(start\|end\|center\|between\|around\|evenly\|stretch\|normal)\|justify-items-\w+\|justify-self-\w+\|content-(start\|end\|center\|between\|around\|evenly\|stretch\|baseline\|normal\|none)\|self-(auto\|start\|end\|center\|stretch\|baseline)\|place-(content\|items\|self)-\w+\|text-(left\|center\|right\|justify\|start\|end\|ellipsis\|clip\|wrap\|nowrap\|balance\|pretty)\|font-(thin\|extralight\|light\|normal\|medium\|semibold\|bold\|extrabold\|black\|sans\|serif\|mono)\|overflow(-[xy])?-(auto\|hidden\|clip\|visible\|scroll)\|overscroll(-[xy])?-(auto\|contain\|none)\|cursor-(auto\|default\|pointer\|wait\|text\|move\|help\|not-allowed\|none\|grab\|grabbing\|col-resize\|row-resize\|zoom-in\|zoom-out)\|whitespace-(normal\|nowrap\|pre\|pre-line\|pre-wrap\|break-spaces)\|object-(contain\|cover\|fill\|none\|scale-down\|center\|top\|bottom\|left\|right)\|leading-(none\|tight\|snug\|normal\|relaxed\|loose)\|tracking-(tighter\|tight\|normal\|wide\|wider\|widest)\|shadow-(sm\|md\|lg\|xl\|2xl\|inner\|none\|xs)\|rounded(-[trblse]{1,2})?-(none\|sm\|md\|lg\|xl\|2xl\|3xl\|4xl\|full\|xs)\|transition-(all\|colors\|opacity\|shadow\|transform\|none)\|ease-(linear\|in\|out\|in-out)\|animate-(spin\|ping\|pulse\|bounce\|none)\|flex-(row\|col\|row-reverse\|col-reverse\|wrap\|nowrap\|wrap-reverse\|1\|auto\|initial\|none)\|list-(none\|disc\|decimal\|inside\|outside)\|select-(none\|text\|all\|auto)\|pointer-events-(none\|auto)\|align-(baseline\|top\|middle\|bottom\|text-top\|text-bottom\|sub\|super)\|table-(auto\|fixed)\|origin-(center\|top\|top-right\|right\|bottom-right\|bottom\|bottom-left\|left\|top-left)\|aspect-(square\|video\|auto)\|will-change-\w+\|touch-\w+\|snap-\w+\|mix-blend-\w+\|bg-(cover\|contain\|center\|no-repeat\|repeat\|fixed\|local\|scroll\|clip-\w+\|gradient-to-\w+\|linear-to-\w+\|none\|origin-\w+\|top\|bottom\|left\|right)\|decoration-(solid\|double\|dotted\|dashed\|wavy\|clone\|slice)\|box-(border\|content)\|float-(left\|right\|none\|start\|end)\|clear-(left\|right\|both\|none)\|break-(before\|after\|inside)-\w+\|sr-only\|outline-(dashed\|dotted\|double\|none\|hidden)\|ring-inset\|text-(xs\|sm\|base\|lg\|xl\|[2-9]xl))$/`
- **TW_VARIANT** = `/^(?:[!@\w.\-[\]&>*~+=()'"#%,/]+:)+[^:]+$/`
- **ARB_PROP** = `/^\[[a-z-]+:.+\]$/`
- **TW_ARB_ANY** = `/^-?[a-z][a-z0-9]*(?:-[a-z0-9]+)*-(?:\[\S+\]\|\(--[\w-]+\))(?:\/(?:\d+(?:\.\d+)?\|\[\S+\]\|\(--[\w-]+\)))?$/`
- **TW_MODIFIER** = `/^(.+?)\/(\d+(?:\.\d+)?\|\[[^\]\s]+\]\|\(--[\w-]+\))$/`
- **TW_GRADIENT_POS** = `/^(from\|via\|to)-\d+(\.\d+)?%$/`
- **TW_NAMED_GROUP** = `/^((group\|peer)\/[\w-]+\|@container(\/[\w-]+)?)$/`
- **BS_UTIL** = `/^(d(-(sm\|md\|lg\|xl\|xxl\|print))?-(none\|inline\|inline-block\|block\|grid\|inline-grid\|table\|table-row\|table-cell\|flex\|inline-flex)\|[mp][trblxyse]?(-(sm\|md\|lg\|xl\|xxl))?-(n?[0-5]\|auto)\|[mp][atrblsexy]?(-(sm\|md\|lg\|xl\|xxl))?-(n?\d{1,2}\|auto)\|(justify-content\|align-items\|align-self\|align-content)(-(sm\|md\|lg\|xl\|xxl))?-(start\|end\|center\|between\|around\|evenly\|baseline\|stretch)\|flex(-(sm\|md\|lg\|xl\|xxl))?-(row\|column\|row-reverse\|column-reverse\|wrap\|nowrap\|wrap-reverse\|fill\|grow-[01]\|shrink-[01])\|fw-(bold\|bolder\|semibold\|medium\|normal\|light\|lighter)\|fs-[1-6]\|fst-(italic\|normal)\|lh-(1\|sm\|base\|lg)\|text-(start\|end\|center\|left\|right\|wrap\|nowrap\|truncate\|break\|lowercase\|uppercase\|capitalize\|decoration-[\w-]+\|opacity-\d+)\|text-(sm\|md\|lg\|xl\|xxl)-(start\|center\|end\|left\|right)\|[wh]-(25\|50\|75\|100\|auto)\|m[wh]-100\|v[wh]-100\|min-v[wh]-100\|gap-[0-5]\|row-gap-[0-5]\|column-gap-[0-5]\|rounded(-[0-5]\|-circle\|-pill\|-top\|-end\|-bottom\|-start)*\|shadow(-sm\|-lg\|-none)?\|position-(static\|relative\|absolute\|fixed\|sticky)\|(top\|bottom\|start\|end)-(0\|50\|100)\|translate-middle(-[xy])?\|overflow-(auto\|hidden\|visible\|scroll)\|overflow-[xy]-(auto\|hidden\|visible\|scroll)\|float(-(sm\|md\|lg\|xl\|xxl))?-(start\|end\|none\|left\|right)\|order(-(sm\|md\|lg\|xl\|xxl))?-([0-5]\|first\|last)\|opacity-(0\|25\|50\|75\|100)\|border(-(top\|end\|bottom\|start))?(-0)?\|border-[1-5]\|user-select-(all\|auto\|none)\|pe-(none\|auto)\|z-(0\|1\|2\|3\|n1)\|object-fit-[\w-]+\|align-(baseline\|top\|middle\|bottom\|text-bottom\|text-top)\|font-monospace\|text-bg-[\w-]+\|link-[\w-]+\|bg-gradient\|bg-opacity-\d+\|text-opacity-\d+\|text-truncate\|text-muted\|text-reset\|font-weight-(bold\|bolder\|normal\|light\|lighter)\|font-italic\|elevation-\d+\|text-(h[1-6]\|subtitle-[12]\|body-[12]\|button\|caption\|overline\|medium-emphasis\|high-emphasis\|disabled)\|justify-space-(between\|around\|evenly)\|align-center\|justify-center\|q-(pa\|pt\|pb\|pl\|pr\|px\|py\|ma\|mt\|mb\|ml\|mr\|mx\|my)-(none\|xs\|sm\|md\|lg\|xl\|auto)\|q-gutter-[\w-]+)$/`
- **BS_GRID** = `/^(col-(xs\|sm\|md\|lg\|xl\|xxl)(-(\d{1,2}\|auto))?\|col-(\d{1,2}\|auto)\|col-(xs\|sm\|md\|lg\|xl)-(offset\|push\|pull)-\d{1,2}\|offset-((xs\|sm\|md\|lg\|xl\|xxl)-)?\d{1,2}\|row-cols-((sm\|md\|lg\|xl\|xxl)-)?(\d\|auto))$/`
- **BS_HELPER** = `/^(container\|container-(fluid\|sm\|md\|lg\|xl\|xxl)\|row\|col\|g-[0-5]\|g[xy]-[0-5]\|g[xy]?-(sm\|md\|lg\|xl\|xxl)-[0-5]\|clearfix\|visually-hidden(-focusable)?\|sr-only(-focusable)?\|stretched-link\|vstack\|hstack\|vr\|ratio\|ratio-[\w-]+\|embed-responsive[\w-]*\|focus-ring(-[\w-]+)?\|icon-link[\w-]*\|fixed-(top\|bottom)\|sticky-((sm\|md\|lg\|xl\|xxl)-)?(top\|bottom)\|hidden-(xs\|sm\|md\|lg\|print)\|visible-(xs\|sm\|md\|lg\|print)(-[\w-]+)?\|pull-(left\|right)\|center-block\|text-hide)$/`
- **UNO_SHORT** = `/^-?[mp](a\|[xytrblse])?\d+(\.\d+)?$/`
- **WEAK_UTIL** = `/^-?(bg\|text\|border\|ring\|ring-offset\|outline\|fill\|stroke\|from\|via\|to\|divide\|decoration\|accent\|caret\|placeholder\|shadow\|font\|rounded\|leading\|tracking\|z\|w\|h\|min-w\|max-w\|min-h\|max-h\|size\|gap\|p[xytrblse]?\|m[xytrblse]?\|inset\|top\|left\|right\|bottom\|animate\|duration\|ease\|delay\|opacity\|translate-[xy]\|rotate\|scale\|grid-cols\|col-span\|aspect\|columns\|line-clamp\|blur\|backdrop-blur\|drop-shadow\|order)-[a-z0-9][\w.\/-]*$/`
- **PANDA** = `/^[a-z]+(_[a-z]+)?_[\w.%-]+$/`

variant 判定（`isVariantToken`）：先试 TW_VARIANT；不中时在方括号/圆括号之外按 `:` 切分，≥2 段且每段非空、前缀段只含 `[!@\w.\-[\]&>*~+=()'"#%,/:^$|]` 也算 variant（如 `[&::-webkit-details-marker]:hidden`）。
- **TW_KEYWORDS**（精确匹配；其中 container/group/peer/table/hidden/block/inline/collapse/border/rounded/shadow 这类歧义词只在“原子类站点”才算原子类）= `new Set(('flex inline-flex grid inline-grid block inline-block inline hidden contents flow-root table table-row table-cell list-item relative absolute fixed sticky static isolate truncate italic not-italic underline overline line-through no-underline uppercase lowercase capitalize normal-case visible invisible collapse grow shrink grow-0 shrink-0 sr-only not-sr-only antialiased subpixel-antialiased rounded border shadow outline ring transition transform filter blur backdrop-filter group peer prose ordinal slashed-zero tabular-nums lining-nums proportional-nums oldstyle-nums diagonal-fractions stacked-fractions break-words break-all break-keep break-normal resize resize-none appearance-none outline-none shadow-none ring-0 border-0 border-solid border-dashed border-dotted border-none container mx-auto').split(' '))`

`atomicRule` 判定顺序：variant 前缀 → 任意属性 `[prop:value]` → TW_KEYWORDS → TW_STRONG → TW_PREFIX_KEYWORD → TW_ARB_ANY → TW_GRADIENT_POS / TW_NAMED_GROUP → BS_UTIL（Bootstrap/Vuetify/Quasar 工具类）→ BS_GRID（所有站点）→ BS_HELPER（仅 Bootstrap 站点）→ UNO_SHORT（仅 UnoCSS 站点）→ PANDA（仅 Panda 站点）→ WEAK_UTIL（仅原子类站点：检测到 tailwind/unocss/bootstrap/vuetify/quasar/panda）→ TW_MODIFIER（去掉 `/修饰` 后本身是原子类）。

### R4. 其余

- （紧跟 R1 之后判定）站点 emotion 用了自定义 cache key（`style[data-emotion]` 的 key，非 css/mantine/chakra/mui/emotion/tss/cx）时，`<key>-<4–8 位小写字母数字且含数字>` → hash:emotion-keyed；检测到自定义前缀的 Mantine 时，`<前缀>-<大写开头>` → library:mantine；
- （紧跟 R1 之后判定）同一元素上有 styled-components componentId（`SC_COMPONENT` = `/(^|-)sc-(?=[A-Za-z0-9]*[A-Z0-9])[A-Za-z0-9]{5,}(-\d+)?$/`）时，4–8 个纯字母且首字母之后含大写的 token（styled-components `generateAlphabeticName` 生成名，如 `dwoKmg`）→ hash:styled-components-generated；同元素上碰巧是 `isActive` 这类驼峰语义类会被误判（已知）；
- 整个 token `looksRandom` → hash:random-looking；按 `-`/`_` 切分后任一段（长度≥6）`looksRandom` → hash:random-segment；
- 库前缀 token 的最后一段 `looksRandom` → hash:lib-prefixed-random（如 mantine-1x2y3z）；
- 同形态短哈希族（站点级，用 tech run 中本会归 semantic 的 token 计算，结果存进 analysis.json 的 tech.families，三个 run 共用）：token 形态 `/^[-_A-Za-z0-9]{2,24}$/`；(1) 共享数字后缀族：≥20 个不同 token 以同一个 2–3 位数字串结尾，且 ≥50% 的词干不透明（≤3 字符，或首字符后有大写/数字，或以 _/- 开头）→ 该后缀且词干不透明的 token 归 hash:family-shared-suffix（来源：@react-spectrum/s2@1.9.0 style/style-macro.ts 给每个类追加 POSTFIX = version.replace(/[0.]/g,'') = '19'）；(2) 计数器族：≥10 个 `/^([A-Za-z]{1,3})(\d{2,})$/` 共享字母前缀且 ≥50% 的数 n 有 n+1 → hash:family-counter（来源：jss@10.10.0 src/utils/createGenerateId.js 的 minify 格式 `${prefix || 'c'}${moduleId}${jssId}${ruleCounter}`）；
- 否则 → semantic。

### R5. id 分类（按顺序，命中即 auto）

| 子规则 | 正则 |
|---|---|
| radix | `/^radix-/` |
| headlessui | `/^headlessui-/` |
| react-aria | `/^react-aria\d*-/` |
| base-ui | `/^base-ui-/` |
| reka/radix-vue | `/^(reka\|radix-vue)-/` |
| react-useid-colon(18-19.0) | `/(^\|[^\w:]\|\b):(r[0-9a-v]+\|R[0-9a-v]*(H[0-9a-v]+)?):(?![A-Za-z0-9:])/` |
| react-useid-guillemet(19.1) | `/«(r[0-9a-v]+\|R[0-9a-v]*(H[0-9a-v]+)?)»/` |
| react-useid-underscore(19.2+) | `/(^\|[-:«])_(r_[0-9a-v]+\|R_[0-9a-v]*(H[0-9a-v]+)?)_($\|[-:»_])/` |
| mui | `/^mui-.*\d/` |
| mantine | `/^mantine-([rR][0-9a-v]+\|[a-z0-9]{6,})($\|-)/` |
| rc | `/^rc[_-].*\d/` |
| el-id | `/^el-id-\d+-\d+/` |
| vue-useid(3.5) | `/(^\|[-_])v-\d+(-\d+)*($\|[-_])/` |
| primevue/primereact | `/^p[rv]_id_\d+/` |
| bootstrap-vue | `/^__BVID__\d+/` |
| angular-material/cdk | `/^(mat\|cdk\|mat-mdc)-[\w-]*\d+$/` |
| ember | `/^ember\d+$/` |
| solid-uniqueid | `/(^\|[-_])cl-\d+($\|[-_])/` |
| uuid | `/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i` |
| long-hex | `/(^\|[^0-9a-f])[0-9a-f]{12,}($\|[^0-9a-f])/i` |
| 4+digits | `/\d{4,}/` |

上表未命中时（第 1 轮核查后新增）：

- random-segment(>=8)：按 `-` `_` `.` `:` 切分后有一段 ≥8 个字母数字、同时含字母和数字、且 `looksRandom`（字母间夹数字且 ≥2 个数字，或大小写翻转率 ≥0.4）→ auto（不含数字的驼峰 id 如 `goToTSABtn` 不受影响）；
- random-family（站点级，存进 tech.families.idTemplates）：把 id 中最后一个 ≥6 字符、含字母和数字、且不是「单词+≤4 位数字」的段替换成 `*` 得到模板（模板除 `*` 外 ≥3 字符）；同一模板 ≥3 个不同 id，且这些段去掉公共前缀/后缀后平均可变长度 ≥4 → 该模板的 id 归 auto（如 `uid_*`；`panel1a-header`/`panel2a-header` 只变 1 个字符，不算）。

仍未命中 → semantic（其中以 `-数字/_数字`（1–3 位）结尾的另标 `semantic:counter-suffix`，仍计为语义 id）。

### R6. 骨架识别（lib/skeleton.js，页面内与离线共用同一函数）

```js
function skeletonCore(recs, docW, docH) {
  const UTIL_PREFIX = /^-?(shadow|bg|text|border|ring|from|to|via|fill|stroke|outline|decoration|divide|accent|caret|placeholder|p[xytrblse]?|m[xytrblse]?|w|h|min-w|max-w|min-h|max-h|size|z|top|left|right|bottom|inset|gap|space-[xy]|font|leading|tracking|rounded|opacity|duration|delay|ease|translate-[xy]|rotate|scale|grid-cols|col-span|row-span|order|basis|items|justify|self|place|overflow|cursor|select|pointer-events|transition|animate|backdrop|blur|brightness|drop-shadow|d|fw|fs|lh|align|elevation)-/;
  function skelWord(token) {
    if (token.includes(':') || token.includes('[') || UTIL_PREFIX.test(token)) return null; // atomic utilities (e.g. shadow-nav) are not structure hints
    const words = token.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z]+/).filter(Boolean);
    // in-page widgets, not app shell: tab bars (ant-tabs-nav, el-tabs__nav, nav-tabs), pagination
    if (words.some(w => w === 'tab' || w === 'tabs' || w === 'tablist' || w.startsWith('pagination') || w === 'pager')) return null;
    for (const w of words) {
      if (w === 'sider') return 'sider';
      if (w.includes('sidebar')) return 'sidebar';
      if (w.includes('layout')) return 'layout';
      if (w.startsWith('menu') || w.endsWith('menu')) return 'menu';
      if (w.startsWith('nav') || w.endsWith('nav')) return 'nav';
    }
    return null;
  }
  const n = recs.length;
  const ic = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    if (recs[i].it && recs[i].v) ic[i] += 1;
    if (recs[i].p >= 0) ic[recs[i].p] += ic[i];
  }
  const totalIC = n ? ic[0] : 0;
  const kids = recs.map(() => []);
  for (let i = 1; i < n; i++) if (recs[i].p >= 0) kids[recs[i].p].push(i);
  const anc = new Array(n);
  const match = new Array(n).fill(null);
  for (let i = 0; i < n; i++) {
    const r = recs[i];
    const pa = r.p >= 0 ? anc[r.p] : 0;
    const role = ((r.a && r.a.role) || '').toLowerCase().trim().split(/\s+/)[0];
    let flag = pa;
    if (r.t === 'main' || role === 'main') flag |= 1;
    if (r.t === 'article' || role === 'article') flag |= 2;
    if (r.t === 'section') flag |= 4;
    anc[i] = flag;
    if (!r.v || !ic[i]) continue;
    if (r.t === 'nav' || role === 'navigation') match[i] = 'landmark:nav';
    else if ((r.t === 'header' && !(pa & 7)) || role === 'banner') match[i] = 'landmark:header';
    else if (r.t === 'aside' && !(pa & 2)) match[i] = 'landmark:aside';
    else if (r.c) {
      // inside <article>/[role=article] only sidebar/sider words count (content-level menus/navs are not app shell)
      for (const tok of r.c.split(' ')) { const w = skelWord(tok); if (w && (!(pa & 2) || w === 'sidebar' || w === 'sider')) { match[i] = 'class:' + w; break; } }
    }
  }
  const roots = [], guards = [];
  const docArea = Math.max(1, docW * docH);
  function wrapperReason(i) {
    const b = recs[i].b; const area = b ? (b[2] * b[3]) / docArea : 0;
    if (area >= 0.6) return 'area=' + area.toFixed(2);
    if (match[i].startsWith('class:') && totalIC >= 20 && ic[i] / totalIC >= 0.9) return 'interactive_share=' + (ic[i] / totalIC).toFixed(2);
    return null;
  }
  const stack = n ? [0] : [];
  while (stack.length) {
    const i = stack.pop();
    if (match[i]) {
      const w = wrapperReason(i);
      if (!w) { roots.push(i); continue; }
      guards.push({ i, rule: match[i], reason: w, tag: recs[i].t, c: (recs[i].c || '').slice(0, 80) });
    }
    for (let k = kids[i].length - 1; k >= 0; k--) stack.push(kids[i][k]);
  }
  // Fallback (only when no landmark/class root was found): visually fixed/sticky app bars.
  //   fixed-top-bar : position fixed|sticky, top<=10px, width>=90% of doc width, height<=160px, >=2 visible interactive
  //   fixed-side-bar: position fixed|sticky, left<=10px, height>=500px, width<=400px, >=3 visible interactive
  if (!roots.length) {
    const st2 = n ? [0] : [];
    while (st2.length) {
      const i = st2.pop();
      const r = recs[i], b = r.b;
      let rule = null;
      if (r.v && (r.ps === 'f' || r.ps === 's') && b) {
        if (b[1] <= 10 && b[2] >= 0.9 * docW && b[3] <= 160 && ic[i] >= 2) rule = 'fallback:fixed-top-bar';
        else if (b[0] <= 10 && b[3] >= 500 && b[2] <= 400 && ic[i] >= 3) rule = 'fallback:fixed-side-bar';
      }
      if (rule) { match[i] = rule; roots.push(i); continue; }
      for (let k = kids[i].length - 1; k >= 0; k--) st2.push(kids[i][k]);
    }
  }
  roots.sort((a, b) => a - b);
  const sk = new Array(n).fill(-1);
  const rootSet = new Set(roots);
  for (let i = 0; i < n; i++) {
    if (rootSet.has(i)) sk[i] = i;
    else if (recs[i].p >= 0 && sk[recs[i].p] >= 0) sk[i] = sk[recs[i].p];
  }
  return {
    roots: roots.map(i => ({ i, rule: match[i], tag: recs[i].t, c: (recs[i].c || '').slice(0, 80), b: recs[i].b, ic: ic[i] })),
    guards, sk, totalIC,
  };
}
```

### R7. 检测阈值常量

- Tailwind: `{"strongVars":5,"shareWithVars":0.05,"shareNoVars":0.3,"minTokens":30}`
- 框架覆盖率低于 0.05 记为 minor（如第三方小部件里的 Preact），不进入 by_tech 分组。
<!-- RULES:END -->

## 7. 耗时与存储（试点实测）

10 个试点站、并发 3：墙钟 2 分 04 秒；单站 25–40 s，平均 31.8 s（含两次 5 s 间隔）。每站原始数据平均约 2.2 MB（最大 3.7 MB）。
按此估算 100 站约 18–25 分钟、约 250 MB（推测：大站/慢站会更长，单站上限 240 s）。

正式运行实测（2026-12-11）：108 站、并发 3，墙钟 24 分钟（03:35:34–03:59:33）；`duration_s` 均值 39.0 s，范围 20–151 s（networkidle 30 s 内没达到的站会更慢）；`raw/`（不含 `_pilot`）共 141 MB。

## 8. Playwright MCP ref 一致性

- `npm view @playwright/mcp version` = **0.0.87**（2026-12-11）。该包的 `cli.js` 只是调用 `playwright-core/lib/coreBundle` 的 `tools.decorateMCPCommand`，依赖 `playwright-core 1.66.0-alpha-2026-12-10`。
  本机已装的 playwright-core 1.63.0 自带同一个 MCP 服务器入口（`lib/entry/mcp.js`）。按约束不另装 Playwright/浏览器，所以**没有运行 npm 上的 @playwright/mcp 0.0.87**，而是用 1.63 自带的 MCP 服务器做对照。
- 1.63 的 MCP `browser_snapshot` 实现（coreBundle `captureSnapshot`）就是 `page.ariaSnapshot({mode:"ai"})`；本脚本每个 run 都用这个 API 存 `aria_ai.yml`。
- `mcp_verify.mjs`：npx 式 stdio 启动 `node playwright-core/lib/entry/mcp.js --headless --isolated --no-sandbox --executable-path <已装 chromium> --viewport-size 1440x900`，
  发 JSON-RPC `initialize` → `tools/list` → `tools/call browser_navigate` → 等 8 s → `browser_snapshot`，与独立浏览器里 `page.ariaSnapshot({mode:'ai'})` 对比。
  （`--no-sandbox`：MCP 服务器默认开启 Chromium 沙箱，本容器不支持；采集脚本用的 Playwright 库默认本来就不开沙箱。）
  试点结果（`raw/_pilot/_mcp_verify/mcp_verify.json`）：react.dev 两边文本**完全相同**（442 个 ref 全一致）；element-plus 按钮页去掉 ref 后结构完全相同、979 个节点全部对齐，
  但只有 24% 的 ref 相同——因为 MCP 的 `browser_navigate` 返回时已经取过一次快照，ref 按会话递增分配并缓存在元素上，晚渲染出来的一个按钮在 MCP 会话里拿到 e1491，之后节点整体偏移。
  结论：ref 生成算法一致，**ref 编号取决于本会话此前的快照历史和渲染时序**。
- 指标：AI 快照按行解析为节点（role、name、`/url:`），只取带 ref 的节点，按 `role|name|url`（重复加序号）对齐：
  `st12_ref_align_ratio`（对齐率）、`st12_ref_same_ratio`（对齐上的节点里 ref 相同的比例）、`st12_ref_inter_same_ratio`（只看交互角色）；
  `st13_*` 为 run1 与 run3 最终快照；`rt_*` 为 **run3 同一会话内**导航前快照与导航往返后快照（最贴近 agent 实际：拿着旧 ref 在 SPA 里跳转再回来还能不能用）。
  ref 无法离线映射回 DOM 元素，所以 ref 指标是**整页**口径，不分骨架。

## 9. site_metrics.csv 列说明

基本：`site_id,url,group,expected_tech,role` 来自输入；`expected_tech_all`、`input_site_ids` 来自 `data/sites_dedup_map.csv`（`--dedup-map` 可改路径）：一个被去重的页面代表的全部预期技术和输入 site_id（如 headlessui.com 同时代表 @headlessui/react 与 @headlessui/vue），无映射时等于本行的 expected_tech / site_id；`status`（ok/partial/blocked/failed/timeout）、`reason`、`duration_s`（整站耗时，含 2×5 s 间隔）、`run3_status`、
`pre_steps_failed`、`http_status`、`networkidle_r1/r2`（1=真的到达 networkidle）、`screenshot_mode_r1`、`errors`（各 run 非致命错误）。

技术栈：`tech_detected`（全部非 minor 技术，`;` 分隔，by_tech 用它分组）、`tech_framework`、`tech_meta_framework`、`tech_styling`、`tech_ui`、`tech_icons`、`tech_other`（jQuery、generator:*）、
`tech_minor`、`tech_coverage`、`tech_versions`（版本/推断）、`tech_weak`（弱判定）、`tech_evidence`（JSON：每个技术的证据计数）、`css_preprocessor`（恒为 undetectable）。

页面：`elements`（记录的元素数，含 shadow 内，不含 svg 内部）、`open_shadow_roots`、`iframes`、`svg_internal_skipped`、`dom_truncated`（超过 8 万元素截断）、`doc_height`、`ax_method`。

前缀约定：`pg_`=全页（run1），`sk_`=骨架（run1）。
- `{pg,sk}_cls_elements, _tokens_inst, _tokens_uniq`；`{pg,sk}_cls_{hash,library,atomic,semantic}_{inst,inst_ratio,uniq,uniq_ratio}`（§5.1）。
- `{pg,sk}_id_with_id`（有 id 的元素数）、`_auto`、`_auto_ratio`、`_semantic_ratio`（分母=有 id 的元素）、`_auto_rules`（auto 子规则计数）。
- `{pg,sk}_it_visible`、`_invisible`、`_fake_buttons`、`_fake_ratio`、`_testid_ratio`、`_testid_ext_ratio`、`_named_ratio`、`_namesrc_{aria-label,aria-labelledby,contents,title,alt,label,placeholder,value_implicit,other}`、
  `_btnlink`、`_btnlink_nameless`、`_btnlink_nameless_ratio`、`_nameless_btnlink_of_interactive`（无名 button/link / 有 AX 的交互元素）、`_fake_generic`、`_fake_generic_ratio`（AX role 为 generic/none/presentation 或 ignored 的假按钮 / 可见交互元素）、
  `_id_ratio`、`_nonauto_id_ratio`、`_nonhash_class_ratio`、`_semantic_class_ratio`、`_link_href_ratio`、`_shadow_ratio`、`_ax_ignored`（§5.3）。
- 骨架：`sk_rules`、`sk_roots`、`sk_guards`（被防护跳过的容器：规则@标签(原因)）、`sk_elements`（骨架内元素数）、`sk_inter_share`。

稳定性：`st12_`=run1↔run2，`st13_`=run1↔run3；第二段 `sk`/`ski`/`pgi` 为元素集合（§5.6）；后缀：
`n_a,n_b,matched,align_ratio,ambiguous_ratio,id_change_rate,id_pairs,id_auto_change_rate,id_semantic_change_rate,class_elem_change_rate,class_token_change_rate,class_{hash,library,atomic,semantic}_token_change_rate,aria_elem_change_rate,aria_attr_change_rate,data_elem_change_rate,data_attr_change_rate,datav_elem_change_rate,name_change_rate,name_pairs`。
`st12_aria_snapshot_changed_line_ratio`、`st13_aria_snapshot_changed_line_ratio`；ref：`st12_ref_align_ratio, st12_ref_same_ratio, st12_ref_inter_same_ratio, st13_ref_same_ratio, st13_ref_inter_same_ratio, rt_ref_align_ratio, rt_ref_same_ratio, rt_ref_inter_same_ratio`（§8）。
空值 = 分母为 0 或该 run 不存在/不合格（例如 run3 not_spa）。

by_tech.csv / by_group.csv：对 site_metrics 中所有数值列，在每个分组内给 `n`（有值的站点数）、`median`、`min`、`max`，以及 `n_sites_in_group` 和站点列表。
分组：`ALL`、每个检测到的技术（一个站点可属多组）、`no-framework-detected`；by_group 按输入的 group 列（去重页面在 group 内只算一次），另加 `expected:<expected_tech>` 分组，去重页面计入它代表的每个预期技术。只纳入 status 为 ok/partial/timeout 且有分析结果的站点。

## 10. 已知局限 / 需要知道的口径决定

- 指标的“主测量”是 run1；run2/run3 只用于稳定性。
- 文本对齐 key 用 textContent 式文本（不含 script/style、含隐藏文本），截 60 字符；容器元素文本相同前缀时靠序号对齐（`ambiguous_ratio` 量化了这一点）。
- 可见性不考虑被祖先 overflow 裁掉或被遮挡的情况。
- closed shadow root 无法统计；iframe 内容不统计。
- 默认 UA 含 `HeadlessChrome`，部分站点可能因此拦截——按要求不伪装，记为 blocked。
- Sass/Less/Stylus 不可检测；vanilla-extract、Panda、shadcn/ui、daisyUI、Ark 为弱判定（推测）。
- `looksRandom` 是启发式：全小写的随机串（如部分 styled-components 生成类）无法与单词区分，会落入 semantic；核查样本用于量化这类误差。
- Tailwind 无变量时的 0.30 阈值、框架 minor 的 0.05 阈值、骨架 wrapper 的 60%/90% 阈值都是依据 10 个试点设定的，全量后应复核。

## 11. 变更记录

### 2026-12-11 第 1 轮核查 → 规则修改

依据：`results/classifier_audit.csv`（盲审 200 个 token；与分类器一致的：hash 50/50、library 48/50、atomic 48/50、semantic 28/50；26 个不一致，见 `results/classifier_audit_summary.md`），
以及报告 agent 指出的两处误判（随机 id 被判成语义 id；`sc-_r_0_-a` 被判 semantic）。按通用规则修改，不是只给这 26 个 token 打补丁；新增前缀和词表都核对过来源（§6 R2b 的「来源」列）。
`ANALYSIS_VERSION` 1 → 2。修改前的正则原文都抄在下表「修改前」列。各类别 token 实例数和语义 id 数量在修改前后的变化见 `logs/measure-qa.md` §7。

| # | 规则 | 修改前 | 修改后 | 触发的核查结果 |
|---|---|---|---|---|
| a1 | 第三方组件/插件/小部件前缀表（新增 `THIRD_PARTY`；判定顺序见 f） | 无（这些类落到 semantic） | 47 条，门槛分「无 / anchor / tech」三种，正则与来源见 §6 R2b | DocSearch-*、osano-cm-*、ot-*、mkto*、atwho-*、swiper-*、mapboxgl-*、apexcharts-*、fp-*（Flowplayer）、fi-*（Filament） |
| a2 | 图标库（R2 `LIBS` 新增两条） | 无 | `icons:octicons` `/^(octicon\|octicon-[\w-]+)$/`（anchor `octicon`，≥2 个）；`icons:eva` `/^(eva\|eva-[\w-]+)$/`（anchor `eva`，≥3 个） | octicon-git-branch |
| a3 | 后台/CSS 框架词表（新增，R3 之后判定） | 无 | 检测到 adminlte（`--lte-*` 变量 ≥5 或 `data-lte-*` 属性）/ tabler（`--tblr-*` 变量 ≥20）时，token 在 `lib/vendor_vocab.mjs` 的类表中 → library；类表由 `build_vendor_vocab.py` 从 admin-lte@4.10.5、@tabler/core@1.8.2 的 dist CSS 减去 bootstrap@5.3.9 的类生成 | sidebar-menu（AdminLTE）、flag-country-gb（Tabler flags） |
| a4 | Nebular 宿主修饰类（新增，元素级） | 无 | 检测到 nebular，且元素是 nb-* 标签或同元素有 ≥2 个 `/^(appearance\|status\|shape\|size)-[a-z]+$/` 时，@nebular/theme@17.0.0 的 124 个 host-binding 类 → library:nebular | size-medium、icon-end |
| a5 | Prism token（新增，元素级） | 无 | 本站 `token` ≥3 次，且同元素有 `token` 时，`token` 与同元素小写词 `/^[a-z][a-z-]*$/` → library:prism | 核查样本里没有；Prism 是生成代码高亮类的第三方插件，按 a 的通用规则一并处理 |
| a6 | Filament 检测（新增） | 无 | ≥10 个 `fi-*` token 且 ≥2 个不同布局钩子类（`fi-body`、`fi-layout`、`fi-sidebar`…）→ tech `filament`；此时 `fi-*` → library:filament | fi-account-widget-main |
| b1 | Mantine 哈希（R1） | `/^m_[0-9a-f]{8}$/` | `/^m_[0-9a-f]{7,8}$/`（@mantine/core@9.9.1 styles.css：8 位 437 个、7 位 34 个） | m_870c4af（7 位，曾被 PANDA 规则判 atomic） |
| b2 | Panda 检测计数（tech.mjs） | `if (/^[a-z]+(_[a-z]+)?_[\w.%-]+$/.test(tok) && /^(d\|p[xytrbl]?\|m[xytrbl]?\|c\|bg\|w\|h\|gap\|fs\|fw\|ai\|jc\|flex\|pos\|z\|rounded\|bdr\|op\|ov\|ta\|lh)_/.test(tok)) st.panda++;` | `if (!hr && /^[a-z]+(_[a-z]+)?_[\w.%-]+$/.test(tok) && /^(d\|p[xytrbl]?\|m[xytrbl]?\|c\|bg\|w\|h\|gap\|fs\|fw\|ai\|jc\|flex\|pos\|z\|rounded\|bdr\|op\|ov\|ta\|lh)_/.test(tok)) st.panda++;`（命中 R1 哈希的 token 不算 Panda 形态） | B-jss-prod-1、C-mantine-core-official 的 panda-css 误检（来自 `m_<hex>`）随之消失 |
| b3 | 同形态短哈希族（新增，站点级，semantic 之前最后一步） | 无 | 共享数字后缀族 → hash:family-shared-suffix；计数器族 → hash:family-counter（条件与来源见 §5.1、§6 R4；常量 `{ shape: /^[-_A-Za-z0-9]{2,24}$/, minSuffix: 20, minCounter: 10, counter: /^([A-Za-z]{1,3})(\d{2,})$/ }`） | oh19、Tj19、c0235 |
| c1 | Tailwind 任意值（新增） | 只有 TW_STRONG 里固定前缀接受 TW_ARB `'\\[.+\\]\|\\(--[\\w-]+\\)'`；`will-change-\w+` 不接受逗号 | TW_ARB_ANY `/^-?[a-z][a-z0-9]*(?:-[a-z0-9]+)*-(?:\[\S+\]\|\(--[\w-]+\))(?:\/(?:\d+(?:\.\d+)?\|\[\S+\]\|\(--[\w-]+\)))?$/`（任意前缀 + `[...]`/`(--var)` + 可选 `/修饰`） | will-change-[transform,opacity] |
| c2 | Tailwind 修饰与命名组（新增） | 无 | TW_MODIFIER `/^(.+?)\/(\d+(?:\.\d+)?\|\[[^\]\s]+\]\|\(--[\w-]+\))$/`（去掉修饰后本身是原子类）；TW_GRADIENT_POS `/^(from\|via\|to)-\d+(\.\d+)?%$/`；TW_NAMED_GROUP `/^((group\|peer)\/[\w-]+\|@container(\/[\w-]+)?)$/` | 同类：text-3xl/[1.1]、group/card、@container |
| c3 | variant 判定 | 只用 TW_VARIANT `/^(?:[!@\w.\-[\]&>*~+=()'"#%,/]+:)+[^:]+$/` | TW_VARIANT 不中时按括号外的 `:` 切分（`isVariantToken`），支持 `[&::-webkit-details-marker]:hidden` | 同类 |
| c4 | UnoCSS 无横线间距（新增，仅 UnoCSS 站点） | 无 | UNO_SHORT `/^-?[mp](a\|[xytrblse])?\d+(\.\d+)?$/`（@unocss/preset-mini@66.14.0 rules.mjs：`/^pa?()-?(.+)$/`、`/^ma?()-?(.+)$/` 等） | p2、m1（核查 low） |
| d1 | Bootstrap 组件词表 BOOTSTRAP_LIB | `/^(btn\|btn-[\w-]+\|btn-group[\w-]*\|btn-toolbar\|navbar\|navbar-[\w-]+\|nav\|nav-(link\|item\|tabs\|pills\|fill\|justified\|underline\|scroller)\|dropdown\|dropdown-[\w-]+\|dropup\|dropend\|dropstart\|card\|card-[\w-]+\|container\|container-(fluid\|sm\|md\|lg\|xl\|xxl)\|row\|row-cols-[\w-]+\|col\|col-[\w-]+\|g-[0-5]\|g[xy]-[0-5]\|g-(sm\|md\|lg\|xl\|xxl)-[0-5]\|offset-[\w-]+\|form-[\w-]+\|input-group[\w-]*\|invalid-feedback\|valid-feedback\|invalid-tooltip\|valid-tooltip\|is-valid\|is-invalid\|was-validated\|modal\|modal-[\w-]+\|fade\|show\|collapse\|collapsing\|collapsed\|alert\|alert-[\w-]+\|badge\|badge-[\w-]+\|breadcrumb\|breadcrumb-[\w-]+\|list-group\|list-group-[\w-]+\|list-unstyled\|list-inline\|list-inline-item\|pagination\|pagination-[\w-]+\|page-item\|page-link\|progress\|progress-[\w-]+\|spinner-(border\|grow)(-sm)?\|toast\|toast-[\w-]+\|tooltip\|tooltip-[\w-]+\|popover\|popover-[\w-]+\|carousel\|carousel-[\w-]+\|accordion\|accordion-[\w-]+\|offcanvas\|offcanvas-[\w-]+\|placeholder\|placeholder-[\w-]+\|table\|table-[\w-]+\|img-fluid\|img-thumbnail\|figure\|figure-[\w-]+\|lead\|display-[1-6]\|h[1-6]\|small\|mark\|initialism\|blockquote\|blockquote-[\w-]+\|close\|btn-close[\w-]*\|jumbotron[\w-]*\|custom-[\w-]+\|form-group\|media\|media-body\|embed-responsive[\w-]*\|ratio\|ratio-[\w-]+\|nav-justified\|tab-content\|tab-pane\|active-indicator\|navbar-toggler-icon\|stretched-link\|vstack\|hstack\|clearfix\|visually-hidden(-focusable)?\|sr-only(-focusable)?\|focus-ring\|icon-link[\w-]*)$/` | `/^(btn\|btn-[\w-]+\|btn-group[\w-]*\|btn-toolbar\|navbar\|navbar-[\w-]+\|nav\|nav-(link\|item\|tabs\|pills\|fill\|justified\|underline\|scroller)\|dropdown\|dropdown-[\w-]+\|dropup\|dropend\|dropstart\|card\|card-[\w-]+\|form-[\w-]+\|input-group[\w-]*\|invalid-feedback\|valid-feedback\|invalid-tooltip\|valid-tooltip\|is-valid\|is-invalid\|was-validated\|modal\|modal-[\w-]+\|fade\|show\|collapse\|collapsing\|collapsed\|alert\|alert-[\w-]+\|badge\|badge-[\w-]+\|breadcrumb\|breadcrumb-[\w-]+\|list-group\|list-group-[\w-]+\|list-unstyled\|list-inline\|list-inline-item\|pagination\|pagination-[\w-]+\|page-item\|page-link\|progress\|progress-[\w-]+\|spinner-(border\|grow)(-sm)?\|toast\|toast-[\w-]+\|tooltip\|tooltip-[\w-]+\|popover\|popover-[\w-]+\|carousel\|carousel-[\w-]+\|accordion\|accordion-[\w-]+\|offcanvas\|offcanvas-[\w-]+\|placeholder\|placeholder-[\w-]+\|table\|table-[\w-]+\|img-fluid\|img-thumbnail\|figure\|figure-[\w-]+\|lead\|display-[1-6]\|h[1-6]\|small\|mark\|initialism\|blockquote\|blockquote-[\w-]+\|close\|btn-close[\w-]*\|jumbotron[\w-]*\|custom-[\w-]+\|form-group\|media\|media-body\|nav-justified\|tab-content\|tab-pane\|active-indicator\|navbar-toggler-icon)$/`（去掉栅格与 helper） | col-md-10、sr-only 曾归 library |
| d2 | Bootstrap 栅格 / helper（新增，atomic） | 包含在 d1 旧词表里（library） | BS_GRID `/^(col-(xs\|sm\|md\|lg\|xl\|xxl)(-(\d{1,2}\|auto))?\|col-(\d{1,2}\|auto)\|col-(xs\|sm\|md\|lg\|xl)-(offset\|push\|pull)-\d{1,2}\|offset-((xs\|sm\|md\|lg\|xl\|xxl)-)?\d{1,2}\|row-cols-((sm\|md\|lg\|xl\|xxl)-)?(\d\|auto))$/`（所有站点）；BS_HELPER `/^(container\|container-(fluid\|sm\|md\|lg\|xl\|xxl)\|row\|col\|g-[0-5]\|g[xy]-[0-5]\|g[xy]?-(sm\|md\|lg\|xl\|xxl)-[0-5]\|clearfix\|visually-hidden(-focusable)?\|sr-only(-focusable)?\|stretched-link\|vstack\|hstack\|vr\|ratio\|ratio-[\w-]+\|embed-responsive[\w-]*\|focus-ring(-[\w-]+)?\|icon-link[\w-]*\|fixed-(top\|bottom)\|sticky-((sm\|md\|lg\|xl\|xxl)-)?(top\|bottom)\|hidden-(xs\|sm\|md\|lg\|print)\|visible-(xs\|sm\|md\|lg\|print)(-[\w-]+)?\|pull-(left\|right)\|center-block\|text-hide)$/`（仅 Bootstrap 站点） | 同上 |
| d3 | Bootstrap 检测（tech.mjs） | 用 d1 旧词表计数 | 改用 `BOOTSTRAP_DETECT_VOCAB`（= d1 旧词表原文），检测结果不变 | —（只拆 d1 时实测有 4 个站点丢失 Bootstrap 检测，故保留） |
| d4 | BS_UTIL 的 display 断点 | `/^(d(-(sm\|md\|lg\|xl\|xxl))?-(none\|inline\|inline-block\|block\|grid…` | `/^(d(-(sm\|md\|lg\|xl\|xxl\|print))?-(none\|inline\|inline-block\|block\|grid…`（加 `print`） | 同类：d-print-none |
| e1 | class 中的 React useId（新增，R1） | styled-components 规则 `/(^\|-)sc-([A-Za-z0-9]{5,})(-\d+)?$/` 不接受 useId | `styled-components-useid` `new RegExp('(^\|-)sc-(${USEID_COLON}\|${USEID_GUILLEMET}\|${USEID_UNDERSCORE})(-[\\w-]+)?$')`；`react-useid-embedded` `new RegExp('(^\|[^\\w:])${USEID_COLON}(?![A-Za-z0-9:])\|${USEID_GUILLEMET}\|(^\|[-:«])${USEID_UNDERSCORE}($\|[-:»_])')`（片段常量 USEID_COLON `':(?:r[0-9a-v]+\|R[0-9a-v]*(?:H[0-9a-v]+)?):'`、USEID_GUILLEMET `'«(?:r[0-9a-v]+\|R[0-9a-v]*(?:H[0-9a-v]+)?)»'`、USEID_UNDERSCORE `'_(?:r_[0-9a-v]+\|R_[0-9a-v]*(?:H[0-9a-v]+)?)_'`） | 报告 agent：B-styled-components-official `sc-_r_0_-a`（run3）/ `sc-_R_1anrdb_-a`（run1/2） |
| e2 | 随机 id（新增，R5 末尾） | ID_RULES 未命中即 semantic | `random-segment(>=8)`：某段 ≥8 个字母数字、含数字且 `looksRandom`；`random-family`：同模板 ≥3 个 id、随机段平均可变长度 ≥4（§6 R5） | 报告 agent：ADM-filament、A-lit-prod-2 的随机 id |
| f | `classifyToken` 判定顺序 | R1 hash → sc 生成名 → emotion key → Mantine 前缀 → R2 组件库 → R3 atomic → random-looking → random-segment → semantic | R1 hash → sc 生成名 → emotion key → Mantine 前缀 → **R2b 第三方前缀表** → **Nebular 宿主 / Prism（元素级）** → R2 组件库 → R3 atomic → **AdminLTE/Tabler 词表** → random-looking → random-segment → **同形态族** → semantic | — |

未改、待定：WordPress 核心类（第 1 轮人工把 `is-style-post-grid-4`、`has-post-thumbnail` 标为 semantic，`logs/classifier-audit.md` 第 5 点说边界未定）；Radix Themes 的 `sm:rt-r-px-7`（核查给 low library，现在仍按 variant 归 atomic）。
与第 1 轮 low 置信标注相反的两处：Bootstrap `container`（核查标 library，按 README「栅格算 atomic」的约定现在归 atomic）；HubSpot `hs-form-field`、`hs-banner-optimization-animation`（核查标 semantic，现在归 library:hubspot）。
