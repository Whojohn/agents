# 受控实验：重建 / 组件库升级后哪些 DOM 定位信号会变化

日期 2026-12-10。所有数字均来自本目录 `experiments/` 下脚本的实际抓取（headless Chromium 158.0.8127.88，Playwright 1.63.0，Node 22.23.5）。
标注：「实测」= 由本次抓取数据直接得出（n = 参与比较的元素数或 token 数）；「推测」= 未经本次数据验证。
复现命令与精确版本表见 `experiments/README.md`；原始数据：`experiments/exp*/captures/*.json`，逐对比较：`experiments/exp1-build/comparisons/`、`experiments/exp3-upgrade/comparisons/`，汇总：`experiments/exp*/summary.{md,json}`。

## 0. 方法（三个实验共用）

- `capture.mjs`：每次抓取新建浏览器 context（视口 1280×800），`networkidle` 后再等 1 s；对每个区域输出其**后代**元素的 path（`tag:nth-of-type` 链）、tag、text、id、classList、全部属性（style 只记长度）、可见性，以及区域 outerHTML、`ariaSnapshot()`、`<style>`/`<link>` 汇总。可选交互步骤，每步后另存快照。
- 区域定位：实验者在组件**外部**包一层 `<div data-exp-region="...">`。该包装元素本身不导出、无 class、无 style；Vue 项目的 `App.vue` 不含 `<style scoped>`，因此包装层没有 `data-v-*`，也不会把父作用域 id 注入组件根元素。⇒ 包装层不影响被测属性。
- `compare.mjs`：逐区域对齐（①path+tag+text 相同 ②tag+非空 text 相同 ③path+tag 相同），统计各属性类别（class token、id、data-v-*、其他 data-*、aria-*、id 引用、role、text…）发生变化的元素数，class 另按 token 计数（removed/added，以及 “reassigned”= 新 token 在旧抓取中出现在**另一个**元素上）。本文所有比较的对齐率均为 100%，例外处单独注明。

## 1. 实验 1：构建稳定性（同一页面，改源码后重建）

**设置**：6 个 Vite 8.4.2 项目（React 19.3.1 / Vue 3.5.47），同一页面：top nav（7 个元素）、side menu（17 个元素，含子菜单）、content 按钮区（6）、footer（5）。导航区 = topnav + sidemenu 共 24 个元素。
方案：CSS Modules（Vite 默认 `generateScopedName`）；styled-components 6.7.0 无编译插件；styled-components 6.7.0 + babel-plugin-styled-components 2.4.0（经 @rolldown/plugin-babel 0.3.2）；@emotion/react 11.14.0 css prop（无 Emotion babel 插件）；Vue SFC `<style scoped>`（@vitejs/plugin-vue 6.1.1）；Tailwind 4.3.5 + @tailwindcss/vite（React）。
状态：B0 原始；B0' 原样重建（确定性对照）；B1 只改 footer 背景色；B2 只改 top nav header 背景色（Tailwind 为 `bg-gray-800`→`bg-gray-900`）；B3a 新增一个带样式的组件文件并在 nav 之前 import/渲染（在区域外）；B3b 把 nav 组件文件移动并改名（`TopNav.*`→`layout/SiteHeader.*`，函数名同改）。prod = `vite build` + 静态服务器；dev = 每个状态重启 `vite` dev server；HMR = 页面不刷新、磁盘上先应用 B2 再应用 B1 编辑。

**结果（prod；“元素”= class token 或 data-v 属性变化的元素数 / 对齐元素数；“tok”= 被移除的 class token / 原 token 数）**

| 方案 | B0' 重建 | B1 改 footer | B2 改 nav 样式 | B3a 新增组件 | B3b 移动/改名 nav | dev vs prod（B0） |
|---|---|---|---|---|---|---|
| CSS Modules | 0/35 | footer 5/5（tok 5/5），导航 0/24 | topnav 7/7（tok 8/8），sidemenu 0/17 | 0/35 | 0/35 | 0/35 |
| styled-components（无插件） | 0/35 | footer 1/5（tok 1/10） | topnav 1/7（tok 1/14） | **全部 35/35**：topnav tok 14/14、sidemenu 34/34，其中 reassigned 3+15 | 0/35 | 0/35 |
| styled-components + babel 插件 | 0/35 | footer 1/5 | topnav 1/7（tok 1/14） | 0/35 | topnav 7/7（tok 14/14），其余 0 | 0/35 |
| Emotion css prop | 0/35 | footer 1/5 | topnav 1/7（tok 1/7） | 0/35 | 0/35 | 0/35 |
| Vue scoped | 0/35 | footer data-v 5/5，导航 0/24 | topnav data-v 7/7（class 0/8） | 0/35 | topnav data-v 7/7 | **全部 35/35 的 data-v 不同** |
| Tailwind 4 | 0/35 | footer 1/5（tok 1/19） | topnav 1/7（tok 1/21） | 0/35 | 0/35 | 0/35 |

dev 模式与 prod 完全一致，唯一例外是 Vue：dev 下 B1 与 B2 都是 0/35（scope id 只取决于文件路径），B3b 仍是 topnav 7/7。HMR：6 个方案都没有发生整页刷新（0 次）。

**token 样例（before → after）**
- CSS Modules：`_header_kvaix_1` → `_header_egm5t_1`（B2）；格式 `_<local>_<5 位哈希>_<行号>`，dev 与 prod 相同。
- styled-components 无插件：B2 `sc-bdnzsD fqQkNb` → `sc-bdnzsD fKPRVD`（只有样式哈希变）；B3a `sc-bdnzsD fqQkNb` → `sc-gtstiM kjVuhS`，而 `sc-gtstiM` 在 B0 中属于 Logo 元素（编号整体后移一位）。
- styled-components + babel：`TopNav__Header-sc-18ixz66-0 Pcoqx` → B3b `SiteHeader__Header-sc-1k5umzu-0 fbaRpV`；B2 只把 `Pcoqx` 变为 `kIVGHV`。
- Emotion：`css-1bqz30w` → `css-pq3qhd`（B2）；dev 与 prod 类名一致（无标签后缀）。
- Vue：topnav 根元素 prod `data-v-c3013b0b`、dev `data-v-274c4e5f`；prod B2 → `data-v-e4fe04eb`；footer prod B1 `data-v-fec934e4` → `data-v-90bbd98c`。
- Tailwind：`bg-gray-800 …` → `bg-gray-900 …`（只有被改的那个工具类）。
- `<head>`：styled-components prod/dev 各 1 个 `style[data-styled]`；Emotion prod 1 个、dev 23 个 `style[data-emotion=css]`；CSS Modules/Vue/Tailwind prod 为 1 个 `<link>`，dev 为 `style[data-vite-dev-id]`（4/4/1 个）。所有方案 B1 后 JS/CSS 产物文件名哈希都变了（6/6）。

**结论**
1. 原样重建完全确定：6 方案 × prod/dev 共 12 组比较，0 个元素的任何属性发生变化。「实测」(n=35 元素/组)
2. 改一个**无关**组件的样式，不影响导航区任何 class/data-v（6 方案 prod+dev，导航区 0/24）；只影响 footer 自身：逐元素哈希方案（styled-components、Emotion、Tailwind）为 1/5，按文件哈希的方案（CSS Modules、Vue prod）为 5/5。「实测」(n=24 导航元素 × 12 组)
3. 改导航组件**自身**的一个颜色：CSS Modules 使 topnav 全部 7/7 元素、8/8 个 token 变化（哈希覆盖整个 .module.css 文件内容）；Vue prod 使 topnav 7/7 的 `data-v-*` 变化（class 本身 0/8 不变）；styled-components / Emotion / Tailwind 只有被改样式的那 1/7 个元素变化。同组件里的其他元素与 sidemenu（0/17）不受影响。「实测」(n=7+17)
4. 组件插入顺序：无插件的 styled-components 在别处新增一个 styled 组件后，页面上**所有** 35/35 元素的 `sc-*` 与样式类全部变化，且其中 25 个新 token 在旧抓取的同一区域里属于**另一个**元素（topnav 3、sidemenu 15、content 3、footer 4；误匹配风险）；带 babel 插件、CSS Modules、Emotion、Vue、Tailwind 均为 0/35。「实测」(n=35)
5. 文件移动/改名：Vue（prod 与 dev）与带 babel 插件的 styled-components 使被移动组件全部 7/7 元素变化；Vite 默认 CSS Modules、无插件 styled-components、Emotion、Tailwind 为 0/7。「实测」(n=7)
6. dev ≠ prod 只在 Vue 出现：所有 35/35 元素的 `data-v-*` 在 dev 与 prod 不同（dev 哈希只用路径，prod 用路径+源码）。其他 5 方案 dev 与 prod 的类名完全一致。「实测」(n=35)。由此 Vue 的 prod 构建里，组件 SFC 的任何改动（含模板/脚本）都会改变 scope id——本实验只验证了样式改动，模板/脚本改动部分为「推测」（依据 @vitejs/plugin-vue 6.1.1 源码 `getHash(normalizedPath + (isProduction ? source : ''))`）。
7. HMR：无插件 styled-components 在 HMR 后 topnav 7/7、14/14 token 全变，且与用同一份源码重启 dev server 的结果也 7/7 不同（即 HMR 产生的类名不可由重新加载复现）；其余 5 个方案 HMR 后与重启结果 0 差异。「实测」(n=7)
8. Tailwind 中“改样式”就是“改 class”：样式改动直接表现为工具类 token 替换（1/21）。「实测」(n=21 token)

## 2. 实验 2：自动生成 id

**设置**：每个库一页，含 Dropdown、带子菜单的 Menu、Tabs；全部**不手动传 id**。版本：React 19.3.1 与 18.3.1（自写组件，id 全部来自 `useId`；另用同一源码测了 19.0.9、19.1.10、19.2.9 的格式）；@mui/material 9.6.0；Radix（dropdown-menu 2.2.4、tabs 1.2.4、navigation-menu 1.4.4，React 19.3.1 与 18.3.1 各一）；element-plus 2.14.9（Vue 3.5.47）；antd 6.7.3（React 19.3.1）。prod 构建。
条件：run1/run2/run3 = 三个新 context（整页重载）；extra = 在被测组件**之前**插入一个额外的用 id 的组件（另一个 Tabs；MUI 用 TextField）；同页内打开/关闭/再打开下拉与子菜单；切到第 2 个 tab；在同页把被测 Tabs 卸载再挂载（模拟路由切换）。比较区域 = 页面主体 + 挂到 `<body>` 的 portal。

**id 格式（实测）**

| 来源 | 格式样例 |
|---|---|
| React 18.3.1、19.0.9 `useId` | `:r0:`、`:r2:-tab-0` |
| React 19.1.10 | `«r2»-tab-0` |
| React 19.2.9、19.3.1 | `_r_2_-tab-0`；计数为 32 进制（见到 `_r_d_`、`_r_12_`） |
| MUI 9.6.0 | Menu / List / Tabs 不生成任何 id（0 个）；TextField：`input#_r_0_`、`label#_r_0_-label for=_r_0_` |
| Radix | `radix-_r_6_-trigger-Overview` / `radix-_r_6_-content-Overview`（React 18：`radix-:r6:-…`）；NavigationMenu `radix-_r_0_-trigger-radix-_r_1_`；下拉内容 `radix-_r_5_` |
| Element Plus 2.14.9 | `el-id-9584-0`（`el-id-<随机整数>-<计数>`）、portal 容器 `el-popper-container-9584`；Tabs 由 name 生成 `tab-overview` / `pane-overview` |
| antd 6.7.3 | Tabs `rc-tabs-0-tab-overview` / `rc-tabs-0-panel-overview` / `rc-tabs-0-more`（模块级计数）；Menu `rc-menu-uuid-_r_1_-customers-popup`（含 useId） |

**稳定性（变化的带 id 元素 / A 中带 id 的元素；ref = aria-controls/-labelledby/for 等引用）**

| 条件 | React 19 / 18 useId | MUI 9 | Radix（R19 / R18） | Element Plus | antd 6 |
|---|---|---|---|---|---|
| 整页重载（run1 vs run2，run1 vs run3） | id 0/6，ref 0/7 | 无 id | id 0/8，ref 0/6 | id 3/9，ref 2/8（屏蔽随机前缀后 0/0） | id 0/5，ref 0/6 |
| 之前插入一个用 id 的组件 | **id 6/6，ref 7/7** | 无 id | **id 8/8，ref 6/6** | 3/9（屏蔽前缀后 0，插入的是 el-tabs） | **id 5/5，ref 6/6** |
| 下拉：第 1 次 vs 第 2 次打开（同页） | id 3/10（`_r_3_-item-0`→`_r_4_-item-0`） | 无 id | id 1/10（`radix-_r_d_`→`radix-_r_i_`），ref 0/8 | 0/9 | 0/5 |
| 子菜单：第 1 次 vs 第 2 次打开 | id 2/9 | 无 id | id 2/11，ref 2/10 | 0/9 | 0/6 |
| Radix NavigationMenu 再打开 | – | – | 0/9 | – | – |
| Tabs 卸载后重新挂载（同页） | **id 6/6**（`_r_2_`→`_r_7_`） | 无 id | **id 6/8**（`radix-_r_6_`→`radix-_r_12_`） | 0/9（name 派生） | **id 5/5**（`rc-tabs-0`→`rc-tabs-1`） |

**结论**
1. 基于 React `useId` 的 id（React 本身、Radix、antd 6 的 menu uuid）在整页重载之间完全不变（React 0/6、Radix 0/8、antd 0/5），但只要在前面插入一个同样调用 useId 的组件，后续 id 全部变化（6/6、8/8、5/5，ref 7/7、6/6、6/6）。「实测」
2. 同一页面内重复挂载会产生新 id：再次打开下拉/子菜单，凡是在“打开时才挂载”的组件里生成的 id 都递增（React 自写 3/10、2/9；Radix SubTrigger 1/10、子菜单 2/11），而由 Root 持有的 id（Radix `radix-_r_5_`、React 的 `aria-controls`）不变；Tabs 卸载重挂后 React 6/6、Radix 6/8、antd 5/5 变化。「实测」⇒ 单页应用中路由来回切换后 id 会持续漂移「推测」（只测了一次卸载/挂载）。
3. useId 的字面格式随 React 小版本变化：`:r0:`（18.3.1、19.0.9）→ `«r0»`（19.1.10）→ `_r_0_`（19.2.9、19.3.1）。同一份源码只升级 React 小版本，所有 useId 派生 id 的字符串都会变。「实测」(n=6 个 id × 5 个版本)
4. Element Plus 的 `el-id-<n>-<k>` 与 `el-popper-container-<n>` 中的 `<n>` 每次页面加载随机变化（4 次加载得到 9584 / 227 / 447 / 9003；每次重载 3/9 个 id、2/8 个引用变化），屏蔽该数字后为 0 变化；其 Tabs id 由 name 派生（`tab-overview`），重载、插入、卸载重挂都 0 变化。「实测」(n=9)。插入其他使用 el-id 计数器的组件（如 el-select）是否使计数后移未测「推测」。
5. MUI 9 的 Menu / List / Tabs 在不传 id 时不生成任何 id 或 aria 引用（0 个），只有表单类（TextField）用 useId。「实测」(n=全部快照 0 个 id)
6. antd 6 Tabs 的 `rc-tabs-<k>` 为模块级计数器：插入一个 Tabs 或卸载重挂都使 `rc-tabs-0`→`rc-tabs-1`。「实测」(n=5)
7. antd 6 下拉菜单项、MUI Menu 项、Element Plus 下拉项都不带 id；下拉/子菜单反复开关对这三者的 id 为 0 变化。「实测」

## 3. 实验 3：组件库大版本升级

**设置**：同一页面（横向 top nav 菜单、纵向 side menu 含展开的子菜单、3 个按钮），同一份源码：
- antd 4.24.16 / 5.29.3 / 6.7.3（均 React 18.3.1；npm 上无 7.x），仅 antd 4 额外 import `antd/dist/antd.css`；
- Element UI 2.15.14（Vue 2.7.16，Vite 7.3.8）vs Element Plus 2.14.9（Vue 3.5.47，Vite 8.4.2），源码只差 `<el-submenu>`/`<el-sub-menu>`；
- MUI 7.3.11 vs 9.6.0（npm 上无 8.x 稳定版，上一主版本为 7；AppBar+Tabs 顶栏、Drawer+List/ListItemButton+Collapse 侧栏）。
prod 构建；数字取“指针移开后”的快照（初始快照里 antd 4 首个菜单项带悬停类 `ant-menu-item-active`，因 Chromium 指针初始位于 (0,0)，移开后消失——已实测并排除）。对照：同版本两次加载、dev vs prod。

| 升级 | 区域（元素数 A→B） | DOM 结构（LCS 比/最大深度） | 对齐元素上 class token 移除/总数 | 交互项 class 变化/项数 | role 变化 | id |
|---|---|---|---|---|---|---|
| antd 4→5 | topnav 16→16 | 1.0，5→5 | 0/31 | 0/5 | 0 | 0→0 |
| | sidemenu 19→19 | 1.0，4→4 | 0/32 | 0/7 | 0 | 1→1 |
| | 按钮 6→6 | 1.0 | 0/7（+9 个新 token） | 3/3 | 0 | 0 |
| antd 5→6 | topnav | 1.0 | 1/32 | 0/5 | 0 | 0 |
| | sidemenu | 1.0 | 1/33 | 0/7 | 0 | 1→1 |
| | 按钮 | 1.0 | 3/16 | 3/3 | 0 | 0 |
| Element UI→Plus | topnav 5→5 | 1.0，1→1 | 0/7 | 0/4 | 0 | 0 |
| | sidemenu 11→13 | **0.917，3→5** | **4/15** | 1/7 | 0 | 0 |
| | 按钮 6→6 | 1.0 | 1/6 | 1/3 | 0 | 0 |
| MUI 7→9 | topnav 11→11 | 1.0，5→5 | 5/41 | **4/4** | 0 | 0 |
| | sidemenu 28→28 | 1.0，9→9 | 9/97 | **7/7** | 0 | 0 |
| | 按钮 3→3 | 1.0 | **9/24** | 3/3 | 0 | 0 |

**样例（before → after）**
- antd 4→5：菜单项 `ant-menu-item ant-menu-item-selected ant-menu-item-only-child` 不变；根 `ul.ant-menu…` 增加 `css-mncuj7`；按钮 `ant-btn ant-btn-primary` → `ant-btn css-mncuj7 ant-btn-primary ant-btn-color-primary ant-btn-variant-solid`；antd 5 在 4 个 top nav 项和 6 个 side menu 项上新增 `aria-describedby=:r0:` 等（antd 4、6 均无，且所指 id 不在抓取区域内）。
- antd 5→6：`css-mncuj7` → `css-1rwa7y7 css-var-root`（菜单根另加 `ant-menu-css-var`）；dev 下为 `css-dev-only-do-not-override-mncuj7` / `…-1rwa7y7`（antd 4 无此类）。
- antd 菜单 uuid：antd 4 `data-menu-id=rc-menu-uuid-65643-2-dashboard`，第二次加载变为 `rc-menu-uuid-45121-2-dashboard`（antd 5：`33685-2` → `28616-2`；同版本两次加载 topnav 5/16、sidemenu 7/19 元素的 data-* 变化，aria-controls 各 1 个）；antd 6 `rc-menu-uuid-:ra:-dashboard`，两次加载 0 变化。
- Element UI→Plus：`el-submenu is-opened` → `el-sub-menu is-opened`，`el-submenu__title` → `el-sub-menu__title`，`el-icon-arrow-down el-submenu__icon-arrow`（字体图标 `<i>`）→ `el-icon el-sub-menu__icon-arrow` + 内嵌 `<svg><path>`（多 2 个元素、深度 +2）；根 `el-menu` → `el-menu el-menu--vertical`；子菜单 `aria-haspopup="true"` 消失，取而代之是非标准属性 `ariahaspopup="true"`；默认按钮去掉 `el-button--default`，3/3 按钮新增 `aria-disabled="false"`；top nav 的 class、role、结构完全相同。
- MUI 7→9：移除的类 `MuiTabs-flexContainer`、`MuiDrawer-paperAnchorLeft`、`MuiDrawer-paperAnchorDockedLeft`、`MuiButton-containedPrimary`、`MuiButton-containedSizeMedium`、`MuiButton-outlinedPrimary`、`MuiButton-outlinedSizeMedium`、`MuiButton-containedError`；每个交互项的 Emotion 哈希类全部改变，如 Tab `css-1wvuz04` → `css-1lb9ru1`，按钮 `css-iafu2n` → `css-1sbna68`。dev vs prod：三区域 11/11、28/28、3/3 元素类名不同（dev `css-ptdwpq-MuiPaper-root-MuiAppBar-root`，prod `css-1fmwl5v`）。

**结论**
1. 三个库的升级都没有改变 role（所有对齐交互项 role 变化 0；antd n=15，Element n=14，MUI n=14），antd 与 MUI 的 DOM 结构（标签序列 LCS=1.0、深度不变）也完全不变；Element UI→Plus 只在子菜单图标处结构变化（11→13 元素，深度 3→5）。「实测」
2. antd 4→5→6 的 `ant-*` BEM 类在菜单项上 0/28 个 token 变化（topnav 14 + sidemenu 14）；变化集中在根元素/按钮上的 CSS-in-JS 哈希类（`css-<hash>`，5→6 换哈希，dev 为 `css-dev-only-do-not-override-<hash>`）以及按钮新增的 `ant-btn-color-*`/`ant-btn-variant-*`。「实测」
3. antd 4/5 的菜单 `data-menu-id`、`aria-controls`、子菜单 popup id 每次页面加载随机变化（版本内对照即变），antd 6 改用 React useId 后加载间稳定。「实测」(n=12 菜单元素)
4. Element UI→Element Plus：top nav 0/7 token、0 结构变化；side menu 4/15 token 变化（子菜单 BEM 块名 `el-submenu`→`el-sub-menu`、图标类与结构）、aria-haspopup 丢失（出现无效的 `ariahaspopup`）、按钮新增 `aria-disabled`。「实测」
5. MUI 7→9：`Mui*` 语义类大多保留，但 8 个 `Mui*` 类被移除（多为 variant+color、variant+size 组合类及 Drawer anchor 类）；所有 14 个交互项的 Emotion 哈希类都变了（tok 移除 topnav 5/41、sidemenu 9/97、按钮 9/24）。即在本页面上 `css-*` 哈希类 14/14 失配，而 `MuiButton-root`、`MuiTab-root`、`MuiListItemButton-root`、role、text 在 A、B 的同一对齐元素上都保留。「实测」(n=14 交互项)
6. 同版本两次加载（新 context）在 Element UI（n=22 元素）/ Element Plus（24）/ MUI 7、MUI 9（各 42）/ antd 6（41）上 0 变化；在 antd 4/5（41）上只有菜单 uuid 相关属性（data-menu-id 12 个、aria-controls 2 个、id 1 个）变化。「实测」

## 4. 跨实验要点（可供主报告引用）
- 文本与 role：实验 1 全部 84 组比较 × 4 区域（每组 35 元素）、实验 2 各项目 run1 vs run2/extra 的主体区域（474 个对齐元素）、实验 3 全部比较中，text 与 role 变化均为 0。「实测」
- 最脆弱信号（按本实验观察）：自动 id（插入组件即 100% 变化，同页重挂也会变；Element Plus 每次加载都变；antd 4/5 菜单 uuid 每次加载都变）、CSS-in-JS 哈希类（库升级 100% 交互项变化；无插件 styled-components 在别处加组件即全页变化）、Vue prod 的 data-v（改该组件样式即变、移动文件即变、dev/prod 不同）。「实测」
- 较稳定信号：库的语义类前缀（`ant-*` 在 4→5→6 菜单项 0 变化；`el-menu-item` 在 Element UI→Plus 0 变化；`Mui*-root` 保留），但存在个别 BEM 块改名（`el-submenu`）与弃用类删除（MUI 8 个）。「实测」
- 本实验未覆盖：webpack/Next.js（SWC 插件）构建、Emotion babel 插件（带 label）、MUI Pigment CSS、SSR/水合下的 useId 行为、Vue 2 的 scope id、真实大型代码库——相关结论均属「推测」。

## 5. 原始计数文件
- 实验 1：`experiments/exp1-build/summary.md`（6 方案 × 14 组比较的完整表）、`summary.json`、`comparisons/<scheme>__<比较>.{json,md}`，抓取 `captures/<scheme>-<prod|dev>-<B0|B0p|B1|B2|B3a|B3b>.json`、`<scheme>-dev-hmr.json`（快照 initial / hmrB2 / hmrB2B1）。
- 实验 2：`experiments/exp2-ids/summary.md`（id 格式清单 + 12 个条件的表 + 变化样例）、`summary.json`，抓取 `captures/<project>-<run1|run2|run3|extra>.json`（快照 initial、ddOpen1、ddClosed、ddOpen2、subOpen1、subClosed、subOpen2、navOpen1/2、tab2、tabsRemounted）。
- 实验 3：`experiments/exp3-upgrade/summary.md`（含每对的 token 类别、仅 A/仅 B token、role、aria、data-* 名称、标签计数）、`summary.json`、`comparisons/*.{json,md}`，抓取 `captures/<project>-<prod|prod-run2|dev>.json`（快照 initial、settled）。
