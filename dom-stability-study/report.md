# 哪些页面属性能当稳定的定位器：线上 108 个页面 + 本地受控实验

日期：2026-12-11。本文件由 `bash scripts/report/run_all.sh` 从 `scripts/report/report_template.md.in` 生成，不要手改 report.md；数字的出处见文末「数据溯源」。

状态：**定稿**（独立审稿后按 17 条必改意见和 14 条建议修订，逐条记录见 `logs/report-revisions.md`）。线上测量数据 2026-12-11 采集（提交 b8b908b）；第 1 轮分类器核查后，class / id 分类规则按通用规则修改，全部 108 页用同一份原始数据重算（提交 8552fac）；第 2 轮核查在新抽的样本上完成（提交 a9bde0f）。本文全部数字来自重算后的数据。依赖 class 类别（哈希 / 组件库前缀 / 原子 / 语义）的数字受分类器精度影响，精度见 1.7。

读法：
- 每条结论后面标「实测」或「推测」。实测后面的 n 是这条结论的分母（元素数、定位器数、站点数或实验对象数）。
- 线上数字一般给两个：**站点中位数**（每站先算比例，再取中位数，每站权重相同）和**样本内合计**（全部站点的分子之和 / 分母之和，大页面权重大）。两者差得远时，说明少数站点主导了合计。另给「至少有一个的站点数 / 有分母的站点数」。
- 中位数为 0% 很常见：它只说明一半以上的站点没有这种现象，不说明现象不存在，要同时看合计和站点数。
- 本地实验的分母都很小（单页 26 个元素、17 个交互目标），比例只能说明「会不会变」，不能当作总体估计。

---

## 结论速览

读两个存活率：线上定位器的存活率按两次 run 的元素对齐来算（1.5）。**「可比较口径」**只看两次都能按「标签 | 文字 | href」对齐上的元素，也就是文字和 href 都没变的元素，偏高；**「下界」**把对不上的元素全部算作失败，偏低。下面凡是线上存活率都给这两个数。

1. **role + 可访问名称（getByRole）是线上覆盖最广的稳定定位方式，但它的存活率只能给一个区间，下界低于非自动 id 和非哈希 class。** run1 上唯一的 role+name 定位器，刷新后可比较口径 99.96%（5,549/5,551）仍唯一命中同一元素，下界 97.7%（5,549/5,679）；SPA 往返后可比较口径 98.94%（2,811/2,841），下界 94.4%（2,811/2,977）（实测，n=108 站；往返 n=44 站）。区间存在的原因：80%（5,792/7,236）的名称来自元素文字，文字一变名称就变。作对照，非自动 id 的刷新下界 99.6%、非哈希 class 组合 98.3%（实测）。升级实验里 antd 3 个版本对 17/17、MUI 6 个版本对 15/15，Element UI→Element Plus 13/17（实测，n=17 个目标）。
2. **自动生成的 id 不能当定位器。** 刷新后用 `#id` 定位，仍命中同一元素的只有 58.56%（219/374，有失败的站 9/39）；SPA 往返后只剩 11.64%（27/232，17/21 站有失败）（实测）。受控实验里，在前面多渲染一个组件，React 系自动 id 全部平移（useId 4/4、MUI 3/3、Radix 5/5、Headless UI 6/6），卸载再挂载 100% 变（实测，每库 3–6 个 id）。
3. **非自动 id（规则判断不是自动生成的 id）稳定，但很少。** 只有 2.9% 的可见交互元素带非自动 id（245/8,361，42/108 站至少有 1 个）；刷新后 `#id` 存活 236/236（下界 99.6%），SPA 往返后 46/46（实测）。「非自动」是 1.4 的启发式规则判断的，规则漏掉的随机 id 会混进来（1.8 第 6 条）。
4. **data-testid 在线上几乎不存在。** 全部可见交互元素里只有 63/8,361（0.8%）带 data-testid/test/cy/qa，分布在 7/108 个站；后台组 0/800（0/10 站）（实测）。有的话刷新后 29/29 存活（实测，n=30，样本小）。
5. **aria-label、role 属性刷新不变；会变的 aria-* 是引用 id 的那几个。** 刷新时 aria-label 0/1,250 变化、role 属性 0/712；aria-controls / aria-labelledby 等引用 id 的属性 22.99%（77/335，11/47 站）变化，SPA 往返后 72.16%（127/176）（实测，n=108 / 44 站）。它们跟着自动 id 一起变。
6. **哈希类名刷新基本不变，SPA 往返、重建和升级会变。** 刷新时全部 class token 只变了 5/41,604（1/108 站）；元素带哈希 token 的 class 组合选择器刷新存活 240/242，SPA 往返后只有 86.59%（142/164，4/20 站有失败：C-antd-official 16、C-angular-material-prod-1 3、B-styled-components-official 2、A-react-prod-1 1，都是类名里带计数器或 React useId 的生成类）（实测，n=108 / 44 站）。升级实验里，MUI 含哈希类的 CSS 定位器在 5→6、5→7、5→9、6→9、7→9 都是 0/17（6→7 为 16/17），antd 5→6 为 12/17；构建实验里 styled-components 在前面插入一个未渲染的 styled 定义，导航区 52/52 个 class token 全变，26 个旧单类选择器中 11 个改为命中别的元素（实测，n=17 个目标 / 26 个元素）。
7. **组件库前缀类（`ant-*`、`Mui*`、`el-*`）跨大版本：变体类会被删，个别库会把基础类整族改名。** antd 4→5、5→6 为 17/17；MUI 5→6、6→7 为 17/17，7→9 为 10/17，7 个失效全部因为 v9 删了 `MuiButton-containedPrimary` 这类颜色 / 尺寸变体类；Element UI→Plus 为 13/17，4 个失效中 2 个是基础类改名（子菜单 `el-submenu` → `el-sub-menu`），2 个是变体类 `el-button--default` 被删（实测，n=17 个目标）。线上只取组件库前缀 token 的 class 组合，刷新 221/221、SPA 往返 138/138 存活（下界 94%、95.8%），但只有 2.8% 的可见交互元素能单靠它唯一定位（后台组 9.4%）（实测）。
8. **AI 快照的 ref 只能在同一份快照里用。** 刷新后对齐节点的 ref 有 95.83% 相同（34,655/36,162，97/108 站完全相同）；SPA 往返后只剩 13.38%（2,566/19,185，站点中位数 13%，完全相同的站 1/44）；同一会话里先快照、跳转再回来、再快照，相同的也只有 24.75%（实测，n=44 站）。
9. **大部分交互元素有可访问名称，但约三成没有语义级的唯一定位。** 可见交互元素 8,361 个 = 标准交互元素 8,064 + 假按钮 297（1.4）。其中 86.5% 有名称（7,236/8,361，站点中位数 95.4%）；role+name 在页面内唯一的占 67.9%（5,679/8,361）；role+name、testid、非自动 id 都不唯一的占 31.5%，其中连文字和 href 也不唯一、只能靠 class 组合或结构路径的占 22%（1,841/8,361，93/108 站有这种元素）（实测，n=8,361 个元素 / 108 站）。
10. **后台系统（ADMIN 组 10 个开源模板 demo）：role+name 覆盖比其他 98 站好，没有 testid；但随数据变化的文字会让 role+name 失效。** role+name 唯一 79.9%（639/800），A+B+C 为 66.7%（5,040/7,561）；testid 0/800。假按钮（div/span + `cursor:pointer`）7.6%（61/800），A+B+C 为 3.1%，但其中 40/61 来自 2 个站：ADM-ant-design-pro（24/91）、ADM-vue-element-admin（16/68）；其余 8 站合计 3.3%（21/641）。刷新后 role+name 定位器可比较口径 525/525 存活，但有 114 个所在元素的文字变了、对不上（ADM-react-admin 101 个，demo 每次加载数据不同），下界只有 82.2%（525/639）；SPA 往返下界 74.3%（327/440）（实测，n=10 站，样本小）。
11. **class 长什么样取决于技术栈；后台页面以组件库前缀类为主。** 后台组组件库前缀类 token 占全部 class token 实例的站点中位数 62.4%（合计 46.6%），A+B+C 只有 4.3%（合计 14.7%）（实测，n=10 / 98 站）。全部样本的原子类合计 60.3%，站点中位数却只有 1.8%：32 个站原子类过半（其中 30 个检测到 Tailwind），一半的站不超过 1.8%（实测，n=108 站）。分类器第 2 轮盲审精确率 library 98%、atomic 100%、hash 100%、semantic 70%（各 n=50），语义类的占比应看作上限（1.7、3.1）。
12. **id 本来就少，合计近一半是自动生成的。** 带 id 的元素占全部元素：站点中位数（合计）2.49%（3.9%）；带 id 的元素里自动 id 占 14.3%（47.8%），即典型站点不多、但组件库页面集中出现，组件库组（C）为 50%（83.2%）（实测，n=3,601 个带 id 元素 / 108 站）。
13. **服务端渲染的 React 页面，SPA 跳转回来后 useId 会从服务端格式变成客户端格式。** SPA 往返后自动 id 变化 205/232（变化 / 配对），其中 52 个是 `_R_lblinpf7apflb_` → `_r_8_` 这种格式切换，分布在 7 个站；antd 的 `css-var-_R_…_` 类和 styled-components 的 `sc-_R_…_-a` 类也跟着变（70 个 class token / 2 站）（实测，n=44 站）。
14. **构建本身是确定的，变化来自源码改动。** 9 个样式方案在源码不变时重复构建，产物逐字节一致；改无关组件（只改 Footer 背景色）9 方案 × prod/dev 共 18 格 0 变化；改导航组件自身一个颜色，CSS Modules 默认配置 14/28 个 class token 变，Vue scoped 在 prod 下 13/28 个 `data-v-*` 变（实测，单页 26 个元素）。
15. **建议的定位优先级（推测，依据上面各条实测）：** role+name → 非自动 id → 文字 / href → 组件库基础类（避开变体、状态类）→ 结构路径；能改前端代码时给关键元素加 data-testid 并优先用它。不要用自动 id、引用 id 的 aria-*、哈希类名和 AI 快照 ref 做跨会话定位。后台系统里随数据变的元素（表格行、订单、统计卡片）按业务键定位，不要按文字或行号。理由和逐项数字见第 7 节。

---

## 1. 方法

### 1.1 数据来源与采集时间

| 数据 | 来源 | 时间 |
|---|---|---|
| 技术排名 | npm downloads API（`/downloads/point/last-month`）、npm registry 元数据；GitHub star 用 GitHub 搜索 API，6 个仓库搜不到时用 ungh.cc | 下载窗口 2026-11-10 ~ 2026-12-09（30 天，含首尾两天；`logs/rankings.md` 原写 29 天，已更正）；抓取 2026-12-11T02:49:57Z – 2026-12-11T03:11:11Z |
| 线上页面 | 每个技术 1 个官网 + 2 个生产站（按种子抽样），另加 10 个后台模板 demo | 采集 2026-12-11T03:35:34.971Z – 2026-12-11T04:11:40.628Z（UTC） |
| 本地受控实验 | `experiments/01-build`（构建）、`02-auto-id`（自动 id）、`03-upgrade`（组件库升级），汇总在 `results/experiments.md` | 2026-12-11 |

- 采集工具：Playwright 1.63.0，Chromium 158.0.8127.88，headless，默认 User-Agent（含 `HeadlessChrome`，按要求不伪装），视口 1440×900。脚本 `scripts/measure/`，口径全文见 `scripts/measure/README.md`。
- 全局随机种子 `20261211`。选站：每个技术的候选清单规范化、去重、按 URL 字典序排序后，用 `random.Random("20261211|<技术>")` 打乱，按顺序检查资格（可达、非登录墙、非验证码、主界面不登录可见、不是官网本身），收满 2 个为止（`scripts/sample_sites.py`）。后台组按 GitHub star 从高到低选（`top-stars`），见 `logs/admin.md`。
- **不按技术栈检测结果筛站**：选中的生产站实际用什么技术，以运行时检测为准，与预期不一致的照实记录（见 1.6）。

### 1.2 样本

- 页面 108 个（输入 109 行，headlessui.com 同时代表 @headlessui/react 与 @headlessui/vue，合并测 1 次：C-headlessui-vue-official→C-headlessui-react-official）。分组：A 框架 33、B CSS 方案 33、C 组件库 32、ADMIN 后台 10；角色：官网 32、生产站 66、后台 10。全部 108 页 status=ok（ok=108）。完整清单见附录 A，候选池与剔除原因见附录 B。
- 候选池大小 7–139，中位数 28；2 个池少于 15 个候选（goober 7、sass 14）。检查过但被剔除的候选共 90 个：库文档站 25、HTTP 4xx/5xx 24、代理不可达 20、登录墙 7、近乎空白 5、停放/失效页 5、模板 demo 3、其他 1。
- 候选来源：14 个技术用官方或社区的 showcase / 作品集，16 个只能用 GitHub 搜索仓库的 homepage 字段兜底，3 个两者混合。
- 后台组：用 GitHub 搜索 API 按 topic 和关键词搜后台模板（每个查询只取按 star 排序的前 100 条；`logs/admin.md` 记录去重后 1011 个仓库），star≥2500 的 227 个写进 `data/candidates/ADMIN.csv`（最低 2,530 star）；选站 agent 逐个判断是不是「后台 / 管理界面模板或同类框架」，判为是的 100 个构成候选池（其余 127 个是监控、BI、低代码、电商、CMS 等），再按 star 从高到低选有公开 demo、能进入主界面的 10 个。「是不是后台模板」是主观判断；每个查询只取前 100 条，高 star 但不在这些查询前 100 的仓库可能漏掉（`logs/admin.md` 已注明）。有扫码、滑块验证码或必须注册的 demo（如 ruoyi-vue-pro、vue-vben-admin、vue-pure-admin）被排除。5 个 demo 需要预处理才能进到主界面：4 个用 demo 自带的公开账号点「登录」（3 个已预填，react-admin 填页面提示的 demo/demo），ngx-admin 点主题卡片进入 dashboard；没有注册任何账号。
- 页面规模：记录的元素数中位数 628（17–4241）；8 页少于 100 个元素：B-goober-prod-2(17), B-sass-prod-1(62), B-jss-prod-1(74), B-vanilla-extract-css-prod-2(80), A-react-prod-1(83), A-jquery-prod-2(89), C-angular-material-prod-1(93), C-antd-prod-1(99)。23 站有 open shadow root（已穿透统计），29 站有 iframe（不进入统计）。

### 1.3 每站的采集流程

1. **run1**：新浏览器上下文打开首页，等 networkidle（最多 30 s；5 站因持续轮询没等到：A-preact-prod-1, A-solid-js-prod-1, A-svelte-official, ADM-gentelella, C-base-ui-react-prod-1，超时后照常采集）再等 2 s；有 pre_steps 的后台 demo 先执行登录/点击；采集 DOM（所有元素的标签、id、class、全部属性、文本、可见性、计算样式里的 `cursor`）、CDP 可访问性树（`Accessibility.getFullAXTree`）、`page.ariaSnapshot()`、`page.ariaSnapshot({mode:'ai'})`（AI 快照，含 ref）。
2. **run2**：间隔 ≥5 s 后用**新的**浏览器上下文再打开一次，采集同样内容。run1↔run2 = 「刷新」。
3. **run3**：再开一个新上下文，打开首页并先存一份 AI 快照；在「骨架」（导航栏、侧栏）里找一个同源导航链接点击，若 URL 变了而文档没有重新加载（页面上的标记变量还在，即 SPA 路由），再点骨架里指回首页的链接（没有则浏览器后退）回到首页，再采集一次。run1↔run3 = 「SPA 跳转往返」。只有 run3_status=ok 的站进入 r1↔r3：ok 44、not_spa 34、no_nav_link 25、nav_click_failed 5（ok 的站：A 13、B 10、C 14、ADMIN 7）。not_spa 是点链接后整页刷新；no_nav_link 是骨架里没有合格链接（其中 7 站识别不出骨架）；nav_click_failed 是候选链接点击都超时。
4. **只读、遇拦截即停、单站失败不影响其他站**：页面内脚本只读取 DOM，只在 `window.__dsm*` 上挂变量，不改 DOM；run3 点链接时排除登出、登录、删除等链接；检测到验证码、Cloudflare 挑战等反爬页面时只存截图和 HTML，记 blocked，不尝试绕过；每站独立的 Chromium 进程、try/catch 和总超时（默认 240 s，超时记 timeout）（`scripts/measure/README.md`）。最终 108 站都没有被拦或超时；有 3 站起初被检测器误判为 blocked / failed，测量 agent 看截图后改判定规则重测（1.8 第 15 条）。
5. **骨架区域**：地标（`nav`、`header`、`aside`、对应 role）或类名词（以 menu/nav 开头或结尾、含 sidebar/layout、等于 sider）命中、可见、含交互元素的最外层容器；面积 ≥60% 的外壳容器跳过；都找不到时用 fixed/sticky 顶栏或侧栏兜底（5 站）。7 站识别不出骨架：A-jquery-prod-2, B-goober-prod-2, B-jss-prod-1, B-sass-prod-1, B-vanilla-extract-css-official, B-vanilla-extract-css-prod-2, C-radix-ui-react-dialog-prod-1。

### 1.4 分类规则（摘要；全文与正则见 `scripts/measure/README.md` §5–§6，修改记录见 §11）

下面是第 1 轮核查后修改过的规则（`ANALYSIS_VERSION` 2），本文所有数字都按它计算。

**class token** 按下面的顺序判定，先命中的类别生效；结果与站点上下文有关（库前缀规则只对本站检测到的库生效）：
1. **hash（哈希/生成类）**：CSS Modules 各种构建产物（如 webpack `^[A-Za-z][\w-]*_[\w-]+__([\w-]{5})$`、Vite `^_[A-Za-z][\w-]*_[a-z0-9]{5}_\d+$`）、styled-components `(^|-)sc-([A-Za-z0-9]{5,})(-\d+)?$` 及同元素上的 4–8 位驼峰生成名、emotion / antd cssinjs `^css-(dev-only-do-not-override-)?[a-z0-9]{4,}(-[\w-]+)?$`、JSS `name-0-2-19`、Mantine `^m_[0-9a-f]{7,8}$`、8 位以上 hex 后缀（WordPress `wp-container-…`）、**class 里嵌着 React useId**（`sc-_r_0_-a`、`css-var-_R_…_`）、整个 token 或其中 ≥6 字符的一段「看起来随机」（启发式 `looksRandom`），以及站点内**同形态的短哈希族**（共享数字后缀如 `oh19`/`Tj19`，或计数器如 `c0235`，≥20 / ≥10 个才算）。
2. **library（组件库 / 第三方前缀类）**：本站检测到的库的前缀或词表，如 `ant-`、`Mui`、`el-`、`mantine-`、`mat-mdc-`；Bootstrap 这类无前缀库用组件词表（`btn`、`navbar*`、`card*`、`form-control` 等）；**第三方组件 / 插件 / 小部件前缀表 47 条**（Algolia `DocSearch-*`、Osano、OneTrust、Swiper、ApexCharts、mapboxgl、Filament `fi-*` 等）；图标库 Octicons、Eva；Prism 代码高亮生成的 `token keyword` 这类类（元素级规则）；Nebular 宿主修饰类；检测到 AdminLTE / Tabler 时它们 dist CSS 里的类（减去 Bootstrap 自带的类）。
3. **atomic（原子类）**：Tailwind 语法（变体前缀 `md:`、任意前缀加任意值 `will-change-[transform,opacity]`、修饰 `text-3xl/[1.1]`、命名组 `group/card`、`p-4`、`text-sm` 等）、Bootstrap 栅格与 helper（`col-md-6`、`row`、`container`、`sr-only`，第 1 轮后从 library 移到 atomic）、Bootstrap/Vuetify/Quasar 工具类（`d-flex`、`mb-3`、`ma-2`）、UnoCSS 无横线间距（`p2`，仅 UnoCSS 站）、Panda 语法（仅 Panda 站）。`bg-primary` 这类弱工具类和 `container/hidden/border` 这类歧义词只在检测到原子类框架的站点算 atomic。
4. **semantic（语义/其他）**：其余全部。它是「剩下的」，所以别的类别漏判的 token 都会落进来（见 1.7）。

**id** 命中以下任一规则即为自动 id（auto），否则记为**非自动 id**（下文、表格里的「非自动 id」都指它；它只表示「没有命中任何自动 id 规则」，不表示有人确认过是手写的语义 id，规则漏掉的随机 id 会混进来）：库前缀 `^radix-`、`^headlessui-`、`^react-aria\d*-`、`^base-ui-`、`^(reka|radix-vue)-`；React useId 三种格式 `:r0:`（18–19.0）、`«r0»`（19.1）、`_r_0_`（19.2+），服务端/水合为大写 `R`，也认嵌在 id 中间的（react-tabs 的 `panel:R3mma6nl6:0`）；`^mui-.*\d`、`^mantine-…`、`^rc[_-].*\d`、`^el-id-\d+-\d+`、Vue 3.5 `v-0`、Angular `^(mat|cdk|mat-mdc)-[\w-]*\d+$`、Solid `cl-<n>`、UUID、12 位以上 hex、**含 4 位以上数字**（`/\d{4,}/`，所以 `year-2024` 会被误判为自动 id，按要求保留）；第 1 轮后新增两条通用规则：某一段 ≥8 个字母数字、含数字且看起来随机（`random-segment`，如 Filament 的 `global-search-1dp1BKZqglHN7KgJQRKQ-input`），同一模板 ≥3 个 id 且可变部分像随机串（`random-family`，如 Lit 的 `uid_lwarhv4mow`）。

**交互元素**：`a[href], button, input:not([type=hidden]), select, textarea, [role=button|link|menuitem|tab|checkbox], [tabindex]:not([tabindex="-1"])`，只统计可见的（包围盒宽高 >0 且 `checkVisibility` 为真），下文称「标准交互元素」。**假按钮** = 可见的 div/span，自身 `cursor:pointer` 而父元素不是，不在任何标准交互元素内，自身没有交互 role。**可见交互元素 = 标准交互元素 + 假按钮**，第 6、7 节的分母都是它：全页共 8,361 个 = 8,064 + 297。**testid** = `data-testid|data-test|data-cy|data-qa`。**可访问名称**取 CDP AX 树（查询前临时覆盖 `content-visibility`，否则屏幕外子树没有名称）。

### 1.5 对齐与指标口径

- **对齐**：两次 run 的元素按「标签 | 文本前 60 字 | 解析后的 href」对齐，重复的按文档顺序加序号。只在对齐上的元素对上比较属性；对不上的不进分母。run1 的全部可见交互元素中，刷新时能在 run2 找到对应元素的占 98.19%（对齐上的 / run1 的 = 8,210/8,361），SPA 往返 96.57%（4,135/4,282）；A+B+C 刷新 99.67%（7,536/7,561）。后台组刷新时只有 84.25%（674/800）：ADM-react-admin 22/123、ADM-ant-design-pro 73/91、ADM-vue-element-admin 63/68、ADM-vue-admin-template 14/16，其余 6 站全部对齐（实测）。react-admin 的 demo 每次加载显示的数据不同：run1 首页卡片是 `Monthly Revenue $8,713`、`New Orders 42`，run2 是 `$5,652`、`28`，最新订单的客户名和订单号也不同（实测，`raw/ADM-react-admin/run{1,2}/aria.yml`）；这些数据是 demo 在前端生成的假数据（推测）。文字或数字变了的元素对不上，不进属性比较的分母。
- **因为文本和 href 是对齐键，「文本变化率」「href 变化率」在本方法下测不出来**（对齐上的元素文本必然相同）。凡是文字、href 的线上存活率，可比较口径必然是 100%，只能看下界。role+name 也受影响：80% 的名称来自元素文字（6.1），文字变了的元素同样被排除在可比较口径之外。
- **变化率**：某属性族在两边任一边出现的元素对中，值不同或只在一边出现的比例。class 另算 token 级：对称差 token 数 / 并集 token 数。
- **定位器存活**（`scripts/report/extract.mjs`，按 DOM 记录离线重算）：在 run1 上为每个可见交互元素生成各类定位器，只保留 run1 上**唯一**命中该元素的；拿到另一次 run 上执行，结果分「唯一命中对齐的同一元素」「0 命中」「命中别的元素」「多命中」。run1 元素在另一次 run 里没对齐上的（文字或 href 变了，或元素消失），无法判断定位器是否还指向「同一个」元素，**可比较口径**不计入分母；**下界**把它们全算失败（= 唯一命中同一元素 / run1 唯一的定位器数）。真实存活率在两者之间。role+name 用 CDP AX 的 role 与名称近似 Playwright `getByRole(role,{name,exact:true})`（只在 role 不是 generic/none 且有名称的交互元素中比较）；class 组合 = 元素全部 class token 的 `.a.b.c`；结构路径 = 从根到元素每一级的「标签 + 在父元素子元素中的序号」（近似 XPath / `:nth-child` 路径）。
- **ariaSnapshot 行级变化** = 两次 `aria.yml` 的 Myers diff 编辑行数 / 两边行数之和。**AI 快照 ref**：快照按行解析为带 ref 的节点，按 `role|name|url` 对齐，统计 ref 相同的比例。

### 1.6 运行时技术检测与预期的差异

选站时的「预期技术」来自候选来源（showcase 等）。运行时检测（框架 fiber/全局对象、库的 DOM 标记、类名前缀等）与预期一致 76 项，不一致 24 项（可判定 100 项；Sass/Less/Stylus 构建后无痕迹，9 项无法判定）。不一致里 22 项是生产站（生产站可判定 60 项）。按候选来源拆：来自官方或社区 showcase、作品集、awesome 清单的生产站 14/28，来自 GitHub 搜索（仓库 homepage 字段或 package.json 代码搜索）的 8/32（实测；来源按每站被抽中那一行在 `data/candidates/<技术>.order.csv` 里的 notes 判断）。生产站的不一致里至少 4 项可能是检测器能力所限，而不是站点没用该技术：vanilla-extract 2 项（生产构建的类名只是短哈希，没有运行时标记）、Reka UI 2 项（只有部分组件带 `data-reka-*` 或 `reka-` id）（推测，`logs/measure-qa.md` §6）。清单见附录 D。所以第 3 节「按运行时检测技术」的分组比「按选站分组」更能代表该技术。

### 1.7 分类器核查（两轮盲审）

class 分类会直接影响第 3 节和第 6 节的若干数字，所以做了两轮盲审。

**与用户要求的偏差**：用户要求人工核查分类器、给出准确率。本研究**没有做人工核查**：两轮的核查员都是独立的 AI agent（彼此独立，也不是写分类器的 agent），给出的是按分类器类别分层抽样的**精确率**，不是总体准确率，也没有召回率（原因见下面「抽样与盲法」）。读这些数字时应把它们当作「另一个模型是否同意」，不是人工标注的真值。

**抽样与盲法（两轮相同）**：每个分类器类别从全部 108 页的不同 (站点, token) 中随机抽 50 个，共 200 个（`scripts/measure/summarize.mjs --audit`）；去掉分类器标签和规则、换编号、打乱行序（`scripts/audit_blind.py`）后交给核查员，核查员只看到 token、同元素其他 class、父元素 class、文字和站点 id，看不到分类器规则和结果；回收后按编号还原、计分（`scripts/audit_score.py`）。因为按分类器类别分层抽样，「一致率」相当于该类别的**精确率**（分到这一类的 token 里核查员同意的比例），**测不出召回率**；样本按不同的 (站点, token) 抽，没有按出现次数加权，所以不能直接换算成实例占比的误差。

| 轮次 | 文件 | 分类器类别 | 核查样本 | 核查标签与分类器一致 | 一致率（≈该类精确率） | 排除核查员 low 置信度后 | 核查标签分布 |
|---|---|---|---|---|---|---|---|
| r1 | results/classifier_audit.csv | hash | 50 | 50 | 100% | 49/49（100%） | hash 50 |
| r1 | results/classifier_audit.csv | library | 50 | 48 | 96% | 38/40（95%） | library 48；atomic 2 |
| r1 | results/classifier_audit.csv | atomic | 50 | 48 | 96% | 48/49（98%） | atomic 48；hash 1；library 1 |
| r1 | results/classifier_audit.csv | semantic | 50 | 28 | 56% | 22/32（68.8%） | semantic 28；library 16；atomic 3；hash 3 |
| r1 | results/classifier_audit.csv | 合计 | 200 | 174 | 87% | 157/170（92.4%） |  |
| r2 | results/classifier_audit_r2.csv | hash | 50 | 50 | 100% | 50/50（100%） | hash 50 |
| r2 | results/classifier_audit_r2.csv | library | 50 | 49 | 98% | 46/46（100%） | library 49；semantic 1 |
| r2 | results/classifier_audit_r2.csv | atomic | 50 | 50 | 100% | 50/50（100%） | atomic 50 |
| r2 | results/classifier_audit_r2.csv | semantic | 50 | 35 | 70% | 29/35（82.9%） | semantic 35；library 7；atomic 6；ambiguous 1；hash 1 |
| r2 | results/classifier_audit_r2.csv | 合计 | 200 | 184 | 92% | 175/181（96.7%） |  |

按分类器类别分层抽样（每类 50 个 (站点, token)），所以一致率是该类的精确率，不是召回率；样本按不同的 (站点, token) 抽，没有按出现次数加权。核查员是独立的 AI agent，不是人类。

**第 1 轮**（规则修改前；种子键 `20261211|<类别>`；`results/classifier_audit.csv`、`results/classifier_audit_summary.md`、`logs/classifier-audit.md`）：
- 结果：合计 174/200（87%）；去掉核查员自己标 low 置信度的 30 行后 157/170（92.4%）；样本来自 75 个站（实测，n=200）。
- 发现的问题：semantic 类精确率只有 56%（28/50）。被分进 semantic、核查员认为是 library 的 16 个，多数是第三方小组件或插件的类（Algolia DocSearch、Osano、OneTrust、Marketo、Swiper、ApexCharts、mapboxgl、At.js）、图标类（octicon、Tabler flags）和没有前缀的模板框架类（Filament `fi-*`、Nebular、AdminLTE `sidebar-menu`）；另有 3 个短随机串（`oh19`、`Tj19`、JSS 计数器 `c0235`）应为 hash，3 个 Tailwind 任意值 / UnoCSS 间距应为 atomic。library 和 atomic 各错 2 个：Bootstrap 的 `col-md-10`、`sr-only` 被归 library，核查员认为是 atomic；atomic 里 Panda 规则误收了 Mantine 哈希 `m_870c4af`，另有 Radix Themes 的 `sm:rt-r-px-7`（核查员认为是 library，low 置信）。
- 报告撰写时另外发现两处 id / class 误分：ADM-filament 的 `global-search-<20 位随机串>-input`、A-lit-prod-2 的 `uid_<随机串>` 被判为非自动 id，导致「非自动 id 刷新会变」的假象；styled-components 基于 useId 的 `sc-_r_0_-a` 被判为 semantic。

**改了什么**（测量 agent 修改，`scripts/measure/README.md` §11 逐条列出修改前后的正则；改的是通用规则，不是只给这 26 个 token 打补丁；`ANALYSIS_VERSION` 1 → 2，108 页用同一份原始数据全量重算）：
- 归 library：第三方组件 / 插件 / 小部件前缀表 47 条；图标库 Octicons、Eva；AdminLTE / Tabler 词表（从它们 dist CSS 的类减去 Bootstrap 的类生成）；Nebular 宿主修饰类；Filament 检测与 `fi-*`；Prism 代码高亮类（元素级，核查样本里没有，按「第三方插件生成的类归 library」一并处理）。
- 归 hash：Mantine 7 位哈希；class 里嵌着 React useId 的（`sc-_r_0_-a` 等）；站点内同形态的短哈希族。
- 归 atomic：任意前缀的 Tailwind 任意值、修饰、命名组和括号外的 variant；Bootstrap 栅格与 helper（从 library 移出）；UnoCSS 无横线间距。
- id：新增 `random-segment`、`random-family` 两条随机 id 规则；useId 冒号格式允许后面跟序号。
- 效果（全页 run1，108 站 token 实例合计，修改前 → 修改后；修改前的数字来自 `logs/measure-qa.md` §7.1，本文用 `git show b8b908b:dom-stability-study/results/site_metrics.csv` 复算一致）：semantic 21.6% → 14.4%，library 11.5% → 17.2%，atomic 59.2% → 60.3%，hash 7.8% → 8%；后台组 library 40.0% → 46.6%、semantic 16.7% → 7.9%；非自动 id 1,913 → 1,880 个（实测）。semantic 减少的部分有 58%（10,518 / 18,079）来自 Prism 一条规则（`logs/measure-qa.md` §7.2），对它的处理见 3.1。
- 新规则在第 1 轮的 200 个样本上一致数从 174 升到 196，但这些规则就是对着这 200 行改的，**这个数不能当准确率**；准确率以第 2 轮为准。

**第 2 轮**（规则修改、全量重算之后；种子键 `20261211|audit-round2`；`results/classifier_audit_r2.csv`、`results/classifier_audit_summary_r2.md`、`logs/classifier-audit-r2.md`）：
- 抽样前从总体里剔除了第 1 轮抽到的全部 token 字符串；复核两轮样本的 token 交集为 0、(站点, token) 交集为 0；样本来自 76 个站（实测）。核查员是另一个独立的 AI agent。
- 结果：合计 184/200（92%）；去掉 low 置信度的 19 行后 175/181（96.7%）。hash 50/50、library 49/50、atomic 50/50、semantic 35/50（70%；去掉 low 后 29/35）（实测，各 n=50）。
- semantic 里核查员不同意的 15 个：7 个认为是第三方库类（WordPress 区块 `wp-block-*`、Monaco 编辑器内部类 `overlayWidgets`、Bootstrap 3 `thumbnail` 等），6 个认为是原子类（站点自定义工具类 `padding-top-20`、Primer `fgColor-default`、Tailwind `transform-gpu`、`container-xl` 等），1 个哈希（`lbxbdq7j`），1 个无法判断（字面量 `undefined`）。library 里不同意的 1 个是 gentelella 模板的 `card-options`（low 置信）。
- **怎么用这个结果**：hash、library、atomic 三类精确率 98%–100%，可以直接用；semantic 约三成其实是第三方库类或站点自定义工具类，所以**本文给出的语义类占比都应看作上限**，组件库类、原子类相应被低估（推测，幅度无法从精确率换算）。还没定的边界：WordPress 核心类、Radix Themes 的 `sm:rt-r-px-7`（`scripts/measure/README.md` §11「未改、待定」）。

### 1.8 局限（照实写）

1. **候选池质量不一。** 16 个技术只能用 GitHub 仓库的 homepage 字段兜底，候选偏向开发者工具、个人项目和文档站（推测）；2 个池少于 15 个候选；被剔除的候选里有 25 个是库文档站。showcase 也不可靠：生产站里 22/60 运行时检测不到预期技术，其中 showcase / 清单来源 14/28、GitHub 来源 8/32（实测，1.6）。
2. **代理不可达的站被系统性排除。** 采集环境经代理出网，20 个候选因代理不可达被剔除；只在某些地区可访问的站点因此偏少（推测）。
3. **headless 默认 UA。** 没有伪装 UA，最终样本里没有被拦的站，但资格检查阶段可能已经把会拦 headless 的站筛掉了（推测）。
4. **只测首页。** 每站一个 URL；深层页面、表单页、弹窗打开后的状态都没测。SPA 往返只覆盖 44 站。
5. **后台组是开源模板的公开 demo，不是真实企业后台**；5 个 demo 用公开账号或点击进入；有验证码、扫码的模板被排除，样本偏向登录简单的模板；只有 10 站，分母小。
6. **分类器核查由 AI agent 完成，不是人工**；两轮都只测了精确率，没测召回率，样本也没有按出现次数加权。第 2 轮 semantic 精确率只有 70%，语义类占比是上限（1.7）。Prism 代码高亮类归 library 还是 semantic 是口径选择，两种结果都在 3.1 给出。已知残留误分：B-styled-components-official 上与 `sc-_R_…_-a` 同元素的生成名（`jbdkOe`、`SAYwM`）仍被判为语义类，是全页交互元素在 SPA 往返中「语义类 token 变化」的唯一来源（4.2）。随机 id 规则是启发式，修改后测量 agent（AI，不是人）把仍判为非自动的 id 里含 ≥6 位「字母+数字」段或 ≥12 位含大写段的逐个看过，没有发现同类漏网（`logs/measure-qa.md` §7.3），但不能保证没有。
7. **没有把 Playwright MCP 当工具运行。** npm 上的 `@playwright/mcp` 最新版 0.0.87 依赖 playwright-core 1.66 alpha，按约束没有另装；本研究用 Playwright 1.63 的 `page.ariaSnapshot({mode:'ai'})`，它就是 1.63 自带 MCP 服务器 `browser_snapshot` 的实现（同源 API）。试点用 1.63 自带的 MCP 服务器对照了 2 个页面：react.dev 两边快照文本完全相同（442 个 ref 全一致）；element-plus 结构完全相同、979 个节点全对齐，但只有 24% 的 ref 相同，因为 MCP 的 `browser_navigate` 返回时已经取过一次快照，ref 编号受会话历史影响（`raw/_pilot/_mcp_verify/mcp_verify.json`，实测，n=2 页）。
8. **本地实验分母小、版本不统一。** 实验 1 单页 26 个元素，实验 2 每库 3–14 个 id，实验 3 共 17 个交互目标；实验 1、2 用 React 19.3.1（Vite 8.4.2），实验 3 用 React 18.3.1（Vite 5.4.11）；都是自建的小页面，没覆盖 webpack、Next.js、Nuxt、SSR 等工具链。
9. **对齐方法有盲区。** 文本或 href 变了的元素对不上，不进分母，所以其他属性的变化率是「文本没变的元素」上的条件变化率；文本、href 本身的线上变化率测不出来（1.5）。
10. **role+name 是近似。** 线上用 CDP AX 树的 role 与名称近似 Playwright 的 `getByRole`，没有在线上逐个元素和 Playwright 比对。两者确实会不同：实验 3 里 MUI `text-transform:uppercase` 的按钮在 CDP 里名称是 "HOME"，Playwright 是 "Home"（实测，`experiments/03-upgrade/RESULTS.md` §2，实验 3 因此改用 Playwright 口径）；线上名称含图标字体私有区字符的有 99/7,236（实测，6.2）。线上存活率是同一口径前后比较，差异主要影响「CDP 名称能不能原样写进 getByRole」，对存活率的影响方向不确定（推测）。
11. **线上「重建」「升级」测不出来。** 所有线上采集在同一天约 36 分钟内完成（2026-12-11T03:35:34.971Z – 2026-12-11T04:11:40.628Z，含两站替换后的补测），看不到站点的重新部署和依赖升级；重建、升级的结论只来自本地实验。
12. **不统计的部分**：closed shadow root、iframe 内部；被遮挡或被祖先 overflow 裁掉的元素按可见处理。Sass/Less/Stylus 在页面上无法检测。
13. **含第三方凭据的原始文件没有推送到 git。** 抓取的第三方页面里有对方的 API token（如 Mapbox access token）；`scripts/git_guard.sh` 用 `scripts/secret_scan.py` 扫描 raw/，命中的文件写进 `raw/.gitignore`，只留在本地：14 个文件 / 4 站，A-preact-prod-1（dom.json.gz, page.html，6 个文件）、ADM-ngx-admin（page.html，3 个文件）、ADM-refine（page.html，3 个文件）、B-emotion-react-prod-2（page.html，2 个文件）。page.html 不参与本文任何指标的计算（只在测量 QA 的独立复数里用到，`scripts/measure/qa.py`）；但 A-preact-prod-1 三次 run 的 `dom.json.gz` 也在其中，而它正是原子类实例最多的站（占全部原子类实例的 10.8%，3.1）。git 里有这个站的 `analysis.json`、`ax.json.gz`、快照和 `results/site_metrics.csv`、`results/report_tables/_extract/*.csv`，所以从 `tables.py` 往后的步骤能复现；但只从 git 仓库无法从原始 DOM 重算这个站的 `analysis.json`，也无法对它重跑 `extract.mjs`。
14. **排名口径**：npm 下载量是 tarball 请求次数，不是站点占有率（见第 2 节）；哪些包「算」框架 / 样式方案 / 组件库是口径决定（被排除的包见 2.1）；GitHub 的 repos 接口返回 403，star 改用搜索 API，6 个仓库用第三方镜像 ungh.cc；monorepo 的 star 是整个仓库的。
15. **测量中途的修正和替换（照实记录）。** 3 站起初被检测器误判：A-vue-prod-2（esa.io）被隐藏的 invisible reCAPTCHA 预载框判成验证码，ADM-filament 被 Cloudflare 注入普通页面的被动脚本判成挑战页，ADM-ngx-admin 的文档返回 HTTP 404（GitHub Pages 式 SPA 回退）被判失败；测量 agent 看截图后只改了「是否拦截 / 失败」的判定规则，用 `--only` 重测这 3 站，采集逻辑没改。ngx-admin 照常测量，记 `spa_fallback_404=true`（页面正文完整，渲染出 dashboard）。另有 2 站因页面不具代表性被选站 agent 按 draw 顺序替换：C-mantine-core-prod-1（retire.run 停放域名 → stars.ensemble.moe）、C-kobalte-core-prod-2（mini-diarium.com 改名通知页 → openbot.run），旧数据在 `raw/_replaced/`，不进入统计（`logs/measure-qa.md` §0）。
16. **骨架识别可能过宽。** 7 站骨架内的可见交互元素占全页 ≥80%：A-vue-prod-1 0.97、C-mui-material-prod-1 0.96、A-svelte-official 0.90、ADM-vue-element-admin 0.88、A-vue-prod-2 0.87、ADM-vue-admin-template 0.81、C-reka-ui-prod-2 0.80。两个 vue-element-admin 系后台以侧栏菜单为主，比例高合理；A-vue-prod-1、C-mui-material-prod-1 是 WordPress 站，可能把整页的导航型内容算进了骨架（推测，`logs/measure-qa.md` §6）。骨架口径的数字（3.1、4.3、6.3）因此会偏向全页口径。
17. **后台 demo 的外部干扰。** vue-element-admin、vue-admin-template 的 demo 页面带 Carbon 广告脚本，广告内容每次加载可能不同（4.1 骨架里的 `data-statview` 变化就来自它）；gentelella 的 demo 托管在 preview.colorlib.com，是第三方预览站，不是项目自己的域名（`logs/admin.md`）。
18. **检测器的已知盲区。** vanilla-extract 生产构建没有运行时标记，检测不到（1.6）；Reka UI 只有部分组件带标记；TanStack Start 的引导脚本 `$_TSR` 水合后自删，Start 与单独的 TanStack Router 无法区分，统一记 `tanstack-router`；Tailwind 在页面没有 Tailwind CSS 变量时按「Tailwind 风格 token 占比 ≥0.30」判定，这个阈值是按 10 个试点定的估计值，测量说明里写明「是推测值，全量后需复核」，本研究没有复核（`scripts/measure/README.md`）。

---

## 2. 技术排名

### 2.1 排名表（每类前 10 + 第 11 名边界组）

| 类 | 名次 | 包 | npm 月下载（2026-11-10~12-09） | GitHub star | star 来源仓库 | agent 补充项 | 备注 |
|---|---|---|---|---|---|---|---|
| A | 1 | react | 1,180,050,284 | 252,514 | react/react（GitHub 搜索 API） |  |  |
| A | 2 | next | 399,669,005 | 144,059 | vercel/next.js（GitHub 搜索 API） |  |  |
| A | 3 | preact | 264,656,915 | 39,043 | preactjs/preact（GitHub 搜索 API） |  |  |
| A | 4 | vue | 116,282,454 | 55,224 | vuejs/core（GitHub 搜索 API） |  |  |
| A | 5 | jquery | 75,951,070 | 60,061 | jquery/jquery（GitHub 搜索 API） |  |  |
| A | 6 | @tanstack/react-start | 66,970,617 | 15,513 | TanStack/router（GitHub 搜索 API，整仓库） | 是 |  |
| A | 7 | solid-js | 55,841,648 | 37,134 | solidjs/solid（GitHub 搜索 API） |  |  |
| A | 8 | astro | 54,575,557 | 64,693 | withastro/astro（GitHub 搜索 API） |  |  |
| A | 9 | svelte | 45,308,379 | 90,285 | sveltejs/svelte（GitHub 搜索 API） |  |  |
| A | 10 | lit | 44,982,475 | 21,924 | lit/lit（GitHub 搜索 API） |  |  |
| A | 11 | @angular/core | 37,350,107 | 101,679 | angular/angular（GitHub 搜索 API，整仓库） |  | 边界组（第 11） |
| B | 1 | tailwindcss | 811,645,879 | 99,242 | tailwindlabs/tailwindcss（GitHub 搜索 API，整仓库） |  |  |
| B | 2 | styled-jsx | 368,305,947 | 7,768 | vercel/styled-jsx（GitHub 搜索 API，整仓库） |  |  |
| B | 3 | sass | 193,065,884 | 4,243 | sass/dart-sass（GitHub 搜索 API） |  |  |
| B | 4 | @emotion/react | 126,169,223 | 18,043 | emotion-js/emotion（GitHub 搜索 API，整仓库） |  |  |
| B | 5 | goober | 87,102,591 | 3,275 | cristianbote/goober（GitHub 搜索 API） | 是 |  |
| B | 6 | styled-components | 64,575,216 | 41,044 | styled-components/styled-components（GitHub 搜索 API） |  |  |
| B | 7 | less | 63,574,976 | 17,004 | less/less.js（GitHub 搜索 API） |  |  |
| B | 8 | bootstrap | 35,599,800 | 175,185 | twbs/bootstrap（GitHub 搜索 API） |  |  |
| B | 9 | stylus | 15,803,854 | 11,318 | stylus/stylus（GitHub 搜索 API） | 是 |  |
| B | 10 | @vanilla-extract/css | 15,235,162 | 10,461 | vanilla-extract-css/vanilla-extract（GitHub 搜索 API，整仓库） |  |  |
| B | 11 | jss | 12,775,926 | 7,039 | cssinjs/jss（GitHub 搜索 API，整仓库） | 是 | 边界组（第 11） |
| C | 1 | @radix-ui/react-dialog | 430,717,418 | 19,839 | radix-ui/primitives（GitHub 搜索 API，整仓库） |  |  |
| C | 2 | @base-ui/react | 137,783,474 | 11,614 | mui/base-ui（GitHub 搜索 API，整仓库） | 是 |  |
| C | 3 | @mui/material | 64,913,435 | 99,475 | mui/material-ui（GitHub 搜索 API，整仓库） |  |  |
| C | 4 | @headlessui/react | 43,508,699 | 28,860 | tailwindlabs/headlessui（GitHub 搜索 API，整仓库） |  |  |
| C | 5 | react-aria-components | 38,928,297 | 16,125 | adobe/react-spectrum（GitHub 搜索 API，整仓库） | 是 |  |
| C | 6 | @kobalte/core | 29,880,083 | 1,927 | kobaltedev/kobalte（GitHub 搜索 API） | 是 |  |
| C | 7 | antd | 23,567,345 | 100,543 | ant-design/ant-design（GitHub 搜索 API） |  |  |
| C | 8 | @mantine/core | 16,849,123 | 32,100 | mantinedev/mantine（GitHub 搜索 API，整仓库） |  |  |
| C | 9 | @headlessui/vue | 15,225,626 | 28,860 | tailwindlabs/headlessui（GitHub 搜索 API，整仓库） | 是 |  |
| C | 10 | reka-ui | 14,836,603 | 7,001 | unovue/reka-ui（GitHub 搜索 API） | 是 |  |
| C | 11 | @angular/material | 14,415,109 | 25,051 | angular/components（GitHub 搜索 API，整仓库） | 是 | 边界组（第 11） |

- 排名规则：先按排除表剔除（每条带理由，`scripts/rankings/decisions.py`，理由写在 `data/rankings_all.csv` 的 status 列），再按 npm 月下载量（2026-11-10 ~ 2026-12-09，30 天）机械排序取前 10；GitHub star 只作参考。
- **被排除的包**共 50 个，其中 22 个如果单独计入，名次会落在前 11：

| 类 | 若计入的名次 | 包 | npm 月下载 | 排除理由（rankings_all.csv status 列，截断到 160 字） |
|---|---|---|---|---|
| A | 1 | vite | 1,253,851,523 | build tool / dev server, not a UI framework (it is a dependency of nearly every modern toolchain) |
| A | 2 | @vitejs/plugin-react | 617,063,744 | build plugin, not a framework |
| A | 3 | react-router | 349,672,325 | routing library (main-agent decision 2026-12-11: not counted); framework-mode-only package @react-router/dev has just 19.6M downloads (outside top 10 anyway). O |
| A | 5 | react-native | 96,298,372 | native (non-DOM) renderer; DOM locators not applicable |
| B | 1 | postcss | 1,892,837,141 | CSS processing tool (parser/transformer infrastructure used by tailwind/autoprefixer/vite etc.), not a styling approach that app authors choose |
| B | 3 | @tailwindcss/postcss | 258,725,472 | sub-package/plugin of tailwindcss (same repo), not counted twice |
| B | 6 | @emotion/styled | 81,394,180 | sub-package of emotion; counted under @emotion/react |
| B | 6 | @mui/styled-engine | 66,915,594 | internal adapter of MUI |
| B | 8 | sass-embedded | 49,846,903 | alternative distribution of the Sass compiler (sass family); counted under sass |
| B | 9 | @emotion/css | 28,415,037 | sub-package of emotion; counted under @emotion/react |
| B | 9 | @tailwindcss/cli | 19,382,693 | sub-package of tailwindcss, not counted twice |
| C | 3 | @mui/system | 68,969,058 | sub-package of @mui/material (same repo mui/material-ui) |
| C | 3 | radix-ui | 125,498,886 | unified re-export package of the same repo (radix-ui/primitives) as @radix-ui/react-dialog; user chose @radix-ui/react-dialog as the shadcn/ui representative; n |
| C | 3 | shadcn | 79,962,168 | CLI that copies source into the user's project; no runtime component package (its downloads are npx/CLI runs); shadcn/ui is represented by @radix-ui/react-dialo |
| C | 4 | @mui/icons-material | 46,544,432 | icon sub-package of MUI |
| C | 4 | react-native-web | 48,711,863 | React Native compatibility layer for the web, not a UI component library in the sense of this study |
| C | 7 | @ant-design/icons | 27,839,039 | icon sub-package of Ant Design |
| C | 8 | @ant-design/cssinjs | 20,787,138 | internal CSS-in-JS engine of Ant Design |
| C | 8 | @mantine/hooks | 18,491,461 | sub-package of @mantine/core |
| C | 8 | @mui/base | 20,375,136 | deprecated, replaced by @base-ui/react |
| C | 8 | @mui/x-data-grid | 20,416,826 | MUI X add-on, depends on @mui/material |
| C | 10 | @mui/lab | 15,195,825 | sub-package of MUI |

只列「若单独计入，名次会在前 11」的被排除包；名次 = 只把这一个包放回该类已计入的包里按下载量排序（其他被排除的包仍不计）。全部被排除的包及理由见 data/rankings_all.csv（status 以 excluded: 开头）。

- 影响最大的几处口径决定（都是口径选择，不是测量结果）：
  - **react-router**（349,672,325/月）按路由库不计，计入的话是 A 类第 3。它的 framework 模式专用包 @react-router/dev 只有 19,647,518/月（计入是第 13），主 agent 据此决定不计（`CONVENTIONS.md`「第1步最终口径」）。反过来，@tanstack/react-start 按全栈元框架计入（第 6）。
  - **vite、@vitejs/plugin-react、postcss、@tailwindcss/postcss** 是构建工具或插件，页面上不是一种 UI 技术；**react-native、react-native-web** 不是以 DOM 为主的 UI 技术。
  - **radix-ui**（125,498,886/月）是 @radix-ui/react-dialog 同一仓库的统一导出包，用户指定 @radix-ui/react-dialog 代表 shadcn/ui，不重复计；**shadcn**（79,962,168/月）是把源码复制进项目的 CLI，下载量是 CLI 运行次数。
  - 同一库的子包、图标包、内部引擎（@emotion/styled、@mui/system、@ant-design/icons、@ant-design/cssinjs 等）合并到主包，不重复计。
- **边界组**：每类第 11 名也抽样测量（A=@angular/core、B=jss、C=@angular/material），不算前 10，单独标注。理由（`CONVENTIONS.md`「第1步最终口径」，主 agent 决定）：边界附近的名次受口径影响大，把 @tanstack/react-start 算作元框架就让 @angular/core 从第 10 降到第 11；多测一名让结论对口径不那么敏感，同时保留企业后台常见的 Angular。
- C 类按用户规则把 headless（无样式）库计入，前 10 里有 7 个是无样式库（@radix-ui/react-dialog、@base-ui/react、@headlessui/react、react-aria-components、@kobalte/core、@headlessui/vue、reka-ui）。注：`logs/rankings.md` 第 5 节写的是「6 个」，按它自己列出的包是 7 个。

### 2.2 下载量的偏差（摘自 `logs/rankings.md` 第 6 节）

- **被依赖推高**（依赖关系为实测，影响幅度为推测）：styled-jsx 是 `next` 的 `dependencies`，装 next 就会下载；goober 是 `react-hot-toast` 的依赖；@emotion/react 是 MUI、Chakra 的 peerDependencies；@radix-ui/react-dialog 被 cmdk、vaul、`radix-ui` 统一包依赖，一个 shadcn 项目会多次触发下载。
- **构建时工具**：sass、less、stylus 被 next/vite/各类 loader 列为 peer，页面上没有它们的痕迹。
- **CI 重复安装**（推测）：每次 CI 构建执行 `npm install` 都计一次下载，依赖多的项目和活跃的 monorepo 会放大下载量；发布频繁的包（如 `@mantine/core`、`@ark-ui/react`）在发布高峰期也有放大。
- **被低估**（推测）：jQuery、Bootstrap、Alpine.js、htmx、layui 大量通过 CDN 或静态拷贝引入，不计入 npm；国内项目常用镜像源（npmmirror）或私有源，Element Plus、Ant Design Vue、Vant 等国内主流库在本榜靠后。
- npm 不提供反向依赖总数，所以「下载量里有多少来自依赖」测不出来。本排名只适合粗筛「是否主流」，不是站点占有率。

### 2.3 与用户候选清单的差异

用户给了 44 个候选，其中 22 个进入前 10（逐项结果见附录 C）。

- **新增（agent 补充、按下载量进入前 10，8 个）**：@tanstack/react-start（A）、goober（B）、stylus（B）、@base-ui/react（C）、react-aria-components（C）、@kobalte/core（C）、@headlessui/vue（C）、reka-ui（C）。第 11 名边界组里 jss、@angular/material 也是补充项。
- **改名 / 弃用**：npm 标了 deprecated 的候选 6 个：node-sass（B）、@base-ui-components/react（C）、@material-ui/core（C）、@mui/base（C）、@nextui-org/react（C）、@nuxt/ui-pro（C）。其中 @nextui-org/react 已改名 @heroui/react（用户候选已用新名），@base-ui-components/react 改名 @base-ui/react，@mui/base 被 @base-ui/react 取代。用户候选里 element-ui 没有被标 deprecated，但最后发布是 2023-08（Vue 2 已停止维护）；ant-design-vue 最后发布 2024-11。
- **落选（下载量在 10 名外）**：nuxt（A）、@sveltejs/kit（A）、alpinejs（A）、htmx.org（A）、unocss（B）、@pandacss/dev（B）、element-plus（C）、element-ui（C）、vuetify（C）、@chakra-ui/react（C）、ant-design-vue（C）、naive-ui（C）、primevue（C）、primereact（C）、quasar（C）、react-bootstrap（C）、@arco-design/web-react（C）、tdesign-vue-next（C）、vant（C）、@heroui/react（C）、layui（C）。@angular/core 为第 11 名（边界组，仍测量）。

---

## 3. class 与 id 的形态

### 3.1 class token 的四类占比

本节数字依赖 class 分类器（规则见 1.4，精度见 1.7）。每格给两个数：**站点中位数**（每站权重相同，作主口径）和括号里的**样本内合计**（大页面权重大）。语义类的数字都是上限（第 2 轮 semantic 精确率 70%）。

**按选站分组，全页，token 实例口径**（每格 = 站点中位数（样本内合计）；分母 = 该范围全部 class token 实例）：

| 分组 | n（有 class 的站） | 哈希/生成 中位数（合计） | 组件库前缀 中位数（合计） | 原子类 中位数（合计） | 语义/其他 中位数（合计） |
|---|---|---|---|---|---|
| A 框架 | 33 | 0.1%（3.2%） | 0.3%（6.4%） | 4.3%（78.3%） | 29.9%（12.1%） |
| B CSS 方案 | 33 | 1.1%（14.9%） | 9.2%（11.4%） | 0.6%（51.3%） | 26.6%（22.4%） |
| C 组件库 | 32 | 0%（5.7%） | 4.5%（24.3%） | 15.3%（58.8%） | 5%（11.3%） |
| ADMIN 后台 | 10 | 0%（11.4%） | 62.4%（46.6%） | 0.6%（34.1%） | 2.5%（7.9%） |
| A+B+C（非后台） | 98 | 0.1%（7.7%） | 4.3%（14.7%） | 2.9%（62.6%） | 13.3%（14.9%） |
| 全部 | 108 | 0.1%（8%） | 6.4%（17.2%） | 1.8%（60.3%） | 10.3%（14.4%） |
| 官网 official | 32 | 1.9%（11.4%） | 7.9%（22.1%） | 0.4%（55.6%） | 5.6%（10.9%） |
| 生产站 production | 66 | 0.1%（5.9%） | 2.9%（10.9%） | 9.7%（66.2%） | 25.3%（17%） |
| 后台 admin | 10 | 0%（11.4%） | 62.4%（46.6%） | 0.6%（34.1%） | 2.5%（7.9%） |

**去重口径**（分母 = 该范围内不同 token 数）：

| 分组 | n（有 class 的站） | 哈希/生成 中位数（合计） | 组件库前缀 中位数（合计） | 原子类 中位数（合计） | 语义/其他 中位数（合计） |
|---|---|---|---|---|---|
| A 框架 | 33 | 0.2%（6.8%） | 2.8%（6.4%） | 4.5%（58.6%） | 39.7%（28.2%） |
| B CSS 方案 | 33 | 3.4%（19.8%） | 10.9%（11.3%） | 1.4%（44.2%） | 22.3%（24.7%） |
| C 组件库 | 32 | 0%（14.8%） | 6.5%（17.8%） | 29.3%（51.7%） | 5.6%（15.7%） |
| ADMIN 后台 | 10 | 0.1%（8.5%） | 57.7%（54.4%） | 1.2%（18.1%） | 9.2%（18.9%） |
| A+B+C（非后台） | 98 | 0.4%（13.4%） | 5.8%（11.9%） | 3.6%（51.9%） | 20%（22.7%） |
| 全部 | 108 | 0.4%（13%） | 6.9%（15.6%） | 2.8%（49%） | 19%（22.4%） |
| 官网 official | 32 | 2.6%（21.5%） | 6.7%（14.7%） | 1.4%（51.4%） | 7.8%（12.4%） |
| 生产站 production | 66 | 0.4%（9%） | 4.3%（10.4%） | 7.5%（52.2%） | 22.7%（28.3%） |
| 后台 admin | 10 | 0.1%（8.5%） | 57.7%（54.4%） | 1.2%（18.1%） | 9.2%（18.9%） |

**骨架区域，token 实例口径**（有骨架的 101 站）：

| 分组 | n（有 class 的站） | 哈希/生成 中位数（合计） | 组件库前缀 中位数（合计） | 原子类 中位数（合计） | 语义/其他 中位数（合计） |
|---|---|---|---|---|---|
| A 框架 | 32 | 0%（4.8%） | 0%（3.2%） | 4.6%（62.3%） | 36.4%（29.7%） |
| B CSS 方案 | 28 | 1.1%（28.4%） | 0.5%（7.3%） | 3.1%（42.5%） | 20.8%（21.8%） |
| C 组件库 | 31 | 0%（9%） | 2.3%（14.2%） | 0.5%（55.7%） | 5.4%（21.1%） |
| ADMIN 后台 | 10 | 0%（8.1%） | 65.9%（55.8%） | 0.1%（22.8%） | 6.6%（13.3%） |
| A+B+C（非后台） | 91 | 0%（11.5%） | 0%（9.3%） | 2%（55.2%） | 12.9%（24%） |
| 全部 | 101 | 0%（11.1%） | 1.6%（15.7%） | 1%（50.7%） | 11.9%（22.5%） |
| 官网 official | 31 | 2%（14.5%） | 2.3%（6.1%） | 0%（72.4%） | 2.8%（7.1%） |
| 生产站 production | 60 | 0%（9.1%） | 0%（12%） | 5.3%（40.6%） | 25.2%（38.4%） |
| 后台 admin | 10 | 0%（8.1%） | 65.9%（55.8%） | 0.1%（22.8%） | 6.6%（13.3%） |

骨架的去重口径见 `results/report_tables/t3_cls_group_sk_uniq.md`。

**按运行时检测到的技术（≥3 站的技术；一个站可属多个技术）**，全页，token 实例口径：

| 运行时检测技术（≥3 站） | n（有 class 的站） | 哈希/生成 中位数（合计）〔站点最小–最大〕 | 组件库前缀 中位数（合计）〔站点最小–最大〕 | 原子类 中位数（合计）〔站点最小–最大〕 | 语义/其他 中位数（合计）〔站点最小–最大〕 |
|---|---|---|---|---|---|
| react（框架，45 站） | 45 | 4.2%（9.2%）〔0%–97.3%〕 | 5.5%（14.2%）〔0%–94.5%〕 | 8.7%（67.7%）〔0%–99.9%〕 | 3.1%（8.9%）〔0%–100%〕 |
| no-framework-detected（框架，17 站） | 17 | 0%（1.1%）〔0%–25.8%〕 | 18.4%（29.3%）〔0%–80.8%〕 | 3.3%（21%）〔0%–75.2%〕 | 65.2%（48.6%）〔0.3%–100%〕 |
| web-components（框架，9 站） | 9 | 3.8%（13.2%）〔0%–97.6%〕 | 0.2%（3.2%）〔0%–17.5%〕 | 10.1%（58.3%）〔0%–94.8%〕 | 61.8%（25.3%）〔2%–100%〕 |
| vue3（框架，8 站） | 8 | 0%（3.1%）〔0%–26.8%〕 | 3.1%（4.5%）〔0.2%–18.3%〕 | 55.1%（78.4%）〔0%–98%〕 | 21.6%（13.9%）〔0.5%–97.2%〕 |
| angular（框架，7 站） | 7 | 0%（3.1%）〔0%–17.4%〕 | 46.4%（74.3%）〔11%–93.1%〕 | 1%（6.7%）〔0%–33.8%〕 | 29.3%（15.9%）〔6.9%–89%〕 |
| preact（框架，7 站） | 7 | 3.7%（6.5%）〔0%–100%〕 | 0%（38.8%）〔0%–93.1%〕 | 0%（0.3%）〔0%–1.9%〕 | 33.3%（54.4%）〔0%–96.5%〕 |
| solid（框架，7 站） | 7 | 2.1%（15.8%）〔0%–96.2%〕 | 0%（0.1%）〔0%–4.5%〕 | 0%（55.2%）〔0%–90.7%〕 | 15.6%（28.8%）〔0%–100%〕 |
| svelte（框架，4 站） | 4 | 3.3%（6.8%）〔0.2%–53.7%〕 | 0%（1.1%）〔0%–2.1%〕 | 53.9%（84%）〔0.3%–97.5%〕 | 23.2%（8.1%）〔0.2%–85.4%〕 |
| vue2（框架，4 站） | 4 | 0%（0%）〔0%–0.1%〕 | 40.3%（33.7%）〔12.8%–63.1%〕 | 0%（0.1%）〔0%–0.1%〕 | 59.6%（66.2%）〔36.9%–87%〕 |
| lit（框架，3 站） | 3 | 0%（18%）〔0%–26.8%〕 | 10.8%（13.8%）〔0%–17.5%〕 | 1.8%（11.8%）〔0%–17.1%〕 | 87.4%（56.4%）〔38.5%–100%〕 |
| nextjs（元框架，28 站） | 28 | 0.4%（5.3%）〔0%–97.3%〕 | 1.8%（14%）〔0%–87.2%〕 | 53.7%（75%）〔0%–99.9%〕 | 2.9%（5.7%）〔0%–95.1%〕 |
| astro（元框架，8 站） | 8 | 0%（15.7%）〔0%–97.6%〕 | 0.2%（2%）〔0%–26.9%〕 | 32.4%（67.1%）〔0%–97.5%〕 | 15.4%（15.1%）〔2%–100%〕 |
| tanstack-router（元框架，5 站） | 5 | 0%（0%）〔0%–0%〕 | 0%（0.8%）〔0%–10.2%〕 | 94.7%（88.4%）〔0%–99.9%〕 | 5.3%（10.7%）〔0.1%–100%〕 |
| sveltekit（元框架，3 站） | 3 | 2.7%（6.9%）〔0.2%–53.7%〕 | 0%（1.2%）〔0%–2.1%〕 | 97.1%（86.6%）〔0.3%–97.5%〕 | 0.3%（5.3%）〔0.2%–46.1%〕 |
| tailwind（样式，33 站） | 33 | 0%（0.6%）〔0%–8.9%〕 | 0.3%（2.3%）〔0%–33.9%〕 | 95.2%（92.6%）〔9.9%–99.9%〕 | 2.2%（4.5%）〔0%–90.1%〕 |
| emotion（样式，14 站） | 14 | 30.7%（40%）〔0%–67.1%〕 | 57.7%（46.9%）〔0%–94.5%〕 | 0%（0.8%）〔0%–14.9%〕 | 3%（12.3%）〔0.4%–100%〕 |
| css-modules（样式，13 站） | 13 | 26.8%（13.3%）〔0.1%–97.3%〕 | 11.6%（18.2%）〔0%–93.1%〕 | 3.5%（53.2%）〔0%–97.4%〕 | 4.5%（15.3%）〔0%–61.8%〕 |
| goober（样式，5 站） | 5 | 64.8%（3.6%）〔0%–100%〕 | 0%（5.8%）〔0%–6.1%〕 | 0.6%（2.2%）〔0%–48.8%〕 | 33.3%（88.4%）〔0%–93.4%〕 |
| styled-components（样式，5 站） | 5 | 41.5%（23%）〔1.1%–97.3%〕 | 26%（60.8%）〔0%–81.4%〕 | 0%（0.6%）〔0%–8.7%〕 | 3.9%（15.6%）〔2.7%–64.2%〕 |
| jss（样式，4 站） | 4 | 36.5%（29.9%）〔17.6%–49.5%〕 | 50.8%（58.3%）〔24.7%–73.6%〕 | 0%（0%）〔0%–0%〕 | 1.1%（11.8%）〔0%–57.7%〕 |
| styled-jsx（样式，3 站） | 3 | 37.9%（27.6%）〔4.1%–41.5%〕 | 0.2%（9.5%）〔0%–21.7%〕 | 0.7%（6.8%）〔0%–14.9%〕 | 58.5%（56.1%）〔25.4%–95.1%〕 |
| antd-cssinjs（样式，3 站） | 3 | 30.3%（30.2%）〔25.3%–36%〕 | 69.3%（68.4%）〔63.1%–71.5%〕 | 0%（0%）〔0%–0%〕 | 0.9%（1.4%）〔0.4%–3.2%〕 |
| bootstrap（UI 库，15 站） | 15 | 0%（5%）〔0%–37.9%〕 | 26.9%（44%）〔16.2%–86.6%〕 | 20.7%（30%）〔0.3%–75.2%〕 | 25.4%（20.9%）〔0.3%–82.2%〕 |
| radix-primitives（UI 库，7 站） | 7 | 0.5%（4.8%）〔0.1%–45.5%〕 | 5.5%（13.7%）〔0%–87.2%〕 | 90.3%（75.6%）〔0%–98.6%〕 | 2.4%（5.9%）〔0%–25.4%〕 |
| angular-material（UI 库，6 站） | 6 | 4.5%（3.3%）〔0%–17.4%〕 | 46.5%（76.6%）〔11%–93.1%〕 | 0.5%（4.5%）〔0%–27.3%〕 | 29.6%（15.6%）〔6.9%–89%〕 |
| base-ui（UI 库，6 站） | 6 | 0%（15.5%）〔0%–64%〕 | 1.2%（2%）〔0%–10.2%〕 | 74.5%（70%）〔0%–98.7%〕 | 17.7%（12.6%）〔1.3%–90.1%〕 |
| headlessui（UI 库，6 站） | 6 | 0%（0%）〔0%–0%〕 | 0.1%（0.9%）〔0%–3.6%〕 | 97.9%（96.9%）〔93.1%–99.9%〕 | 1.4%（2.2%）〔0.1%–3.9%〕 |
| react-aria（UI 库，5 站） | 5 | 0%（2.4%）〔0%–4.2%〕 | 1.7%（1.8%）〔0%–10.2%〕 | 83.1%（84.8%）〔48.8%–98.6%〕 | 11%（10.9%）〔1.2%–46.7%〕 |
| mui（UI 库，4 站） | 4 | 38.5%（27.6%）〔18.4%–67.1%〕 | 59.8%（71.1%）〔30.1%–81.2%〕 | 0%（0%）〔0%–0%〕 | 1.7%（1.2%）〔0.4%–2.9%〕 |
| kobalte（UI 库，4 站） | 4 | 47.7%（14%）〔0%–96.2%〕 | 0%（0.1%）〔0%–4.5%〕 | 0%（57.4%）〔0%–90.7%〕 | 6.6%（28.5%）〔0%–100%〕 |
| antd（UI 库，4 站） | 4 | 27.8%（28.4%）〔4.3%–36%〕 | 70.4%（70.3%）〔63.1%–94.5%〕 | 0%（0%）〔0%–0%〕 | 1.1%（1.4%）〔0.4%–3.2%〕 |
| mantine（UI 库，4 站） | 4 | 46.2%（45.8%）〔31%–49.5%〕 | 47.1%（46.4%）〔43.7%–52.3%〕 | 0%（0%）〔0%–0%〕 | 5.9%（7.8%）〔0%–25.1%〕 |
| shadcn/ui（UI 库，3 站） | 3 | 0.1%（0.1%）〔0.1%–0.2%〕 | 0%（0.4%）〔0%–5.5%〕 | 97.4%（97.5%）〔94.3%–98.6%〕 | 1.2%（2%）〔0%–2.4%〕 |

每格后面的〔最小–最大〕是该技术各站占比的范围，范围很宽的格子说明中位数只代表一部分站。全部技术（含 1–2 站的）见 `t3_cls_techall_*`；去重口径、骨架口径见 `t3_cls_tech_{pg,sk}_{inst,uniq}`。各技术 3–45 站，多数只有 3–7 站，按技术的数字只能看方向。测量脚本另外输出了逐技术、逐组的汇总 `results/by_tech.csv`、`results/by_group.csv`（每个指标的 n、中位数、最小、最大）；本文的表不读它们，但用同一份 `site_metrics.csv` 核对过：四类 class 占比的 n / 中位数 / 最小 / 最大，逐技术 192/192 行一致、逐组 20/20 行一致（实测）。

**口径敏感性**（全部 108 站，全页，token 实例）：

| 类别（全页，token 实例） | n 站 | 站点中位数 | 合计 | 中位数（Prism 算语义） | 合计（Prism 算语义） | 分子最大的站（占该类全部实例） | 去掉 1 个站对合计影响最大 |
|---|---|---|---|---|---|---|---|
| 哈希/生成 | 108 | 0.1% | 8% | 0.1% | 8% | B-vanilla-extract-css-prod-1 4,957（24.5%） | 去掉 B-vanilla-extract-css-prod-1 → 6.3% |
| 组件库前缀 | 108 | 6.4% | 17.2% | 3.9% | 13.1% | C-angular-material-prod-2 8,833（20.4%） | 去掉 C-angular-material-prod-2 → 14.3% |
| 原子类 | 108 | 1.8% | 60.3% | 1.8% | 60.3% | A-preact-prod-1 16,393（10.8%） | 去掉 A-preact-prod-1 → 57.8% |
| 语义/其他 | 108 | 10.3% | 14.4% | 25.5% | 18.6% | B-styled-components-prod-1 4,635（12.8%） | 去掉 B-styled-components-prod-1 → 12.8% |

Prism 语法高亮类（`token keyword` 等，规则 a5，归 library:prism）出现在 8 个站，共 10,518 个实例：B-styled-components-official 3,442、C-radix-ui-react-dialog-official 1,838、C-mui-material-official 1,653、A-preact-official 1,190、B-emotion-react-official 1,101、C-mui-material-prod-1 800、B-jss-official 476、C-antd-prod-1 18。「Prism 算语义」= 把这些实例从 library 挪回 semantic（规则修改前的归法），hash、atomic 不受影响。来源：raw/<site>/analysis.json → runs.run1.page.cls.subrules、results/site_metrics.csv。

读表要点：
- **中位数和合计差得很远，而且四类的中位数加起来远不到 100%。** 全部样本原子类中位数 1.8%、合计 60.3%。原因是分布两极：32 个站原子类超过一半（其中 30 个检测到 Tailwind），一半的站不超过 1.8%；运行时检测到 Tailwind 的 33 个站占了全部 class token 实例的 62.8%、原子类实例的 96.4%（实测，n=108 站）。合计不是被单个站拉高的：去掉原子类实例最多的 A-preact-prod-1，合计只降到 57.8%（实测）。所以「典型站点」看中位数，「随机抽一个 class token」看合计。
- **Prism 代码高亮类的归属会明显改变组件库类和语义类的数字。** 带代码示例的文档站上，Prism（或基于它的 prism-react-renderer 等）给代码里的每个词法单元生成 `<span class="token keyword">` 这类元素：8 个站共 10,518 个实例（B-styled-components-official 3,442、C-radix-ui-react-dialog-official 1,838、C-mui-material-official 1,653、A-preact-official 1,190、B-emotion-react-official 1,101、C-mui-material-prod-1 800、B-jss-official 476、C-antd-prod-1 18）（实测）。现在按「第三方插件生成的类」归 library；如果改算语义类，组件库类合计 17.2% → 13.1%、中位数 6.4% → 3.9%，语义类合计 14.4% → 18.6%、中位数 10.3% → 25.5%（实测）。语义类中位数变化这么大，是因为各站语义类占比在中位数附近分布稀疏，挪动 8 个站就能让中位数跨过一段空档：**语义类的中位数本身也不稳**，只能读作「典型站点有一到两成多的 class 是手写语义类或无法归类的」（推测）。后台组没有 Prism，不受影响。
- **单站影响**：哈希类实例有 24.5% 来自 B-vanilla-extract-css-prod-1（去掉后合计 8% → 6.3%）；组件库类有 20.4% 来自 C-angular-material-prod-2（去掉后 14.3%）（实测）。
- 哈希类出现在 60/108 个站，超过一半的只有 12 站；组件库 / 第三方前缀类出现在 78/108 站（实测）。
- **按技术**：检测到 Tailwind 的站原子类中位数 95.2%（n=33）；emotion 站哈希类 30.7%、组件库类 57.7%（n=14）；MUI、antd、Mantine 站哈希类中位数 38.5%、27.8%、46.2%（各 n=4）；Bootstrap 站组件库类 26.9%、原子类 20.7%（n=15）；检测不到框架的站语义类 65.2%（n=17）（均为站点中位数，实测）。也就是说，用 CSS-in-JS 组件库的页面上，相当一部分 class 是哈希类。
- **后台组的组件库前缀类最多**：中位数 62.4%（合计 46.6%），A+B+C 为 4.3%（14.7%）；骨架内中位数 65.9%；语义类中位数只有 2.5%，A+B+C 为 13.3%（实测，n=10 / 98 站）。规则修改前后台组 library 合计是 40.0%，新增的 AdminLTE / Tabler 词表、Filament、Nebular 等规则把它提到了 46.6%（1.7）。
- **全页 vs 骨架**：骨架内语义类合计 22.5%（全页 14.4%），原子类 50.7%（全页 60.3%）；中位数口径下语义类 11.9%（全页 10.3%）（实测，n=101 / 108 站）。骨架里 Prism 只出现在 1 个站（C-mui-material-prod-1 800）。
- **实例 vs 去重**：去重后哈希类合计从 8% 升到 13%，原子类从 60.3% 降到 49%：原子类是少数 token 大量重复，哈希类是很多 token 各用几次（实测）。

哈希类按子规则（全页 run1，token 实例）：

| hash 子规则 | token 实例数（全页 run1） | 占全部 hash 实例 | 出现站点数 |
|---|---|---|---|
| random-looking | 7,272 | 36% | 17 |
| emotion/cssinjs | 2,800 | 13.9% | 9 |
| hex-hash-suffix | 1,373 | 6.8% | 8 |
| cssmod-vite | 1,038 | 5.1% | 5 |
| cssmod-webpack | 855 | 4.2% | 5 |
| antd-style | 826 | 4.1% | 4 |
| emotion-keyed | 724 | 3.6% | 2 |
| cssmod-turbopack | 698 | 3.5% | 2 |
| styled-components | 482 | 2.4% | 4 |
| styled-components-generated | 480 | 2.4% | 4 |
| cssmod-local__hash | 472 | 2.3% | 1 |
| angular-anim | 454 | 2.2% | 3 |
| family-shared-suffix | 398 | 2% | 1 |
| cssmod-lightningcss | 369 | 1.8% | 7 |
| styled-jsx | 309 | 1.5% | 3 |
| antd-cssvar | 282 | 1.4% | 2 |
| svelte | 253 | 1.3% | 4 |
| random-segment | 242 | 1.2% | 11 |
| hash5-suffix | 232 | 1.1% | 2 |
| goober | 187 | 0.9% | 4 |
| family-counter | 167 | 0.8% | 1 |
| jss | 87 | 0.4% | 1 |
| jss-dev | 74 | 0.4% | 3 |
| mantine-hash | 58 | 0.3% | 2 |
| lib-prefixed-random | 24 | 0.1% | 3 |
| react-useid-embedded | 20 | 0.1% | 1 |
| styled-components-useid | 8 | 0% | 1 |
| cssmod-triple-underscore | 7 | 0% | 2 |
| cssmod-local_hash4 | 1 | 0% | 1 |

来源：raw/<site>/analysis.json → runs.run1.page.cls.subrules（每站只保留前 40 个子规则，长尾可能漏计）。

### 3.2 id

**按选站分组**（全页；「带 id 元素占全部元素」分母 = 全部记录元素，「自动 id 占比」分母 = 带 id 的元素）：

| 分组 | 站点数 | 带 id 元素占全部元素 中位数（合计） | 有 id 的站 | 自动 id 占带 id 元素 中位数（合计） | 有自动 id 的站 | 带 id 元素合计 | 自动 id 合计 |
|---|---|---|---|---|---|---|---|
| A 框架 | 33 | 3.94%（3.86%） | 33/33 | 0%（12.3%） | 14/33 | 983 | 121 |
| B CSS 方案 | 33 | 2.59%（3.42%） | 30/33 | 0%（30.2%） | 11/33 | 956 | 289 |
| C 组件库 | 32 | 2.04%（5.28%） | 32/32 | 50%（83.2%） | 28/32 | 1,534 | 1,276 |
| ADMIN 后台 | 10 | 1.73%（1.29%） | 10/10 | 12.5%（27.3%） | 6/10 | 128 | 35 |
| A+B+C（非后台） | 98 | 2.73%（4.21%） | 95/98 | 14.3%（48.5%） | 53/98 | 3,473 | 1,686 |
| 全部 | 108 | 2.49%（3.9%） | 105/108 | 14.3%（47.8%） | 59/108 | 3,601 | 1,721 |
| 官网 official | 32 | 2.02%（3.29%） | 31/32 | 33.3%（56.3%） | 17/32 | 966 | 544 |
| 生产站 production | 66 | 3.06%（4.72%） | 64/66 | 13.2%（45.6%） | 36/66 | 2,507 | 1,142 |
| 后台 admin | 10 | 1.73%（1.29%） | 10/10 | 12.5%（27.3%） | 6/10 | 128 | 35 |

**骨架区域**：

| 分组 | 站点数 | 带 id 元素占全部元素 中位数（合计） | 有 id 的站 | 自动 id 占带 id 元素 中位数（合计） | 有自动 id 的站 | 带 id 元素合计 | 自动 id 合计 |
|---|---|---|---|---|---|---|---|
| A 框架 | 33 | 1.37%（3.09%） | 18/33 | 0%（23%） | 4/33 | 165 | 38 |
| B CSS 方案 | 33 | 2.25%（4.67%） | 19/33 | 0%（24.3%） | 7/33 | 189 | 46 |
| C 组件库 | 32 | 1.37%（6.19%） | 21/32 | 100%（80.9%） | 17/32 | 345 | 279 |
| ADMIN 后台 | 10 | 0.92%（1.07%） | 8/10 | 15%（41.2%） | 4/10 | 34 | 14 |
| A+B+C（非后台） | 98 | 2.02%（4.67%） | 58/98 | 0%（51.9%） | 28/98 | 699 | 363 |
| 全部 | 108 | 1.37%（4.04%） | 66/108 | 0%（51.4%） | 32/108 | 733 | 377 |
| 官网 official | 32 | 2.38%（6.74%） | 23/32 | 66.7%（83.6%） | 12/32 | 299 | 250 |
| 生产站 production | 66 | 1.46%（3.8%） | 35/66 | 0%（28.2%） | 16/66 | 400 | 113 |
| 后台 admin | 10 | 0.92%（1.07%） | 8/10 | 15%（41.2%） | 4/10 | 34 | 14 |

**按运行时检测到的技术（≥3 站）**，全页：

| 分组 | 站点数 | 带 id 元素占全部元素 中位数（合计）〔站点最小–最大〕 | 有 id 的站 | 自动 id 占带 id 元素 中位数（合计）〔站点最小–最大〕 | 有自动 id 的站 | 带 id 元素合计 | 自动 id 合计 |
|---|---|---|---|---|---|---|---|
| react（框架，45 站） | 45 | 2.07%（2.85%）〔0.29%–17.57%〕 | 45/45 | 40.7%（55.7%）〔0%–99.7%〕 | 35/45 | 1,406 | 783 |
| no-framework-detected（框架，17 站） | 17 | 4.65%（5.66%）〔0%–52.81%〕 | 16/17 | 0%（19.9%）〔0%–72.5%〕 | 3/17 | 667 | 133 |
| web-components（框架，9 站） | 9 | 2.59%（3.15%）〔0%–9.77%〕 | 8/9 | 13.9%（21.7%）〔0%–54.7%〕 | 5/9 | 391 | 85 |
| vue3（框架，8 站） | 8 | 1.95%（1.73%）〔0.48%–3.07%〕 | 8/8 | 8.3%（16.4%）〔0%–75%〕 | 4/8 | 67 | 11 |
| angular（框架，7 站） | 7 | 5.51%（8.78%）〔0.11%–13.25%〕 | 7/7 | 66.7%（82.2%）〔0%–100%〕 | 5/7 | 667 | 548 |
| preact（框架，7 站） | 7 | 2.44%（4.02%）〔0%–16.16%〕 | 6/7 | 0%（42.6%）〔0%–59.4%〕 | 2/7 | 136 | 58 |
| solid（框架，7 站） | 7 | 3.97%（5.13%）〔0.54%–12.7%〕 | 7/7 | 39.4%（65.8%）〔0%–81.1%〕 | 4/7 | 228 | 150 |
| svelte（框架，4 站） | 4 | 1%（1.51%）〔0.42%–4.7%〕 | 4/4 | 0%（0%）〔0%–0%〕 | 0/4 | 17 | 0 |
| vue2（框架，4 站） | 4 | 2.6%（3.72%）〔1.82%–4.77%〕 | 4/4 | 18.5%（15.4%）〔0%–25%〕 | 3/4 | 91 | 14 |
| lit（框架，3 站） | 3 | 2.78%（4.64%）〔2.17%–9.77%〕 | 3/3 | 16.7%（10.3%）〔0%–44.4%〕 | 2/3 | 117 | 12 |
| nextjs（元框架，28 站） | 28 | 1.84%（2.5%）〔0.31%–17.57%〕 | 28/28 | 38%（41.1%）〔0%–98%〕 | 23/28 | 805 | 331 |
| astro（元框架，8 站） | 8 | 3.19%（3.39%）〔0%–5.81%〕 | 7/8 | 0%（1.8%）〔0%–16.7%〕 | 1/8 | 225 | 4 |
| tanstack-router（元框架，5 站） | 5 | 1.67%（1.57%）〔0.58%–5.43%〕 | 5/5 | 46.7%（57.4%）〔25%–93.9%〕 | 5/5 | 101 | 58 |
| sveltekit（元框架，3 站） | 3 | 0.8%（1.56%）〔0.42%–4.7%〕 | 3/3 | 0%（0%）〔0%–0%〕 | 0/3 | 15 | 0 |
| tailwind（样式，33 站） | 33 | 1.9%（3.42%）〔0.31%–12.7%〕 | 33/33 | 48.9%（57.7%）〔0%–99.7%〕 | 26/33 | 1,169 | 675 |
| emotion（样式，14 站） | 14 | 2.06%（2.21%）〔0.29%–5.12%〕 | 14/14 | 45.4%（64%）〔0%–98%〕 | 10/14 | 308 | 197 |
| css-modules（样式，13 站） | 13 | 2.59%（2.79%）〔0.12%–6.7%〕 | 13/13 | 28.6%（47.7%）〔0%–98%〕 | 10/13 | 516 | 246 |
| goober（样式，5 站） | 5 | 3.21%（6.56%）〔0%–11.95%〕 | 4/5 | 36.3%（70.3%）〔0%–94.7%〕 | 2/5 | 202 | 142 |
| styled-components（样式，5 站） | 5 | 1.64%（3.64%）〔0.41%–17.57%〕 | 5/5 | 0%（12.2%）〔0%–14.3%〕 | 1/5 | 98 | 12 |
| jss（样式，4 站） | 4 | 2.29%（2.38%）〔1.2%–5.41%〕 | 4/4 | 0%（16.7%）〔0%–75%〕 | 1/4 | 18 | 3 |
| styled-jsx（样式，3 站） | 3 | 2.07%（3.02%）〔0.42%–5.12%〕 | 3/3 | 11.1%（29.1%）〔0%–35.4%〕 | 2/3 | 86 | 25 |
| antd-cssinjs（样式，3 站） | 3 | 0.72%（1.06%）〔0.38%–2.55%〕 | 3/3 | 71.4%（79.3%）〔50%–88.9%〕 | 3/3 | 29 | 23 |
| bootstrap（UI 库，15 站） | 15 | 5.12%（4.4%）〔0%–10.83%〕 | 14/15 | 0%（6.3%）〔0%–100%〕 | 3/15 | 479 | 30 |
| radix-primitives（UI 库，7 站） | 7 | 1.65%（2.02%）〔0.34%–5.12%〕 | 7/7 | 66.7%（51.9%）〔28.6%–81.8%〕 | 7/7 | 185 | 96 |
| angular-material（UI 库，6 站） | 6 | 4.72%（9.21%）〔0.11%–13.25%〕 | 6/6 | 70.8%（94.6%）〔0%–100%〕 | 5/6 | 579 | 548 |
| base-ui（UI 库，6 站） | 6 | 3.62%（2.42%）〔1.67%–10.17%〕 | 6/6 | 59.9%（65.4%）〔46.7%–93.9%〕 | 6/6 | 182 | 119 |
| headlessui（UI 库，6 站） | 6 | 1.44%（1.96%）〔0.38%–8.06%〕 | 6/6 | 37%（43.4%）〔28.6%–75%〕 | 6/6 | 83 | 36 |
| react-aria（UI 库，5 站） | 5 | 5.43%（8.21%）〔2.06%–12.29%〕 | 5/5 | 93.9%（94.6%）〔25%–99.7%〕 | 5/5 | 386 | 365 |
| mui（UI 库，4 站） | 4 | 1.48%（1.13%）〔0.29%–2.38%〕 | 4/4 | 0%（30.6%）〔0%–40.7%〕 | 1/4 | 36 | 11 |
| kobalte（UI 库，4 站） | 4 | 4.42%（5.38%）〔1.17%–12.7%〕 | 4/4 | 45%（68.5%）〔39.4%–81.1%〕 | 4/4 | 219 | 150 |
| antd（UI 库，4 站） | 4 | 1.63%（1.24%）〔0.38%–3.24%〕 | 4/4 | 60.7%（64.9%）〔12.5%–88.9%〕 | 4/4 | 37 | 24 |
| mantine（UI 库，4 站） | 4 | 3.42%（3.46%）〔1.45%–5.41%〕 | 4/4 | 75%（94.2%）〔66.7%–98%〕 | 4/4 | 121 | 114 |
| shadcn/ui（UI 库，3 站） | 3 | 1.65%（0.77%）〔0.34%–2.19%〕 | 3/3 | 66.7%（61.9%）〔28.6%–81.8%〕 | 3/3 | 21 | 13 |

最小–最大：该技术各站点比例的范围；「自动 id 占比」只在有 id 的站上计算。站点级明细见 results/by_tech.csv（测量脚本输出）与 results/site_metrics.csv。

**自动 id 子规则**（全页 run1）：

| 自动 id 子规则（scripts/measure/README.md R5） | 出现站点数 | id 数（全页 run1） |
|---|---|---|
| angular-material/cdk | 5 | 533 |
| react-aria | 3 | 319 |
| 4+digits | 13 | 213 |
| react-useid-underscore(19.2+) | 12 | 140 |
| solid-uniqueid | 2 | 126 |
| base-ui | 6 | 95 |
| mantine | 4 | 67 |
| uuid | 7 | 61 |
| radix | 6 | 54 |
| long-hex | 8 | 33 |
| random-segment(>=8) | 5 | 30 |
| rc | 3 | 18 |
| react-useid-colon(18-19.0) | 3 | 15 |
| headlessui | 5 | 12 |
| random-family | 1 | 3 |
| reka/radix-vue | 1 | 2 |

- id 很少：带 id 的元素站点中位数（合计）2.49%（3.9%），105/108 站至少有一个（实测，n=108 站）。
- 自动 id 占带 id 元素的 14.3%（47.8%）（中位数（合计）），59/108 站有自动 id（实测，n=3,601 个带 id 元素）。按组（中位数（合计））：组件库组 C 50%（83.2%），后台组 12.5%（27.3%），A 框架组 0%（12.3%），B CSS 方案组 0%（30.2%）（实测，中位数只在有 id 的站上算：n=32 / 10 / 33 / 30 站）。按技术：react-aria 站 93.9%（94.6%）、Angular Material 站 70.8%（94.6%）、Mantine 站 75%（94.2%）（实测，各 4–6 站，样本小）。
- **React useId 格式与 React 版本**：测量脚本只看「整个 id 是不是 useId」：下划线格式 `_r_0_`（19.2+）12 站，冒号格式 `:r0:`（18–19.0）3 站，书名号格式 `«r0»`（19.1）0 站；检测到 React 的 45 站按它推断为 ≥17（页面上没有 useId 格式的 id，无法细分） 27 站；≥19.2 12 站；18.x–19.0 3 站；≤16 3 站。但「≥17、无法细分」的 27 站里，有 13 站的 useId 嵌在 id 中间、class 里或 aria-controls 等引用属性里（如 `radix-_R_…_`、`css-var-_r_0_`、`«r2»`）。放宽到「id、class、引用属性中任意位置出现 useId 片段」后（`extract.mjs` 扫描 run1 全部元素），推断为 ≥19.2（`_r_0_`） 22 站；≥17 但页面上找不到 useId 字符串，无法细分 14 站；18.x–19.0（`:r0:`） 5 站；≤16（沿用测量脚本的推断） 3 站；19.1（`«r0»`） 1 站（实测；格式与版本的对应见 `scripts/measure/README.md` R5，由 react-dom 源码和实验 2 确认）。仍有 14 站页面上找不到任何 useId 字符串，测不出版本：页面没有用到 useId 的组件时，从 DOM 上看不出 React 版本。逐站结果：

| site_id（检测到 React） | 测量脚本的版本推断（只看整个 id 是否为 useId） | 放宽后的推断（id / class / 引用属性中任意位置的 useId 片段） | 含 useId 的 id 数 | 含 useId 的 class token 数 | 含 useId 的引用属性数 | 例子 |
|---|---|---|---|---|---|---|
| A-next-official | >=19.2 | ≥19.2（`_r_0_`） | 9 | 0 | 7 | radix-_R_6d2qlb_-trigger-oss-products _R_5l2qlb_ theme-switch-system-_R_7tl2qlb_ |
| A-next-prod-1 | >=17 (useId format not observed) | ≥17 但页面上找不到 useId 字符串，无法细分 | 0 | 0 | 0 |  |
| A-preact-prod-1 | >=17 (useId format not observed) | ≥19.2（`_r_0_`） | 0 | 0 | 1 | _R_3biqnrb_ |
| A-react-official | 18.x-19.0 | 18.x–19.0（`:r0:`） | 2 | 0 | 2 | :R1sq8q6: :R6sqaq6: |
| A-react-prod-1 | <=16 | ≤16（沿用测量脚本的推断） | 0 | 0 | 0 |  |
| A-tanstack-react-start-prod-1 | 18.x-19.0 | 18.x–19.0（`:r0:`） | 7 | 0 | 7 | :R25l6:-answer-0 :R25l6:-answer-1 :R25l6:-answer-2 |
| A-tanstack-react-start-prod-2 | >=17 (useId format not observed) | ≥17 但页面上找不到 useId 字符串，无法细分 | 0 | 0 | 0 |  |
| ADM-ant-design-pro | >=17 (useId format not observed) | ≥19.2（`_r_0_`） | 0 | 78 | 0 | css-var-_r_0_ css-var-_r_2_ css-var-_r_5_ |
| ADM-react-admin | >=17 (useId format not observed) | ≥17 但页面上找不到 useId 字符串，无法细分 | 0 | 0 | 0 |  |
| ADM-refine | >=17 (useId format not observed) | 19.1（`«r0»`） | 0 | 0 | 13 | «r2» «r4» «r6» |
| B-emotion-react-official | <=16 | ≤16（沿用测量脚本的推断） | 0 | 0 | 0 |  |
| B-emotion-react-prod-1 | >=19.2 | ≥19.2（`_r_0_`） | 4 | 0 | 4 | _R_19f9db_ _R_36d9f9db_ _R_56d9f9db_ |
| B-jss-prod-1 | >=17 (useId format not observed) | ≥17 但页面上找不到 useId 字符串，无法细分 | 0 | 0 | 0 |  |
| B-jss-prod-2 | <=16 | ≤16（沿用测量脚本的推断） | 0 | 0 | 0 |  |
| B-less-prod-2 | >=17 (useId format not observed) | 18.x–19.0（`:r0:`） | 9 | 0 | 8 | radix-:Rmckl6: radix-:R6kkl6:-trigger-Products radix-:R6kkl6:-content-Products |
| B-sass-prod-1 | >=17 (useId format not observed) | ≥17 但页面上找不到 useId 字符串，无法细分 | 0 | 0 | 0 |  |
| B-styled-components-official | >=17 (useId format not observed) | ≥19.2（`_r_0_`） | 0 | 8 | 0 | sc-_R_1anrdb_-a sc-_R_1anrdb_-ext sc-_R_1finrdb_-div |
| B-styled-components-prod-2 | >=17 (useId format not observed) | ≥17 但页面上找不到 useId 字符串，无法细分 | 0 | 0 | 0 |  |
| B-styled-jsx-official | >=19.2 | ≥19.2（`_r_0_`） | 34 | 0 | 27 | _R_nd_ _R_5knd_ _R_9knd_ |
| B-styled-jsx-prod-1 | >=17 (useId format not observed) | ≥17 但页面上找不到 useId 字符串，无法细分 | 0 | 0 | 0 |  |
| B-styled-jsx-prod-2 | >=17 (useId format not observed) | ≥17 但页面上找不到 useId 字符串，无法细分 | 0 | 0 | 0 |  |
| B-stylus-prod-1 | >=17 (useId format not observed) | ≥19.2（`_r_0_`） | 0 | 0 | 1 | radix-_R_3hlb_ |
| B-tailwindcss-official | >=17 (useId format not observed) | ≥19.2（`_r_0_`） | 5 | 0 | 0 | headlessui-menu-button-_R_ualudb_ headlessui-radiogroup-_R_3cludb_ headlessui-radio-_R_3bcludb_ |
| B-tailwindcss-prod-1 | >=17 (useId format not observed) | ≥19.2（`_r_0_`） | 2 | 0 | 1 | radix-_R_5inpfiv5ubr5ivj9d39fivb_-trigger-radix... radix-_R_2inpfiv5ubr5ivj9d39fivb_ radix-_R_1pp3b3etav5uiv5ubv5ivj9d39fivb_ |
| B-tailwindcss-prod-2 | >=19.2 | ≥19.2（`_r_0_`） | 35 | 0 | 36 | _R_2q6pflb_ _R_4q6pflb_ _R_6q6pflb_ |
| B-vanilla-extract-css-prod-1 | >=19.2 | ≥19.2（`_r_0_`） | 28 | 0 | 0 | base-ui-_R_7j99l35_ base-ui-_R_7l99l35_ base-ui-_R_7n99l35_ |
| C-antd-official | >=19.2 | ≥19.2（`_r_0_`） | 2 | 197 | 0 | css-var-_R_2a_ css-var-_R_afsua_ css-var-_R_3bbqfsua_ |
| C-antd-prod-2 | >=17 (useId format not observed) | ≥17 但页面上找不到 useId 字符串，无法细分 | 0 | 0 | 0 |  |
| C-base-ui-react-official | >=19.2 | ≥19.2（`_r_0_`） | 16 | 0 | 7 | _R_cqivb_ _R_cqivbH1_ base-ui-_R_6kltaivbH2_ |
| C-base-ui-react-prod-1 | >=19.2 | ≥19.2（`_r_0_`） | 30 | 0 | 1 | _r_0_ _r_1_ base-ui-_r_2o_ |
| C-base-ui-react-prod-2 | >=19.2 | ≥19.2（`_r_0_`） | 9 | 0 | 5 | base-ui-_R_1elb_ base-ui-_R_2elb_ base-ui-_R_fulb_ |
| C-headlessui-react-official | >=17 (useId format not observed) | 18.x–19.0（`:r0:`） | 1 | 0 | 0 | headlessui-menu-button-:R1sjm: |
| C-headlessui-react-prod-1 | >=17 (useId format not observed) | ≥17 但页面上找不到 useId 字符串，无法细分 | 0 | 0 | 0 |  |
| C-headlessui-react-prod-2 | >=17 (useId format not observed) | ≥17 但页面上找不到 useId 字符串，无法细分 | 0 | 0 | 0 |  |
| C-mantine-core-official | >=19.2 | ≥19.2（`_r_0_`） | 47 | 20 | 0 | __m__-_R_19nl7m_ __m__-_R_na7l7m_ __m__-_R_9anl7m_ |
| C-mantine-core-prod-1 | >=17 (useId format not observed) | ≥17 但页面上找不到 useId 字符串，无法细分 | 0 | 0 | 0 |  |
| C-mantine-core-prod-2 | >=17 (useId format not observed) | ≥17 但页面上找不到 useId 字符串，无法细分 | 0 | 0 | 0 |  |
| C-mui-material-official | >=19.2 | ≥19.2（`_r_0_`） | 11 | 0 | 11 | _r_5_ half-rating-_R_omqklamql1iqll6_ half-rating-_R_18mqklamql1iqll6_ |
| C-mui-material-prod-2 | >=17 (useId format not observed) | ≥17 但页面上找不到 useId 字符串，无法细分 | 0 | 0 | 0 |  |
| C-radix-ui-react-dialog-official | >=17 (useId format not observed) | ≥19.2（`_r_0_`） | 16 | 0 | 14 | radix-_R_92q6luiv5udb_ radix-_R_92q6luiv5udbH2_ radix-_R_92q6luiv5udbH1_ |
| C-radix-ui-react-dialog-prod-1 | >=17 (useId format not observed) | ≥19.2（`_r_0_`） | 2 | 0 | 1 | radix-_R_ibttb_ radix-_R_ibttbH1_ |
| C-radix-ui-react-dialog-prod-2 | >=19.2 | ≥19.2（`_r_0_`） | 28 | 0 | 2 | base-ui-_R_5uigpfj9lb_ base-ui-_R_9uigpfj9lb_ base-ui-_R_3sgpfj9lb_ |
| C-react-aria-components-official | >=17 (useId format not observed) | ≥19.2（`_r_0_`） | 298 | 0 | 85 | react-aria709457783-_r_1_ react-aria709457783-_r_4_ react-aria709457783-_r_7_ |
| C-react-aria-components-prod-1 | 18.x-19.0 | 18.x–19.0（`:r0:`） | 18 | 0 | 3 | react-aria1400901747-:r0: react-aria1400901747-:r2: react-aria1400901747-:r4: |
| C-react-aria-components-prod-2 | >=17 (useId format not observed) | ≥19.2（`_r_0_`） | 5 | 0 | 1 | react-aria-_R_b6daq_ react-aria-_R_badaq_ _R_klhaq_ |

来源：_extract/useid_formats.csv（extract.mjs 扫描 run1 全部元素，含不可见元素）。格式与 React 版本的对应见 scripts/measure/README.md R5（由 react-dom 源码与 experiments/02-auto-id 实测确认）。页面上同时出现多种格式时，可能是页面内嵌了不同版本 React 构建的组件，或者一部分字符串是缓存的旧 HTML，无法据此断定版本。
- 「4 位以上数字」这一条规则在 13 站命中 213 个 id，其中包括 Angular 的 `ng-tab-a43124-0`、Element UI 的 `dropdown-menu-1247` 这类随机数（见第 4 节），也可能误收 `year-2024` 这类语义 id（推测，没有逐个核查）。第 1 轮核查后新增的随机 id 规则命中：`random-segment` 5 站 30 个、`random-family` 1 站 3 个（实测）；修改后全部样本的非自动 id 从 1,913 个减到 1,880 个（`logs/measure-qa.md` §7.3）。

---

## 4. 刷新与 SPA 跳转后的变化（线上实测）

### 4.1 刷新（run1↔run2，108 站）

**全页可见交互元素**（每格：站点中位数 / 合计（变化数/配对数）/ 有变化的站 / 有该属性的站）：

| 指标（全页可见交互元素） | 全部：中位数 / 合计（变化/配对） / 有变化站 | ADMIN：中位数 / 合计（变化/配对） / 有变化站 | A+B+C：中位数 / 合计（变化/配对） / 有变化站 |
|---|---|---|---|
| id 变化（全部 id） | 0% / 25.2%（156/619） / 9/65 | 0% / 9.52%（2/21） / 1/6 | 0% / 25.75%（154/598） / 8/59 |
|   其中自动 id | 0% / 41.6%（156/375） / 9/39 | 0% / 22.22%（2/9） / 1/3 | 0% / 42.08%（154/366） / 8/36 |
|   其中非自动 id | 0% / 0%（0/244） / 0/41 | 0% / 0%（0/12） / 0/3 | 0% / 0%（0/232） / 0/38 |
| class：元素级（token 集合有差异） | 0% / 0.05%（3/6,355） / 1/108 | 0% / 0%（0/606） / 0/10 | 0% / 0.05%（3/5,749） / 1/98 |
| class token（全部） | 0% / 0.01%（5/41,604） / 1/108 | 0% / 0%（0/1,823） / 0/10 | 0% / 0.01%（5/39,781） / 1/98 |
|   哈希/生成类 token | 0% / 0.09%（4/4,295） / 1/43 | 0% / 0%（0/142） / 0/4 | 0% / 0.1%（4/4,153） / 1/39 |
|   组件库前缀类 token | 0% / 0.03%（1/3,404） / 1/54 | 0% / 0%（0/745） / 0/10 | 0% / 0.04%（1/2,659） / 1/44 |
|   原子类 token | 0% / 0%（0/29,857） / 0/47 | 0% / 0%（0/794） / 0/3 | 0% / 0%（0/29,063） / 0/44 |
|   语义类 token | 0% / 0%（0/4,048） / 0/85 | 0% / 0%（0/142） / 0/8 | 0% / 0%（0/3,906） / 0/77 |
| aria-*：元素级 | 0% / 4.1%（80/1,951） / 13/99 | 0% / 4.41%（9/204） / 4/10 | 0% / 4.06%（71/1,747） / 9/89 |
| data-*：元素级 | 0% / 1.13%（25/2,221） / 4/79 | 0% / 7.02%（8/114） / 1/8 | 0% / 0.81%（17/2,107） / 3/71 |
| data-v-*：元素级 | 0% / 0%（0/227） / 0/8 | 0% / 0%（0/13） / 0/2 | 0% / 0%（0/214） / 0/6 |
| 可访问名称（交互元素） | 0% / 0.04%（3/8,210） / 2/108 | 0% / 0%（0/674） / 0/10 | 0% / 0.04%（3/7,536） / 2/98 |

上表中「哈希/生成类」「组件库前缀类」「原子类」「语义类」四行依赖 class 分类（1.4、1.7）；「class token（全部）」「class 元素级」不依赖。刷新时四类 token 的变化都接近 0：哈希类 4/4,295（1/43 站）、组件库类 1/3,404、原子类 0/29,857、语义类 0/4,048（实测，n=108 站）。

**按属性族**（全页可见交互元素；第 2 列刷新，第 3 列 SPA 往返，第 4 列只看后台组刷新）：

| 属性族（全页可见交互元素） | run1↔run2 刷新：变化率（变化/配对）；有变化站/有该属性站 | run1↔run3 SPA 往返（44 站） | run1↔run2，仅 ADMIN |
|---|---|---|---|
| id（自动生成） | 41.6%（156/375）；站 9/39 | 88.36%（205/232）；站 17/21 | 22.22%（2/9）；站 1/3 |
| id（语义） | 0%（0/244）；站 0/41 | 0%（0/47）；站 0/11 | 0%（0/12）；站 0/3 |
| class 哈希/生成类 | 0.13%（2/1,508）；站 1/43 | 3.54%（39/1,101）；站 5/24 | 0%（0/116）；站 0/4 |
| class 组件库前缀类 | 0.08%（1/1,288）；站 1/54 | 0.13%（1/761）；站 1/24 | 0%（0/423）；站 0/10 |
| class 原子类 | 0%（0/2,822）；站 0/47 | 1.04%（20/1,915）；站 1/18 | 0%（0/140）；站 0/3 |
| class 语义类 | 0%（0/2,294）；站 0/85 | 0.28%（2/717）；站 1/33 | 0%（0/117）；站 0/8 |
| aria-label | 0%（0/1,250）；站 0/86 | 4.29%（30/700）；站 1/37 | 0%（0/113）；站 0/9 |
| aria 引用 id（controls/labelledby/describedby/owns/activedescendant…） | 22.99%（77/335）；站 11/47 | 72.16%（127/176）；站 17/23 | 22.5%（9/40）；站 4/8 |
| aria 状态（expanded/selected/pressed/current/hidden…） | 0.36%（3/845）；站 2/79 | 3.73%（19/509）；站 5/39 | 0%（0/89）；站 0/7 |
| aria 其他（haspopup/orientation…） | 0.31%（1/319）；站 1/54 | 0%（0/169）；站 0/29 | 0%（0/46）；站 0/8 |
| role 属性 | 0%（0/712）；站 0/61 | 0%（0/458）；站 0/30 | 0%（0/107）；站 0/8 |
| data-testid/test/cy/qa | 0%（0/62）；站 0/7 | – | – |
| data-v-*（Vue scoped） | 0%（0/227）；站 0/8 | 0%（0/30）；站 0/3 | 0%（0/13）；站 0/2 |
| data-* 状态类（data-state/active/open…） | 0.39%（1/254）；站 1/31 | 8.42%（16/190）；站 2/19 | 0%（0/2）；站 0/1 |
| data-* 其他 | 1.3%（24/1,851）；站 3/66 | 4.38%（35/800）；站 6/26 | 8.08%（8/99）；站 1/6 |
| href（注：对齐键的一部分） | 0%（0/5,439）；站 0/106 | 0%（0/2,530）；站 0/44 | 0%（0/387）；站 0/10 |
| title | 0%（0/440）；站 0/49 | 0%（0/217）；站 0/22 | 0%（0/92）；站 0/7 |
| name 属性 | 0%（0/61）；站 0/21 | 10.53%（2/19）；站 1/7 | 0%（0/2）；站 0/1 |
| placeholder | 1.16%（1/86）；站 1/44 | 1.92%（1/52）；站 1/22 | 0%（0/9）；站 0/6 |
| alt | 0%（0/1）；站 0/1 | 0%（0/1）；站 0/1 | – |
| type | 0.08%（1/1,321）；站 1/86 | 0%（0/897）；站 0/38 | 0%（0/98）；站 0/9 |
| 其他属性（tabindex/target/rel/src…） | 0.15%（4/2,629）；站 1/101 | 0.95%（16/1,681）；站 2/43 | 0%（0/170）；站 0/10 |
| 可访问名称（CDP AX） | 0.04%（3/8,210）；站 2/108 | 0.73%（30/4,135）；站 1/44 | 0%（0/674）；站 0/10 |
| AX role | 0.02%（2/8,210）；站 2/108 | 0.15%（6/4,135）；站 1/44 | 0%（0/674）；站 0/10 |

配对 = 按 tag+文本前 60 字+href 对齐上、且至少一边带该属性族的元素；变化 = 该族任一属性的值不同或只在一边出现。来源：results/report_tables/_extract/attr_changes.csv。

上表 4 个 class 行依赖分类器；元素级口径（该类 token 有任何变化的元素 / 带该类 token 的元素）。

- **刷新时几乎不变的**：aria-label 0/1,250（0/86 站）、role 属性 0/712、data-testid 等 0/62（0/7 站）、title 0/440、`data-v-*` 0/227、可访问名称 3/8,210（2/108 站有变化）、class token 5/41,604（1/108 站）（实测，n=108 站）。class token 唯一有变化的站 B-jss-prod-1（urbanheat.app，城市热岛地图）两次采集时处在不同的加载状态：同一个按钮 run1 名为 `Contouring...`，run2 为 `København, DK`，JSS 计数类 `icon-0-1-17` → `icon-0-1-13`（实测，见 4.4）。
- **刷新时会变的**：id 25.2%（156/619，9/65 站），其中自动 id 41.6%（156/375，9/39 站），非自动 id 0/244（0/41 站；第 1 版规则下这里有 2 个变化，就是 ADM-filament 被误判为非自动 id 的随机 id，规则修正后归入自动 id）；引用 id 的 aria-* 22.99%（77/335）；aria-* 元素级 80/1,951（13/99 站）；data-* 元素级 25/2,221（4/79 站：ADM-refine 与 C-antd-prod-2 的 `data-menu-id`（`rc-menu-uuid-<随机数>-…`）、C-react-aria-components-official 的 `data-collection`、B-jss-prod-1 的一个状态属性；骨架和非交互元素里另有 Carbon 广告的 `data-statview`、轮播文字的 `data-stream-word`）（实测）。
- **自动 id 的刷新变化集中在少数站**：站点中位数为 0%；156/375 中有 106 个变化来自 2 个 react-aria 站（`react-aria709457783-_r_1_` → `react-aria4892077020-_r_1_`，前缀里的随机数每次加载都变，useId 部分不变）（实测，n=39 个有自动 id 配对的站）。按生成规则拆开（下表）：react-aria 109/111、Mantine（`mantine-<随机串>`）31/34，刷新几乎全变；Radix 0/30、Headless UI 0/7、Angular Material 0/9 不变（实测，各 5、4、3 站，样本小）。

| id 子规则 | 类别 | 刷新：变化/配对 | 刷新：有变化站/有该类 id 站 | SPA 往返：变化/配对 | SPA 往返：有变化站/站 |
|---|---|---|---|---|---|
| react-aria | auto | 109/111 | 2/3 | 98/98 | 1/1 |
| base-ui | auto | 6/73 | 1/6 | 23/37 | 3/3 |
| mantine | auto | 31/34 | 2/3 | 31/32 | 2/2 |
| radix | auto | 0/30 | 0/5 | 14/15 | 1/2 |
| 4+digits | auto | 5/24 | 1/2 | 5/5 | 1/1 |
| react-useid-underscore(19.2+) | auto | 2/22 | 1/8 | 13/15 | 3/4 |
| solid-uniqueid | auto | 0/20 | 0/1 | – | – |
| uuid | auto | 1/15 | 1/3 | – | – |
| long-hex | auto | 0/11 | 0/2 | 4/11 | 1/2 |
| angular-material/cdk | auto | 0/9 | 0/3 | 3/3 | 1/1 |
| rc | auto | 0/8 | 0/3 | 8/9 | 2/3 |
| random-segment(>=8) | auto | 2/8 | 1/2 | 2/2 | 1/1 |
| headlessui | auto | 0/7 | 0/4 | 2/2 | 1/1 |
| react-useid-colon(18-19.0) | auto | 0/2 | 0/1 | 2/2 | 1/1 |
| reka/radix-vue | auto | 0/1 | 0/1 | 0/1 | 0/1 |
| other | semantic | 0/233 | 0/40 | 0/42 | 0/10 |
| counter-suffix | semantic | 0/11 | 0/3 | 0/5 | 0/1 |

### 4.2 SPA 跳转往返（run1↔run3，44 站）

| 指标（全页可见交互元素） | 全部：中位数 / 合计（变化/配对） / 有变化站 | ADMIN：中位数 / 合计（变化/配对） / 有变化站 | A+B+C：中位数 / 合计（变化/配对） / 有变化站 |
|---|---|---|---|
| id 变化（全部 id） | 50% / 73.48%（205/279） / 17/26 | 50% / 64.29%（9/14） / 2/4 | 50% / 73.96%（196/265） / 15/22 |
|   其中自动 id | 100% / 88.36%（205/232） / 17/21 | 100% / 90%（9/10） / 2/3 | 93.8% / 88.29%（196/222） / 15/18 |
|   其中非自动 id | 0% / 0%（0/47） / 0/11 | 0% / 0%（0/4） / 0/1 | 0% / 0%（0/43） / 0/10 |
| class：元素级（token 集合有差异） | 0% / 1.66%（58/3,496） / 6/44 | 0% / 0.27%（1/369） / 1/7 | 0% / 1.82%（57/3,127） / 5/37 |
| class token（全部） | 0% / 1.26%（371/29,356） / 6/44 | 0% / 0.07%（1/1,424） / 1/7 | 0% / 1.32%（370/27,932） / 5/37 |
|   哈希/生成类 token | 0% / 2.73%（93/3,410） / 5/24 | 0% / 0%（0/142） / 0/4 | 0% / 2.85%（93/3,268） / 5/20 |
|   组件库前缀类 token | 0% / 0.05%（1/2,002） / 1/24 | 0% / 0.19%（1/524） / 1/7 | 0% / 0%（0/1,478） / 0/17 |
|   原子类 token | 0% / 1.21%（274/22,629） / 1/18 | 0% / 0%（0/671） / 0/1 | 0% / 1.25%（274/21,958） / 1/17 |
|   语义类 token | 0% / 0.23%（3/1,315） / 1/33 | 0% / 0%（0/87） / 0/6 | 0% / 0.24%（3/1,228） / 1/27 |
| aria-*：元素级 | 0% / 14.81%（156/1,053） / 19/43 | 25% / 14.81%（16/108） / 5/7 | 0% / 14.81%（140/945） / 14/36 |
| data-*：元素级 | 0% / 5.35%（51/954） / 7/33 | 0% / 11.11%（8/72） / 1/6 | 0% / 4.88%（43/882） / 6/27 |
| data-v-*：元素级 | 0% / 0%（0/30） / 0/3 | 0% / 0%（0/15） / 0/2 | 0% / 0%（0/15） / 0/1 |
| 可访问名称（交互元素） | 0% / 0.73%（30/4,135） / 1/44 | 0% / 0%（0/423） / 0/7 | 0% / 0.81%（30/3,712） / 1/37 |

- 自动 id 变化 88.36%（205/232，17/21 站有变化，站点中位数 100%）。按变化方式拆（下面的表）：React useId 序号平移 98 个（1 站，即 C-react-aria-components-official），服务端格式 → 客户端格式 52 个（7 站），其他随机串 / 计数器 / uuid 55 个（9 站）；合计里近一半来自一个站，看站点数比看合计更能说明普遍性（实测）。引用 id 的 aria-* 72.16%（127/176，17/23 站）（实测，n=44 站）。比刷新高得多：刷新时整页从头渲染，计数器从同一起点开始；SPA 跳转往返时，计数器在跳转期间继续增长，回来后的组件拿到新序号（推测，与实验 2「卸载再挂载 100% 变」一致）。
- class token 变化 371/29,356（6/44 站）。按类别：哈希类 93/3,410（5/24 站，主要是下面说的 class 内嵌 useId）；原子类 274/22,629（1/18 站，B-tailwindcss-prod-2 的聊天演示在两次采集时处在不同步骤，同一按钮的 Tailwind 类整组不同）；组件库类 1/2,002（1/24 站，ADM-ant-design-pro 的菜单项多了状态类 `ant-menu-item-active`）；语义类 3/1,315（1/33 站，B-styled-components-official 上与 `sc-_R_1anrdb_-a` 同元素的生成名 `jbdkOe` → `SAYwM`，这是分类器残留的误分，实为哈希类）（实测，n=44 站）。可访问名称 30/4,135（1/44 站：B-tailwindcss-prod-2 首页的聊天演示动画在两次采集时处在不同步骤，按钮的 aria-label 从 `Stop generation` 变为 `Send message`，见 `_extract/change_examples.csv`）（实测）。
- 自动 id 是怎么变的（全页可见交互元素）：

| 比较 | 对象 | 变化方式 | 变化数 | 站点数 | 站点 |
|---|---|---|---|---|---|
| 刷新 r1↔r2 | id:auto | 随机前缀变、useId 部分不变（如 react-aria<随机数>-） | 106 | 2 | C-react-aria-components-official、C-react-aria-components-prod-1 |
| 刷新 r1↔r2 | id:auto | 其他（随机串 / 计数器 / uuid 等） | 38 | 5 | A-angular-core-official、ADM-filament、B-jss-prod-1、C-base-ui-react-prod-1、C-mantine-core-official |
| 刷新 r1↔r2 | id:auto | React useId 序号平移 | 9 | 2 | B-vanilla-extract-css-prod-1、C-react-aria-components-prod-1 |
| 刷新 r1↔r2 | id:auto | React useId 客户端格式 → 服务端格式 | 2 | 1 | B-styled-jsx-official |
| 刷新 r1↔r2 | id:auto | 只在一边有 id | 1 | 1 | B-jss-prod-1 |
| SPA 往返 r1↔r3 | class-token:hash | 含 React useId 的 class token | 70 | 2 | B-styled-components-official、C-antd-official |
| SPA 往返 r1↔r3 | id:auto | React useId 序号平移 | 98 | 1 | C-react-aria-components-official |
| SPA 往返 r1↔r3 | id:auto | 其他（随机串 / 计数器 / uuid 等） | 55 | 9 | A-angular-core-official、A-solid-js-official、A-tanstack-react-start-official、ADM-ant-design-pro、ADM-filament、C-angular-material-prod-1、C-antd-prod-2、C-mantine-core-official、C-mantine-core-prod-1 |
| SPA 往返 r1↔r3 | id:auto | React useId 服务端格式（R）→ 客户端格式（r） | 52 | 7 | A-react-official、B-tailwindcss-official、B-tailwindcss-prod-2、B-vanilla-extract-css-prod-1、C-antd-official、C-mui-material-official、C-radix-ui-react-dialog-prod-2 |

只统计全页可见交互元素中已对齐、且值变化的 id（及 SPA 往返中变化的、内含 React useId 的 class token）。React useId 服务端渲染/水合时用大写 R（如 `_R_lblinpf7apflb_`），纯客户端渲染用小写 r（如 `_r_8_`），格式规则见 scripts/measure/README.md R5。来源：_extract/id_transitions.csv。

SSR 页面首屏的 React useId 是服务端格式（大写 R，如 `radix-_R_lblinpf7apflb_-trigger-aeo-content`），SPA 跳回首页后由客户端重新渲染，变成客户端格式（`radix-_r_8_-trigger-aeo-content`）（实测，52 个 id / 7 站）。同样的机制也改了 class：C-antd-official 的 `css-var-_R_2l7aj…_` → `css-var-_r_49_`、B-styled-components-official 的 `sc-_R_1anrdb_-a` → `sc-_r_0_-a`，共 70 个 class token / 2 站（实测）。第 1 轮核查后，这类内嵌 useId 的 class 都归入哈希类（1.4）。

### 4.3 骨架区域

骨架内全部元素刷新时（`t4_st12_sk`）：class token 变化 2/39,335（1/101 站），可访问名称 0 变化；自动 id 变化 222/377（8/32 站），其中 200 个来自 2 个 react-aria 站的随机前缀（实测，n=101 站）。

**骨架内可见交互元素，刷新（run1↔run2）**：

| 指标（骨架内可见交互元素） | 全部：中位数 / 合计（变化/配对） / 有变化站 | ADMIN：中位数 / 合计（变化/配对） / 有变化站 | A+B+C：中位数 / 合计（变化/配对） / 有变化站 |
|---|---|---|---|
| id 变化（全部 id） | 0% / 32.37%（56/173） / 5/41 | 0% / 18.18%（2/11） / 1/4 | 0% / 33.33%（54/162） / 4/37 |
|   其中自动 id | 0% / 56.57%（56/99） / 5/23 | 50% / 66.67%（2/3） / 1/2 | 0% / 56.25%（54/96） / 4/21 |
|   其中非自动 id | 0% / 0%（0/74） / 0/24 | 0% / 0%（0/8） / 0/2 | 0% / 0%（0/66） / 0/22 |
| class：元素级（token 集合有差异） | 0% / 0%（0/1,842） / 0/98 | 0% / 0%（0/328） / 0/10 | 0% / 0%（0/1,514） / 0/88 |
| class token（全部） | 0% / 0%（0/8,235） / 0/98 | 0% / 0%（0/652） / 0/10 | 0% / 0%（0/7,583） / 0/88 |
|   哈希/生成类 token | 0% / 0%（0/1,369） / 0/34 | 0% / 0%（0/105） / 0/4 | 0% / 0%（0/1,264） / 0/30 |
|   组件库前缀类 token | 0% / 0%（0/791） / 0/42 | 0% / 0%（0/428） / 0/10 | 0% / 0%（0/363） / 0/32 |
|   原子类 token | 0% / 0%（0/5,030） / 0/39 | 0% / 0%（0/17） / 0/2 | 0% / 0%（0/5,013） / 0/37 |
|   语义类 token | 0% / 0%（0/1,045） / 0/64 | 0% / 0%（0/102） / 0/7 | 0% / 0%（0/943） / 0/57 |
| aria-*：元素级 | 0% / 6.53%（42/643） / 8/83 | 0% / 5.88%（7/119） / 3/10 | 0% / 6.68%（35/524） / 5/73 |
| data-*：元素级 | 0% / 2.36%（16/679） / 3/58 | 0% / 10.53%（8/76） / 1/8 | 0% / 1.33%（8/603） / 2/50 |
| data-v-*：元素级 | 0% / 0%（0/72） / 0/8 | 0% / 0%（0/12） / 0/2 | 0% / 0%（0/60） / 0/6 |
| 可访问名称（交互元素） | 0% / 0%（0/2,469） / 0/101 | 0% / 0%（0/361） / 0/10 | 0% / 0%（0/2,108） / 0/91 |

**骨架内可见交互元素，SPA 往返（run1↔run3）**：

| 指标（骨架内可见交互元素） | 全部：中位数 / 合计（变化/配对） / 有变化站 | ADMIN：中位数 / 合计（变化/配对） / 有变化站 | A+B+C：中位数 / 合计（变化/配对） / 有变化站 |
|---|---|---|---|
| id 变化（全部 id） | 0% / 64.04%（57/89） / 5/17 | 0% / 28.57%（2/7） / 1/3 | 0% / 67.07%（55/82） / 4/14 |
|   其中自动 id | 0% / 78.08%（57/73） / 5/14 | 50% / 66.67%（2/3） / 1/2 | 0% / 78.57%（55/70） / 4/12 |
|   其中非自动 id | 0% / 0%（0/16） / 0/6 | 0% / 0%（0/4） / 0/1 | 0% / 0%（0/12） / 0/5 |
| class：元素级（token 集合有差异） | 0% / 0.1%（1/1,035） / 1/44 | 0% / 0.48%（1/209） / 1/7 | 0% / 0%（0/826） / 0/37 |
| class token（全部） | 0% / 0.02%（1/6,100） / 1/44 | 0% / 0.2%（1/496） / 1/7 | 0% / 0%（0/5,604） / 0/37 |
|   哈希/生成类 token | 0% / 0%（0/1,183） / 0/21 | 0% / 0%（0/105） / 0/4 | 0% / 0%（0/1,078） / 0/17 |
|   组件库前缀类 token | 0% / 0.18%（1/552） / 1/21 | 0% / 0.31%（1/324） / 1/7 | 0% / 0%（0/228） / 0/14 |
|   原子类 token | 0% / 0%（0/4,002） / 0/17 | – | 0% / 0%（0/4,002） / 0/17 |
|   语义类 token | 0% / 0%（0/363） / 0/24 | 0% / 0%（0/67） / 0/5 | 0% / 0%（0/296） / 0/19 |
| aria-*：元素级 | 0% / 14.65%（46/314） / 9/43 | 0% / 10.61%（7/66） / 3/7 | 0% / 15.73%（39/248） / 6/36 |
| data-*：元素级 | 0% / 10.68%（25/234） / 5/26 | 0% / 14.29%（8/56） / 1/6 | 0% / 9.55%（17/178） / 4/20 |
| data-v-*：元素级 | 0% / 0%（0/24） / 0/3 | 0% / 0%（0/14） / 0/2 | 0% / 0%（0/10） / 0/1 |
| 可访问名称（交互元素） | 0% / 0.34%（4/1,191） / 1/44 | 0% / 0%（0/239） / 0/7 | 0% / 0.42%（4/952） / 1/37 |

骨架内的 role+name 定位器（`t7_survival_st12_ski`、`t7_survival_st13_ski`）：刷新 1,824/1,824（下界 99.6%），SPA 往返 949/953（下界 99.4%），失败的只有 B-tailwindcss-prod-2（8/12，和全页同一个原因）；后台组骨架内下界刷新 100%、SPA 往返 100%（实测）。导航区的名称不随业务数据变，这是后台组全页下界低、骨架内下界高的原因（推测，依据 8.13）。

**骨架级的 ariaSnapshot 和 AI 快照 ref 测不出来**：采集时只对整个 `body` 取了 ariaSnapshot、对整页取了 AI 快照（`scripts/measure/lib/collect.mjs`），快照里的节点没有和 DOM 元素建立对应（DOM 记录里没有 ref），离线无法把快照切出骨架那一部分。要测需要在采集时对骨架容器单独调用 `locator.ariaSnapshot()`，本研究没有做。4.5 的快照数字都是整页口径。

### 4.4 刷新变化的实例（每站每类第 1 个）

| site_id | 范围 | 属性族 | 属性 | run1 | run2 |
|---|---|---|---|---|---|
| A-angular-core-official | 全页交互元素 | aria 引用 id（controls/labelledby/describedby/owns/activedescendant…） | aria-controls | ng-tabpanel-a43124-0 | ng-tabpanel-a38627-0 |
| A-angular-core-official | 全页交互元素 | id（自动生成） | id | ng-tab-a43124-0 | ng-tab-a38627-0 |
| A-astro-prod-1 | 全页交互元素 | 可访问名称（CDP AX） | name |  | Required Only |
| A-lit-prod-2 | 全页交互元素 | aria 引用 id（controls/labelledby/describedby/owns/activedescendant…） | aria-controls | uid_9t1igq0afll | uid_9iqyqwl38nn |
| A-lit-prod-2 | 骨架内全部元素 | id（自动生成） | id | uid_9t1igq0afll | uid_9iqyqwl38nn |
| A-tanstack-react-start-official | 全页交互元素 | aria 状态（expanded/selected/pressed/current/hidden…） | aria-pressed | true | false |
| ADM-filament | 全页交互元素 | aria 引用 id（controls/labelledby/describedby/owns/activedescendant…） | aria-controls | global-search-1dp1BKZqglHN7KgJQRKQ-results | global-search-RJwirf02Vlx2qpFxSTnX-results |
| ADM-filament | 全页交互元素 | id（自动生成） | id | global-search-1dp1BKZqglHN7KgJQRKQ-input | global-search-RJwirf02Vlx2qpFxSTnX-input |
| ADM-refine | 全页交互元素 | aria 引用 id（controls/labelledby/describedby/owns/activedescendant…） | aria-controls | 9C77B21E-3BF7-4836-8DC7-6693F2D8CD95 | E22F0805-49F4-46C5-B3C0-0CD5223F706C |
| ADM-refine | 全页交互元素 | data-* 其他 | data-menu-id | rc-menu-uuid-23293-1-/dashboard | rc-menu-uuid-59653-1-/dashboard |
| ADM-vue-admin-template | 全页交互元素 | aria 引用 id（controls/labelledby/describedby/owns/activedescendant…） | aria-controls | dropdown-menu-1247 | dropdown-menu-9252 |
| ADM-vue-admin-template | 骨架内全部元素 | id（自动生成） | id | dropdown-menu-1247 | dropdown-menu-9252 |
| ADM-vue-element-admin | 全页交互元素 | aria 引用 id（controls/labelledby/describedby/owns/activedescendant…） | aria-controls | dropdown-menu-2854 | dropdown-menu-5008 |
| ADM-vue-element-admin | 骨架内全部元素 | id（自动生成） | id | dropdown-menu-2854 | dropdown-menu-5008 |
| B-emotion-react-official | 骨架内全部元素 | data-* 其他 | data-statview | https://srv.carbonads.net/ads/viewable/x/GTND4277CYAIE2QW... | https://srv.carbonads.net/ads/viewable/x/GTND4277CYAIE2QW... |
| B-jss-prod-1 | 全页交互元素 | aria 状态（expanded/selected/pressed/current/hidden…） | aria-expanded |  | false |
| B-jss-prod-1 | 全页交互元素 | class 哈希/生成类 | class | icon-0-1-17 | icon-0-1-13 |
| B-jss-prod-1 | 全页交互元素 | class 组件库前缀类 | class | mantine-focus-never m_77c9d27d mantine-Button-root m_87cf... | mantine-focus-never mantine-active m_77c9d27d mantine-But... |
| B-jss-prod-1 | 全页交互元素 | id（自动生成） | id | mantine-b4ix6fxgj | mantine-ell4syqqa |
| B-jss-prod-1 | 全页交互元素 | 可访问名称（CDP AX） | name | Contouring... | København, DK |
| B-less-official | 骨架内全部元素 | data-* 其他 | data-statview | https://srv.carbonads.net/ads/viewable/x/GTND4277CYAIE23L... | https://srv.carbonads.net/ads/viewable/x/GTND4277CYAIE23L... |
| B-less-prod-2 | 骨架内全部元素 | data-* 其他 | data-optimizely-marquee-text |  | true |
| B-styled-jsx-official | 全页交互元素 | aria 引用 id（controls/labelledby/describedby/owns/activedescendant…） | aria-labelledby | _r_1g_ | _r_1_ |
| B-styled-jsx-official | 全页交互元素 | id（自动生成） | id | _r_1b_ | _R_hkdahlik5_ |
| B-tailwindcss-prod-2 | 骨架内全部元素 | data-* 其他 | data-stream-word | new | old |
| B-vanilla-extract-css-prod-1 | 全页交互元素 | id（自动生成） | id | base-ui-_r_f_ | base-ui-_r_1b_ |
| C-antd-prod-2 | 全页交互元素 | aria 引用 id（controls/labelledby/describedby/owns/activedescendant…） | aria-controls | rc-menu-uuid-28960-2-rc-menu-more-popup | rc-menu-uuid-55084-2-rc-menu-more-popup |
| C-antd-prod-2 | 全页交互元素 | data-* 其他 | data-menu-id | rc-menu-uuid-28960-2-/ | rc-menu-uuid-55084-2-/ |
| C-base-ui-react-prod-1 | 全页交互元素 | id（自动生成） | id | file-tab-2997118c-f9af-4e2f-a4cd-4930a6e0cd09 | file-tab-65cbe316-579f-468e-b87d-c6559f092fe3 |
| C-mantine-core-official | 全页交互元素 | aria 引用 id（controls/labelledby/describedby/owns/activedescendant…） | aria-controls | mantine-to9vf78gb | mantine-8nsc7bwtv |
| C-mantine-core-official | 全页交互元素 | id（自动生成） | id | mantine-ee043gbam | mantine-7gbx7miw4 |
| C-mantine-core-prod-1 | 骨架内全部元素 | class 哈希/生成类 | class | mktl-1qw1ms0 | mktl-oatj8k |
| C-mantine-core-prod-2 | 全页交互元素 | aria 引用 id（controls/labelledby/describedby/owns/activedescendant…） | aria-controls | mantine-z1xh46wef | mantine-3slb5cn7n |
| C-react-aria-components-official | 全页交互元素 | aria 引用 id（controls/labelledby/describedby/owns/activedescendant…） | aria-labelledby | react-aria709457783-_r_7i_ react-aria709457783-_r_v_-comm... | react-aria4892077020-_r_7i_ react-aria4892077020-_r_v_-co... |
| C-react-aria-components-official | 全页交互元素 | data-* 其他 | data-collection | react-aria709457783-_r_10_ | react-aria4892077020-_r_10_ |
| C-react-aria-components-official | 全页交互元素 | id（自动生成） | id | react-aria709457783-_r_1_ | react-aria4892077020-_r_1_ |
| C-react-aria-components-prod-1 | 全页交互元素 | id（自动生成） | id | react-aria1400901747-:r0: | react-aria3882647974-:r0: |

刷新（run1↔run2）中值发生变化的例子：每站每个属性族只列 1 个，优先取全页交互元素中的；值截断到 60 字符。来源：_extract/change_examples.csv。

### 4.5 ariaSnapshot 与 AI 快照 ref

| 比较 | 指标 | 分组 | n | 中位数 | 合计 | 站点 |
|---|---|---|---|---|---|---|
| run1↔run2（刷新） | ariaSnapshot 行级变化（编辑行/两边行数和） | 全部 | 108 | 0% | 2.1%（1,265/60,311） | 有变化站 25/108 |
| run1↔run2（刷新） | ariaSnapshot 行级变化（编辑行/两边行数和） | ADMIN | 10 | 3.3% | 15.94%（1,084/6,800） | 有变化站 5/10 |
| run1↔run2（刷新） | ariaSnapshot 行级变化（编辑行/两边行数和） | A+B+C | 98 | 0% | 0.34%（181/53,511） | 有变化站 20/98 |
| run1↔run2（刷新） | AI 快照 ref：对齐节点中 ref 相同 | 全部 | 108 | 100% | 95.83%（34,655/36,162） | 全部相同站 97/108 |
| run1↔run2（刷新） | AI 快照 ref：对齐节点中 ref 相同 | ADMIN | 10 | 100% | 93.3%（3,663/3,926） | 全部相同站 7/10 |
| run1↔run2（刷新） | AI 快照 ref：对齐节点中 ref 相同 | A+B+C | 98 | 100% | 96.14%（30,992/32,236） | 全部相同站 90/98 |
| run1↔run2（刷新） | AI 快照 ref：交互角色节点中 ref 相同 | 全部 | 108 | 100% | 96.86%（7,534/7,778） | 全部相同站 100/108 |
| run1↔run2（刷新） | AI 快照 ref：交互角色节点中 ref 相同 | ADMIN | 10 | 100% | 97.51%（588/603） | 全部相同站 9/10 |
| run1↔run2（刷新） | AI 快照 ref：交互角色节点中 ref 相同 | A+B+C | 98 | 100% | 96.81%（6,946/7,175） | 全部相同站 91/98 |
| run1↔run2（刷新） | AI 快照节点对齐率（role\|name\|url） | 全部 | 108 | 100% | 99.11%（36,162/36,486） | 全部对齐站 86/108 |
| run1↔run2（刷新） | AI 快照节点对齐率（role\|name\|url） | ADMIN | 10 | 100% | 93.74%（3,926/4,188） | 全部对齐站 6/10 |
| run1↔run2（刷新） | AI 快照节点对齐率（role\|name\|url） | A+B+C | 98 | 100% | 99.81%（32,236/32,298） | 全部对齐站 80/98 |
| run1↔run2（刷新） | 交互元素对齐率（tag\|text\|href） | 全部 | 108 | 100% | 98.19%（8,210/8,361） | 全部对齐站 90/108 |
| run1↔run2（刷新） | 交互元素对齐率（tag\|text\|href） | ADMIN | 10 | 100% | 84.25%（674/800） | 全部对齐站 6/10 |
| run1↔run2（刷新） | 交互元素对齐率（tag\|text\|href） | A+B+C | 98 | 100% | 99.67%（7,536/7,561） | 全部对齐站 84/98 |
| run1↔run2（刷新） | 骨架元素对齐率 | 全部 | 101 | 100% | 99.39%（18,028/18,139） | 全部对齐站 94/101 |
| run1↔run2（刷新） | 骨架元素对齐率 | ADMIN | 10 | 100% | 97.48%（3,098/3,178） | 全部对齐站 9/10 |
| run1↔run2（刷新） | 骨架元素对齐率 | A+B+C | 91 | 100% | 99.79%（14,930/14,961） | 全部对齐站 85/91 |
| run1↔run3（SPA 往返后，新会话） | ariaSnapshot 行级变化（编辑行/两边行数和） | 全部 | 44 | 0.4% | 4.45%（1,354/30,424） | 有变化站 26/44 |
| run1↔run3（SPA 往返后，新会话） | ariaSnapshot 行级变化（编辑行/两边行数和） | ADMIN | 7 | 10% | 25.46%（1,086/4,266） | 有变化站 5/7 |
| run1↔run3（SPA 往返后，新会话） | ariaSnapshot 行级变化（编辑行/两边行数和） | A+B+C | 37 | 0.3% | 1.02%（268/26,158） | 有变化站 21/37 |
| run1↔run3（SPA 往返后，新会话） | AI 快照 ref：对齐节点中 ref 相同 | 全部 | 44 | 13% | 13.38%（2,566/19,185） | 全部相同站 1/44 |
| run1↔run3（SPA 往返后，新会话） | AI 快照 ref：对齐节点中 ref 相同 | ADMIN | 7 | 27.8% | 32.75%（802/2,449） | 全部相同站 0/7 |
| run1↔run3（SPA 往返后，新会话） | AI 快照 ref：对齐节点中 ref 相同 | A+B+C | 37 | 12.8% | 10.54%（1,764/16,736） | 全部相同站 1/37 |
| run1↔run3（SPA 往返后，新会话） | AI 快照 ref：交互角色节点中 ref 相同 | 全部 | 44 | 39.7% | 25.61%（1,007/3,932） | 全部相同站 2/44 |
| run1↔run3（SPA 往返后，新会话） | AI 快照 ref：交互角色节点中 ref 相同 | ADMIN | 7 | 57.8% | 56.8%（213/375） | 全部相同站 1/7 |
| run1↔run3（SPA 往返后，新会话） | AI 快照 ref：交互角色节点中 ref 相同 | A+B+C | 37 | 37.8% | 22.32%（794/3,557） | 全部相同站 1/37 |
| run1↔run3（SPA 往返后，新会话） | AI 快照节点对齐率（role\|name\|url） | 全部 | 44 | 100% | 98.33%（19,185/19,510） | 全部对齐站 30/44 |
| run1↔run3（SPA 往返后，新会话） | AI 快照节点对齐率（role\|name\|url） | ADMIN | 7 | 94.7% | 91.21%（2,449/2,685） | 全部对齐站 3/7 |
| run1↔run3（SPA 往返后，新会话） | AI 快照节点对齐率（role\|name\|url） | A+B+C | 37 | 100% | 99.47%（16,736/16,825） | 全部对齐站 27/37 |
| run1↔run3（SPA 往返后，新会话） | 交互元素对齐率（tag\|text\|href） | 全部 | 44 | 100% | 96.57%（4,135/4,282） | 全部对齐站 34/44 |
| run1↔run3（SPA 往返后，新会话） | 交互元素对齐率（tag\|text\|href） | ADMIN | 7 | 95.6% | 77.61%（423/545） | 全部对齐站 3/7 |
| run1↔run3（SPA 往返后，新会话） | 交互元素对齐率（tag\|text\|href） | A+B+C | 37 | 100% | 99.33%（3,712/3,737） | 全部对齐站 31/37 |
| run1↔run3（SPA 往返后，新会话） | 骨架元素对齐率 | 全部 | 44 | 100% | 98.84%（6,807/6,887） | 全部对齐站 40/44 |
| run1↔run3（SPA 往返后，新会话） | 骨架元素对齐率 | ADMIN | 7 | 100% | 96.52%（1,552/1,608） | 全部对齐站 6/7 |
| run1↔run3（SPA 往返后，新会话） | 骨架元素对齐率 | A+B+C | 37 | 100% | 99.55%（5,255/5,279） | 全部对齐站 34/37 |
| run3 同一会话：导航前快照↔往返后快照 | AI 快照 ref：对齐节点中 ref 相同 | 全部 | 44 | 14.3% | 24.75%（4,765/19,254） | 全部相同站 2/44 |
| run3 同一会话：导航前快照↔往返后快照 | AI 快照 ref：对齐节点中 ref 相同 | ADMIN | 7 | 27.9% | 30.96%（825/2,665） | 全部相同站 0/7 |
| run3 同一会话：导航前快照↔往返后快照 | AI 快照 ref：对齐节点中 ref 相同 | A+B+C | 37 | 13.3% | 23.75%（3,940/16,589） | 全部相同站 2/37 |
| run3 同一会话：导航前快照↔往返后快照 | AI 快照 ref：交互角色节点中 ref 相同 | 全部 | 44 | 41.1% | 39.99%（1,589/3,973） | 全部相同站 3/44 |
| run3 同一会话：导航前快照↔往返后快照 | AI 快照 ref：交互角色节点中 ref 相同 | ADMIN | 7 | 59.1% | 46.41%（213/459） | 全部相同站 1/7 |
| run3 同一会话：导航前快照↔往返后快照 | AI 快照 ref：交互角色节点中 ref 相同 | A+B+C | 37 | 39.5% | 39.16%（1,376/3,514） | 全部相同站 2/37 |

- **ariaSnapshot 文本**：刷新时行级变化合计 2.1%（1,265/60,311），25/108 站有变化，站点中位数 0%（实测）。后台组合计 15.94%（1,084/6,800），5/10 站有变化，其中 ADM-react-admin 一站的编辑行数 / 总行数为 874/1,194，就是 1.5 说的每次加载数据不同（实测）。
- **AI 快照 ref（`page.ariaSnapshot({mode:'ai'})`，即 Playwright MCP `browser_snapshot` 的同源实现）**：刷新后，按 role|name|url 对齐上的节点里 ref 相同 95.83%（34,655/36,162），97/108 站完全相同；只看交互角色 96.86%（7,534/7,778）（实测，n=108 站）。ref 按出现顺序编号，页面前部多出一个节点，后面全部平移：B-tailwindcss-prod-2 刷新时轮播文字多插入 2 个节点，ref 一致率只有 0.08（`logs/measure-qa.md`，实测）。
- SPA 往返后（新会话的 run1 vs run3）ref 相同只有 13.38%（2,566/19,185，中位数 13%，1/44 站完全相同），交互角色 25.61%；**同一会话**里跳转前后两份快照（最接近 agent 拿着旧 ref 继续操作的情形）相同 24.75%（4,765/19,254，中位数 14.3%），交互角色 39.99%（实测，n=44 站）。而同样的节点按 role|name|url 对齐率是 98.33%：页面内容基本没变，变的是编号。

---

## 5. 重建与升级后的变化（本地受控实验）

线上无法观察站点的重建和升级（1.8 第 11 条），本节全部来自 `results/experiments.md`（数字原文引用，节号见括号）。分母小，只说明「会不会变」。

### 5.1 构建（实验 1：Vite 8.4.2，9 个样式方案，单页导航区 26 个元素）

- **重复构建、重启 dev server、换绝对路径构建：0 变化**，9/9 方案产物逐字节一致（§0 实验 1 第 1 条，实测）。
- **改无关组件的样式（B1）**：9 方案 × prod/dev 18 格导航区全部 0 变化，尽管 JS/CSS 包哈希变了（实测）。
- **改导航组件自身一个背景色（B2）**：CSS Modules 默认 14/28 个 class token 变；Vue scoped 只在 prod 变，13/28 个 `data-v-*` 变（dev 0/28）；styled-components 1/52、emotion 1/26、Tailwind 1/79（只是被改的那个 token）；CSS Modules 自定义 pattern、Lightning CSS、Svelte、Vue `componentIdGenerator:'filepath'` 为 0（§1.2 表 1-A，实测）。
- **在前面插入一个从未渲染的 styled 组件（B3，styled-components 无 babel/SWC 插件）**：导航区 52/52 个 class token 全变，26 个旧单类选择器中 15 个失效、11 个改为命中别的元素（实测）。**误命中比失效更危险**，因为脚本不会报错。
- **构建时的工作目录会进入哈希**：把项目整体换到别的绝对路径再构建，9/9 方案产物不变；但从上级目录执行 `vite build <root>`（cwd ≠ 项目根）时，CSS Modules 字符串 pattern 28/28、Svelte 26/54 的 class token 变了，Lightning CSS 不变（§1.2 表 1-B「B0 vs B0cwd」列、§1.3；产物逐字节比较见表 1-D，实测）。同一份源码在不同 CI 配置下可能产出不同类名（推测）。
- 手写 id、data-testid、aria-*、href 和 role+name 的 ariaSnapshot 在全部 115 组对比中 0 变化（实测；这些 id/testid 是实验源码里写死的，只说明构建工具不改写它们）。

### 5.2 自动 id（实验 2：React 19.3.1，每库 1 个典型配置）

- **刷新**：手写 useId 0/4、MUI 0/3、Radix 0/5、Headless UI 0/6、antd 0/5 不变；Element Plus 9/13 变（`el-id-<随机数>-<序号>` 的前缀每次加载都变）（§0 实验 2，实测）。
- **前面多渲染一个会消耗 id 的组件**：useId 4/4、MUI 3/3、Radix 5/5、Headless UI 6/6 全部平移；antd 1/5；Element Plus 8/12（实测）。
- **弹层重开**：Radix Select 选项 id 2/8、Headless UI Listbox 2/10、Menu 2/10 变（实测）。
- **卸载再挂载**：React 系 100% 变（计数器是模块级全局，不重置）（实测）。
- **useId 格式随 React 版本变**：18.x/19.0 `:r0:`，19.1 `«r0»`，19.2 起 `_r_0_`（实测）。升级 React 小版本就会让所有写死 useId 的选择器失效（推测，依据格式差异）。

### 5.3 组件库大版本升级（实验 3：17 个交互目标，React 18.3.1 / Vue 2.7.16、3.5.13）

| 定位方式 | antd 4→5 / 4→6 / 5→6 | MUI 5→6 / 5→7 / 5→9 / 6→7 / 6→9 / 7→9 | Element UI → Element Plus |
|---|---|---|---|
| getByText（精确） | 17/17 ×3 | 17/17 ×6 | 17/17 |
| getByRole exact（role+name） | 17/17 ×3 | 15/15 ×6 | **13/17** |
| CSS 类（仅组件类，含状态类） | 17/17 ×3 | 17/17、17/17、**10/17**、17/17、**10/17**、**10/17** | **13/17** |
| CSS 类（含哈希类） | 17/17、17/17、**12/17** | **0/17**、**0/17**、**0/17**、16/17、**0/17**、**0/17** | **13/17** |
| 结构 XPath | **15/17**、**15/17**、17/17 | 17/17 ×6 | **15/17** |
| id | 3/3 ×3 | （无） | 3/3 |
| data-*（antd `data-menu-id`） | **0/11** ×3 | （无） | （无） |

来源：`results/experiments.md` §3.3（实测）。所有版本对的「命中错误元素」「多命中」都是 0，失效全部是 0 命中。

- **同版本重新加载**：所有定位器 100% 存活，唯一例外是 antd 4/5 的 `data-menu-id`（0/11，含随机 uuid）；antd 6 同版本 11/11、跨版本 0/11（实测）。说明哈希类「随版本变，不随加载变」。
- **Element UI→Plus 的 role+name 13/17**：Element UI 的字体图标把私有区字符放进了可访问名称，旧定位器带着这个字符（实测）。后台组的 vue-element-admin、vue-admin-template 用的就是 Element UI（运行时检测，实测），线上这两站有名称的可见交互元素里分别有 10/41、3/15 的名称含私有区字符（实测，6.2）。
- **组件类 CSS 定位器的失效原因**（`experiments/03-upgrade/results/compare.json`）：MUI 7→9 的 7 个失效全部因为 v9 删了 10 个颜色 / 尺寸变体组合类（`MuiButton-containedPrimary`、`MuiButton-textSizeMedium`、`MuiDrawer-paperAnchorLeft` 等）；Element UI→Plus 的 4 个失效里，Products、Team 两个子菜单是基础类整族改名（`el-submenu` → `el-sub-menu`），Default、Search 两个按钮是变体类 `el-button--default` 在 Plus 里没有了（实测）。所以「只用基础类」能避开 MUI 这类失效，避不开 Element 这类改名。
- **XPath 失效的都是 portal 弹出层**（Phones / Laptops 子菜单挂在 body 下，位置随版本变）（实测）。
- 注意：组件类 CSS 定位器里 11–14/17 个要靠 `:nth-child` 兜底才唯一，结果偏依赖位置（实测，实验局限）。

### 5.4 跨实验汇总（信号 × 场景）

| 信号 | 刷新 | 无关改动重建 | 自身样式改动重建 | 前面插入组件 | 大版本升级 |
|---|---|---|---|---|---|
| role+name / 可访问名称 | 不变 | 不变（ariaSnapshot 115/115 相同） | 不变 | 未测 | antd 17/17、MUI 15/15；Element 13/17 |
| 文字 | 不变（17/17） | 不变 | 不变 | 未测 | 全部 17/17 |
| 手写 id / data-testid | 不变 | 不变 | 不变 | 未测 | id 3/3；testid 未测 |
| 组件库前缀类 | 不变（17/17） | 未测 | 未测 | 未测 | antd 17/17；MUI 5→6、6→7 17/17，5→9、6→9、7→9 10/17（变体类被删）；Element 13/17（2 个基础类改名 + 2 个变体类被删） |
| 哈希类（CSS Modules 默认） | 不变 | 不变 | **14/28 变** | 未测（样式文件里加一行注释也 14/28 变） | 未测 |
| 哈希类（styled-components） | 不变 | 不变 | 1/52 变 | **前插未渲染的 styled 定义 52/52 变** | 未测 |
| 哈希类（组件库运行时 css-xxx） | 不变（17/17） | 未测 | 未测 | 未测 | **MUI 5→6、5→7、5→9、6→9、7→9 0/17**，6→7 16/17；antd 4→5、4→6 17/17，5→6 12/17 |
| 原子类（Tailwind） | 不变 | 不变 | 1/79（被改的那个） | 未测（加 JS 注释 0/79） | 未测 |
| `data-v-*`（Vue scoped） | 不变 | 不变 | **prod 13/28 变**，dev 0 | 未测（script 里加 JS 注释 prod 也 13/28 变） | 未测 |
| 自动 id 及引用它的 aria-* | React 系不变；Element Plus 9/13 变 | 未测 | 未测 | **React 系全部平移**；antd 1/5；Element Plus 8/12 | antd `data-menu-id` 0/11；antd Tabs `rc-tabs-0-tab-*` 3/3 不变 |
| 结构路径 | 不变 | 不变 | 不变 | 未测 | 主文档流稳定，portal 弹层 15/17 |

来源：`results/experiments.md` §4（实测；「未测」= 没有对应测量，不填推测值）。各格分母来自不同实验，不能横向比较。

---

## 6. 交互元素能不能被定位

### 6.1 全页

| 可见交互元素（全页） | 全部：中位数 / 合计 / 至少 1 个的站 | A+B+C：中位数 / 合计 / 至少 1 个的站 | A：中位数 / 合计 / 至少 1 个的站 | B：中位数 / 合计 / 至少 1 个的站 | C：中位数 / 合计 / 至少 1 个的站 | ADMIN 后台：中位数 / 合计 / 至少 1 个的站 |
|---|---|---|---|---|---|---|
| 其中标准交互元素（a[href]、button、input… 等选择器命中） | 100% / 96.4%（8,064/8,361） / 108/108 | 100% / 96.9%（7,325/7,561） / 98/98 | 100% / 98.1%（2,955/3,011） / 33/33 | 100% / 95.5%（2,132/2,232） / 33/33 | 100% / 96.5%（2,238/2,318） / 32/32 | 95.8% / 92.4%（739/800） / 10/10 |
| 其中假按钮（div/span + cursor:pointer，非标准交互） | 0% / 3.6%（297/8,361） / 35/108 | 0% / 3.1%（236/7,561） / 28/98 | 0% / 1.9%（56/3,011） / 6/33 | 0% / 4.5%（100/2,232） / 11/33 | 0% / 3.5%（80/2,318） / 11/32 | 4.2% / 7.6%（61/800） / 7/10 |
| 有可访问名称 | 95.4% / 86.5%（7,236/8,361） / 108/108 | 96% / 86.4%（6,536/7,561） / 98/98 | 99.2% / 87.7%（2,641/3,011） / 33/33 | 95.5% / 88.6%（1,978/2,232） / 33/33 | 83.9% / 82.7%（1,917/2,318） / 32/32 | 92.3% / 87.5%（700/800） / 10/10 |
|   名称含私有区字符（图标字体） | 0% / 1.4%（99/7,236） / 14/108 | 0% / 0.8%（55/6,536） / 10/98 | 0% / 0.5%（14/2,641） / 4/33 | 0% / 2%（40/1,978） / 5/33 | 0% / 0.1%（1/1,917） / 1/32 | 0% / 6.3%（44/700） / 4/10 |
| role+name 在页面内唯一 | 77.8% / 67.9%（5,679/8,361） / 108/108 | 77.6% / 66.7%（5,040/7,561） / 98/98 | 83.9% / 64.3%（1,935/3,011） / 33/33 | 82.8% / 72.7%（1,623/2,232） / 33/33 | 67% / 63.9%（1,482/2,318） / 32/32 | 82.2% / 79.9%（639/800） / 10/10 |
| 有 data-testid/test/cy/qa | 0% / 0.8%（63/8,361） / 7/108 | 0% / 0.8%（63/7,561） / 7/98 | 0% / 0.1%（3/3,011） / 1/33 | 0% / 2.6%（59/2,232） / 5/33 | 0% / 0%（1/2,318） / 1/32 | 0% / 0%（0/800） / 0/10 |
|   且唯一 | 0% / 0.4%（30/8,361） / 7/108 | 0% / 0.4%（30/7,561） / 7/98 | 0% / 0.1%（3/3,011） / 1/33 | 0% / 1.2%（26/2,232） / 5/33 | 0% / 0%（1/2,318） / 1/32 | 0% / 0%（0/800） / 0/10 |
| 有扩展测试属性 data-(test\|qa\|cy\|e2e\|automation)* | 0% / 0.8%（63/8,361） / 7/108 | 0% / 0.8%（63/7,561） / 7/98 | 0% / 0.1%（3/3,011） / 1/33 | 0% / 2.6%（59/2,232） / 5/33 | 0% / 0%（1/2,318） / 1/32 | 0% / 0%（0/800） / 0/10 |
| 有非自动 id（启发式判断，1.4） | 0% / 2.9%（245/8,361） / 42/108 | 0% / 3.1%（233/7,561） / 39/98 | 1% / 3.4%（103/3,011） / 17/33 | 0% / 3.6%（80/2,232） / 10/33 | 0% / 2.2%（50/2,318） / 12/32 | 0% / 1.5%（12/800） / 3/10 |
|   且唯一 | 0% / 2.8%（237/8,361） / 40/108 | 0% / 3%（225/7,561） / 37/98 | 1% / 3.4%（103/3,011） / 17/33 | 0% / 3.4%（77/2,232） / 9/33 | 0% / 1.9%（45/2,318） / 11/32 | 0% / 1.5%（12/800） / 3/10 |
| 有自动 id | 0% / 4.6%（383/8,361） / 39/108 | 0% / 4.8%（365/7,561） / 36/98 | 0% / 1%（29/3,011） / 6/33 | 0% / 3.2%（71/2,232） / 8/33 | 3.5% / 11.4%（265/2,318） / 22/32 | 0% / 2.2%（18/800） / 3/10 |
| 有 id（任意） | 2.1% / 7.5%（628/8,361） / 66/108 | 2.3% / 7.9%（598/7,561） / 60/98 | 2% / 4.4%（132/3,011） / 21/33 | 0% / 6.8%（151/2,232） / 13/33 | 6.2% / 13.6%（315/2,318） / 26/32 | 1.8% / 3.8%（30/800） / 6/10 |
| 有非哈希 class | 76% / 69.7%（5,827/8,361） / 103/108 | 68.9% / 67.6%（5,108/7,561） / 93/98 | 67% / 74%（2,228/3,011） / 31/33 | 46.5% / 55%（1,227/2,232） / 30/33 | 88.1% / 71.3%（1,653/2,318） / 32/32 | 91.6% / 89.9%（719/800） / 10/10 |
|   非哈希 class 组合唯一 | 11.1% / 9.8%（823/8,361） / 99/108 | 11.1% / 9.4%（711/7,561） / 89/98 | 10.8% / 9.4%（284/3,011） / 30/33 | 7.7% / 7.4%（165/2,232） / 27/33 | 13.7% / 11.3%（262/2,318） / 32/32 | 17.4% / 14%（112/800） / 10/10 |
| 有组件库前缀类 | 0.9% / 17%（1,419/8,361） / 55/108 | 0% / 11.6%（877/7,561） / 45/98 | 0% / 3.1%（92/3,011） / 11/33 | 0.9% / 6%（135/2,232） / 17/33 | 1% / 28%（650/2,318） / 17/32 | 69.2% / 67.8%（542/800） / 10/10 |
|   组件库前缀类组合唯一 | 0% / 2.8%（235/8,361） / 51/108 | 0% / 2.1%（160/7,561） / 41/98 | 0% / 1%（31/3,011） / 9/33 | 0% / 1.8%（40/2,232） / 15/33 | 1% / 3.8%（89/2,318） / 17/32 | 8.6% / 9.4%（75/800） / 10/10 |
| 文字在交互元素中唯一 | 65% / 58.1%（4,861/8,361） / 108/108 | 65% / 57.7%（4,362/7,561） / 98/98 | 64.9% / 61%（1,837/3,011） / 33/33 | 69% / 59%（1,317/2,232） / 33/33 | 55.2% / 52.1%（1,208/2,318） / 32/32 | 57.8% / 62.4%（499/800） / 10/10 |
| 链接有 href | 100% / 99.8%（5,563/5,575） / 106/106 | 100% / 99.8%（5,071/5,081） / 96/96 | 100% / 99.6%（2,179/2,188） / 33/33 | 100% / 99.9%（1,711/1,712） / 33/33 | 100% / 100%（1,181/1,181） / 30/30 | 100% / 99.6%（492/494） / 10/10 |
| 链接 href 唯一（a[href=…]） | 53.8% / 51.9%（2,883/5,556） / 106/106 | 53.8% / 51.7%（2,619/5,066） / 96/96 | 49.2% / 52.3%（1,138/2,175） / 33/33 | 59% / 50.7%（868/1,711） / 33/33 | 59.4% / 51.9%（613/1,180） / 30/30 | 55.2% / 53.9%（264/490） / 10/10 |
| 至少有一种语义级唯一定位（role+name / testid / 非自动 id） | 78.7% / 68.5%（5,725/8,361） / 108/108 | 78.2% / 67.2%（5,079/7,561） / 98/98 | 83.9% / 65%（1,956/3,011） / 33/33 | 82.8% / 73.1%（1,631/2,232） / 33/33 | 67% / 64.4%（1,492/2,318） / 32/32 | 82.2% / 80.8%（646/800） / 10/10 |
| 没有 role+name / testid / 非自动 id 唯一定位 | 21.3% / 31.5%（2,636/8,361） / 98/108 | 21.8% / 32.8%（2,482/7,561） / 88/98 | 16.1% / 35%（1,055/3,011） / 30/33 | 17.2% / 26.9%（601/2,232） / 29/33 | 33% / 35.6%（826/2,318） / 29/32 | 17.8% / 19.2%（154/800） / 10/10 |
|   其中文字或 href 唯一 | 4.3% / 9.5%（795/8,361） / 81/108 | 4.5% / 10.1%（762/7,561） / 72/98 | 4% / 13.3%（400/3,011） / 26/33 | 5.3% / 6.9%（153/2,232） / 24/33 | 4.5% / 9%（209/2,318） / 22/32 | 3.7% / 4.1%（33/800） / 9/10 |
|   其中只能靠 class 组合或结构路径 | 13.9% / 22%（1,841/8,361） / 93/108 | 14.3% / 22.7%（1,720/7,561） / 83/98 | 12.9% / 21.8%（655/3,011） / 29/33 | 10% / 20.1%（448/2,232） / 27/33 | 19.5% / 26.6%（617/2,318） / 27/32 | 13% / 15.1%（121/800） / 10/10 |
| 无名 button/link（AX role=button/link 且名称为空） | 0% / 1.8%（123/6,772） / 27/108 | 0% / 1.8%（114/6,180） / 24/98 | 0% / 0.3%（7/2,429） / 4/33 | 0% / 2.2%（43/1,973） / 11/33 | 0% / 3.6%（64/1,778） / 9/32 | 0% / 1.5%（9/592） / 3/10 |
| 无名交互元素（全部角色） | 4.6% / 13.5%（1,125/8,361） / 74/108 | 4% / 13.6%（1,025/7,561） / 65/98 | 0.8% / 12.3%（370/3,011） / 17/33 | 4.5% / 11.4%（254/2,232） / 24/33 | 16.1% / 17.3%（401/2,318） / 24/32 | 7.7% / 12.5%（100/800） / 9/10 |
| 假按钮且 AX 角色为 generic/none（对读屏与 getByRole 不可见） | 0% / 3.5%（295/8,361） / 35/108 | 0% / 3.1%（236/7,561） / 28/98 | 0% / 1.9%（56/3,011） / 6/33 | 0% / 4.5%（100/2,232） / 11/33 | 0% / 3.5%（80/2,318） / 11/32 | 4.2% / 7.4%（59/800） / 7/10 |
| 对照：只算标准交互元素（分母去掉假按钮）——有可访问名称 | 97.9% / 89.7%（7,233/8,064） / 108/108 | 97.9% / 89.2%（6,535/7,325） / 98/98 | 99.2% / 89.3%（2,640/2,955） / 33/33 | 98.1% / 92.8%（1,978/2,132） / 33/33 | 91.1% / 85.7%（1,917/2,238） / 32/32 | 97.8% / 94.5%（698/739） / 10/10 |
|   ——role+name 在页面内唯一 | 82.2% / 70.4%（5,679/8,064） / 108/108 | 81.2% / 68.8%（5,040/7,325） / 98/98 | 83.9% / 65.5%（1,935/2,955） / 33/33 | 86.2% / 76.1%（1,623/2,132） / 33/33 | 71.8% / 66.2%（1,482/2,238） / 32/32 | 87% / 86.5%（639/739） / 10/10 |
|   ——没有 role+name / testid / 非自动 id 唯一定位 | 17.4% / 29%（2,342/8,064） / 94/108 | 18.4% / 30.7%（2,247/7,325） / 86/98 | 16.1% / 33.8%（1,000/2,955） / 30/33 | 13.8% / 23.5%（501/2,132） / 28/33 | 28.2% / 33.3%（746/2,238） / 28/32 | 13% / 12.9%（95/739） / 8/10 |
|   ——其中只能靠 class 组合或结构路径 | 12% / 20.4%（1,649/8,064） / 90/108 | 12.7% / 21.5%（1,572/7,325） / 82/98 | 12.9% / 21.1%（624/2,955） / 29/33 | 9.1% / 17%（362/2,132） / 27/33 | 17.6% / 26.2%（586/2,238） / 26/32 | 9.1% / 10.4%（77/739） / 8/10 |

可见交互元素 = 标准交互元素（1.4 的选择器命中且可见）+ 假按钮，两者都计入分母。分母：「有可访问名称」「无名交互元素」= 有 CDP AX 结果的可见交互元素；「名称含私有区字符」= 有名称的元素；「无名 button/link」= AX role 为 button/link 的元素；「链接有 href」= 链接（a 元素或 role=link）；「href 唯一」= 带 href 的元素；其余 = 可见交互元素。唯一 = 用该定位方式在同一页面（run1）只命中这 1 个元素。组件库前缀类组合 = 只取元素上的组件库 / 第三方前缀类 token。

「有非哈希 class」「非哈希 class 组合唯一」两行依赖分类器，但只依赖「是不是哈希类」这一个判断：哈希类两轮精确率都是 100%，第 2 轮 semantic 样本里有 1/50 被核查员认为是哈希类（1.7），影响很小（推测）。

- **分母**：可见交互元素 8,361 个 = 标准交互元素 8,064 + 假按钮 297（1.4）。本节的「有名称」「role+name 唯一」「没有语义级唯一定位」「只能靠 class / 路径」「无名交互元素」都以它为分母（「名称含私有区字符」「无名 button/link」「链接有 href」「href 唯一」的分母见表下说明）。假按钮几乎都没有可用的 role（297 个中 295 个是 generic/none），把它们算进分母会压低前两项、抬高后几项。表的最后 4 行是去掉假按钮、只算标准交互元素的对照：有名称 89.7%（7,233/8,064），role+name 唯一 70.4%（5,679/8,064），没有语义级唯一定位 29%，只能靠 class / 路径 20.4%（实测）。
- **可访问名称**：86.5% 的可见交互元素有名称（7,236/8,361，站点中位数 95.4%，108/108 站至少有一个）；组件库组 C 最低，合计 82.7%（实测）。
- **名称从哪来**（CDP 给出的计算名称来源，分母 = 有名称的可见交互元素）：元素内容（文字、子元素、伪元素）80%（5,792/7,236），aria-label 16.2%（1,171/7,236），`<label>` 关联 2.2%，aria-labelledby 0.8%，placeholder 0.4%，title 0.2%，value / 隐式 0.1%，alt 0/7,236（img 的 alt 作为子元素时算在「元素内容」里），其他 0/7,236；后台组元素内容 82.1%（575/700）、aria-label 16%，A+B+C 分别为 79.8%、16.2%（实测）。也就是说，八成的 role+name 定位器实际上是「role + 可见文字」，文字一变就失效；这正是第 7 节 role+name 存活率要给下界的原因。全页与骨架两个范围：

| 可访问名称来源（全页可见交互元素） | 全部：个数/有名称的元素（合计占比）；有这种来源的站 | A+B+C：个数/有名称的元素（合计占比）；有这种来源的站 | ADMIN 后台：个数/有名称的元素（合计占比）；有这种来源的站 |
|---|---|---|---|
| 元素内容（文字、子元素、伪元素） | 5,792/7,236（80%）；108/108 站 | 5,217/6,536（79.8%）；98/98 站 | 575/700（82.1%）；10/10 站 |
| aria-label | 1,171/7,236（16.2%）；84/108 站 | 1,059/6,536（16.2%）；75/98 站 | 112/700（16%）；9/10 站 |
| aria-labelledby | 59/7,236（0.8%）；12/108 站 | 58/6,536（0.9%）；11/98 站 | 1/700（0.1%）；1/10 站 |
| <label> 关联 | 161/7,236（2.2%）；24/108 站 | 157/6,536（2.4%）；21/98 站 | 4/700（0.6%）；3/10 站 |
| placeholder | 31/7,236（0.4%）；19/108 站 | 27/6,536（0.4%）；16/98 站 | 4/700（0.6%）；3/10 站 |
| title | 18/7,236（0.2%）；9/108 站 | 14/6,536（0.2%）；7/98 站 | 4/700（0.6%）；2/10 站 |
| alt（img 的 alt 作为元素自身名称来源） | 0/7,236（0%）；0/108 站 | 0/6,536（0%）；0/98 站 | 0/700（0%）；0/10 站 |
| value / 隐式 | 4/7,236（0.1%）；3/108 站 | 4/6,536（0.1%）；3/98 站 | 0/700（0%）；0/10 站 |
| 其他 | 0/7,236（0%）；0/108 站 | 0/6,536（0%）；0/98 站 | 0/700（0%）；0/10 站 |

名称来源取 CDP Accessibility.getFullAXTree 给出的计算名称来源（scripts/measure/lib/metrics.mjs 的 namesrc_*，与 site_metrics.csv 的 pg_it_namesrc_* 同一口径）；分母 = 有非空名称的可见交互元素。「元素内容」包括文字、子元素（含 img alt）和 CSS 伪元素文字，所以这类名称随文案变化。

| 可访问名称来源（骨架内可见交互元素） | 全部：个数/有名称的元素（合计占比）；有这种来源的站 | A+B+C：个数/有名称的元素（合计占比）；有这种来源的站 | ADMIN 后台：个数/有名称的元素（合计占比）；有这种来源的站 |
|---|---|---|---|
| 元素内容（文字、子元素、伪元素） | 1,780/2,163（82.3%）；92/97 站 | 1,510/1,844（81.9%）；82/87 站 | 270/319（84.6%）；10/10 站 |
| aria-label | 330/2,163（15.3%）；64/97 站 | 287/1,844（15.6%）；57/87 站 | 43/319（13.5%）；7/10 站 |
| aria-labelledby | 31/2,163（1.4%）；6/97 站 | 31/1,844（1.7%）；6/87 站 | 0/319（0%）；0/10 站 |
| <label> 关联 | 11/2,163（0.5%）；8/97 站 | 7/1,844（0.4%）；5/87 站 | 4/319（1.3%）；3/10 站 |
| placeholder | 8/2,163（0.4%）；8/97 站 | 6/1,844（0.3%）；6/87 站 | 2/319（0.6%）；2/10 站 |
| title | 2/2,163（0.1%）；2/97 站 | 2/1,844（0.1%）；2/87 站 | 0/319（0%）；0/10 站 |
| alt（img 的 alt 作为元素自身名称来源） | 0/2,163（0%）；0/97 站 | 0/1,844（0%）；0/87 站 | 0/319（0%）；0/10 站 |
| value / 隐式 | 1/2,163（0%）；1/97 站 | 1/1,844（0.1%）；1/87 站 | 0/319（0%）；0/10 站 |
| 其他 | 0/2,163（0%）；0/97 站 | 0/1,844（0%）；0/87 站 | 0/319（0%）；0/10 站 |

名称来源取 CDP Accessibility.getFullAXTree 给出的计算名称来源（scripts/measure/lib/metrics.mjs 的 namesrc_*，与 site_metrics.csv 的 pg_it_namesrc_* 同一口径）；分母 = 有非空名称的可见交互元素。「元素内容」包括文字、子元素（含 img alt）和 CSS 伪元素文字，所以这类名称随文案变化。

- **role+name 唯一**：合计 67.9%（5,679/8,361），站点中位数 77.8%；A+B+C 66.7%，C 组 63.9%，后台组 79.9%（实测）。
- **testid**：63/8,361（7/108 站）。扩展测试属性 `data-(test|qa|cy|e2e|automation|testing)*` 没有多找到一个（63/8,361）（实测）。
- **id**：带任意 id 的可见交互元素 7.5%（628/8,361，66/108 站），其中非自动 id 245/8,361（42/108 站），自动 id 383/8,361（39/108 站）——交互元素上的自动 id 比非自动 id 还多（实测）。后台组带 id 的只有 3.8%（30/800），A+B+C 7.9%（实测）。
- **文字 / href**：文字在交互元素中唯一 58.1%（4,861/8,361）。链接（a 元素或 role=link）有 href 的 99.8%（5,563/5,575）；href 唯一 51.9%（2,883/5,556，分母 = 带 href 的元素）（实测）。
- **没有语义级唯一定位**（role+name、testid、非自动 id 都不唯一）：31.5%（2,636/8,361，98/108 站）；其中文字或 href 唯一的 795/8,361，剩下只能靠 class 组合或结构路径的 1,841/8,361（22%）（实测）。
- **无名按钮/链接**：AX role 为 button/link 而名称为空 1.8%（123/6,772，27/108 站）；所有角色合计的无名交互元素 13.5%（1,125/8,361，74/108 站）（实测）。
- **假按钮**：3.6%（297/8,361，35/108 站，站点中位数 0%）；其中 295 个在可访问性树里是 generic/none，`getByRole` 找不到（实测）。
- **后台组和其他 98 站（A+B+C）比**：role+name 唯一 79.9% vs 66.7%；有名称 87.5% vs 86.4%；假按钮 7.6% vs 3.1%；testid 0% vs 0.8%；只能靠 class / 路径 15.1% vs 22.7%；有组件库前缀类 67.8% vs 11.6%（实测，n=10 / 98 站）。「全部」一列包含后台组，所以后台组和 A+B+C 比才不会自己和自己比。

### 6.2 后台组（ADMIN）逐站

| site_id | 运行时检测 | 可见交互 | 有名称 | role+name 唯一 | testid | 非自动 id | 自动 id | 无名 button/link | 假按钮 | 骨架内 role+name 唯一 | 骨架规则 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| ADM-adminlte | bootstrap;icons:bootstrap-icons;adminlte | 59 | 57/59 | 49/59 | 0/59 | 4/59 | 0/59 | 0/53 | 2/59 | 34/36 | landmark:aside;landmark:nav |
| ADM-ant-design-pro | react;emotion;antd-cssinjs;antd | 91 | 61/91 | 59/91 | 0/91 | 0/91 | 15/91 | 0/26 | 24/91 | 21/27 | landmark:aside;landmark:header |
| ADM-filament | alpine;livewire;tailwind;filament | 98 | 93/98 | 93/98 | 0/98 | 0/98 | 2/98 | 0/92 | 5/98 | 27/32 | class:sidebar;landmark:aside |
| ADM-gentelella | bootstrap | 81 | 70/81 | 70/81 | 0/81 | 0/81 | 0/81 | 0/69 | 11/81 | 60/61 | landmark:aside;landmark:header |
| ADM-ngx-admin | angular;angular-material;icons:eva;nebular | 87 | 79/87 | 76/87 | 0/87 | 0/87 | 0/87 | 5/84 | 0/87 | 62/67 | class:menu;landmark:nav |
| ADM-react-admin | react;emotion;mui | 123 | 123/123 | 121/123 | 0/123 | 0/123 | 0/123 | 0/112 | 0/123 | 16/18 | class:nav;class:sidebar;landmark:header |
| ADM-refine | react;emotion;antd-cssinjs;antd | 62 | 51/62 | 39/62 | 0/62 | 0/62 | 1/62 | 2/41 | 2/62 | 17/23 | landmark:aside;landmark:header |
| ADM-tabler | bootstrap;tabler | 115 | 110/115 | 80/115 | 0/115 | 4/115 | 0/115 | 0/86 | 0/115 | 25/27 | class:nav;landmark:header;landmark:nav |
| ADM-vue-admin-template | vue2;element-ui | 16 | 15/16 | 13/16 | 0/16 | 0/16 | 0/16 | 0/9 | 1/16 | 10/13 | class:nav;class:sidebar |
| ADM-vue-element-admin | vue2;element-ui | 68 | 41/68 | 39/68 | 0/68 | 4/68 | 0/68 | 2/20 | 16/68 | 36/60 | class:sidebar |

- 后台组 800 个可见交互元素（标准 739/800，其余是假按钮）：有名称 700/800，role+name 唯一 639/800（79.9%；A+B+C 66.7%），至少有一种语义级唯一定位 80.8%，只能靠 class/结构路径 15.1%（121/800）（实测，n=10 站）。
- testid 0/800（0/10 站）（实测）。
- 假按钮 61/800（7.6%，7/10 站，站点中位数 4.2%），其中 40/61 集中在 ADM-ant-design-pro（24/91）、ADM-vue-element-admin（16/68）；其余 8 站合计 3.3%（21/641），与 A+B+C 的 3.1%（236/7,561）相当（实测）。
- **图标字体进入名称**：后台组有名称的元素中 6.3%（44/700，4/10 站）的名称含私有区字符，A+B+C 为 0.8%。逐站：ADM-adminlte 27/57、ADM-vue-element-admin 10/41、ADM-ngx-admin 4/79、ADM-vue-admin-template 3/15，其余 6 站为 0（实测）。这类名称写进 `getByRole(..., {name, exact:true})` 时要带上肉眼看不见的字符，图标库一升级就失效（实验 3 Element 13/17 就是这个原因，5.3）。
- 无名 button/link 9/592（3/10 站）（实测）。
- 有非哈希 class 的交互元素 89.9%，但非哈希 class 组合唯一的只有 14%：后台页面大量元素共用同一组组件类（实测）。

### 6.3 骨架区域

骨架内可见交互元素 2,480 个（101 站）：有名称 87.2%，role+name 唯一 73.8%（1,831/2,480）（实测）。全表见 `results/report_tables/t6_locatability_sk.md`。导航区的 role+name 覆盖比全页好，可能因为导航链接大多有文字（推测）。

---

## 7. 定位策略优先级

下面每一项分开给**覆盖**（线上有多少可见交互元素能用它唯一定位，分母 = 8,361 个可见交互元素，1.4）和**稳定**（刷新、SPA 往返、构建、升级之后还能不能唯一命中同一元素）。覆盖和稳定是两回事：覆盖高的方式不一定稳，稳的方式可能几乎用不上。

线上存活率表（每种定位方式给「可比较口径」和「下界」，见 1.5 和表下说明）：

**刷新（run1↔run2）**：

| 分组 | 定位方式 | run1 唯一 | 可比较（已对齐） | 仍唯一命中同一元素（可比较口径） | 0 命中 | 命中别的元素 | 多命中 | 有失败的站/可比较站 | 未对齐 | 下界：未对齐也算失败（同一元素/run1 唯一） |
|---|---|---|---|---|---|---|---|---|---|---|
| 全部 | role+name（getByRole 近似） | 5,679 | 5,551 | 99.96%（5,549/5,551） | 1 | 1 | 0 | 2/108 | 128 | 97.7%（5,549/5,679） |
| 全部 | data-testid 等 | 30 | 29 | 100%（29/29） | 0 | 0 | 0 | 0/7 | 1 | 96.7%（29/30） |
| 全部 | 非自动 id（#id） | 237 | 236 | 100%（236/236） | 0 | 0 | 0 | 0/39 | 1 | 99.6%（236/237） |
| 全部 | 自动 id（#id） | 383 | 374 | 58.56%（219/374） | 155 | 0 | 0 | 9/39 | 9 | 57.2%（219/383） |
| 全部 | 非哈希 class 组合（.a.b，去掉哈希 token） | 823 | 809 | 100%（809/809） | 0 | 0 | 0 | 0/99 | 14 | 98.3%（809/823） |
| 全部 | 组件库前缀类组合（只取组件库 / 第三方前缀 token） | 235 | 221 | 100%（221/221） | 0 | 0 | 0 | 0/50 | 14 | 94%（221/235） |
| 全部 | 全部 class 组合（元素的全部 token） | 971 | 956 | 99.79%（954/956） | 0 | 2 | 0 | 1/106 | 15 | 98.2%（954/971） |
| 全部 |   其中元素带哈希 token | 243 | 242 | 99.17%（240/242） | 0 | 2 | 0 | 1/38 | 1 | 98.8%（240/243） |
| 全部 |   其中元素不带哈希 token | 728 | 714 | 100%（714/714） | 0 | 0 | 0 | 0/93 | 14 | 98.1%（714/728） |
| 全部 | 文字（交互元素内精确匹配；对齐键的一部分） | 4,861 | 4,741 | 100%（4,741/4,741） | 0 | 0 | 0 | 0/108 | 120 | 97.5%（4,741/4,861） |
| 全部 | a[href=…]（对齐键的一部分） | 2,883 | 2,777 | 100%（2,777/2,777） | 0 | 0 | 0 | 0/106 | 106 | 96.3%（2,777/2,883） |
| 全部 | 结构路径（近似 XPath） | 8,361 | 8,210 | 99.43%（8,163/8,210） | 30 | 17 | 0 | 4/108 | 151 | 97.6%（8,163/8,361） |
| A+B+C | role+name（getByRole 近似） | 5,040 | 5,026 | 99.96%（5,024/5,026） | 1 | 1 | 0 | 2/98 | 14 | 99.7%（5,024/5,040） |
| A+B+C | data-testid 等 | 30 | 29 | 100%（29/29） | 0 | 0 | 0 | 0/7 | 1 | 96.7%（29/30） |
| A+B+C | 非自动 id（#id） | 225 | 224 | 100%（224/224） | 0 | 0 | 0 | 0/36 | 1 | 99.6%（224/225） |
| A+B+C | 自动 id（#id） | 365 | 365 | 58.08%（212/365） | 153 | 0 | 0 | 8/36 | 0 | 58.1%（212/365） |
| A+B+C | 非哈希 class 组合（.a.b，去掉哈希 token） | 711 | 701 | 100%（701/701） | 0 | 0 | 0 | 0/89 | 10 | 98.6%（701/711） |
| A+B+C | 组件库前缀类组合（只取组件库 / 第三方前缀 token） | 160 | 150 | 100%（150/150） | 0 | 0 | 0 | 0/40 | 10 | 93.8%（150/160） |
| A+B+C | 全部 class 组合（元素的全部 token） | 853 | 842 | 99.76%（840/842） | 0 | 2 | 0 | 1/96 | 11 | 98.5%（840/853） |
| A+B+C |   其中元素带哈希 token | 225 | 224 | 99.11%（222/224） | 0 | 2 | 0 | 1/34 | 1 | 98.7%（222/225） |
| A+B+C |   其中元素不带哈希 token | 628 | 618 | 100%（618/618） | 0 | 0 | 0 | 0/84 | 10 | 98.4%（618/628） |
| A+B+C | 文字（交互元素内精确匹配；对齐键的一部分） | 4,362 | 4,348 | 100%（4,348/4,348） | 0 | 0 | 0 | 0/98 | 14 | 99.7%（4,348/4,362） |
| A+B+C | a[href=…]（对齐键的一部分） | 2,619 | 2,611 | 100%（2,611/2,611） | 0 | 0 | 0 | 0/96 | 8 | 99.7%（2,611/2,619） |
| A+B+C | 结构路径（近似 XPath） | 7,561 | 7,536 | 99.38%（7,489/7,536） | 30 | 17 | 0 | 4/98 | 25 | 99%（7,489/7,561） |
| ADMIN | role+name（getByRole 近似） | 639 | 525 | 100%（525/525） | 0 | 0 | 0 | 0/10 | 114 | 82.2%（525/639） |
| ADMIN | data-testid 等 | 0 | – | – | – | – | – | – | – | – |
| ADMIN | 非自动 id（#id） | 12 | 12 | 100%（12/12） | 0 | 0 | 0 | 0/3 | 0 | 100%（12/12） |
| ADMIN | 自动 id（#id） | 18 | 9 | 77.78%（7/9） | 2 | 0 | 0 | 1/3 | 9 | 38.9%（7/18） |
| ADMIN | 非哈希 class 组合（.a.b，去掉哈希 token） | 112 | 108 | 100%（108/108） | 0 | 0 | 0 | 0/10 | 4 | 96.4%（108/112） |
| ADMIN | 组件库前缀类组合（只取组件库 / 第三方前缀 token） | 75 | 71 | 100%（71/71） | 0 | 0 | 0 | 0/10 | 4 | 94.7%（71/75） |
| ADMIN | 全部 class 组合（元素的全部 token） | 118 | 114 | 100%（114/114） | 0 | 0 | 0 | 0/10 | 4 | 96.6%（114/118） |
| ADMIN |   其中元素带哈希 token | 18 | 18 | 100%（18/18） | 0 | 0 | 0 | 0/4 | 0 | 100%（18/18） |
| ADMIN |   其中元素不带哈希 token | 100 | 96 | 100%（96/96） | 0 | 0 | 0 | 0/9 | 4 | 96%（96/100） |
| ADMIN | 文字（交互元素内精确匹配；对齐键的一部分） | 499 | 393 | 100%（393/393） | 0 | 0 | 0 | 0/10 | 106 | 78.8%（393/499） |
| ADMIN | a[href=…]（对齐键的一部分） | 264 | 166 | 100%（166/166） | 0 | 0 | 0 | 0/10 | 98 | 62.9%（166/264） |
| ADMIN | 结构路径（近似 XPath） | 800 | 674 | 100%（674/674） | 0 | 0 | 0 | 0/10 | 126 | 84.2%（674/800） |

只评估 run1 上唯一命中的定位器。「可比较」= run1 元素在另一次 run 里按「标签 | 文字前 60 字 | href」对齐上了，即文字和 href 都没变的元素；文字或 href 变了的元素对不上，不进「可比较」的分母。所以「可比较口径」是条件存活率，偏高；「下界」把对不上的全部算作失败（其中有的元素其实只是文字变了、定位器仍可用，有的是元素消失），真实存活率在两者之间。文字与 href 本身是对齐键，可比较口径下必然 100%，只能看下界。

**SPA 往返（run1↔run3）**：

| 分组 | 定位方式 | run1 唯一 | 可比较（已对齐） | 仍唯一命中同一元素（可比较口径） | 0 命中 | 命中别的元素 | 多命中 | 有失败的站/可比较站 | 未对齐 | 下界：未对齐也算失败（同一元素/run1 唯一） |
|---|---|---|---|---|---|---|---|---|---|---|
| 全部 | role+name（getByRole 近似） | 2,977 | 2,841 | 98.94%（2,811/2,841） | 4 | 26 | 0 | 1/44 | 136 | 94.4%（2,811/2,977） |
| 全部 | data-testid 等 | 0 | – | – | – | – | – | – | – | – |
| 全部 | 非自动 id（#id） | 46 | 46 | 100%（46/46） | 0 | 0 | 0 | 0/11 | 0 | 100%（46/46） |
| 全部 | 自动 id（#id） | 240 | 232 | 11.64%（27/232） | 205 | 0 | 0 | 17/21 | 8 | 11.2%（27/240） |
| 全部 | 非哈希 class 组合（.a.b，去掉哈希 token） | 421 | 413 | 99.52%（411/413） | 1 | 1 | 0 | 2/41 | 8 | 97.6%（411/421） |
| 全部 | 组件库前缀类组合（只取组件库 / 第三方前缀 token） | 144 | 138 | 100%（138/138） | 0 | 0 | 0 | 0/21 | 6 | 95.8%（138/144） |
| 全部 | 全部 class 组合（元素的全部 token） | 513 | 505 | 95.45%（482/505） | 22 | 1 | 0 | 5/44 | 8 | 94%（482/513） |
| 全部 |   其中元素带哈希 token | 164 | 164 | 86.59%（142/164） | 22 | 0 | 0 | 4/20 | 0 | 86.6%（142/164） |
| 全部 |   其中元素不带哈希 token | 349 | 341 | 99.71%（340/341） | 0 | 1 | 0 | 1/35 | 8 | 97.4%（340/349） |
| 全部 | 文字（交互元素内精确匹配；对齐键的一部分） | 2,358 | 2,245 | 99.96%（2,244/2,245） | 1 | 0 | 0 | 1/44 | 113 | 95.2%（2,244/2,358） |
| 全部 | a[href=…]（对齐键的一部分） | 1,511 | 1,392 | 100%（1,392/1,392） | 0 | 0 | 0 | 0/44 | 119 | 92.1%（1,392/1,511） |
| 全部 | 结构路径（近似 XPath） | 4,282 | 4,135 | 99.11%（4,098/4,135） | 4 | 33 | 0 | 2/44 | 147 | 95.7%（4,098/4,282） |
| A+B+C | role+name（getByRole 近似） | 2,537 | 2,514 | 98.81%（2,484/2,514） | 4 | 26 | 0 | 1/37 | 23 | 97.9%（2,484/2,537） |
| A+B+C | data-testid 等 | 0 | – | – | – | – | – | – | – | – |
| A+B+C | 非自动 id（#id） | 42 | 42 | 100%（42/42） | 0 | 0 | 0 | 0/10 | 0 | 100%（42/42） |
| A+B+C | 自动 id（#id） | 222 | 222 | 11.71%（26/222） | 196 | 0 | 0 | 15/18 | 0 | 11.7%（26/222） |
| A+B+C | 非哈希 class 组合（.a.b，去掉哈希 token） | 343 | 339 | 99.41%（337/339） | 1 | 1 | 0 | 2/34 | 4 | 98.3%（337/343） |
| A+B+C | 组件库前缀类组合（只取组件库 / 第三方前缀 token） | 87 | 85 | 100%（85/85） | 0 | 0 | 0 | 0/14 | 2 | 97.7%（85/87） |
| A+B+C | 全部 class 组合（元素的全部 token） | 429 | 425 | 94.59%（402/425） | 22 | 1 | 0 | 5/37 | 4 | 93.7%（402/429） |
| A+B+C |   其中元素带哈希 token | 146 | 146 | 84.93%（124/146） | 22 | 0 | 0 | 4/16 | 0 | 84.9%（124/146） |
| A+B+C |   其中元素不带哈希 token | 283 | 279 | 99.64%（278/279） | 0 | 1 | 0 | 1/29 | 4 | 98.2%（278/283） |
| A+B+C | 文字（交互元素内精确匹配；对齐键的一部分） | 2,018 | 2,009 | 99.95%（2,008/2,009） | 1 | 0 | 0 | 1/37 | 9 | 99.5%（2,008/2,018） |
| A+B+C | a[href=…]（对齐键的一部分） | 1,309 | 1,288 | 100%（1,288/1,288） | 0 | 0 | 0 | 0/37 | 21 | 98.4%（1,288/1,309） |
| A+B+C | 结构路径（近似 XPath） | 3,737 | 3,712 | 99%（3,675/3,712） | 4 | 33 | 0 | 2/37 | 25 | 98.3%（3,675/3,737） |
| ADMIN | role+name（getByRole 近似） | 440 | 327 | 100%（327/327） | 0 | 0 | 0 | 0/7 | 113 | 74.3%（327/440） |
| ADMIN | data-testid 等 | 0 | – | – | – | – | – | – | – | – |
| ADMIN | 非自动 id（#id） | 4 | 4 | 100%（4/4） | 0 | 0 | 0 | 0/1 | 0 | 100%（4/4） |
| ADMIN | 自动 id（#id） | 18 | 10 | 10%（1/10） | 9 | 0 | 0 | 2/3 | 8 | 5.6%（1/18） |
| ADMIN | 非哈希 class 组合（.a.b，去掉哈希 token） | 78 | 74 | 100%（74/74） | 0 | 0 | 0 | 0/7 | 4 | 94.9%（74/78） |
| ADMIN | 组件库前缀类组合（只取组件库 / 第三方前缀 token） | 57 | 53 | 100%（53/53） | 0 | 0 | 0 | 0/7 | 4 | 93%（53/57） |
| ADMIN | 全部 class 组合（元素的全部 token） | 84 | 80 | 100%（80/80） | 0 | 0 | 0 | 0/7 | 4 | 95.2%（80/84） |
| ADMIN |   其中元素带哈希 token | 18 | 18 | 100%（18/18） | 0 | 0 | 0 | 0/4 | 0 | 100%（18/18） |
| ADMIN |   其中元素不带哈希 token | 66 | 62 | 100%（62/62） | 0 | 0 | 0 | 0/6 | 4 | 93.9%（62/66） |
| ADMIN | 文字（交互元素内精确匹配；对齐键的一部分） | 340 | 236 | 100%（236/236） | 0 | 0 | 0 | 0/7 | 104 | 69.4%（236/340） |
| ADMIN | a[href=…]（对齐键的一部分） | 202 | 104 | 100%（104/104） | 0 | 0 | 0 | 0/7 | 98 | 51.5%（104/202） |
| ADMIN | 结构路径（近似 XPath） | 545 | 423 | 100%（423/423） | 0 | 0 | 0 | 0/7 | 122 | 77.6%（423/545） |

只评估 run1 上唯一命中的定位器。「可比较」= run1 元素在另一次 run 里按「标签 | 文字前 60 字 | href」对齐上了，即文字和 href 都没变的元素；文字或 href 变了的元素对不上，不进「可比较」的分母。所以「可比较口径」是条件存活率，偏高；「下界」把对不上的全部算作失败（其中有的元素其实只是文字变了、定位器仍可用，有的是元素消失），真实存活率在两者之间。文字与 href 本身是对齐键，可比较口径下必然 100%，只能看下界。

- 「非哈希 class 组合」「组件库前缀类组合」和「全部 class 组合」下的两行拆分依赖分类器，但只依赖「是不是哈希类」「是不是组件库前缀类」这两个判断：这两类第 2 轮精确率 100%、98%（1.7）。
- 「全部 class 组合」= 元素的全部 class token（含哈希类）；按元素上有没有哈希 token 拆成两行。**带哈希 token 的那一行才是「哈希类选择器」的存活率**：刷新 240/242，SPA 往返 142/164。
- 下界和可比较口径的差距在 A+B+C 里很小（role+name 刷新 99.7% vs 99.96%），在后台组很大（82.2% vs 100%），原因是后台 demo 的数据每次加载不同（8.13）。

**主序列（排序是推测，依据是下面逐项的实测数字；先看稳定，再看覆盖）：**

1. **role + 可访问名称（`getByRole(role, {name, exact: true})`）。**
   - 覆盖：页面内唯一 67.9%（5,679/8,361）；A+B+C 66.7%，后台组 79.9%（实测）。
   - 稳定：刷新可比较口径 99.96%（5,549/5,551，失败站 2/108），下界 97.7%（5,549/5,679）；SPA 往返可比较口径 98.94%（2,811/2,841），下界 94.4%（2,811/2,977）。SPA 往返失败的 4 个 0 命中和 **26 个命中了别的元素**全部来自 B-tailwindcss-prod-2（该站 76/106）：首页聊天演示动画在两次采集时处在不同步骤，同名按钮换了位置（实测）。构建实验 115/115 组 ariaSnapshot 相同；升级实验 antd 17/17、MUI 15/15、Element UI→Plus 13/17（实测）。
   - 风险：名称有 80% 来自元素文字、16.2% 来自 aria-label（6.1）。文案、语言、动态数据、图标字体字符都会改名称；动态内容（轮播、聊天状态）会让同名元素换位置，这时 getByRole 会**静默命中别的元素**（推测，依据上面的失败实例）。
2. **非自动 id（`#id`，1.4 的规则判断不是自动生成的 id）。**
   - 覆盖：唯一的 2.8%（237/8,361，40/108 站），后台组 1.5%（实测）。
   - 稳定：刷新 236/236（下界 99.6%），SPA 往返 46/46（下界 100%）（实测）；第 1 版规则下曾各有 2 个失败，都是 ADM-filament 被误判为非自动 id 的随机 id，规则修正后归入自动 id（1.7）；构建实验里写死在源码中的 id 0 变化，升级实验 id 3/3（实测）。
   - 风险：「非自动」是启发式规则推断的，漏判的随机 id 会混进来（1.8 第 6 条）；用之前在两次加载里比对一下 id 是否相同（推测）。下界最高，但覆盖只有几个百分点，所以排在 role+name 后面。
3. **文字（`getByText` 精确匹配）和链接 href（`a[href="…"]`）。**
   - 覆盖：文字在交互元素中唯一 58.1%（4,861/8,361）；链接有 href 的 99.8%，href 唯一 51.9%（2,883/5,556，分母 = 带 href 的元素）（实测）。
   - 稳定：文字、href 是对齐键，线上只能看下界：文字刷新 97.5%（4,741/4,861）、SPA 往返 95.2%；href 刷新 96.3%（2,777/2,883）、SPA 往返 92.1%；后台组文字 78.8% / 69.4%，href 62.9% / 51.5%（实测）。升级实验 getByText 所有版本对 17/17（实测）；href 实验没有专门测。
   - 风险：多语言、A/B 文案、动态数据会让文字失效，路由改版会让 href 失效（推测）。role+name 的名称多数就是文字，所以这一项和第 1 项的失效原因大半重合。
4. **组件库前缀类（`ant-menu-item`、`MuiButton-root`、`el-button`）。**
   - 覆盖：17% 的可见交互元素带组件库 / 第三方前缀类，只用这些 token 组成的选择器能唯一定位的只有 2.8%（235/8,361，51/108 站）；后台组分别为 67.8%、9.4%（75/800）。大量元素共用同一组组件类，通常要和文字或位置组合（实测）。
   - 稳定：只取组件库前缀 token 的组合，刷新 221/221（下界 94%），SPA 往返 138/138（下界 95.8%）；后台组 71/71、53/53（实测）。升级：antd 17/17；MUI 5→6、6→7 17/17，7→9 10/17，失效全部是 v9 删掉的颜色 / 尺寸变体类；Element UI→Plus 13/17，2 个是基础类整族改名（`el-submenu` → `el-sub-menu`），2 个是变体类 `el-button--default` 被删（实测，n=17 个目标，5.3）。
   - 用法：只用 `-root` / 基础组件类，不用 `-containedPrimary`、`--default`、`-selected` 这类变体或状态类；跨大版本前查一下库的迁移说明里有没有改类名（推测）。
   - 附：把元素的全部非哈希 class token 都写进选择器（组件库类、原子类、语义类不加区分），覆盖 9.8%（823/8,361），刷新 809/809（下界 98.3%），SPA 往返 411/413（下界 97.6%；失败 B-styled-components-official 1、B-tailwindcss-prod-2 1：前者是被误判为语义类的 styled-components 生成名变了，后者是演示动画状态不同）（实测）。它覆盖更多，但混进了原子类和站点自己的类，重构样式时更容易变（推测）。
5. **结构路径（XPath / nth-child）。** 覆盖：总能写出来。稳定：刷新 99.43%（8,163/8,210，**17 个命中了别的元素**），下界 97.6%；SPA 往返 99.11%（33 个误命中），下界 95.7%；升级时 portal 弹层 15/17（实测）。失效时常常是「命中别的元素」而不是报错，只适合作最后的兜底（推测）。

**附：data-testid（以及 data-test / data-cy / data-qa）——能改前端代码就加，并优先使用。** 它不在上面的主序列里，因为线上几乎没有：只有 0.8%（63/8,361，7/108 站）的可见交互元素带，后台组 0（实测），对第三方页面用不上。有的话刷新 29/29（下界 96.7%，n=30，样本小），SPA 往返的 44 站里没有一个 run1 唯一的 testid 定位器，测不出来；构建实验里写死在源码中的 testid 0 变化，升级实验没测（库本身不生成）（实测）。它不随文案、语言和样式变，是自己能控制的页面上最好的选择（推测）。

**不要用：**

6. **哈希类名。** 刷新时元素带哈希 token 的 class 组合 240/242 存活（失败 B-jss-prod-1 2，JSS 计数类随加载状态变）；SPA 往返只有 86.59%（142/164，失败 C-antd-official 16、C-angular-material-prod-1 3、B-styled-components-official 2、A-react-prod-1 1：antd、styled-components 的类里嵌着 React useId，Angular 动画命名空间类 `ng-tns-c…-<序号>` 和 JSS 计数类 `jss<序号>` 跳号）（实测）。构建和升级会整体换掉：styled-components 前插 52/52、CSS Modules 自身样式改动 14/28、MUI 5→6 / 5→7 / 5→9 / 6→9 / 7→9 为 0/17（6→7 为 16/17）、antd 5→6 12/17，并有误命中（实测）。今天录的脚本，下次发版就可能坏（推测）。
7. **自动 id 以及引用它的 aria-controls / aria-labelledby、antd `data-menu-id`。** 刷新 `#id` 存活 58.56%（219/374），SPA 往返 11.64%（27/232）；实验中前插组件、卸载重挂全部变化（实测）。
8. **AI 快照 ref 只在本次快照内有效。** 刷新后 ref 相同 95.83%，但 SPA 往返后 13.38%、同会话往返后 24.75%（实测）。agent 每次操作前应重新取快照，跨步骤保存的应是 role+name，不是 ref（推测）。

**后台系统的特别建议（推测，依据 6.2、8.13 和 5.3 节的实测）：**
- **界面框架（菜单、按钮、表单控件）用 role+name。** 后台组 role+name 唯一 79.9%，高于 A+B+C 的 66.7%；文字和 href 都没变的元素上，刷新、SPA 往返存活 525/525、327/327；只看骨架（导航栏、侧栏），连下界也是 100%、100%（实测，4.3）。
- **随数据变的元素（表格行、订单、统计卡片）不要用 role+name 或文字。** 后台组刷新时有 114 个 role+name 定位器所在的元素文字变了、对不上（ADM-react-admin 101、ADM-ant-design-pro 9、ADM-vue-element-admin 2、ADM-vue-admin-template 2），把它们算作失败，存活率下界只有刷新 82.2%（525/639）、SPA 往返 74.3%（327/440）（实测）。这类元素按稳定的业务键（订单号、用户名）或「表头 + 筛选」定位，不要按行号或单元格文字（8.13）。
- **Element UI 系后台**（vue-element-admin、vue-admin-template）的图标字体字符会进入可访问名称（这两站 10/41、3/15，实测）：名称匹配应去掉私有区字符或用非 exact 匹配（依据实验 3 Element 13/17）。
- **假按钮**集中在少数模板：ADM-ant-design-pro（24/91）、ADM-vue-element-admin（16/68），`getByRole` 找不到，只能退回文字或组件类；其余 8 站假按钮只有 3.3%（实测）。
- **自动 id**（Element UI `dropdown-menu-<随机数>`、antd `rc-menu-uuid-<随机数>`、Filament `global-search-<随机串>`）刷新即变（实测，4.4）。
- **组件库前缀类**是后台页面 class 的主体（站点中位数 62.4%），刷新和 SPA 往返 71/71、53/53 存活，但只用它能唯一定位的只有 9.4%，只适合和文字或 role 一起用；升级 Element UI→Plus 这类大版本时要按迁移说明改类名（实测，5.3）。

---

## 8. 意外发现与和常见说法的矛盾

1. **「哈希类名每次加载都变」不成立；它们随构建、版本和组件重新渲染变。** 线上刷新 class token 只变 5/41,604（实测，n=108 站），实验中同版本重载 17/17；但 SPA 往返后，带哈希 token 的 class 组合只有 86.59% 还能唯一命中同一元素（实测，n=44 站，有失败的站 4/20，都是类里带计数器或 useId 的），构建改动和大版本升级会整体换掉（5.1、5.3，实测）。所以「刷新几次都能跑」不能证明哈希类选择器可靠。
2. **自动 id 多数站刷新时并不变，真正的风险是 SPA 跳转和组件重挂。** 刷新时自动 id 变化的站只有 9/39，站点中位数 0%，156/375 中的 106 个变化来自 2 个 react-aria 站；SPA 往返后变化的站 17/21，站点中位数 100%（实测）。只在刷新时验证过的 id 选择器，到了多步流程里会坏（推测）。
3. **SSR 的 React 页面，同一个元素的 useId 在首屏和 SPA 回来后格式不同**（`_R_…_` → `_r_…_`，52 个 id / 7 站），而且 antd 6 的 `css-var-*`、styled-components 的 `sc-_R_…_-a` 这类 **class 名里也嵌着 useId**（实测，各 1 站）。看起来是「类名」，其实和自动 id 一样不稳。第 1 版分类器把 `sc-_R_…_-a` 判成了语义类，第 1 轮核查后才加规则归入哈希类；同元素上的生成名 `jbdkOe` 至今仍被判为语义类（残留误分，1.8 第 6 条）。
4. **很多「随机 id」不是框架 useId，而是库自己的随机前缀，刷新即变**：react-aria SSR 的 `react-aria<随机数>-`、Mantine `mantine-<随机串>`、Element UI `dropdown-menu-<随机 4 位>`、Angular `ng-tab-a<随机数>-0`、Lit `uid_<随机串>`、antd 4/5 与 refine 的 `rc-menu-uuid-<随机数>`、Filament `global-search-<20 位随机串>`（实测，见 4.4 实例）。其中 Filament、Lit 的格式起初没有被自动 id 规则识别，被算成了非自动 id，造成「非自动 id 刷新也会变」的假象；第 1 轮核查后加了「随机段」「同模板族」两条启发式规则才归入自动 id（1.4、1.7）。按名单列格式的规则总会漏掉新库，「看 id 长得像不像随机」只能靠启发式，本身就可能漏（推测）。
5. **aria-* 的变化几乎全部是引用 id 的属性。** 刷新时 aria-* 有变化的元素 80/1,951；按属性族，引用 id 的属性 77/335 个元素对变化，aria-label 0/1,250，aria 状态属性 3/845（实测）。「aria 属性稳定」对 aria-label 成立，对 aria-controls/labelledby 不成立。
6. **data-testid 在真实站点里几乎为 0，后台模板也是 0。** 63/8,361，7/108 站；后台组 0/800（实测）。「优先用 data-testid」对自己能改的代码成立，对第三方页面基本无用。
7. **交互元素上的自动 id 比非自动 id 多**：383/8,361 vs 245/8,361（实测）。「有 id 就用 id」在现代组件库页面上多半会选到自动 id。
8. **AI 快照 ref 刷新后大多相同，只是因为节点顺序没变**：ref 按出现顺序编号，B-tailwindcss-prod-2 前部多了 2 个轮播节点，ref 一致率就降到 0.08；SPA 往返后合计只剩 13.38%，而节点按 role|name|url 仍能对齐 98.33%（实测）。
9. **中位数和合计可以讲出相反的故事。** 自动 id 占比中位数（合计）为 14.3%（47.8%）（实测）；原子类占比中位数 1.8%、合计 60.3%（实测）。只报一个平均数会误导。
10. **showcase 列表和 GitHub 仓库主页都不可靠。** 生产站中 22/60 运行时检测不到预期技术：来自官方或社区 showcase / 清单的 14/28，来自 GitHub 搜索的 8/32（例如 video.vice.com 是 WordPress + Preact，fashop.cn 是 Vue 2 而非 antd）（检测结果为实测）。其中 vanilla-extract、Reka UI 各 2 项可能是检测器测不到，不是站点没用（1.6）；其余多为改版（推测）。showcase 的不一致比例反而更高，说明「官方 showcase 上的站现在还用这个技术」不能默认成立。
11. **tanstack.com 用 React 的 API 写，但运行时不是 react-dom。** 页面上没有任何 fiber，DevTools hook 0 次 inject；它用的是 `@tanstack/redact`（npm 0.3.1，「An alternative runtime for React apps」）（实测，`logs/measure-qa.md`）。按 fiber 检测「是不是 React 站」会漏掉这类站；其他站是否也用 Redact，现有数据判断不了。
12. **后台模板对 `getByRole` 并不比其他站差，假按钮多是两个模板拉高的。** 后台组假按钮 7.6%（61/800），A+B+C 3.1%（236/7,561）；但其中 40/61 来自 ADM-ant-design-pro（24/91）、ADM-vue-element-admin（16/68），其余 8 站合计 3.3%（21/641），和 A+B+C 相当。role+name 唯一后台组 79.9%，反而高于 A+B+C 的 66.7%（实测，n=10 / 98 站）。后台自动化真正的难点不在 role，而在随数据变化的文字（8.13）和少数用 div 做按钮的模板（推测）。
13. **后台 demo 的数据每次加载都可能不同。** ADM-react-admin 刷新后可见交互元素按「标签 | 文字 | href」只对齐上 22/123，ariaSnapshot 行级编辑数 / 两边总行数为 874/1,194（实测）。这让后台组 role+name 定位器的刷新存活率下界只有 82.2%，而能对齐上的元素是 525/525（第 7 节）。真实后台的列表、订单、统计数字同样随数据变化：按行文字、序号或「第 n 行」定位表格行，在数据变了之后会选错行，应按稳定的业务键（订单号、用户名）或表头 + 筛选来定位（推测）。
14. **class 的四类占比很依赖分类口径。** 只把 8 个文档站上的 Prism 代码高亮类（10,518 个实例）从组件库类改算成语义类，语义类站点中位数就从 10.3% 变成 25.5%，合计从 14.4% 变成 18.6%（实测，3.1）。「某某站点有百分之几的 class 是语义类」这类数字，没有写明分类规则和核查精度时不能直接比较（推测）。

---

## 附录 A：样本清单

| site_id | URL | 组 | 预期技术 | 角色 | 抽样 | 候选池 | 运行时检测（tech_detected） | run3 | 元素数 | 可见交互元素 | pre_steps |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A-angular-core-official | https://angular.dev/ | A | @angular/core | official | official |  | angular;angular-material;icons:material | ok | 381 | 61 |  |
| A-angular-core-prod-1 | https://ttp.cbp.dhs.gov | A | @angular/core | production | seeded-random(seed=20261211,key=@angular/core,draw=2) | 70 | angular;jquery;bootstrap;icons:fontawesome | no_nav_link | 1307 | 45 |  |
| A-angular-core-prod-2 | https://developer.db.com | A | @angular/core | production | seeded-random(seed=20261211,key=@angular/core,draw=4) | 70 | angular;tailwind;angular-material;icons:material | no_nav_link | 853 | 77 |  |
| A-astro-official | https://astro.build/ | A | astro | official | official |  | web-components;astro;generator:astro;tailwind | not_spa | 1160 | 98 |  |
| A-astro-prod-1 | https://www.porsche.com | A | astro | production | seeded-random(seed=20261211,key=astro,draw=1) | 30 | vue3;lit;web-components;stencil;astro;nextjs;generator:astro;css-modules | nav_click_failed | 1105 | 104 |  |
| A-astro-prod-2 | https://developers.cloudflare.com | A | astro | production | seeded-random(seed=20261211,key=astro,draw=2) | 30 | astro;generator:astro;tailwind | not_spa | 1648 | 227 |  |
| A-jquery-official | https://jquery.com | A | jquery | official | official |  | jquery;generator:wordpress | not_spa | 308 | 56 |  |
| A-jquery-prod-1 | https://minhaj-313.github.io/minhajfoods.github.io | A | jquery | production | seeded-random(seed=20261211,key=jquery,draw=3) | 39 | bootstrap;icons:fontawesome;icons:bootstrap-icons | not_spa | 323 | 25 |  |
| A-jquery-prod-2 | https://pacman-e281c.firebaseapp.com | A | jquery | production | seeded-random(seed=20261211,key=jquery,draw=4) | 39 | jquery | no_nav_link | 89 | 4 |  |
| A-lit-official | https://lit.dev/ | A | lit | official | official |  | lit;web-components | not_spa | 768 | 67 |  |
| A-lit-prod-1 | https://www.grampsweb.org | A | lit | production | seeded-random(seed=20261211,key=lit,draw=3) | 15 | svelte;web-components;astro;generator:astro | not_spa | 166 | 26 |  |
| A-lit-prod-2 | https://developer.mozilla.org | A | lit | production | seeded-random(seed=20261211,key=lit,draw=4) | 15 | lit;web-components | not_spa | 648 | 86 |  |
| A-next-official | https://nextjs.org | A | next | official | official |  | react;nextjs;tailwind;radix-primitives;react-aria;shadcn/ui | ok | 502 | 70 |  |
| A-next-prod-1 | https://jobs.netflix.com | A | next | production | seeded-random(seed=20261211,key=next,draw=1) | 24 | react;nextjs;css-modules | no_nav_link | 672 | 17 |  |
| A-next-prod-2 | https://www.magicleap.com | A | next | production | seeded-random(seed=20261211,key=next,draw=2) | 24 | jquery | nav_click_failed | 429 | 42 |  |
| A-preact-official | https://preactjs.com | A | preact | official | official |  | preact;css-modules | ok | 817 | 38 |  |
| A-preact-prod-1 | https://www.bluehive.com | A | preact | production | seeded-random(seed=20261211,key=preact,draw=1) | 59 | react;nextjs;tailwind;icons:lucide | ok | 3402 | 546 |  |
| A-preact-prod-2 | https://next.smashingmagazine.com | A | preact | production | seeded-random(seed=20261211,key=preact,draw=2) | 59 | （无） | not_spa | 730 | 204 |  |
| A-react-official | https://react.dev | A | react | official | official |  | react;nextjs;tailwind | ok | 1278 | 131 |  |
| A-react-prod-1 | https://binari.dev | A | react | production | seeded-random(seed=20261211,key=react,draw=1) | 31 | react;jss;mui;icons:fontawesome | ok | 83 | 11 |  |
| A-react-prod-2 | https://www.glidesrc.com | A | react | production | seeded-random(seed=20261211,key=react,draw=3) | 31 | astro | not_spa | 1190 | 94 |  |
| A-solid-js-official | https://www.solidjs.com/ | A | solid-js | official | official |  | solid;css-modules;kobalte | ok | 831 | 99 |  |
| A-solid-js-prod-1 | https://play.krestianstvo.org | A | solid-js | production | seeded-random(seed=20261211,key=solid-js,draw=1) | 56 | solid;tailwind;unocss;css-modules | ok | 185 | 56 |  |
| A-solid-js-prod-2 | https://coinfactory.dk | A | solid-js | production | seeded-random(seed=20261211,key=solid-js,draw=3) | 56 | solid | no_nav_link | 105 | 16 |  |
| A-svelte-official | https://svelte.dev/ | A | svelte | official | official |  | svelte;sveltekit | ok | 250 | 127 |  |
| A-svelte-prod-1 | https://immich.app | A | svelte | production | seeded-random(seed=20261211,key=svelte,draw=1) | 20 | svelte;sveltekit;tailwind | ok | 234 | 48 |  |
| A-svelte-prod-2 | https://freehire.me | A | svelte | production | seeded-random(seed=20261211,key=svelte,draw=2) | 20 | svelte;sveltekit;tailwind;icons:lucide | ok | 478 | 130 |  |
| A-tanstack-react-start-official | https://tanstack.com/start/latest | A | @tanstack/react-start | official | official |  | tanstack-router;tailwind;base-ui | ok | 897 | 104 |  |
| A-tanstack-react-start-prod-1 | https://userjot.com | A | @tanstack/react-start | production | seeded-random(seed=20261211,key=@tanstack/react-start,draw=3) | 23 | react;tanstack-router;tailwind | ok | 2239 | 120 |  |
| A-tanstack-react-start-prod-2 | https://ventraip.com.au/website-builder | A | @tanstack/react-start | production | seeded-random(seed=20261211,key=@tanstack/react-start,draw=5) | 23 | react;web-components;nextjs;styled-jsx;icons:tabler | nav_click_failed | 869 | 86 |  |
| A-vue-official | https://vuejs.org | A | vue | official | official |  | vue3;generator:vitepress | no_nav_link | 548 | 95 |  |
| A-vue-prod-1 | https://video.vice.com | A | vue | production | seeded-random(seed=20261211,key=vue,draw=1) | 139 | preact;generator:wordpress | not_spa | 198 | 30 |  |
| A-vue-prod-2 | https://esa.io | A | vue | production | seeded-random(seed=20261211,key=vue,draw=3) | 139 | jquery;bootstrap;icons:fontawesome | not_spa | 803 | 71 |  |
| B-bootstrap-official | https://getbootstrap.com | B | bootstrap | official | official |  | astro;generator:astro;bootstrap;icons:bootstrap-icons | not_spa | 241 | 45 |  |
| B-bootstrap-prod-1 | https://www.washington.edu | B | bootstrap | production | seeded-random(seed=20261211,key=bootstrap,draw=1) | 70 | jquery;bootstrap | not_spa | 1090 | 61 |  |
| B-bootstrap-prod-2 | https://blocsapp.com | B | bootstrap | production | seeded-random(seed=20261211,key=bootstrap,draw=5) | 70 | bootstrap | not_spa | 129 | 40 |  |
| B-emotion-react-official | https://emotion.sh | B | @emotion/react | official | official |  | react;nextjs;emotion;bootstrap | not_spa | 569 | 67 |  |
| B-emotion-react-prod-1 | https://render.com | B | @emotion/react | production | seeded-random(seed=20261211,key=@emotion/react,draw=1) | 24 | react;nextjs;tailwind | ok | 1741 | 95 |  |
| B-emotion-react-prod-2 | https://www.rookout.com | B | @emotion/react | production | seeded-random(seed=20261211,key=@emotion/react,draw=3) | 24 | vue2;nuxt | not_spa | 1510 | 108 |  |
| B-goober-official | https://goober.rocks | B | goober | official | official |  | preact;goober | no_nav_link | 441 | 67 |  |
| B-goober-prod-1 | https://www.mit.edu/~puzzle | B | goober | production | seeded-random(seed=20261211,key=goober,draw=1) | 7 | preact;goober | not_spa | 156 | 19 |  |
| B-goober-prod-2 | https://cicumikuji.codeful.dev | B | goober | production | seeded-random(seed=20261211,key=goober,draw=2) | 7 | preact;goober | no_nav_link | 17 | 5 |  |
| B-jss-official | https://cssinjs.org | B | jss | official | official |  | jss | ok | 377 | 70 |  |
| B-jss-prod-1 | https://urbanheat.app | B | jss | production | seeded-random(seed=20261211,key=jss,draw=6) | 40 | react;jss;mantine | no_nav_link | 74 | 11 |  |
| B-jss-prod-2 | https://deepintr.js.org | B | jss | production | seeded-random(seed=20261211,key=jss,draw=9) | 40 | react;gatsby;generator:gatsby;jss;icons:fontawesome | ok | 221 | 29 |  |
| B-less-official | https://lesscss.org | B | less | official | official |  | jquery;bootstrap;icons:glyphicon | not_spa | 586 | 63 |  |
| B-less-prod-1 | https://gethue.com | B | less | production | seeded-random(seed=20261211,key=less,draw=5) | 28 | jquery;generator:hugo;bootstrap | not_spa | 196 | 39 |  |
| B-less-prod-2 | https://www.elastic.co/products/kibana | B | less | production | seeded-random(seed=20261211,key=less,draw=6) | 28 | react;nextjs;css-modules;emotion;styled-jsx;bootstrap;radix-primitives | not_spa | 1269 | 110 |  |
| B-sass-official | https://sass-lang.com | B | sass | official | official |  | preact | not_spa | 123 | 23 |  |
| B-sass-prod-1 | https://bemuse.ninja | B | sass | production | seeded-random(seed=20261211,key=sass,draw=4) | 14 | react;emotion | no_nav_link | 62 | 9 |  |
| B-sass-prod-2 | https://moosync.app | B | sass | production | seeded-random(seed=20261211,key=sass,draw=5) | 14 | （无） | not_spa | 139 | 27 |  |
| B-styled-components-official | https://styled-components.com | B | styled-components | official | official |  | react;nextjs;styled-components | ok | 1220 | 43 |  |
| B-styled-components-prod-1 | https://www.firstnews.co.uk | B | styled-components | production | seeded-random(seed=20261211,key=styled-components,draw=2) | 28 | jquery;generator:wordpress;goober | nav_click_failed | 2304 | 93 |  |
| B-styled-components-prod-2 | https://www.northropgrumman.com | B | styled-components | production | seeded-random(seed=20261211,key=styled-components,draw=3) | 28 | react;nextjs;styled-components | not_spa | 478 | 90 |  |
| B-styled-jsx-official | https://github.com/vercel/styled-jsx | B | styled-jsx | official | official |  | react;web-components;hotwire/stimulus;css-modules;icons:octicons | not_spa | 4241 | 382 |  |
| B-styled-jsx-prod-1 | https://legacy.youchu.io | B | styled-jsx | production | seeded-random(seed=20261211,key=styled-jsx,draw=1) | 20 | react;styled-components;emotion;mui | ok | 168 | 9 |  |
| B-styled-jsx-prod-2 | https://jessereo.com | B | styled-jsx | production | seeded-random(seed=20261211,key=styled-jsx,draw=2) | 20 | react;nextjs;css-modules;styled-components | nav_click_failed | 122 | 16 |  |
| B-stylus-official | https://stylus-lang.com | B | stylus | official | official |  | vue3;unocss | ok | 157 | 17 |  |
| B-stylus-prod-1 | https://iamreetesh.com/lextrix | B | stylus | production | seeded-random(seed=20261211,key=stylus,draw=11) | 19 | react;nextjs;tailwind;icons:lucide | ok | 318 | 62 |  |
| B-stylus-prod-2 | https://ambianic.ai | B | stylus | production | seeded-random(seed=20261211,key=stylus,draw=12) | 19 | jquery;bootstrap;icons:fontawesome | not_spa | 102 | 22 |  |
| B-tailwindcss-official | https://tailwindcss.com | B | tailwindcss | official | official |  | react;nextjs;tailwind;headlessui | ok | 1830 | 87 |  |
| B-tailwindcss-prod-1 | https://v0.app | B | tailwindcss | production | seeded-random(seed=20261211,key=tailwindcss,draw=2) | 46 | react;nextjs;tailwind;css-modules;radix-primitives;shadcn/ui | not_spa | 2042 | 116 |  |
| B-tailwindcss-prod-2 | https://www.tryprofound.com | B | tailwindcss | production | seeded-random(seed=20261211,key=tailwindcss,draw=4) | 46 | react;web-components;nextjs;tailwind;css-modules;radix-primitives | ok | 2469 | 127 |  |
| B-vanilla-extract-css-official | https://vanilla-extract.style | B | @vanilla-extract/css | official | official |  | web-components;astro | no_nav_link | 979 | 59 |  |
| B-vanilla-extract-css-prod-1 | https://lobehub.com | B | @vanilla-extract/css | production | seeded-random(seed=20261211,key=@vanilla-extract/css,draw=1) | 42 | react;remix/react-router;emotion;icons:lucide;base-ui | ok | 2527 | 213 |  |
| B-vanilla-extract-css-prod-2 | https://apps.psychollama.io | B | @vanilla-extract/css | production | seeded-random(seed=20261211,key=@vanilla-extract/css,draw=3) | 42 | solid | no_nav_link | 80 | 8 |  |
| C-angular-material-official | https://material.angular.dev | C | @angular/material | official | official |  | angular;angular-material;icons:material | ok | 240 | 38 |  |
| C-angular-material-prod-1 | https://currencyexchange.work | C | @angular/material | production | seeded-random(seed=20261211,key=@angular/material,draw=1) | 20 | angular;angular-material;bootstrap | ok | 93 | 10 |  |
| C-angular-material-prod-2 | https://hamidihamza.com/angular-forum | C | @angular/material | production | seeded-random(seed=20261211,key=@angular/material,draw=3) | 20 | angular;angular-material;icons:material | no_nav_link | 3820 | 144 |  |
| C-antd-official | https://ant.design | C | antd | official | official |  | react;emotion;antd-cssinjs;antd | ok | 1048 | 154 |  |
| C-antd-prod-1 | https://www.fashop.cn | C | antd | production | seeded-random(seed=20261211,key=antd,draw=1) | 22 | vue2 | ok | 99 | 9 |  |
| C-antd-prod-2 | https://sqlfather.yupi.icu | C | antd | production | seeded-random(seed=20261211,key=antd,draw=2) | 22 | react;emotion;antd | ok | 247 | 41 |  |
| C-base-ui-react-official | https://base-ui.com | C | @base-ui/react | official | official |  | react;nextjs;tailwind;base-ui | not_spa | 177 | 19 |  |
| C-base-ui-react-prod-1 | https://bm.md | C | @base-ui/react | production | seeded-random(seed=20261211,key=@base-ui/react,draw=5) | 52 | react;tanstack-router;tailwind;icons:lucide;base-ui;react-aria | no_nav_link | 608 | 39 |  |
| C-base-ui-react-prod-2 | https://marcospaulov.vercel.app | C | @base-ui/react | production | seeded-random(seed=20261211,key=@base-ui/react,draw=8) | 52 | react;nextjs;tailwind;icons:lucide;base-ui | no_nav_link | 242 | 25 |  |
| C-headlessui-react-official | https://headlessui.com | C | @headlessui/react;@headlessui/vue | official | official |  | react;nextjs;tailwind;headlessui | no_nav_link | 261 | 20 |  |
| C-headlessui-react-prod-1 | https://shoopa.vercel.app | C | @headlessui/react | production | seeded-random(seed=20261211,key=@headlessui/react,draw=4) | 120 | react;nextjs;tailwind;headlessui | no_nav_link | 162 | 21 |  |
| C-headlessui-react-prod-2 | https://kiwiprice.xyz | C | @headlessui/react | production | seeded-random(seed=20261211,key=@headlessui/react,draw=5) | 120 | react;nextjs;tailwind;icons:bootstrap-icons;headlessui | ok | 732 | 40 |  |
| C-headlessui-vue-prod-1 | https://epicgames-hd21.netlify.app | C | @headlessui/vue | production | seeded-random(seed=20261211,key=@headlessui/vue,draw=5) | 20 | vue3;tailwind;icons:iconify;headlessui | no_nav_link | 838 | 67 |  |
| C-headlessui-vue-prod-2 | https://theheavyshop.vercel.app | C | @headlessui/vue | production | seeded-random(seed=20261211,key=@headlessui/vue,draw=7) | 20 | vue3;nuxt;tailwind;headlessui | no_nav_link | 406 | 63 |  |
| C-kobalte-core-official | https://kobalte.dev | C | @kobalte/core | official | official |  | solid;css-modules;kobalte | ok | 370 | 106 |  |
| C-kobalte-core-prod-1 | https://chat.ruina.team | C | @kobalte/core | production | seeded-random(seed=20261211,key=@kobalte/core,draw=1) | 21 | solid;tailwind;kobalte | no_nav_link | 1165 | 53 |  |
| C-kobalte-core-prod-2 | https://openbot.run | C | @kobalte/core | production | seeded-random(seed=20261211,key=@kobalte/core,draw=10) | 21 | solid;tanstack-router;kobalte | ok | 1707 | 117 |  |
| C-mantine-core-official | https://mantine.dev | C | @mantine/core | official | official |  | react;nextjs;css-modules;emotion;mantine | ok | 2492 | 198 |  |
| C-mantine-core-prod-1 | https://stars.ensemble.moe | C | @mantine/core | production | seeded-random(seed=20261211,key=@mantine/core,draw=3) | 21 | react;nextjs;emotion;icons:tabler;mantine;radix-primitives | ok | 827 | 60 |  |
| C-mantine-core-prod-2 | https://arcada.nicoleta.cc | C | @mantine/core | production | seeded-random(seed=20261211,key=@mantine/core,draw=2) | 21 | react;emotion;mantine | no_nav_link | 109 | 18 |  |
| C-mui-material-official | https://mui.com/material-ui/ | C | @mui/material | official | official |  | react;nextjs;emotion;mui | ok | 1545 | 124 |  |
| C-mui-material-prod-1 | https://www.comet.com/site | C | @mui/material | production | seeded-random(seed=20261211,key=@mui/material,draw=2) | 15 | preact;generator:wordpress | not_spa | 1628 | 101 |  |
| C-mui-material-prod-2 | https://www.codementor.io | C | @mui/material | production | seeded-random(seed=20261211,key=@mui/material,draw=3) | 15 | react;nextjs;styled-components;styled-jsx | not_spa | 707 | 59 |  |
| C-radix-ui-react-dialog-official | https://www.radix-ui.com/primitives | C | @radix-ui/react-dialog | official | official |  | react;nextjs;css-modules;radix-themes;radix-primitives | no_nav_link | 1851 | 98 |  |
| C-radix-ui-react-dialog-prod-1 | https://birobirobiro.dev | C | @radix-ui/react-dialog | production | seeded-random(seed=20261211,key=@radix-ui/react-dialog,draw=1) | 29 | react;nextjs;tailwind;icons:lucide;icons:tabler;radix-primitives;shadcn/ui | no_nav_link | 182 | 20 |  |
| C-radix-ui-react-dialog-prod-2 | https://chanhdai.com | C | @radix-ui/react-dialog | production | seeded-random(seed=20261211,key=@radix-ui/react-dialog,draw=3) | 29 | react;nextjs;tailwind;icons:lucide;base-ui | ok | 3080 | 261 |  |
| C-react-aria-components-official | https://react-aria.adobe.com | C | react-aria-components | official | official |  | react;tailwind;icons:lucide;react-aria | ok | 2465 | 194 |  |
| C-react-aria-components-prod-1 | https://vladyslav005.github.io | C | react-aria-components | production | seeded-random(seed=20261211,key=react-aria-components,draw=10) | 31 | react;tailwind;goober;react-aria | no_nav_link | 159 | 15 |  |
| C-react-aria-components-prod-2 | https://pjborowiecki.com | C | react-aria-components | production | seeded-random(seed=20261211,key=react-aria-components,draw=15) | 31 | react;tanstack-router;tailwind;react-aria | no_nav_link | 970 | 36 |  |
| C-reka-ui-official | https://reka-ui.com | C | reka-ui | official | official |  | vue3;generator:vitepress;tailwind;icons:iconify;reka-ui | ok | 408 | 92 |  |
| C-reka-ui-prod-1 | https://javascriptquiz.com | C | reka-ui | production | seeded-random(seed=20261211,key=reka-ui,draw=2) | 20 | vue3;astro;tailwind | not_spa | 147 | 36 |  |
| C-reka-ui-prod-2 | https://articlebanner.com | C | reka-ui | production | seeded-random(seed=20261211,key=reka-ui,draw=3) | 20 | vue3;icons:lucide | not_spa | 261 | 40 |  |
| ADM-adminlte | https://adminlte.io/themes/v4/ | ADMIN | bootstrap5+vanilla-js(AdminLTE4) | admin | top-stars(rank=2) | 100 | bootstrap;icons:bootstrap-icons;adminlte | not_spa | 726 | 59 |  |
| ADM-ant-design-pro | https://preview.pro.ant.design/ | ADMIN | react+antd(umi/max) | admin | top-stars(rank=5) | 100 | react;emotion;antd-cssinjs;antd | ok | 706 | 91 |  |
| ADM-filament | https://demo.filamentphp.com/login | ADMIN | php+laravel+livewire+alpine+tailwind (framework) | admin | top-stars(rank=8) | 100 | alpine;livewire;tailwind;filament | ok | 897 | 98 | 有 |
| ADM-gentelella | https://preview.colorlib.com/theme/gentelella/production/index.html | ADMIN | vanilla-js+scss+vite (2026 redesign v4) | admin | top-stars(rank=13) | 100 | bootstrap | not_spa | 652 | 81 |  |
| ADM-ngx-admin | https://demo.akveo.com/ngx-admin/themes | ADMIN | angular15+nebular | admin | top-stars(rank=10) | 100 | angular;angular-material;icons:eva;nebular | ok | 900 | 87 | 有 |
| ADM-react-admin | https://marmelab.com/react-admin-demo/ | ADMIN | react+mui (framework) | admin | top-stars(rank=9) | 100 | react;emotion;mui | ok | 1398 | 123 | 有 |
| ADM-refine | https://example.admin.refine.dev/ | ADMIN | react+antd (framework, Finefoods example) | admin | top-stars(rank=6) | 100 | react;emotion;antd-cssinjs;antd | ok | 979 | 62 |  |
| ADM-tabler | https://preview.tabler.io/ | ADMIN | bootstrap5+vanilla-js | admin | top-stars(rank=3) | 100 | bootstrap;tabler | not_spa | 2811 | 115 |  |
| ADM-vue-admin-template | https://panjiachen.github.io/vue-admin-template/ | ADMIN | vue2+element-ui | admin | top-stars(rank=15) | 100 | vue2;element-ui | ok | 126 | 16 | 有 |
| ADM-vue-element-admin | https://panjiachen.github.io/vue-element-admin/ | ADMIN | vue2+element-ui | admin | top-stars(rank=1) | 100 | vue2;element-ui | ok | 714 | 68 | 有 |

## 附录 B：候选池与剔除原因

| 类 | 技术 | 候选来源（据 logs/sites-*.md） | 候选池 | 已检查 | 剔除 | 剔除原因 | 选中 draw |
|---|---|---|---|---|---|---|---|
| A | react | GitHub topic 搜索（homepage） | 31 | 3 | 1 | HTTP 4xx/5xx 1 | 1,3 |
| A | next | nextjs.org/showcase + awesome-nextjs | 24 | 2 | 0 | – | 1,2 |
| A | preact | preactjs.com we-are-using | 59 | 4 | 1 | HTTP 4xx/5xx 1 | 1,2 |
| A | vue | awesome-vue Apps/Websites | 139 | 5 | 2 | 登录墙 1；代理不可达 1 | 1,3 |
| A | jquery | GitHub topic 搜索 | 39 | 4 | 2 | 代理不可达 1；HTTP 4xx/5xx 1 | 3,4 |
| A | @tanstack/react-start | tanstack.com/showcase | 23 | 5 | 3 | 库文档站 1；模板 demo 1；HTTP 4xx/5xx 1 | 3,5 |
| A | solid-js | made-in-solid（社区官方作品集） | 56 | 3 | 1 | HTTP 4xx/5xx 1 | 1,3 |
| A | astro | astro.build/showcase | 30 | 2 | 0 | – | 1,2 |
| A | svelte | svelte.dev 公司 logo（映射到公司首页）+ GitHub 搜索 | 20 | 2 | 0 | – | 1,2 |
| A | lit | lit.dev who is using + GitHub 搜索 | 15 | 4 | 2 | 库文档站 2 | 3,4 |
| A | @angular/core | madewithangular.com（社区） | 70 | 4 | 2 | 登录墙 1；HTTP 4xx/5xx 1 | 2,4 |
| B | tailwindcss | tailwindcss.com/showcase | 46 | 5 | 2 | HTTP 4xx/5xx 1；库文档站 1 | 2,4 |
| B | styled-jsx | nextjs.org/showcase + GitHub topic | 20 | 2 | 0 | – | 1,2 |
| B | sass | GitHub topic 搜索 | 14 | 5 | 3 | 代理不可达 1；近乎空白 1；HTTP 4xx/5xx 1 | 4,5 |
| B | @emotion/react | emotion 文档 In the Wild + README | 24 | 3 | 1 | 代理不可达 1 | 1,3 |
| B | goober | GitHub topic 搜索 | 7 | 2 | 0 | – | 1,2 |
| B | styled-components | styled-components.com/showcase | 28 | 3 | 1 | HTTP 4xx/5xx 1 | 2,3 |
| B | less | GitHub code search（package.json） | 28 | 6 | 4 | 代理不可达 2；库文档站 1；HTTP 4xx/5xx 1 | 5,6 |
| B | bootstrap | expo.getbootstrap.com | 70 | 5 | 3 | 停放/失效页 1；HTTP 4xx/5xx 1；代理不可达 1 | 1,5 |
| B | stylus | GitHub code search（package.json） | 19 | 12 | 10 | 库文档站 4；停放/失效页 2；HTTP 4xx/5xx 2；其他 1；代理不可达 1 | 11,12 |
| B | @vanilla-extract/css | GitHub code search（package.json） | 42 | 3 | 1 | 库文档站 1 | 1,3 |
| B | jss | GitHub code search（package.json） | 40 | 9 | 7 | 代理不可达 5；近乎空白 2 | 6,9 |
| C | @radix-ui/react-dialog | awesome-shadcn-ui | 29 | 3 | 1 | 登录墙 1 | 1,3 |
| C | @base-ui/react | GitHub 搜索 + package.json 依赖 | 52 | 8 | 6 | 库文档站 5；模板 demo 1 | 5,8 |
| C | @mui/material | MUI 官方 showcase | 15 | 3 | 1 | HTTP 4xx/5xx 1 | 2,3 |
| C | @headlessui/react | GitHub 搜索 + package.json 依赖 | 120 | 5 | 3 | HTTP 4xx/5xx 2；近乎空白 1 | 4,5 |
| C | react-aria-components | GitHub 搜索 + package.json 依赖 | 31 | 15 | 13 | 库文档站 7；HTTP 4xx/5xx 2；登录墙 2；代理不可达 1；近乎空白 1 | 10,15 |
| C | @kobalte/core | GitHub 搜索 + package.json 依赖 | 21 | 10 | 8 | HTTP 4xx/5xx 2；库文档站 2；登录墙 1；代理不可达 1；停放/失效页 1；模板 demo 1 | 1,10 |
| C | antd | GitHub topic 搜索 | 22 | 4 | 2 | 代理不可达 1；HTTP 4xx/5xx 1 | 1,2 |
| C | @mantine/core | GitHub topic 搜索 | 21 | 4 | 1 | 停放/失效页 1 | 3,2 |
| C | @headlessui/vue | GitHub topic 搜索 | 20 | 8 | 5 | HTTP 4xx/5xx 2；代理不可达 2；登录墙 1 | 5,7 |
| C | reka-ui | reka-ui.com/showcase | 20 | 4 | 2 | 库文档站 1；代理不可达 1 | 2,3 |
| C | @angular/material | GitHub topic 搜索 | 20 | 4 | 2 | 代理不可达 1；HTTP 4xx/5xx 1 | 1,3 |

## 附录 C：用户候选逐项结果

| 类 | 用户候选 | 月下载 | 结果 | 备注（rankings_all.csv notes 摘录） |
|---|---|---|---|---|
| A | react | 1,180,050,284 | 入选前 10（第 1） | Repo moved facebook/react -> react/react (GitHub redirect); stars are for react/react. |
| A | vue | 116,282,454 | 入选前 10（第 4） |  |
| A | @angular/core | 37,350,107 | 边界组（第 11） | Monorepo angular/angular; downloads for @angular/core only. \| stars are for the whole repo |
| A | svelte | 45,308,379 | 入选前 10（第 9） |  |
| A | preact | 264,656,915 | 入选前 10（第 3） | Downloads inflated by Next/Vite ecosystems (e.g. dependency of many libraries, preact/comp |
| A | solid-js | 55,841,648 | 入选前 10（第 7） |  |
| A | lit | 44,982,475 | 入选前 10（第 10） | Web component library; many dependents (lit-html consumers, Material Web, Shoelace, Ionic- |
| A | jquery | 75,951,070 | 入选前 10（第 5） | Mostly via CDN / vendored copies; npm count reflects build-time installs (legacy plugins,  |
| A | next | 399,669,005 | 入选前 10（第 2） | Repo vercel/next.js. |
| A | nuxt | 15,622,596 | 落选（下载量排名在 10 名外） | Monorepo nuxt/nuxt. \| stars are for the whole repository (monorepo) |
| A | astro | 54,575,557 | 入选前 10（第 8） |  |
| A | @sveltejs/kit | 21,934,507 | 落选（下载量排名在 10 名外） | Monorepo sveltejs/kit. \| stars are for the whole repository (monorepo) |
| A | alpinejs | 4,995,928 | 落选（下载量排名在 10 名外） | Mostly delivered via CDN <script>; npm count understates real usage. \| stars are for the w |
| A | htmx.org | 2,413,256 | 落选（下载量排名在 10 名外） | Mostly delivered via CDN <script>; npm count understates real usage. \| stars are for the w |
| B | tailwindcss | 811,645,879 | 入选前 10（第 1） | Monorepo tailwindlabs/tailwindcss. \| stars are for the whole repository (monorepo) |
| B | sass | 193,065,884 | 入选前 10（第 3） | Repo sass/dart-sass. |
| B | less | 63,574,976 | 入选前 10（第 7） |  |
| B | styled-components | 64,575,216 | 入选前 10（第 6） |  |
| B | @emotion/react | 126,169,223 | 入选前 10（第 4）；最近发布 2024-12-09 | Monorepo emotion-js/emotion; stars for whole repo. \| stars are for the whole repository (m |
| B | bootstrap | 35,599,800 | 入选前 10（第 8） | Mostly delivered via CDN/static files; npm count understates real usage. |
| B | unocss | 3,747,181 | 落选（下载量排名在 10 名外） | stars are for the whole repository (monorepo) |
| B | @vanilla-extract/css | 15,235,162 | 入选前 10（第 10） | Monorepo vanilla-extract-css/vanilla-extract. \| stars are for the whole repository (monore |
| B | @pandacss/dev | 3,844,417 | 落选（下载量排名在 10 名外） | Repo chakra-ui/panda (same org as chakra-ui, separate repo). \| stars are for the whole rep |
| B | styled-jsx | 368,305,947 | 入选前 10（第 2） | Monorepo vercel/styled-jsx (separate from vercel/next.js). Bundled as a hard dependency of |
| C | @mui/material | 64,913,435 | 入选前 10（第 3） | Stars are for whole mui/material-ui monorepo (repo renamed from mui-org/material-ui). @mui |
| C | antd | 23,567,345 | 入选前 10（第 7） |  |
| C | element-plus | 3,873,390 | 落选（下载量排名在 10 名外） |  |
| C | element-ui | 808,205 | 落选（下载量排名在 10 名外）；最近发布 2023-08-24 | Vue 2 library; Element UI is in maintenance/EOL (last publish 2023-08), replaced by elemen |
| C | vuetify | 6,119,084 | 落选（下载量排名在 10 名外） | Single package name across v2/v3/v4 (dist-tags v2-stable/v3-stable); downloads are summed  |
| C | @chakra-ui/react | 10,190,871 | 落选（下载量排名在 10 名外） | Monorepo chakra-ui/chakra-ui; v3 uses @ark-ui/react internally. \| stars are for the whole  |
| C | @radix-ui/react-dialog | 430,717,418 | 入选前 10（第 1） | Representative of shadcn/ui (shadcn/ui is copy-paste on top of Radix primitives). Monorepo |
| C | @headlessui/react | 43,508,699 | 入选前 10（第 4） | Monorepo tailwindlabs/headlessui; stars shared with the Vue port @headlessui/vue. \| stars  |
| C | ant-design-vue | 1,043,915 | 落选（下载量排名在 10 名外）；最近发布 2024-11-11 | Last publish 2024-11 (v4 line). \| stars are for the whole repository (monorepo) |
| C | naive-ui | 958,781 | 落选（下载量排名在 10 名外） |  |
| C | primevue | 4,896,675 | 落选（下载量排名在 10 名外） | Monorepo primefaces/primevue (npm repository field points to the 'nextchapter' build repo) |
| C | primereact | 1,846,690 | 落选（下载量排名在 10 名外） | Repo primefaces/primereact. \| stars are for the whole repository (monorepo) |
| C | quasar | 2,599,666 | 落选（下载量排名在 10 名外） | Monorepo quasarframework/quasar. \| stars are for the whole repository (monorepo) |
| C | react-bootstrap | 7,460,972 | 落选（下载量排名在 10 名外） |  |
| C | @mantine/core | 16,849,123 | 入选前 10（第 8） | Monorepo mantinedev/mantine. \| stars are for the whole repository (monorepo) |
| C | @arco-design/web-react | 446,421 | 落选（下载量排名在 10 名外） | Repo arco-design/arco-design. \| stars are for the whole repository (monorepo) |
| C | tdesign-vue-next | 217,477 | 落选（下载量排名在 10 名外） | Monorepo Tencent/tdesign-vue-next. \| stars are for the whole repository (monorepo) |
| C | vant | 753,761 | 落选（下载量排名在 10 名外） |  |
| C | @heroui/react | 4,813,120 | 落选（下载量排名在 10 名外） | Renamed from @nextui-org/react (deprecated). Downloads here are for new name only; @nextui |
| C | layui | 32,288 | 落选（下载量排名在 10 名外） | Mostly delivered via CDN/static files and local copies; npm count understates real usage. |

## 附录 D：运行时检测与预期技术不一致的站

| site_id | 角色 | 预期技术 | 运行时检测 |
|---|---|---|---|
| A-jquery-prod-1 | production | jquery | bootstrap;icons:fontawesome;icons:bootstrap-icons |
| A-lit-prod-1 | production | lit | svelte;web-components;astro;generator:astro |
| A-next-prod-2 | production | next | jquery |
| A-preact-prod-1 | production | preact | react;nextjs;tailwind;icons:lucide |
| A-preact-prod-2 | production | preact | （无） |
| A-react-prod-2 | production | react | astro |
| A-tanstack-react-start-prod-2 | production | @tanstack/react-start | react;web-components;nextjs;styled-jsx;icons:tabler |
| A-vue-prod-1 | production | vue | preact;generator:wordpress |
| A-vue-prod-2 | production | vue | jquery;bootstrap;icons:fontawesome |
| B-emotion-react-prod-1 | production | @emotion/react | react;nextjs;tailwind |
| B-emotion-react-prod-2 | production | @emotion/react | vue2;nuxt |
| B-styled-components-prod-1 | production | styled-components | jquery;generator:wordpress;goober |
| B-styled-jsx-official | official | styled-jsx | react;web-components;hotwire/stimulus;css-modules;icons:octicons |
| B-styled-jsx-prod-1 | production | styled-jsx | react;styled-components;emotion;mui |
| B-styled-jsx-prod-2 | production | styled-jsx | react;nextjs;css-modules;styled-components |
| B-vanilla-extract-css-official | official | @vanilla-extract/css | web-components;astro |
| B-vanilla-extract-css-prod-1 | production | @vanilla-extract/css | react;remix/react-router;emotion;icons:lucide;base-ui |
| B-vanilla-extract-css-prod-2 | production | @vanilla-extract/css | solid |
| C-antd-prod-1 | production | antd | vue2 |
| C-mui-material-prod-1 | production | @mui/material | preact;generator:wordpress |
| C-mui-material-prod-2 | production | @mui/material | react;nextjs;styled-components;styled-jsx |
| C-radix-ui-react-dialog-prod-2 | production | @radix-ui/react-dialog | react;nextjs;tailwind;icons:lucide;base-ui |
| C-reka-ui-prod-1 | production | reka-ui | vue3;astro;tailwind |
| C-reka-ui-prod-2 | production | reka-ui | vue3;icons:lucide |

---

## 数据溯源

一条命令重建全部表格和本文：`bash scripts/report/run_all.sh`（无网络、无浏览器，约 5 秒；加 `--strict` 时缺数、残留 DRAFT 标记或自查不一致都会以非 0 退出）。步骤：`node scripts/report/extract.mjs` → `python3 -I scripts/report/tables.py` → `python3 -I scripts/report/selfcheck.py` → `python3 -I scripts/report/render.py`。正文里的数字都来自 `results/report_tables/numbers.json`，表格来自同目录的 `<表名>.md`（另有同名 .csv）；第 5 节的实验数字原文引用 `results/experiments.md`。

| 本文位置 | 表 / 数字 | 脚本 | 输入 |
|---|---|---|---|
| 1.1–1.3、附录 A | t2_sample_list，n_*、capture_*、run3_* | tables.py | data/sites.csv、data/sites_dedup_map.csv、results/site_metrics.csv、raw/<站>/status.json、raw/<站>/analysis.json |
| 1.2、附录 B | t2_pools、rejected_* | tables.py（来源类别由报告 agent 按 logs/sites-*.md 手工映射，写在脚本的 POOL_SOURCE 里） | data/candidates/*.order.csv |
| 1.6、附录 D | t2_expect_mismatch、n_expect_* | tables.py（读 scripts/measure/qa.py 的 MAP，不执行） | results/site_metrics.csv |
| 1.7 | t8_classifier_audit、audit_*（含两轮样本交集） | tables.py | results/classifier_audit.csv（第 1 轮）、results/classifier_audit_r2.csv（第 2 轮）；规则修改记录 scripts/measure/README.md §11；修改前的占比 logs/measure-qa.md §7（用 `git show b8b908b:dom-stability-study/results/site_metrics.csv` 复算过） |
| 1.8 第 7 条 | MCP 对照 | scripts/measure/mcp_verify.mjs（试点） | raw/_pilot/_mcp_verify/mcp_verify.json |
| 2、附录 C | t1_rankings、t1b_user_candidates、t1c_excluded（被排除的包及「若计入的名次」）、dl_window_days、excl_*、rank_* | tables.py | data/rankings.csv、data/rankings_all.csv（status 列）、scripts/rankings/candidates.py（用户候选，ast 解析）；边界组理由 CONVENTIONS.md「第1步最终口径」 |
| 2.2 | 下载量偏差 | — | logs/rankings.md 第 6 节（含 CI 重复安装） |
| 1.2 后台组 | admin_csv_*、admin_pool_ranked | tables.py | data/candidates/ADMIN.csv；搜索过程 logs/admin.md |
| 1.6、1.8、8.10 | expect_mismatch_prod_{curated,github}（按候选来源拆） | tables.py | data/candidates/<技术>.order.csv（被抽中那一行的 notes） |
| 1.8 第 13、16 条 | n_gitignored_*、gitignored_sites、n_skel_share_ge80 | tables.py | raw/.gitignore、results/site_metrics.csv（sk_it_visible / pg_it_visible） |
| 3.1 | t3_cls_*（按技术的表带〔站点最小–最大〕）、t3_cls_robustness、t3_hash_subrules、cls_*、clst_*、prism_*、bytech_check、bygroup_check | tables.py | results/site_metrics.csv（pg_/sk_cls_*、tech_*）、raw/<站>/analysis.json（runs.run1.{page,skel}.cls.subrules，含 library:prism）；与测量脚本的 results/by_tech.csv、results/by_group.csv 交叉核对 |
| 3.2 | t3_id_*、id_*、idrule_*、useid_*、t3_react_useid、react_version_hints*、n_react_* | tables.py；extract.mjs | results/site_metrics.csv（pg_/sk_id_*、pg_id_auto_rules、tech_versions）、raw/<站>/analysis.json；放宽的 useId 推断来自 raw/<站>/run1/dom.json.gz → _extract/useid_formats.csv |
| 4.1–4.3 | t4_st12_*、t4_st13_*、st12_*、st13_* | tables.py | results/site_metrics.csv（st12_/st13_* 列，由 scripts/measure 计算） |
| 4.1–4.4 | t4_attr_families_*、t4_id_rules_*、t4_id_transitions、t4_refresh_examples、fam_*、tr_*、trsk_* | extract.mjs → tables.py | raw/<站>/run{1,2,3}/dom.json.gz、ax.json.gz、analysis.json → _extract/attr_changes.csv、id_changes_by_rule.csv、id_transitions.csv、change_examples.csv |
| 1.5、4.5 | t4_snapshot_refs、snap_*、align12_*、ariadiff12_* | tables.py | raw/<站>/analysis.json（stability.*.page_inter、aria_diff / ai_refs、r3_roundtrip_refs）；react-admin 的数据差异直接看 raw/ADM-react-admin/run{1,2}/aria.yml |
| 5 | 实验数字 | — | results/experiments.md（原文引用，节号见正文）；原始数据在 experiments/01-build、02-auto-id、03-upgrade |
| 6 | t6_locatability_*、t6_namesrc_*、t6_admin_sites、loc_*、namesrc_*、pua_pg_*、admin_fake_* | extract.mjs → tables.py | raw/<站>/run1/dom.json.gz、ax.json.gz → _extract/locators_run1.csv |
| 7 | t7_survival_*、sv_*（_frac 可比较口径、_lb / _lbfrac 下界、_unaligned）、svsite_*、svfails_*、svun_* | extract.mjs → tables.py | raw/<站>/run{1,2,3}/dom.json.gz、ax.json.gz → _extract/locator_survival.csv |
| 全文 | 审稿意见的逐条处理 | — | logs/report-revisions.md |
| 数据溯源·自查记录 | t9_selfcheck | selfcheck.py | 见表中「复算方法」列 |

### 自查记录（两轮各随机抽 10 个数字回到原始数据复算）

「数字型引用」指模板里用双花括号引用的、值中含数字的键（去重，不含整张表）。第 1 轮在 2026-12-11 报告定稿时做：用种子 `20261211|selfcheck` 从当时模板的数字型引用里随机抽 10 个。第 2 轮在同日按独立审稿意见修订之后做：换种子 `20261211|selfcheck-r2`，从修订后模板的数字型引用里再抽 10 个。抽中的键固定写在 `scripts/report/selfcheck.py`，两轮的抽取范围和结果见表下注。每个数字都用独立写的代码（不调用 `tables.py`）重新算一遍，数据来源是 `results/site_metrics.csv`、`raw/<站>/analysis.json`、`raw/<站>/status.json`、`data/candidates/*.order.csv`、`extract.mjs` 的输出，或直接读 `raw/<站>/run*/dom.json.gz` 与 `ax.json.gz`（第 2 轮有 6 个是这样，Python 重写了对齐、结构路径、唯一性和 id 规则）；算完再与正文打印的值比较。每次运行 `run_all.sh` 都会把两轮重做一遍，任何一个不一致都会让 `--strict` 失败。

| 轮次 | 数字（numbers.json 键） | 报告位置 | 报告中的值 | 复算值 | 结果 | 复算方法（独立代码，不调用 tables.py） |
|---|---|---|---|---|---|---|
| 第 1 轮 | snap_r1_r2_ref_same_inter_ALL_frac | 4.5 | 7,534/7,778 | 7,534/7,778 | 一致 | analysis.json stability.r1_r2.ai_refs：Σ round(interactive_same_ref_ratio × interactive_matched) / Σ interactive_matched，108 站 |
| 第 1 轮 | snap_r1_r2_aria_diff_ADMIN_pos | 4.5 | 5/10 | 5/10 | 一致 | analysis.json stability.r1_r2.aria_diff.edits > 0 的 ADMIN 站 / 有 aria 快照的 ADMIN 站 |
| 第 1 轮 | clst_bootstrap_n | 3.1 | 15 | 15 | 一致 | site_metrics.csv：tech_framework/meta_framework/styling/ui 含 bootstrap 且 pg_cls_tokens_inst > 0 的站数 |
| 第 1 轮 | st12_pgi_aria_elem_pos | 4.1 | 13/99 | 13/99 | 一致 | site_metrics.csv 列 st12_pgi_aria_elem_change_rate：>0 的站 / 非空的站（不经 analysis.json） |
| 第 1 轮 | cls_pg_inst_semantic_pool_noprism | 3.1、8.14 | 18.6% | 18.6% | 一致 | analysis.json runs.run1.page.cls：(Σ semantic_inst 36,133 + Σ subrules["library:prism"] 10,518) / Σ tokens_inst 251,328 |
| 第 1 轮 | loc_pg_only_class_or_path_ALL_frac | 速览 9、6.1 | 1,841/8,361 | 1,841/8,361 | 一致 | _extract/locators_run1.csv（extract.mjs 输出）scope=pg：Σ only_class_or_path / Σ visible |
| 第 1 轮 | capture_first | 1.1 | 2026-12-11T03:35:34.971Z | 2026-12-11T03:35:34.971Z | 一致 | raw/<站>/status.json 的 started_at 最小值（108 站） |
| 第 1 轮 | idrule_random_family_n | 3.2 | 3 | 3 | 一致 | site_metrics.csv 列 pg_id_auto_rules 中 random-family=<n> 求和 |
| 第 1 轮 | n_rejected_total | 1.2 | 90 | 90 | 一致 | data/candidates/*.order.csv 中 eligible=no 的行数（全部 order 文件） |
| 第 1 轮 | cls_pg_inst_semantic_pool_ADMIN | 1.7 | 7.9% | 7.9% | 一致 | analysis.json runs.run1.page.cls（ADMIN 10 站）：Σ semantic_inst 1,591 / Σ tokens_inst 20,219 |
| 第 2 轮 | loc_pg_named_pua_ADMIN_pool | 6.2 | 6.3% | 6.3% | 一致 | raw/<ADMIN 站>/run1 dom.json.gz（it 且 v 的元素）+ ax.json.gz（inter→nodes 对应）：名称含 U+E000–U+F8FF 的 44 / 有非空名称的 700 |
| 第 2 轮 | sv_st12_pgi_path_ALL_frac | 7（表、第 5 项） | 8,163/8,210 | 8,163/8,210 | 一致 | Python 重写：run1↔run2 可见交互元素按 tag\|文字前 60\|href 对齐，结构路径 = 每级「标签:在父元素子元素中的序号」；run2 中该路径唯一且就是对齐元素的 / 对齐上的（run1 唯一 8,361） |
| 第 2 轮 | n_run3_ok_C | 1.3 | 14 | 14 | 一致 | raw/<C 组站>/status.json 的 run3_status == ok 计数 |
| 第 2 轮 | st12_pgi_class_semantic_token_frac | 4.1 | 0/4,048 | 0/4,048 | 一致 | analysis.json stability.r1_r2.page_inter：Σ round(class_semantic_token_change_rate × class_semantic_token_pairs) / Σ class_semantic_token_pairs（不经 site_metrics.csv） |
| 第 2 轮 | align12_pgi_ADM-ant-design-pro | 1.5 | 73/91 | 73/91 | 一致 | Python 重写对齐：raw/ADM-ant-design-pro/run{1,2} 可见交互元素按 tag\|文字前 60\|href（重复的按文档顺序编号）对齐上的 / run1 可见交互元素 |
| 第 2 轮 | id_auto_medpool_A | 3.2 | 0%（12.3%） | 0%（12.3%） | 一致 | analysis.json runs.run1.page.id（A 组）：auto / elements_with_id 在有 id 的 33 站上取中位数（Σ auto 121 / Σ elements_with_id 983） |
| 第 2 轮 | fam_st12_pgi_aria_idref_sites | 速览 5 | 11/47 | 11/47 | 一致 | Python 重写：对齐上的可见交互元素对中，任一边带 aria-labelledby/describedby/controls/owns/activedescendant/details/errormessage/flowto 的站为分母，其中有值不同或只在一边出现的站为分子 |
| 第 2 轮 | sv_st12_pgi_text_ALL_lbfrac | 7 第 3 项 | 4,741/4,861 | 4,741/4,861 | 一致 | Python 重写：可见交互元素中文字唯一的定位器，run2 中仍唯一且就是对齐元素的 / run1 唯一的（可比较 4,741） |
| 第 2 轮 | loc_pg_only_class_or_path_ADMIN_frac | 6.2 | 121/800 | 121/800 | 一致 | Python 重写（ADMIN 10 站 run1）：可见交互元素中 role+name / testid / 非自动 id / 文字 / href 都不唯一的个数；id 按 README R5 规则的 Python 重写判自动（不含站点级 random-family）。对照：id 全算非自动 120，全算自动 127 |
| 第 2 轮 | pool_min | 1.2 | 7 | 7 | 一致 | data/candidates/*.order.csv 每个文件的行数取最小（goober.order.csv，共 33 个技术） |

抽样（键固定写在 scripts/report/selfcheck.py）：第 1 轮：`random.Random("20261211|selfcheck").sample(...)`，从模板当时的 347 个数字型引用里抽 10 个，10/10 一致；第 2 轮：`random.Random("20261211|selfcheck-r2").sample(...)`，从模板当时的 523 个数字型引用里抽 10 个，10/10 一致。合计 20/20 一致。

局限：（1）第 1 轮的 3 个（`cls_*`、`idrule_*`）和第 2 轮的 2 个（`st12_pgi_class_semantic_token_frac`、`id_auto_medpool_A`）直接用测量脚本的分类结果，复算只能核对「汇总有没有算错」，不能核对分类本身对不对（分类的对错见 1.7 的盲审）。（2）第 2 轮的 `loc_pg_only_class_or_path_ADMIN_frac` 用 Python 重写了 id 规则，但没有重写站点级的 random-family 规则。表中同时给出 id 全算非自动、全算自动两种情况下的值作为对照，可以看出 id 分类对这个数字影响多大。（3）第 1 轮的 `loc_pg_only_class_or_path_ALL_frac` 只核对了从 `extract.mjs` 逐元素输出到正文的汇总；第 2 轮直接读原始 DOM 的 6 个则不依赖 `extract.mjs`。（4）两轮合起来只抽了 20 个，抽不到的数字只能靠 `run_all.sh` 的其他自检（下段）和审稿的抽查。

自检（每次运行都做）：extract.mjs 的对齐结果与 analysis.json 中 scripts/measure 的对齐逐站比对（`_extract/align_check.csv`，当前 456/456 行一致）；tables.py 遇到同名数字被不同值覆盖时报错退出；render.py 遇到模板引用了不存在的数字或表时退出码非 0，并在文中留下「〔缺数：…〕」。
