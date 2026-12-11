# 第 4 步：本地受控实验结果汇总

日期：2026-12-11。数据来源：`experiments/01-build/`、`02-auto-id/`、`03-upgrade/` 的 RESULTS.md、diffs/、captures/、`03-upgrade/results/compare.json`，以及 `logs/exp-build.md`、`exp-autoid.md`、`exp-upgrade.md`。

约定：
- **实测**：本实验采集数据直接得出；**源码+复算**：读了构建工具/库源码，并按公式从源文件重新算出标识，与浏览器采集值一致；**推测**：没有实测的推断。
- 比例都写成「变化数/分母」。分母很小（见第 5 节），不要把百分比当作总体估计。
- 本文所有数字来自上述文件。个别数字是从原始 JSON 重新数出来的，已在「核对记录」里写明算法。与 RESULTS.md 不一致的地方以原始数据为准，也记在「核对记录」里。

---

## 0. 一页摘要

### 实验 1：构建稳定性（Vite 8.4.2，9 个方案，单页 26 个导航元素）

1. **【实测】构建本身是确定的。** 9 个方案在源码不变时重复构建（B0 vs B0'），prod 产物逐字节一致，导航区 26 个元素的 class / id / data-* / aria-* 全部 0 变化；dev server 重启同样 0 变化。换绝对路径再构建（B0reloc）9/9 方案产物逐字节一致。
2. **【实测】改无关组件的样式（B1，只改 Footer 背景色）不影响导航区**：9 个方案 × prod/dev 共 18 个单元格全部 0 变化，尽管 prod 的 JS/CSS 包哈希都变了。
3. **【实测】改导航组件自身的一个背景色（B2）后，5 个主方案里 prod 下有 5 个变、dev 下有 4 个变。** CSS Modules 默认配置 14/28 个 class token 变（TopNav 14/14）；Vue scoped 只在 prod 变，13/28 个 `data-v-*` 变（dev 0/28）；styled-components 1/52、emotion 1/26、Tailwind 1/79。CSS Modules 自定义 pattern、Lightning CSS、Svelte、Vue `componentIdGenerator:'filepath'` 4 个加分方案均为 0。
4. **【实测】styled-components（无 babel/SWC 插件）在前面插入一个从未渲染的 styled 组件（B3），导航区 52/52 个 class token 全变，26 个旧单类选择器中 15 个失效、11 个改为命中别的元素。** 误命中比失效更危险。
5. **【实测】手写的 id、data-testid、aria-*、href，以及 role+name 的 ariaSnapshot，在全部 115 组对比中 0 变化。** 另外，构建时的 cwd 会进入哈希：CSS Modules 字符串 pattern 28/28、Svelte 26/54 的 class token 随 cwd 变化。

### 实验 2：自动 id（React 19.3.1，每库 1 个典型配置）

1. **【实测】刷新后，React 系 5 个来源的自动 id 都不变**：手写 useId 0/4、MUI 0/3、Radix 0/5、Headless UI 0/6、antd 0/5（初始状态）。**Element Plus 为 9/13**：`el-id-<随机前缀>-<序号>` 的前缀每次加载都变。
2. **【实测】在前面多渲染一个会消耗 id 的组件后，React 系 id 整体平移。** 初始状态 useId 4/4、MUI 3/3、Radix 5/5、Headless 6/6；antd 只有 1/5 变（Select 的 `_r_*` 变，`rc-tabs-N` 用独立计数器不变）。Element Plus 8/12。
3. **【实测】弹层重开（同一页面内 open1→open2）：Radix Select 的选项 id 2/8 变，Headless UI Listbox 的 option 2/10、Menu 的 menu-item 2/10 变**（每次打开重新挂载）。MUI、antd、Element Plus、手写 useId 0 变化。
4. **【实测】卸载再挂载：React 系自动 id 100% 变化**（计数器是模块级全局，不重置）。例如手写 useId 4/4、MUI 3/3、Radix 5/5、Headless 6/6、antd 5/5。
5. **【实测】useId 格式随 React 版本变**：18.x/19.0 为 `:r0:`，19.1 为 `«r0»`，19.2 起为 `_r_0_`（17.0.2 没有 useId）。dev 与 production 在全部 204 个对比单元格上数值一致。

### 实验 3：组件库大版本升级（React 18.3.1 / Vue 2.7.16、3.5.13；17 个交互目标）

1. **【实测】文字（getByText）和 role+name（getByRole exact）在 antd 的 3 个版本对、MUI 的 6 个版本对上全部存活（见 3.3 表）**：getByText 都是 17/17，role 在 antd 是 17/17、MUI 是 15/15，没有一次命中错元素。**Element UI→Element Plus 的 role+name 降到 13/17**（字体图标的私有区字符进入旧版本的可访问名，旧定位器带着该字符），getByText 仍 17/17。
2. **【实测】哈希/生成类基本不能跨版本使用**：MUI 含哈希类的 CSS 定位器 5→6、7→9 均 0/17（6→7 为 16/17）；antd 5→6 为 12/17。同版本重新加载则 17/17，说明它们「随版本变，不随加载变」。
3. **【实测】组件前缀类的存活取决于是否写了变体/状态类**：antd 4→5、5→6 为 17/17；MUI 7→9 只剩 10/17（v9 删除 10 个变体类，如 `MuiButton-containedPrimary`）；Element UI→Plus 为 13/17。注意这些 CSS 定位器里有 11–14/17 个靠 `:nth-child` 兜底才唯一（见第 5 节）。
4. **【实测】结构 XPath：antd 4→5 为 15/17、Element UI→Plus 为 15/17，失效的都是 portal 弹出层（Phones/Laptops）；MUI 17/17、antd 5→6 17/17。**
5. **【实测】antd 的 `data-menu-id` 含随机串，antd 4/5 每次加载都变（同版本重载 0/11），antd 6 同版本稳定（11/11）但跨版本 0/11。** ariaSnapshot：antd 与 MUI 所有版本对变化比例为 0；Element UI→Plus 为 0.35（initial）/0.407（expanded）。

---

## 1. 实验 1：构建稳定性

### 1.1 方法
- **版本**（`npm view` 取 2026-12-11 的 latest，均核对 lockfile）：vite 8.4.2（内置 rolldown 1.4.0）、@vitejs/plugin-react 6.3.1（oxc，默认无 babel）、react / react-dom 19.3.1、styled-components 6.7.0、@emotion/styled 11.14.1 / @emotion/react 11.14.0、vue 3.5.47、@vitejs/plugin-vue 6.1.1、tailwindcss 与 @tailwindcss/vite 4.3.5、svelte 5.60.2、@sveltejs/vite-plugin-svelte 7.3.3、lightningcss 1.33.0。Node 22.23.5，Playwright 1.63.0，Chromium 158.0.8127.88。
- **页面结构**：每个方案渲染同一棵 DOM。`TopNav`（`<header>`：品牌链接、`<nav id="main-nav" aria-label="Main">` 内 4 个链接、1 个 `button[data-testid=topnav-signin]`）、`SideMenu`（`<aside data-testid="sidemenu">` > `<nav id="side-nav" aria-label="Sidebar">`，5 个菜单项）、`Content`、无关组件 `Footer`。导航区共 26 个元素（TopNav 13 + SideMenu 13），其中 id 共 2 个、data-testid 2 个、aria-* 4 个、其他属性 11 个。
- **方案（9 个）**：5 个主方案（react-cssmodules 默认配置、react-styled、react-emotion、vue-scoped、react-tailwind）+ 4 个加分方案（react-cssmodules-pattern 自定义 `[name]__[local]___[hash:base64:5]`、react-cssmodules-lightningcss、svelte-scoped、vue-scoped-filepath 即 `componentIdGenerator:'filepath'`）。styled / emotion 都不用编译期插件。
- **构建状态**（由 `patches.mjs` 生成，B1/B2/B3 都是相对 B0 的独立改动，不累加）：
  - **B0**：原始源码。**B0'**：不改源码再构建一次（prod）/ 重启 dev server（dev；第一次冷启动、第二次缓存热）。
  - **B1**：只改 Footer 背景色（无关组件）。**B2**：只改 TopNav 根元素背景色（结构、文字不变；Tailwind 为 `bg-gray-800→bg-gray-900`）。
  - **B3（加分）**：对导航组件做非视觉改动。styled/emotion 在 TopNav 的 styled 定义之前插入一个从未渲染的 `Badge = styled.span`；CSS Modules 在 `TopNav.module.css` 开头加一行注释；Vue/Svelte/Tailwind 在 `<script>` / `TopNav.jsx` 里加一行 JS 注释。
  - **B0cwd（加分，prod）**：B0 源码，从上级目录执行 `vite build <root>`。**B0reloc（加分，prod）**：B0 源码拷贝到另一个绝对路径后构建。
- **模式**：prod（`vite build` + `vite preview`）、dev（`vite` dev server）、dev-hmr（同一 dev server、同一已打开页面，依次打补丁，不刷新；只对 8 个方案跑了，vue-scoped-filepath 未测）。
- **采集与对比**：每个状态新开 context，`networkidle` 后再等 1000 ms；区域用结构选择器（第一个 `<header>` 和第一个 `<aside>`）定位，对全部后代按 `path`（`tag:nth-child` 链，不含 class/id）对齐，所有对比中 26/26 元素都对齐。变化率 = B0 侧该族信号中「在对比侧消失或值改变」的个数 ÷ B0 侧该族信号总数；class 按 token 计。选择器存活：把每个 B0 元素的完整 class 列表当作 `.a.b` 选择器、把每个 B0 token 当作 `.tok` 单类选择器，看对比侧命中集合是否相同（相同 / 失效 / 命中别的元素）。
- **对照**：prod `dist/` 逐文件 sha256；ariaSnapshot（`body` 的 role+name 树）是否相同；第 2、3 轮跨运行确定性检查（`cross-run-determinism.json`，102 组一致）。
- 共 132 次采集、115 组对比；每次采集都校验补丁生效（B1 只有 footer 的 computed 背景色变，B2 只有 header 的变），console error 为 0。

### 1.2 汇总表

**表 1-A：class token / data-v 变化率（导航区，26 个元素）。** 单元格 = 变化 token 数/B0 token 总数；Vue 追加 `dv` = `data-v-*` 变化率。`0` = 无变化。**id、data-testid、aria-*、其他属性在表内所有单元格里都是 0。**

| 方案 | 模式 | B0 vs B0' | B0 vs B1（无关组件） | B0 vs B2（自身样式） | B0 vs B3（非视觉改动/前插定义） |
|---|---|---|---|---|---|
| react-cssmodules | prod | 0 | 0 | **14/28** | **14/28** |
| | dev | 0 | 0 | **14/28** | **14/28** |
| react-styled | prod | 0 | 0 | **1/52** | **52/52** |
| | dev | 0 | 0 | **1/52** | **52/52** |
| react-emotion | prod | 0 | 0 | **1/26** | 0 |
| | dev | 0 | 0 | **1/26** | 0 |
| vue-scoped | prod | 0 / dv 0 | 0 / dv 0 | 0 / dv **13/28** | 0 / dv **13/28** |
| | dev | 0 / dv 0 | 0 / dv 0 | 0 / dv 0 | 0 / dv 0 |
| react-tailwind | prod | 0 | 0 | **1/79** | 0 |
| | dev | 0 | 0 | **1/79** | 0 |
| react-cssmodules-pattern（加分） | prod / dev | 0 | 0 | 0 | 0 |
| react-cssmodules-lightningcss（加分） | prod / dev | 0 | 0 | 0 | 0 |
| svelte-scoped（加分） | prod / dev | 0 | 0 | 0 | 0 |
| vue-scoped-filepath（加分） | prod / dev | 0 / dv 0 | 0 / dv 0 | 0 / dv 0 | 0 / dv 0 |

按组件拆分（B2，prod）：CSS Modules TopNav 14/14、SideMenu 0/14；Vue `data-v` TopNav 13/14（第 14 个是 header 上 App 组件的 data-v，未变）、SideMenu 0/14；styled TopNav 1/26、SideMenu 0/26；emotion TopNav 1/13；Tailwind TopNav 1/38、SideMenu 0/41。区域级比率取决于 TopNav 与 SideMenu 的元素占比（本页 13:13）。

**表 1-B：其他对比（prod 除特别注明）。**

| 方案 | live-HMR B0→B1 | live-HMR B0→B2 | dev/B0 vs prod/B0 | B0 vs B0cwd（cwd≠root） | B0 vs B0reloc（换绝对路径） |
|---|---|---|---|---|---|
| react-cssmodules | 0 | 14/28 | 0 | 0 | 0 |
| react-styled | 0 | **26/52** | 0 | 0 | 0 |
| react-emotion | 0 | 1/26 | 0 | 0 | 0 |
| vue-scoped | 0 / dv 0 | 0 / dv 0 | 0 / dv **28/28** | 0 / dv 0 | 0 / dv 0 |
| react-tailwind | 0 | 1/79 | 0 | 0 | 0 |
| react-cssmodules-pattern | 0 | 0 | 0 | **28/28** | 0 |
| react-cssmodules-lightningcss | 0 | 0 | 0 | 0 | 0 |
| svelte-scoped | 0 | 0 | 0 | **26/54** | 0 |
| vue-scoped-filepath | 未测 | 未测 | 0 / dv 0 | 0 / dv 0 | 0 / dv 0 |

**表 1-C：选择器存活（只在导航区内评估；实测）。**

| 方案 / 对比 | class 列表选择器（`.a.b`） | 单类选择器（`.tok`） |
|---|---|---|
| CSS Modules B2 | 14 个中 6 相同、8 失效、0 误命中 | 14 个中 6 相同、8 失效 |
| styled B2 | 14 个中 13 相同、1 失效 | 26 个中 25 相同、1 失效 |
| **styled B3** | 14 个中 0 相同、14 失效 | **26 个中 0 相同、15 失效、11 改为命中别的元素** |
| styled live-HMR B2 | 14 个中 6 相同、8 失效 | 26 个中 11 相同、15 失效 |
| emotion B2 | 13 个中 12 相同、1 失效 | 13 个中 12 相同、1 失效 |
| Tailwind B2 | 13 个中 12 相同、1 失效 | 36 个中 35 相同、1 失效 |
| Vue B2 / B3（prod） | 11/11 相同 | 11/11 相同 |
| Svelte B0cwd | 14 个中 0 相同、14 失效 | 13 个中 11 相同、2 失效 |
| CSS Modules pattern B0cwd | 14 个中 0 相同、14 失效 | 14 个中 0 相同、14 失效 |

**表 1-D：prod `dist/` 是否逐字节一致。** B0'、B0reloc：9/9 方案一致；B1、B2：9/9 方案都不一致；B0cwd：只有 react-cssmodules-pattern 与 svelte-scoped 不一致；B3：react-cssmodules、react-styled、react-emotion、vue-scoped 不一致，其余 5 个一致（注释被打包器去掉）。ariaSnapshot 在 115/115 组对比中完全相同。

### 1.3 原因（哈希输入）

| 方案 | 标识的生成方式与哈希输入 | 确认方式 |
|---|---|---|
| CSS Modules（Vite 默认） | Vite 8.4.2 内联的 postcss-modules 9.1.4 默认 `_<local>_<stringHash(整个 .module.css 文本).toString(36).slice(0,5)>_<行号>`。**哈希输入是整个样式文件的文本，不含路径**；行号是类名首次出现的行 | 源码+复算 |
| CSS Modules 字符串 pattern | generic-names 4.0.0：`hashPrefix + path.relative(process.cwd(), file) + "\0" + localName`，xxhash64。**含相对 cwd 的路径，不含 CSS 内容** | 源码+复算（同版本上游包） |
| Lightning CSS | 默认 `[hash]_[local]`，hash = SipHash-1-3(相对 projectRoot 的路径)。不含内容，与 cwd 无关 | 源码+复算（读 v1.33.0 `css_modules.rs`，用 JS 重写哈希） |
| Vue scoped | `descriptor.id = sha256(相对 root 的路径 + (isProduction ? 整个 SFC 源码 : ''))` 前 8 位 hex。**prod 含整个 SFC（template + script + style），dev 只含路径**；`componentIdGenerator:'filepath'` 可覆盖 | 源码+复算 |
| styled-components | 无编译插件时 `componentId = 'sc-' + hash(版本 + 'sc' + 模块级全局计数器)`，计数器按 `styled()` 调用顺序递增；动态类由 componentId 与本次渲染的 CSS 字符串决定。**与路径无关，与定义顺序和 CSS 内容有关**；dev 与 prod 相同 | 源码+复算（读 .map 中的原始 TS） |
| emotion | `name = murmur2(styles) + identifierName`，类名 `css-<name>`，无 babel 插件时 identifierName 为空。**只由 CSS 文本决定**，与顺序、路径、dev/prod 无关 | 源码+复算 |
| Svelte 5 | `cssHash = 'svelte-' + hash(filename ?? css)`；filename 是相对 `rootDir`（默认 `process.cwd()`）的路径 | 源码+复算 |
| Tailwind v4 | `@tailwindcss/vite` 只处理 CSS 模块，不改写 JSX 里的 class；DOM 里的 token 就是源码字面量 | 源码确认 + 实测 |
| React（plugin-react 6.3.1） | oxc 转换 JSX/Refresh，不注入 DOM 属性 | 源码 + 实测 |

`verify-hash-formulas.mjs` 按上述公式从源文件重新算出标识，与浏览器采集值 45/45 一致。由公式可直接推出表 1-A：B1 改的是 Footer，其样式不在任何导航组件的哈希输入里，所以全部为 0；styled 的计数器按模块执行顺序递增，在 TopNav 之前插入一个 `styled()` 会让其后每个 componentId 后移一位，导致 52/52 全变且旧 id 被分配给别的元素。HMR 重新执行 TopNav 模块时计数器继续增长，所以 styled live-HMR B2 是 26/52，而冷构建 B2 是 1/52。

### 1.4 关键示例（实测）
- CSS Modules B2：`_topnav_quhrs_1 → _topnav_1srxv_1`；`[local]` 前缀保持，变的是 5 位哈希（B3 还会让行号 +1：`_topnav_1kp80_2`）。
- styled B2：header `sc-bdnzsD evkUFC → sc-bdnzsD hOdahW`，只有动态类变。styled B3：header `sc-bdnzsD evkUFC → sc-gtstiM OhTYL`，品牌链接 `sc-gtstiM → sc-dlnkXd`（`.sc-gtstiM` 在 B0 是品牌链接 `<a>`，在 B3 变成 `<header>`）。
- emotion B2：header `css-cdha0k → css-lkt015`；TopNav 与 SideMenu 的 `Item`（CSS 相同）共用 `css-r44k6v`，类名不能区分组件。
- Vue prod B2：`data-v-e91dbdd0 → data-v-e3f4deb0`（B3 → `data-v-1d964c07`），class `topnav` 等不变；dev 下 TopNav 始终是 `data-v-204343e1`，dev→prod 映射 `204343e1→e91dbdd0`；`filepath` 方案 prod 也是 `204343e1`。
- Tailwind B2：`bg-gray-800 → bg-gray-900`（只这 1 个 token）。
- Svelte：`svelte-1x9ejxj → svelte-1tmtynp`（B0cwd）；CSS Modules pattern：`TopNav-module__topnav___TXHTd → ___TT5JS`（B0cwd）；Lightning CSS 始终 `BxYKXW_topnav`。

---

## 2. 实验 2：自动 id

### 2.1 方法
- **版本**（2026-12-11 npm 最新稳定版）：react / react-dom 19.3.1、@mui/material 9.6.0、@radix-ui/react-select 2.4.4 / dropdown-menu 2.2.4 / tabs 1.2.4 / react-id 1.1.6、antd 6.7.3（@rc-component/select 1.12.1、tabs 2.0.0、util 1.14.1）、@headlessui/react 2.2.10、vue 3.5.47 + element-plus 2.14.9；构建工具 Vite 8.4.2。无 StrictMode，无 SSR。
- **页面**：每库一页，3 个区块：`dropdown`（Select / Listbox / el-select）、`menu`（DropdownMenu / Menu / Dropdown）、`tabs`；Element Plus 另有 `navmenu`；另有纯 `useId` 手写页。MUI 不手写任何 id。
- **渲染**：R1 = 新 context 加载 base；R2 = 关闭后新 context 再加载 base；R3 = 新 context 加载 pre（在 dropdown 前插入一个同库 Select，它消耗 id 但不打开）。每次同一脚本：init →（卸载再挂载 `remount0`）→ 开 dropdown（open1）→ 关 → 再开（open2）→ menu 同样 → tabs-b → 卸载 → 再挂载。**因 init 后紧跟一次卸载再挂载，open1 状态的 React id 序号已比 init 大**；R1/R2/R3 流程相同，所以三者之间的对比公平，但绝对值不能与 init 比。
- **采集**：所有带 id 或带引用属性（aria-controls / labelledby / describedby / activedescendant / for / owns 等）的元素，按（状态, path）对齐；统计对齐上的 id 数与变化数；引用属性逐个比较。排除 `root`、`app`。production（`captures/`）和 dev（`captures-dev/`）各跑一遍。

### 2.2 useId 各版本格式（实测，`useid-test/results.json`，每版本独立安装、esbuild 打包 production）

| React 版本 | CSR（`createRoot`）6 个 useId | SSR / hydrate（同树） |
|---|---|---|
| 17.0.2 | 无 useId（`React.useId` 为 undefined） | - |
| 18.2.0 / 18.3.1 | `:r0: :r1: :r2: :r3: :r4: :r5:` | `:R1: :R2: :Re: :Rm: :Ru: :R3:` |
| 19.0.0 / 19.0.9 | 同 18.x | 同 18.x |
| 19.1.0 / 19.1.10 | `«r0» «r1» … «r5»`（U+00AB / U+00BB） | `«R1» «R2» «Re» «Rm» «Ru» «R3»` |
| 19.2.0 / 19.2.9 | `_r_0_ _r_1_ … _r_5_` | `_R_1_ _R_2_ _R_e_ _R_m_ _R_u_ _R_3_` |
| 19.3.1（npm latest） | 同 19.2 | 同 19.2 |

补充：同一组件第二个 useId 在 SSR 下加 `H<n>`；`identifierPrefix` 插在 r/R 之前。19.0.x、19.1.x、19.2.x 只测了表中列出的两个补丁版本，中间补丁版本未逐个测。CSR 序号来自模块级全局计数器 `globalClientIdCounter++`（`toString(32)`），不分 root、不随卸载重置（读 react-dom 19.2.9 源码确认）；SSR 序号来自组件在树中的位置，所以在前面插入/删除兄弟或祖先节点会改变它（推测方向来自源码阅读，本实验的各库页面没有放进 SSR 测）。

### 2.3 各库 × 组件 × 对比（production；格式「变化数/对齐 id 数」，括号为引用属性变化数/对比数）

dev 构建在全部 204 个（库×对比×状态）单元格上与 production 的变化数、总数、引用属性数完全一致（我用脚本逐格比对 `diffs/` 与 `diffs-dev/` 复核过）。

| 库 | 组件/状态 | 刷新 R1 vs R2 | 前插组件 R1 vs R3 | 弹层重开 open1→open2 | 卸载再挂载 init→remount0 |
|---|---|---|---|---|---|
| 手写 useId | 初始（menu 按钮、tabs） | 0/4（refs 0/5） | 4/4（5/5） | - | 4/4（5/5） |
| | menu 打开 | 0/5 | 5/5 | 0/5 | - |
| MUI 9.6 | 初始（Select 的 label/combobox/隐藏 input） | 0/3 | 3/3 | - | 3/3 |
| | Select 弹层打开 | 0/5 | 4/5 | 0/5 | - |
| | Menu 打开 | 0/3 | 3/3 | 0/3 | - |
| | Tabs | 0/3 | 3/3（无 Tabs 自有 id，这 3 个是 Select 的） | - | - |
| Radix | 初始（Menu 触发器 + Tabs） | 0/5 | 5/5 | - | 5/5 |
| | Select 弹层打开 | 0/8 | 8/8 | **2/8**（refs 2/7） | - |
| | DropdownMenu 打开 | 0/6 | 6/6 | 0/6 | - |
| Headless UI 2.2 | 初始 | 0/6 | 6/6 | - | 6/6 |
| | Listbox 打开 | 0/10 | 9/10 | **2/10**（option id） | - |
| | Menu 打开 | 0/10 | 9/10 | **2/10**（menu-item id） | - |
| antd 6.7 | 初始（Select `_r_*` 1 个 + rc-tabs 4 个） | 0/5 | 1/5 | - | 5/5 |
| | Select 打开 | 0/8 | 4/8 | 0/8 | - |
| | Dropdown 打开 | 0/8 | 4/8（refs 0/4） | 0/8 | - |
| | Tabs（点第二个 tab） | 0/9 | 4/9 | - | - |
| Element Plus 2.14 | 初始 | **9/13**（refs 3/7） | 8/12 | - | 8/13 |
| | Select / Dropdown / el-menu 子菜单打开 | 9/13 | 8/12 | 0/13 | - |
| | Tabs | 9/13 | 8/12 | - | - |

说明：
- Element Plus 对齐的 13 个 id 里变化的 9 个是 `el-id-<随机前缀>-<序号>` 和 `el-popper-container-<随机前缀>`，其余（`tab-a tab-b pane-a pane-b`）由 `name` 派生，不变。R1 vs R3 的 8/12 里，popper 容器内的元素在 R3 因 Pre 的 popper 排在前面而按 path 错位对齐（`exp-autoid` 日志也记了这一点），细粒度数字有对齐误差；「随机前缀每次加载都变」的结论不受影响。
- R1 vs R3 列里 MUI/antd/Radix「变化 < 全部」是因为有些 id 不依赖插入的组件（antd 的 `rc-tabs-N` 自己有独立计数器，Pre 里没有 Tabs；MUI 弹层里的 `menu-` 是固定名）。
- MUI 的 Menu、Tabs 在不手写 id 时不产生任何 `id` 属性。

### 2.4 变化模式（实测；摘自 `diffs/summary.md`）

| 库 | 格式示例 | R1 vs R3 | 卸载再挂载 |
|---|---|---|---|
| 手写 useId | `_r_0_`、`_r_2_-tab-0` | 序号 +2 | +3 |
| MUI | `_r_0_-label`、`_r_0_`、`_r_2_`；固定 `menu-` | +3 | +4 |
| Radix | `radix-_r_1_`、`radix-_r_3_-trigger-a`；Select 选项 `radix-_r_g_` | +1（`radix-_r_1_ → radix-_r_2_`） | +8 |
| Headless UI | `headlessui-listbox-button-_r_2_`、`headlessui-menu-button-_r_8_`、`headlessui-listbox-option-_r_18_` | +6（整体平移） | +20 |
| antd | Select `_r_0_`；Tabs `rc-tabs-0-tab-a` | Select +2；`rc-tabs-N` 不变 | Select +4；`rc-tabs-0 → rc-tabs-1` |
| Element Plus | `el-id-1115-9`、`el-popper-container-1115`；`tab-a`/`pane-a` | 前缀变（`1115 → 8818`），序号后移 | 前缀不变，序号 +10（`el-id-1115-9 → el-id-1115-19`） |

React 系序号是 base32，比较时先转十进制再算差。

### 2.5 原因
- **React useId（CSR）**：模块级全局计数器，格式见 2.2【读源码确认：`react-dom-client.production.js` 约 5623–5647 行，19.2.9】。刷新后相同只因同一份代码每次从 0 开始；任何先挂载的 useId 组件都会让后面的 id 顺延【实测】。
- **MUI**：有 `React.useId` 时直接用，否则全局计数器 `mui-<n>`【读源码：`@mui/utils/useId`】；本实验 React 19，所以是 `_r_*`【实测】。
- **Radix**：`radix-` + `React.useId()`，无 useId 时退化为 `count++`【读源码：`@radix-ui/react-id`】。Select 弹层选项每次打开重新挂载并各自调用 useId，所以重开后 id 变【实测；机制是推测——未逐个读 Select 源码确认】。
- **Headless UI**：`headlessui-<部件>-<kind>-<id>`，id 来自 `React.useId`（实测值是 `_r_*`）；option / menu-item 每次打开重新挂载，所以重开后变【实测；前缀拼法见压缩源码】。
- **antd 6**：Select 经 `@rc-component/util` 的 useId，有 `React.useId` 就直接用它，否则才用 `rc_unique_<n>`【读源码】，所以 antd 6 + React 19 下没有出现 `rc_select_N`。Tabs 使用独立的模块级计数器 `uuid`，在 mount 的 effect 里 `rc-tabs-${uuid}`、`uuid += 1`【读源码：`@rc-component/tabs/lib/Tabs.js` 约 87–93 行】，不随卸载重置，且与 React 的 useId 计数器互不影响。「前面插入另一个 Tabs 会偏移」是推测，未测。antd 5 / 老 rc-select 的 `rc_select_N` 未测，不能下结论。
- **Element Plus**：`el-id-<prefix>-<current++>`，默认注入对象 `defaultIdInjection = { prefix: Math.floor(Math.random()*1e4), current: 0 }` 在**模块加载时**生成随机前缀；`el-popper-container-<prefix>` 同理【读源码：`element-plus/es/hooks/use-id`】。官方提供 `ID_INJECTION_KEY` 让 SSR 提供固定 prefix，本实验未用。
- StrictMode 双渲染在 dev 下可能改变 useId 计数——**推测，未测**。

### 2.6 关键示例（实测）
- 刷新：Element Plus 初始 id，prod 下 R1 为 `el-id-1115-*`、R2 为 `el-id-9891-*`、R3 为 `el-id-8818-*`；dev 下 R1/R2/R3 为 `9181 / 3007 / 300`。序号部分相同（`-9 → -9`），只有前缀变。
- 前插：Radix 初始 `radix-_r_3_-trigger-a → radix-_r_4_-trigger-a`；Headless 初始 `headlessui-menu-button-_r_8_ → _r_e_`；antd 初始 `_r_0_ → _r_2_`，而 `rc-tabs-0-tab-a` 不变。
- 弹层重开：Radix Select 选项 `radix-_r_g_, _r_h_ → _r_k_, _r_l_`；Headless Listbox 选项 `…-option-_r_18_, _r_19_ → _r_1a_, _r_1b_`；同一弹层的 `headlessui-listbox-options-_r_n_` 和 Radix 的 trigger/content 不变。
- 卸载再挂载：antd Tabs `rc-tabs-0-tab-a → rc-tabs-1-tab-a`。

---

## 3. 实验 3：大版本升级

### 3.1 方法与精确版本

| 库 | 实际安装版本 | 备注 |
|---|---|---|
| antd | 4.24.16 / 5.29.3 / 6.7.3 | latest=6.7.3，所以 4、5、6 都测；图标包 4.8.3 / 5.6.1 / 6.3.4 |
| @mui/material | 5.18.0 / 6.5.0 / 7.3.11 / 9.6.0 | **registry 没有 8.x**（`@8` 404），按 7→9 看，5、6 作补充；emotion 11.14.0/11.14.1 |
| element-ui | 2.15.14 | 更早的大版本是 Vue 1 的 1.4.13，不测 |
| element-plus | 2.14.9 | 只有 2.x；Element UI(Vue2)→Element Plus(Vue3) 是跨框架重写，不是同包升级 |

- 框架：React 统一 18.3.1（antd 4/5 peer `>=16.9`，antd 6 `>=18`，MUI `^17||^18||^19`）；Vue 2.7.16 + @vitejs/plugin-vue2 2.3.4；Vue 3.5.13 + @vitejs/plugin-vue 5.2.1；Vite 5.4.11（全部）。每个版本一个独立项目，`vite build` + `vite preview`（端口 5300–5308）。
- **页面**：顶部水平菜单（Home / Products[子菜单 Phones、Laptops] / Docs / About）；侧边垂直菜单（Dashboard[选中] / Team[子菜单 Members、Roles] / Settings）；3 个按钮；3 个 Tabs。MUI 没有菜单导航组件，用 AppBar+Button、Menu+MenuItem、Drawer+List+ListItemButton+Collapse、Tabs 搭出同样的页面。
- **采集**：Playwright 1.63 / Chromium，1280x800，新 context，`networkidle` + 1 s；两个状态：`initial`、`expanded`（先点 Team 再点 Products）。交互目标 17 个：initial 13（Home Products Docs About Dashboard Team Settings Primary Default Search Tab A/B/C）+ expanded 4（Phones Laptops Members Roles）。
- **定位器**（在旧版本页面上生成，要求旧版本上唯一且命中该目标才计入分母；再放到新版本页面上执行，要求唯一命中同一目标）：① CSS 类（仅组件类，排除 `css-*`/`jss*` 哈希类；不唯一时依次叠加祖先类，仍不唯一才加 `:nth-child`，最后兜底整条路径；**包含状态类**如 `ant-menu-item-selected`、`Mui-selected`）；② CSS 类（含哈希类）；③ 结构 XPath；④ `getByText(label, exact)`；⑤ `getByRole(role,{name, exact:true})`（role+name 取自 Playwright 的 ariaSnapshot）及「默认」（非 exact）；⑥ 元素自身 id；⑦ 元素自身第一个 data-* 属性。
- **对照**：每个版本再用全新 context 重新加载同一版本、用同样的定位器测一遍，区分「升级造成的失效」与「每次加载就变的属性」。
- **类名分类**：「哈希/生成类」= 匹配 `^(css-|jss\d)`（emotion `css-<hash>`、antd cssinjs 的 `css-<hash>` / `css-var-root`）；「组件前缀类」= 其余全部类（含 `anticon`、`Mui-selected` 这类状态类）。ariaSnapshot 变化比例 = 1 − 2·LCS/(旧行数+新行数)。

### 3.2 类名存活与结构变化（括号内为 initial 状态；其余为 expanded 状态）

| 升级 | 组件前缀类 交/并（Jaccard） | 哈希/生成类 旧/新/交 | 元素数 | 最大深度 | path 对齐 Jaccard | 目标 17 个同标签/同内部包裹/同 role+name | ariaSnapshot 变化比例 | aria-* 数 | id 数 |
|---|---|---|---|---|---|---|---|---|---|
| antd 4.24.16 → 5.29.3 | 50/55（0.909）[45/50（0.9）] | 0/1/0 | 78→78 [65→66] | 12→12 | 0.814 [0.926] | 17/17/17 | 0 [0] | 33→42 | 7→7 |
| antd 4.24.16 → 6.7.3 | 46/61（0.754）[41/56（0.732）] | 0/2/0 | 78→78 [65→66] | 12→12 | 0.814 [0.926] | 17/17/17 | 0 [0] | 33→33 | 7→7 |
| antd 5.29.3 → 6.7.3 | 51/61（0.836）[46/56（0.821）] | 1/2/0 | 78→78 [66→66] | 12→12 | 1 [1] | 17/17/17 | 0 [0] | 42→33 | 7→7 |
| MUI 5.18.0 → 6.5.0 | 71/73（0.973）[52/55（0.945）] | 33/34/4 | 77→62 [55→42] | 14→14 | 0.805 [0.764] | 17/17/17 | 0 [0] | 8→8 | 0→0 |
| MUI 5.18.0 → 7.3.11 | 71/73（0.973）[52/55（0.945）] | 33/35/4 | 77→62 [55→42] | 14→14 | 0.805 [0.764] | 17/17/17 | 0 [0] | 8→8 | 0→0 |
| MUI 5.18.0 → 9.6.0 | 61/73（0.836）[42/55（0.764）] | 33/34/4 | 77→62 [55→42] | 14→14 | 0.805 [0.764] | 17/17/17 | 0 [0] | 8→8 | 0→0 |
| MUI 6.5.0 → 7.3.11 | 73/73（1）[54/54（1）] | 34/35/34 | 62→62 [42→42] | 14→14 | 1 [1] | 17/17/17 | 0 [0] | 8→8 | 0→0 |
| MUI 6.5.0 → 9.6.0 | 63/73（0.863）[44/54（0.815）] | 34/34/25 | 62→62 [42→42] | 14→14 | 1 [1] | 17/17/17 | 0 [0] | 8→8 | 0→0 |
| MUI 7.3.11 → 9.6.0 | 63/73（0.863）[44/54（0.815）] | 35/34/25 | 62→62 [42→42] | 14→14 | 1 [1] | 17/17/17 | 0 [0] | 8→8 | 0→0 |
| Element UI 2.15.14 → Element Plus 2.14.9 | 21/39（0.538）[20/38（0.526）] | 0/0/0 | 50→57 [50→57] | 11→11 | 0.726 [0.698] | 17/17/**13** | 0.407 [0.35] | 13→19 | 6→8 |

（initial 状态的 aria-* 数 / id 数 / 元素数见 `compare.json` 的 `states.initial`；上表「元素数」「最大深度」括号内为 initial。目标数 17 = initial 13 + expanded 4 的合计。）

### 3.3 定位器存活率（存活数/有效数；有效数 = 旧版本上唯一且命中正确的定位器数）

`-` = 旧版本上该定位器不存在（MUI 没有 id/data-*）。MUI 的 Members/Roles 在 expanded 状态下被 Modal 设为 aria-hidden，无 role 可用，所以 MUI 的 role 分母是 15。所有版本对里「命中错误元素」（`wrong`）和「多命中」（`ambiguous`）都是 0，失效全部是 0 命中（`missing`）。

| 升级 | 相邻 | CSS 类（仅组件类） | CSS 类（含哈希类） | 结构 XPath | getByText | getByRole exact | getByRole 默认 | id | data-* |
|---|---|---|---|---|---|---|---|---|---|
| antd 4 → 5 | 是 | 17/17 | 17/17 | 15/17 | 17/17 | 17/17 | 16/16 | 3/3 | 0/11 |
| antd 4 → 6 | 否 | 17/17 | 17/17 | 15/17 | 17/17 | 17/17 | 16/16 | 3/3 | 0/11 |
| antd 5 → 6 | 是 | 17/17 | **12/17** | 17/17 | 17/17 | 17/17 | 16/16 | 3/3 | 0/11 |
| MUI 5 → 6 | 是 | 17/17 | **0/17** | 17/17 | 17/17 | 15/15 | 15/15 | - | - |
| MUI 5 → 7 | 否 | 17/17 | **0/17** | 17/17 | 17/17 | 15/15 | 15/15 | - | - |
| MUI 5 → 9 | 否 | **10/17** | **0/17** | 17/17 | 17/17 | 15/15 | 15/15 | - | - |
| MUI 6 → 7 | 是 | 17/17 | 16/17 | 17/17 | 17/17 | 15/15 | 15/15 | - | - |
| MUI 6 → 9 | 否 | **10/17** | **0/17** | 17/17 | 17/17 | 15/15 | 15/15 | - | - |
| MUI 7 → 9 | 是 | **10/17** | **0/17** | 17/17 | 17/17 | 15/15 | 15/15 | - | - |
| Element UI → Plus | 是 | **13/17** | **13/17** | **15/17** | 17/17 | **13/17** | **13/17** | 3/3 | - |

**同版本重新加载对照**（旧→同版本新开页面）：所有版本的所有定位器 100% 存活，唯一例外是 antd 4.24.16 和 5.29.3 的 `data-*`（0/11，`data-menu-id` 含随机 uuid）；antd 6.7.3 的 `data-*` 为 11/11。**CSS 类定位器里需要 `:nth-child` 兜底才唯一的个数**（`compare.json` 的 `needsIndex`，分母 17）：antd 11、MUI 14（仅 7→9 对的含哈希类定位器为 12）、Element 13。

### 3.4 关键示例（实测）
- **antd 4→5→6**：4→5 没有任何组件前缀类消失（旧 50 个全保留，新增 `ant-btn-color-default/primary`、`ant-btn-variant-outlined/solid`、`ant-btn-icon`）；5→6 的变化集中在 Tabs：`ant-tabs-tabpane`、`ant-tabs-tabpane-active`、`ant-tabs-content-holder`、`ant-tabs-content-top` 消失，出现 `ant-tabs-body`、`ant-tabs-body-holder`、`ant-tabs-content-active`，并新增 `ant-menu-css-var`、`ant-tabs-css-var`、`css-var-root`。`ant-menu-item`、`ant-menu-submenu-title`、`ant-btn`、`ant-tabs-tab` 三版本同名。antd 4 没有哈希类，5 引入 `css-mncuj7`，6 换成 `css-1rwa7y7`。结构 XPath 4→5 失效的 2 个是 Phones/Laptops：`/html[1]/body[1]/div[2]/div[1]/div[1]/ul[1]/li[1]` 在 antd 5/6 不再命中（Popup 所在 body 子节点位置变了）。`data-menu-id`：antd 4/5 为 `rc-menu-uuid-<随机数>-1-home`，antd 6 为 `rc-menu-uuid-:r0:-home`（来自 React 18 useId）。
- **MUI 5→6→7→9**：5→6 只新增 `MuiDrawer-anchorLeft`、`MuiTabs-list`；6→7 组件类完全相同（Jaccard 1）；**7→9 删除 10 个变体类**：`MuiButton-textInherit`、`MuiButton-textSizeMedium`、`MuiButton-containedPrimary`、`MuiButton-containedSizeMedium`、`MuiButton-outlinedPrimary`、`MuiButton-outlinedSizeMedium`、`MuiButton-iconSizeMedium`、`MuiDrawer-paperAnchorLeft`、`MuiDrawer-paperAnchorDockedLeft`、`MuiTabs-flexContainer`，而 `MuiButton-root`、`MuiMenuItem-root`、`MuiTab-root`、`MuiListItemButton-root` 保留。7→9 失效的 7 个 CSS 定位器是 Home/Products/Docs/About/Primary/Default/Search（都带变体类），Tabs、侧栏 ListItemButton、MenuItem 存活。哈希类 5→6 旧 33 个只有 4 个保留（expanded）。v5 给每个 ButtonBase 渲染空 `span.MuiTouchRipple-root`（5.18.0 的 HTML 里有 13 个，6.5.0 有 0 个），所以 5→6 initial 元素数 55→42。
- **Element UI → Plus**：`el-menu-item`、`el-menu`、`el-button`、`el-tabs__item` 同名，但 `el-submenu` / `el-submenu__title` / `el-submenu__icon-arrow` 改名为 `el-sub-menu*`；`el-button--default` 消失；`<i class="el-icon-search">` 字体图标改成 `<i class="el-icon"><svg>`。**可访问名变化**：Element UI 的字体图标把私有区字符放进可访问名（旧定位器是 `getByRole("menuitem",{name:"Products ",exact})` 这种带私有字符的形式），Element Plus 是干净的 `Products`；4/17 失效的是 Products、Dashboard、Team、Search。CSS 类失效的 4 个是 Products、Team、Default、Search；XPath 失效的 2 个是 Phones、Laptops（Popup 挂载位置变化）。
- id：antd Tabs 的 `#rc-tabs-0-tab-a/b/c` 与 Element 的 `#tab-a/b/c` 各 3 个，升级前后不变。

---

## 4. 跨实验综合：按定位信号 × 场景

读法：每格先写「是否变化」，再引用上面的数字。「未测」= 没有对应测量，不填推测值。**各格的分母来自不同实验、不同页面，不能横向比较。**

场景对应关系：
- **刷新**：实验 1 的 B0'（重复构建/重启 dev）、实验 2 的 R1 vs R2、实验 3 的同版本重新加载。
- **无关改动重建**：实验 1 的 B1。
- **自身样式改动重建**：实验 1 的 B2。
- **前插组件**：实验 2 的 R3；实验 1 的 B3 只对 styled/emotion 是「在前面插入未渲染的 styled 定义」，对其他方案是「注释/JS 注释」，两者含义不同，单独标注。
- **大版本升级**：实验 3。

| 信号 | 刷新 | 无关改动重建（B1） | 自身样式改动重建（B2） | 前插组件 | 大版本升级 |
|---|---|---|---|---|---|
| **组件库前缀类**（`ant-*` / `Mui*` / `el-*`） | 不变：同版本重载 CSS 类定位器 17/17（antd、MUI、Element 各版本） | 未测 | 未测 | 未测 | **取决于是否写了变体/状态类**：antd 4→5、5→6 17/17；MUI 5→6、6→7 17/17，**7→9 10/17**；Element UI→Plus **13/17**。其中 11–14/17 个定位器靠 `:nth-child` 兜底 |
| **哈希/生成类：CSS Modules 默认** | 不变（B0' 0/28） | 不变（0/28） | **变** 14/28（TopNav 14/14，SideMenu 0/14） | B3（样式文件加注释）14/28；「前插组件」本身未测 | 未测 |
| **哈希/生成类：styled-components `sc-`** | 不变（B0' 0/52） | 不变（0/52） | **变** 1/52（只变被改元素的动态类，componentId 不变）；live-HMR 26/52 | **B3 前插未渲染的 styled 定义：52/52；26 个单类选择器中 15 失效、11 命中别的元素** | 未测 |
| **哈希/生成类：emotion `css-`** | 不变（0/26） | 不变（0/26） | **变** 1/26 | B3 前插未渲染定义：0/26 | 未测 |
| **哈希/生成类：路径哈希（CSS Modules pattern / Lightning CSS / Svelte）** | 不变（B0' 0） | 不变（0） | 不变（0） | B3：0 | 未测；**构建 cwd 变化**时 pattern 28/28、Svelte 26/54 变，Lightning CSS 0 |
| **哈希/生成类：组件库运行时生成（MUI / antd `css-xxxx`）** | 不变：同版本重载含哈希类定位器 17/17 | 未测 | 未测 | 未测 | **变**：MUI 5→6、5→7、5→9、6→9、7→9 均 0/17，6→7 16/17；antd 4→5 17/17（antd 4 没有哈希类），**5→6 12/17** |
| **原子类**（Tailwind） | 不变（B0' 0/79） | 不变（0/79） | **变** 1/79（只是被改的那个 token） | B3（JS 注释）：0/79；「前插组件」未测 | 未测 |
| **`data-v-*`**（Vue scoped） | 不变（B0' dv 0/28） | 不变（dv 0/28） | **prod 变 13/28，dev 不变（0/28）**；`filepath` 方案 0 | B3（script 里加 JS 注释）prod 13/28；「前插组件」未测 | 未测（实验 3 的 Element UI 是 Vue 2，未采集 data-v） |
| **自动 id（框架生成，含 `aria-controls` 等引用它的属性）** | React 系 **不变**（useId 0/4、MUI 0/3、Radix 0/5、Headless 0/6、antd 0/5）；**Element Plus 变 9/13**；antd 4/5 的 `data-menu-id` 同版本重载 0/11 | 未测 | 未测 | **变**：useId 4/4、MUI 3/3、Radix 5/5、Headless 6/6、antd 1/5、Element Plus 8/12（引用属性同步变，如 useId 5/5） | antd `data-menu-id` 4→5、5→6、4→6 均 0/11；antd Tabs `rc-tabs-0-tab-a` 3/3 不变。另：弹层重开 Radix Select 2/8、Headless 2/10 变；卸载再挂载 React 系 100% 变 |
| **语义 id**（手写静态 id / 由 `name` 派生的 id） | 不变：手写 id 0/2（实验 1 B0'）；Element Plus `tab-a`/`pane-a` 不变 | 不变（0/2） | 不变（0/2） | Element Plus 的 `name` 派生 id 不变（R1 vs R3 对齐 12 个中 8 个变，其余 4 个不变）；手写 id 的「前插组件」未测 | Element UI→Plus 的 `#tab-a/b/c` 3/3、antd `#rc-tabs-0-tab-*` 3/3（后者是库生成但含固定计数） |
| **data-testid**（手写） | 不变（0/2） | 不变（0/2） | 不变（0/2） | B3 同样 0；「前插组件」（实验 2）未测 | 未测（各库自身不生成，实验 3 页面也没有手写） |
| **aria-\* / role 属性** | 不变（实验 1：aria-* 0/4） | 不变（0/4） | 不变（0/4） | 未测（引用属性的变化见「自动 id」行） | 属性**数量**会变：antd 4→5 33→42、5→6 42→33，Element 13→19，MUI 8→8；role+name 树见下一行 |
| **可访问名称**（role + name，ariaSnapshot） | 不变：同版本重载 getByRole 17/17（MUI 15/15） | 不变：ariaSnapshot 在 115/115 组对比中完全相同 | 不变（同左） | 未测 | antd 17/17、MUI 15/15 不变；**Element UI→Plus 13/17**（旧名含图标私有字符）；ariaSnapshot 变化比例 antd 0、MUI 0、Element 0.35/0.407 |
| **文字**（getByText） | 不变：17/17 | 不变（实验 1 对齐元素文本变化 0） | 不变（同左） | 未测 | 全部 17/17（antd、MUI、Element 各对） |
| **结构路径** | 不变：同版本重载 XPath 17/17 | 不变（26/26 元素 path 都能对齐） | 不变（同左） | 未测（Element Plus 的 popper 容器在 R3 出现 path 错位，属观察，未系统量化） | **主文档流内稳定，portal 弹层不稳**：XPath antd 4→5 15/17、Element 15/17，其余 17/17；path 集合 Jaccard antd 5→6 为 1，MUI 6/7/9 之间为 1，MUI 5→6 为 0.805/0.764，Element 0.726/0.698 |

---

## 5. 局限

**共同局限**
- 页面都很小（实验 1：26 个元素；实验 2：每库 3–4 个区块、每个状态 3–14 个 id；实验 3：17 个目标，id 只有 3 个、data-* 11 个），分母小、比例粒度粗，不同库/不同实验的分母不可直接横向比较。
- 只用 Chromium，单机运行，每个配置只测一个典型版本组合；全部是自建的受控页面，不代表真实站点的代码规模与构建配置（webpack、Next.js、Nuxt、SSR 等工具链都没覆盖）。
- **React 版本不一致**：实验 1 与实验 2 用 React 19.3.1（Vite 8.4.2）；**实验 3 统一用 React 18.3.1（Vite 5.4.11）**。后果：实验 3 的 antd 6 `data-menu-id` 格式 `rc-menu-uuid-:r0:-home` 是 React 18 的 `:r0:`，实验 2 的 antd 6 Select 在 React 19 下是 `_r_0_`。实验 3 没有测各库搭配其推荐 React 19 的情形；实验 3 的结论里「React 19 下差异不大」是推测，未测。三个实验的 Vite 大版本也不同（8 / 8 / 5）。

**实验 1**
- B2 只改了一个颜色值，更大的改动可由第 1.3 节的公式推出，但没有实测。
- styled / emotion 没有用编译期插件（plugin-react v6 默认没有 babel，是现在 Vite 新项目的默认状态）。使用 babel-plugin-styled-components / SWC 插件 / @emotion/babel-plugin 时，类名会带 displayName / label，componentId 改为基于文件，对「前面插入组件」的敏感范围可能缩小到单个文件——**推测，未测**。
- 选择器存活只在导航区内统计，区域外的命中没有计入，所以「失效」的选择器在整页上可能命中别处的元素。
- live-HMR 只覆盖 B1/B2，没有覆盖 vue-scoped-filepath。
- 预备轮的一次观察（HMR 下保存一个未改动的文件，styled 方案就出现 TopNav 26/52 token 变化）数据已被覆盖，没有作为正式数据（见 `logs/exp-build.md`）。
- 第一次发现导航区没有静态 id，后来给 8 个方案统一加了 `id="main-nav"` 等对照信号；这些 id 与 data-testid 是人工添加的，所以「手写 id / data-testid 0 变化」只说明构建工具不改写它们，不说明真实站点里它们不会被开发者改动。

**实验 2**
- 每个库只测 1 个典型配置：React 19.3.1、无 StrictMode、无 SSR/hydrate；SSR 下各库、antd 5 / 旧版 rc-select、Vue 路由切换、StrictMode 都没测（`logs/exp-autoid.md`）。
- Pre 组件的类型和数量会改变偏移量，结论只是「会偏移」，不是具体偏移值。
- R1 流程在 init 后加了一次卸载再挂载，所以弹层打开状态的 React id 序号比 init 大；R3 对比里 Element Plus 的 popper 容器有 path 错位，细粒度数字有对齐误差。
- 手写菜单的 Esc 关不掉，改用点击关闭（日志）；dev 与 production 一致仅指本实验的 204 个单元格。

**实验 3**
- 只测了 `initial` 与 `expanded` 两个状态的生产构建；没有测悬停、禁用、折叠态菜单、深层子菜单、Select/Dropdown 等其他组件，其他组件的升级影响可能更大（推测）。
- 没有 MUI 8（registry 无此版本）；Element 的「升级」是 Vue2→Vue3 的跨框架重写，不是同包大版本升级。
- 定位器是脚本自动生成的「合理默认」，CSS 定位器**包含状态类**，且 17 个中有 11–14 个靠 `:nth-child` 兜底才唯一，所以存活率偏保守且偏依赖位置；手写的语义选择器（如 `.ant-menu-item:has-text("Docs")`）结果可能不同。
- 「命中正确元素」用动态添加的 `data-rpa-target` 比较，只在目标页上添加。
- 实验 3 的 data-testid 没测（库自身不生成）；MUI 没有 id/data-*，所以 id/data-* 的分母只来自 antd 与 Element。

---

## 核对记录

方法：先用脚本从原始 JSON（`diffs/summary.json`、`diffs/*.json`、`compare.json`、`results.json`）整表重算并与 RESULTS.md 逐格比对，再抽样回到 captures（采集的 json/html）核对。

### 实验 1（原始数据：`diffs/summary.json` 115 条 + `captures/`）
| 核对项 | RESULTS 的数字 | 原始数据 | 结论 |
|---|---|---|---|
| 对比组数、采集数 | 115 组、132 次 | `summary.json` 115 条；`captures/**/B*.json` 132 个 | 一致 |
| id / data-testid / aria-* / 其他属性 变化 | 115 组全部 0 | 脚本遍历 115 条的 `counts.id / data_other / aria / attr_other` 的 changed+added，全部 0；26/26 元素都对齐、`text_changed` 全 0；`aria_snapshot_identical` 115/115 为 true | 一致 |
| CSS Modules B2 | 14/28 | `summary.json` 14/28；`captures/react-cssmodules/prod/` 的 header class `_topnav_quhrs_1`(B0) → `_topnav_1srxv_1`(B2)、`_topnav_1kp80_2`(B3)；我用 B0、B2 采集重新数：28 个 token、逐位置比较变化 14 个 | 一致 |
| styled B3 | 52/52；26 个单类选择器 15 失效 + 11 命中别处 | `summary.json` `token_selector_survival`：broken 15、changed_match_set 11、selectors 26；采集 header `sc-bdnzsD evkUFC`(B0) → `sc-gtstiM OhTYL`(B3) | 一致 |
| Vue prod B2 / dev | dv 13/28；dev 0；dev→prod 28/28 | `summary.json` 同；采集 header `data-v-e91dbdd0`(prod B0) → `data-v-e3f4deb0`(B2)，dev B0/B2 均 `data-v-204343e1` | 一致 |
| Svelte / pattern B0cwd | 26/54；28/28 | `summary.json` 同；采集 `svelte-1x9ejxj → svelte-1tmtynp`；`TopNav-module__topnav___TXHTd → ___TT5JS` | 一致 |
| Tailwind B2 | 1/79 | `summary.json` 1/79；采集 `bg-gray-800 → bg-gray-900` | 一致 |
| 表 C（dist 逐字节一致） | 见 RESULTS 表 C | `summary.json` 的 `build_artifacts_identical` 对 prod 的 9×6 个格子逐一比对 | 一致 |
| styled live-HMR B2 | 26/52 | `summary.json` dev-hmr 26/52 | 一致 |
| 选择器存活（表 1-C 各行） | RESULTS 只写了 CSS Modules、styled、Vue | 其余行（emotion 12/13、Tailwind 单类 35/36、Svelte、pattern 等）是我从 `summary.json` 的 `class_selector_survival` / `token_selector_survival` 直接读出的计数，没有计算新比例 | RESULTS 未列出，此处补充 |
| 小差异 | RESULTS 表 B 中 vue-scoped-filepath 的 HMR 写「未测」，`pivot.md` 写 `n/a` | 同一含义 | 无冲突，本文写「未测」 |

### 实验 2（原始数据：`diffs/summary.json`、`diffs/<lib>.json`、`diffs-dev/`、`captures/`、`useid-test/results.json`）
| 核对项 | 结果 |
|---|---|
| 汇总表 21 行（RESULTS §2）与 `diffs/summary.md` 的各库 × 状态 × 对比 | 逐格核对，数字全部一致（含引用属性 refs） |
| dev 与 production 一致（204 单元格） | 脚本遍历 6 库 × 全部对比 × 全部状态，比较 `matchedIds / changed / refAttrsCompared / refAttrsChanged`：共 204 个单元格、差异 0 |
| Radix R1 vs R3 | `captures/radix/R1.json` 的 `radix-_r_1_`、`radix-_r_3_-trigger-a` 在 R3 为 `radix-_r_2_`、`radix-_r_4_-trigger-a`（+1） |
| Radix Select 重开 | R1 `states.dropdown-open1` 的选项 `radix-_r_g_/_r_h_`，`dropdown-open2` 为 `radix-_r_k_/_r_l_`，其余（`radix-_r_9_`、`_r_b_-trigger-*` 等）不变，与 2/8 一致 |
| Headless Listbox 重开 | `headlessui-listbox-option-_r_18_/_r_19_ → _r_1a_/_r_1b_`，`listbox-options-_r_n_` 不变，与 2/10 一致 |
| Headless R1 vs R3 | `listbox-button-_r_2_ → _r_8_`、`menu-button-_r_8_ → _r_e_`（+6），与 `summary.md` 一致 |
| useId 格式表 | `useid-test/results.json` 的 17.0.2（无 useId）、18.2.0/18.3.1、19.0.x（`:r0:`）、19.1.x（`«r0»`）、19.2.x/19.3.1 的 `ids` 与 `useid_formats.md` 一致 |
| **不一致 1** | RESULTS §3 写「Element Plus R1 `el-id-3572-*` → R2 `el-id-2884-*`（该次采集）」。**当前 `captures/` 里没有这两个前缀**：prod 的 R1/R2/R3 init 为 `1115 / 9891 / 8818`，dev 为 `9181 / 3007 / 300`（`captures/element-plus/R*.init.html`、`captures-dev/element-plus/R*.init.html`），`diffs/summary.md` 的示例也是 `1115 → 9891`。本文以 captures 为准；`3572/2884` 应是采集前的另一次运行，不能追溯，结论（前缀每次加载随机）不受影响 |

### 实验 3（原始数据：`results/compare.json`、`captures/`）
| 核对项 | 结果 |
|---|---|
| 存活率表（10 个升级对 × 8 个定位器） | 脚本读 `compare.json` 的 `pairs[].survival.<类型>.ok/valid`，80 个格子与 RESULTS §3.1 逐格一致 |
| 同版本重载对照（9 个版本 × 8 个定位器） | 与 RESULTS 一致（antd 4/5 data-* 0/11，antd 6 为 11/11，其余 100%） |
| `wrong` / `ambiguous` | 所有升级对均为 0，失效全是 `missing`（本文新增说明） |
| 失效清单 | `survivalRows` 逐条核对：MUI 7→9 失效的 CSS 定位器为 Home/Products/Docs/About/Primary/Default/Search 共 7 个；antd 4→5 XPath 失效为 Phones/Laptops；Element 的 CSS 失效为 Products/Team/Default/Search，role 失效为 Products/Dashboard/Team/Search（旧 name 带前/后空格形式的私有字符），XPath 失效为 Phones/Laptops；与 RESULTS 描述一致 |
| 类名 Jaccard、哈希类、元素数、深度、aria 比例（两个状态） | 读 `states.initial/expanded` 的 `cls / struct / aria / attrs`，与 RESULTS §3.1 第三张表逐格一致；目标 17 个的 `sameTag / sameInner / sameRoleAndName` 是把 initial 与 expanded 两个状态的 `targets` 相加得到（antd 17/17/17；Element 17/17/13），与 RESULTS 一致 |
| 回到 captures 重算 | antd 4→5 initial 组件前缀类：用 `captures/antd/*.json` 数 `ant*` 开头的类，交 45、并 50（0.9），旧类消失 0、新增 5；MUI 7→9 expanded：交 63、并 73（0.863），旧类消失 10（与 RESULTS 所列 10 个类名一致）；Element initial：按「非 `^(css-|jss\d)` 的全部类」规则重算，交 20、并 38（0.526）。注意：用 `el-` 前缀过滤会得到 18/34，那是我的过滤规则不同，不是数据不一致 |
| MUI v5 ripple | `captures/mui/5.18.0.html` 中 `MuiTouchRipple-root` 13 处，6.5.0 为 0；元素数 55 vs 42（`capture_log.txt` 与 json 一致） |
| 补充 | `needsIndex` 与「表内 CSS 类定位器是否靠 `:nth-child` 兜底」是我从 `compare.json` 读出来补充的，RESULTS 没有给出这个数；其「17 个 CSS 定位器中 11–14 个需要索引」直接来自字段值 |
| 未发现 RESULTS 与原始数据的数值不一致 | - |

### 本文自己做的计算
- 没有计算新的比例。「Element Plus R1 vs R3 对齐 12 个中 8 个变，其余 4 个不变」中的「4」是 12 − 8 的减法，与 RESULTS 说明的 `tab-a tab-b pane-a pane-b` 4 个 name 派生 id 吻合。
- 摘要里「prod 下 5 个变、dev 下 4 个变」是数表 1-A 的 B2 列：prod 为 cssmodules、styled、emotion、vue、tailwind，dev 为 cssmodules、styled、emotion、tailwind（vue dev 为 0）。
- 摘要里「18 个单元格」= 9 方案 × 2 模式（prod、dev）的 B1 列。
