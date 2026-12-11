# 实验 03：组件库大版本升级后，定位依据会不会变

日期 2026-12-11。所有数字来自本目录脚本的实测输出（`results/compare.json`、`results/survival_raw.json`、`results/compare.md`）；推测处已标注。

## 1. 精确版本（npm view 实查）

| 库 | 大版本 | 实际安装版本 | 备注 |
|---|---|---|---|
| antd | 4 / 5 / 6 | 4.24.16 / 5.29.3 / 6.7.3 | dist-tags: latest=6.7.3；latest-5=5.29.3；latest-4=4.24.16。用户记忆「4 和 5」已过时，6 已是 latest，故三个都测。图标包：@ant-design/icons 4.8.3 / 5.6.1 / 6.3.4 |
| @mui/material | 5 / 6 / 7 / 9 | 5.18.0 / 6.5.0 / 7.3.11 / 9.6.0 | **registry 中没有 8.x**（`npm view @mui/material@8` 404，versions 列表无 8.*），latest=9.6.0，next=10.0.0-alpha.0。「上一个大版本」按 7 -> 9 看，5、6 作补充。emotion 11.14.0/11.14.1 |
| element-ui | 2 | 2.15.14 | latest=2.15.14；唯一的更早大版本是 1.4.13（Vue 1，legacy），无意义，不测 |
| element-plus | 2 | 2.14.9 | 只有 2.x，没有「上一个大版本」。Element UI(Vue2) -> Element Plus(Vue3) 本身就是官方的「Vue3 重写版」，故作跨框架的一组对比（不是同包升级） |

框架版本：React 统一用 18.3.1（antd 4/5/6、MUI 5/6/7/9 的 peerDependencies 都允许 18：antd 4/5 `>=16.9`，antd 6 `>=18`，MUI 5/6/7/9 `^17||^18||^19`）。统一 React 版本是为了让差异只来自组件库本身；代价：没有测「各库搭配其推荐 React 19」的情形（推测：差异不大，未测）。Vue 2.7.16 + @vitejs/plugin-vue2 2.3.4；Vue 3.5.13 + @vitejs/plugin-vue 5.2.1；Vite 5.4.11（全部）。

## 2. 方法

- 每个版本一个独立 Vite 项目（`apps/<库>-<版本>/`，pnpm 安装、`vite build` 生产构建、`vite preview` 起服务，端口 5300–5308）。同族页面源码相同（`src/<族>/main.*`，由 `scripts/gen.mjs` 生成项目）。
- 页面内容：顶部水平菜单（Home / Products[子菜单 Phones、Laptops] / Docs / About）；侧边垂直菜单（Dashboard[选中] / Team[子菜单 Members、Roles] / Settings）；3 个按钮（Primary、Default、带图标 Search）；3 个 Tabs。
  - antd：`Menu`(horizontal/inline, items API)、`Button`、`Tabs`。
  - Element UI / Plus：`el-menu`、`el-submenu`/`el-sub-menu`、`el-menu-item`、`el-button`、`el-tabs`（全量引入）。
  - MUI（无菜单导航组件）：`AppBar`+`Toolbar`+`Button`（顶栏），`Menu`+`MenuItem`（Products 下拉），`Drawer`(permanent)+`List`+`ListItemButton`+`ListItemText`+`Collapse`（侧栏，Team 用 Collapse 展开），`Button`(contained/outlined/startIcon)，`Tabs`+`Tab`，图标用 `SvgIcon`（避免 icons-material 版本变量）。
- 采集（`scripts/run_capture.mjs`，Playwright 1.63 Chromium，1280x800，新上下文，networkidle + 1s）：两个状态——`initial`；`expanded`（先点 Team 展开侧栏子菜单，再点 Products 打开顶部子菜单/下拉）。每状态输出：元素 JSON（CONVENTIONS 格式，region=整页 body 全部元素，path 用 tag+:nth-child，不含 class）、完整 HTML、`ariaSnapshot`、截图，在 `captures/<族>/<版本>[.expanded].{json,html,aria.txt,png}`；另有 `<版本>.targets.json`（每个交互元素的 role/name、各类定位器）。无页面报错（pageerror/console error 均为 0）。
- 交互元素 17 个：initial 13（Home Products Docs About Dashboard Team Settings Primary Default Search Tab A/B/C）+ expanded 4（Phones Laptops Members Roles）。目标元素 = 以元素自身文字找到的叶子文字节点往上最近的可交互祖先（role=button/menuitem/tab/link、button、a）。
- 定位器（在**旧版本**页面上为每个目标生成，要求在旧版本上唯一且命中该元素才计入分母；再拿到**新版本**页面上执行，要求唯一命中新版本里同一目标）：
  1. CSS 类（仅组件类）：排除 `css-*`/`jss*` 哈希类，tag+全部类；不唯一时依次向上叠加祖先的类（后代选择器），仍不唯一才加 `:nth-child`，最后兜底整条 `>` 路径。注意它**包含状态类**（如 `ant-menu-item-selected`、`Mui-selected`），模拟「录制/复制选择器」的做法。
  2. CSS 类（含哈希类）：同上但哈希类也保留。
  3. 结构 XPath：`/html[1]/body[1]/div[1]/...`（每层 tag[序号]）。
  4. `getByText(label, exact)`：命中必须唯一，且其最近的目标祖先就是该目标。
  5. `getByRole(role,{name, exact:true})`：role+name 取自 **Playwright 自己的** ariaSnapshot（首版用 CDP 的 AX 名称，发现 `text-transform:uppercase` 的 MUI 按钮在 CDP 里是 "HOME" 而 Playwright 是 "Home"，故改用 Playwright 口径）。另测「默认」（非 exact、子串、忽略大小写）。
  6. id：元素自身 id（旧版本唯一才算）。
  7. data-*：元素自身第一个 data-* 属性（旧版本唯一才算）。
- 对照组：每个版本再用**全新浏览器上下文重新加载同一版本**，用同样的定位器去测，衡量「不升级，仅重新加载」是否就会失效（见各表第二块），以便把「升级造成的失效」与「随机/不稳定属性」区分开。
- 对比（`scripts/compare.mjs`）：同族所有版本对；「相邻」为官方大版本相邻对。类名分「组件前缀类」与「哈希/生成类」（正则 `^(css-|jss\d)`，包含 emotion `css-<hash>`、antd cssinjs `css-<hash>` / `css-var-root`）。ariaSnapshot 变化比例 = 1 − 2·LCS/(旧行数+新行数)。

## 3. 汇总

### 3.1 定位器存活率（存活数/有效数）

分母 = 旧版本上唯一且命中正确的定位器数；`-` = 旧版本上该定位器本身不存在（MUI 没有 id/data-*；MUI 的 Members/Roles 在 expanded 状态下被 Modal 设为 aria-hidden，无 role 可用，所以 role 分母是 15）。antd 的 id 只有 Tabs 3 个，data-* 为 `data-menu-id`/`data-node-key`。

| 升级 | 相邻 | CSS类(仅组件类) | CSS类(含哈希类) | 结构XPath | getByText | getByRole exact | getByRole 默认 | id | data-* |
|---|---|---|---|---|---|---|---|---|---|
| antd-4.24.16 → antd-5.29.3 | 是 | 17/17 | 17/17 | 15/17 | 17/17 | 17/17 | 16/16 | 3/3 | 0/11 |
| antd-4.24.16 → antd-6.7.3 | 否 | 17/17 | 17/17 | 15/17 | 17/17 | 17/17 | 16/16 | 3/3 | 0/11 |
| antd-5.29.3 → antd-6.7.3 | 是 | 17/17 | 12/17 | 17/17 | 17/17 | 17/17 | 16/16 | 3/3 | 0/11 |
| mui-5.18.0 → mui-6.5.0 | 是 | 17/17 | 0/17 | 17/17 | 17/17 | 15/15 | 15/15 | - | - |
| mui-5.18.0 → mui-7.3.11 | 否 | 17/17 | 0/17 | 17/17 | 17/17 | 15/15 | 15/15 | - | - |
| mui-5.18.0 → mui-9.6.0 | 否 | 10/17 | 0/17 | 17/17 | 17/17 | 15/15 | 15/15 | - | - |
| mui-6.5.0 → mui-7.3.11 | 是 | 17/17 | 16/17 | 17/17 | 17/17 | 15/15 | 15/15 | - | - |
| mui-6.5.0 → mui-9.6.0 | 否 | 10/17 | 0/17 | 17/17 | 17/17 | 15/15 | 15/15 | - | - |
| mui-7.3.11 → mui-9.6.0 | 是 | 10/17 | 0/17 | 17/17 | 17/17 | 15/15 | 15/15 | - | - |
| element-ui-2.15.14 → element-plus-2.14.9 | 是 | 13/17 | 13/17 | 15/17 | 17/17 | 13/17 | 13/17 | 3/3 | - |

**同版本重新加载对照（旧→同版本新开页面）**

| 版本 | CSS类(仅组件类) | CSS类(含哈希类) | 结构XPath | getByText | getByRole exact | getByRole 默认 | id | data-* |
|---|---|---|---|---|---|---|---|---|
| antd-4.24.16 | 17/17 | 17/17 | 17/17 | 17/17 | 17/17 | 16/16 | 3/3 | 0/11 |
| antd-5.29.3 | 17/17 | 17/17 | 17/17 | 17/17 | 17/17 | 16/16 | 3/3 | 0/11 |
| antd-6.7.3 | 17/17 | 17/17 | 17/17 | 17/17 | 17/17 | 16/16 | 3/3 | 11/11 |
| mui-5.18.0 | 17/17 | 17/17 | 17/17 | 17/17 | 15/15 | 15/15 | - | - |
| mui-6.5.0 | 17/17 | 17/17 | 17/17 | 17/17 | 15/15 | 15/15 | - | - |
| mui-7.3.11 | 17/17 | 17/17 | 17/17 | 17/17 | 15/15 | 15/15 | - | - |
| mui-9.6.0 | 17/17 | 17/17 | 17/17 | 17/17 | 15/15 | 15/15 | - | - |
| element-ui-2.15.14 | 17/17 | 17/17 | 17/17 | 17/17 | 17/17 | 17/17 | 3/3 | - |
| element-plus-2.14.9 | 17/17 | 17/17 | 17/17 | 17/17 | 17/17 | 17/17 | 3/3 | - |

**类名与结构（initial+expanded 状态取 expanded 行；括号内为 initial）**

| 升级 | 组件前缀类 交/并 (Jaccard) | 哈希/生成类 旧/新/交 | 元素数 | 最大深度 | path 对齐 Jaccard | 目标13+4个元素同标签/同内部包裹/同role+name | ariaSnapshot 变化比例 | aria-*数 | id数 |
|---|---|---|---|---|---|---|---|---|
| antd-4.24.16 → antd-5.29.3 | 50/55 (0.909) [45/50 (0.9)] | 0/1/0 | 78→78 [65→66] | 12→12 | 0.814 [0.926] | 17/17/17 of 17 | 0 [0] | 33→42 | 7→7 |
| antd-4.24.16 → antd-6.7.3 | 46/61 (0.754) [41/56 (0.732)] | 0/2/0 | 78→78 [65→66] | 12→12 | 0.814 [0.926] | 17/17/17 of 17 | 0 [0] | 33→33 | 7→7 |
| antd-5.29.3 → antd-6.7.3 | 51/61 (0.836) [46/56 (0.821)] | 1/2/0 | 78→78 [66→66] | 12→12 | 1 [1] | 17/17/17 of 17 | 0 [0] | 42→33 | 7→7 |
| mui-5.18.0 → mui-6.5.0 | 71/73 (0.973) [52/55 (0.945)] | 33/34/4 | 77→62 [55→42] | 14→14 | 0.805 [0.764] | 17/17/17 of 17 | 0 [0] | 8→8 | 0→0 |
| mui-5.18.0 → mui-7.3.11 | 71/73 (0.973) [52/55 (0.945)] | 33/35/4 | 77→62 [55→42] | 14→14 | 0.805 [0.764] | 17/17/17 of 17 | 0 [0] | 8→8 | 0→0 |
| mui-5.18.0 → mui-9.6.0 | 61/73 (0.836) [42/55 (0.764)] | 33/34/4 | 77→62 [55→42] | 14→14 | 0.805 [0.764] | 17/17/17 of 17 | 0 [0] | 8→8 | 0→0 |
| mui-6.5.0 → mui-7.3.11 | 73/73 (1) [54/54 (1)] | 34/35/34 | 62→62 [42→42] | 14→14 | 1 [1] | 17/17/17 of 17 | 0 [0] | 8→8 | 0→0 |
| mui-6.5.0 → mui-9.6.0 | 63/73 (0.863) [44/54 (0.815)] | 34/34/25 | 62→62 [42→42] | 14→14 | 1 [1] | 17/17/17 of 17 | 0 [0] | 8→8 | 0→0 |
| mui-7.3.11 → mui-9.6.0 | 63/73 (0.863) [44/54 (0.815)] | 35/34/25 | 62→62 [42→42] | 14→14 | 1 [1] | 17/17/17 of 17 | 0 [0] | 8→8 | 0→0 |
| element-ui-2.15.14 → element-plus-2.14.9 | 21/39 (0.538) [20/38 (0.526)] | 0/0/0 | 50→57 [50→57] | 11→11 | 0.726 [0.698] | 17/17/13 of 17 | 0.407 [0.35] | 13→19 | 6→8 |


### 3.2 关键示例（实测）

**antd 4 -> 5 -> 6**
- 类名几乎只增不减：4->5 组件前缀类没有任何一个消失（旧 50 个全部保留），新增 `ant-btn-color-default/primary`、`ant-btn-variant-outlined/solid`、`ant-btn-icon`；5->6 改名/调整集中在 Tabs：`ant-tabs-tabpane`、`ant-tabs-tabpane-active`、`ant-tabs-content-holder`、`ant-tabs-content-top` 消失，出现 `ant-tabs-body`、`ant-tabs-body-holder`、`ant-tabs-content-active`，并新增 `ant-menu-css-var`、`ant-tabs-css-var`、`css-var-root`。`ant-menu-item`、`ant-menu-submenu-title`、`ant-btn`、`ant-tabs-tab` 在三个版本同名。
- antd 4 完全没有哈希类，5 引入 1 个 `css-mncuj7`，6 换成 `css-1rwa7y7`（+`css-var-root`）；含哈希类的 CSS 选择器 5->6 只剩 12/17。
- DOM 结构：元素数 65/66/66，最大深度 12/12/12，5->6 的 path 集合完全一致（Jaccard 1.0）；4->5 差 1 个元素（Jaccard 0.926 initial），Popup 子菜单所处的 body 子节点位置变了：antd 4 的 `Phones` XPath `/html/body/div[2]/div/div/ul/li[1]` 在 antd 5/6 中不再命中（结构 XPath 15/17）。
- role/可访问名：17 个目标 role 与 name 全部不变；ariaSnapshot 逐行完全相同（变化比例 0）。aria-* 属性出现次数 33→42（antd 5 增加 `aria-orientation`、`aria-describedby`）→33（antd 6）。
- id/data-*：Tabs 的 `id="rc-tabs-0-tab-a"` 三版本不变；`data-menu-id` 含随机串（antd 4/5：`rc-menu-uuid-<随机数>-1-home`，每次加载都变；antd 6：`rc-menu-uuid-:r0:-home`，来自 React useId，重新加载同版本稳定，但跨大版本 0/11）。

**MUI 5 -> 6 -> 7 -> 9**
- 组件类（`MuiButton-root` 等）5->6 全部保留且只新增 `MuiDrawer-anchorLeft`、`MuiTabs-list`（前缀类 Jaccard 0.945 initial / 0.973 expanded）；6->7 的组件类**完全相同**（Jaccard 1.0，且哈希类 34/35 都保留，因为样式没变则 emotion 哈希相同）。
- 7->9 删除了 10 个组件类，全部是颜色/尺寸变体组合类：`MuiButton-textInherit`、`MuiButton-textSizeMedium`、`MuiButton-containedPrimary`、`MuiButton-containedSizeMedium`、`MuiButton-outlinedPrimary`、`MuiButton-outlinedSizeMedium`、`MuiButton-iconSizeMedium`、`MuiDrawer-paperAnchorLeft`、`MuiDrawer-paperAnchorDockedLeft`、`MuiTabs-flexContainer`；`MuiButton-root`、`MuiMenuItem-root`、`MuiTab-root`、`MuiListItemButton-root` 等基础类保留。凡是把变体类（如 `.MuiButton-containedPrimary`）写进选择器的定位器在 v9 失效：CSS 类定位器 7->9 只剩 10/17（Home/Products/Docs/About/Primary/Default/Search 失效；Tabs、侧栏 ListItemButton、MenuItem 存活）。
- 哈希类每个大版本几乎全变：5->6 旧 33 个只有 4 个保留；含哈希类的 CSS 定位器 5->6 为 0/17、7->9 为 0/17（6->7 例外 16/17）。哈希类在同一版本重新加载时稳定（17/17），说明它「随版本/样式内容变，不随加载变」。
- DOM：5->6 初始元素数 55->42，原因是 v5 给每个 ButtonBase 都渲染一个空 `span.MuiTouchRipple-root`（13 个），v6 起首次交互前不渲染（实测 5.18.0 HTML 有 13 个，6.5.0 有 0 个）；最大深度不变；标签链（按钮、`div role=button` 的 ListItemButton、`li role=menuitem` 的 MenuItem、`button role=tab`）逐个目标都不变。6、7、9 之间 path 集合 Jaccard 1.0。
- ARIA：role+name 17 个目标全部保持（Playwright 口径）；ariaSnapshot 逐行不变。注意 MUI Menu 打开时整个 root 被 `aria-hidden`，expanded 的 ariaSnapshot 只剩弹出菜单 3 行（所有版本一致），这是 Modal 行为不是升级差异。ListItemButton 在 v5–v9 都是 `div role=button`，没有变成 `li` 或 `button`。
- MUI 没有任何 id/data-* 可用于定位。

**Element UI (Vue2) -> Element Plus (Vue3)**（跨框架重写，期望最差）
- 组件前缀类 Jaccard 约 0.53；`el-menu-item`、`el-menu`、`el-button`、`el-tabs__item` 等同名，但子菜单整族改名：`el-submenu`/`el-submenu__title`/`el-submenu__icon-arrow` -> `el-sub-menu`/`el-sub-menu__title`/`el-sub-menu__icon-arrow`；`el-button--default` 在 Plus 中没有了；图标由 `<i class="el-icon-search">` 字体图标改为 `<i class="el-icon"><svg>`，旧的 `el-icon-*` 全部消失；新增 `el-popper`、`el-tooltip__trigger`、`el-menu--popup-container`、`el-menu--vertical`。
- 元素数 50->57（图标 svg、tooltip 触发层）；最大深度同为 11；ariaSnapshot 变化比例 0.35（initial）/0.407（expanded）。
- **可访问名变化**：Element UI 的字体图标把私有区字符放进可访问名（`Products \ue6df`、`\ue7b9 Dashboard`、`Team \ue6df`、`\ue778 Search`），Element Plus 是干净的 `Products`/`Dashboard`/`Team`/`Search`——所以 `getByRole('menuitem',{name:'Dashboard',exact:true})` 这类 role+name 定位器在旧版本上要带着那个私有字符才唯一，到新版本 4/17 失效（13/17）。默认（子串）匹配同样 13/17，因为旧定位器里带了私有字符。
- 结构 XPath 15/17（2 个失效为 Products 弹出层的挂载位置变化）；CSS 类 13/17（Products、Team、Default、Search 相关类改名/消失）。

### 3.3 同版本重新加载对照

除 antd 4/5 的 `data-menu-id`（0/11，含随机 uuid）外，所有定位器在同版本重新加载后 100% 存活。也就是说上表的失效都来自升级，而不是页面每次加载的随机性；唯一例外 data-* 是「每次加载就失效」的。

## 4. 结论

1. **（实测）文字（getByText）与 role+name（getByRole）是升级后最稳的定位依据**：antd 4->5->6 与 MUI 5->6->7->9 的所有相邻与跨版本对，17/17（text）、15–17/15–17（role）全部存活，没有一次多命中或命中错元素。
2. **（实测）role+name 在 Element UI -> Plus 上降到 13/17，原因是字体图标字符进入可访问名**；若用子串/正则匹配 name 或避开图标项，则不受影响（推测，未单独测）。文字定位在此仍 17/17（`getByText` 命中的是文字 span，不含图标字符）。
3. **（实测）组件前缀类的存活取决于「是否写了变体/状态类」**：antd 4->5->6 17/17；MUI 5->6->7 17/17，但 7->9 因变体类被删减只剩 10/17；Element 13/17。基础类（`ant-menu-item`、`MuiButton-root`、`el-menu-item`）在同一库族内最稳，变体类（`MuiButton-containedPrimary`、`ant-tabs-tabpane`、`el-submenu`）改名风险最高。
4. **（实测）哈希/生成类基本不能用于定位**：MUI 含哈希类的选择器 5->6、7->9 均 0/17，antd 5->6 12/17；它们不随重新加载变，但随版本变。antd 4 无哈希类。
5. **（实测）结构 XPath 受弹出层挂载位置和包裹层影响**：antd 4->5 15/17，Element 15/17（均因弹出层的 body 子节点序号变化），MUI 17/17（含 5->6 少了 13 个 ripple span，因为它们在目标之后/内部，未改变目标路径）。主文档流内的元素结构 XPath 很稳，portal 弹出内容不稳。
6. **（实测）id 与 data-*：测试页里可用样本很少（antd Tabs 3 个 id，三版本不变；MUI、Element 的菜单项没有 id）；`data-menu-id` 含随机串，antd 4/5 每次加载都变，antd 6 同版本稳定但跨版本失效（0/11）。** 不要把 antd 的 `data-menu-id` 当定位依据。
7. **（实测）DOM 层数和标签几乎不变**：antd/MUI 的所有版本对里，目标元素的标签、深度、内部包裹链都相同（仅 antd 4->5 的 Popup 内元素深度有差异）；元素数变化主要来自装饰性节点（MUI v5 的 ripple span、Element Plus 的图标 svg）。
8. **（实测）ariaSnapshot：antd 和 MUI 所有版本对逐行零差异（变化比例 0）；Element UI -> Plus 为 0.35–0.41**。aria-* 属性的**数量**会变（antd 4->5 33->42，Element 13->19），但对用户可见的 role/name 树未变。
9. **（推测）对 RPA/agent 的策略建议**：首选 role+name 或可见文字；其次 `data-testid` 一类自己加的属性（本实验未测，因为库本身不提供）；组件基础类可作为辅助，勿含变体/状态/哈希类；弹出层内容用 role/文字，不用结构 XPath。

## 5. 局限（务必注意）

- 页面很小（17 个目标，3 个 Tabs 项只占 3 个），分母小，比例的粒度粗（例如 id 只有 3 个）；不同库的分母不可直接横向比较。
- 只测了 Chromium 生产构建的初始/展开两个状态，没有测悬停、禁用、折叠态菜单（`inline-collapsed`）、深层子菜单、Select/Dropdown 等其他组件；组件库其他组件的升级影响可能更大（推测）。
- React 统一 18.3.1，没有按各库推荐的 React 19 测；antd 6 的 `data-menu-id` 格式 `:r0:` 来自 React 18 useId，用其他 React 版本可能变化（推测）。
- 没有 MUI v8（registry 无此版本）。Element「升级」是 Vue2->Vue3 的跨框架重写，不是同包大版本升级。
- 定位器是自动生成的「合理默认」，不同的人写法不同（例如手写 `.ant-menu-item:has-text("Docs")`）；这里的 CSS 定位器包含状态类，偏脆弱，存活率偏保守。
- 「命中正确元素」用 `data-rpa-target` 标记比较，仅在目标页上动态添加，不影响采集的 HTML/JSON（标记在采集之后）。

## 6. 文件

- `scripts/gen.mjs`（生成项目）、`build_all.sh`、`lib.mjs`、`run_capture.mjs`（采集+存活矩阵）、`compare.mjs`（对比）。
- `src/<族>/main.*` 页面源码；`apps/` 构建项目（含 node_modules，约 570MB，可删除，`apps/.gitignore` 已忽略）。
- `captures/<族>/...` 采集；`results/survival_raw.json`（每个定位器每个版本对的结果）、`results/compare.json`、`results/compare.md`、`results/capture_log.txt`。
