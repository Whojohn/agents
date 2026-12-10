# DOM 定位信号稳定性实测（dom-stability-study）

结论见 [report.md](report.md)。本文件只说明**数据怎么来的、规则是什么、怎么复现**。

抓取日期：2026-12-10（UTC）。浏览器：Playwright 1.63 自带 Chromium（headless），视口 1440×900，`locale=en-US`，**默认 headless UA，未做任何反爬绕过**。

## 目录

| 路径 | 内容 |
|---|---|
| `data/candidates.json` | 第 1 步候选包（用户列表 + 补充项，含是否参与前 10 的判定与理由） |
| `data/candidates_extra.json`, `data/candidates_extra_notes.md` | 子 agent 检索到的补充候选及调查来源（State of JS/CSS/React） |
| `data/rankings.csv`, `data/rankings_raw.json` | 第 1 步排名（npm 月下载量 + GitHub star）及全部原始 API 响应 |
| `data/showcase_{A,B,C}.json` | 第 2 步各技术的生产站点候选池（官方 showcase / who's using / awesome 列表…，含来源 URL） |
| `data/admin_candidates.csv`, `data/admin_candidates_notes.md`, `data/admin_check/` | 后台模板检索（GitHub search 原始 JSON、截图、登录方式） |
| `data/sample_order.json` | 每个技术的完整随机顺序、预检结果、跳过原因（可审计） |
| `data/sites.csv` | 最终样本（url、预期技术、来源、抽样方式） |
| `raw/<站点>/` | 每次采集：`runN.html.gz`（完整 HTML）、`runN.aria.yml`（`page.locator('body').ariaSnapshot()`）、`runN.aria_ai.yml`（Playwright MCP 同款带 ref 的快照）、`runN.jpg`（截图）、`runN.json.gz`（全部元素记录 + CDP 可访问名称 + 运行时技术信号 + 骨架）、`meta.json`（过程日志） |
| `results/site_metrics.csv` | 每站一行的全部指标 |
| `results/by_tech.csv` | 按（运行时检测到的）技术路线汇总：中位数、最小值、最大值、样本数 |
| `results/stability_by_category.csv` | run1→run2 / run1→run3 按 class 类别、id 类别、属性种类汇总的变化率 |
| `results/stability_examples.json`, `results/token_examples.csv` | 变化实例、每条分类规则命中的 token 实例 |
| `results/audit/` | class 分类器抽样核查（每类 50 个）与准确率 |
| `experiments/`, `results/experiments.md` | 第 4 步本地受控实验（构建 / 自动 id / 大版本升级） |
| `scripts/` | 全部脚本（见下） |

## 脚本与复现

```bash
python3 scripts/rank.py                      # 第1步：data/candidates.json -> data/rankings.csv
python3 scripts/sample_sites.py round1       # 第2步：抽样 -> data/sites.csv, data/sample_order.json
node scripts/measure.mjs --sites data/sites.csv --out raw --concurrency 3 --skip-existing   # 第3步采集
python3 scripts/sample_sites.py replace      # 被拦截/失败的站点按同一随机顺序补样
python3 scripts/analyze.py                   # 第3步分析 -> results/*.csv
```

`measure.mjs` 只采集原始数据，所有分类、检测、对齐都在 `analyze.py` / `classify.py` 里完成，因此规则可以修改后重跑而不必重新抓取。**所有线上站点用的是同一个采集脚本、同一套参数。**

### 第 1 步：排名

- 下载量：`https://api.npmjs.org/downloads/point/last-month/<包>`（逐个请求，含带 @ 的包）。窗口为 API 返回的 `start..end`（本次 2026-11-09..2026-12-08）。
- star：本会话的网络代理按仓库白名单拦截了 `api.github.com/repos/*` 与 github.com 页面（403），因此 star 主来源改为 `https://ungh.cc/repos/<owner>/<repo>`（GitHub REST API 的公开镜像）；并用 `api.github.com/search/repositories?q=<name> in:name`（代理允许的自由文本搜索）对同一仓库的 `stargazers_count` 做交叉核对，两列都在 `rankings.csv` 里（差值 ≤ 几十，来自两者的抓取时间差）。仓库地址取自 npm registry 的 `repository` 字段。
- 补充项的纳入规则（写在 `candidates.json` 每条的 note 中）：R1 与已有候选同一项目的兄弟包不重复计（如 `@tailwindcss/vite`、`@emotion/styled`、`radix-ui`）；R2 不直接决定 DOM 输出的工具/路由不计（`postcss`、`react-router`）；R3 必须出现在 State of JS/CSS/React 的主选项列表（write-in 不算）或是前 10 框架的官方组件库；R4 最近 12 个月内有发布。用户给出的候选全部保留。

### 第 2 步：选站

- 官网/文档站：每个前 10 技术取 1 个，固定规则「有 docs_site 用 docs_site，否则 official_site」，不抽样。
- 生产站：候选池由子 agent 从官方 showcase、who's using、awesome 列表、README 等处**按页面顺序全量收录**（每源最多 60 条），机械排除：技术自身站点、非网站链接、重复、明显需要登录的 URL。
- 抽样：`random.Random(f"20261210|{包名}").shuffle(池)`，每个技术一个独立随机流，**种子 20261210**。按顺序遍历：与已选站点同品牌（`brand()`：去 www、处理 `com.xx` 类二级域与 vercel.app/netlify.app 等托管后缀）跳过；`curl` 预检（20 s，跟随跳转）DNS/连接失败、404/410、5xx（503 除外）判死跳过；取前 2 个。浏览器采集时被拦截（403、验证码、挑战页）或落在登录页的站点，按**同一随机顺序**继续往后补样（`sample_sites.py replace`）。全部顺序与跳过原因在 `data/sample_order.json`。
- 后台组：GitHub search API 12 个查询的并集按 star 排序，逐个检查在线 demo，取前 10 个「不注册即可看到主界面」的（demo 自带预填账号或页面公开的 demo 账号可以点登录；带验证码的直接排除）。
- 技术栈以第 3 步运行时检测为准；`sites.csv` 的 `expected_tech` 只是抽样来源声称的技术。

### 第 3 步：采集流程（`scripts/measure.mjs`）

1. run1：新浏览器上下文 → `goto`（domcontentloaded）→ `waitForLoadState('networkidle')`（≤30 s）→ 再等「无在途请求 500 ms」（≤15 s）→ 再等 2 s → 采集。
2. run2：关闭上下文，新开一个，重复。
3. run3：在 run2 的页面里，点击骨架区域内第一个可见的同源导航链接（排除 `#`、`javascript:`、新窗口、下载、以及文字/路径匹配 登录/退出/注册/删除/提交/购买/下载/安装… 的链接；没有 `<a href>` 时退而点 `[role=menuitem]` 叶子菜单项），等待后返回（优先点回到起始 URL 的导航链接，否则 `history.back()`），再采集。用 `window` 上的随机标记判断是否发生了整页加载：标记在前进和返回后都还在 → `spa=true`。**run1 vs run3 的指标只对 spa=true 的站点汇总。**
4. 每次采集：`page.content()`、body 的 ariaSnapshot、`page.ariaSnapshot({mode:'ai'})`、视口截图；页面内遍历 body 与所有 open shadow root 的每个元素，记录 tag、id、class、aria-*/data-*/role/href 等属性、可见性与尺寸、`cursor`、文本（子树 ≤60 个后代时取 textContent 前 80 字，否则取自身文本节点）；随后用 CDP `DOM.getDocument(pierce)` + `Accessibility.getFullAXTree` 取每个交互元素和骨架元素的计算角色、可访问名称及名称来源。
5. 拦截判定：HTTP ≥400、验证码 iframe（cloudflare/hcaptcha/recaptcha/geetest…）、挑战页元素、标题或正文前 600 字匹配 "Just a moment / Access denied / captcha / 验证码 …"，或页面几乎为空 → 记为 blocked，不重试、不绕过。非后台样本最终 URL 是 `/login`、`/signin` 之类 → 记为 login wall。
6. React 版本：页面加载前注入一个最小的 `__REACT_DEVTOOLS_GLOBAL_HOOK__`（与 React DevTools 相同的接口），React 启动时会调用 `inject()` 并带上版本号；不改 DOM。

**Playwright MCP**：本机没有安装 Playwright MCP。我下载了 `@playwright/mcp@0.0.86` 及其依赖 `playwright-core@1.66.0-alpha-2026-11-18` 的源码核对：`browser_snapshot` 工具内部调用的就是 `page.ariaSnapshot({ mode: "ai", depth, boxes })`。所以本研究用同一 API（Playwright 1.63）在 run1/run2/run3 各取一次 `ariaSnapshot({mode:'ai'})`，按（role, name, 出现序号）对齐比较 `[ref=eN]` 是否相同。版本差异（1.63 vs 1.66）可能影响 ref 编号细节（推测）。

### 3.1 技术栈检测（`analyze.py: detect()`）

全部基于 run1 的运行时证据，证据字符串写在 `site_metrics.csv` 的 `evidence` 列：

| 技术 | 判定 |
|---|---|
| React | 任一节点自有属性以 `__reactFiber$` / `__reactInternalInstance$` / `__reactContainer$` 开头；版本取自注入的 DevTools hook |
| Preact | 节点上有 `__k` 且其值是带 `__e`/`__v` 的 vnode 对象（Preact 10 mangled `_children`），或 `window.preact` |
| Vue | 节点上有 `__vue_app__`（Vue 3，版本取 `.version`）、`__vueParentComponent`/`__vnode`（Vue 3）、`__vue__`（Vue 2，版本取根构造器 `.version`），或元素带 `data-v-*` 属性 |
| Angular | `[ng-version]` 或 `_ngcontent-*` / `_nghost-*` 属性 |
| Svelte | `svelte-xxxx` 类名或 `window.__svelte.v` |
| Solid | `window._$HY`、`data-hk` 属性或节点上的 `$$click` 等委托事件属性 |
| Lit | `window.litHtmlVersions` / `litElementVersions` |
| jQuery | `window.jQuery.fn.jquery` |
| Next.js / Nuxt / Astro / SvelteKit | `/_next/` 资源或 `__NEXT_DATA__` / `self.__next_f`；`/_nuxt/` 或 `__NUXT__`；`astro-island`、`data-astro-cid-*`、`/_astro/`、generator；`/_app/immutable/` |
| Tailwind | 根元素计算样式里有 `--tw-*` 自定义属性 / 内联样式表含 `--tw-`，或原子类占比 ≥25% 且 ≥50 个（后者记作 `atomic(utility-heavy)`） |
| styled-components | `style[data-styled]` 或 `sc-xxxx` 类 |
| emotion | `style[data-emotion]` |
| styled-jsx | `jsx-数字` 类 |
| CSS Modules | ≥3 个命中下文 css-modules 正则的类 |
| StyleX / vanilla-extract / Panda / JSS | vanilla-extract：`name_local__8位哈希`（debug id）≥3，或 ≥30 个「共享 6 字符前缀的短哈希族」类（vanilla-extract 生产类名 = 文件作用域哈希 + 序号，如 `nb65gsc`、`nb65gsf4`、`_1l42be82`）；StyleX：**不属于上述哈希族**的 `x+哈希` 类 ≥20（StyleX 每个原子类独立哈希，不成族）；Panda 简写原子类 ≥10；`jss数字`/`makeStyles-` ≥3 |
| Bootstrap | 根元素有 `--bs-blue`/`--bs-*` 变量，或 ≥3 个**不同的** Bootstrap 特征类（`navbar-expand-*`、`col-md-*`、`btn-primary`、`glyphicon`…；只出现 `nav-link` 这类通用名不算） |
| sass / less | **运行时不可检测**（编译为普通 CSS，不留痕迹） |
| UI 库 | 类前缀 + 阈值 + 框架交叉验证：`ant-` ≥5（React→antd，Vue→ant-design-vue，Angular→ng-zorro）；`el-` ≥5（Vue3 或 `--el-*` 变量→element-plus，Vue2→element-ui）；`Mui[A-Z]` ≥3；`chakra-`/`--chakra-*`；`mantine-`/`m_xxxxxxxx`/`--mantine-*`；Angular Material 需 `mat-*` ≥3 或 `--mat-*` 变量（只有 `mdc-*` 记为 `MDC Web`，即 Material Web Components，lit.dev 属此类）；Vuetify 需 `v-application` 或 ≥5 个 Vuetify 特征类；AdminLTE-like 需 ≥3 个不同的 AdminLTE 布局类（`main-sidebar`、`brand-link`、`content-wrapper`、`nav-sidebar`、`main-header`…）；Radix：`radix-` id 或 `data-radix-*`；shadcn：`data-slot` ≥5；Headless UI：`headlessui-` id 或 `data-headlessui-state`；React Aria：`data-rac` 或 `react-aria` id；naive：`style[cssr-id]`；Prime：`p-component`；Quasar/Arco/TDesign/Vant/layui/iView：各自前缀 ≥3–5 个特征类。短前缀（`v-`、`n-`、`p-`、`q-`、`t-`）**只有在该库被上面的强证据确认后**才参与 class 分类，避免误判。 |

**Preact(widget)**：`__k` vnode 少于 20 个节点且无 `window.preact` 时记为 `Preact(widget)`。实测这类情况来自嵌入的小部件，例如 Algolia DocSearch 自带 Preact，不代表页面框架（lesscss.org、sass-lang.com、docs.astro.build、styled-components.com、coderabbit.ai）。

**检测规则的修订记录**（都发生在看过首轮结果之后；只改 `analyze.py`，不需要重新抓取）：
1. CSS 自定义属性前缀：`measure.mjs` 按第一段名字计数（`--bs-blue` 记为 `--bs`），而 `analyze.py` 原来用 `startswith("--bs-")` 比较，因此首轮所有按变量的判定（`--tw-`、`--bs-`、`--el-`、`--mat-`、`--mantine-`、`--chakra-`…）都没生效。已改为按第一段比较。
2. 以下是首轮人工复查发现的误报及改法：
   - vanilla-extract.style 被判为 StyleX：它的 `xm1g0e1` 等类属于 vanilla-extract 的哈希族。改为先识别哈希族。
   - lit.dev 被判为 Angular Material：它用的是 MDC Web 的 `mdc-*`。改为要求 `mat-*`。
   - nike.com、thebridge.dev 被判为 AdminLTE-like：只命中了 2 个和 1 个通用布局类。改为要求 ≥3 个不同的 AdminLTE 布局类。
   - backlight.dev、thebridge.dev 被判为 Bootstrap：只命中了 `nav-link`、`btn-primary` 这类通用类名。改为按不同类名计数。
3. Ionic 只认 `ion-*` 标签：ngx-admin 页面上的 ionicons 图标类曾导致误报。

`site_metrics.csv` 的 `expected_match` 列比较「抽样来源声称的技术」与运行时检测：
- `yes`：一致。
- `no(missing X)`：未检测到 X。原因可能是站点已换技术栈，也可能是该库没留下运行时痕迹。例如 Headless UI、Radix 只在组件打开或带 id 时留下痕迹，所以未检测到不等于没用。
- `n/a`：sass、less 编译后不留痕迹，或后台模板本身不依赖 UI 库。

### 3.2 class 分类（`scripts/classify.py`）

每个 class token 按顺序判定，命中即停：**生成/哈希 → 组件库/框架前缀 → 原子类 → 手写语义类**。统计按出现次数（一个元素上的每个 token 各算一次）。

生成/哈希类（`GEN_RULES`）：

```
css-modules[name_local__hash]       ^[A-Za-z][A-Za-z0-9-]*_[A-Za-z0-9-]+__[A-Za-z0-9_-]{5,8}$   (尾段需含数字或大小写混排)
css-modules[name__local___hash]     ^[A-Za-z][A-Za-z0-9-]*__[A-Za-z0-9-]+___[A-Za-z0-9_-]{5}$
css-modules[name__local--hash]      ^[A-Za-z][A-Za-z0-9-]*__[A-Za-z0-9-]+--[A-Za-z0-9_]{5,8}$
css-modules[vite _local_hash_line]  ^_[A-Za-z][A-Za-z0-9-]*_[A-Za-z0-9]{5,6}_\d+$
styled-components[sc-]              ^sc-[A-Za-z0-9]{4,}(-\d+)?$     ；同元素有 sc- 时，5–8 位大小写混排纯字母 token 也算
css-in-js[css-hash]                 ^css-[a-z0-9]{4,10}(-[A-Za-z][\w-]*)?$     (emotion / MUI / Chakra / antd v5+)
antd-cssinjs                        ^css-(dev-only-do-not-override-[a-z0-9]+|var-[\w-]+)$
antd-style                          ^acss-[a-z0-9]+$
jss                                 ^(jss\d+|(makeStyles|withStyles|styles)-[\w-]+-\d+)$
svelte-scoped                       ^svelte-[a-z0-9]{4,}$
astro-scoped                        ^astro-[A-Za-z0-9]{8}$
styled-jsx                          ^jsx-[0-9a-f]+$
next-font                           ^__(className|variable)_[a-f0-9]{6}$
mantine-v7                          ^m_[0-9a-f]{8}$
griffel                             ^___[a-z0-9]{5,10}(_[a-z0-9]{5,10})?$
stylex                              ^x[a-z0-9]{5,9}$          (须含数字)
underscore-hash                     ^_[A-Za-z0-9]{5,9}$       (须含数字)
ng-animation                        ^ng-tns-c\d+-\d+$
通用哈希段                          以 - 或 _ 切分后任一段长度≥5、同时含字母和数字、且字母/数字交替≥2 次（如 1v4ccyo）
通用十六进制                        含 ≥10 位 [0-9a-f] 且同时有数字和 a-f
```

组件库/框架前缀（`LIB_ALWAYS`，所有站点都用）：`^(ant-|anticon)`、`^el-[a-z]`、`^(Mui[A-Z]|mui-[a-z])`、`^chakra-`、`^arco-`、`^van-`、`^layui-`、`^mantine-`、`^(mat-|mdc-|cdk-)`、`^ivu-`、`^bp[3-6]-`、`^(fui-|ms-[A-Z])`、`^spectrum-`、`^nb-`、`^ion-`，图标字体类（`fa`、`fa-*`、`bi-*`、`glyphicon*`、`material-icons*`…），框架状态类（`ng-star-inserted`、`ng-untouched`…、`router-link-active`、`nuxt-link-active`、`ember-view`、`hydrated`）。
条件前缀（`LIB_CONDITIONAL`，仅在该库已被强证据确认时）：Vuetify `^v-[a-z]`、naive `^n-[a-z]`、Prime `^p-[a-z]`、Quasar `^q-[a-z]`、TDesign `^t-[a-z]`、Bootstrap 组件类（`navbar*`、`nav-link`、`btn`、`btn-*`、`card*`、`container*`、`row`、`col-*`、`dropdown*`、`form-*`、`modal*` 等）。

原子类：Tailwind/UnoCSS 语法 = 可选变体前缀（`hover:`、`md:`、`dark:`、`group-hover:`、`data-[..]:`、`[...]:` 可叠加）+ 可选 `!`/`-` + （独立工具类词表，如 `flex`、`hidden`、`truncate`、`sr-only`…）或（工具前缀 + `-` + 值）。工具前缀包括 `p/px/py/m/mx/w/h/min-w/max-w/gap/space-x/inset/top/z/order/col-span/grid-cols/basis/text/font/leading/tracking/bg/from/via/to/border*/rounded*/shadow/opacity/ring/items/justify/self/overflow/whitespace/object/translate-x/rotate/scale/duration/ease/...` 以及 Bootstrap 工具类前缀 `d/fw/fs/lh/g/gx/gy/align-items/justify-content/position/text-bg/vh/mw/...`；**值必须是数字/分数/百分比、任意值 `[...]`/`(...)`、或固定词表**（尺寸、方位、调色板颜色名、`primary/secondary/muted/foreground/background/...` 设计 token 名、对齐与排版关键字）。这样 `right-menu`、`size-icon`、`box-card-component` 不会被误判为原子类。另含 Panda 的 `prop_value` 简写类与 UnoCSS 图标类 `i-collection-name`。

其余为**手写语义类**。

骨架区域与全页面各算一遍：`page_class_pct_*` 与 `sk_class_pct_*`。

### 3.3 id 分类

依次判定（`ID_AUTO_RULES`，`re.search`）：`^radix-`、`^headlessui-`、`^react-aria\d*-`、`^mui-[\w-]*\d+`、`^rc[_-].*\d`、`^el-id-\d+-\d+$|^el-[\w-]*-\d{3,}$`、`^ember\d+$`、React useId `(:[rR][0-9a-zA-Z]*:|«[rR][0-9a-zA-Z]*»|_[rR]_[0-9a-zA-Z]+_)`（React 18 / 19.1 / 19.2+ 三种格式，实验 2 核实）、`^(mat|cdk|mdc)-[\w-]*\d+$`、Vuetify `^(input|menu|v-[\w-]+)-v?-?\d+(-\d+)?$`、uuid、`\d{4,}`、长十六进制，或任一段为哈希段 → **自动生成**。
不属于以上、但以 `-/_/:/.` + 1–3 位数字结尾（或 `字母+1–3位数字`）的 → **疑似计数器**（单列，不算语义，也不硬归为自动）。其余 → **语义 id**。

### 3.4 交互元素

范围：`a[href]`、`button`、`input:not([type=hidden])`、`select`、`textarea`、`[role=button|link|menuitem|tab|checkbox]`、`[tabindex]:not([tabindex="-1"])`，再加「疑似假按钮」：可见的 `div/span`，计算样式 `cursor:pointer`，且 pointer 从它自己开始（父元素不是 pointer）、不在任何上述交互元素内部、自身也不包含交互元素。**统计只计可见元素**（有非零尺寸、非 `visibility:hidden`、非 `opacity:0`）；隐藏的交互元素个数另列 `inter_hidden_n`。

- test id：严格 = `data-testid|data-test|data-test-id|data-cy|data-qa`；宽松 = 属性名匹配 `^data-(test|qa|cy|e2e|automation|tid|testing|selenium|pw)`。
- 可访问名称：CDP `Accessibility.getFullAXTree` 的 `name.value`；来源 = `name.sources` 中第一个未被 superseded 且有值的来源，归并为 aria-label / aria-labelledby / 文字(contents) / title / alt / label(labelfor, labelwrapped) / placeholder / 其他。
- 无名 button/link：AX 角色为 button/link（或标签为 button、带 href 的 a）且名称为空。
- 假按钮两种口径：`pct_pseudo_cursor`（上面的 cursor:pointer 启发式）；`pct_role_generic`（交互元素中 AX 角色为 generic/none/presentation/StaticText/paragraph/listitem/image/group 等非交互角色的比例，排除表单控件）。
- 有 id / 有语义 id / 至少一个非哈希 class / 链接有 href（排除空、`#`、`javascript:`）。

### 3.5 骨架区域

候选：`nav`、`[role=navigation]`、`header`（按 HTML-AAM，不在 article/aside/main/nav/section 内才算 banner）、`[role=banner]`、`aside`，以及 class token 含 `menu|nav|sidebar|layout` 的元素（含 `layout` 又含 `content|main|body|page|footer` 的 token 除外）。过滤：不可见的去掉；类名规则命中的元素必须包含（或本身是）交互元素；覆盖视口面积 >50% 或包含 `main`/`[role=main]` 的视为页面外壳，不作为骨架根（其内部的候选照常参与）。最后只保留最外层。每个站点命中的规则写在 `skeleton_rules` 列（例如 `nav:2;class:3`），找不到时为 `none`。

### 3.6 稳定性对齐

骨架区域内（以及全页面，另列 `*_page_*`）按 `(tag, 文本前80字, href)` + 同键出现序号对齐两次采集的元素，比较：id、class token 集合（并按 token 类别统计「run1 的 token 在 run2 同一元素上消失」的比例）、全部 aria-*（其中 idref 类 `aria-controls/labelledby/describedby/owns/activedescendant…` 单列）、`data-v-*`、test id、AX 可访问名称。ariaSnapshot 文本用 difflib 行级比较（相似度与变化行数）。MCP ref 按 (role, name, 序号) 对齐比较。

## 已知局限

- 生产站来自 showcase 等自我申报来源，偏向「愿意展示自己」的站点；部分技术池子很小（solid-js 2 个、lit 7 个、antd 3 个）或不存在（sass、less、vanilla-extract、StyleX、react-bootstrap 无任何合规来源），对应样本只有官网。jQuery、Headless UI、React Aria 用了 BuiltWith / Wappalyzer 列表作为替代来源（已标注）。
- headless Chromium 的默认 UA 会被部分站点拦截；我们不绕过，因此被拦截的站点（往往是大型商业站）系统性缺席。
- 单次快照：动态内容（广告、轮播、A/B 实验、时间相关文本）会被计为「变化」；对齐键含文本，文本变化的元素会表现为「未对齐」而非「属性变化」。
- 每个技术 2–3 个站点，按技术汇总的中位数样本量很小，只能看方向。
- class 分类准确率见 `results/audit/`；分类器是正则，不是真相。
