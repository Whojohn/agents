# 哪些页面属性能当稳定的定位器：线上 108 个页面 + 本地受控实验

日期：2026-12-11。本文件由 `bash scripts/report/run_all.sh` 从 `scripts/report/report_template.md.in` 生成，不要手改 report.md；数字的出处见文末「数据溯源」。

状态：**定稿**。线上测量数据 2026-12-11 采集（提交 b8b908b）；第 1 轮分类器核查后，class / id 分类规则按通用规则修改，全部 108 页用同一份原始数据重算（提交 8552fac）；第 2 轮核查在新抽的样本上完成（提交 a9bde0f）。本文全部数字来自重算后的数据。依赖 class 类别（哈希 / 组件库前缀 / 原子 / 语义）的数字受分类器精度影响，精度见 1.7。

读法：
- 每条结论后面标「实测」或「推测」。实测后面的 n 是这条结论的分母（元素数、定位器数、站点数或实验对象数）。
- 线上数字一般给两个：**站点中位数**（每站先算比例，再取中位数，每站权重相同）和**样本内合计**（全部站点的分子之和 / 分母之和，大页面权重大）。两者差得远时，说明少数站点主导了合计。另给「至少有一个的站点数 / 有分母的站点数」。
- 中位数为 0% 很常见：它只说明一半以上的站点没有这种现象，不说明现象不存在，要同时看合计和站点数。
- 本地实验的分母都很小（单页 26 个元素、17 个交互目标），比例只能说明「会不会变」，不能当作总体估计。

---

## 结论速览

1. **role + 可访问名称（getByRole）是最稳的定位方式。** 刷新后，run1 上唯一的 role+name 定位器有 99.96%（5,549/5,551）仍唯一命中同一元素，有失败的站 2/108；SPA 跳转往返后为 98.94%（2,811/2,841），失败全部来自 1 个站的界面状态变化（实测，n=108 站；往返 n=44 站）。组件库大版本升级实验里，antd 3 个版本对 17/17、MUI 6 个版本对 15/15，Element UI→Element Plus 13/17（实测，n=17 个目标）。
2. **自动生成的 id 不能当定位器。** 刷新后用 `#id` 定位，仍命中同一元素的只有 58.56%（219/374，有失败的站 9/39）；SPA 往返后只剩 11.64%（27/232，17/21 站有失败）（实测）。受控实验里，在前面多渲染一个组件，React 系自动 id 全部平移（useId 4/4、MUI 3/3、Radix 5/5、Headless UI 6/6），卸载再挂载 100% 变（实测，每库 3–6 个 id）。
3. **手写的语义 id 稳定，但很少。** 只有 2.9% 的可见交互元素带语义 id（245/8,361，42/108 站至少有 1 个）；刷新后 `#id` 存活 236/236，SPA 往返后 46/46（实测）。
4. **data-testid 在线上几乎不存在。** 全部可见交互元素里只有 63/8,361（0.8%）带 data-testid/test/cy/qa，分布在 7/108 个站；后台组 0/800（0/10 站）（实测）。有的话刷新后 29/29 存活（实测，n=29，样本小）。
5. **aria-label、role 属性刷新不变；会变的 aria-* 是引用 id 的那几个。** 刷新时 aria-label 0/1,250 变化、role 属性 0/712；aria-controls / aria-labelledby 等引用 id 的属性 22.99%（77/335，11/47 站）变化，SPA 往返后 72.16%（127/176）（实测，n=108 / 44 站）。它们跟着自动 id 一起变。
6. **哈希类名「刷新不变、构建和升级会变」。** 刷新时全部 class token 只变了 5/41,604（1/108 站），含哈希类的 class 组合选择器刷新存活 954/956（实测，n=108 站）。但升级实验里，MUI 含哈希类的 CSS 定位器在 5→6、5→7、5→9、6→9、7→9 全部 0/17，antd 5→6 为 12/17；构建实验里 styled-components 在前面插入一个未渲染的 styled 定义，导航区 52/52 个 class token 全变，26 个旧单类选择器中 11 个改为命中别的元素（实测，n=17 个目标 / 26 个元素）。
7. **组件库前缀类（`ant-*`、`Mui*`、`el-*`）跨大版本能不能用，取决于是否写进了变体/状态类。** antd 4→5、5→6 为 17/17；MUI 7→9 为 10/17（v9 删了 `MuiButton-containedPrimary` 等 10 个变体类）；Element UI→Plus 为 13/17（实测，n=17 个目标）。
8. **AI 快照的 ref 只能在同一份快照里用。** 刷新后对齐节点的 ref 有 95.83% 相同（34,655/36,162，97/108 站完全相同）；SPA 往返后只剩 13.38%（2,566/19,185，站点中位数 13%，完全相同的站 1/44）；同一会话里先快照、跳转再回来、再快照，相同的也只有 24.75%（实测，n=44 站）。
9. **大部分交互元素有可访问名称，但约三成没有语义级的唯一定位。** 86.5% 的可见交互元素有名称（7,236/8,361，站点中位数 95.4%）；role+name 在页面内唯一的占 67.9%（5,679/8,361）；role+name、testid、语义 id 都不唯一的占 31.5%，其中连文字和 href 也不唯一、只能靠 class 组合或结构路径的占 22%（1,841/8,361，93/108 站有这种元素）（实测，n=8,361 个元素 / 108 站）。
10. **后台系统（ADMIN 组 10 个开源模板 demo）：role+name 覆盖更好，假按钮更多，没有 testid。** role+name 唯一 79.9%（639/800），全部样本为 67.9%；假按钮（div/span + `cursor:pointer`）7.6%（61/800，7/10 站），全部样本为 3.6%；testid 0/800；刷新后 role+name 定位器 525/525 存活、SPA 往返后 327/327（实测，n=10 站，样本小）。
11. **class 长什么样取决于技术栈；后台页面以组件库前缀类为主。** 后台组组件库前缀类 token 占全部 class token 实例的站点中位数 62.4%（合计 46.6%），全部样本只有 6.4%（合计 17.2%）（实测，n=10 / 108 站）。全部样本的原子类合计 60.3%，站点中位数却只有 1.8%：32 个站原子类过半（其中 30 个检测到 Tailwind），一半的站不超过 1.8%（实测，n=108 站）。分类器第 2 轮盲审精确率 library 98%、atomic 100%、hash 100%、semantic 70%（各 n=50），语义类的占比应看作上限（1.7、3.1）。
12. **id 本来就少，合计近一半是自动生成的。** 带 id 的元素占全部元素：站点中位数（合计）2.49%（3.9%）；带 id 的元素里自动 id 占 14.3%（47.8%），即典型站点不多、但组件库页面集中出现，组件库组（C）为 50%（83.2%）（实测，n=3,601 个带 id 元素 / 108 站）。
13. **服务端渲染的 React 页面，SPA 跳转回来后 useId 会从服务端格式变成客户端格式。** SPA 往返后自动 id 变化 205/232（变化 / 配对），其中 52 个是 `_R_lblinpf7apflb_` → `_r_8_` 这种格式切换，分布在 7 个站；antd 的 `css-var-_R_…_` 类和 styled-components 的 `sc-_R_…_-a` 类也跟着变（70 个 class token / 2 站）（实测，n=44 站）。
14. **构建本身是确定的，变化来自源码改动。** 9 个样式方案在源码不变时重复构建，产物逐字节一致；改无关组件（只改 Footer 背景色）9 方案 × prod/dev 共 18 格 0 变化；改导航组件自身一个颜色，CSS Modules 默认配置 14/28 个 class token 变，Vue scoped 在 prod 下 13/28 个 `data-v-*` 变（实测，单页 26 个元素）。
15. **建议的定位优先级（推测，依据上面各条实测）：** role+name → 团队自己加的 data-testid → 文字 / 手写 id / href → 组件库前缀类（避开变体、状态类）→ 结构路径；不要用自动 id、引用 id 的 aria-*、哈希类名和 AI 快照 ref 做跨会话定位。理由和逐项数字见第 7 节。

---

## 1. 方法

### 1.1 数据来源与采集时间

| 数据 | 来源 | 时间 |
|---|---|---|
| 技术排名 | npm downloads API（`/downloads/point/last-month`）、npm registry 元数据；GitHub star 用 GitHub 搜索 API，6 个仓库搜不到时用 ungh.cc | 下载窗口 2026-11-10 ~ 2026-12-09（29 天）；抓取 2026-12-11T02:49:57Z – 2026-12-11T03:11:11Z |
| 线上页面 | 每个技术 1 个官网 + 2 个生产站（按种子抽样），另加 10 个后台模板 demo | 采集 2026-12-11T03:35:34.971Z – 2026-12-11T04:11:40.628Z（UTC） |
| 本地受控实验 | `experiments/01-build`（构建）、`02-auto-id`（自动 id）、`03-upgrade`（组件库升级），汇总在 `results/experiments.md` | 2026-12-11 |

- 采集工具：Playwright 1.63.0，Chromium 158.0.8127.88，headless，默认 User-Agent（含 `HeadlessChrome`，按要求不伪装），视口 1440×900。脚本 `scripts/measure/`，口径全文见 `scripts/measure/README.md`。
- 全局随机种子 `20261211`。选站：每个技术的候选清单规范化、去重、按 URL 字典序排序后，用 `random.Random("20261211|<技术>")` 打乱，按顺序检查资格（可达、非登录墙、非验证码、主界面不登录可见、不是官网本身），收满 2 个为止（`scripts/sample_sites.py`）。后台组按 GitHub star 从高到低选（`top-stars`），见 `logs/admin.md`。
- **不按技术栈检测结果筛站**：选中的生产站实际用什么技术，以运行时检测为准，与预期不一致的照实记录（见 1.6）。

### 1.2 样本

- 页面 108 个（输入 109 行，headlessui.com 同时代表 @headlessui/react 与 @headlessui/vue，合并测 1 次：C-headlessui-vue-official→C-headlessui-react-official）。分组：A 框架 33、B CSS 方案 33、C 组件库 32、ADMIN 后台 10；角色：官网 32、生产站 66、后台 10。全部 108 页 status=ok（ok=108）。完整清单见附录 A，候选池与剔除原因见附录 B。
- 候选池大小 7–139，中位数 28；2 个池少于 15 个候选（goober 7、sass 14）。检查过但被剔除的候选共 90 个：库文档站 25、HTTP 4xx/5xx 24、代理不可达 20、登录墙 7、近乎空白 5、停放/失效页 5、模板 demo 3、其他 1。
- 候选来源：14 个技术用官方或社区的 showcase / 作品集，16 个只能用 GitHub 搜索仓库的 homepage 字段兜底，3 个两者混合。
- 后台组：在 GitHub 搜索到 1011 个后台模板仓库，从 star≥2500 的 100 个里人工判断，选 star 最高且有公开 demo 的 10 个（`logs/admin.md`）。有扫码、滑块验证码或必须注册的 demo（如 ruoyi-vue-pro、vue-vben-admin、vue-pure-admin）被排除。5 个 demo 需要预处理才能进到主界面：4 个用 demo 自带的公开账号点「登录」（3 个已预填，react-admin 填页面提示的 demo/demo），ngx-admin 点主题卡片进入 dashboard；没有注册任何账号。
- 页面规模：记录的元素数中位数 628（17–4241）；8 页少于 100 个元素：B-goober-prod-2(17), B-sass-prod-1(62), B-jss-prod-1(74), B-vanilla-extract-css-prod-2(80), A-react-prod-1(83), A-jquery-prod-2(89), C-angular-material-prod-1(93), C-antd-prod-1(99)。23 站有 open shadow root（已穿透统计），29 站有 iframe（不进入统计）。

### 1.3 每站的采集流程

1. **run1**：新浏览器上下文打开首页，等 networkidle（最多 30 s；5 站因持续轮询没等到：A-preact-prod-1, A-solid-js-prod-1, A-svelte-official, ADM-gentelella, C-base-ui-react-prod-1，超时后照常采集）再等 2 s；有 pre_steps 的后台 demo 先执行登录/点击；采集 DOM（所有元素的标签、id、class、全部属性、文本、可见性、计算样式里的 `cursor`）、CDP 可访问性树（`Accessibility.getFullAXTree`）、`page.ariaSnapshot()`、`page.ariaSnapshot({mode:'ai'})`（AI 快照，含 ref）。
2. **run2**：间隔 ≥5 s 后用**新的**浏览器上下文再打开一次，采集同样内容。run1↔run2 = 「刷新」。
3. **run3**：再开一个新上下文，打开首页并先存一份 AI 快照；在「骨架」（导航栏、侧栏）里找一个同源导航链接点击，若 URL 变了而文档没有重新加载（页面上的标记变量还在，即 SPA 路由），再点骨架里指回首页的链接（没有则浏览器后退）回到首页，再采集一次。run1↔run3 = 「SPA 跳转往返」。只有 run3_status=ok 的站进入 r1↔r3：ok 44、not_spa 34、no_nav_link 25、nav_click_failed 5（ok 的站：A 13、B 10、C 14、ADMIN 7）。not_spa 是点链接后整页刷新；no_nav_link 是骨架里没有合格链接（其中 7 站识别不出骨架）；nav_click_failed 是候选链接点击都超时。
4. **骨架区域**：地标（`nav`、`header`、`aside`、对应 role）或类名词（以 menu/nav 开头或结尾、含 sidebar/layout、等于 sider）命中、可见、含交互元素的最外层容器；面积 ≥60% 的外壳容器跳过；都找不到时用 fixed/sticky 顶栏或侧栏兜底（5 站）。7 站识别不出骨架：A-jquery-prod-2, B-goober-prod-2, B-jss-prod-1, B-sass-prod-1, B-vanilla-extract-css-official, B-vanilla-extract-css-prod-2, C-radix-ui-react-dialog-prod-1。

### 1.4 分类规则（摘要；全文与正则见 `scripts/measure/README.md` §5–§6，修改记录见 §11）

下面是第 1 轮核查后修改过的规则（`ANALYSIS_VERSION` 2），本文所有数字都按它计算。

**class token** 按下面的顺序判定，先命中的类别生效；结果与站点上下文有关（库前缀规则只对本站检测到的库生效）：
1. **hash（哈希/生成类）**：CSS Modules 各种构建产物（如 webpack `^[A-Za-z][\w-]*_[\w-]+__([\w-]{5})$`、Vite `^_[A-Za-z][\w-]*_[a-z0-9]{5}_\d+$`）、styled-components `(^|-)sc-([A-Za-z0-9]{5,})(-\d+)?$` 及同元素上的 4–8 位驼峰生成名、emotion / antd cssinjs `^css-(dev-only-do-not-override-)?[a-z0-9]{4,}(-[\w-]+)?$`、JSS `name-0-2-19`、Mantine `^m_[0-9a-f]{7,8}$`、8 位以上 hex 后缀（WordPress `wp-container-…`）、**class 里嵌着 React useId**（`sc-_r_0_-a`、`css-var-_R_…_`）、整个 token 或其中 ≥6 字符的一段「看起来随机」（启发式 `looksRandom`），以及站点内**同形态的短哈希族**（共享数字后缀如 `oh19`/`Tj19`，或计数器如 `c0235`，≥20 / ≥10 个才算）。
2. **library（组件库 / 第三方前缀类）**：本站检测到的库的前缀或词表，如 `ant-`、`Mui`、`el-`、`mantine-`、`mat-mdc-`；Bootstrap 这类无前缀库用组件词表（`btn`、`navbar*`、`card*`、`form-control` 等）；**第三方组件 / 插件 / 小部件前缀表 47 条**（Algolia `DocSearch-*`、Osano、OneTrust、Swiper、ApexCharts、mapboxgl、Filament `fi-*` 等）；图标库 Octicons、Eva；Prism 代码高亮生成的 `token keyword` 这类类（元素级规则）；Nebular 宿主修饰类；检测到 AdminLTE / Tabler 时它们 dist CSS 里的类（减去 Bootstrap 自带的类）。
3. **atomic（原子类）**：Tailwind 语法（变体前缀 `md:`、任意前缀加任意值 `will-change-[transform,opacity]`、修饰 `text-3xl/[1.1]`、命名组 `group/card`、`p-4`、`text-sm` 等）、Bootstrap 栅格与 helper（`col-md-6`、`row`、`container`、`sr-only`，第 1 轮后从 library 移到 atomic）、Bootstrap/Vuetify/Quasar 工具类（`d-flex`、`mb-3`、`ma-2`）、UnoCSS 无横线间距（`p2`，仅 UnoCSS 站）、Panda 语法（仅 Panda 站）。`bg-primary` 这类弱工具类和 `container/hidden/border` 这类歧义词只在检测到原子类框架的站点算 atomic。
4. **semantic（语义/其他）**：其余全部。它是「剩下的」，所以别的类别漏判的 token 都会落进来（见 1.7）。

**id** 命中以下任一规则即为自动 id（auto），否则为语义 id：库前缀 `^radix-`、`^headlessui-`、`^react-aria\d*-`、`^base-ui-`、`^(reka|radix-vue)-`；React useId 三种格式 `:r0:`（18–19.0）、`«r0»`（19.1）、`_r_0_`（19.2+），服务端/水合为大写 `R`，也认嵌在 id 中间的（react-tabs 的 `panel:R3mma6nl6:0`）；`^mui-.*\d`、`^mantine-…`、`^rc[_-].*\d`、`^el-id-\d+-\d+`、Vue 3.5 `v-0`、Angular `^(mat|cdk|mat-mdc)-[\w-]*\d+$`、Solid `cl-<n>`、UUID、12 位以上 hex、**含 4 位以上数字**（`/\d{4,}/`，所以 `year-2024` 会被误判为自动 id，按要求保留）；第 1 轮后新增两条通用规则：某一段 ≥8 个字母数字、含数字且看起来随机（`random-segment`，如 Filament 的 `global-search-1dp1BKZqglHN7KgJQRKQ-input`），同一模板 ≥3 个 id 且可变部分像随机串（`random-family`，如 Lit 的 `uid_lwarhv4mow`）。

**交互元素**：`a[href], button, input:not([type=hidden]), select, textarea, [role=button|link|menuitem|tab|checkbox], [tabindex]:not([tabindex="-1"])`，只统计可见的（包围盒宽高 >0 且 `checkVisibility` 为真）。**假按钮** = 可见的 div/span，自身 `cursor:pointer` 而父元素不是，不在任何标准交互元素内，自身没有交互 role。**testid** = `data-testid|data-test|data-cy|data-qa`。**可访问名称**取 CDP AX 树（查询前临时覆盖 `content-visibility`，否则屏幕外子树没有名称）。

### 1.5 对齐与指标口径

- **对齐**：两次 run 的元素按「标签 | 文本前 60 字 | 解析后的 href」对齐，重复的按文档顺序加序号。只在对齐上的元素对上比较属性；对不上的不进分母。全页可见交互元素刷新时对齐 98.19%（8,210/8,361），SPA 往返 96.57%（4,135/4,282）。后台组刷新时只对齐 84.25%（674/800），对不上的主要来自 ADM-react-admin（22/123）和 ADM-ant-design-pro（73/91），其余 8 站几乎全部对齐（实测）。react-admin 的 demo 每次加载显示的数据不同：run1 首页卡片是 `Monthly Revenue $8,713`、`New Orders 42`，run2 是 `$5,652`、`28`，最新订单的客户名和订单号也不同（实测，`raw/ADM-react-admin/run{1,2}/aria.yml`）；这些数据是 demo 在前端生成的假数据（推测）。文字或数字变了的元素对不上，不进属性比较的分母。
- **因为文本和 href 是对齐键，「文本变化率」「href 变化率」在本方法下测不出来**（对齐上的元素文本必然相同）。凡是文字、href 的线上存活率都只说明「文字没变的元素，文字定位器还能用」，不能和其他方式直接比。
- **变化率**：某属性族在两边任一边出现的元素对中，值不同或只在一边出现的比例。class 另算 token 级：对称差 token 数 / 并集 token 数。
- **定位器存活**（`scripts/report/extract.mjs`，按 DOM 记录离线重算）：在 run1 上为每个可见交互元素生成各类定位器，只保留 run1 上**唯一**命中该元素的；拿到另一次 run 上执行，结果分「唯一命中对齐的同一元素」「0 命中」「命中别的元素」「多命中」。role+name 用 CDP AX 的 role 与名称近似 Playwright `getByRole(role,{name,exact:true})`（只在 role 不是 generic/none 且有名称的交互元素中比较）；class 组合 = 元素全部 class token 的 `.a.b.c`；结构路径 = 从根到元素每一级的「标签 + 在父元素子元素中的序号」（近似 XPath / `:nth-child` 路径）。
- **ariaSnapshot 行级变化** = 两次 `aria.yml` 的 Myers diff 编辑行数 / 两边行数之和。**AI 快照 ref**：快照按行解析为带 ref 的节点，按 `role|name|url` 对齐，统计 ref 相同的比例。

### 1.6 运行时技术检测与预期的差异

选站时的「预期技术」来自候选来源（showcase 等）。运行时检测（框架 fiber/全局对象、库的 DOM 标记、类名前缀等）与预期一致 76 项，不一致 24 项（可判定 100 项；Sass/Less/Stylus 构建后无痕迹，9 项无法判定）。不一致里 22 项是生产站（生产站可判定 60 项）。清单见附录 D。所以第 3 节「按运行时检测技术」的分组比「按选站分组」更能代表该技术。

### 1.7 分类器核查（两轮盲审）

class 分类会直接影响第 3 节和第 6 节的若干数字，所以做了两轮盲审。**两轮的核查员都是独立的 AI agent，不是人类**，彼此独立，也不是写分类器的 agent。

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
- 报告撰写时另外发现两处 id / class 误分：ADM-filament 的 `global-search-<20 位随机串>-input`、A-lit-prod-2 的 `uid_<随机串>` 被判为语义 id，导致「语义 id 刷新会变」的假象；styled-components 基于 useId 的 `sc-_r_0_-a` 被判为 semantic。

**改了什么**（测量 agent 修改，`scripts/measure/README.md` §11 逐条列出修改前后的正则；改的是通用规则，不是只给这 26 个 token 打补丁；`ANALYSIS_VERSION` 1 → 2，108 页用同一份原始数据全量重算）：
- 归 library：第三方组件 / 插件 / 小部件前缀表 47 条；图标库 Octicons、Eva；AdminLTE / Tabler 词表（从它们 dist CSS 的类减去 Bootstrap 的类生成）；Nebular 宿主修饰类；Filament 检测与 `fi-*`；Prism 代码高亮类（元素级，核查样本里没有，按「第三方插件生成的类归 library」一并处理）。
- 归 hash：Mantine 7 位哈希；class 里嵌着 React useId 的（`sc-_r_0_-a` 等）；站点内同形态的短哈希族。
- 归 atomic：任意前缀的 Tailwind 任意值、修饰、命名组和括号外的 variant；Bootstrap 栅格与 helper（从 library 移出）；UnoCSS 无横线间距。
- id：新增 `random-segment`、`random-family` 两条随机 id 规则；useId 冒号格式允许后面跟序号。
- 效果（全页 run1，108 站 token 实例合计，修改前 → 修改后；修改前的数字来自 `logs/measure-qa.md` §7.1，本文用 `git show b8b908b:dom-stability-study/results/site_metrics.csv` 复算一致）：semantic 21.6% → 14.4%，library 11.5% → 17.2%，atomic 59.2% → 60.3%，hash 7.8% → 8%；后台组 library 40.0% → 46.6%、semantic 16.7% → 7.9%；语义 id 1,913 → 1,880 个（实测）。semantic 减少的部分有 58%（10,518 / 18,079）来自 Prism 一条规则（`logs/measure-qa.md` §7.2），对它的处理见 3.1。
- 新规则在第 1 轮的 200 个样本上一致数从 174 升到 196，但这些规则就是对着这 200 行改的，**这个数不能当准确率**；准确率以第 2 轮为准。

**第 2 轮**（规则修改、全量重算之后；种子键 `20261211|audit-round2`；`results/classifier_audit_r2.csv`、`results/classifier_audit_summary_r2.md`、`logs/classifier-audit-r2.md`）：
- 抽样前从总体里剔除了第 1 轮抽到的全部 token 字符串；复核两轮样本的 token 交集为 0、(站点, token) 交集为 0；样本来自 76 个站（实测）。核查员是另一个独立的 AI agent。
- 结果：合计 184/200（92%）；去掉 low 置信度的 19 行后 175/181（96.7%）。hash 50/50、library 49/50、atomic 50/50、semantic 35/50（70%；去掉 low 后 29/35）（实测，各 n=50）。
- semantic 里核查员不同意的 15 个：7 个认为是第三方库类（WordPress 区块 `wp-block-*`、Monaco 编辑器内部类 `overlayWidgets`、Bootstrap 3 `thumbnail` 等），6 个认为是原子类（站点自定义工具类 `padding-top-20`、Primer `fgColor-default`、Tailwind `transform-gpu`、`container-xl` 等），1 个哈希（`lbxbdq7j`），1 个无法判断（字面量 `undefined`）。library 里不同意的 1 个是 gentelella 模板的 `card-options`（low 置信）。
- **怎么用这个结果**：hash、library、atomic 三类精确率 98%–100%，可以直接用；semantic 约三成其实是第三方库类或站点自定义工具类，所以**本文给出的语义类占比都应看作上限**，组件库类、原子类相应被低估（推测，幅度无法从精确率换算）。还没定的边界：WordPress 核心类、Radix Themes 的 `sm:rt-r-px-7`（`scripts/measure/README.md` §11「未改、待定」）。

### 1.8 局限（照实写）

1. **候选池质量不一。** 16 个技术只能用 GitHub 仓库的 homepage 字段兜底，候选偏向开发者工具、个人项目和文档站（推测）；2 个池少于 15 个候选；被剔除的候选里有 25 个是库文档站。showcase 也不可靠：生产站里 22/60 运行时检测不到预期技术（实测）。
2. **代理不可达的站被系统性排除。** 采集环境经代理出网，20 个候选因代理不可达被剔除；只在某些地区可访问的站点因此偏少（推测）。
3. **headless 默认 UA。** 没有伪装 UA，最终样本里没有被拦的站，但资格检查阶段可能已经把会拦 headless 的站筛掉了（推测）。
4. **只测首页。** 每站一个 URL；深层页面、表单页、弹窗打开后的状态都没测。SPA 往返只覆盖 44 站。
5. **后台组是开源模板的公开 demo，不是真实企业后台**；5 个 demo 用公开账号或点击进入；有验证码、扫码的模板被排除，样本偏向登录简单的模板；只有 10 站，分母小。
6. **分类器核查由 AI agent 完成，不是人工**；两轮都只测了精确率，没测召回率，样本也没有按出现次数加权。第 2 轮 semantic 精确率只有 70%，语义类占比是上限（1.7）。Prism 代码高亮类归 library 还是 semantic 是口径选择，两种结果都在 3.1 给出。已知残留误分：B-styled-components-official 上与 `sc-_R_…_-a` 同元素的生成名（`jbdkOe`、`SAYwM`）仍被判为语义类，是全页交互元素在 SPA 往返中「语义类 token 变化」的唯一来源（4.2）。随机 id 规则是启发式，修改后人工筛查过可疑的语义 id，没有发现同类漏网（`logs/measure-qa.md` §7.3），但不能保证没有。
7. **没有把 Playwright MCP 当工具运行。** npm 上的 `@playwright/mcp` 最新版 0.0.87 依赖 playwright-core 1.66 alpha，按约束没有另装；本研究用 Playwright 1.63 的 `page.ariaSnapshot({mode:'ai'})`，它就是 1.63 自带 MCP 服务器 `browser_snapshot` 的实现（同源 API）。试点用 1.63 自带的 MCP 服务器对照了 2 个页面：react.dev 两边快照文本完全相同（442 个 ref 全一致）；element-plus 结构完全相同、979 个节点全对齐，但只有 24% 的 ref 相同，因为 MCP 的 `browser_navigate` 返回时已经取过一次快照，ref 编号受会话历史影响（`raw/_pilot/_mcp_verify/mcp_verify.json`，实测，n=2 页）。
8. **本地实验分母小、版本不统一。** 实验 1 单页 26 个元素，实验 2 每库 3–14 个 id，实验 3 共 17 个交互目标；实验 1、2 用 React 19.3.1（Vite 8.4.2），实验 3 用 React 18.3.1（Vite 5.4.11）；都是自建的小页面，没覆盖 webpack、Next.js、Nuxt、SSR 等工具链。
9. **对齐方法有盲区。** 文本或 href 变了的元素对不上，不进分母，所以其他属性的变化率是「文本没变的元素」上的条件变化率；文本、href 本身的线上变化率测不出来（1.5）。
10. **role+name 是近似。** 用 CDP AX 树的 role 与名称近似 Playwright 的 `getByRole`；两者在个别情况下可能不同（如 `text-transform`、图标字体字符），没有逐一比对（推测）。
11. **线上「重建」「升级」测不出来。** 所有线上采集在同一天约 36 分钟内完成，看不到站点的重新部署和依赖升级；重建、升级的结论只来自本地实验。
12. **不统计的部分**：closed shadow root、iframe 内部；被遮挡或被祖先 overflow 裁掉的元素按可见处理。Sass/Less/Stylus 在页面上无法检测。
13. **含第三方凭据的原始文件没有推送到 git。** 抓取的第三方页面里有对方的 API token（如 Mapbox access token）；`scripts/git_guard.sh` 用 `scripts/secret_scan.py` 扫描 raw/，命中的文件写进 `raw/.gitignore`，只留在本地。指标计算不受影响，但只从 git 仓库无法复现这些站的原始文件。
14. **排名口径**：npm 下载量是 tarball 请求次数，不是站点占有率（见第 2 节）；GitHub 的 repos 接口返回 403，star 改用搜索 API，6 个仓库用第三方镜像 ungh.cc；monorepo 的 star 是整个仓库的。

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

- 排名按 npm 月下载量机械排序（2026-11-10 ~ 2026-12-09），GitHub star 只作参考；第 11 名作为「边界组」也抽样测量，因为边界附近的名次受口径影响大（例如把 @tanstack/react-start 算作元框架后，@angular/core 从第 10 降到第 11）。
- C 类按用户规则把 headless（无样式）库计入，前 10 里有 7 个是无样式库（@radix-ui/react-dialog、@base-ui/react、@headlessui/react、react-aria-components、@kobalte/core、@headlessui/vue、reka-ui）。注：`logs/rankings.md` 第 5 节写的是「6 个」，按它自己列出的包是 7 个。

### 2.2 下载量的偏差（摘自 `logs/rankings.md` 第 6 节）

- **被依赖推高**（依赖关系为实测，影响幅度为推测）：styled-jsx 是 `next` 的 `dependencies`，装 next 就会下载；goober 是 `react-hot-toast` 的依赖；@emotion/react 是 MUI、Chakra 的 peerDependencies；@radix-ui/react-dialog 被 cmdk、vaul、`radix-ui` 统一包依赖，一个 shadcn 项目会多次触发下载。
- **构建时工具**：sass、less、stylus 被 next/vite/各类 loader 列为 peer，页面上没有它们的痕迹。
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

| 运行时检测技术（≥3 站） | n（有 class 的站） | 哈希/生成 中位数（合计） | 组件库前缀 中位数（合计） | 原子类 中位数（合计） | 语义/其他 中位数（合计） |
|---|---|---|---|---|---|
| react（框架，45 站） | 45 | 4.2%（9.2%） | 5.5%（14.2%） | 8.7%（67.7%） | 3.1%（8.9%） |
| no-framework-detected（框架，17 站） | 17 | 0%（1.1%） | 18.4%（29.3%） | 3.3%（21%） | 65.2%（48.6%） |
| web-components（框架，9 站） | 9 | 3.8%（13.2%） | 0.2%（3.2%） | 10.1%（58.3%） | 61.8%（25.3%） |
| vue3（框架，8 站） | 8 | 0%（3.1%） | 3.1%（4.5%） | 55.1%（78.4%） | 21.6%（13.9%） |
| angular（框架，7 站） | 7 | 0%（3.1%） | 46.4%（74.3%） | 1%（6.7%） | 29.3%（15.9%） |
| preact（框架，7 站） | 7 | 3.7%（6.5%） | 0%（38.8%） | 0%（0.3%） | 33.3%（54.4%） |
| solid（框架，7 站） | 7 | 2.1%（15.8%） | 0%（0.1%） | 0%（55.2%） | 15.6%（28.8%） |
| svelte（框架，4 站） | 4 | 3.3%（6.8%） | 0%（1.1%） | 53.9%（84%） | 23.2%（8.1%） |
| vue2（框架，4 站） | 4 | 0%（0%） | 40.3%（33.7%） | 0%（0.1%） | 59.6%（66.2%） |
| lit（框架，3 站） | 3 | 0%（18%） | 10.8%（13.8%） | 1.8%（11.8%） | 87.4%（56.4%） |
| nextjs（元框架，28 站） | 28 | 0.4%（5.3%） | 1.8%（14%） | 53.7%（75%） | 2.9%（5.7%） |
| astro（元框架，8 站） | 8 | 0%（15.7%） | 0.2%（2%） | 32.4%（67.1%） | 15.4%（15.1%） |
| tanstack-router（元框架，5 站） | 5 | 0%（0%） | 0%（0.8%） | 94.7%（88.4%） | 5.3%（10.7%） |
| sveltekit（元框架，3 站） | 3 | 2.7%（6.9%） | 0%（1.2%） | 97.1%（86.6%） | 0.3%（5.3%） |
| tailwind（样式，33 站） | 33 | 0%（0.6%） | 0.3%（2.3%） | 95.2%（92.6%） | 2.2%（4.5%） |
| emotion（样式，14 站） | 14 | 30.7%（40%） | 57.7%（46.9%） | 0%（0.8%） | 3%（12.3%） |
| css-modules（样式，13 站） | 13 | 26.8%（13.3%） | 11.6%（18.2%） | 3.5%（53.2%） | 4.5%（15.3%） |
| goober（样式，5 站） | 5 | 64.8%（3.6%） | 0%（5.8%） | 0.6%（2.2%） | 33.3%（88.4%） |
| styled-components（样式，5 站） | 5 | 41.5%（23%） | 26%（60.8%） | 0%（0.6%） | 3.9%（15.6%） |
| jss（样式，4 站） | 4 | 36.5%（29.9%） | 50.8%（58.3%） | 0%（0%） | 1.1%（11.8%） |
| styled-jsx（样式，3 站） | 3 | 37.9%（27.6%） | 0.2%（9.5%） | 0.7%（6.8%） | 58.5%（56.1%） |
| antd-cssinjs（样式，3 站） | 3 | 30.3%（30.2%） | 69.3%（68.4%） | 0%（0%） | 0.9%（1.4%） |
| bootstrap（UI 库，15 站） | 15 | 0%（5%） | 26.9%（44%） | 20.7%（30%） | 25.4%（20.9%） |
| radix-primitives（UI 库，7 站） | 7 | 0.5%（4.8%） | 5.5%（13.7%） | 90.3%（75.6%） | 2.4%（5.9%） |
| angular-material（UI 库，6 站） | 6 | 4.5%（3.3%） | 46.5%（76.6%） | 0.5%（4.5%） | 29.6%（15.6%） |
| base-ui（UI 库，6 站） | 6 | 0%（15.5%） | 1.2%（2%） | 74.5%（70%） | 17.7%（12.6%） |
| headlessui（UI 库，6 站） | 6 | 0%（0%） | 0.1%（0.9%） | 97.9%（96.9%） | 1.4%（2.2%） |
| react-aria（UI 库，5 站） | 5 | 0%（2.4%） | 1.7%（1.8%） | 83.1%（84.8%） | 11%（10.9%） |
| mui（UI 库，4 站） | 4 | 38.5%（27.6%） | 59.8%（71.1%） | 0%（0%） | 1.7%（1.2%） |
| kobalte（UI 库，4 站） | 4 | 47.7%（14%） | 0%（0.1%） | 0%（57.4%） | 6.6%（28.5%） |
| antd（UI 库，4 站） | 4 | 27.8%（28.4%） | 70.4%（70.3%） | 0%（0%） | 1.1%（1.4%） |
| mantine（UI 库，4 站） | 4 | 46.2%（45.8%） | 47.1%（46.4%） | 0%（0%） | 5.9%（7.8%） |
| shadcn/ui（UI 库，3 站） | 3 | 0.1%（0.1%） | 0%（0.4%） | 97.4%（97.5%） | 1.2%（2%） |

全部技术（含 1–2 站的）见 `t3_cls_techall_*`；去重口径、骨架口径见 `t3_cls_tech_{pg,sk}_{inst,uniq}`。各技术 3–45 站，多数只有 3–7 站，按技术的数字只能看方向。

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
- **后台组的组件库前缀类最多**：中位数 62.4%（合计 46.6%），骨架内中位数 65.9%；语义类中位数只有 2.5%（实测，n=10 站）。规则修改前后台组 library 合计是 40.0%，新增的 AdminLTE / Tabler 词表、Filament、Nebular 等规则把它提到了 46.6%（1.7）。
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

| 分组 | 站点数 | 带 id 元素占全部元素 中位数（合计） | 有 id 的站 | 自动 id 占带 id 元素 中位数（合计） | 有自动 id 的站 | 带 id 元素合计 | 自动 id 合计 |
|---|---|---|---|---|---|---|---|
| react（框架，45 站） | 45 | 2.07%（2.85%） | 45/45 | 40.7%（55.7%） | 35/45 | 1,406 | 783 |
| no-framework-detected（框架，17 站） | 17 | 4.65%（5.66%） | 16/17 | 0%（19.9%） | 3/17 | 667 | 133 |
| web-components（框架，9 站） | 9 | 2.59%（3.15%） | 8/9 | 13.9%（21.7%） | 5/9 | 391 | 85 |
| vue3（框架，8 站） | 8 | 1.95%（1.73%） | 8/8 | 8.3%（16.4%） | 4/8 | 67 | 11 |
| angular（框架，7 站） | 7 | 5.51%（8.78%） | 7/7 | 66.7%（82.2%） | 5/7 | 667 | 548 |
| preact（框架，7 站） | 7 | 2.44%（4.02%） | 6/7 | 0%（42.6%） | 2/7 | 136 | 58 |
| solid（框架，7 站） | 7 | 3.97%（5.13%） | 7/7 | 39.4%（65.8%） | 4/7 | 228 | 150 |
| svelte（框架，4 站） | 4 | 1%（1.51%） | 4/4 | 0%（0%） | 0/4 | 17 | 0 |
| vue2（框架，4 站） | 4 | 2.6%（3.72%） | 4/4 | 18.5%（15.4%） | 3/4 | 91 | 14 |
| lit（框架，3 站） | 3 | 2.78%（4.64%） | 3/3 | 16.7%（10.3%） | 2/3 | 117 | 12 |
| nextjs（元框架，28 站） | 28 | 1.84%（2.5%） | 28/28 | 38%（41.1%） | 23/28 | 805 | 331 |
| astro（元框架，8 站） | 8 | 3.19%（3.39%） | 7/8 | 0%（1.8%） | 1/8 | 225 | 4 |
| tanstack-router（元框架，5 站） | 5 | 1.67%（1.57%） | 5/5 | 46.7%（57.4%） | 5/5 | 101 | 58 |
| sveltekit（元框架，3 站） | 3 | 0.8%（1.56%） | 3/3 | 0%（0%） | 0/3 | 15 | 0 |
| tailwind（样式，33 站） | 33 | 1.9%（3.42%） | 33/33 | 48.9%（57.7%） | 26/33 | 1,169 | 675 |
| emotion（样式，14 站） | 14 | 2.06%（2.21%） | 14/14 | 45.4%（64%） | 10/14 | 308 | 197 |
| css-modules（样式，13 站） | 13 | 2.59%（2.79%） | 13/13 | 28.6%（47.7%） | 10/13 | 516 | 246 |
| goober（样式，5 站） | 5 | 3.21%（6.56%） | 4/5 | 36.3%（70.3%） | 2/5 | 202 | 142 |
| styled-components（样式，5 站） | 5 | 1.64%（3.64%） | 5/5 | 0%（12.2%） | 1/5 | 98 | 12 |
| jss（样式，4 站） | 4 | 2.29%（2.38%） | 4/4 | 0%（16.7%） | 1/4 | 18 | 3 |
| styled-jsx（样式，3 站） | 3 | 2.07%（3.02%） | 3/3 | 11.1%（29.1%） | 2/3 | 86 | 25 |
| antd-cssinjs（样式，3 站） | 3 | 0.72%（1.06%） | 3/3 | 71.4%（79.3%） | 3/3 | 29 | 23 |
| bootstrap（UI 库，15 站） | 15 | 5.12%（4.4%） | 14/15 | 0%（6.3%） | 3/15 | 479 | 30 |
| radix-primitives（UI 库，7 站） | 7 | 1.65%（2.02%） | 7/7 | 66.7%（51.9%） | 7/7 | 185 | 96 |
| angular-material（UI 库，6 站） | 6 | 4.72%（9.21%） | 6/6 | 70.8%（94.6%） | 5/6 | 579 | 548 |
| base-ui（UI 库，6 站） | 6 | 3.62%（2.42%） | 6/6 | 59.9%（65.4%） | 6/6 | 182 | 119 |
| headlessui（UI 库，6 站） | 6 | 1.44%（1.96%） | 6/6 | 37%（43.4%） | 6/6 | 83 | 36 |
| react-aria（UI 库，5 站） | 5 | 5.43%（8.21%） | 5/5 | 93.9%（94.6%） | 5/5 | 386 | 365 |
| mui（UI 库，4 站） | 4 | 1.48%（1.13%） | 4/4 | 0%（30.6%） | 1/4 | 36 | 11 |
| kobalte（UI 库，4 站） | 4 | 4.42%（5.38%） | 4/4 | 45%（68.5%） | 4/4 | 219 | 150 |
| antd（UI 库，4 站） | 4 | 1.63%（1.24%） | 4/4 | 60.7%（64.9%） | 4/4 | 37 | 24 |
| mantine（UI 库，4 站） | 4 | 3.42%（3.46%） | 4/4 | 75%（94.2%） | 4/4 | 121 | 114 |
| shadcn/ui（UI 库，3 站） | 3 | 1.65%（0.77%） | 3/3 | 66.7%（61.9%） | 3/3 | 21 | 13 |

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
- 自动 id 占带 id 元素的 14.3%（47.8%）（中位数（合计）），59/108 站有自动 id（实测，n=3,601 个带 id 元素）。按组（中位数（合计））：组件库组 C 50%（83.2%），后台组 12.5%（27.3%），A 框架组 0%（12.3%），B CSS 方案组 0%（30.2%）（实测，n=32 / 10 / 33 / 33 站）。按技术：react-aria 站 93.9%（94.6%）、Angular Material 站 70.8%（94.6%）、Mantine 站 75%（94.2%）（实测，各 4–6 站，样本小）。
- React useId 格式（可推断 React 版本）：下划线格式 `_r_0_`（19.2+）12 站，冒号格式 `:r0:`（18–19.0）3 站，书名号格式 `«r0»`（19.1）0 站；检测到 React 的 45 站中，版本推断分布为 ≥17（页面上没有 useId 格式的 id，无法细分） 27 站；≥19.2 12 站；18.x–19.0 3 站；≤16 3 站（实测）。
- 「4 位以上数字」这一条规则在 13 站命中 213 个 id，其中包括 Angular 的 `ng-tab-a43124-0`、Element UI 的 `dropdown-menu-1247` 这类随机数（见第 4 节），也可能误收 `year-2024` 这类语义 id（推测，没有逐个核查）。第 1 轮核查后新增的随机 id 规则命中：`random-segment` 5 站 30 个、`random-family` 1 站 3 个（实测）；修改后全部样本的语义 id 从 1,913 个减到 1,880 个（`logs/measure-qa.md` §7.3）。

---

## 4. 刷新与 SPA 跳转后的变化（线上实测）

### 4.1 刷新（run1↔run2，108 站）

**全页可见交互元素**（每格：站点中位数 / 合计（变化数/配对数）/ 有变化的站 / 有该属性的站）：

| 指标（全页可见交互元素） | 全部：中位数 / 合计（变化/配对） / 有变化站 | ADMIN：中位数 / 合计（变化/配对） / 有变化站 | A+B+C：中位数 / 合计（变化/配对） / 有变化站 |
|---|---|---|---|
| id 变化（全部 id） | 0% / 25.2%（156/619） / 9/65 | 0% / 9.52%（2/21） / 1/6 | 0% / 25.75%（154/598） / 8/59 |
|   其中自动 id | 0% / 41.6%（156/375） / 9/39 | 0% / 22.22%（2/9） / 1/3 | 0% / 42.08%（154/366） / 8/36 |
|   其中语义 id | 0% / 0%（0/244） / 0/41 | 0% / 0%（0/12） / 0/3 | 0% / 0%（0/232） / 0/38 |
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
- **刷新时会变的**：id 25.2%（156/619，9/65 站），其中自动 id 41.6%（156/375，9/39 站），语义 id 0/244（0/41 站；第 1 版规则下这里有 2 个变化，就是 ADM-filament 被误判为语义 id 的随机 id，规则修正后归入自动 id）；引用 id 的 aria-* 22.99%（77/335）；aria-* 元素级 80/1,951（13/99 站）；data-* 元素级 25/2,221（4/79 站：ADM-refine 与 C-antd-prod-2 的 `data-menu-id`（`rc-menu-uuid-<随机数>-…`）、C-react-aria-components-official 的 `data-collection`、B-jss-prod-1 的一个状态属性；骨架和非交互元素里另有 Carbon 广告的 `data-statview`、轮播文字的 `data-stream-word`）（实测）。
- **自动 id 的刷新变化集中在少数站**：站点中位数为 0%；156/375 中有 106 个变化来自 2 个 react-aria 站（`react-aria709457783-_r_1_` → `react-aria4892077020-_r_1_`，前缀里的随机数每次加载都变，useId 部分不变）（实测，n=38 个有自动 id 的站）。按生成规则拆开（下表）：react-aria、Mantine（`mantine-<随机串>`）刷新几乎全变；Radix 0/30、Headless UI 0/7、Angular Material 0/9 不变（实测，各 1–5 站，样本小）。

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
|   其中语义 id | 0% / 0%（0/47） / 0/11 | 0% / 0%（0/4） / 0/1 | 0% / 0%（0/43） / 0/10 |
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

- 自动 id 变化 88.36%（205/232，17/21 站有变化，站点中位数 100%）；引用 id 的 aria-* 72.16%（127/176，17/23 站）（实测，n=44 站）。比刷新高得多：刷新时整页从头渲染，计数器从同一起点开始；SPA 跳转往返时，计数器在跳转期间继续增长，回来后的组件拿到新序号（推测，与实验 2「卸载再挂载 100% 变」一致）。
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

骨架内全部元素刷新时（`t4_st12_sk`）：class token 变化 2/39,335（1/101 站），可访问名称 0 变化；自动 id 变化 222/377（8/32 站），其中 200 个来自 2 个 react-aria 站的随机前缀（实测，n=101 站）。骨架内可见交互元素的完整表见 `t4_st12_ski`、`t4_st13_ski`。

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
- **构建时的工作目录会进入哈希**：把项目整体换到别的绝对路径再构建，9/9 方案产物不变；但从上级目录执行 `vite build <root>`（cwd ≠ 项目根）时，CSS Modules 字符串 pattern 28/28、Svelte 26/54 的 class token 变了，Lightning CSS 不变（§1.2 表 1-D、§1.3，实测）。同一份源码在不同 CI 配置下可能产出不同类名（推测）。
- 手写 id、data-testid、aria-*、href 和 role+name 的 ariaSnapshot 在全部 115 组对比中 0 变化（实测；这些 id/testid 是实验人工加的，只说明构建工具不改写它们）。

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
- **Element UI→Plus 的 role+name 13/17**：Element UI 的字体图标把私有区字符放进了可访问名称，旧定位器带着这个字符（实测）。后台组的 vue-element-admin、vue-admin-template 用的就是 Element UI（运行时检测，实测）。
- **XPath 失效的都是 portal 弹出层**（Phones / Laptops 子菜单挂在 body 下，位置随版本变）（实测）。
- 注意：组件类 CSS 定位器里 11–14/17 个要靠 `:nth-child` 兜底才唯一，结果偏依赖位置（实测，实验局限）。

### 5.4 跨实验汇总（信号 × 场景）

| 信号 | 刷新 | 无关改动重建 | 自身样式改动重建 | 前面插入组件 | 大版本升级 |
|---|---|---|---|---|---|
| role+name / 可访问名称 | 不变 | 不变（ariaSnapshot 115/115 相同） | 不变 | 未测 | antd 17/17、MUI 15/15；Element 13/17 |
| 文字 | 不变（17/17） | 不变 | 不变 | 未测 | 全部 17/17 |
| 手写 id / data-testid | 不变 | 不变 | 不变 | 未测 | id 3/3；testid 未测 |
| 组件库前缀类 | 不变（17/17） | 未测 | 未测 | 未测 | antd 17/17；MUI 7→9 10/17；Element 13/17 |
| 哈希类（CSS Modules 默认） | 不变 | 不变 | **14/28 变** | 未测（样式文件里加一行注释也 14/28 变） | 未测 |
| 哈希类（styled-components） | 不变 | 不变 | 1/52 变 | **前插未渲染的 styled 定义 52/52 变** | 未测 |
| 哈希类（组件库运行时 css-xxx） | 不变（17/17） | 未测 | 未测 | 未测 | **MUI 0/17**；antd 5→6 12/17 |
| 原子类（Tailwind） | 不变 | 不变 | 1/79（被改的那个） | 未测（加 JS 注释 0/79） | 未测 |
| `data-v-*`（Vue scoped） | 不变 | 不变 | **prod 13/28 变**，dev 0 | 未测（script 里加 JS 注释 prod 也 13/28 变） | 未测 |
| 自动 id 及引用它的 aria-* | React 系不变；Element Plus 9/13 变 | 未测 | 未测 | **React 系全部平移**；antd 1/5；Element Plus 8/12 | antd `data-menu-id` 0/11；antd Tabs `rc-tabs-0-tab-*` 3/3 不变 |
| 结构路径 | 不变 | 不变 | 不变 | 未测 | 主文档流稳定，portal 弹层 15/17 |

来源：`results/experiments.md` §4（实测；「未测」= 没有对应测量，不填推测值）。各格分母来自不同实验，不能横向比较。

---

## 6. 交互元素能不能被定位

### 6.1 全页

| 可见交互元素（全页） | 全部：中位数 / 合计 / 至少 1 个的站 | A：中位数 / 合计 / 至少 1 个的站 | B：中位数 / 合计 / 至少 1 个的站 | C：中位数 / 合计 / 至少 1 个的站 | ADMIN 后台：中位数 / 合计 / 至少 1 个的站 |
|---|---|---|---|---|---|
| 有可访问名称 | 95.4% / 86.5%（7,236/8,361） / 108/108 | 99.2% / 87.7%（2,641/3,011） / 33/33 | 95.5% / 88.6%（1,978/2,232） / 33/33 | 83.9% / 82.7%（1,917/2,318） / 32/32 | 92.3% / 87.5%（700/800） / 10/10 |
| role+name 在页面内唯一 | 77.8% / 67.9%（5,679/8,361） / 108/108 | 83.9% / 64.3%（1,935/3,011） / 33/33 | 82.8% / 72.7%（1,623/2,232） / 33/33 | 67% / 63.9%（1,482/2,318） / 32/32 | 82.2% / 79.9%（639/800） / 10/10 |
| 有 data-testid/test/cy/qa | 0% / 0.8%（63/8,361） / 7/108 | 0% / 0.1%（3/3,011） / 1/33 | 0% / 2.6%（59/2,232） / 5/33 | 0% / 0%（1/2,318） / 1/32 | 0% / 0%（0/800） / 0/10 |
|   且唯一 | 0% / 0.4%（30/8,361） / 7/108 | 0% / 0.1%（3/3,011） / 1/33 | 0% / 1.2%（26/2,232） / 5/33 | 0% / 0%（1/2,318） / 1/32 | 0% / 0%（0/800） / 0/10 |
| 有扩展测试属性 data-(test\|qa\|cy\|e2e\|automation)* | 0% / 0.8%（63/8,361） / 7/108 | 0% / 0.1%（3/3,011） / 1/33 | 0% / 2.6%（59/2,232） / 5/33 | 0% / 0%（1/2,318） / 1/32 | 0% / 0%（0/800） / 0/10 |
| 有语义 id（非自动） | 0% / 2.9%（245/8,361） / 42/108 | 1% / 3.4%（103/3,011） / 17/33 | 0% / 3.6%（80/2,232） / 10/33 | 0% / 2.2%（50/2,318） / 12/32 | 0% / 1.5%（12/800） / 3/10 |
|   且唯一 | 0% / 2.8%（237/8,361） / 40/108 | 1% / 3.4%（103/3,011） / 17/33 | 0% / 3.4%（77/2,232） / 9/33 | 0% / 1.9%（45/2,318） / 11/32 | 0% / 1.5%（12/800） / 3/10 |
| 有自动 id | 0% / 4.6%（383/8,361） / 39/108 | 0% / 1%（29/3,011） / 6/33 | 0% / 3.2%（71/2,232） / 8/33 | 3.5% / 11.4%（265/2,318） / 22/32 | 0% / 2.2%（18/800） / 3/10 |
| 有非哈希 class | 76% / 69.7%（5,827/8,361） / 103/108 | 67% / 74%（2,228/3,011） / 31/33 | 46.5% / 55%（1,227/2,232） / 30/33 | 88.1% / 71.3%（1,653/2,318） / 32/32 | 91.6% / 89.9%（719/800） / 10/10 |
|   非哈希 class 组合唯一 | 11.1% / 9.8%（823/8,361） / 99/108 | 10.8% / 9.4%（284/3,011） / 30/33 | 7.7% / 7.4%（165/2,232） / 27/33 | 13.7% / 11.3%（262/2,318） / 32/32 | 17.4% / 14%（112/800） / 10/10 |
| 文字在交互元素中唯一 | 65% / 58.1%（4,861/8,361） / 108/108 | 64.9% / 61%（1,837/3,011） / 33/33 | 69% / 59%（1,317/2,232） / 33/33 | 55.2% / 52.1%（1,208/2,318） / 32/32 | 57.8% / 62.4%（499/800） / 10/10 |
| 链接 href 唯一（a[href=…]） | 53.8% / 51.9%（2,883/5,556） / 106/106 | 49.2% / 52.3%（1,138/2,175） / 33/33 | 59% / 50.7%（868/1,711） / 33/33 | 59.4% / 51.9%（613/1,180） / 30/30 | 55.2% / 53.9%（264/490） / 10/10 |
| 至少有一种语义级唯一定位（role+name / testid / 语义 id） | 78.7% / 68.5%（5,725/8,361） / 108/108 | 83.9% / 65%（1,956/3,011） / 33/33 | 82.8% / 73.1%（1,631/2,232） / 33/33 | 67% / 64.4%（1,492/2,318） / 32/32 | 82.2% / 80.8%（646/800） / 10/10 |
| 没有 role+name / testid / 语义 id 唯一定位 | 21.3% / 31.5%（2,636/8,361） / 98/108 | 16.1% / 35%（1,055/3,011） / 30/33 | 17.2% / 26.9%（601/2,232） / 29/33 | 33% / 35.6%（826/2,318） / 29/32 | 17.8% / 19.2%（154/800） / 10/10 |
|   其中文字或 href 唯一 | 4.3% / 9.5%（795/8,361） / 81/108 | 4% / 13.3%（400/3,011） / 26/33 | 5.3% / 6.9%（153/2,232） / 24/33 | 4.5% / 9%（209/2,318） / 22/32 | 3.7% / 4.1%（33/800） / 9/10 |
|   其中只能靠 class 组合或结构路径 | 13.9% / 22%（1,841/8,361） / 93/108 | 12.9% / 21.8%（655/3,011） / 29/33 | 10% / 20.1%（448/2,232） / 27/33 | 19.5% / 26.6%（617/2,318） / 27/32 | 13% / 15.1%（121/800） / 10/10 |
| 无名 button/link（AX role=button/link 且名称为空） | 0% / 1.8%（123/6,772） / 27/108 | 0% / 0.3%（7/2,429） / 4/33 | 0% / 2.2%（43/1,973） / 11/33 | 0% / 3.6%（64/1,778） / 9/32 | 0% / 1.5%（9/592） / 3/10 |
| 无名交互元素（全部角色） | 4.6% / 13.5%（1,125/8,361） / 74/108 | 0.8% / 12.3%（370/3,011） / 17/33 | 4.5% / 11.4%（254/2,232） / 24/33 | 16.1% / 17.3%（401/2,318） / 24/32 | 7.7% / 12.5%（100/800） / 9/10 |
| 假按钮（div/span + cursor:pointer，非标准交互） | 0% / 3.6%（297/8,361） / 35/108 | 0% / 1.9%（56/3,011） / 6/33 | 0% / 4.5%（100/2,232） / 11/33 | 0% / 3.5%（80/2,318） / 11/32 | 4.2% / 7.6%（61/800） / 7/10 |
|   假按钮且 AX 角色为 generic/none（对读屏与 getByRole 不可见） | 0% / 3.5%（295/8,361） / 35/108 | 0% / 1.9%（56/3,011） / 6/33 | 0% / 4.5%（100/2,232） / 11/33 | 0% / 3.5%（80/2,318） / 11/32 | 4.2% / 7.4%（59/800） / 7/10 |

分母：「有可访问名称」「无名交互元素」= 有 CDP AX 结果的可见交互元素；「无名 button/link」= AX role 为 button/link 的元素；「href 唯一」= 带 href 的元素；其余 = 可见交互元素。唯一 = 用该定位方式在同一页面（run1）只命中这 1 个元素。

「有非哈希 class」「非哈希 class 组合唯一」两行依赖分类器，但只依赖「是不是哈希类」这一个判断：哈希类两轮精确率都是 100%，第 2 轮 semantic 样本里有 1/50 被核查员认为是哈希类（1.7），影响很小（推测）。

- **可访问名称**：86.5% 的可见交互元素有名称（7,236/8,361，站点中位数 95.4%，108/108 站至少有一个）；组件库组 C 最低，合计 82.7%（实测）。
- **role+name 唯一**：合计 67.9%（5,679/8,361），站点中位数 77.8%；C 组 63.9%、后台组 79.9%（实测）。
- **testid**：63/8,361（7/108 站）。扩展测试属性 `data-(test|qa|cy|e2e|automation|testing)*` 没有多找到一个（63/8,361）（实测）。
- **id**：语义 id 245/8,361（42/108 站），自动 id 383/8,361（39/108 站）——交互元素上的自动 id 比语义 id 还多（实测）。
- **文字 / href**：文字在交互元素中唯一 58.1%（4,861/8,361）；链接 href 唯一 51.9%（2,883/5,556，分母 = 带 href 的元素）（实测）。
- **没有语义级唯一定位**（role+name、testid、语义 id 都不唯一）：31.5%（2,636/8,361，98/108 站）；其中文字或 href 唯一的 795/8,361，剩下只能靠 class 组合或结构路径的 1,841/8,361（22%）（实测）。
- **无名按钮/链接**：AX role 为 button/link 而名称为空 1.8%（123/6,772，27/108 站）；所有角色合计的无名交互元素 13.5%（1,125/8,361，74/108 站）（实测）。
- **假按钮**：3.6%（297/8,361，35/108 站，站点中位数 0%）；其中 295/8,361 在可访问性树里是 generic/none，`getByRole` 找不到（实测）。

### 6.2 后台组（ADMIN）逐站

| site_id | 运行时检测 | 可见交互 | 有名称 | role+name 唯一 | testid | 语义 id | 自动 id | 无名 button/link | 假按钮 | 骨架内 role+name 唯一 | 骨架规则 |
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

- 后台组 800 个可见交互元素：有名称 700/800，role+name 唯一 639/800（79.9%），至少有一种语义级唯一定位 80.8%，只能靠 class/结构路径 15.1%（121/800）（实测，n=10 站）。
- testid 0/800（0/10 站）（实测）。
- 假按钮 61/800（7.6%，7/10 站，站点中位数 4.2%），集中在 ADM-ant-design-pro（24/91）和 ADM-vue-element-admin（16/68）（实测）。
- 无名 button/link 9/592（3/10 站）（实测）。
- 有非哈希 class 的交互元素 89.9%，但非哈希 class 组合唯一的只有 14%：后台页面大量元素共用同一组组件类（实测）。

### 6.3 骨架区域

骨架内可见交互元素 2,480 个（101 站）：有名称 87.2%，role+name 唯一 73.8%（1,831/2,480）（实测）。全表见 `results/report_tables/t6_locatability_sk.md`。导航区的 role+name 覆盖比全页好，可能因为导航链接大多有文字（推测）。

---

## 7. 定位策略优先级

下面每一项先给「覆盖」（线上有多少交互元素能用它唯一定位），再给「稳定」（刷新、SPA 往返、构建、升级）。线上存活率表：

**刷新（run1↔run2）**：

| 分组 | 定位方式 | run1 唯一 | 可比较（已对齐） | 仍唯一命中同一元素 | 0 命中 | 命中别的元素 | 多命中 | 有失败的站/可比较站 |
|---|---|---|---|---|---|---|---|---|
| 全部 | role+name（getByRole 近似） | 5,679 | 5,551 | 99.96%（5,549/5,551） | 1 | 1 | 0 | 2/108 |
| 全部 | data-testid 等 | 30 | 29 | 100%（29/29） | 0 | 0 | 0 | 0/7 |
| 全部 | 语义 id（#id） | 237 | 236 | 100%（236/236） | 0 | 0 | 0 | 0/39 |
| 全部 | 自动 id（#id） | 383 | 374 | 58.56%（219/374） | 155 | 0 | 0 | 9/39 |
| 全部 | 非哈希 class 组合（.a.b） | 823 | 809 | 100%（809/809） | 0 | 0 | 0 | 0/99 |
| 全部 | 全部 class 组合（含哈希） | 971 | 956 | 99.79%（954/956） | 0 | 2 | 0 | 1/106 |
| 全部 | 文字（交互元素内精确匹配） | 4,861 | 4,741 | 100%（4,741/4,741） | 0 | 0 | 0 | 0/108 |
| 全部 | a[href=…]（对齐键的一部分） | 2,883 | 2,777 | 100%（2,777/2,777） | 0 | 0 | 0 | 0/106 |
| 全部 | 结构路径（近似 XPath） | 8,361 | 8,210 | 99.43%（8,163/8,210） | 30 | 17 | 0 | 4/108 |
| ADMIN | role+name（getByRole 近似） | 639 | 525 | 100%（525/525） | 0 | 0 | 0 | 0/10 |
| ADMIN | data-testid 等 | 0 | – | – | – | – | – | – |
| ADMIN | 语义 id（#id） | 12 | 12 | 100%（12/12） | 0 | 0 | 0 | 0/3 |
| ADMIN | 自动 id（#id） | 18 | 9 | 77.78%（7/9） | 2 | 0 | 0 | 1/3 |
| ADMIN | 非哈希 class 组合（.a.b） | 112 | 108 | 100%（108/108） | 0 | 0 | 0 | 0/10 |
| ADMIN | 全部 class 组合（含哈希） | 118 | 114 | 100%（114/114） | 0 | 0 | 0 | 0/10 |
| ADMIN | 文字（交互元素内精确匹配） | 499 | 393 | 100%（393/393） | 0 | 0 | 0 | 0/10 |
| ADMIN | a[href=…]（对齐键的一部分） | 264 | 166 | 100%（166/166） | 0 | 0 | 0 | 0/10 |
| ADMIN | 结构路径（近似 XPath） | 800 | 674 | 100%（674/674） | 0 | 0 | 0 | 0/10 |

只评估 run1 上唯一命中的定位器；「可比较」= run1 元素在另一次 run 里按 tag+文本+href 对齐上了（没对齐上的不计入分母）。文字与 href 是对齐键的一部分，所以它们在已对齐元素上不会「变」，存活率偏高，不能与其他方式直接比较。

**SPA 往返（run1↔run3）**：

| 分组 | 定位方式 | run1 唯一 | 可比较（已对齐） | 仍唯一命中同一元素 | 0 命中 | 命中别的元素 | 多命中 | 有失败的站/可比较站 |
|---|---|---|---|---|---|---|---|---|
| 全部 | role+name（getByRole 近似） | 2,977 | 2,841 | 98.94%（2,811/2,841） | 4 | 26 | 0 | 1/44 |
| 全部 | data-testid 等 | 0 | – | – | – | – | – | – |
| 全部 | 语义 id（#id） | 46 | 46 | 100%（46/46） | 0 | 0 | 0 | 0/11 |
| 全部 | 自动 id（#id） | 240 | 232 | 11.64%（27/232） | 205 | 0 | 0 | 17/21 |
| 全部 | 非哈希 class 组合（.a.b） | 421 | 413 | 99.52%（411/413） | 1 | 1 | 0 | 2/41 |
| 全部 | 全部 class 组合（含哈希） | 513 | 505 | 95.45%（482/505） | 22 | 1 | 0 | 5/44 |
| 全部 | 文字（交互元素内精确匹配） | 2,358 | 2,245 | 99.96%（2,244/2,245） | 1 | 0 | 0 | 1/44 |
| 全部 | a[href=…]（对齐键的一部分） | 1,511 | 1,392 | 100%（1,392/1,392） | 0 | 0 | 0 | 0/44 |
| 全部 | 结构路径（近似 XPath） | 4,282 | 4,135 | 99.11%（4,098/4,135） | 4 | 33 | 0 | 2/44 |
| ADMIN | role+name（getByRole 近似） | 440 | 327 | 100%（327/327） | 0 | 0 | 0 | 0/7 |
| ADMIN | data-testid 等 | 0 | – | – | – | – | – | – |
| ADMIN | 语义 id（#id） | 4 | 4 | 100%（4/4） | 0 | 0 | 0 | 0/1 |
| ADMIN | 自动 id（#id） | 18 | 10 | 10%（1/10） | 9 | 0 | 0 | 2/3 |
| ADMIN | 非哈希 class 组合（.a.b） | 78 | 74 | 100%（74/74） | 0 | 0 | 0 | 0/7 |
| ADMIN | 全部 class 组合（含哈希） | 84 | 80 | 100%（80/80） | 0 | 0 | 0 | 0/7 |
| ADMIN | 文字（交互元素内精确匹配） | 340 | 236 | 100%（236/236） | 0 | 0 | 0 | 0/7 |
| ADMIN | a[href=…]（对齐键的一部分） | 202 | 104 | 100%（104/104） | 0 | 0 | 0 | 0/7 |
| ADMIN | 结构路径（近似 XPath） | 545 | 423 | 100%（423/423） | 0 | 0 | 0 | 0/7 |

只评估 run1 上唯一命中的定位器；「可比较」= run1 元素在另一次 run 里按 tag+文本+href 对齐上了（没对齐上的不计入分母）。文字与 href 是对齐键的一部分，所以它们在已对齐元素上不会「变」，存活率偏高，不能与其他方式直接比较。

两表的「非哈希 class 组合」行只依赖「是不是哈希类」的判断（见 6.1 表下说明）。

**优先级（排序本身是推测，依据是下面的实测数字）：**

1. **role + 可访问名称（`getByRole(role, {name, exact: true})`）。** 覆盖：页面内唯一 67.9%（5,679/8,361），后台组 79.9%（实测）。稳定：刷新 99.96%（5,549/5,551，失败站 2/108），SPA 往返 98.94%（2,811/2,841；失败的 4 个 0 命中和 26 个误命中全部来自 B-tailwindcss-prod-2 的聊天演示动画），构建 115/115 组 ariaSnapshot 相同，升级 antd 17/17、MUI 15/15、Element UI→Plus 13/17（实测）。注意：名称会随文案、语言、图标字体变；动态内容（轮播、聊天状态）会让同名元素换位置。
2. **data-testid（由团队自己加）。** 覆盖：线上只有 0.8%（7/108 站），后台组 0（实测）。稳定：刷新 29/29（实测，n=29，小样本）；构建实验 0 变化（实测，人工添加的）；升级实验没测（库自己不生成）。能控制前端代码时值得加；不能控制时基本用不上（推测）。
3. **文字（`getByText` 精确匹配）。** 覆盖：交互元素中文字唯一 58.1%（实测）。稳定：升级实验所有版本对 17/17（实测）；线上存活率因为文字是对齐键而**测不出来**（4,741/4,741 只说明对齐上的元素文字没变）。多语言、A/B 文案会让它失效（推测）。
4. **手写的语义 id。** 覆盖：237/8,361 唯一（42/108 站有语义 id）（实测）。稳定：刷新 236/236、SPA 往返 46/46，全部存活（实测）；第 1 版规则下曾各有 2 个失败，都是 ADM-filament 被误判为语义 id 的随机 id，规则修正后归入自动 id（1.7）；升级实验 id 全部 3/3（实测）。用之前要先确认它不是随机生成的（见第 8 节第 4 条）。
5. **链接 href（`a[href="…"]`）。** 覆盖：带 href 的元素中唯一 51.9%（实测）。稳定：线上和文字一样**测不出来**（href 是对齐键）；实验没有专门测。路由改版会让它失效（推测）。
6. **组件库前缀类（`ant-menu-item`、`MuiButton-root`、`el-button`）。** 覆盖：有非哈希 class 的交互元素 69.7%，但非哈希 class 组合唯一的只有 9.8%（823/8,361），通常要和文字或位置组合（实测）。稳定：非哈希 class 组合刷新 809/809，SPA 往返 411/413（失败的 2 个：B-styled-components-official 上被误判为语义类的生成名变了，B-tailwindcss-prod-2 的演示动画状态不同）（实测）；升级 antd 17/17，MUI 7→9 10/17、Element 13/17，失效的都是写进了变体类或状态类的（实测）。只用 `-root` / 基础组件类、不用 `-containedPrimary`、`-selected` 之类（推测）。
7. **结构路径（XPath / nth-child）。** 覆盖：总能写出来。稳定：刷新 99.43%（8,163/8,210，**17 个命中了别的元素**），SPA 往返 99.11%（33 个误命中）；升级时 portal 弹层 15/17（实测）。失效时常常是「命中别的元素」而不是报错，只适合作最后的兜底（推测）。
8. **不要用：哈希类名。** 刷新稳定（含哈希的 class 组合 954/956，SPA 往返 482/505），但构建和升级会整体换掉：styled-components 前插 52/52、CSS Modules 自身样式改动 14/28、MUI 跨大版本 0/17，并有误命中（实测）。今天录的脚本，下次发版就可能坏（推测）。
9. **不要用：自动 id 以及引用它的 aria-controls / aria-labelledby、antd `data-menu-id`。** 刷新 `#id` 存活 58.56%（219/374），SPA 往返 11.64%（27/232）；实验中前插组件、卸载重挂全部变化（实测）。
10. **AI 快照 ref 只在本次快照内有效。** 刷新后 ref 相同 95.83%，但 SPA 往返后 13.38%、同会话往返后 24.75%（实测）。agent 每次操作前应重新取快照，跨步骤保存的应是 role+name，不是 ref（推测）。

**后台系统的特别建议（推测，依据 6.2 节和 5.3 节）：** 后台组 role+name 唯一率 79.9% 高于全部样本，刷新和 SPA 往返存活都是 100%（525/525、327/327），可以作为主定位方式；Element UI 系后台（vue-element-admin 等）的图标字体会进入可访问名称，名称匹配应去掉私有区字符或用非 exact 匹配（依据实验 3 Element 13/17）；7.6% 的交互元素是假按钮，`getByRole` 找不到，只能退回文字或组件类；后台的自动 id（Element UI `dropdown-menu-<随机数>`、antd `rc-menu-uuid-<随机数>`、Filament `global-search-<随机串>`）刷新即变；后台页面的 class 以组件库前缀类为主（站点中位数 62.4%），但非哈希 class 组合唯一的只有 14%，只适合和文字一起用；列表、订单和统计数字每次加载可能不同（react-admin demo 刷新后可见交互元素只对齐上 22/123），表格行应按业务键定位，不要按行号或单元格文字（8.13）。

---

## 8. 意外发现与和常见说法的矛盾

1. **「哈希类名每次加载都变」不成立；它们随构建和版本变。** 线上刷新 class token 只变 5/41,604（实测，n=108 站），实验中同版本重载 17/17；但构建改动和大版本升级会整体换掉（5.1、5.3，实测）。所以「刷新几次都能跑」不能证明哈希类选择器可靠。
2. **自动 id 多数站刷新时并不变，真正的风险是 SPA 跳转和组件重挂。** 刷新时自动 id 变化的站只有 9/39，站点中位数 0%，156/375 中的 106 个变化来自 2 个 react-aria 站；SPA 往返后变化的站 17/21，站点中位数 100%（实测）。只在刷新时验证过的 id 选择器，到了多步流程里会坏（推测）。
3. **SSR 的 React 页面，同一个元素的 useId 在首屏和 SPA 回来后格式不同**（`_R_…_` → `_r_…_`，52 个 id / 7 站），而且 antd 6 的 `css-var-*`、styled-components 的 `sc-_R_…_-a` 这类 **class 名里也嵌着 useId**（实测，各 1 站）。看起来是「类名」，其实和自动 id 一样不稳。第 1 版分类器把 `sc-_R_…_-a` 判成了语义类，第 1 轮核查后才加规则归入哈希类；同元素上的生成名 `jbdkOe` 至今仍被判为语义类（残留误分，1.8 第 6 条）。
4. **很多「随机 id」不是框架 useId，而是库自己的随机前缀，刷新即变**：react-aria SSR 的 `react-aria<随机数>-`、Mantine `mantine-<随机串>`、Element UI `dropdown-menu-<随机 4 位>`、Angular `ng-tab-a<随机数>-0`、Lit `uid_<随机串>`、antd 4/5 与 refine 的 `rc-menu-uuid-<随机数>`、Filament `global-search-<20 位随机串>`（实测，见 4.4 实例）。其中 Filament、Lit 的格式起初没有被自动 id 规则识别，被算成了语义 id，造成「语义 id 刷新也会变」的假象；第 1 轮核查后加了「随机段」「同模板族」两条启发式规则才归入自动 id（1.4、1.7）。按名单列格式的规则总会漏掉新库，「看 id 长得像不像随机」只能靠启发式，本身就可能漏（推测）。
5. **aria-* 的变化几乎全部是引用 id 的属性。** 刷新时 aria-* 有变化的元素 80/1,951；按属性族，引用 id 的属性 77/335 个元素对变化，aria-label 0/1,250，aria 状态属性 3/845（实测）。「aria 属性稳定」对 aria-label 成立，对 aria-controls/labelledby 不成立。
6. **data-testid 在真实站点里几乎为 0，后台模板也是 0。** 63/8,361，7/108 站；后台组 0/800（实测）。「优先用 data-testid」对自己能改的代码成立，对第三方页面基本无用。
7. **交互元素上的自动 id 比语义 id 多**：383/8,361 vs 245/8,361（实测）。「有 id 就用 id」在现代组件库页面上多半会选到自动 id。
8. **AI 快照 ref 刷新后大多相同，只是因为节点顺序没变**：ref 按出现顺序编号，B-tailwindcss-prod-2 前部多了 2 个轮播节点，ref 一致率就降到 0.08；SPA 往返后合计只剩 13.38%，而节点按 role|name|url 仍能对齐 98.33%（实测）。
9. **中位数和合计可以讲出相反的故事。** 自动 id 占比中位数（合计）为 14.3%（47.8%）（实测）；原子类占比中位数 1.8%、合计 60.3%（实测）。只报一个平均数会误导。
10. **showcase 列表不可靠。** 生产站中 22/60 运行时检测不到预期技术（例如 video.vice.com 是 WordPress + Preact，fashop.cn 是 Vue 2 而非 antd）（检测结果为实测；原因多为改版，推测）。
11. **tanstack.com 用 React 的 API 写，但运行时不是 react-dom。** 页面上没有任何 fiber，DevTools hook 0 次 inject；它用的是 `@tanstack/redact`（npm 0.3.1，「An alternative runtime for React apps」）（实测，`logs/measure-qa.md`）。按 fiber 检测「是不是 React 站」会漏掉这类站；其他站是否也用 Redact，现有数据判断不了。
12. **后台模板的假按钮约是全体的两倍**：7.6% vs 3.6%，ant-design-pro 91 个交互元素中 24 个（实测，n=10 站）。后台常被认为「结构规范、好自动化」，但对 `getByRole` 而言并不更友好。
13. **后台 demo 的数据每次加载都可能不同。** ADM-react-admin 刷新后可见交互元素按「标签 | 文字 | href」只对齐上 22/123，ariaSnapshot 行级编辑数 / 两边总行数为 874/1,194（实测）。真实后台的列表、订单、统计数字同样随数据变化：按行文字、序号或「第 n 行」定位表格行，在数据变了之后会选错行，应按稳定的业务键（订单号、用户名）或表头 + 筛选来定位（推测）。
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

一条命令重建全部表格和本文：`bash scripts/report/run_all.sh`（无网络、无浏览器，约 3 秒；加 `--strict` 时缺数、残留 DRAFT 标记或自查不一致都会以非 0 退出）。步骤：`node scripts/report/extract.mjs` → `python3 -I scripts/report/tables.py` → `python3 -I scripts/report/selfcheck.py` → `python3 -I scripts/report/render.py`。正文里的数字都来自 `results/report_tables/numbers.json`，表格来自同目录的 `<表名>.md`（另有同名 .csv）；第 5 节的实验数字原文引用 `results/experiments.md`。

| 本文位置 | 表 / 数字 | 脚本 | 输入 |
|---|---|---|---|
| 1.1–1.3、附录 A | t2_sample_list，n_*、capture_*、run3_* | tables.py | data/sites.csv、data/sites_dedup_map.csv、results/site_metrics.csv、raw/<站>/status.json、raw/<站>/analysis.json |
| 1.2、附录 B | t2_pools、rejected_* | tables.py（来源类别按 logs/sites-*.md 人工映射，写在脚本的 POOL_SOURCE 里） | data/candidates/*.order.csv |
| 1.6、附录 D | t2_expect_mismatch、n_expect_* | tables.py（读 scripts/measure/qa.py 的 MAP，不执行） | results/site_metrics.csv |
| 1.7 | t8_classifier_audit、audit_*（含两轮样本交集） | tables.py | results/classifier_audit.csv（第 1 轮）、results/classifier_audit_r2.csv（第 2 轮）；规则修改记录 scripts/measure/README.md §11；修改前的占比 logs/measure-qa.md §7（用 `git show b8b908b:dom-stability-study/results/site_metrics.csv` 复算过） |
| 1.8 第 7 条 | MCP 对照 | scripts/measure/mcp_verify.mjs（试点） | raw/_pilot/_mcp_verify/mcp_verify.json |
| 2、附录 C | t1_rankings、t1b_user_candidates | tables.py | data/rankings.csv、data/rankings_all.csv、scripts/rankings/candidates.py（用户候选，ast 解析） |
| 2.2 | 下载量偏差 | — | logs/rankings.md 第 6 节 |
| 3.1 | t3_cls_*、t3_cls_robustness、t3_hash_subrules、cls_*、clst_*、prism_* | tables.py | results/site_metrics.csv（pg_/sk_cls_*、tech_*）、raw/<站>/analysis.json（runs.run1.{page,skel}.cls.subrules，含 library:prism） |
| 3.2 | t3_id_*、id_*、idrule_*、useid_* | tables.py | results/site_metrics.csv（pg_/sk_id_*、pg_id_auto_rules）、raw/<站>/analysis.json |
| 4.1–4.3 | t4_st12_*、t4_st13_*、st12_*、st13_* | tables.py | results/site_metrics.csv（st12_/st13_* 列，由 scripts/measure 计算） |
| 4.1–4.4 | t4_attr_families_*、t4_id_rules_*、t4_id_transitions、t4_refresh_examples、fam_*、tr_*、trsk_* | extract.mjs → tables.py | raw/<站>/run{1,2,3}/dom.json.gz、ax.json.gz、analysis.json → _extract/attr_changes.csv、id_changes_by_rule.csv、id_transitions.csv、change_examples.csv |
| 1.5、4.5 | t4_snapshot_refs、snap_*、align12_*、ariadiff12_* | tables.py | raw/<站>/analysis.json（stability.*.page_inter、aria_diff / ai_refs、r3_roundtrip_refs）；react-admin 的数据差异直接看 raw/ADM-react-admin/run{1,2}/aria.yml |
| 5 | 实验数字 | — | results/experiments.md（原文引用，节号见正文）；原始数据在 experiments/01-build、02-auto-id、03-upgrade |
| 6 | t6_locatability_*、t6_admin_sites、loc_* | extract.mjs → tables.py | raw/<站>/run1/dom.json.gz、ax.json.gz → _extract/locators_run1.csv |
| 7 | t7_survival_*、sv_* | extract.mjs → tables.py | raw/<站>/run{1,2,3}/dom.json.gz、ax.json.gz → _extract/locator_survival.csv |
| 数据溯源·自查记录 | t9_selfcheck | selfcheck.py | 见表中「复算方法」列 |

### 自查记录（随机抽 10 个数字回到原始数据复算）

2026-12-11 报告定稿时，用种子 `20261211|selfcheck` 从模板引用的数字型键里随机抽 10 个（抽中的键固定写在 `scripts/report/selfcheck.py`），每个都用独立写的代码（不调用 `tables.py`）从 `results/site_metrics.csv`、`raw/<站>/analysis.json`、`raw/<站>/status.json`、`data/candidates/*.order.csv` 或 `extract.mjs` 的输出重新算一遍，再与正文打印的值比较。每次运行 `run_all.sh` 都会重做。

| 数字（numbers.json 键） | 报告位置 | 报告中的值 | 复算值 | 结果 | 复算方法（独立代码，不调用 tables.py） |
|---|---|---|---|---|---|
| snap_r1_r2_ref_same_inter_ALL_frac | 4.5 | 7,534/7,778 | 7,534/7,778 | 一致 | analysis.json stability.r1_r2.ai_refs：Σ round(interactive_same_ref_ratio × interactive_matched) / Σ interactive_matched，108 站 |
| snap_r1_r2_aria_diff_ADMIN_pos | 4.5 | 5/10 | 5/10 | 一致 | analysis.json stability.r1_r2.aria_diff.edits > 0 的 ADMIN 站 / 有 aria 快照的 ADMIN 站 |
| clst_bootstrap_n | 3.1 | 15 | 15 | 一致 | site_metrics.csv：tech_framework/meta_framework/styling/ui 含 bootstrap 且 pg_cls_tokens_inst > 0 的站数 |
| st12_pgi_aria_elem_pos | 4.1 | 13/99 | 13/99 | 一致 | site_metrics.csv 列 st12_pgi_aria_elem_change_rate：>0 的站 / 非空的站（不经 analysis.json） |
| cls_pg_inst_semantic_pool_noprism | 3.1、8.14 | 18.6% | 18.6% | 一致 | analysis.json runs.run1.page.cls：(Σ semantic_inst 36,133 + Σ subrules["library:prism"] 10,518) / Σ tokens_inst 251,328 |
| loc_pg_only_class_or_path_ALL_frac | 速览 9、6.1 | 1,841/8,361 | 1,841/8,361 | 一致 | _extract/locators_run1.csv（extract.mjs 输出）scope=pg：Σ only_class_or_path / Σ visible |
| capture_first | 1.1 | 2026-12-11T03:35:34.971Z | 2026-12-11T03:35:34.971Z | 一致 | raw/<站>/status.json 的 started_at 最小值（108 站） |
| idrule_random_family_n | 3.2 | 3 | 3 | 一致 | site_metrics.csv 列 pg_id_auto_rules 中 random-family=<n> 求和 |
| n_rejected_total | 1.2 | 90 | 90 | 一致 | data/candidates/*.order.csv 中 eligible=no 的行数（全部 order 文件） |
| cls_pg_inst_semantic_pool_ADMIN | 1.7 | 7.9% | 7.9% | 一致 | analysis.json runs.run1.page.cls（ADMIN 10 站）：Σ semantic_inst 1,591 / Σ tokens_inst 20,219 |

抽样：`random.Random("20261211|selfcheck").sample(...)`，从模板中 347 个数字型引用里抽 10 个（2026-12-11 抽定，固定在 scripts/report/selfcheck.py）。结果：10/10 一致。

局限：这 10 个数字里有 3 个（`cls_*`、`idrule_*`）依赖测量脚本的分类结果，复算只能核对「汇总有没有算错」，不能核对分类本身对不对（分类的对错见 1.7 的盲审）；`loc_*` 来自 `extract.mjs` 的逐元素输出，复算只核对了从它到正文的汇总。

自检（每次运行都做）：extract.mjs 的对齐结果与 analysis.json 中 scripts/measure 的对齐逐站比对（`_extract/align_check.csv`，当前 456 行全部一致）；tables.py 遇到同名数字被不同值覆盖时报错退出；render.py 遇到模板引用了不存在的数字或表时退出码非 0，并在文中留下「〔缺数：…〕」。
