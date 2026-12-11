# 实验 02：自动生成 id 的稳定性（React useId / MUI / Radix / Headless UI / antd / Element Plus）

日期 2026-12-11。所有数字来自 `captures/`（production）与 `captures-dev/`（dev）的实测采集，由 `compare.cjs` 生成（`diffs/summary.{json,md}`、`diffs/<lib>.json`；dev 为 `diffs-dev/`）。标注：【实测】=本实验数据；【源码】=读了库源码确认；【推测】=未验证。

## 1. 方法
- React 项目 `react-app/`（Vite 8.4.2 + @vitejs/plugin-react 6.3.1），Vue 项目 `vue-app/`（Vite 8.4.2 + @vitejs/plugin-vue）。版本取 2026-12-11 npm 最新稳定版：

| 包 | 版本 |
|---|---|
| react / react-dom | 19.3.1 |
| @mui/material | 9.6.0（@emotion/react 11.14.0） |
| @radix-ui/react-select / dropdown-menu / tabs / react-id | 2.4.4 / 2.2.4 / 1.2.4 / 1.1.6 |
| antd | 6.7.3（@rc-component/select 1.12.1, tabs 2.0.0, dropdown 2.0.2, menu 1.6.3, util 1.14.1） |
| @headlessui/react | 2.2.10 |
| vue / element-plus | 3.5.47 / 2.14.9 |

- 每库一个页面（`react-app/src/<lib>.jsx`，`vue-app/src/App.vue`），三个区块：`dropdown`（Select / Listbox / el-select）、`menu`（DropdownMenu / Menu / Dropdown）、`tabs`；Element Plus 额外有 `navmenu`（el-menu 子菜单，点击展开）；另有 `useid` 页（纯 `useId` 手写下拉/菜单/tabs）。MUI 使用 TextField select + Menu + Tabs，且**不手写任何 id**（MUI 的 Menu/Tabs 本身不生成 id，见 §4）。无 StrictMode。
- 构建：`vite build` + `vite preview`（production，端口 5201-5204）；dev：`vite`（5211-5214，先预热依赖优化再采集）。两个构建：base（`PRE=0`）与 pre（`PRE=1`，在 dropdown 前插入一个同库的 Select（Radix/antd/Headless/MUI/Element Plus 为各自的 Select，useid 页为 useId 输入框 + 原生 select），它会消耗 id 但本身不打开）。
- 渲染：R1 = 新 browser context 加载 base；R2 = 关闭 context 后新 context 再加载 base；R3 = 新 context 加载 pre。同一 context 内按固定脚本操作：init →（卸载再挂载 `remount0`）→ 打开 dropdown（open1）→ Esc → closed1 → 再打开（open2）→ Esc → menu 同样 →（Element Plus 的 navmenu）→ 点击第二个 tab（tabs-b）→ 卸载 → 再挂载（remount，在所有交互之后）。`capture.cjs` 实现。
- 采集：所有带 `id` 或带引用属性（aria-controls / aria-labelledby / aria-describedby / aria-activedescendant / for / aria-owns / aria-details / aria-errormessage）的元素；path 为结构路径，区块内元素以 `sec[<name>]` 起头，弹层元素为 `body>div:nth-child(k)…`。JSON 格式遵循 CONVENTIONS（顶层 `elements`=init 状态，另有 `states` 存各状态）。每状态另存 `<render>.<state>.html` 和 `.aria.yml`（ariaSnapshot）。
- 对比：按（状态, path）对齐；统计对齐上的 id 数、变化数；引用属性的值逐个比；仅一侧出现的元素计为 -/+。排除 `root`、`app`。
- 注意：R1 流程里 init 之后紧跟一次卸载再挂载（`remount0`），所以后面「打开弹层」状态里的 React id 序号已经比 init 大（例如 MUI init 是 `_r_0_`，open1 是 `_r_4_`）。R1/R2/R3 流程完全相同，所以三者之间的对比公平，但绝对数值不能和 init 直接比。

## 2. 汇总表（id 变化数/对齐 id 总数；括号为引用属性变化数/对比数）

production 构建。dev 构建在全部 204 个（库×对比×状态）单元格上与 production 的变化数/总数/引用属性数完全一致【实测，`diffs-dev/`】。

| 库 | 组件/状态 | R1 vs R2（刷新） | R1 vs R3（前面插入组件） | 弹层 open1→open2 | 卸载再挂载（init→remount0） |
|---|---|---|---|---|---|
| useid（手写） | 初始（menu 按钮、tabs 等） | 0/4 (refs 0/5) | 4/4 (5/5) | - | 4/4 (5/5) |
| useid | menu 打开 | 0/5 | 5/5 | 0/5 | - |
| MUI 9.6 | 初始（Select 的 label/combobox/隐藏 input） | 0/3 | 3/3 | - | 3/3 |
| MUI | Select 弹层打开 | 0/5 | 4/5 | 0/5 | - |
| MUI | Menu 打开 | 0/3 | 3/3 | 0/3 | - |
| MUI | Tabs | 0/3 | 3/3（无 Tabs 自有 id；这 3 个是 Select 的） | - | - |
| Radix | 初始（Menu 触发器 + Tabs 4 个） | 0/5 | 5/5 | - | 5/5 |
| Radix | Select 弹层打开 | 0/8 | 8/8 | **2/8**（引用属性 2/7） | - |
| Radix | DropdownMenu 打开 | 0/6 | 6/6 | 0/6 | - |
| Headless UI 2.2 | 初始（listbox-button / menu-button / tab / panel） | 0/6 | 6/6 | - | 6/6 |
| Headless | Listbox 打开 | 0/10 | 9/10 | **2/10**（option id） | - |
| Headless | Menu 打开 | 0/10 | 9/10 | **2/10**（menu-item id） | - |
| antd 6.7 | 初始（Select 的 `_r_*` 1 个 + rc-tabs 4 个） | 0/5 | 1/5 | - | 5/5 |
| antd | Select 打开 | 0/8 | 4/8 | 0/8 | - |
| antd | Dropdown 打开 | 0/8 | 4/8（引用属性 0/4） | 0/8 | - |
| antd | Tabs（点第二个 tab） | 0/9 | 4/9 | - | - |
| Element Plus 2.14 | 初始 | **9/13**（refs 3/7） | 8/12 | - | 8/13 |
| Element Plus | Select 打开 | 9/13 | 8/12 | 0/13 | - |
| Element Plus | Dropdown 打开 | 9/13 | 8/12 | 0/13 | - |
| Element Plus | el-menu 子菜单打开 | 9/13 | 8/12 | 0/13 | - |
| Element Plus | Tabs | 9/13 | 8/12 | - | - |

补充说明：
- Element Plus 的「对齐 id 总数」13 含 `tab-a tab-b pane-a pane-b`（由 tab 的 `name` 派生，不变）等；变化的 9 个是 `el-id-<随机前缀>-<序号>` 和 `el-popper-container-<随机前缀>`（R1 vs R2）。R1 vs R3 的 8/12 里，popper 容器内的元素在 R3 里因 Pre 的 popper 排在前面而按 path 错位对齐，所以该列的细粒度数字有对齐误差；结论（前缀每次加载都变，所以 100% 的自动 id 都变）不受影响。
- R1 vs R3 的 MUI/antd/Radix「变化 < 全部」是因为这些库里有些 id 不依赖插入的组件（antd 的 `rc-tabs-N` 自己有独立计数器，Pre 里没有 Tabs，所以不变；MUI 弹层 `menu-` 是固定名）。
- Menu/Tabs：MUI 的 Menu、Tabs 在不手写 id 时不产生任何 `id` 属性（实测 menu-open1 与 init 的 id 集合相同）；这是库行为，实际项目里手写的 id 另算。
- 卸载再挂载（同一 JS 上下文内，计数器不重置）：除 Element Plus 的name派生 id 外 **100%** 的自动 id 变化（R1，early 与 late 两次测量结果相同：react 系 5/5 等）。

## 3. 变化模式与示例（实测）

| 库 | 格式示例（production, React 19.3.1） | R1 vs R3 模式 | 卸载再挂载模式 |
|---|---|---|---|
| useId | `_r_0_`、`_r_2_-tab-0` | 序号 +2（Pre 消耗 2 个 useId） | 序号继续往上走（init→remount0 +3） |
| MUI | `_r_0_-label`、`_r_0_`（combobox）、`_r_5_`（listbox）、固定 `menu-` | 序号 +3（Pre 的 TextField 消耗 3 个） | +4 |
| Radix | `radix-_r_1_`、`radix-_r_3_-trigger-a`、`radix-_r_3_-content-a`、Select 弹层 `radix-_r_8_` | 序号 +1 | +8 |
| Headless UI | `headlessui-listbox-button-_r_2_`、`headlessui-menu-button-_r_8_`、`headlessui-tabs-tab-_r_c_`、`headlessui-listbox-options-_r_n_`、`headlessui-listbox-option-_r_18_` | 序号 +6（base32 序号，整体平移） | +20 |
| antd | Select：`_r_0_`、listbox `_r_4__list`、option `_r_4__list_0`；Tabs：`rc-tabs-0-tab-a`、`rc-tabs-0-panel-a`、`rc-tabs-0-more` | Select 序号 +2；`rc-tabs-N` 不变 | Select +4；`rc-tabs-0` → `rc-tabs-1`（+1） |
| Element Plus | `el-id-1115-9`（随机前缀 1115 + 序号）、`el-popper-container-1115`；tabs 为 `tab-a` / `pane-a`（name 派生） | 随机前缀整体变 + 序号后移 | 前缀不变，序号 +10 |

「React 系」的序号是 base32（0-9a-v），表中 `_r_8_`→`_r_e_` 这类变化在 `compare.cjs` 里先转十进制再算差。

- R1 vs R2（刷新）：React 系 5 个库（useId、MUI、Radix、Headless、antd）**全部 0 变化**【实测】。Element Plus **自动 id 全变**：R1 `el-id-3572-*` → R2 `el-id-2884-*`（该次采集）；变化的只是前缀，序号部分相同（`-9`→`-9`）【实测】。
- 弹层重开（同一页面内 open1→close→open2）：MUI、antd、Element Plus、手写 useId 为 0 变化；**Radix Select** 的选项 id（`radix-_r_g_`→`_r_k_`）变，2/8，其中 aria-labelledby 引用也跟着变（2/7）；**Headless UI** Listbox 的 option（`…-option-_r_18_`→`_r_1a_`）、Menu 的 menu-item（`_r_1c_`→`_r_1e_`）每次打开都变（2/10）【实测】。Radix DropdownMenu（0/6）、Headless 的 button/options/items 容器 id 不变。R2、R3 渲染里复测结果相同（Radix Select 2/8、Headless 2/10~2/11、其余 0）。
- 卸载再挂载：React 系 100% 变化（计数器是模块级全局，不重置），Element Plus 自动 id 也变（序号 +10，前缀不变）【实测】。

## 4. 原因分析
- React `useId` CSR：序号来自 react-dom 模块级全局计数器 `globalClientIdCounter++`，`toString(32)`，格式 `_r_<n>_`（19.2+）【源码：`react-dom-client.production.js` 5623–5647 行，19.2.9】。它不随组件卸载重置，所以「刷新后相同」只因为同一份代码每次从 0 开始；任何先挂载的 useId 组件都会让后面的 id 顺延【实测：R3 全部 +N】。
- MUI：`@mui/utils` 的 useId 在有 `React.useId` 时直接用它（`_r_*`），否则用全局计数器 `mui-<n>`【源码：`@mui/utils/useId/useId.mjs`】。本实验 React 19，所以是 `_r_*`【实测】。
- Radix：`@radix-ui/react-id` 用 `React.useId()` 并加 `radix-` 前缀，无 useId 时退化为 `count++`【源码：`@radix-ui/react-id/dist/index.mjs`】。Select 弹层选项是弹层每次打开时重新挂载的组件，各自调用 useId，因此每次打开 id 不同【实测 + 推测其机制：未逐个读 Select 源码确认】。
- Headless UI：`headlessui-<部件>-<kind>-<id>`，id 来自它自己的 `useId` hook（实测值是 `_r_*`，来源于 React.useId）；option/menu-item 在每次打开时重新挂载，所以重开后变【实测；id 前缀与 `id=${…}` 拼法见 `menu.js` 压缩源码】。
- antd 6：Select 使用 `@rc-component/util` 的 `useId`——有 `React.useId` 就直接用它（`_r_*`），否则才用全局计数器 `rc_unique_<n>`【源码：`@rc-component/util/lib/hooks/useId.js`】。因此 **antd 6 + React 18+/19 不再出现 `rc_select_0` 这种格式**【实测】。Tabs 使用独立的模块级计数器 `uuid`，在 mount 的 `useEffect` 里赋值：`rc-tabs-${uuid}`，`uuid += 1`【源码：`@rc-component/tabs/lib/Tabs.js` 约 87–93 行】；全局计数、不随卸载重置，故卸载再挂载 `rc-tabs-0`→`rc-tabs-1`【实测】；它和 React 的 useId 计数器互不影响，所以在前面插入 Select 不会改变 Tabs id【实测】，但前面插入另一个 Tabs 会偏移【推测，未测】。（antd 5 / 更老 rc-select 的 `rc_select_N` 格式本次没测，不能下结论。）
- Element Plus：`useId` 返回 `` `${namespace}-id-${prefix}-${current++}` ``，其中默认注入对象 `defaultIdInjection = { prefix: Math.floor(Math.random()*1e4), current: 0 }` 在**模块加载时**生成随机前缀；`el-popper-container-<prefix>` 同理【源码：`element-plus/es/hooks/use-id/index.mjs`】。所以每次页面加载前缀都是新的随机数（0–9999），序号随组件创建顺序递增【实测：3572 vs 2884 vs 1115 等】。官方提供 `ID_INJECTION_KEY` 让 SSR 提供固定 prefix（源码里的警告文本给出了用法）；本实验未用，因此这是默认行为。`tab-a`/`pane-a` 之类由 `name` 派生，稳定【实测】。
- dev 与 production：本实验中二者的数值完全一致（204 个单元格）【实测】。React StrictMode 双渲染在 dev 下可能改变 useId 计数——未测【推测】。

## 5. 结论（对 RPA / AI agent）
1. 【实测】React 18+ 系的自动 id（useId、MUI、Radix、Headless UI、antd Select）在「同一份构建、同样的操作顺序」下刷新后一致；但对「前面多渲染了一个会消耗 id 的组件」极不稳定——后面所有同类 id 整体平移，等同于没有稳定性。不要把 `:r5:`/`_r_5_`/`radix-_r_3_-trigger-a`/`headlessui-menu-button-_r_8_` 的序号写进定位器；可以用稳定部分（`radix-…-trigger-`、`headlessui-menu-button-`、`rc-tabs-…-tab-<key>` 中的 key）做前缀/后缀匹配，或通过 aria-controls/aria-labelledby 的引用关系动态解析。
2. 【实测】Element Plus 的 `el-id-<随机>-<n>` 每次加载前缀都变，不可作为定位依据；`tab-<name>`/`pane-<name>` 稳定。
3. 【实测】antd Tabs 的 `rc-tabs-<N>-tab-<key>`：N 为全局挂载序号，同一页面首次加载稳定，卸载重挂或插入其他 Tabs 会变；`<key>` 稳定。
4. 【实测】弹层重开：Radix Select 选项和 Headless UI 的 option/menu-item id 每次打开都变，不能缓存这些 id；MUI/antd/Element Plus 弹层 id 重开不变（antd 与 Element Plus 弹层关闭后仍留在 DOM）。
5. 局限：每个库只测了 1 个典型配置（React 19.3.1、无 StrictMode、无 SSR/hydrate）；SSR 下 React id 为位置编码（见 `useid_formats.md`），本实验没把库放到 SSR 里测。Pre 组件的类型和数量会改变偏移量，结论是「会偏移」而不是具体偏移值。

## 6. 文件
- 脚本：`capture.cjs`、`compare.cjs`；项目：`react-app/`、`vue-app/`（`node_modules`、`dist-*` 已在 `.gitignore`，构建产物可由 `PRE=0 OUT=dist-base vite build` / `PRE=1 OUT=dist-pre vite build` 复现）。
- 数据：`captures/<lib>/R{1,2,3}.json` + `.html` + `.aria.yml`（prod），`captures-dev/`（dev）；对比：`diffs/`、`diffs-dev/`。
- useId 版本格式：`useid_formats.md`（脚本在 `useid-test/`）。
