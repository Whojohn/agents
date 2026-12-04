# 下拉选项可见性裁决：收起 vs 展开 × 各种页面表示

日期 2026-12-04。靶子 http://127.0.0.1:9530/vue-element-admin/，Cookie `Admin-Token=admin-token`。Chrome for Testing 158（/opt/pw-browsers/chromium-1243），无头，视口 1280x800，Playwright 1.63.0，chrome-devtools-mcp 1.15.0（MCP stdio，`--browserUrl http://127.0.0.1:9334`）。不用 LLM。

## 1. 先弄清 C 组测的是什么
读 `03-browser-frameworks/perception-test.md` 和 `~/bench/scripts/C/perception/run.cjs`（第 135–160 行）：
- 测的是 `#/table/complex-table` 筛选栏里的**第 2 个 el-select（placeholder "Type"，4 个选项：China(CN)/USA(US)/Japan(JP)/Eurozone(EU)）**；
- 状态是**展开后**：脚本先 `locator('.filter-container .el-select').nth(1).locator('input').click()`，等 800ms，再取快照；分母 4 = 此刻 DOM 中可见的 `li.el-select-dropdown__item`；
- 没有测收起状态；它自己也注明“该页 DOM 里一共有 13 个 `.el-select-dropdown__item`，其余 9 个隐藏”，但没有对这 13 个做收起态计数。
说明书的 13/13 来自事件监听器法，对象是**页面刚加载、没有点开任何下拉**时 DOM 里的 13 个选项（complex-table 上 Imp 3 + Type 4 + Sort 2 + 分页 4 = 13，与 explore_dom.out.txt 的 `items:13` 一致）。分母口径也不同：说明书是整页 13，C 组是单个已展开下拉的 4。

## 2. 实验设计
- 每个下拉各测两种状态，**每次都是新加载页面（goto + reload）**：①收起：不做任何操作；②展开：真实鼠标点击（Playwright `click`）打开，el-select 点 input，el-dropdown 点触发器；cr-user 点开后再键入 `a` 触发远程搜索。
- 选项 = 该下拉自己的 popper 里的 `li.el-select-dropdown__item`（el-select）/ `li.el-dropdown-menu__item`、`label.el-checkbox`（el-dropdown）。popper 定位：el-select 用 `__vue__.$refs.popper.$el`，el-dropdown 用触发器的 `aria-controls` 指向的 id。
- **消除同名误判**：每个选项的文本节点被替换成唯一标记 `QQ<序号>QQ`（原文存在 `data-adj-orig`），然后所有基于文本的表示（pw default、pw ai、cdm、AX 的 name）只数这些标记。否则 “1/2/3”“Dashboard”“ID Ascending”“20/page” 会与页面其他节点同名，造成误判（第一次跑就出现了这种假阳性，已排除）。
- 另外给选项 li 加了 `data-adj-opt` 属性用于精确定位（AX 用 backendNodeId 对应，不靠文本）。

## 3. 各表示的调用方式
| 表示 | 调用 | 计数口径 |
|---|---|---|
| pw default | `page.ariaSnapshot()`（1.63 默认模式） | 数到多少个选项标记 |
| pw ai（文本） | `page.ariaSnapshot({mode:'ai'})`（1.63 没有 `_snapshotForAI`，`typeof` 为 undefined） | 同上 |
| pw ai（带 ref） | 同上快照里的 `[ref=...]`，逐个 `page.locator('aria-ref='+ref).evaluate(el=>el.closest('[data-adj-opt]'))` 还原成 DOM | 有 ref 句柄指向该选项（或其内部子元素）的选项数 |
| AX 全部节点 | CDP `Accessibility.getFullAXTree`，用 `DOM.describeNode` 取选项 li 的 backendNodeId，查 AX 节点的 backendDOMNodeId | 该 li 有对应 AX 节点（含 ignored） |
| AX 非 ignored | 同上，过滤 `ignored:true` | 有非 ignored 节点 |
| cdm | MCP `take_snapshot {pageId}` | 数标记 |
| 监听器钩子 | `addInitScript` 在页面脚本前包装 `EventTarget.prototype.addEventListener`，记录 click 监听的 Element；数选项 li 是否在集合里。与 katana `getClickListenerElements`（`window.__eventListeners` 同类）同口径，与可见性无关 | li 自身有 click 监听 |
| CDP getEventListeners | `Runtime.getProperties` 取每个选项 li 的 objectId，调 `DOMDebugger.getEventListeners`，数 type=click | li 自身有 click 监听 |
附加：整页扫描用 console API `getEventListeners(el)` 遍历所有元素（结果在 raw/*.listeners.json 的 `consoleAPIScan`）。

## 4. 结果表（分子/分母；分母 = 展开后该下拉 DOM 里的选项数）
下拉 id：ct-imp/ct-type/ct-sort/ct-page 在 `#/table/complex-table`（筛选的 Importance、Type、Sort，以及分页每页条数）；cr-user/cr-comment/cr-platform 在 `#/example/create`（cr-user 是远程搜索 el-select；cr-comment、cr-platform 是 el-dropdown，应用设置 trigger=click；Link 下拉里是 input，不是选项，已剔除）；hd-avatar/hd-size/hd-lang 是顶栏头像、尺寸、语言 el-dropdown（trigger=click）。

| 下拉 | 状态 | N(展开后DOM) | DOM中已有/可见 | pw default | pw ai(文本) | pw ai(带ref) | AX 全部节点含选项 | AX 非ignored | cdm take_snapshot | 监听器钩子 | CDP getEventListeners |
|---|---|---|---|---|---|---|---|---|---|---|---|
| ct-imp | 收起 | 3 | 3/0 | 0/3 | 0/3 | 0/3 | 0/3 | 0/3 | 0/3 | 3/3 | 3/3 |
| ct-imp | 展开 | 3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| ct-type | 收起 | 4 | 4/0 | 0/4 | 0/4 | 0/4 | 0/4 | 0/4 | 0/4 | 4/4 | 4/4 |
| ct-type | 展开 | 4 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 |
| ct-sort | 收起 | 2 | 2/0 | 0/2 | 0/2 | 0/2 | 0/2 | 0/2 | 0/2 | 2/2 | 2/2 |
| ct-sort | 展开 | 2 | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 |
| ct-page | 收起 | 4 | 4/0 | 0/4 | 0/4 | 0/4 | 0/4 | 0/4 | 0/4 | 4/4 | 4/4 |
| ct-page | 展开 | 4 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 |
| cr-user | 收起 | 72 | 0/0 | 0/72 | 0/72 | 0/72 | 0/72 | 0/72 | 0/72 | 0/72 | 0/72 |
| cr-user | 展开 | 72 | 72/72 | 72/72* | 72/72* | 72/72 | 72/72 | 72/72 | 72/72* | 72/72 | 72/72 |
| cr-comment | 收起 | 1 | 1/0 | 0/1 | 0/1 | 0/1 | 0/1 | 0/1 | 0/1 | 1/1 | 1/1 |
| cr-comment | 展开 | 1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 |
| cr-platform | 收起 | 3 | 3/0 | 0/3 | 0/3 | 0/3 | 3/3 | 0/3 | 0/3 | 0/3 | 0/3 |
| cr-platform | 展开 | 3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 0/3 | 0/3 |
| hd-avatar | 收起 | 5 | 5/0 | 0/5 | 0/5 | 0/5 | 0/5 | 0/5 | 0/5 | 5/5 | 5/5 |
| hd-avatar | 展开 | 5 | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 |
| hd-size | 收起 | 4 | 4/0 | 0/4 | 0/4 | 0/4 | 0/4 | 0/4 | 0/4 | 4/4 | 4/4 |
| hd-size | 展开 | 4 | 4/4 | 4/4 | 4/4 | 3/4 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 |
| hd-lang | 收起 | 4 | 4/0 | 0/4 | 0/4 | 0/4 | 0/4 | 0/4 | 0/4 | 4/4 | 4/4 |
| hd-lang | 展开 | 4 | 4/4 | 4/4 | 4/4 | 3/4 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 |


`*`：cr-user 的文本类计数脚本里分母误用了第一遍的 64 个标签（该下拉是 Mock 随机数据，两次加载个数不同），实际 raw 文件逐个数标记为 72/72（见 `raw/recount.json`，由 `recount.cjs` 独立复数）。其余行 recount 与表一致。

### 汇总（同一页面、同一状态下的整页总数）
- complex-table 刚加载、全部收起：DOM 里有 13 个选项，**可见 0**；监听器钩子 13/13，CDP getEventListeners 13/13；AX 全部节点 0/13，AX 非 ignored 0/13；pw default 0/13，pw ai 文本 0/13，pw ai ref 0/13；cdm 0/13。这就是说明书“13/13 vs 0”的状态，两边都对。
- 顶栏三个 el-dropdown 刚加载、全部收起：4+4+5 = 13 个选项，**可见 0**；监听器 13/13；所有 AX/aria/cdm 表示 0/13。
- complex-table 展开其中一个（如 Type）：该下拉 4/4（所有表示），整页仍是 4/13（另外 9 个选项还在隐藏 popper 里）。C 组的 4/4 是这个口径。
- 顶栏下拉展开一个：头像 5/5、尺寸 4/4、语言 4/4（所有表示都可见）。

## 5. 附加事实
### 5.1 收起状态下选项是否已在 DOM，样式如何
（完整祖先链见 `raw/<id>.collapsed.chain.json`）
- 4 个 el-select（ct-imp/type/sort/page 共 13 个选项）和 3 个顶栏 el-dropdown（13 个）、cr-comment（1 个）、cr-platform（3 个 checkbox）：**选项已经在 DOM 里**，`isConnected=true`。
  - 选项 li 自身：`display:list-item`（el-dropdown 为对应值）、`visibility:visible`、`opacity:1`、无 `aria-hidden`。
  - 所有中间祖先（ul.el-select-dropdown__list、el-scrollbar 等）也都是 `display:block`、`visibility:visible`。
  - **唯一的隐藏者是 popper 容器**：el-select 是 `div.el-select-dropdown.el-popper`，inline style `display: none; min-width: ...`；el-dropdown 是 `ul.el-dropdown-menu.el-popper`，`display:none`。popper 此时挂在宿主 `.el-select` / `.el-dropdown` 内部，展开后才被移到 `body` 下并 `display:block`（`popperInBody` false → true）。
  - 选项 li 上有 click 监听（钩子和 CDP 均为每个 li 1 个，avatar 的 Log Out 有 2 个），所以监听器法收起也能看到。
- cr-user（远程搜索 el-select）：收起时**根本没有选项 li**（0 个），监听器法也是 0。点开并输入 `a` 后才出现（本次两次加载分别是 64、72 个，Mock 数据随机）。
- cr-platform：选项是 `label.el-checkbox`，不是 li；收起时 AX 全部节点里有 3 个对应节点，但全是 `ignored`（`notRendered=true`）；click 监听不在 label 上，监听器法 0/3（收起和展开都是 0）。
- 结论：收起时 AX 树/aria/cdm 看不到，是因为祖先 `display:none`，浏览器不渲染，AX 里要么无节点，要么是 ignored 的 `notRendered`，不是因为元素“不可交互”。

### 5.2 展开后用快照的 ref / uid 点击能否选中
每个下拉在新加载的页面里展开，各取一个选项点击，再读状态（select 输入框的值、Vuex 的 size/language、location.hash、复选框计数、按钮文字）。详见 `raw/results.json` 的 `clickTests`。
| 下拉 | pw ai `aria-ref` 点击 | cdm `click {uid}` |
|---|---|---|
| ct-imp 选 "3" | 成功（值变为 3） | 成功 |
| ct-type 选 Eurozone(EU) | 成功 | 成功 |
| ct-sort 选 ID Descending | 成功 | 成功 |
| ct-page 选 50/page | 成功 | 成功 |
| cr-user 选最后一个 | 成功（值变为所选名字） | 成功（值变为所选名字） |
| cr-comment | 成功（按钮文字 Comment: opened → closed） | 成功（同） |
| cr-platform 选 c-platform | 成功（勾选数 1→2，Platfroms(1)→(2)） | **失败**：`Failed to interact with the element with uid 21_196. The element did not become interactive within the configured timeout.`（点 checkbox label 内的文字 uid） |
| hd-avatar 选 Profile | 成功（hash → #/profile/index） | 成功（hash → #/profile/index） |
| hd-size | pw 选 Mini：成功（size medium→mini） | 选 Small：成功（mini→small） |
| hd-lang | pw 选 日本語：成功（en→ja） | 选 English：成功（ja→en） |
- 尺寸、语言的当前值选项（disabled）在 pw ai 里是 `listitem` 无 ref（hd-size、hd-lang 展开时 3/4 有 ref，其余 1 个是当前值）；cdm 里它仍有 uid。
- 选项的 pw ai 句柄是 `listitem [ref=...] [cursor=pointer]`，不是 `option` 角色；cdm 是无角色的文本节点 `uid=... "..."`（el-dropdown 的菜单项在 cdm 里是 `menuitem`）。

### 5.3 收起态下触发器本身有没有句柄
pw ai 里 complex-table 的触发器是 `textbox "Imp" [ref=...] [cursor=pointer]`、`textbox "Type" [ref=...] [cursor=pointer]`，cdm 里是 `uid=4_76 textbox "Imp" readonly`；顶栏三个触发器是无名的 `generic/button [ref=...] [cursor=pointer]`（cdm 里 `button`/`button ""`）；cr-user 是 `textbox "Search user" [ref=...]`。也就是说，agent 看得到“有个东西可以点”，点开之后选项才会出现。

## 6. 命令和文件
- 主脚本：`~/bench/scripts/adj/adj.cjs`；运行：`cd /tmp/claude-0/s/383035916560/scratchpad && node ~/bench/scripts/adj/adj.cjs > ~/bench/scripts/adj/run.log 2>&1`，退出码 0，约 3 分钟（`time` real 3m2s）；日志 `~/bench/scripts/adj/run.log`。
- 复数脚本：`~/bench/scripts/adj/recount.cjs`（读 raw 文件，输出 raw/recount.json）。
- 探索脚本：`~/bench/scripts/adj/explore.cjs`、`explore2.cjs`、`dbg.cjs`（用来确认 DOM 结构、aria-controls、ref 前缀 `f<n>e<id>` 的写法，不参与结论）。
- 原始输出（同目录 `raw/`，共约 1.2MB，单个文件 <60KB）：`results.json`（全部数值）、`recount.json`、`<id>.<collapsed|expanded>.pw-default.yml / pw-ai.yml / cdm.txt / ax-optnodes.json / listeners.json`、`<id>.collapsed.chain.json`。文件里选项文本是 `QQ<序号>QQ` 标记，原文在 results.json 的 `labels`。
- 复现注意：实验会改页面（选项文本被替换为标记，popper 内元素加属性），并真实点击了尺寸、语言（写 Cookie），所以顶栏的尺寸、语言放在最后跑；cdm 点击尺寸、语言时故意选了与 pw 不同的选项，避免 Cookie 残留造成“已经是该值”的假成功。

## 7. 裁决
**两边的数据都对，可以完全用“状态不同”解释，并且附带“口径不同”。**
- 状态：说明书的“监听器 13/13、AX/aria 0”是**收起态**（popper `display:none`，选项在 DOM 里但不渲染）；C 组的“4/4 可见可点”是**展开态**。本次同一批下拉两种状态都测了，收起 AX/pw/cdm 0，展开全部看到，与两边各自的数字完全吻合。
- 口径：说明书分母是整页 13 个选项，C 组分母是单个已展开下拉的 4 个；说明书是“能不能发现这些元素”，C 组是“展开后能不能看到并点中”。

**“下游 agent 如果用这类表示，它自己也点不到这些选项”这句推论：**
- 不成立的条件：agent 的工作方式是“先点触发器、再读新快照、再点选项”（点击后重新取快照）。触发器在 pw ai / cdm 里有 ref（5.3），展开后选项带 ref 且 pw、cdm 点中（除 cdm 点 checkbox 一例失败）。对这类 agent，选项不是点不到。本次 10 个下拉中 9 个两种工具都点中。
- 成立的条件：①agent（或爬虫）想在**不展开**的状态下一次性枚举/点击选项，例如“在收起的页面快照里看有哪些选项并直接点”，则 AX/aria/cdm 是 0，点不到；这时只有监听器/DOM 扫描能枚举（13/13）；②选项根本不在 DOM 里的远程搜索下拉（cr-user 收起 0），任何表示、包括监听器法都是 0，要先交互；③监听器法本身也不是全能：cr-platform 的 checkbox 选项上没有 click 监听，监听器 0/3，而 aria/AX 展开后 3/3；④个别句柄点击会失败（cdm 点 checkbox label 内文字 uid 超时），以及当前值选项（disabled）在 pw ai 里没有 ref。
- 所以这句话应改为：“**收起时**这类表示看不到选项，需要先展开；展开后能看到也能点”。它说明的是爬虫（探索阶段）用监听器法能发现的元素，下游 agent 不能直接一步到位用，而不是“agent 点不到”。
