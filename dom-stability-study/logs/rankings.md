# 第 1 步：技术排名（rankings agent）

所有数字均为「实测」（脚本抓取，原始响应在 `data/raw_api/`）；带「推测」的是对原因的解释。

## 1. 方法与抓取时间
- npm 下载量：`https://api.npmjs.org/downloads/point/last-month/<pkg>`，每个包单独请求，间隔 0.35 s。窗口全部为 **start=2026-11-10, end=2026-12-09**（30 天窗口，含首尾两天，API 返回值；〔更正：原写「29 天」，按 start/end 首尾都计入应为 30 天，报告 agent 2026-12-11 应审稿意见更正〕）。抓取时间 2026-12-11 02:49–02:53 UTC（每行 `fetched_at_utc` 为该包下载量请求时间）。
- 包元数据：`https://registry.npmjs.org/<pkg>`：latest 版本、发布时间、`deprecated`、`repository`。核实了全部 198 个候选名（含 3 个不存在：`@tdesign/components`、`@heroui/react-rsc`、`@chakra-ui/react-vue`，npm 返回 404，记为 excluded）。
- 遗漏项搜索：npm search API（keywords:react-component / vue3 ui / css-in-js / framework / ui-library / component-library，原始结果在 `data/raw_api/search/`）；GitHub topic 搜索（ui-components、css-framework、react-components、vue-components、css-in-js、frontend-framework，stars>5000，按 star 排序，结果 `data/raw_api/search/gh_topic_*.tsv`）；再加任务书里的遗漏清单和我补充的常见项。共 198 行（A 36、B 38、C 124；daisyui 在 B、C 各一行）。
- GitHub star：见第 3 节。
- 排名规则：先按「排除表」（`scripts/rankings/decisions.py`，每条带理由）剔除，再按 npm 月下载量降序取前 10。排除原因直接写在 `rankings_all.csv` 的 `status` 列。
- 重跑：`python3 scripts/rankings/fetch_npm.py && python3 scripts/rankings/fetch_stars.py && python3 scripts/rankings/build_outputs.py`（`--force` 刷新缓存；`fetch_deps.py` 生成依赖证据 `data/raw_api/dependents_probe.json`）。

## 2. 结果（实测）
### A 框架 / 元框架
| # | 包 | 月下载 | star（整仓库） |
|---|---|---|---|
| 1 | react | 1,180,050,284 | 252,514 (react/react) |
| 2 | next | 399,669,005 | 144,059 |
| 3 | preact | 264,656,915 | 39,043 |
| 4 | vue | 116,282,454 | 55,224 (vuejs/core) |
| 5 | jquery | 75,951,070 | 60,061 |
| 6 | @tanstack/react-start | 66,970,617 | 15,513（TanStack/router 整仓库，与 Router 共用） |
| 7 | solid-js | 55,841,648 | 37,134 |
| 8 | astro | 54,575,557 | 64,693 |
| 9 | svelte | 45,308,379 | 90,285 |
| 10 | lit | 44,982,475 | 21,924 |
边界组 #11：@angular/core 37,350,107 / 101,679（原第 10，已按 main agent 口径更新，见第 8 节）。
落选：@sveltejs/kit 21.9M（#11）、nuxt 15.6M（#12）、alpinejs 5.0M、htmx.org 2.4M。

### B CSS 方案
| # | 包 | 月下载 | star |
|---|---|---|---|
| 1 | tailwindcss | 811,645,879 | 99,242 |
| 2 | styled-jsx | 368,305,947 | 7,768 |
| 3 | sass | 193,065,884 | 4,243 (sass/dart-sass) |
| 4 | @emotion/react | 126,169,223 | 18,043 |
| 5 | goober | 87,102,591 | 3,275 |
| 6 | styled-components | 64,575,216 | 41,044 |
| 7 | less | 63,574,976 | 17,004 |
| 8 | bootstrap | 35,599,800 | 175,185 |
| 9 | stylus | 15,803,854 | 11,318 |
| 10 | @vanilla-extract/css | 15,235,162 | 10,461 |
落选：jss 12.8M（#11）、@stylexjs/stylex 11.7M（#12）、@stitches/react 7.5M、daisyui 6.4M、@pandacss/dev 3.8M、unocss 3.7M、@linaria/core 4.7M、bulma 2.4M、windicss 0.36M。用户候选里的 unocss、@pandacss/dev 因此落选。
CSS Modules：没有独立 npm 包（由 webpack css-loader / Vite / Next 等构建工具内置实现），无下载量与 star，不参与排名。

### C UI 组件库
| # | 包 | 月下载 | star（整仓库） |
|---|---|---|---|
| 1 | @radix-ui/react-dialog | 430,717,418 | 19,839 (radix-ui/primitives) |
| 2 | @base-ui/react | 137,783,474 | 11,614 (mui/base-ui) |
| 3 | @mui/material | 64,913,435 | 99,475 (mui/material-ui) |
| 4 | @headlessui/react | 43,508,699 | 28,860 (tailwindlabs/headlessui) |
| 5 | react-aria-components | 38,928,297 | 16,125 (adobe/react-spectrum) |
| 6 | @kobalte/core | 29,880,083 | 1,927 |
| 7 | antd | 23,567,345 | 100,543 |
| 8 | @mantine/core | 16,849,123 | 32,100 |
| 9 | @headlessui/vue | 15,225,626 | 28,860（与 React 版同仓库） |
| 10 | reka-ui | 14,836,603 | 7,001 |
紧随其后：@angular/material 14.4M（#11，与 #10 仅差 2.8%）、@chakra-ui/react 10.2M、@ariakit/react 9.3M、react-bootstrap 7.5M、@radix-ui/themes 6.7M、@ark-ui/react 6.5M、vuetify 6.1M、primevue 4.9M、@nuxt/ui 4.9M、@heroui/react 4.8M、primeng 4.1M、element-plus 3.9M。

**补充视图（非官方排名，仅供 main agent 参考）**：如果把无样式（headless）库（radix、base-ui、headlessui 两个、react-aria-components、kobalte、reka-ui、ariakit、ark）拿掉，只看「带样式的完整组件库」，前 10 为：@mui/material 64.9M、antd 23.6M、@mantine/core 16.8M、@angular/material 14.4M、@chakra-ui/react 10.2M、react-bootstrap 7.5M、vuetify 6.1M、primevue 4.9M、@nuxt/ui 4.9M、@heroui/react 4.8M。用户候选里的 element-plus（3.9M，第 12）、primeng 等仍在其后。我按用户规则（只按下载量，headless 库也算 UI 组件库）给出正式 top10；是否改口径由 main agent 决定。

## 3. GitHub star 来源与 403 原文
- 按要求先试 `gh api repos/react/react -i`（等价 `GET https://api.github.com/repos/react/react`），**实测返回 HTTP 403 Forbidden**，正文原文：
  `{"message":"GitHub access to this repository is not enabled for this session. If this session has an add_repo tool (it may be a deferred tool that has to be loaded first), use it to request access to the repository you need, then retry. If add_repo answers that read access is already available and you need GitHub API or write access, call add_repo again with access:\"push\" to attach the repository with credentials. If this session has no add_repo tool, it cannot add a repository itself: use another way your instructions give to reach the repository if there is one, and otherwise say so in your answer and go on with whatever does not need it.","documentation_url":"https://docs.anthropic.com/en/docs/claude-code/github-actions"}`
  （完整响应存 `data/raw_api/github/_direct_repos_endpoint_403.json`。这是会话权限拦截，不是限流。）
- 之后用 `gh api -X GET search/repositories -f q='<repo名> in:name stars:>100' -f per_page=30`，在结果里按 full_name 精确匹配，取 `stargazers_count`。每次间隔 6.2 秒（≤10 次/分钟）。共 88 个仓库：82 个来自搜索 API，6 个搜索里匹配不到、改用 ungh.cc：`11ty/eleventy`（仓库已改名，npm 里指向 11ty/buildawesome）、`facebook/docusaurus`、`facebook/stylex`、`foundation/foundation-sites`、`nextui-org/nextui`、`vant-ui/vant`（见 `star_source` 列）。
- 查询范围：top10、前 25 名内的落选项、用户候选、重点被排除项（vite、react-router、@tanstack/react-start、postcss、shadcn、radix-ui、daisyui 等）。其余行 star 写 `NA`（备注「not looked up」），原因是节省共享 token 的限流额度，不影响排名。
- 仓库改名/转移（实测）：facebook/react -> react/react；primefaces 的 npm repository 字段指向 `*-nextchapter` 构建仓库，star 取 primefaces/primevue、primeng、primereact；next 的 repository 字段为 `vercel/next.js`；`@emotion/react` 字段带 `#main`，已去掉。
- monorepo：下列 star 是整个仓库，不是单个包：@radix-ui/react-dialog（radix-ui/primitives）、@mui/material、@base-ui/react、react-aria-components（react-spectrum 全家）、@headlessui/react 与 @headlessui/vue（同仓库同一个数字）、@emotion/react、tailwindcss、@angular/core、@mantine/core、reka-ui（仓库专属）、vue（vuejs/core）、svelte、solid-js（solidjs/solid）等。styled-jsx（vercel/styled-jsx）和 next（vercel/next.js）是两个仓库，已分别核实。
- star 是搜索时刻的值，与下载窗口不是同一天。

## 4. 补充项与排除项理由
进入前 10 的「agent 补充项」（`added_by_agent=yes`）：
- B：**goober**（npm search keywords:css-in-js 命中，真实 CSS-in-JS 运行时；87M 月下载，见偏差说明）、**stylus**（与用户已给的 sass/less 同属预处理器，15.8M 超过 unocss/panda/stylex）。
- C：**@base-ui/react**（@mui/base 与 @base-ui-components/react 的继任者，MUI 团队）、**react-aria-components**（Adobe；HeroUI 的底层）、**@kobalte/core**（SolidJS 无样式组件库）、**@headlessui/vue**（@headlessui/react 的 Vue 版，DOM 输出不同，按独立库计）、**reka-ui**（原 radix-vue，shadcn-vue 与 @nuxt/ui 的底座）。
- A 没有补充项进入前 10（用户候选里 lit、preact 等都入选）。

查过但没补进排名（全部在 `rankings_all.csv`，`status` 列有原因）：
- A：`vite`、`@vitejs/plugin-react` 是构建工具/插件；`react-router`（349.7M，v7 有 framework 模式，但 npm 描述为 "Declarative routing for React"，主体仍是路由库，**按任务书「主要是路由」规则排除**；**边界案例：若算框架，则排第 3**）；`@tanstack/react-start`（66.97M，npm 描述 "Modern and scalable routing for React applications"，依赖 @tanstack/react-router，同样按路由规则排除；**边界案例：若算框架则排第 6，@angular/core 会被挤到第 11**）；`react-native` 非 DOM；`@vue/compat` 是 vue 的兼容构建；`@remix-run/react`（4.07M，v2 遗留，Remix 3 已转向，未进前 10）、`gatsby` 1.43M、`@builder.io/qwik` 0.30M、`ember-source` 1.75M、`@analogjs/platform` 0.19M、`@solidjs/start` 1.15M、`@stencil/core` 9.1M（#13，编译器生成 web components）、`@docusaurus/core` 8.9M、`vitepress` 8.5M、`@11ty/eleventy` 1.29M 等均不够前 10。
- B：`postcss`（1,892.8M，PostCSS 是 CSS 处理基础设施，作者很少把它当「样式方案」选；排除）、`@tailwindcss/postcss`、`@tailwindcss/cli`（tailwind 子包）、`sass-embedded`（49.8M，sass 的另一种发行形态，按 sass 家族不重复计）、`@emotion/styled`/`@emotion/css`/`@mui/styled-engine`（emotion/MUI 子包）、`@unocss/core`、`@chakra-ui/styled-system`、`node-sass`（npm 已标 deprecated）。**daisyui**（6.4M）：它是 Tailwind 插件，只提供 class 名和主题，没有 JS 组件，归 B；在 C 列表里的同名行记为 excluded（避免重复）。windicss 最近发布 2022-06，已停更。
- C：`shadcn`（79.96M，是复制代码的 CLI，没有运行时组件包，用户已指定用 @radix-ui/react-dialog 代表）；`radix-ui`（125.5M，同仓库的统一再导出包，不重复计）；`@base-ui-components/react`（已改名 @base-ui/react，npm 标 deprecated）；`@mui/base`（deprecated，被 @base-ui/react 取代）；`@material-ui/core`（deprecated 旧名）；`@nextui-org/react`（deprecated，改名 **@heroui/react**，用户候选已用新名）；`@nuxt/ui-pro`（并入 @nuxt/ui）；`@mui/system`、`@mui/icons-material`、`@mui/lab`、`@mui/x-data-grid`、`@ant-design/icons`/`cssinjs`/`pro-*`、`@mantine/hooks`、`@element-plus/icons-vue`、`@primevue/core`、`@primeuix/themes`、`@react-spectrum/button`、`@adobe/react-spectrum`（react-aria 同仓库）：子包/插件，不重复计；`react-native-web`（RN 兼容层）；`@shadcn/ui`（2023 年的非官方旧包）。`@mui/joy`（0.75M，beta 最后发布 2025-03）、`@fluentui/react-components`（2.8M）、`@carbon/react`（0.80M）、`@blueprintjs/core`（1.7M）、`ng-zorro-antd`（1.06M）、`@ng-bootstrap/ng-bootstrap`（3.5M）、`@ionic/core`（2.8M）、`@douyinfe/semi-ui`（0.15M）、`@arco-design/web-vue`（0.12M）、`bootstrap-vue`（1.1M，2022 停更）、`flowbite`（3.6M）、`semantic-ui-react`（1.4M，2023 停更）等都在前 10 之外。
- 用户候选的实际状况：`element-ui` 未被 npm 标 deprecated，但最后发布 2023-08（Vue 2 EOL），808k；`ant-design-vue` 最后发布 2024-11；`layui` 32k；`@heroui/react` 现为 v3；vuetify 只有一个包名，v2/v3/v4 下载量合并计。

## 5. 口径选择（对排名有决定性影响）
1. **@radix-ui/react-dialog 代表 shadcn/ui**（用户指定）：只算这一个 primitive 包的下载（430.7M），其他 radix 包（popover、select 等）和 `radix-ui` 统一包不叠加；shadcn/ui 本身没有运行时包，`shadcn` CLI 下载量不代表使用量。若把 radix-ui 统一包（125.5M）也算进来，数字会翻倍以上，但排名第 1 不变。
2. **headless 库是否算「UI 组件库」**：按用户规则（含 @headlessui/react、radix）计入，所以前 10 里有 7 个无样式库：@radix-ui/react-dialog、@base-ui/react、@headlessui/react、react-aria-components、@kobalte/core、@headlessui/vue、reka-ui（见第 2 节补充视图）。〔main agent 更正：原文误写为 6 个〕
3. **@headlessui/react 与 @headlessui/vue**：分别计入（不同框架实现，DOM 不同），两者 star 取同一个 monorepo 的数字。
4. **@mui/material vs @mui/joy**：只算 @mui/material；@mui/joy 在 beta 且 2025-03 之后未发布。@mui/material 的 MUI 家族子包不叠加。
5. **react-router / @tanstack/react-start 不算框架**（见上，边界案例，若 main agent 认为应计入，A 类前 10 会变）。
6. **sass 家族**：sass（JS 纯实现，默认）与 sass-embedded（原生二进制发行）只计 sass。
7. **vuetify / primevue / quasar** 等的多大版本合并计；**@nextui-org/react → @heroui/react** 只计新名。
8. **lit** 视为框架（web components 库，用户候选）；**jquery** 视为框架（用户候选）。
9. **stylus、goober** 因为按下载量进入前 10 而被计入 B；jss（#11）、stylex（#12）紧随其后。排名是机械的下载量排序，包含「被依赖推高」的包，见下节。

## 6. 下载量偏差说明
npm 下载量统计的是 registry tarball 请求次数，不是「使用该技术的网站数」。实测和推测如下（依赖关系来自各包最新版 manifest 的 `dependencies`/`peerDependencies`，见 `data/raw_api/dependents_probe.json`；registry 不提供 dependents 数量 API，npm 网页的 dependents 页面也未抓取，所以 **各包的反向依赖总数「拿不到」**，下面只列已验证的依赖关系）：
- **styled-jsx（368M）**（实测）：`next` 最新版把 `styled-jsx@5.1.6` 写在 `dependencies` 里，每次安装 next 都会连带下载。使用 next 的项目绝大多数不会真的写 `<style jsx>`，所以 368M 远高于真实使用；它的下载量与 next（399.7M）是同一量级，印证了这一点（推测）。
- **@emotion/react（126M）**（实测）：`@mui/material`、`@mui/system`、`@mui/styled-engine` 把 `@emotion/react`/`@emotion/styled` 作为 peerDependencies，`@chakra-ui/react` 也要求 `@emotion/react`，`react-select` 把它放在 `dependencies`。装 MUI/Chakra/react-select 的项目都会带上它。
- **goober（87M）**（实测）：`react-hot-toast` 的 `dependencies` 含 `goober`；推测 goober 大部分下载来自 react-hot-toast 的安装而非开发者主动选用，所以它的真实「直接使用」远低于 87M。
- **sass（193M）**（实测）：`next` peer、`vite` peer（与 less、stylus 同）、`sass-loader` peer；同时构建链（vue-cli、各种脚手架、storybook 模板、CI 中的 gulp-sass 等）广泛安装。sass 是构建时工具，生成的页面里没有任何 sass 痕迹。`less`（63.6M）、`stylus`（15.8M）同理，`less-loader`、`stylus-loader`、`vite` 把它们列为 peerDependencies；stylus 15.8M 里有大量是老 Vue/webpack 脚手架的遗留（推测）。
- **tailwindcss（812M）** 另有 `@tailwindcss/postcss`（258.7M）、`@tailwindcss/cli`（19.4M）、`@nuxt/ui`（`dependencies:tailwindcss`）、`@heroui` 等依赖；还会被 shadcn 模板、各种 starter 拉取（实测依赖，影响幅度为推测）。
- **@radix-ui/react-dialog（431M）**（实测）：`cmdk`、`vaul`、统一包 `radix-ui`（1.3.4 版依赖 react-dialog）都把它放在 `dependencies`；shadcn 的 Dialog/Sheet/Command/Drawer 全部走它，所以一个 shadcn 项目会多次触发下载。它的下载量不能直接解读为「使用 radix 的站点数」，也不能与 antd/MUI 的「整库」下载量直接比较，因为它只是 Radix 众多 primitive 中的一个。
- **@base-ui/react（138M）**（推测）：@mui/material 最新版 manifest 里**没有**依赖 @base-ui/react（我查了），所以它的高下载量来自其他途径（推测：shadcn 新增的 Base UI 风格模板、其他库依赖，未验证）。
- **react-aria-components（38.9M）**（实测依赖）：`@heroui/react` 以 peerDependencies 要求它；react-spectrum 全家共用。**@kobalte/core（29.9M）**、**reka-ui（14.8M）**：`@nuxt/ui` 与 `shadcn-vue` 依赖 reka-ui（实测）；kobalte 的下游（如 solid 的 shadcn 移植）未验证（推测）。
- **react（1.18B）/ preact（265M）/ jquery（76M）**：react 被几乎所有 React 库 peer 依赖；preact 常被库作为 compat 依赖或 vite/next 生态拉取（推测）；`jquery` 被 `jquery-ui`（`dependencies:jquery`）、`bootstrap-vue` 生态、datatables/select2 等老插件和测试工具拉取（实测 jquery-ui 依赖；其余为推测），而真实站点里的 jQuery 大量通过 CDN 或站内静态拷贝引入，**不计入 npm**。
- **@angular/core（37M）** 偏低的原因（推测）：Angular 项目数量不如 React 多，且企业项目多用内部镜像/私有 registry，不计入公共 npm 统计。
- **CDN / 静态引用不计入**：jquery、bootstrap、alpinejs、htmx.org、layui 等经常直接 `<script src=CDN>` 引用；所以 alpinejs（5.0M）、htmx.org（2.4M）、layui（32k）、bootstrap（35.6M）都被低估（推测）。layui 主要通过官网/Gitee 下载，npm 数字几乎没有代表性。
- **镜像源不计入**：国内项目（Element、Ant Design Vue、Vant、Layui、TDesign、Arco、Element Plus 等）常用 npmmirror（淘宝镜像）或公司私有源，这些下载不会出现在 registry.npmjs.org 的统计里，所以国内主流库在本榜靠后（推测，与 element-plus 仅 3.9M 一致，但我没有镜像的数据来验证）。
- **CI 重复安装**：每次 CI 构建 `npm install` 都计一次，依赖多的项目和活跃 monorepo 放大下载量；同一个 tarball 的版本发布高峰期（如 `@mantine/core`、`@ark-ui/react` 发布频繁）也有放大效果（推测）。
- **下载量与 DOM 可见性**：postcss、sass、less、stylus 这类构建时工具，页面上看不到其痕迹；styled-jsx、goober、emotion 在 DOM 上表现为 class 名哈希或 `<style>` 标签（见后续步骤的实测）。因此本排名更适合当作「技术是否主流」的粗筛，不是站点占有率。

## 7. 异常与注意事项
- 本榜的下载量窗口是 30 天（2026-11-10 至 2026-12-09，含首尾两天），不是自然月。〔更正：原写「29 天」，报告 agent 2026-12-11 应审稿意见更正；排名和下载量数字不受影响。〕
- 候选 `@tdesign/components`、`@heroui/react-rsc`、`@chakra-ui/react-vue` 不存在（404）。
- `@base-ui-components/react`、`@nextui-org/react`、`@mui/base`、`@material-ui/core`、`@nuxt/ui-pro`、`node-sass` 被 npm 标 deprecated，已写明替代名。
- `@vue/compat`、`@solidjs/start` 等行 star 取自同一仓库；没有的写 NA。
- 6 个仓库的 star 来自 ungh.cc（第三方镜像），其余来自 GitHub 搜索 API。

## 8. main agent 口径决定（2026-12-11，覆盖上文冲突之处）
1. A 类：`@tanstack/react-start` 计入元框架（TanStack Start 是全栈框架，路由库是 @tanstack/react-router，npm 描述沿用 router 文案不作判断依据）。A 前 10：react, next, preact, vue, jquery, @tanstack/react-start, solid-js, astro, svelte, lit。@angular/core 降为第 11。star 15,513 为 TanStack/router 整仓库（实测，GitHub 搜索 API）；`added_by_agent=yes`，理由写在 `add_reason`。上文第 2、4、5 节里「若算框架…」的边界说法以本节为准。
2. `react-router` 不计。补充核实（实测，2026-12-11 03:11 UTC，窗口 2026-11-10~2026-12-09）：framework 模式专用包 `@react-router/dev` 月下载 19,647,518，与 main agent 的数字一致；它低于 @angular/core（37.4M）和 @sveltejs/kit（21.9M），即使按 framework 模式算也排不进前 10（约第 13）。已写入 `rankings_all.csv`（status 为 excluded）。
3. 每类第 11 名为「边界组」，也列在 `rankings.csv`（rank=11，notes 以 `boundary` 开头）：A=@angular/core（37.35M，star 101,679），B=jss（12.78M，star 7,039；**核实：jss 确为 B 第 11**，在 @vanilla-extract/css 15.23M 之后、@stylexjs/stylex 11.74M 之前），C=@angular/material（14.42M，star 25,051，angular/components 整仓库）。
