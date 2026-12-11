# 实验 01-build：发版/重构建对导航区 DOM 定位信号的影响

日期：2026-12-11 · 执行：构建稳定性实验子 agent · 数据：`captures/`（132 次采集）、`diffs/`（115 组对比）

标注约定：**实测**指本实验采集数据直接得出；**源码+复算**指读了构建工具源码，并按源码公式从源文件重新算出标识，与浏览器采集值逐一比对一致（`diffs/hash-formula-verification.md`，45/45 一致）；**推测**指没有实测的推断。

---

## 1. 结论速览

| # | 结论 | 依据 |
|---|---|---|
| C1 | **构建本身是确定的**。9 个方案在源码不变时重复构建（B0 vs B0'）：prod 产物逐字节一致，导航区 26 个元素的 class、id、data-*、aria-* 全部无变化。dev server 重启后（第一次冷启动、依赖缓存为空，第二次缓存为热）也无变化。两次完整运行相隔约 5 分钟，102 组采集与产物比对全部一致。换一个绝对路径的拷贝再构建（B0reloc），9/9 方案产物逐字节一致。 | 实测 |
| C2 | **改无关组件的样式（B1）不影响导航区**。9 个方案在 prod、dev 下均为 0 变化，虽然 prod 的 JS/CSS 包哈希都变了。 | 实测 |
| C3 | **改导航组件自身的样式（B2）**：CSS Modules 默认配置下，被改的 `.module.css` 里所有类名都变（TopNav 14/14 token，整个区域 50%）。Vue scoped 在 **prod** 下，被改 SFC 的所有元素 `data-v-*` 都变（TopNav 13/14，区域 46.4%），class 本身不变。styled-components 与 emotion 只变 CSS 改动的那个元素的 1 个类（区域 1.9% / 3.8%），styled 的 `sc-` componentId 保持不变。Tailwind 只变被改的那个 utility token（1/79）。CSS Modules 自定义 pattern、Lightning CSS、Svelte、Vue `componentIdGenerator:'filepath'` 均为 0。另一个组件（SideMenu）在所有方案下都是 0。 | 实测 |
| C4 | **dev 和 prod 的差异只出现在 Vue**：同一份源码，dev 与 prod 的 `data-v-*` 100% 不同（28/28）。Vue 在 dev 下对 B2/B3 完全不敏感，在 prod 下敏感。其余 8 个方案 dev 与 prod 的类名完全相同。 | 实测 + 源码+复算 |
| C5 | **非视觉改动也会改变标识（B3）**：CSS Modules 默认配置下，在样式文件里加一行注释，TopNav 全部类名都变（哈希和行号都变）。Vue prod 下，在 `<script setup>` 里加一行 JS 注释，TopNav 的 data-v 就变。styled-components 下，在前面插入一个从未渲染的 styled 组件，导航区 52/52 token 全变，且 26 个旧单类选择器里有 11 个改指到了**别的元素**（误命中，不是失效）。emotion、Tailwind、Svelte 以及基于路径哈希的两个 CSS Modules 变体均为 0。 | 实测 |
| C6 | **构建时的 cwd 会进入哈希**：CSS Modules 字符串 pattern（generic-names）和 Svelte 都以 `process.cwd()` 为相对路径基准。从上级目录执行 `vite build <root>` 后，所有作用域类名都变（100% / 48.1%）。Vue、Lightning CSS、CSS Modules 默认配置不受影响。 | 实测 + 源码+复算 |
| C7 | **id（手写静态）、data-testid、aria-*、href、type 以及 ariaSnapshot（role+name 树）在全部 115 组对比中 0 变化。** | 实测 |
| C8 | 开着的页面经 HMR 热更新时，styled-components 会给被重新执行的模块分配新的 componentId（B2：TopNav 26/26 token 变化，冷构建只变 1 个）。其他方案在 HMR 下与冷构建结果一致。 | 实测 + 源码+复算 |

---

## 2. 方法

### 2.1 页面与方案
各方案都渲染同一棵 DOM：`TopNav`（`<header>`：品牌链接，`<nav id="main-nav" aria-label="Main">` 内 4 个链接，Home 为当前项 `aria-current="page"`，外加 1 个 `button[data-testid=topnav-signin]`），`SideMenu`（`<aside data-testid="sidemenu">` > `<nav id="side-nav" aria-label="Sidebar">`，5 个菜单项，Orders 为当前项），`Content`（h1 + 3 个按钮），以及**无关组件** `Footer`。导航区共 26 个元素（TopNav 13 个，SideMenu 13 个），每个元素带 11 个其他属性（href×10、type×1）、2 个 id、2 个 data-testid、4 个 aria-*。

| variant | 技术 | 配置要点 |
|---|---|---|
| react-cssmodules | React + CSS Modules | Vite 默认（`css.transformer:'postcss'`，不设 generateScopedName） |
| react-styled | React + styled-components | **不用** babel/SWC 插件（plugin-react v6 用 oxc，默认没有 babel） |
| react-emotion | React + **@emotion/styled**（@emotion/react 作为 peer 安装） | 与 styled 方案组件代码逐行相同，只换 import；不用 @emotion/babel-plugin |
| vue-scoped | Vue 3 SFC `<style scoped>` | @vitejs/plugin-vue 默认选项 |
| react-tailwind | React + Tailwind v4 | `@tailwindcss/vite` |
| react-cssmodules-pattern（加分项） | 同 cssmodules | `css.modules.generateScopedName: '[name]__[local]___[hash:base64:5]'` |
| react-cssmodules-lightningcss（加分项） | 同 cssmodules | `css.transformer: 'lightningcss'`（Lightning CSS 默认 pattern） |
| svelte-scoped（加分项） | Svelte 5 scoped `<style>` | vite-plugin-svelte 默认选项 |
| vue-scoped-filepath（加分项） | 同 vue-scoped | `vue({ features: { componentIdGenerator: 'filepath' } })` |

### 2.2 构建状态（全部由 `variants/<v>/patches.mjs` + `scripts/apply-state.mjs` 生成，不手工改）
`apply-state` 先把补丁涉及的文件恢复为 `.pristine/` 中的 B0 快照，再做精确字符串替换（每个 `from` 必须恰好出现 1 次）。只有内容确实不同的文件才会被写入。B1、B2、B3 都是**相对 B0 的独立改动**，不累加。

| 状态 | 内容 |
|---|---|
| B0 | 原始源码 |
| B0'（文件名 `B0p`） | 不改源码，再构建一次（prod），或重启 dev server（dev） |
| B1 | 只改 Footer 背景色（CSS 方案：`#f3f4f6→#e5e7eb`；Tailwind：`bg-gray-100→bg-gray-200`） |
| B2 | 只改 TopNav 根元素背景色（`#1f2937→#111827`；Tailwind：`bg-gray-800→bg-gray-900`），结构和文字不变 |
| B3（加分项） | 对导航组件源码做非视觉改动：styled/emotion 在 TopNav 的 styled 定义之前插入一个从未渲染的 `Badge = styled.span`。CSS Modules 在 `TopNav.module.css` 开头加一行 CSS 注释。Vue/Svelte 在 `<script>` 里加一行 JS 注释。Tailwind 在 `TopNav.jsx` 开头加一行 JS 注释 |
| B0cwd（加分项，prod） | B0 源码，从 `experiments/01-build/` 执行 `vite build variants/<v>`，即 cwd 不等于项目根 |
| B0reloc（加分项，prod） | B0 源码拷贝到另一个绝对路径（会话临时目录）后构建；`node_modules` 用符号链接指回原目录 |

### 2.3 模式与采集
- **prod**：先 `vite build`，再 `vite preview --strictPort --host 127.0.0.1`，每个状态都重新构建一次。
- **dev**：`vite` dev server。B0 冷启动（先删 `node_modules/.vite`）。B0' 是重启。B1/B2/B3 是先打补丁再启动新的 dev server。
- **dev-hmr**（加分项）：同一个 dev server、同一个已打开的页面，依次打 B1 补丁（再还原）、B2 补丁。用 computed-style 探针轮询，等 HMR 更新到页面后再等 1 秒，然后在**不刷新**的情况下采集。所有 HMR 更新都没有触发整页刷新（reloads=0）。
- 采集脚本 `scripts/capture.mjs`：全局 Playwright 1.63（Chromium 158.0.8127.88），每个状态都开**新 context**，`goto(waitUntil:'networkidle')` 后再等 1000 ms。区域用结构选择器定位（第一个 `<header>` 和第一个 `<aside>`，不依赖 class），对两者及全部后代按 CONVENTIONS.md 格式记录 `path`（`tag:nth-child(n)` 链，不含 class 和 id）、`tag`、`id`、`classes`、`attrs`（除 class/id 外的全部属性）、`text`（元素自身的文本节点），另加 `component` 字段。同时保存整页 `page.content()` 到 `<build>.html`，以及 `locator('body').ariaSnapshot()` 到 `<build>.aria.yml`。
- **补丁生效校验**：每次采集都会记录 header、aside、footer 的 computed backgroundColor 等探针。B1 只有 footer 的颜色变，B2 只有 header 的颜色变，全部 132 次采集都符合预期（脚本逐一核对），console error 为 0（见各 `captures/*/*/*.json` 的 `probes`、`meta`）。
- 端口：variant i 的 dev 用 5100+2i，preview 用 5101+2i（实际用到 5100–5117）。进程以独立进程组启动，用完按进程组关闭；结束后已确认没有残留进程。

### 2.4 对比（`scripts/compare.mjs`）
- 按 `path` 对齐，所有对比中 26/26 元素都能对齐，没有结构或文本变化。
- 各属性族的变化率 = B0 侧该族信号中「在对比侧消失或值改变」的个数 ÷ B0 侧该族信号总数。class 按 token 计。属性族分为：class token、id、`data-v-*`、其他 `data-*`、`aria-*`、其他属性。还另外统计了「class 发生变化的元素」占比。
- 对 class 和 `data-v-*`，按元素内位置把消失的 token 与新出现的 token 配对，列出 `from → to` 映射。
- 选择器存活（只在区域内评估）：把每个 B0 元素的完整 class 列表当作 `.a.b` 选择器，把每个 B0 token 当作 `.tok` 单类选择器，看对比侧命中的元素集合是否相同，结果分为「相同」「失效（0 命中）」「改变（其中只命中错误元素）」三类。
- 同时比对 prod `dist/` 每个文件的 sha256，以及 ariaSnapshot 文本是否完全相同。

复现：
```bash
cd experiments/01-build && pnpm install --frozen-lockfile
node scripts/run-experiment.mjs --modes prod,dev,controls,hmr            # 默认跑 5 个主方案
node scripts/run-experiment.mjs --modes prod,dev,controls,hmr react-cssmodules-pattern react-cssmodules-lightningcss svelte-scoped
node scripts/run-experiment.mjs --modes prod,dev,controls vue-scoped-filepath
node scripts/compare.mjs && node scripts/pivot.mjs
GENERIC_NAMES_NODE_MODULES=<含 generic-names@4.0.0 与 loader-utils@3.3.1 的目录> node scripts/verify-hash-formulas.mjs
node scripts/cross-run-check.mjs <上一轮 captures 的备份> captures diffs/cross-run-determinism.json
```

---

## 3. 版本（npm view 查到的 latest，均已核对 lockfile `pnpm-lock.yaml`）

| 包 | 版本 | 备注 |
|---|---|---|
| vite | 8.4.2 | 2026-12-08 发布；内置 rolldown 1.4.0，并内联打包 postcss-modules 9.1.4、generic-names 4.0.0、loader-utils 3.3.1、string-hash 1.1.3 |
| @vitejs/plugin-react | 6.3.1 | 用 oxc 转换 JSX / Fast Refresh，默认无 babel |
| react / react-dom | 19.3.1 | |
| styled-components | 6.7.0 | 依赖 stylis 4.3.6 |
| @emotion/styled / @emotion/react | 11.14.1 / 11.14.0 | 选用 **@emotion/styled** API；依赖 @emotion/serialize 1.3.3、@emotion/hash 0.9.2、@emotion/cache 11.14.0 |
| vue / @vue/compiler-sfc | 3.5.47 | |
| @vitejs/plugin-vue | 6.1.1 | |
| tailwindcss / @tailwindcss/vite | 4.3.5 / 4.3.5 | |
| svelte | 5.60.2 | 加分项 |
| @sveltejs/vite-plugin-svelte | 7.3.3 | 加分项 |
| lightningcss | 1.33.0 | 作为 vite 的依赖，用于加分项 |
| postcss | 8.5.34 | |
| 运行环境 | Node 22.23.5，pnpm 10.28.0，Playwright 1.63.0，Chromium 158.0.8127.88 | |

---

## 4. 汇总表（实测；完整版见 `diffs/summary.md`，生成脚本 `scripts/pivot.mjs` 输出到 `diffs/pivot.md`）

### 表 A：主矩阵（方案 × 模式 × 对比）
单元格是 class token 变化率（变化数/B0 token 总数）；Vue 方案追加 `dv` = `data-v-*` 变化率。`0` 表示没有变化。**id、其他 data-*、aria-* 在所有单元格里都是 0**（各族总数：id 2、data-testid 2、aria 4、其他属性 11）。

| variant | prod B0 vs B0' | prod B0 vs B1 | prod B0 vs B2 | dev B0 vs B0'(重启) | dev B0 vs B1 | dev B0 vs B2 |
|---|---|---|---|---|---|---|
| react-cssmodules | 0 | 0 | **50.0%** (14/28) | 0 | 0 | **50.0%** (14/28) |
| react-styled | 0 | 0 | **1.9%** (1/52) | 0 | 0 | **1.9%** (1/52) |
| react-emotion | 0 | 0 | **3.8%** (1/26) | 0 | 0 | **3.8%** (1/26) |
| vue-scoped | 0 / dv 0 | 0 / dv 0 | 0 / dv **46.4%** (13/28) | 0 / dv 0 | 0 / dv 0 | 0 / dv 0 |
| react-tailwind | 0 | 0 | **1.3%** (1/79) | 0 | 0 | **1.3%** (1/79) |
| react-cssmodules-pattern (加分) | 0 | 0 | 0 | 0 | 0 | 0 |
| react-cssmodules-lightningcss (加分) | 0 | 0 | 0 | 0 | 0 | 0 |
| svelte-scoped (加分) | 0 | 0 | 0 | 0 | 0 | 0 |
| vue-scoped-filepath (加分) | 0 / dv 0 | 0 / dv 0 | 0 / dv 0 | 0 / dv 0 | 0 / dv 0 | 0 / dv 0 |

按组件拆分 B2：CSS Modules 为 TopNav 14/14（100%）、SideMenu 0/14。Vue prod 的 dv 为 TopNav 13/14（第 14 个是 header 上 App 组件的 data-v，未变）、SideMenu 0/14。styled 为 TopNav 1/26，emotion 为 TopNav 1/13，Tailwind 为 TopNav 1/38；SideMenu 均为 0。区域级比率取决于 TopNav 与 SideMenu 的元素比例（本页是 13:13）。

### 表 B：加分对比
| variant | prod B0 vs B3（非视觉改动） | dev B0 vs B3 | live-HMR B0→B1 | live-HMR B0→B2 | dev/B0 vs prod/B0 | prod B0 vs B0cwd | prod B0 vs B0reloc |
|---|---|---|---|---|---|---|---|
| react-cssmodules | **50.0%** (14/28) | **50.0%** (14/28) | 0 | **50.0%** (14/28) | 0 | 0 | 0 |
| react-styled | **100.0%** (52/52) | **100.0%** (52/52) | 0 | **50.0%** (26/52) | 0 | 0 | 0 |
| react-emotion | 0 | 0 | 0 | **3.8%** (1/26) | 0 | 0 | 0 |
| vue-scoped | 0 / dv **46.4%** (13/28) | 0 / dv 0 | 0 / dv 0 | 0 / dv 0 | 0 / dv **100.0%** (28/28) | 0 / dv 0 | 0 / dv 0 |
| react-tailwind | 0 | 0 | 0 | **1.3%** (1/79) | 0 | 0 | 0 |
| react-cssmodules-pattern | 0 | 0 | 0 | 0 | 0 | **100.0%** (28/28) | 0 |
| react-cssmodules-lightningcss | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| svelte-scoped | 0 | 0 | 0 | 0 | 0 | **48.1%** (26/54) | 0 |
| vue-scoped-filepath | 0 / dv 0 | 0 / dv 0 | 未测 | 未测 | 0 / dv 0 | 0 / dv 0 | 0 / dv 0 |

### 表 C：确定性对照（prod `dist/` 是否逐字节一致）
| variant | B0' | B0cwd | B0reloc | B1 | B2 | B3 |
|---|---|---|---|---|---|---|
| react-cssmodules | true | true | true | false | false | false |
| react-styled | true | true | true | false | false | false |
| react-emotion | true | true | true | false | false | false |
| vue-scoped | true | true | true | false | false | false |
| react-tailwind | true | true | true | false | false | true |
| react-cssmodules-pattern | true | **false** | true | false | false | true |
| react-cssmodules-lightningcss | true | true | true | false | false | true |
| svelte-scoped | true | **false** | true | false | false | true |
| vue-scoped-filepath | true | true | true | false | false | true |

另外：ariaSnapshot(body) 在 115/115 组对比中完全一致。跨运行检查（第 2 轮约 03:09–03:14 UTC，第 3 轮约 03:14–03:18 UTC）：prod 34 组元素、dev 34 组元素、34 组 dist 清单全部一致（`diffs/cross-run-determinism.json`）。

### 选择器存活（区域内，实测）
- CSS Modules B2：14 个 class-list 选择器中 6 个仍命中原元素（SideMenu），8 个失效（TopNav），0 个误命中。
- styled B2：14 个中 13 个相同、1 个失效。单类选择器 `.sc-xxxx`（componentId）26 个中 25 个相同。
- **styled B3：14 个 class-list 选择器全部失效。26 个单类选择器中 15 个失效、11 个只命中别的元素**：componentId 整体后移一位，例如 `.sc-gtstiM` 在 B0 是品牌链接 `<a>`，在 B3 变成 `<header>`。
- Vue B2/B3：class 选择器 11/11 仍然有效（Vue 不改写 class，变的是 data-v）。

---

## 5. 关键示例（实测，摘自 `diffs/<variant>.md`）

| 方案 | 对比 | 变化（from → to） |
|---|---|---|
| CSS Modules 默认 | B2 | `_topnav_quhrs_1 → _topnav_1srxv_1`，`_link_quhrs_28 _current_quhrs_32 → _link_1srxv_28 _current_1srxv_32`（TopNav 的 8 个类名全部换哈希，行号后缀不变）；SideMenu 的 `_sidemenu_b76ci_1` 不变 |
| CSS Modules 默认 | B3（文件开头加一行注释） | `_topnav_quhrs_1 → _topnav_1kp80_2`（哈希变化，且所有行号 +1） |
| CSS Modules pattern | B0cwd | `TopNav-module__topnav___TXHTd → TopNav-module__topnav___TT5JS`（B1、B2、B3、B0reloc 下都不变） |
| Lightning CSS | 全部状态 | 始终为 `BxYKXW_topnav`、`TOmqhW_sidemenu` |
| styled-components | B2 | header `sc-bdnzsD evkUFC → sc-bdnzsD hOdahW`，只有动态类变化 |
| styled-components | B3（前面插入未使用的 `Badge`） | header `sc-bdnzsD evkUFC → sc-gtstiM OhTYL`；品牌链接 `sc-gtstiM → sc-dlnkXd`，即每个 componentId 后移一位 |
| styled-components | live-HMR B2 | header `sc-bdnzsD → sc-fKgIoP`：页面初始共 22 次 `styled()` 定义，加上 Footer HMR 执行 2 次、还原 2 次，TopNav 重新执行时 Header 得到第 27 号，与公式算出的 `sc-fKgIoP` 一致 |
| emotion | B2 | header `css-cdha0k → css-lkt015`；B3 不变。TopNav 与 SideMenu 的 `Item`（CSS 相同 `margin: 0;`）共用 `css-r44k6v`，说明类名只由内容决定，跨组件也会撞同一个类 |
| Vue scoped | prod B2 / B3 | TopNav 全部元素 `data-v-e91dbdd0 → data-v-e3f4deb0`（B2），或 `→ data-v-1d964c07`（B3，只在 script 里加了一行注释）；class `link current` 不变 |
| Vue scoped | dev，任意状态 | TopNav 始终是 `data-v-204343e1`；dev 与 prod 的映射为 `204343e1→e91dbdd0`（TopNav）、`d19fdb4e→629ddc8d`（SideMenu）、`7a7a37b1→4870cdbc`（App） |
| Vue filepath | prod，任意状态 | 始终是 `data-v-204343e1`，与 dev 相同 |
| Tailwind | B2 | `bg-gray-800 → bg-gray-900`（只这 1 个 token） |
| Svelte | 全部状态 / B0cwd | 始终是 `svelte-1x9ejxj`；B0cwd 下变为 `svelte-1tmtynp` |

---

## 6. 原因分析（读源码确认，并按公式从源文件复算；`scripts/verify-hash-formulas.mjs` 共 45/45 与浏览器采集值一致）

| 方案 | 标识的生成方式与哈希输入 | 依据（源码位置） | 状态 |
|---|---|---|---|
| CSS Modules（Vite 默认） | Vite 8.4.2 的 `css.transformer` 默认值是 `"postcss"`，CSS Modules 由内联的 postcss-modules 9.1.4 处理，Vite 不设置 generateScopedName。默认 `generateScopedNameDefault(name, filename, css)` 返回 `_${name}_${stringHash(hashPrefix+css).toString(36).slice(0,5)}_${lineNumber}`。**哈希输入是整个 .module.css 文件的文本**，不含路径；行号是 `.name` 首次出现所在的行。dev 与 build 走同一个 `compilePostCSS` | `vite/dist/node/chunks/node.js`（`_cssConfigDefaults`、`compilePostCSS`）；`chunks/build.js`（`makeDefaultScopedNameGenerator`、`string-hash`） | 源码+复算 |
| CSS Modules 字符串 pattern | 字符串 pattern 交给 generic-names 4.0.0 处理，`context` 默认是 `process.cwd()`。hash 内容为 `hashPrefix + path.relative(context, file) + "\0" + localName`，用 loader-utils 3.3.1 的 `interpolateName` 计算，`[hash:base64:5]` 默认算法是 xxhash64。**不含 CSS 内容，含相对 cwd 的路径**，所以改 cwd 类名就变 | `chunks/build.js`（`getScopedNameGenerator`、`require_generic_names`、`getHashDigest`） | 源码+复算（用同版本上游包复算） |
| Lightning CSS | Vite 传入 `projectRoot: config.root` 和 `cssModules:true`，默认 pattern 是 `[hash]_[local]`。`hash` = Rust `DefaultHasher`（SipHash-1-3）对「相对 projectRoot 的路径」求哈希，取 u32 后用自定义 base64 编码。**不含 CSS 内容，与 cwd 无关** | vite `compileLightningCSS`；lightningcss v1.33.0 `src/css_modules.rs`（`CssModule::new`、`fn hash`，从 GitHub tag 读取） | 源码+复算（`scripts/lib/lightningcss-hash.mjs`） |
| Vue scoped | `createDescriptor`：`descriptor.id = getHash(normalizedPath + (isProduction ? source : ''))`，`getHash` = sha256 前 8 位 hex，`normalizedPath` 是相对 `root` 的路径。**prod 包含整个 SFC 源码（template + script + style），dev 只含路径**。可用 `features.componentIdGenerator: 'filepath' / 'filepath-source' / function` 覆盖 | `@vitejs/plugin-vue/dist/index.mjs` 第 61–72、127 行；`index.d.mts` 中 `componentIdGenerator` 的注释写明默认为 dev 用 'filepath'、prod 用 'filepath-source' | 源码+复算 |
| styled-components | 静态类 componentId：`generateId(displayName)` 在没有 babel/SWC 插件时 displayName 为 undefined，name 取 `'sc'`，然后 `identifiers['sc']++`（**模块级全局计数器，按 styled() 调用顺序递增**），`componentId = 'sc-' + generateAlphabeticName(djb2(SC_VERSION + 'sc' + 计数))`。动态类：`generateAlphabeticName(phash(phash(phash(SEED, SC_VERSION), componentId), css))`，即由 componentId 与本次渲染插值后的 CSS 字符串决定。**与文件路径无关，与定义顺序和 CSS 内容有关**；dev 与 prod 相同 | `styled-components/dist/styled-components.browser.esm.js.map` 中的原始源码：`models/StyledComponent.ts`（generateId）、`models/ComponentStyle.ts`、`utils/hash.ts`、`utils/generateAlphabeticName.ts` | 源码+复算（componentId 与动态类都复算一致） |
| emotion | `serializeStyles` 计算 `name = murmur2(styles) + identifierName`；`identifierName` 只来自 `label:` 声明，没有 babel 插件时为空。类名 = `${cache.key}-${name}`，默认 key 为 `css`。**只由 CSS 文本决定**，与定义顺序、路径、dev/prod 都无关 | `@emotion/serialize/src/index.ts`、`@emotion/hash`（murmur2）、`@emotion/styled/src/base.tsx` 第 75–153 行 | 源码+复算 |
| Svelte 5 | 编译器默认 `cssHash = ({css, filename, hash}) => 'svelte-' + hash(filename ?? css)`。有 filename 时**只用文件名**，而 filename 在 `state.adjust` 中被处理成相对 `rootDir`（默认 `process.cwd()`）的路径；vite-plugin-svelte 7.3.3 没有设置 rootDir 或 cssHash | `svelte/src/compiler/validate-options.js`（rootDir、cssHash）；`state.js`（`adjust`）；`utils.js`（`hash`）；`vite-plugin-svelte/src/utils/options.js` | 源码+复算 |
| Tailwind v4 | `@tailwindcss/vite` 的 transform hook 只匹配 CSS 模块（`.css`、`&lang.css`），不改写 JSX/HTML 中的 class。DOM 里的 token 就是源码字面量，改样式等于改 token | `@tailwindcss/vite/dist/index.mjs`（transform filter） | 源码确认 + 实测 |
| React（plugin-react 6.3.1） | 用 oxc 做 JSX/Refresh 转换，不注入任何 DOM 属性；dev 与 prod 的 DOM 属性完全相同 | `@vitejs/plugin-react/dist/index.js`；实测 dev→prod 为 0 | 源码 + 实测 |

由这些公式可以直接推出表 A、B 中的每一项。例如 B1 改的是 Footer 文件，而 Footer 的样式不在任何导航组件的哈希输入里，所以所有方案的导航区都不变。styled-components 的计数器按模块执行顺序递增，Footer 在 TopNav、SideMenu 之后执行，而且 B1 没有增加 styled 定义，所以也不影响导航区。

---

## 7. 结论（逐条标注）

1. **【实测】** 在 Vite 8 + rolldown 工具链下，同一份源码重复构建、重启 dev server、换绝对路径构建，导航区的所有定位信号都不变，prod 产物逐字节一致。构建过程没有引入随机性。「发版后类名变了」的原因是源码变了（某些方案下还包括构建 cwd 变了）。
2. **【实测】** 只改别的组件的样式（B1），9 个方案的导航区 class 和 data-v 都不变。
3. **【实测】** 改导航组件自身样式（B2）后导航区会变的方案：CSS Modules 默认配置（整个文件的类名都变）、Vue scoped（仅 prod，data-v 整组件变化）、styled-components 与 emotion（只变 CSS 改动元素的那 1 个类）、Tailwind（被改的 token）。不变的方案：CSS Modules 路径哈希（自定义 pattern、Lightning CSS）、Svelte、Vue `componentIdGenerator:'filepath'`。
4. **【实测】** dev 与 prod 的差异只出现在 Vue（dev 的 data-v 只含路径，prod 的含源码）。dev 下 Vue 对任何源码改动都稳定，prod 下 SFC 任意改动（包括一行 JS 注释）都会改变该组件所有元素的 data-v。**在 Vue dev server 上评估定位器稳定性会高估 prod 的稳定性。** 其余方案 dev 与 prod 的类名相同。
5. **【实测】** styled-components（无 babel/SWC 插件）的 `sc-` componentId 取决于全局定义顺序。在前面插入一个 styled 组件（即使从未渲染），导航区 100% 的 class token 都会变化。而且旧 componentId 会被**重新分配给别的元素**：11/26 个旧单类选择器静默命中错误元素，对 RPA 来说比失效更危险。HMR 重新执行模块时 componentId 同样会变。
6. **【实测】** emotion 的类名完全由内容决定：只有 CSS 改了的那个元素才变，定义顺序和非样式改动都不影响。但相同 CSS 的不同组件会共用同一个类（`css-r44k6v`），所以 emotion 类名不能用来区分组件。
7. **【实测】** CSS Modules 默认类名中的 `[local]` 部分（如 `_topnav_`）在 B2、B3 下保持不变，变的是 5 位哈希和行号。自定义 pattern 与 Lightning CSS 的哈希只与路径有关，不随样式变化，但自定义 pattern 会随构建 cwd 变化。
8. **【实测】** 手写的 `id`、`data-testid`、`aria-*`、`href`，以及 role+name 的 ariaSnapshot，在全部 115 组对比中 0 变化。
9. **【推测】** RPA/agent 定位策略建议：优先 role + accessible name、aria-*、data-testid、静态 id 和文本。CSS Modules 可以用 `[class*="_topnav_"]` 这类 local 名子串匹配（本实验中 local 部分始终保留，但若项目配置了不含 `[local]` 的 pattern 则不适用）。Vue/Svelte 可以用作者写的语义 class，避开 `data-v-*`、`svelte-xxxx`。styled-components/emotion 的哈希类不应作为定位依据。Tailwind utility 类会随视觉调整变化，也不宜使用。
10. **【推测，未测】** 使用 babel-plugin-styled-components / SWC 插件或 @emotion/babel-plugin 时，类名会带 displayName / label（例如 `TopNav__Header-sc-xxxx`），componentId 改为基于文件的哈希加文件内计数，对「前面插入组件」的敏感范围可能缩小到单个文件。webpack、Next.js、Nuxt、SSR 等工具链未覆盖，本结论不能直接外推。

---

## 8. 局限
- 单页、26 个元素的小样本。区域级比率取决于 TopNav 与 SideMenu 的元素占比，分组件的比率更有参考意义。B2 只改了一个颜色值，更大的改动可以由第 6 节的公式推出，但没有实测。
- 只覆盖 Vite 8.4.2 / rolldown 1.4.0 与表中各版本；只测了 Chromium，只在一台机器上运行。
- styled/emotion 都没有用编译期插件（plugin-react v6 默认没有 babel，这是现在 Vite 新项目的默认状态）。
- 选择器存活只在导航区内统计，区域外的命中没有计入，所以「失效」的选择器在整页上可能命中别处的元素。
- live-HMR 只覆盖 B1/B2，没有覆盖 vue-scoped-filepath。

## 9. 文件索引
- `variants/<v>/`：各方案项目（`src/`、`vite.config.js`、`patches.mjs`，`.pristine/` 是 B0 快照，`.build-state` 是当前状态）
- `scripts/run-experiment.mjs`（构建、起服务、采集）、`apply-state.mjs`（补丁）、`capture.mjs`（Playwright 采集）、`compare.mjs`（对比）、`pivot.mjs`（汇总表）、`verify-hash-formulas.mjs` 与 `lib/lightningcss-hash.mjs`（公式复算）、`cross-run-check.mjs`（跨运行确定性检查）
- `captures/<variant>/<mode>/<build>.{json,html,aria.yml}`，mode ∈ prod / dev / dev-hmr；`captures/<v>/prod/dist-manifests.json` 记录每个状态的产物 sha256
- `diffs/<variant>/<mode>/B0_vs_X.json`（含逐元素变化、token 映射、选择器存活）、`diffs/<variant>.md`（可读版）、`diffs/summary.{json,md}`、`diffs/pivot.md`、`diffs/hash-formula-verification.{json,md}`、`diffs/cross-run-determinism.json`
- `run-logs/`：每次 build、preview、dev 的输出（`*.log`，被仓库 .gitignore 忽略）
- 过程日志：`../../logs/exp-build.md`
