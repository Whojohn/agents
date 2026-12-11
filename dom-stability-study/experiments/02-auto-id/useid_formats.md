# React useId 实测格式表

实测日期 2026-12-11。方法：每个版本在 `useid-test/v/<ver>/` 单独 `npm i react@<ver> react-dom@<ver>`，esbuild 打包 production，Playwright Chromium 加载，读取 DOM 的 id（脚本 `useid-test/run.js`，原始结果 `useid-test/results.json`）。
测试组件树：`<main><Leaf/><Group(useId)><Leaf/><Leaf/><Fragment><Leaf/></Fragment></Group><Leaf/></main>`，每个 Leaf 一个 useId。
- CSR = `createRoot().render`；SSR = Node 里 `renderToString`，HTML 注入页面后 `hydrateRoot`（hydrate 后 id 与 SSR 输出一致，各版本无 hydration 报错/警告）。
- npm `latest` 实测时为 **19.3.1**（dist-tags：latest 19.3.1，backport 19.1.10）。

## 版本 → 示例 id（实测）

| React 版本 | CSR（createRoot）6 个 useId | SSR / hydrate 同树 | 外层字符 |
|---|---|---|---|
| 17.0.2 | **无 useId**（`typeof React.useId` = undefined，实测） | - | - |
| 18.2.0 | `:r0: :r1: :r2: :r3: :r4: :r5:` | `:R1: :R2: :Re: :Rm: :Ru: :R3:` | `:` `:` |
| 18.3.1 | 同 18.2 | 同 18.2 | `:` `:` |
| 19.0.0 / 19.0.9 | 同 18.x（`:r0:`…） | 同 18.x | `:` `:` |
| 19.1.0 / 19.1.10 | `«r0» «r1» «r2» «r3» «r4» «r5»` | `«R1» «R2» «Re» «Rm» «Ru» «R3»` | `«` `»`（U+00AB / U+00BB，非 ASCII） |
| 19.2.0 / 19.2.9 | `_r_0_ _r_1_ … _r_5_` | `_R_1_ _R_2_ _R_e_ _R_m_ _R_u_ _R_3_` | `_` `_` |
| 19.3.1（npm latest） | 同 19.2：`_r_0_`… | 同 19.2：`_R_1_`… | `_` `_` |

补充（实测）：
- 同一组件内第二个 useId：SSR 加 `H<n>` 后缀，如 `:R1H1:`、`«R1H1»`、`_R_1H1_`（n 为 32 进制）。
- `identifierPrefix`（createRoot/hydrateRoot/renderToString 选项）插在 r/R 之前：18.x/19.0 `:px-R1:`，19.1 `«px-R1»`，19.2+ `_px-R_1_`（19.2+ 的 R 与序号之间有 `_`）。
- 大多数版本中 18.2→19.0 格式没变；变化点只有 19.1.0（冒号→guillemet）和 19.2.0（→下划线）。（19.0.x 只测了 .0 和 .9，19.1 测了 .0 和 .10，19.2 测了 .0 和 .9，中间补丁版本未逐个测。）
- CSR 序号来自**模块级全局计数器** `globalClientIdCounter++`，`toString(32)`（读 react-dom 19.2.9 源码确认：`react-dom-client.production.js` 约 5623–5647 行）。因此：不分 root、不随卸载重置；页面里第 N 个被挂载（非 hydrate）的 useId 组件得 N-1。第 33 个起是 `:r10:`（32 进制）。
- SSR/hydrate 序号来自组件在树中的位置（tree id，32 进制）+ `H<n>`，所以与同树其他组件无关，但**在它前面插入/删除兄弟或祖先节点会改变它**。
- 同一个页面如果 SSR 内容 hydrate 后又有 CSR 新挂载的组件，会混着出现 `R` 与 `r` 两种。

## 建议正则（每版本）

| 版本 | CSR | SSR/hydrate | 带 prefix 时 |
|---|---|---|---|
| 18.x / 19.0 | `^:r[0-9a-v]+:$` | `^:R[0-9a-v]+(H[0-9a-v]+)?:$` | `^:[^:]*R...` 前缀可变，见合并正则 |
| 19.1 | `^«r[0-9a-v]+»$` | `^«R[0-9a-v]+(H[0-9a-v]+)?»$` | 同上 |
| 19.2+ | `^_r_[0-9a-v]+_$` | `^_R_[0-9a-v]+(H[0-9a-v]+)?_$` | 同上 |

## 合并正则（覆盖 18.x ~ 19.3，含 CSR/SSR、默认无 prefix）

```
^(?::r[0-9a-v]+:|:R[0-9a-v]+(?:H[0-9a-v]+)?:|«r[0-9a-v]+»|«R[0-9a-v]+(?:H[0-9a-v]+)?»|_r_[0-9a-v]+_|_R_[0-9a-v]+(?:H[0-9a-v]+)?_)$
```
更宽松（允许 identifierPrefix，也适合做「包含」匹配，如 `aria-controls="radix-:r1:-content-a"` 内嵌）：
```
(?::|«|_)(?:[\w-]*?)(?:r_?|R_?)[0-9a-v]+(?:H[0-9a-v]+)?(?::|»|_)
```
注意：宽松版会误匹配如 `_r_` 样的普通字符串，仅用于从已知「可能含 useId」的属性值里提取；全等匹配请用严格版。

## 稳定性要点（实测 + 源码）
- 同一份代码 CSR 刷新后 id 相同（计数器从 0 开始），但**在它前面多挂载一个 useId 组件，后面所有 CSR id 顺延**（主实验 R3 会量化）。
- 文档里含 `:`、`«`、`»` 的 id 用在 CSS 选择器需要转义（`#\:r0\:`）；`querySelector('#:r0:')` 会抛错。（`«»` 与 `:` 同理，属于常识性推断，未单独实测。）

## 各库 id 格式（实测，见 RESULTS.md；React 19.3.1 production）

| 库 | 版本 | 格式示例 | 是否含 useId | 备注 |
|---|---|---|---|---|
| Radix | react-select 2.4.4 等 | `radix-_r_1_`、`radix-_r_3_-trigger-a`、`radix-_r_3_-content-a`、Select 选项 `radix-_r_g_` | 是（`radix-` + React.useId，源码确认） | 无 useId 时退化为 `radix-<count>`（源码）。正则：`^radix-(?:_r_[0-9a-v]+_|:r[0-9a-v]+:|«r[0-9a-v]+»)(?:-.+)?$`（后两种为 React 18/19.1 的 useId 外壳，推导，未用 Radix 实测） |
| Headless UI | 2.2.10 | `headlessui-menu-button-_r_8_`、`headlessui-listbox-options-_r_n_`、`headlessui-tabs-tab-_r_c_`、`headlessui-listbox-option-_r_18_`、`headlessui-portal-root` | 是（React.useId） | 正则：`^headlessui-[a-z-]+-(?:_r_[0-9a-v]+_|:r[0-9a-v]+:|«r[0-9a-v]+»)$`；`headlessui-portal-root` 固定 |
| MUI | 9.6.0 | `_r_0_`、`_r_0_-label`、listbox `_r_5_`；固定 `menu-` | 是（React.useId；React<18 时 `mui-<n>`） | MUI Menu/Tabs 默认不生成 id |
| antd | 6.7.3 | Select：`_r_0_`、`_r_4__list`、`_r_4__list_0`；Tabs：`rc-tabs-0-tab-a`、`rc-tabs-0-panel-a`、`rc-tabs-0-more` | Select 是（rc-util useId→React.useId）；Tabs 否（独立计数器） | antd 6 不再出现 `rc_select_N`（antd 5/老 rc-select 未测）。Tabs 正则：`^rc-tabs-\d+-(tab|panel)-.+$` |
| Element Plus | 2.14.9 | `el-id-1115-9`、`el-popper-container-1115`；`tab-a`/`pane-a`（name 派生） | 否（Vue；`el-id-<随机 0-9999>-<序号>`） | 前缀每次加载随机（源码确认）。正则：`^el-id-\d{1,4}-\d+$` |
